// Mesure des écrans de l'arbre sur iPhone 13 (Chromium), famille FICTIVE, réseau coupé. Lecture seule.
// Usage : node serveur-local.cjs &  puis  node mesure-ecrans.cjs   (captures .png écrites dans le dossier courant)
const {chromium,devices}=require('playwright');
const fs=require('fs');const seed=require('./famille-fictive.cjs');

(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
 await ctx.addInitScript(s=>{localStorage.setItem('arbre_trust','1');localStorage.setItem('arbre_codehash','x');localStorage.setItem('arbre_me','');localStorage.setItem('arbre_v2_text',JSON.stringify(s));localStorage.setItem('arbre_visite','1');localStorage.setItem('arbre_visite_vue','1');},seed);
 const page=await ctx.newPage();
 await page.route(/^(?!http:\/\/localhost).*/,r=>r.abort());
 const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,100)));
 await page.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(3500);
 const mesure=async(nom)=>page.evaluate((nom)=>{
  const vis=e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&!e.closest('[hidden]');};
  const sel='button,a[href],input,select,textarea,[role=button],summary,.tab';
  const els=[...document.querySelectorAll(sel)].filter(vis);
  const tailles=els.map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height));});
  const petits=els.filter(e=>{const r=e.getBoundingClientRect();return Math.min(r.width,r.height)<44;}).map(e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:''))+':'+Math.round(Math.min(e.getBoundingClientRect().width,e.getBoundingClientRect().height)));
  return {nom,vue:document.body.dataset.vue,commandesVisibles:els.length,petits:petits.length,exPetits:petits.slice(0,8),hauteurPage:document.documentElement.scrollHeight,vh:innerHeight,ecrans:+(document.documentElement.scrollHeight/innerHeight).toFixed(1),scrollW:document.documentElement.scrollWidth,vw:innerWidth};
 },nom);
 const out=[];
 const shot=async(n)=>{await page.screenshot({path:n+'.png'});};
 out.push(await mesure('accueil'));await shot('01-accueil');
 for(const [nom,sel] of [['Arbre','#tabs .tab[data-view="tree"]'],['Personnes','#tabs .tab[data-view="list"]'],['Famille','#tabs .tab[data-view="proche"]']]){
   await page.click(sel);await page.waitForTimeout(900);out.push(await mesure(nom));await shot('02-'+nom);
 }
 // Vues
 await page.click('#tabs .tab[data-view="tree"]');await page.waitForTimeout(600);
 await page.click('#tabVues').catch(()=>{});await page.waitForTimeout(600);out.push(await mesure('Vues ouvertes'));await shot('03-vues');
 // Plus
 await page.click('#tabPlus').catch(()=>{});await page.waitForTimeout(500);out.push(await mesure('Plus ouvert'));await shot('04-plus');
 await page.keyboard.press('Escape');await page.waitForTimeout(300);
 for(const v of ['valider','completer','histoire','tools']){
   await page.evaluate(v=>{document.querySelector('#plusSheet .tab[data-view="'+v+'"]')?.click();},v).catch(()=>{});await page.waitForTimeout(900);out.push(await mesure('Plus>'+v));await shot('05-'+v);
 }
 console.log(JSON.stringify(out,null,1));console.log('ERREURS JS:',errs.length,errs.slice(0,3));
 await b.close();
})();
