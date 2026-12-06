/* Service worker — Autorizações Shopping Popular
   v2: a página (index.html) vem SEMPRE da rede, para que atualizações
   publicadas apareçam na hora. O cache serve só de reserva offline. */
const CACHE = 'autorizacoes-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.hostname.endsWith('.supabase.co')) return;   // dados sempre ao vivo
  if (e.request.method !== 'GET') return;

  const ehPagina = e.request.mode === 'navigate' ||
                   e.request.destination === 'document' ||
                   url.pathname.endsWith('.html') ||
                   url.pathname === '/';

  // Página: rede primeiro (garante que a versão publicada apareça)
  if (ehPagina) {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copia = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
          return res;
        })
        .catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Demais arquivos: cache primeiro (ícones, manifest)
  e.respondWith(
    caches.match(e.request).then(hit =>
      hit || fetch(e.request).then(res => {
        if (res.ok && url.origin === location.origin) {
          const copia = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return res;
      })
    )
  );
});
