// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! A WireGuard `.conf` as a provider hands it out (wg-quick's format), read into what the tunnel
//! needs. One `[Interface]` and one `[Peer]`: a file with more peers is refused rather than read
//! half. The app reads the same file with the same rules (`app/lib/vpn-conf.ts`) to show its name
//! and to say what is wrong before anything is saved.

use std::net::IpAddr;

use base64::Engine;

/// The MTU inside the tunnel when the file names none: the smallest every IPv6 path carries, and
/// what WireGuard's own Android app uses.
pub const MTU: u16 = 1280;

/// A keepalive when the file names none: the phone sits behind a NAT that forgets a quiet line.
pub const KEEPALIVE: u16 = 25;

/// An address with the length of its network.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Net {
    pub addr: IpAddr,
    pub bits: u8,
}

impl Net {
    /// Whether `ip` is in this network.
    pub fn holds(&self, ip: IpAddr) -> bool {
        match (self.addr, ip) {
            (IpAddr::V4(net), IpAddr::V4(ip)) => {
                let mask = if self.bits == 0 { 0 } else { u32::MAX << (32 - u32::from(self.bits.min(32))) };
                u32::from(net) & mask == u32::from(ip) & mask
            }
            (IpAddr::V6(net), IpAddr::V6(ip)) => {
                let mask = if self.bits == 0 { 0 } else { u128::MAX << (128 - u32::from(self.bits.min(128))) };
                u128::from(net) & mask == u128::from(ip) & mask
            }
            _ => false,
        }
    }
}

/// What a `.conf` says.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Conf {
    pub private_key: [u8; 32],
    /// The phone's addresses inside the tunnel.
    pub addresses: Vec<Net>,
    /// The name servers inside the tunnel; names in the `DNS` line (search domains) are left out.
    pub dns: Vec<IpAddr>,
    pub mtu: u16,
    pub public_key: [u8; 32],
    pub preshared: Option<[u8; 32]>,
    /// The provider's server: a name or an address, and its port.
    pub endpoint: (String, u16),
    /// What goes through the tunnel; the rest goes straight, as the file asks.
    pub allowed: Vec<Net>,
    pub keepalive: u16,
}

impl Conf {
    /// Whether `ip` goes through the tunnel.
    /// Whether `ip` is of a kind of address this file leaves no way for: the file sends every
    /// address of the other kind through the tunnel and names none of this kind (as most
    /// providers' files do, with `0.0.0.0/0` alone). Such an address is not "the rest, which goes
    /// as the phone goes": going there straight would show the phone's own address of that kind,
    /// which a file that hides everything means to hide. It is not reached at all.
    pub fn shuts(&self, ip: IpAddr) -> bool {
        let all_of = |v4: bool| self.allowed.iter().any(|net| net.bits == 0 && net.addr.is_ipv4() == v4);
        let any_of = |v4: bool| self.allowed.iter().any(|net| net.addr.is_ipv4() == v4);
        all_of(!ip.is_ipv4()) && !any_of(ip.is_ipv4())
    }

    pub fn carries(&self, ip: IpAddr) -> bool {
        self.allowed.iter().any(|net| net.holds(ip))
    }
}

/// Why a file was refused. The words are stable: the app shows its own text for each.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ConfError {
    NoInterface,
    NoPrivateKey,
    BadPrivateKey,
    NoAddress,
    BadAddress,
    BadDns,
    BadMtu,
    NoPeer,
    ManyPeers,
    NoPublicKey,
    BadPublicKey,
    BadPreshared,
    NoEndpoint,
    BadEndpoint,
    NoAllowed,
    BadAllowed,
    BadKeepalive,
    BadLine,
}

impl ConfError {
    pub fn word(self) -> &'static str {
        match self {
            ConfError::NoInterface => "no-interface",
            ConfError::NoPrivateKey => "no-private-key",
            ConfError::BadPrivateKey => "bad-private-key",
            ConfError::NoAddress => "no-address",
            ConfError::BadAddress => "bad-address",
            ConfError::BadDns => "bad-dns",
            ConfError::BadMtu => "bad-mtu",
            ConfError::NoPeer => "no-peer",
            ConfError::ManyPeers => "many-peers",
            ConfError::NoPublicKey => "no-public-key",
            ConfError::BadPublicKey => "bad-public-key",
            ConfError::BadPreshared => "bad-preshared",
            ConfError::NoEndpoint => "no-endpoint",
            ConfError::BadEndpoint => "bad-endpoint",
            ConfError::NoAllowed => "no-allowed",
            ConfError::BadAllowed => "bad-allowed",
            ConfError::BadKeepalive => "bad-keepalive",
            ConfError::BadLine => "bad-line",
        }
    }
}

impl std::fmt::Display for ConfError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.word())
    }
}

impl std::error::Error for ConfError {}

/// A key as the file writes it: 32 bytes in base64.
fn key(text: &str) -> Option<[u8; 32]> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(text.trim()).ok()?;
    bytes.try_into().ok()
}

/// `10.2.0.2/32`, or an address alone (then the whole address).
fn net(text: &str) -> Option<Net> {
    let text = text.trim();
    let (addr, bits) = match text.split_once('/') {
        Some((addr, bits)) => (addr.trim(), Some(bits.trim())),
        None => (text, None),
    };
    let addr: IpAddr = addr.parse().ok()?;
    let most = if addr.is_ipv4() { 32 } else { 128 };
    let bits = match bits {
        Some(bits) => bits.parse::<u8>().ok().filter(|bits| *bits <= most)?,
        None => most,
    };
    Some(Net { addr, bits })
}

/// `host:port`, `1.2.3.4:51820` or `[2001:db8::1]:51820`.
fn endpoint(text: &str) -> Option<(String, u16)> {
    let text = text.trim();
    let (host, port) = match text.strip_prefix('[') {
        Some(rest) => {
            let (host, port) = rest.split_once("]:")?;
            host.parse::<std::net::Ipv6Addr>().ok()?;
            (host, port)
        }
        None => text.rsplit_once(':')?,
    };
    let port = port.parse::<u16>().ok().filter(|port| *port != 0)?;
    let fine = !host.is_empty() && host.len() <= 253 && host.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':' | '_'));
    fine.then(|| (host.to_string(), port))
}

/// Reads a `.conf`.
pub fn parse(text: &str) -> Result<Conf, ConfError> {
    #[derive(PartialEq)]
    enum In {
        Start,
        Interface,
        Peer,
        Other,
    }
    let mut at = In::Start;
    let (mut interfaces, mut peers) = (0, 0);
    let mut private_key = None;
    let mut addresses = Vec::new();
    let mut dns = Vec::new();
    let mut mtu = MTU;
    let mut public_key = None;
    let mut preshared = None;
    let mut end = None;
    let mut allowed = Vec::new();
    let mut keepalive = KEEPALIVE;

    for line in text.lines() {
        let line = line.split('#').next().unwrap_or("").trim().trim_start_matches('\u{feff}');
        if line.is_empty() {
            continue;
        }
        if let Some(name) = line.strip_prefix('[') {
            let name = name.strip_suffix(']').ok_or(ConfError::BadLine)?.trim().to_ascii_lowercase();
            at = match name.as_str() {
                "interface" => {
                    interfaces += 1;
                    In::Interface
                }
                "peer" => {
                    peers += 1;
                    In::Peer
                }
                _ => In::Other,
            };
            if interfaces > 1 {
                return Err(ConfError::BadLine);
            }
            if peers > 1 {
                return Err(ConfError::ManyPeers);
            }
            continue;
        }
        let (name, value) = line.split_once('=').ok_or(ConfError::BadLine)?;
        let (name, value) = (name.trim().to_ascii_lowercase(), value.trim());
        match (&at, name.as_str()) {
            (In::Start, _) => return Err(ConfError::NoInterface),
            (In::Interface, "privatekey") => private_key = Some(key(value).ok_or(ConfError::BadPrivateKey)?),
            (In::Interface, "address") => {
                for one in value.split(',').filter(|one| !one.trim().is_empty()) {
                    addresses.push(net(one).ok_or(ConfError::BadAddress)?);
                }
            }
            (In::Interface, "dns") => {
                for one in value.split(',').map(str::trim).filter(|one| !one.is_empty()) {
                    match one.parse::<IpAddr>() {
                        Ok(ip) => dns.push(ip),
                        // A search domain: a name, never something that only looks like an address.
                        Err(_) if one.chars().any(|c| c.is_ascii_alphabetic()) && !one.contains(':') => {}
                        Err(_) => return Err(ConfError::BadDns),
                    }
                }
            }
            (In::Interface, "mtu") => mtu = value.parse::<u16>().ok().filter(|mtu| (576..=1500).contains(mtu)).ok_or(ConfError::BadMtu)?,
            (In::Peer, "publickey") => public_key = Some(key(value).ok_or(ConfError::BadPublicKey)?),
            (In::Peer, "presharedkey") => preshared = Some(key(value).ok_or(ConfError::BadPreshared)?),
            (In::Peer, "endpoint") => end = Some(endpoint(value).ok_or(ConfError::BadEndpoint)?),
            (In::Peer, "allowedips") => {
                for one in value.split(',').filter(|one| !one.trim().is_empty()) {
                    allowed.push(net(one).ok_or(ConfError::BadAllowed)?);
                }
            }
            (In::Peer, "persistentkeepalive") => {
                keepalive = match value.to_ascii_lowercase().as_str() {
                    "off" | "0" => KEEPALIVE,
                    _ => value.parse::<u16>().ok().filter(|secs| *secs > 0).ok_or(ConfError::BadKeepalive)?,
                }
            }
            // What wg-quick does around the tunnel (routes, scripts, a port to listen on) has no
            // place inside an app, and what this does not know it leaves alone.
            _ => {}
        }
    }
    if interfaces == 0 {
        return Err(ConfError::NoInterface);
    }
    let private_key = private_key.ok_or(ConfError::NoPrivateKey)?;
    if addresses.is_empty() {
        return Err(ConfError::NoAddress);
    }
    if peers == 0 {
        return Err(ConfError::NoPeer);
    }
    let public_key = public_key.ok_or(ConfError::NoPublicKey)?;
    let endpoint = end.ok_or(ConfError::NoEndpoint)?;
    if allowed.is_empty() {
        return Err(ConfError::NoAllowed);
    }
    Ok(Conf { private_key, addresses, dns, mtu, public_key, preshared, endpoint, allowed, keepalive })
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY_A: &str = "YEocP0e2o5fEtSW1rqfHh4HrHn6lIMVPTmPNj0lVSkE=";
    const KEY_B: &str = "xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=";

    fn usual() -> String {
        format!(
            "[Interface]\n# Bouncing = 3\nPrivateKey = {KEY_A}\nAddress = 10.2.0.2/32, fd00::2/128\nDNS = 10.2.0.1, vpn.example\nMTU = 1380\n\n[Peer]\nPublicKey = {KEY_B}\nAllowedIPs = 0.0.0.0/0, ::/0\nEndpoint = nl.example.net:51820\nPersistentKeepalive = 30\n"
        )
    }

    #[test]
    fn reads_a_providers_file() {
        let conf = parse(&usual()).unwrap();
        assert_eq!(conf.addresses.len(), 2);
        assert_eq!(conf.addresses[0], Net { addr: "10.2.0.2".parse().unwrap(), bits: 32 });
        assert_eq!(conf.dns, vec!["10.2.0.1".parse::<IpAddr>().unwrap()]);
        assert_eq!(conf.mtu, 1380);
        assert_eq!(conf.endpoint, ("nl.example.net".to_string(), 51820));
        assert_eq!(conf.keepalive, 30);
        assert!(conf.preshared.is_none());
        assert!(conf.carries("93.184.216.34".parse().unwrap()));
        assert!(conf.carries("2606:4700::1".parse().unwrap()));
    }

    #[test]
    fn a_kind_of_address_the_file_leaves_no_way_for() {
        let v6: IpAddr = "2606:4700::1".parse().unwrap();
        let v4: IpAddr = "93.184.216.34".parse().unwrap();
        // Everything, both kinds: nothing is shut.
        let both = parse(&usual()).unwrap();
        assert!(!both.shuts(v6) && !both.shuts(v4));
        // All of IPv4 and no word of IPv6, as most providers write it: IPv6 is shut, not left to go straight.
        let only_v4 = parse(&usual().replace("0.0.0.0/0, ::/0", "0.0.0.0/0")).unwrap();
        assert!(only_v4.shuts(v6) && !only_v4.shuts(v4) && !only_v4.carries(v6));
        let only_v6 = parse(&usual().replace("0.0.0.0/0, ::/0", "::/0")).unwrap();
        assert!(only_v6.shuts(v4) && !only_v6.shuts(v6));
        // Some networks only: the rest goes as the phone goes, either kind.
        let some = parse(&usual().replace("0.0.0.0/0, ::/0", "10.0.0.0/8")).unwrap();
        assert!(!some.shuts(v6) && !some.shuts(v4));
        // All of IPv4 and a network of IPv6 named: the file spoke of IPv6, the rest of it goes straight.
        let named = parse(&usual().replace("0.0.0.0/0, ::/0", "0.0.0.0/0, fd00::/8")).unwrap();
        assert!(!named.shuts(v6));
    }

    #[test]
    fn reads_it_however_it_is_written() {
        let text = format!("\u{feff}[interface]\r\nprivatekey={KEY_A}\r\nADDRESS=10.0.0.2\r\n[PEER]\r\npublickey={KEY_B}\r\nPresharedKey = {KEY_A}\r\nallowedips=10.0.0.0/24\r\nendpoint=[2001:db8::1]:443\r\n");
        let conf = parse(&text).unwrap();
        assert_eq!(conf.addresses[0].bits, 32);
        assert_eq!(conf.mtu, MTU);
        assert_eq!(conf.keepalive, KEEPALIVE);
        assert_eq!(conf.endpoint, ("2001:db8::1".to_string(), 443));
        assert!(conf.preshared.is_some());
        assert!(conf.carries("10.0.0.77".parse().unwrap()));
        assert!(!conf.carries("10.0.1.1".parse().unwrap()));
        assert!(!conf.carries("2001:db8::1".parse().unwrap()));
    }

    #[test]
    fn says_what_is_wrong() {
        let without = |line: &str| usual().lines().filter(|l| !l.starts_with(line)).collect::<Vec<_>>().join("\n");
        assert_eq!(parse(""), Err(ConfError::NoInterface));
        assert_eq!(parse("PrivateKey = x"), Err(ConfError::NoInterface));
        assert_eq!(parse(&without("PrivateKey")), Err(ConfError::NoPrivateKey));
        assert_eq!(parse(&without("Address")), Err(ConfError::NoAddress));
        assert_eq!(parse(&without("PublicKey")), Err(ConfError::NoPublicKey));
        assert_eq!(parse(&without("Endpoint")), Err(ConfError::NoEndpoint));
        assert_eq!(parse(&without("AllowedIPs")), Err(ConfError::NoAllowed));
        assert_eq!(parse(&usual().replace(KEY_A, "short")), Err(ConfError::BadPrivateKey));
        assert_eq!(parse(&usual().replace(KEY_B, "AAAA")), Err(ConfError::BadPublicKey));
        assert_eq!(parse(&usual().replace("10.2.0.2/32", "10.2.0.2/33")), Err(ConfError::BadAddress));
        assert_eq!(parse(&usual().replace("0.0.0.0/0", "everything")), Err(ConfError::BadAllowed));
        assert_eq!(parse(&usual().replace(":51820", "")), Err(ConfError::BadEndpoint));
        assert_eq!(parse(&usual().replace(":51820", ":0")), Err(ConfError::BadEndpoint));
        assert_eq!(parse(&usual().replace("1380", "90000")), Err(ConfError::BadMtu));
        assert_eq!(parse(&usual().replace("10.2.0.1,", "10.2.0.999,")), Err(ConfError::BadDns));
        assert_eq!(parse(&usual().replace("= 30", "= soon")), Err(ConfError::BadKeepalive));
        let two = format!("{}\n[Peer]\nPublicKey = {KEY_B}\nAllowedIPs = 10.0.0.0/8\nEndpoint = b.example:1\n", usual());
        assert_eq!(parse(&two), Err(ConfError::ManyPeers));
        let first = usual();
        let (head, _) = first.split_once("[Peer]").unwrap();
        assert_eq!(parse(head), Err(ConfError::NoPeer));
    }

    #[test]
    fn a_network_holds_only_its_own() {
        let all = net("0.0.0.0/0").unwrap();
        assert!(all.holds("192.168.1.9".parse().unwrap()));
        assert!(!all.holds("::1".parse().unwrap()));
        let home = net("192.168.1.0/24").unwrap();
        assert!(home.holds("192.168.1.255".parse().unwrap()));
        assert!(!home.holds("192.168.2.1".parse().unwrap()));
        let six = net("fd00::/8").unwrap();
        assert!(six.holds("fd12::1".parse().unwrap()));
        assert!(!six.holds("fe80::1".parse().unwrap()));
    }
}
