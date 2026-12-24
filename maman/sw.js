const V='maman-v3.19';const F=['./','./index.html','./arbre.js','./jeux.js','./fetes.js','./commun.js','./seule.js','./app.js','./style.css','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(Promise.all([caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))),self.registration.navigationPreload?self.registration.navigationPreload.enable().catch(()=>{}):0]).then(()=>self.clients.claim()))});
const garder=async(q,c)=>{try{const x=await caches.open(V);await x.put(q,c)}catch(_e){/* cache plein ou refusé : la page marche quand même */}};
/* Seules les réponses réussies de l'app vont au cache (jamais une erreur ni une page de connexion). Jamais de copie des données du domaine (/__…) ni d'un envoi : seuls les fichiers de l'app vont dans le cache. */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.indexOf('/__')===0)return;
/* La page : le navigateur l'a déjà demandée lui-même (pré-chargement, avec le cookie du domaine) ; sinon on la demande. _v= et _upd= (contrôle de version, mise à jour forcée) : réseau direct, jamais au cache. */
const page=e.request.mode==='navigate',direct=/[?&](_v|_upd)=/.test(u.search);if(direct&&!page)return;
const net=page?Promise.resolve(e.preloadResponse).catch(()=>null).then(r=>r||fetch(e.request)):fetch(e.request);
e.respondWith(net.then(r=>{if(!direct&&r.ok&&r.type==='basic'){const c=r.clone();e.waitUntil(garder(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:page})))});
/* Rappels reçus même application fermée (envoyés par le domaine) ; un toucher ouvre le carnet. */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){}
e.waitUntil(self.registration.showNotification(String(d.title||'Mon Carnet').slice(0,80),{body:String(d.body||'').slice(0,200),tag:d.tag||'carnet',renotify:true,requireInteraction:d.requireInteraction!==false,icon:'./icon-192.png',badge:'./icon-192.png',vibrate:[300,150,300],lang:'fr'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')))});
