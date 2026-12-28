self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('push', olay => {
  const veri = olay.data ? olay.data.json() : {};
  olay.waitUntil(self.registration.showNotification(veri.baslik || 'Biz', {
    body: veri.metin || 'Seni merak etti 👉',
    icon: './icon-192.png',
    vibrate: [200, 100, 200]
  }));
});

self.addEventListener('notificationclick', olay => {
  olay.notification.close();
  olay.waitUntil(clients.matchAll({ type: 'window' }).then(pencereler => {
    const acik = pencereler.find(p => p.url.startsWith(self.registration.scope));
    return acik ? acik.focus() : clients.openWindow('./');
  }));
});
