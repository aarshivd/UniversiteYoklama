importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');

const swParams = new URL(self.location.href).searchParams;
const firebaseConfig = {
  apiKey: swParams.get('apiKey'),
  authDomain: swParams.get('authDomain'),
  projectId: swParams.get('projectId'),
  messagingSenderId: swParams.get('messagingSenderId'),
  appId: swParams.get('appId'),
};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  if (firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
  }

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = (payload.notification && payload.notification.title) || 'MTÜ Yoklama';
    const body = (payload.notification && payload.notification.body) || '';
    const url = (payload.data && payload.data.url) || '/';

    self.registration.showNotification(title, {
      body,
      icon: '/mtu-logo.png',
      badge: '/mtu-logo.png',
      data: { url },
      tag: payload.data && payload.data.tag,
      requireInteraction: payload.data && payload.data.priority === 'high',
    });
  });
} else {
  console.warn('[FCM SW] Firebase config missing in URL params; background notifications disabled.');
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
      return null;
    }),
  );
});
