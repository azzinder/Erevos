// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package main

import (
	"net"
	"strings"
	"testing"
	"time"

	"golang.org/x/net/proxy"
)

// Each transport listens on 127.0.0.1 and answers SOCKS 5; a second start says the same ports.
func TestStart(t *testing.T) {
	out, err := start(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	lines := strings.Split(out, "\n")
	if len(lines) != len(names) {
		t.Fatalf("lines %q", out)
	}
	for i, line := range lines {
		name, addr, ok := strings.Cut(line, " ")
		if !ok || name != names[i] || !strings.HasPrefix(addr, "127.0.0.1:") {
			t.Fatalf("line %q", line)
		}
		conn, err := net.DialTimeout("tcp", addr, time.Second)
		if err != nil {
			t.Fatal(err)
		}
		_ = conn.SetDeadline(time.Now().Add(2 * time.Second))
		// SOCKS 5, with a user name and password, which carry the bridge's arguments.
		if _, err := conn.Write([]byte{5, 1, 2}); err != nil {
			t.Fatal(err)
		}
		reply := make([]byte, 2)
		if _, err := conn.Read(reply); err != nil || reply[0] != 5 || reply[1] != 2 {
			t.Fatalf("%s: reply %v %v", name, reply, err)
		}
		conn.Close()
	}
	again, err := start(t.TempDir())
	if err != nil || again != out {
		t.Fatalf("second start %q %v", again, err)
	}
}

// Through the VPN every transport but Snowflake goes by the door, and nothing goes straight.
func TestDialerFor(t *testing.T) {
	if d, err := dialerFor("obfs4", ""); err != nil || d != proxy.Direct {
		t.Fatalf("no VPN: %v %v", d, err)
	}
	door := "socks5://erevos:00ff@127.0.0.1:41234"
	for _, name := range []string{"obfs4", "webtunnel", "meek_lite"} {
		d, err := dialerFor(name, door)
		if err != nil || d == proxy.Direct {
			t.Fatalf("%s through the door: %v %v", name, d, err)
		}
	}
	if _, err := dialerFor("snowflake", door); err != errNoVpnWay {
		t.Fatalf("snowflake: %v", err)
	}
	if _, err := dialerFor("obfs4", "http://127.0.0.1:1"); err == nil {
		t.Fatal("a door that is not SOCKS5 is not used")
	}
	// The door's secret reaches it, and only a SOCKS5 server on 127.0.0.1 is asked.
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()
	got := make(chan []byte, 1)
	go func() {
		conn, err := ln.Accept()
		if err != nil {
			return
		}
		defer conn.Close()
		buf := make([]byte, 64)
		n, _ := conn.Read(buf)
		_, _ = conn.Write([]byte{5, 2})
		m, _ := conn.Read(buf[n:])
		got <- append([]byte(nil), buf[n:n+m]...)
	}()
	d, err := dialerFor("obfs4", "socks5://erevos:00ff@"+ln.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	go func() { _, _ = d.Dial("tcp", "192.0.2.10:443") }()
	select {
	case auth := <-got:
		if string(auth) != "\x01\x06erevos\x0400ff" {
			t.Fatalf("auth %q", auth)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("the door was not asked")
	}
}
