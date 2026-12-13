// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Tor's pluggable transports (lyrebird: obfs4, Snowflake, WebTunnel, meek) inside the Android app,
// as a library (liblyrebird.so, modules/erevos-core/android/build.gradle), not a program Tor
// starts. Each transport listens on a SOCKS port of 127.0.0.1 here, as
// lyrebird's own client does (its cmd/lyrebird clientAcceptLoop and clientHandler, which this
// follows), and Tor (crates/erevos-tor) reaches it there as a transport it did not start.
package main

import (
	"errors"
	"fmt"
	"io"
	"net"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"

	"gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/lyrebird/common/socks5"
	"gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/lyrebird/transports"
	"gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/lyrebird/transports/base"
	"golang.org/x/net/proxy"
)

// The transports Erevos uses (crates/erevos-tor TRANSPORTS), in that order.
var names = []string{"obfs4", "snowflake", "webtunnel", "meek_lite"}

// The VPN of the app, while it runs: its door as a SOCKS5 proxy address (socks5://erevos:<secret>@127.0.0.1:<port>),
// through which every transport reaches its bridge; "" while there is none: straight (setVia).
var via atomic.Value

// setVia is told the VPN's door each time Tor starts (ErevosTransports.via, ErevosCoreModule.kt).
func setVia(door string) { via.Store(door) }

func viaNow() string {
	door, _ := via.Load().(string)
	return door
}

// errNoVpnWay: Snowflake reaches its bridges over UDP (WebRTC), which the VPN's door does not carry,
// so while the VPN runs it is not used, rather than going around the VPN.
var errNoVpnWay = errors.New("snowflake cannot go through the VPN")

// dialerFor is how the transport `name` reaches its bridge while the VPN's door is `door`.
func dialerFor(name, door string) (proxy.Dialer, error) {
	if door == "" {
		return proxy.Direct, nil
	}
	if name == "snowflake" {
		return nil, errNoVpnWay
	}
	at, err := url.Parse(door)
	if err != nil || at.Scheme != "socks5" {
		return nil, fmt.Errorf("the VPN's door is not a SOCKS5 address")
	}
	return proxy.FromURL(at, proxy.Direct)
}

var (
	once    sync.Once
	started string
	failed  error
)

// start listens for each transport once for the life of the app, its state in stateDir, and says
// where: one line each, "<transport> 127.0.0.1:<port>".
func start(stateDir string) (string, error) {
	once.Do(func() { started, failed = listen(stateDir) })
	return started, failed
}

func listen(stateDir string) (string, error) {
	if err := transports.Init(); err != nil {
		return "", err
	}
	var lines []string
	for _, name := range names {
		t := transports.Get(name)
		if t == nil {
			return "", fmt.Errorf("no %s in lyrebird", name)
		}
		f, err := t.ClientFactory(stateDir)
		if err != nil {
			return "", fmt.Errorf("%s: %w", name, err)
		}
		ln, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			return "", fmt.Errorf("%s: %w", name, err)
		}
		go acceptLoop(name, f, ln)
		lines = append(lines, name+" "+ln.Addr().String())
	}
	return strings.Join(lines, "\n"), nil
}

func acceptLoop(name string, f base.ClientFactory, ln net.Listener) {
	for {
		conn, err := ln.Accept()
		if err != nil {
			if e, ok := err.(net.Error); ok && e.Timeout() {
				continue
			}
			return
		}
		go handle(name, f, conn)
	}
}

func handle(name string, f base.ClientFactory, conn net.Conn) {
	defer conn.Close()
	req, err := socks5.Handshake(conn)
	if err != nil {
		return
	}
	args, err := f.ParseArgs(&req.Args)
	if err != nil {
		_ = req.Reply(socks5.ReplyGeneralFailure)
		return
	}
	dialer, err := dialerFor(name, viaNow())
	if err != nil {
		_ = req.Reply(socks5.ReplyGeneralFailure)
		return
	}
	remote, err := f.Dial("tcp", req.Target, dialer.Dial, args)
	if err != nil {
		_ = req.Reply(socks5.ErrorToReplyCode(err))
		return
	}
	defer remote.Close()
	if req.Reply(socks5.ReplySucceeded) != nil {
		return
	}
	copyBoth(conn, remote)
}

// copyBoth copies each way until either side ends, then both close.
func copyBoth(a, b net.Conn) {
	done := make(chan struct{}, 2)
	go func() { _, _ = io.Copy(a, b); done <- struct{}{} }()
	go func() { _, _ = io.Copy(b, a); done <- struct{}{} }()
	<-done
}

func main() {}
