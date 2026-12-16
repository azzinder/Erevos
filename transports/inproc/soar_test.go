// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package main

import (
	"bufio"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"io"
	"net"
	"strings"
	"testing"
	"time"

	"github.com/getlantern/soar"
	"golang.org/x/net/proxy"
)

const testZone = "t.example.com"

// A Soar server on 127.0.0.1 that is its own name server, and reaches 127.0.0.1 (the real one
// never does), with an origin there that sends back every line it gets.
func startRoad(t *testing.T) (resolver string, key ed25519.PublicKey, origin string) {
	t.Helper()
	pub, priv, _ := ed25519.GenerateKey(rand.Reader)
	pc, err := net.ListenPacket("udp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(context.Background())
	t.Cleanup(cancel)
	go soar.Serve(ctx, pc, soar.ServerConfig{Zone: testZone, PrivateKey: priv, Dial: (&net.Dialer{}).DialContext})
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ln.Close() })
	go func() {
		for {
			c, err := ln.Accept()
			if err != nil {
				return
			}
			go func() { defer c.Close(); _, _ = io.Copy(c, c) }()
		}
	}()
	return pc.LocalAddr().String(), pub, ln.Addr().String()
}

func confOf(zone string, key []byte, resolvers ...string) string {
	b, _ := json.Marshal(soarConf{Zone: zone, Key: base64.StdEncoding.EncodeToString(key), Resolvers: resolvers})
	return string(b)
}

// Only the test's server, and no looking for more: nothing leaves this machine.
func onlyHere(resolver string) func(soar.Config) (*soar.Client, error) {
	return func(cfg soar.Config) (*soar.Client, error) {
		cfg.Resolvers = []string{resolver}
		cfg.Discovery = soar.Discovery{}
		return soar.NewClient(cfg)
	}
}

func TestSoarCarriesAConnectionBehindItsSecret(t *testing.T) {
	t.Cleanup(soarStop)
	resolver, key, origin := startRoad(t)
	conf := confOf(testZone, key)
	door, err := soarStartWith(conf, onlyHere(resolver))
	if err != nil {
		t.Fatal(err)
	}
	at, secret, _ := strings.Cut(door, " ")
	if !strings.HasPrefix(at, "127.0.0.1:") || len(secret) != 48 {
		t.Fatalf("door %q", door)
	}
	again, err := soarStartWith(conf, onlyHere(resolver))
	if err != nil || again != door {
		t.Fatalf("the same settings start it again: %q %v", again, err)
	}

	via, _ := proxy.SOCKS5("tcp", at, &proxy.Auth{User: soarUser, Password: secret}, proxy.Direct)
	conn, err := via.Dial("tcp", origin)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(20 * time.Second))
	if _, err := conn.Write([]byte("καλημέρα through DNS\n")); err != nil {
		t.Fatal(err)
	}
	line, err := bufio.NewReader(conn).ReadString('\n')
	if err != nil || line != "καλημέρα through DNS\n" {
		t.Fatalf("%q %v", line, err)
	}

	for _, auth := range []*proxy.Auth{nil, {User: soarUser, Password: other(secret)}, {User: "x", Password: secret}} {
		wrong, _ := proxy.SOCKS5("tcp", at, auth, proxy.Direct)
		if c, err := wrong.Dial("tcp", origin); err == nil {
			c.Close()
			t.Fatalf("opened with %+v", auth)
		}
	}

	soarStop()
	if c, err := via.Dial("tcp", origin); err == nil {
		c.Close()
		t.Fatal("still open after stop")
	}
}

// other is `secret` with its last letter changed.
func other(secret string) string {
	last := "0"
	if strings.HasSuffix(secret, "0") {
		last = "1"
	}
	return secret[:len(secret)-1] + last
}

func TestSoarNewSettingsStopTheOldRoad(t *testing.T) {
	t.Cleanup(soarStop)
	resolver, key, _ := startRoad(t)
	first, err := soarStartWith(confOf(testZone, key), onlyHere(resolver))
	if err != nil {
		t.Fatal(err)
	}
	second, err := soarStartWith(confOf(testZone, key, "192.0.2.1"), onlyHere(resolver))
	if err != nil || second == first {
		t.Fatalf("%q %q %v", first, second, err)
	}
	at, _, _ := strings.Cut(first, " ")
	if c, err := net.DialTimeout("tcp", at, time.Second); err == nil {
		c.Close()
		t.Fatal("the old door is still open")
	}
}

func TestSoarSettingsAreChecked(t *testing.T) {
	pub, _, _ := ed25519.GenerateKey(rand.Reader)
	good := func(zone, key string, resolvers ...string) string {
		b, _ := json.Marshal(soarConf{Zone: zone, Key: key, Resolvers: resolvers})
		return string(b)
	}
	b64 := base64.StdEncoding.EncodeToString(pub)
	for _, key := range []string{b64, strings.TrimRight(b64, "="), base64.RawURLEncoding.EncodeToString(pub), hex.EncodeToString(pub), " " + b64 + "\n"} {
		cfg, err := readSoarConf(good("T.Example.com.", key, "192.0.2.53", "[2001:db8::53]:5353", "192.0.2.53:53", "nameserver", "0.0.0.0"))
		if err != nil {
			t.Fatalf("%q: %v", key, err)
		}
		if cfg.Zone != "t.example.com" || !cfg.ServerKey.Equal(pub) || !cfg.Discovery.Enabled || cfg.Discovery.SampleRanges != 0 {
			t.Fatalf("%+v", cfg)
		}
		want := append([]string{"192.0.2.53:53", "[2001:db8::53]:5353"}, soarPublic...)
		if strings.Join(cfg.Resolvers, " ") != strings.Join(want, " ") {
			t.Fatalf("resolvers %v", cfg.Resolvers)
		}
	}
	for _, bad := range []string{
		good("", b64),
		good("example", b64),
		good("t.exa mple.com", b64),
		good("t.-example.com", b64),
		good(testZone, ""),
		good(testZone, base64.StdEncoding.EncodeToString(pub[:31])),
		"{",
	} {
		if _, err := readSoarConf(bad); err == nil {
			t.Fatalf("taken: %s", bad)
		}
	}
	if _, err := soarStart(good(testZone, "nope")); err == nil || err.Error() != "key" {
		t.Fatalf("%v", err)
	}
}

func TestSoarRoadDownGivesTheVpnNoAnswer(t *testing.T) {
	t.Cleanup(soarStop)
	before := soarOpenWithin
	soarOpenWithin = 2 * time.Second
	t.Cleanup(func() { soarOpenWithin = before })
	// A name server that never answers.
	quiet, err := net.ListenPacket("udp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { quiet.Close() })
	pub, _, _ := ed25519.GenerateKey(rand.Reader)
	door, err := soarStartWith(confOf(testZone, pub), onlyHere(quiet.LocalAddr().String()))
	if err != nil {
		t.Fatal(err)
	}
	at, secret, _ := strings.Cut(door, " ")
	conn, err := net.Dial("tcp", at)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(10 * time.Second))
	ask := []byte{5, 1, 2, 1, byte(len(soarUser))}
	ask = append(append(ask, soarUser...), byte(len(secret)))
	ask = append(append(ask, secret...), 5, 1, 0, 3, 11)
	ask = append(append(ask, "example.org"...), 1, 187)
	if _, err := conn.Write(ask); err != nil {
		t.Fatal(err)
	}
	got, err := io.ReadAll(conn)
	if err != nil {
		t.Fatal(err)
	}
	// The method, then the password taken, and then nothing: the connection ends unanswered.
	if string(got) != string([]byte{5, 2, 1, 0}) {
		t.Fatalf("%v", got)
	}
}
