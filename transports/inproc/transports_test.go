// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package main

import (
	"net"
	"strings"
	"testing"
	"time"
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
