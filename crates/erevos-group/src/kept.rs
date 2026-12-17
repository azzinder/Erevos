// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! Groups kept by an earlier OpenMLS still open with this one. The app keeps every group's state as
//! bytes (Member::to_bytes), and a phone updated to a build with a newer OpenMLS reads them back:
//! should that OpenMLS read them otherwise, every group would be lost. OpenMLS is pinned to one
//! version in Cargo.toml, and the states below were saved by it, a classic group and a
//! post-quantum one, each with a message sealed after it was saved. Before OpenMLS is moved to
//! another version, `cargo test` (as CI runs it on every push) opens them with the new one: they
//! must still open, read what was sent, and go on talking. Each file is written by the version it
//! names: once the pin has moved and the files before it open, run make_kept_states with the new
//! version (OPENMLS_VERSION set to it); it writes that version's file beside the older ones, which
//! stay, and is listed in KEPT, so the move after is checked against it too.

use super::*;

/// The states each OpenMLS version that Erevos shipped saved, oldest first.
const KEPT: &[(&str, &str)] = &[("0.9.2", include_str!("../kept/openmls-0.9.2.json"))];

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn unhex(text: &str) -> Vec<u8> {
    (0..text.len()).step_by(2).map(|i| u8::from_str_radix(&text[i..i + 2], 16).unwrap()).collect()
}

/// The value of `"name": "…"` in `json`, as bytes.
fn field(json: &str, name: &str) -> Vec<u8> {
    let key = format!("\"{name}\": \"");
    let from = json.find(&key).unwrap_or_else(|| panic!("no {name}")) + key.len();
    let to = from + json[from..].find('"').unwrap();
    unhex(&json[from..to])
}

/// A group of Alice and Bob, both saved, and what Alice sealed after.
fn saved(pq: bool) -> [(String, Vec<u8>); 4] {
    let mut alice = Member::new(b"alice").unwrap();
    let mut bob = Member::new(b"bob").unwrap();
    let id = if pq { alice.create_pq().unwrap() } else { alice.create().unwrap() };
    let package = if pq { bob.key_package_pq().unwrap() } else { bob.key_package().unwrap() };
    let (_, welcome) = alice.add(&id, &[&package]).unwrap();
    bob.join(&welcome).unwrap();
    let hello = bob.seal(&id, b"hello").unwrap();
    alice.open(&hello).unwrap();
    let (a, b) = (alice.to_bytes(), bob.to_bytes());
    let sent = alice.seal(&id, b"sent before the update").unwrap();
    [("alice".into(), a), ("bob".into(), b), ("id".into(), id), ("sent".into(), sent)]
}

#[test]
#[ignore = "makes the file of a new OpenMLS version: run by hand when moving to it"]
fn make_kept_states() {
    let version = std::env::var("OPENMLS_VERSION").expect("OPENMLS_VERSION, the version pinned in Cargo.toml");
    let mut out = format!("{{\n  \"openmls\": \"{version}\"");
    for (name, pq) in [("classic", false), ("pq", true)] {
        for (key, bytes) in saved(pq) {
            out += &format!(",\n  \"{name}_{key}\": \"{}\"", hex(&bytes));
        }
    }
    out += "\n}\n";
    let path = format!("{}/kept/openmls-{version}.json", env!("CARGO_MANIFEST_DIR"));
    std::fs::write(&path, out).unwrap();
}

#[test]
fn groups_kept_by_every_earlier_openmls_still_open() {
    for (version, json) in KEPT {
        for (name, pq) in [("classic", false), ("pq", true)] {
            let at = |key: &str| field(json, &format!("{name}_{key}"));
            let mut alice = Member::from_bytes(&at("alice")).unwrap_or_else(|_| panic!("{version} {name}: Alice's state does not open"));
            let mut bob = Member::from_bytes(&at("bob")).unwrap_or_else(|_| panic!("{version} {name}: Bob's state does not open"));
            let id = at("id");
            assert_eq!(bob.pq(&id).unwrap(), pq, "{version} {name}");
            // What was sent before the update is read after it.
            assert_eq!(
                bob.open(&at("sent")).unwrap(),
                Opened::Message { group: id.clone(), sender: 0, about: b"alice".to_vec(), text: b"sent before the update".to_vec() },
                "{version} {name}"
            );
            // And they go on: a message each way, a new key, and a message after it.
            let next = bob.seal(&id, b"after").unwrap();
            assert!(matches!(alice.open(&next).unwrap(), Opened::Message { text, .. } if text == b"after"), "{version} {name}");
            let update = alice.self_update(&id, None).unwrap();
            assert_eq!(bob.open(&update).unwrap(), Opened::Changed { group: id.clone() }, "{version} {name}");
            let last = alice.seal(&id, b"new epoch").unwrap();
            let mut bob = Member::from_bytes(&bob.to_bytes()).unwrap();
            assert!(matches!(bob.open(&last).unwrap(), Opened::Message { text, .. } if text == b"new epoch"), "{version} {name}");
        }
    }
}

#[test]
fn openmls_is_pinned_to_the_newest_kept_version() {
    // Moving it takes the file of the new version too (make_kept_states), so the next move is
    // checked against it.
    let toml = include_str!("../Cargo.toml");
    let newest = KEPT.last().unwrap().0;
    assert!(toml.contains(&format!("openmls = \"={newest}\"")), "openmls is not pinned to ={newest}");
    for name in ["openmls_basic_credential", "openmls_memory_storage", "openmls_rust_crypto", "openmls_traits"] {
        assert!(toml.lines().any(|line| line.starts_with(&format!("{name} = ")) && line.contains("\"=")), "{name} is not pinned");
    }
}
