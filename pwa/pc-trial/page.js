// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The computer's side of the connection trial (app/lib/pc-trial.ts): one file, opened from the disk
// or from a server, with the core's Nostr wraps in it (pwa/pc-trial.mjs). It shows a code, takes the
// phone's description from a Nostr wrap, answers it, and once the two found each other, on the local
// network or at the phone's call server, sends a number every second and times it coming back. It
// keeps and loads nothing, asks no helper server for its address, and tries no other address.
(() => {
  const RELAYS = globalThis.EREVOS_TRIAL_RELAYS ?? ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net'];
  // A wrap's time is set back by up to an hour.
  const SINCE = 3600 + 600;
  const CODE_MS = 10 * 60_000;
  const FIND_MS = 25_000;
  const PING_MS = 1000;
  // A number not back within this is a silence.
  const LATE_MS = 5000;
  const GONE_MS = 60_000;
  const MOST = 8192;

  const el = (navigator.language || '').toLowerCase().startsWith('el');
  const say = (english, greek) => (el ? greek : english);
  const $ = (id) => document.getElementById(id);
  const core = globalThis.wasm_bindgen;
  const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const unhex = (text) => Uint8Array.from(text.match(/../g), (pair) => parseInt(pair, 16));
  const utf8 = (text) => new TextEncoder().encode(text);

  document.documentElement.lang = el ? 'el' : 'en';
  $('title').textContent = say('Connection trial', 'Δοκιμή σύνδεσης');
  $('what').textContent = say('It checks whether this computer and your phone find each other, on the Wi‑Fi or else through your server. No chats show here.', 'Ελέγχει αν ο υπολογιστής και το κινητό βρίσκονται μεταξύ τους, στο Wi‑Fi ή αλλιώς μέσα από τον server σου. Εδώ δεν φαίνονται συνομιλίες.');
  $('copy').textContent = say('Copy the result', 'Αντιγραφή αποτελέσματος');
  $('stop').textContent = say('Stop', 'Σταμάτα');
  $('again').textContent = say('Try again', 'Ξανά');

  const isLocal = (address) => {
    const a = address.toLowerCase();
    if (a.endsWith('.local')) return true;
    const v4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(a);
    if (v4) {
      const [x, y] = [Number(v4[1]), Number(v4[2])];
      return x === 10 || x === 127 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168) || (x === 169 && y === 254);
    }
    return a === '::1' || /^fe[89ab].*:/.test(a) || /^f[cd].*:/.test(a);
  };
  const isRelayed = (line) => / typ relay\b/i.test(line);
  // A description with its addresses on the local network and at the call server alone, and no
  // internet address of this computer anywhere else in it (lib/pc-trial.ts trialSdp).
  const trialSdp = (sdp) =>
    sdp
      .split(/\r?\n/)
      .filter((line) => !line.startsWith('a=candidate:') || isLocal(line.split(' ')[4] ?? '') || isRelayed(line))
      .map((line) => (line.startsWith('c=') ? 'c=IN IP4 0.0.0.0' : line.startsWith('a=candidate:') ? line.replace(/ raddr \S+ rport \d+/i, ' raddr 0.0.0.0 rport 0') : line))
      .join('\r\n');

  // The addresses a description says, each with how it is reached (udp, tcp; server: at the call server).
  // Not its kind of network: a phone's Wi-Fi was said with the cost of mobile data (a Pixel, 2026-12-28).
  const addressesOf = (sdp) => {
    const all = new Map();
    for (const line of trialSdp(sdp).split(/\r?\n/)) {
      if (!line.startsWith('a=candidate:')) continue;
      const [, , way, , address] = line.split(' ');
      const one = all.get(address) ?? { address, ways: [] };
      const how = isRelayed(line) ? 'server' : way.toLowerCase();
      if (!one.ways.includes(how)) one.ways.push(how);
      all.set(address, one);
    }
    return [...all.values()];
  };

  // Waits for a connection's addresses: its own come at once, the one at the call server (`server`)
  // a little later, but a browser may say much later, or not at all, that they all did.
  const gathered = (connection, server = false) =>
    new Promise((done) => {
      const look = () => connection.iceGatheringState === 'complete' && done();
      connection.onicegatheringstatechange = look;
      connection.onicecandidate = ({ candidate }) => candidate?.candidate && (!server || isRelayed(candidate.candidate)) && setTimeout(done, 500);
      setTimeout(done, server ? 6000 : 3000);
      look();
    });

  // Whether this browser lets a page use the local network at all: some settings, and add-ons that
  // keep WebRTC from telling addresses, leave it none, and then only the call server is left.
  async function canReach() {
    const connection = new RTCPeerConnection({ iceServers: [] });
    try {
      connection.createDataChannel('look');
      await connection.setLocalDescription(await connection.createOffer());
      await gathered(connection);
      return addressesOf(connection.localDescription.sdp).length > 0;
    } finally {
      connection.close();
    }
  }

  let run = null;

  function show(kind, title, more = '') {
    $('state').className = kind;
    $('state').textContent = title;
    $('more').textContent = more;
  }

  // ---- One try ----

  function start() {
    const secretKey = core.nostrSecret();
    const me = {
      over: false,
      secretKey,
      key: hex(core.nostrPublic(secretKey)),
      secret: hex(crypto.getRandomValues(new Uint8Array(16))),
      sockets: new Map(),
      seen: new Set(),
      down: new Set(),
      timers: [],
      connection: null,
      data: null,
      taken: 0,
      open: 0,
      sent: new Map(),
      n: 0,
      back: 0,
      times: [],
      lastBack: 0,
      longest: 0,
      result: '',
      phone: [],
      said: null,
      hidden: false,
      way: '',
      tried: '',
    };
    run = me;
    for (const id of ['numbers', 'copy', 'again', 'stop']) $(id).hidden = true;
    $('copied').textContent = '';
    const qr = qrcode(0, 'M');
    qr.addData(`erevos://pc?n=${me.key}&s=${me.secret}`);
    qr.make();
    $('code').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    $('code').hidden = false;
    show('', say('Scan this with the phone', 'Σκάναρέ το με το κινητό'), say('In Erevos: Settings, For testing, Connection trial with a computer.', 'Στο Erevos: Ρυθμίσεις, Για δοκιμές, Δοκιμή σύνδεσης με υπολογιστή.'));
    void canReach().then((can) => (me.hidden = !can), () => {});
    for (const url of RELAYS) read(me, url);
    me.timers.push(setTimeout(() => !me.taken && end(me, 'code'), CODE_MS));
  }

  function read(me, url) {
    if (me.over || me.taken) return;
    let socket;
    try {
      socket = new WebSocket(url);
    } catch {
      return failed(me, url);
    }
    me.sockets.set(url, socket);
    socket.onopen = () => {
      me.down.delete(url);
      socket.send(JSON.stringify(['REQ', 'pc', { kinds: [1059], '#p': [me.key], since: Math.floor(Date.now() / 1000) - SINCE }]));
    };
    socket.onmessage = ({ data }) => {
      try {
        const [type, , event] = JSON.parse(data);
        if (type === 'EVENT') came(me, event);
      } catch {
        // Not a frame of a Nostr server.
      }
    };
    socket.onclose = () => failed(me, url);
  }

  function failed(me, url) {
    if (me.over || me.taken) return;
    me.down.add(url);
    if (me.down.size === RELAYS.length) show('bad', say('No connection for the introduction', 'Δεν γίνεται η γνωριμία'), say('This computer reaches none of the servers for it. Trying again.', 'Ο υπολογιστής δεν φτάνει κανέναν server για τη γνωριμία. Ξαναδοκιμάζω.'));
    me.timers.push(setTimeout(() => read(me, url), 5000));
  }

  function came(me, event) {
    if (me.over || me.taken || !event || me.seen.has(event.id)) return;
    me.seen.add(event.id);
    let message;
    try {
      const text = new TextDecoder().decode(core.nostrUnwrap(me.secretKey, utf8(JSON.stringify(event))).slice(40));
      if (text.length > MOST) return;
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (message?.v !== 1 || message.t !== 'pc' || message.s !== me.secret || typeof message.sdp !== 'string' || !/^[0-9a-f]{64}$/.test(message.to)) return;
    me.taken = Date.now();
    $('code').hidden = true;
    $('stop').hidden = false;
    show('', say('The phone answered. Looking for it…', 'Το κινητό απάντησε. Το ψάχνω…'));
    answer(me, message, turnOf(message.turn)).catch((error) => end(me, 'failed', String(error?.message ?? error)));
  }

  // The phone's call server, when it said one, and only in shape.
  function turnOf(turn) {
    if (!turn || typeof turn.username !== 'string' || typeof turn.credential !== 'string' || !Array.isArray(turn.urls)) return null;
    const urls = turn.urls.filter((url) => typeof url === 'string' && /^turns?:[^\s]+$/.test(url)).slice(0, 4);
    return urls.length ? { urls, username: turn.username, credential: turn.credential } : null;
  }

  async function answer(me, { sdp, to }, turn) {
    const connection = new RTCPeerConnection({ iceServers: turn ? [turn] : [] });
    me.connection = connection;
    me.phone = addressesOf(sdp);
    const data = connection.createDataChannel('erevos-pc-trial', { negotiated: true, id: 9, ordered: true });
    me.data = data;
    data.onopen = () => opened(me);
    data.onmessage = (event) => pong(me, event.data);
    data.onclose = () => end(me, 'cut');
    connection.onconnectionstatechange = () => connection.connectionState === 'failed' && end(me, me.open ? 'cut' : 'find');
    me.timers.push(setTimeout(() => !me.open && end(me, 'find'), FIND_MS));
    me.timers.push(setInterval(() => !me.over && void tries(me).catch(() => {}), PING_MS));
    await connection.setRemoteDescription({ type: 'offer', sdp: trialSdp(sdp) });
    await connection.setLocalDescription(await connection.createAnswer());
    await gathered(connection, turn !== null);
    me.said = addressesOf(connection.localDescription.sdp).length;
    if (me.over) return;
    const text = JSON.stringify({ v: 1, t: 'pc', s: me.secret, sdp: trialSdp(connection.localDescription.sdp) });
    const time = new Uint8Array(8);
    new DataView(time.buffer).setBigUint64(0, BigInt(Math.floor(Date.now() / 1000)));
    const event = new TextDecoder().decode(core.nostrWrap(unhex(to), utf8(text), time));
    let went = 0;
    for (const socket of me.sockets.values()) {
      if (socket.readyState !== WebSocket.OPEN) continue;
      socket.send(`["EVENT",${event}]`);
      went += 1;
    }
    if (!went) throw new Error('no server open');
  }

  function opened(me) {
    if (me.over) return;
    me.open = Date.now();
    me.lastBack = me.open;
    for (const socket of me.sockets.values()) socket.close();
    $('numbers').hidden = false;
    $('copy').hidden = false;
    me.timers.push(setInterval(() => ping(me), PING_MS));
    ping(me);
    draw(me);
  }

  function ping(me) {
    if (me.over) return;
    const now = Date.now();
    if (now - me.lastBack > GONE_MS) return end(me, 'cut');
    if (me.data.readyState === 'open') {
      me.n += 1;
      me.sent.set(me.n, performance.now());
      me.data.send(String(me.n));
    }
    draw(me);
  }

  function pong(me, value) {
    if (me.over) return;
    if (value === 'bye') return end(me, 'phone');
    const at = me.sent.get(Number(value));
    if (at === undefined) return;
    me.sent.delete(Number(value));
    me.times.push(performance.now() - at);
    if (me.times.length > 3600) me.times.shift();
    me.back += 1;
    const now = Date.now();
    me.longest = Math.max(me.longest, now - me.lastBack);
    me.lastBack = now;
    draw(me);
  }

  const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const seconds = (ms) => `${(ms / 1000).toFixed(1)} ${say('s', 'δευτ.')}`;

  function numbers(me, until) {
    const sorted = [...me.times].sort((a, b) => a - b);
    const middle = sorted.length ? Math.round(sorted[Math.floor(sorted.length / 2)]) : null;
    return [
      [say('Found each other in', 'Βρέθηκαν σε'), seconds(me.open - me.taken)],
      [say('Connected for', 'Συνδεδεμένα για'), clock(until - me.open)],
      [say('There and back', 'Πήγαινε και έλα'), middle === null ? '…' : `${middle} ms`],
      [say('Longest silence', 'Μεγαλύτερη σιωπή'), seconds(Math.max(me.longest, until - me.lastBack))],
      [say('Went and came back', 'Πήγαν και γύρισαν'), `${me.back} / ${me.n}`],
      [say('Way', 'Δρόμος'), me.way === 'server' ? say('through the server', 'μέσα από τον server') : me.way === 'local' ? say('straight, on the Wi‑Fi', 'κατευθείαν, στο Wi‑Fi') : '…'],
    ];
  }

  function list(me, until) {
    $('numbers').replaceChildren(
      ...numbers(me, until).flatMap(([name, value]) => {
        const [dt, dd] = [document.createElement('dt'), document.createElement('dd')];
        dt.textContent = name;
        dd.textContent = value;
        return [dt, dd];
      }),
    );
  }

  function draw(me) {
    if (me.over) return;
    const quiet = Date.now() - me.lastBack > LATE_MS;
    if (quiet) show('bad', say('The phone is silent', 'Το κινητό δεν απαντά'), say('Waiting for it.', 'Το περιμένω.'));
    else show('good', say('Connected', 'Συνδέθηκαν'), say('Now lock the phone and leave it for five minutes.', 'Κλείδωσε τώρα το κινητό και άφησέ το πέντε λεπτά.'));
    list(me, Date.now());
  }

  const WHY = {
    code: ['The code ran out', 'Ο κωδικός έληξε', 'Make a new one with Try again.', 'Φτιάξε νέο με το «Ξανά».'],
    find: ['They did not find each other', 'Δεν βρέθηκαν μεταξύ τους', 'The introduction worked, but they met neither on the Wi‑Fi nor through the server.', 'Η γνωριμία έγινε, αλλά δεν συναντήθηκαν ούτε στο Wi‑Fi ούτε μέσα από τον server.'],
    hidden: ['This browser keeps pages off the local network', 'Ο browser δεν αφήνει τη σελίδα στο τοπικό δίκτυο', 'A setting or an add-on does it, such as «Prevent WebRTC from leaking local IP addresses» of uBlock Origin. Turn it off, or open this page in another browser.', 'Το κάνει μια ρύθμιση ή ένα πρόσθετο, όπως το «Prevent WebRTC from leaking local IP addresses» του uBlock Origin. Κλείσε το, ή άνοιξε τη σελίδα σε άλλο browser.'],
    cut: ['The connection was lost', 'Η σύνδεση χάθηκε', '', ''],
    phone: ['Stopped on the phone', 'Σταμάτησε από το κινητό', '', ''],
    stopped: ['Stopped', 'Σταμάτησε', '', ''],
    failed: ['It did not work', 'Δεν δούλεψε', '', ''],
  };

  // How far the two came in looking for each other, for the result: which tries went out, and
  // whether anything of the phone's reached this computer.
  async function tries(me) {
    const all = [];
    (await me.connection?.getStats())?.forEach((stat) => all.push(stat));
    const pairs = all.filter((stat) => stat.type === 'candidate-pair');
    const sum = (key) => pairs.reduce((n, pair) => n + (pair[key] ?? 0), 0);
    const transport = all.find((stat) => stat.type === 'transport' && stat.selectedCandidatePairId);
    const pair = pairs.find((one) => one.id === transport?.selectedCandidatePairId) ?? pairs.find((one) => one.nominated && one.state === 'succeeded');
    const kind = (id) => all.find((stat) => stat.id === id);
    const ends = pair ? [kind(pair.localCandidateId), kind(pair.remoteCandidateId)] : [];
    const servers = me.phone.filter(({ ways }) => ways.includes('server')).map(({ address }) => address);
    if (pair) me.way = ends.some((one) => one?.candidateType === 'relay' || servers.includes(one?.address)) ? 'server' : 'local';
    const here = all.filter((stat) => stat.type === 'local-candidate').length;
    // Given up on, the pairs go: what they came to before that stays.
    if (!pairs.length && me.tried) return;
    const states = pairs.map((pair) => pair.state).join(' ');
    me.tried = `here ${here}, said ${me.said}, pairs ${pairs.length} (${states}), sent ${sum('requestsSent')}, answered ${sum('responsesReceived')}, from the phone ${sum('requestsReceived')}`;
  }

  function end(me, why, error = '') {
    if (me.over) return;
    if (why === 'find' && me.hidden) why = 'hidden';
    void tries(me).catch(() => {});
    me.over = true;
    const at = Date.now();
    for (const timer of me.timers) clearTimeout(timer);
    for (const socket of me.sockets.values()) socket.close();
    try {
      if (why === 'stopped' && me.data?.readyState === 'open') me.data.send('bye');
    } catch {
      // Gone already.
    }
    // A moment for the last word to go.
    setTimeout(() => me.connection?.close(), 200);
    const [english, greek, moreEnglish, moreGreek] = WHY[why];
    $('code').hidden = true;
    $('stop').hidden = true;
    $('again').hidden = false;
    show(why === 'stopped' || why === 'phone' ? '' : 'bad', say(english, greek), error || say(moreEnglish, moreGreek));
    if (me.open) list(me, at);
    me.result = `${why}${error ? ` (${error})` : ''}`;
    $('copy').hidden = why === 'code';
  }

  function report(me) {
    const rows = me.open ? numbers(me, Date.now()).map(([name, value]) => `${name}: ${value}`) : [];
    return [`Erevos ${say('connection trial', 'δοκιμή σύνδεσης')}`, navigator.userAgent, `${say('State', 'Κατάσταση')}: ${me.result || 'on'}`, ...rows, ...(me.phone.length ? [`${say('Phone', 'Κινητό')}: ${me.phone.map(({ address, ways }) => `${address} ${ways.join('+')}`).join(', ')}`] : []), ...(me.tried ? [`${say('Tries', 'Προσπάθειες')}: ${me.tried}`] : [])].join('\n');
  }

  $('again').onclick = start;
  $('stop').onclick = () => run && end(run, 'stopped');
  $('copy').onclick = async () => {
    const text = report(run);
    try {
      await navigator.clipboard.writeText(text);
      $('copied').textContent = say('Copied.', 'Αντιγράφηκε.');
    } catch {
      // Not allowed for a page opened from the disk in some browsers: shown to be copied by hand.
      $('copied').textContent = text;
    }
  };

  try {
    const bytes = Uint8Array.from(atob($('core').textContent), (c) => c.charCodeAt(0));
    core.initSync({ module: bytes });
    if (!globalThis.RTCPeerConnection) throw new Error('no WebRTC');
    start();
  } catch (error) {
    show('bad', say('This browser cannot do it', 'Αυτός ο browser δεν μπορεί'), String(error?.message ?? error));
  }
})();
