const CACHE='rcbs-order-picker-v0.9.17-brick-owl-spacing';
const ASSETS=['./','./index.html','./picker.css','./picker.js','./picker.css?v=0.9.17','./picker.js?v=0.9.17','./ui/icons.js','./ui/icons.css','./jszip.min.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/management-icon.png','./icons/icon-192.png?v=0.9.17','./icons/icon-512.png?v=0.9.17','./manifest.webmanifest?v=0.9.17'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rcbs-order-picker-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET') e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
