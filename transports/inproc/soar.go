// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The DNS road (Soar, github.com/getlantern/soar): for a network that lets nothing out but name
// lookups, the app's connections go inside DNS questions and answers, through the phone's own
// name servers and public ones, to a Soar server that is the name server of its own zone and
// opens them from there (ports 80 and 443 only, never an address that is not public).
//
// It is the app's VPN of the kind "soar" (lib/vpn.ts): here it is a SOCKS5 proxy on 127.0.0.1,
// opened only with a secret made for each start, because other apps on the phone can knock on
// 127.0.0.1 too; the VPN (crates/erevos-vpn) takes it as its proxy, as it takes any SOCKS5 one,
// so everything of the app goes through it and nothing around it. The server is known by its
// Ed25519 key: what comes back is checked against it, and a forged answer is never taken.
package main

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/getlantern/soar"
)

// soarConf is what lib/vpn.ts sends: the server's zone and public key (base64, as soar-server
// pubkey prints it), and the name servers to go through (host or host:port), the phone's first.
type soarConf struct {
	Zone      string   `json:"zone"`
	Key       string   `json:"key"`
	Resolvers []string `json:"resolvers"`
}

// Public name servers tried beside the phone's own, which a network that blocks everything else
// may still let through; each is checked by the server's key like any other.
var soarPublic = []string{"1.1.1.1:53", "8.8.8.8:53", "9.9.9.9:53", "208.67.222.222:53"}

// How long the road may take to reach its server for a connection: slow networks are the reason
// for it. Less than the VPN waits for a proxy's answer (crates/erevos-vpn upstream.rs, 40 s), so
// it hears this one's answer first.
var soarOpenWithin = 35 * time.Second

// The name the VPN gives at the door; the password is the secret of this start.
const soarUser = "erevos"

type soarRoad struct {
	conf   string
	ln     net.Listener
	client *soar.Client
	secret string
}

var (
	soarMu  sync.Mutex
	soarNow *soarRoad
)

// readSoarConf checks what was sent: a zone that is a name, a key of 32 bytes, name servers that
// are addresses with a port (53 when none is given).
func readSoarConf(text string) (soar.Config, error) {
	var c soarConf
	if err := json.Unmarshal([]byte(text), &c); err != nil {
		return soar.Config{}, errors.New("bad settings")
	}
	zone := strings.TrimSuffix(strings.ToLower(strings.TrimSpace(c.Zone)), ".")
	if !nameFine(zone) || !strings.Contains(zone, ".") {
		return soar.Config{}, errors.New("zone")
	}
	key, err := keyOf(c.Key)
	if err != nil {
		return soar.Config{}, errors.New("key")
	}
	seen := map[string]bool{}
	var resolvers []string
	for _, r := range append(append([]string{}, c.Resolvers...), soarPublic...) {
		at, ok := resolverOf(r)
		if ok && !seen[at] {
			seen[at] = true
			resolvers = append(resolvers, at)
		}
	}
	return soar.Config{
		Zone:      zone,
		ServerKey: key,
		Resolvers: resolvers,
		// More name servers that carry the road, checked by the same handshake; never by sampling
		// addresses of the country's networks, which a watcher could see from the phone.
		Discovery: soar.Discovery{Enabled: true},
	}, nil
}

func nameFine(name string) bool {
	if len(name) == 0 || len(name) > 253 {
		return false
	}
	for _, label := range strings.Split(name, ".") {
		if len(label) == 0 || len(label) > 63 || label[0] == '-' || label[len(label)-1] == '-' {
			return false
		}
		for _, r := range label {
			if !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9' || r == '-') {
				return false
			}
		}
	}
	return true
}

// keyOf reads the server's public key: base64 (with or without padding, either alphabet) or hex.
func keyOf(text string) (ed25519.PublicKey, error) {
	text = strings.TrimSpace(text)
	for _, enc := range []*base64.Encoding{base64.StdEncoding, base64.RawStdEncoding, base64.URLEncoding, base64.RawURLEncoding} {
		if b, err := enc.DecodeString(text); err == nil && len(b) == ed25519.PublicKeySize {
			return ed25519.PublicKey(b), nil
		}
	}
	if b, err := hex.DecodeString(text); err == nil && len(b) == ed25519.PublicKeySize {
		return ed25519.PublicKey(b), nil
	}
	return nil, errors.New("not a key")
}

func resolverOf(text string) (string, bool) {
	text = strings.TrimSpace(text)
	if ip := net.ParseIP(strings.Trim(text, "[]")); ip != nil {
		return net.JoinHostPort(ip.String(), "53"), !ip.IsUnspecified()
	}
	host, port, err := net.SplitHostPort(text)
	if err != nil {
		return "", false
	}
	ip := net.ParseIP(host)
	n, err := strconv.Atoi(port)
	if ip == nil || ip.IsUnspecified() || err != nil || n <= 0 || n > 65535 {
		return "", false
	}
	return net.JoinHostPort(ip.String(), port), true
}

// soarStart starts the road for `conf`, or says where the one already running for it listens:
// "127.0.0.1:<port> <secret>". Other settings stop the road before them.
func soarStart(conf string) (string, error) {
	return soarStartWith(conf, soar.NewClient)
}

type soarDialer interface {
	DialContext(ctx context.Context, network, addr string) (net.Conn, error)
	Close() error
}

// soarStartWith is soarStart with how the client is made, for the tests.
func soarStartWith(conf string, make func(soar.Config) (*soar.Client, error)) (string, error) {
	soarMu.Lock()
	defer soarMu.Unlock()
	if soarNow != nil && soarNow.conf == conf {
		return soarNow.ln.Addr().String() + " " + soarNow.secret, nil
	}
	stopLocked()
	cfg, err := readSoarConf(conf)
	if err != nil {
		return "", err
	}
	client, err := make(cfg)
	if err != nil {
		return "", fmt.Errorf("start: %w", err)
	}
	road, err := listenSoar(conf, client)
	if err != nil {
		_ = client.Close()
		return "", err
	}
	soarNow = road
	return road.ln.Addr().String() + " " + road.secret, nil
}

func listenSoar(conf string, client *soar.Client) (*soarRoad, error) {
	secret := make([]byte, 24)
	if _, err := rand.Read(secret); err != nil {
		return nil, err
	}
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, err
	}
	road := &soarRoad{conf: conf, ln: ln, client: client, secret: hex.EncodeToString(secret)}
	// Read once here, as the road starts: its connections never read the setting again, so one
	// changed later (as a check puts it back) changes none under way (#14 of the 12-20 review).
	go serveSocks(ln, road.secret, client, soarOpenWithin)
	return road, nil
}

// soarStop stops the road: its door closes, and every connection through it ends.
func soarStop() {
	soarMu.Lock()
	defer soarMu.Unlock()
	stopLocked()
}

func stopLocked() {
	if soarNow == nil {
		return
	}
	_ = soarNow.ln.Close()
	_ = soarNow.client.Close()
	soarNow = nil
}

// serveSocks answers SOCKS5 on `ln`: the name soarUser and `secret` as the password, CONNECT only.
// Each connection may take `within` to reach its server (soarOpenWithin as the road started).
func serveSocks(ln net.Listener, secret string, via soarDialer, within time.Duration) {
	for {
		conn, err := ln.Accept()
		if err != nil {
			if e, ok := err.(net.Error); ok && e.Timeout() {
				continue
			}
			return
		}
		go socksOne(conn, secret, via, within)
	}
}

// SOCKS5's replies (RFC 1928).
const (
	socksOk         = 0
	socksNotAllowed = 2
	socksNoCommand  = 7
	socksNoAddress  = 8
)

func socksOne(conn net.Conn, secret string, via soarDialer, within time.Duration) {
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(15 * time.Second))
	target, err := socksHandshake(conn, secret)
	if err != nil {
		return
	}
	_ = conn.SetDeadline(time.Time{})
	ctx, cancel := context.WithTimeout(context.Background(), within)
	remote, err := via.DialContext(ctx, "tcp", target)
	cancel()
	if err != nil {
		// The road did not reach its server (a place it cannot open ends the connection later, as
		// the server says): no answer at all, so the VPN counts its proxy as down, says so, and with
		// "Never without the VPN" sends nothing the direct way (crates/erevos-vpn Fail::Proxy).
		return
	}
	defer remote.Close()
	if socksReply(conn, socksOk) != nil {
		return
	}
	copyBoth(conn, remote)
}

var errSocks = errors.New("socks")

// socksHandshake reads the greeting, the name and password, and the request; it answers each
// wrong one as SOCKS5 does and returns where to go as host:port.
func socksHandshake(conn net.Conn, secret string) (string, error) {
	head := make([]byte, 2)
	if _, err := io.ReadFull(conn, head); err != nil || head[0] != 5 || head[1] == 0 {
		return "", errSocks
	}
	methods := make([]byte, head[1])
	if _, err := io.ReadFull(conn, methods); err != nil {
		return "", errSocks
	}
	if !strings.ContainsRune(string(methods), 2) {
		_, _ = conn.Write([]byte{5, 0xff})
		return "", errSocks
	}
	if _, err := conn.Write([]byte{5, 2}); err != nil {
		return "", errSocks
	}
	// RFC 1929: version 1, name, password.
	if _, err := io.ReadFull(conn, head[:2]); err != nil || head[0] != 1 {
		return "", errSocks
	}
	user := make([]byte, head[1])
	if _, err := io.ReadFull(conn, user); err != nil {
		return "", errSocks
	}
	if _, err := io.ReadFull(conn, head[:1]); err != nil {
		return "", errSocks
	}
	pass := make([]byte, head[0])
	if _, err := io.ReadFull(conn, pass); err != nil {
		return "", errSocks
	}
	userOk := subtle.ConstantTimeCompare(user, []byte(soarUser))
	passOk := subtle.ConstantTimeCompare(pass, []byte(secret))
	if userOk&passOk != 1 {
		_, _ = conn.Write([]byte{1, 1})
		return "", errSocks
	}
	if _, err := conn.Write([]byte{1, 0}); err != nil {
		return "", errSocks
	}
	ask := make([]byte, 4)
	if _, err := io.ReadFull(conn, ask); err != nil || ask[0] != 5 {
		return "", errSocks
	}
	if ask[1] != 1 {
		_ = socksReply(conn, socksNoCommand)
		return "", errSocks
	}
	var host string
	switch ask[3] {
	case 1, 4:
		ip := make([]byte, map[byte]int{1: 4, 4: 16}[ask[3]])
		if _, err := io.ReadFull(conn, ip); err != nil {
			return "", errSocks
		}
		host = net.IP(ip).String()
	case 3:
		if _, err := io.ReadFull(conn, head[:1]); err != nil || head[0] == 0 {
			return "", errSocks
		}
		name := make([]byte, head[0])
		if _, err := io.ReadFull(conn, name); err != nil {
			return "", errSocks
		}
		host = string(name)
	default:
		_ = socksReply(conn, socksNoAddress)
		return "", errSocks
	}
	port := make([]byte, 2)
	if _, err := io.ReadFull(conn, port); err != nil {
		return "", errSocks
	}
	n := binary.BigEndian.Uint16(port)
	if n == 0 {
		_ = socksReply(conn, socksNotAllowed)
		return "", errSocks
	}
	return net.JoinHostPort(host, strconv.Itoa(int(n))), nil
}

func socksReply(conn net.Conn, code byte) error {
	_, err := conn.Write([]byte{5, code, 0, 1, 0, 0, 0, 0, 0, 0})
	return err
}
