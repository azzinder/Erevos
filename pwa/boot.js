// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Erevos web app: the first script of the page (index.html, written by pwa/build.mjs). It starts
// the app only once the service worker (pwa/sw.js) serves it, so the app's code is always the
// signed release's, never whatever the server sends:
// - the first time, it installs the worker, which checks the release, and opens the page again
//   from it;
// - every time, it watches for a new worker that the browser fetched by itself, and checks that a
//   signed release lists it (README.md says how far that check goes);
// - it passes the worker's news to the app (lib/integrity.web.ts) as `erevos-integrity` events,
//   and keeps the last ones in `window.erevosIntegrity`;
// - it watches the app start, and says so on a screen of its own, with a button to try again,
//   when the app does not show (watchApp below): the page is never left blank with nothing to read.
// On an iPhone, in Safari, it first shows how to add Erevos to the home screen.
(() => {
  const script = document.currentScript;
  const entry = script?.dataset.entry;
  const news = [];
  window.erevosIntegrity = news;

  function say(message) {
    news.push(message);
    window.dispatchEvent(new CustomEvent('erevos-integrity', { detail: message }));
  }

  function screen(title, text, action) {
    const box = document.createElement('div');
    box.className = 'erevos-boot';
    const heading = document.createElement('h1');
    heading.textContent = title;
    box.append(heading);
    for (const line of [].concat(text)) {
      const p = document.createElement('p');
      p.textContent = line;
      box.append(p);
    }
    if (action) {
      const button = document.createElement('button');
      button.textContent = action.label;
      button.onclick = () => {
        box.remove();
        action.run();
      };
      box.append(button);
    }
    document.querySelector('.erevos-boot')?.remove();
    document.body.append(box);
    return box;
  }

  // The app's words, before the app is there to say them: in the phone's language, as the app's
  // first start takes it (app/lib/i18n.ts langOf), English for any other. The buttons are the
  // app's own 'Try again' (app/i18n/<lang>/), so both say it the same way.
  const WORDS = {
    en: {
      start: 'Erevos did not start',
      stopped: 'Erevos stopped',
      notLoaded: 'Its code did not load on this device.',
      threw: 'It ran into an error as it started.',
      slow: 'It has shown nothing for half a minute.',
      crashed: 'An error closed it.',
      safe: 'Nothing is lost: your chats stay on this device, and trying again deletes nothing.',
      again: 'Try again',
      details: 'Details',
    },
    el: {
      start: 'Το Erevos δεν ξεκίνησε',
      stopped: 'Το Erevos σταμάτησε',
      notLoaded: 'Ο κώδικάς του δεν φόρτωσε σε αυτή τη συσκευή.',
      threw: 'Βρήκε ένα σφάλμα καθώς ξεκινούσε.',
      slow: 'Δεν έδειξε τίποτα για μισό λεπτό.',
      crashed: 'Ένα σφάλμα το έκλεισε.',
      safe: 'Δεν χάθηκε τίποτα: οι συνομιλίες σου μένουν σε αυτή τη συσκευή, και η νέα προσπάθεια δεν σβήνει τίποτα.',
      again: 'Δοκίμασε ξανά',
      details: 'Λεπτομέρειες',
    },
    de: {
      start: 'Erevos ist nicht gestartet',
      stopped: 'Erevos wurde beendet',
      notLoaded: 'Sein Code wurde auf diesem Gerät nicht geladen.',
      threw: 'Beim Start ist ein Fehler aufgetreten.',
      slow: 'Seit einer halben Minute zeigt es nichts an.',
      crashed: 'Ein Fehler hat es geschlossen.',
      safe: 'Nichts ist verloren: Deine Chats bleiben auf diesem Gerät, und ein neuer Versuch löscht nichts.',
      again: 'Erneut versuchen',
      details: 'Details',
    },
    es: {
      start: 'Erevos no se inició',
      stopped: 'Erevos se detuvo',
      notLoaded: 'Su código no se cargó en este dispositivo.',
      threw: 'Encontró un error al iniciarse.',
      slow: 'No ha mostrado nada en medio minuto.',
      crashed: 'Un error lo cerró.',
      safe: 'No se perdió nada: tus chats siguen en este dispositivo, y volver a intentarlo no borra nada.',
      again: 'Volver a intentarlo',
      details: 'Detalles',
    },
    fr: {
      start: 'Erevos n’a pas démarré',
      stopped: 'Erevos s’est arrêté',
      notLoaded: 'Son code ne s’est pas chargé sur cet appareil.',
      threw: 'Une erreur est survenue au démarrage.',
      slow: 'Rien ne s’est affiché depuis une demi-minute.',
      crashed: 'Une erreur l’a fermé.',
      safe: 'Rien n’est perdu : tes discussions restent sur cet appareil, et réessayer n’efface rien.',
      again: 'Réessayer',
      details: 'Détails',
    },
    it: {
      start: 'Erevos non si è avviato',
      stopped: 'Erevos si è fermato',
      notLoaded: 'Il suo codice non si è caricato su questo dispositivo.',
      threw: 'Ha incontrato un errore durante l’avvio.',
      slow: 'Non ha mostrato nulla per mezzo minuto.',
      crashed: 'Un errore lo ha chiuso.',
      safe: 'Non si è perso nulla: le tue chat restano su questo dispositivo, e riprovare non cancella nulla.',
      again: 'Riprova',
      details: 'Dettagli',
    },
    pt: {
      start: 'O Erevos não iniciou',
      stopped: 'O Erevos parou',
      notLoaded: 'O código dele não carregou neste dispositivo.',
      threw: 'Ele encontrou um erro ao iniciar.',
      slow: 'Ele não mostrou nada por meio minuto.',
      crashed: 'Um erro o fechou.',
      safe: 'Nada se perdeu: suas conversas continuam neste dispositivo, e tentar de novo não apaga nada.',
      again: 'Tentar de novo',
      details: 'Detalhes',
    },
    sh: {
      start: 'Erevos se nije pokrenuo',
      stopped: 'Erevos se zaustavio',
      notLoaded: 'Njegov kod se nije učitao na ovom uređaju.',
      threw: 'Naišao je na grešku pri pokretanju.',
      slow: 'Pola minute nije ništa prikazao.',
      crashed: 'Greška ga je zatvorila.',
      safe: 'Ništa nije izgubljeno: vaši razgovori ostaju na ovom uređaju, a ponovni pokušaj ništa ne briše.',
      again: 'Pokušajte ponovo',
      details: 'Detalji',
    },
  };

  function words() {
    let code = 'en';
    try {
      code = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().split(/[-_]/)[0];
    } catch {
      // English, then.
    }
    if (['sr', 'hr', 'bs', 'cnr'].includes(code)) code = 'sh';
    return Object.prototype.hasOwnProperty.call(WORDS, code) ? WORDS[code] : WORDS.en;
  }

  // How long a slow phone may take to show the app's first screen, and how long the app has to show
  // one after an error as it starts, before the screen says it did not start.
  const SLOW_MS = 30_000;
  const AFTER_ERROR_MS = 3_000;

  // Watches the app's start, from the moment its script goes on the page: if the script does not
  // load, if the app throws and shows nothing, if it shows nothing for SLOW_MS, or if an error later
  // takes the whole app off the page (React then leaves #root empty), a screen says so, with the
  // last error, and a button that opens Erevos again. The screen goes once the app shows after all.
  function watchApp(app) {
    const root = document.getElementById('root');
    if (!root) return;
    const word = words();
    let shown = false;
    let told = '';
    let error = '';
    let box = null;
    const stuck = (kind, title, line) => {
      told = kind;
      box = screen(title, [line, word.safe].concat(error ? `${word.details}: ${error}` : []), {
        label: word.again,
        run: () => window.location.reload(),
      });
    };
    const showing = () => root.textContent.trim() !== '' || root.querySelector('img, svg, canvas, video, input, textarea') !== null;
    const slow = setTimeout(() => {
      if (!shown && !told) stuck('slow', word.start, word.slow);
    }, SLOW_MS);
    // Once the app shows, only whether it is still on the page is watched, which costs nothing.
    const gone = new MutationObserver(() => {
      if (root.childElementCount === 0 && told !== 'stopped') stuck('stopped', word.stopped, word.crashed);
    });
    const start = new MutationObserver(() => {
      if (shown || !showing()) return;
      shown = true;
      clearTimeout(slow);
      start.disconnect();
      box?.remove();
      box = null;
      told = '';
      gone.observe(root, { childList: true });
    });
    start.observe(root, { childList: true, subtree: true, characterData: true });
    window.addEventListener('error', (event) => {
      error = String(event.message || event.error?.message || event.error || '').slice(0, 300);
      if (shown || told) return;
      setTimeout(() => {
        if (!shown && !told) stuck('threw', word.start, word.threw);
      }, AFTER_ERROR_MS);
    });
    window.addEventListener('unhandledrejection', (event) => {
      error = String(event.reason?.message ?? event.reason ?? '').slice(0, 300);
    });
    app.onerror = () => {
      if (shown) return;
      clearTimeout(slow);
      stuck('not-loaded', word.start, word.notLoaded);
      // What the worker answered for it (pwa/sw.js serve), to show with it.
      fetch(entry, { cache: 'no-store' })
        .then(async (response) => (response.ok ? '' : `${response.status} ${(await response.text()).slice(0, 200)}`.trim()))
        .catch((reason) => String(reason?.message ?? reason))
        .then((detail) => {
          if (!detail || shown || told !== 'not-loaded') return;
          error = detail;
          stuck('not-loaded', word.start, word.notLoaded);
        });
    };
  }

  function startApp() {
    document.querySelector('.erevos-boot')?.remove();
    const app = document.createElement('script');
    app.src = entry;
    app.defer = true;
    watchApp(app);
    document.body.append(app);
  }

  /** Asks the worker in charge, and waits for its answer. */
  function ask(question) {
    const worker = navigator.serviceWorker.controller;
    if (!worker) return Promise.resolve(null);
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = (event) => resolve(event.data);
      worker.postMessage(question, [channel.port2]);
      setTimeout(() => resolve(null), 20_000);
    });
  }
  window.erevosWorker = ask;

  async function hashOf(url) {
    const bytes = await (await fetch(url, { cache: 'no-store' })).arrayBuffer();
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  let checkedLoader = false;

  // A new worker, fetched by the browser: is it one a signed release lists?
  async function checkLoader() {
    if (checkedLoader || !navigator.serviceWorker.controller) return;
    checkedLoader = true;
    try {
      const answer = await ask({ erevos: 'check-loader', hash: await hashOf('/sw.js') });
      if (answer && !answer.known) say({ kind: 'bad-loader' });
    } catch {
      say({ kind: 'bad-loader' });
    }
  }

  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function install() {
    screen(
      'Add Erevos to your home screen',
      [
        'In Safari, tap Share, then Add to Home Screen, then open Erevos from there.',
        'Installed, Erevos keeps its code on the phone and checks every update against the release key, and Safari keeps its data. In a Safari tab, Safari deletes it after 7 days without a visit, and the app on the home screen does not see it.',
      ],
      { label: 'Use it in Safari anyway', run: () => (sessionStorage.setItem('erevos-in-safari', '1'), begin()) },
    );
  }

  async function begin() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
      screen('Erevos cannot check itself here', [
        'This browser does not let Erevos keep and check its own code (it needs a service worker, over https). In a private window most browsers do not.',
        'Open Erevos in a normal window, or install it on the home screen.',
      ]);
      return;
    }
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.erevos) say(event.data.erevos);
    });
    if (navigator.serviceWorker.controller) {
      startApp();
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
        registration.addEventListener('updatefound', () => void checkLoader());
        if (registration.installing || registration.waiting) void checkLoader();
      } catch {
        // The worker in charge goes on serving the release it has.
      }
      return;
    }
    // The first start: the worker checks the release, keeps it, and takes over; then the page opens again from it.
    screen('Checking Erevos…', 'Erevos is fetching its code and checking it against the release key.');
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    const failed = (reason) =>
      screen('Erevos did not pass its check', ['Its code could not be fetched or did not match the signed release, so it was not started.', reason], {
        label: 'Try again',
        run: () => window.location.reload(),
      });
    let reason = '';
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.erevos?.kind === 'install-failed') reason = event.data.erevos.reason;
    });
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      const worker = registration.installing ?? registration.waiting;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant') setTimeout(() => failed(reason), 100);
      });
    } catch (error) {
      failed(String(error?.message ?? error));
    }
  }

  if (iphone && !installed && !sessionStorage.getItem('erevos-in-safari')) install();
  else void begin();
})();
