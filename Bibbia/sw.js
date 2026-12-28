
/*
 * BIBBIA - Service Worker
 * Modalità offline essenziale
 * Aggiornamento automatico al successivo avvio
 */

'use strict';

const CACHE_NAME = 'bibbia-shell-v280';
const RUNTIME_CACHE = 'bibbia-runtime-v1';

const FILES_TO_CACHE = [
  './',
  './index.html',
  './padri.js?v=233',
  './xref.js?v=234',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './mappa/index.html',
  './mappa/stile.js?v=5',
  './mappa/3d.html',
  './mappa/360.html',
  './mappa/vita.js?v=8',
  './mappa/vita/corteccia.jpg',
  './mappa/vita/modelli.json',
  './mappa/vita/modelli.bin',
  './mappa/vita/f0.png',
  './mappa/vita/f1.png',
  './mappa/vita/f2.png',
  './mappa/vita/f3.png',
  './mappa/mat/m0.jpg',
  './mappa/mat/m1.jpg',
  './mappa/mat/m2.jpg',
  './mappa/mat/m3.jpg',
  './mappa/tre-lavoro.js?v=8',
  './segpill.js?v=187',
  './tabbar.js?v=203',
  './scorri.js?v=193',
  './barre.js?v=164',
  './sfuma.js?v=203',
  './home-g.js?v=188',
  './data/meta.json',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/inter-latin-wght-italic.woff2',
  './fonts/inter-latin-ext-wght-normal.woff2',
  './fonts/inter-latin-ext-wght-italic.woff2',
  './storia/index.html',
  './fonts/web.css',
  './storia/data/people.json',
  './storia/data/events.json',
  './storia/data/events_it.json',
  './storia/data/dictplaces.json',
  './storia/data/books.json',
  './storia/data/dict/index.json',
  './mappa/data/places.json',
  './mappa/data/geo.json',
  './mappa/data/journeys.json',
  './mappa/data/base.json',
  './mappa/data/coasts.json',
  './mappa/data/periods.json',
  './mappa/data/territories.json'
];

/* INSTALLAZIONE */

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // 'reload': scarica dal server, senza riusare copie vecchie rimaste nel browser.
      await cache.addAll(FILES_TO_CACHE.map(url => new Request(url, { cache: 'reload' })));
    })()
  );

  // Le pagine vengono sempre rilette dalla rete (vedi sotto), quindi la nuova versione
  // puo' attivarsi subito: non resta "in attesa" e non genera falsi avvisi di aggiornamento.
  self.skipWaiting();
});

/* ATTIVAZIONE */

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith('bibbia-shell-') &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      // Non cancellare godeep-data-v1:
      // contiene i testi biblici scaricati dall'utente.

      await self.clients.claim();
    })()
  );
});

/* GESTIONE DELLE RICHIESTE */

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Non intercettare richieste verso altri siti.
  if (url.origin !== self.location.origin) return;

  // I contenuti scaricabili li salva l'app stessa: qui non si tiene una seconda copia.
  if (url.pathname.includes('/contenuti/')) return;

  /* PAGINA PRINCIPALE */

  if (request.mode === 'navigate') {
    // La mappa e' una pagina a se': ha una voce di cache propria,
    // altrimenti sostituirebbe la pagina principale.
    const key = url.pathname.endsWith('/mappa/360.html') ? './mappa/360.html' : url.pathname.endsWith('/mappa/3d.html') ? './mappa/3d.html' : url.pathname.endsWith('/mappa/3d-materiali.html') ? './mappa/3d-materiali.html' : url.pathname.includes('/mappa/') ? './mappa/index.html' : url.pathname.includes('/storia/') ? './storia/index.html' : './index.html';
    // Passaggi interni (verso Storia e Mappa, e ritorno): si mostra subito la copia
    // salvata e la si aggiorna in secondo piano. L'avvio dell'app resta "prima la rete".
    if (!key.includes('/3d') && (key !== './index.html' || /\/(storia|mappa)\//.test(request.referrer))) {
      event.respondWith(cachedFirst(event, key, request.url));
      return;
    }

    event.respondWith(
      (async () => {
        try {
          // Cerca sempre online la versione più recente.
          // 'no-cache' obbliga a controllare col server, cosi' non si riusa una copia vecchia della pagina.
          const response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });

          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);

            await cache.put(
              key,
              response.clone()
            );
          }

          return response;

        } catch (error) {
          // Senza Internet usa l'ultima versione salvata.
          const cache = await caches.open(CACHE_NAME);

          return (
            await cache.match(key)
          ) || Response.error();
        }
      })()
    );

    return;
  }

  /* DATI DI STORIA E MAPPA: anche questi subito dalla copia salvata */

  if (/\/(storia|mappa)\/data\//.test(url.pathname)) {
    event.respondWith(cachedFirst(event, request, request.url));
    return;
  }

  /* SCRIPT DELLE BARRE: fermano il disegno della pagina, quindi subito dalla copia salvata.
     La chiave comprende ?v=: quando cambia, la pagina nuova non riceve lo script vecchio.
     A ogni modifica di questi file va aumentato ?v= (nelle pagine e in FILES_TO_CACHE). */

  const script = url.pathname.match(/\/(barre|segpill|home-g|tabbar|sfuma|scorri)\.js$/);
  if (script) {
    event.respondWith(cachedFirst(event, './' + script[1] + '.js' + url.search, request.url));
    return;
  }

  /* RISORSE LOCALI */

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);

        if (
          response &&
          response.ok &&
          response.type === 'basic'
        ) {
          const cache = await caches.open(RUNTIME_CACHE);

          await cache.put(
            request,
            response.clone()
          );
        }

        return response;

      } catch (error) {
        // Prima controlla la cache delle risorse visitate.
        const runtime = await caches.open(RUNTIME_CACHE);

        const cached = await runtime.match(request);

        if (cached) return cached;

        // Poi controlla i testi biblici scaricati.
        const bibleData = await caches.open('godeep-data-v1');

        const downloaded = await bibleData.match(request);

        if (downloaded) return downloaded;

        // Infine prova la cache principale.
        const shell = await caches.open(CACHE_NAME);

        return (
          await shell.match(request)
        ) || Response.error();
      }
    })()
  );
});

/* Risponde dalla cache principale, se c'e', e intanto scarica la versione nuova. */
function cachedFirst(event, key, url) {
  const shell = caches.open(CACHE_NAME);
  const saved = shell.then(cache => cache.match(key));
  const fresh = saved.then(async () => {
    const response = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
    if (response.ok) await (await shell).put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  return saved.then(copy => copy || fresh);
}
