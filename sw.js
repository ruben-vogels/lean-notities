// Zorgt dat de notitie-app zonder internet opent. Bewaart alleen de app zelf, nooit notities:
// die staan in de opslag van de browser en gaan nergens heen.
// Verhoog VERSIE bij elke wijziging van de app, dan haalt de telefoon de nieuwe bestanden op.
const VERSIE = 'lean-notities-v1';
const BESTANDEN = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIE).then((c) => c.addAll(BESTANDEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith('lean-notities-') && n !== VERSIE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Eerst wat er op de telefoon staat (werkt offline); op de achtergrond de nieuwste versie ophalen voor de volgende keer.
self.addEventListener('fetch', (e) => {
  const verzoek = e.request;
  if (verzoek.method !== 'GET' || new URL(verzoek.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSIE).then(async (c) => {
    const bewaard = await c.match(verzoek, { ignoreSearch: true });
    const vers = fetch(verzoek).then((antwoord) => {
      if (antwoord && antwoord.ok) c.put(verzoek, antwoord.clone());
      return antwoord;
    }).catch(() => null);
    if (bewaard) { e.waitUntil(vers); return bewaard; }
    return (await vers) || new Response('Geen verbinding en nog niet bewaard.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
