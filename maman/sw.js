const V='maman-v3.11';const F=['./','./index.html','./jeux.js','./fetes.js','./commun.js','./app.js','./style.css','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
/* Seules les réponses réussies de l'app vont au cache (jamais une erreur ni une page de connexion). Jamais de copie des données du domaine (/__…) ni d'un envoi : seuls les fichiers de l'app vont dans le cache. */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.indexOf('/__')===0)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.type==='basic'){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)).catch(()=>{}))}return r}).catch(()=>caches.match(e.request)))});
