// Offline is deliberately a generic notice; never cache protected responses.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() =>
    new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>오프라인</title><h1>연결이 필요합니다</h1><p>오프라인에서는 보호 자료를 표시하지 않습니다. 연결 후 다시 로그인하고 승인 상태를 확인하세요.</p></html>',
      {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
