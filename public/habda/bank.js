/* The admin's own changes to the question bank (habda/edit.html), kept by the server and laid over questions.js:
   {x: {id: 0 = deleted, or {c,q,a,k,alt} = edited or new}, ren: {category of questions.js: its new name}} */
const BUILT=Q.map(x=>({...x})),BANK_KEY='habda-bank';
let CATS=[];
function applyBank(e){const x=(e&&e.x)||{},ren=(e&&e.ren)||{},has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),own=new Set(BUILT.map(q=>q.id));
  Q.length=0;
  for(const b of BUILT){if(has(x,b.id)){if(x[b.id])Q.push({...b,...x[b.id],id:b.id,st:'edit'})}else Q.push({...b,c:has(ren,b.c)?ren[b.c]:b.c})}
  for(const id in x)if(!own.has(id)&&x[id])Q.push({...x[id],id,st:'new'});
  CATS=[...new Set(Q.map(q=>q.c))];learn()}
/* the last copy on this device, then the server's if it answers soon. A later answer waits for the next visit: the questions never change during a game */
function loadBank(wait=2500){let on=true;try{applyBank(JSON.parse(localStorage.getItem(BANK_KEY)))}catch(e){applyBank(null)}
  const get=fetch(location.origin+'/questions/habda').then(r=>{if(!r.ok)throw 0;return r.json()}).then(e=>{try{localStorage.setItem(BANK_KEY,JSON.stringify(e))}catch(x){}if(on)applyBank(e)}).catch(()=>{});
  return Promise.race([get,new Promise(r=>setTimeout(r,wait))]).then(()=>{on=false})}
applyBank(null);
