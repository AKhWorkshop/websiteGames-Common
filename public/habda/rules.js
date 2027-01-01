/* The rules, shared by one-phone and network play. No drawing here.
   A round: a player picks a category (in turn) → everyone writes an answer. Someone who writes the true answer is told so and writes another.
   Then the choices are shown: always the number of players + 1 (the true answer, the players' answers, and the game's own fakes in place of repeats and blanks). */
const POINT_TRUTH=2,POINT_FOOL=1,TIE_MAX=3;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const digits=s=>String(s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6F0);
const norm=s=>digits(s).trim().replace(/[ً-ْـٰ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
  .replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim().replace(/^ال/,'').replace(/\s+ال/g,' ').replace(/^(مدينه|دوله|نهر|سوره|شركه|سيدنا|نبي) (?=\S)/,'').replace(/^ال/,'').toLowerCase();
/* one letter different still counts as the same word, when the word is long enough */
function nearWord(a,b){if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1||/\d/.test(a+b))return false;
  let i=0;while(i<a.length&&a[i]===b[i])i++;let x=a.length-1,y=b.length-1;while(x>=i&&y>=i&&a[x]===b[y]){x--;y--}return x-i<1&&y-i<1}
/* names we know are never taken for a misspelling of each other (بولندا / هولندا) */
const KNOWN=new Set();function learn(){KNOWN.clear();for(const q of Q)for(const t of[q.a,...q.alt,...(POOL[q.k]||(/^(num|year)$/.test(q.k)?'':q.k)).split('|')])KNOWN.add(norm(t))}
learn();
const same=(a,b)=>{a=norm(a);b=norm(b);if(a===b)return true;if(KNOWN.has(a)&&KNOWN.has(b))return false;
  const x=a.split(' '),y=b.split(' ');return x.length===y.length&&x.every((w,i)=>nearWord(w,y[i]))};
const isNum=q=>q.k==='num'||q.k==='year';
/* what the answer looks like, told to the players: a number, or how many words and in which language */
const wordsIn=t=>String(t).trim().split(/\s+/).length,latin=t=>/[a-z]/i.test(t)&&!/[\u0621-\u064A]/.test(t);
function shape(q){if(q.k==='year')return'سنة بالأرقام';if(q.k==='num')return'رقم';const n=wordsIn(q.a);
  return(n===1?'كلمة واحدة':n===2?'كلمتان':n<11?n+' كلمات':n+' كلمة')+(latin(q.a)?' بالإنجليزية':' بالعربية')}
const WORDS={};['صفر','واحد|واحده','اثنان|اثنين|اثنتان|ثنتين','ثلاثه|ثلاث','اربعه|اربع','خمسه|خمس','سته|ست','سبعه|سبع','ثمانيه|ثمان|ثماني','تسعه|تسع','عشره|عشر'].forEach((w,i)=>w.split('|').forEach(x=>WORDS[x]=i));
function number(t){const s=digits(t).replace(/(\d)[,،٬\s](?=\d{3})/g,'$1'),m=s.match(/\d+/);if(m)return String(+m[0]);
  for(const w of norm(s).split(' '))if(w in WORDS)return String(WORDS[w]);return null}
const isTrue=(q,t)=>isNum(q)?number(t)===q.a:[q.a,...q.alt].some(x=>same(x,t));
const seenKey='kalak-seen';
const seenGet=()=>{try{return new Set(JSON.parse(localStorage.getItem(seenKey))||[])}catch(e){return new Set()}};
const seenPut=s=>{try{localStorage.setItem(seenKey,JSON.stringify([...s]))}catch(e){}};
/* a new question of this category; once all were asked the category starts over */
function draw(cat){const seen=seenGet(),all=Q.filter(q=>q.c===cat);let left=all.filter(q=>!seen.has(q.id));
  if(!left.length){all.forEach(q=>seen.delete(q.id));left=all}
  const q=left[Math.random()*left.length|0];seen.add(q.id);seenPut(seen);return q}
/* n fake answers of the game's own, none true and none already used */
function fakes(q,used,n){const out=[],bad=t=>isTrue(q,t)||[...used,...out].some(u=>isNum(q)?u===t:same(u,t));
  const take=list=>{for(const t of shuffle(list)){if(out.length>=n)return;if(!bad(t))out.push(t)}};
  if(isNum(q)){const a=+q.a,near=[],far=[],now=new Date().getFullYear();
    if(q.k==='year')for(let d=1;d<=30;d++){(d<=14?near:far).push(a-d);if(a+d<=now)(d<=14?near:far).push(a+d)}
    else{const step=a>=1000?100:a>=300?10:a>=100?5:1;for(let d=1;d<=16;d++){for(const x of[a-d*step,a+d*step])if(x>0)(d<=6?near:far).push(x)}}
    take(near.map(String));take(far.map(String));return out}
  const kind=q.k,list=(POOL[kind]||kind).split('|');
  take(list.filter(t=>wordsIn(t)===wordsIn(q.a)&&latin(t)===latin(q.a)));take(list);   // first those of the shape the players were told
  if(out.length<n)take(Q.filter(x=>x.c===q.c&&!isNum(x)&&!POOL[x.k]).map(x=>x.a));
  if(out.length<n)take(Q.filter(x=>!isNum(x)&&x.c===q.c).map(x=>x.a));
  if(out.length<n)take(Q.filter(x=>!isNum(x)).map(x=>x.a));return out}   // a small category of the admin's own

function newGame(names,set){
  const K={p:names.map(name=>({name,score:0,out:false})),r:0,tie:0,rounds:set.rounds,cats:set.cats.slice(),turn:-1,ph:'cat'};
  const live=()=>K.p.map((_,i)=>i).filter(i=>!K.p[i].out);
  const act=()=>K.act.filter(i=>!K.p[i].out);
  const top=()=>{const l=live(),m=Math.max(...l.map(i=>K.p[i].score));return l.filter(i=>K.p[i].score===m)};
  const turnTo=()=>{do K.turn=(K.turn+1)%K.p.length;while(K.p[K.turn].out)};
  return Object.assign(K,{live,active:act,top,
    round(tied){K.q=null;K.lies={};K.knew={};K.picks={};K.opts=null;K.act=tied||live();K.ph='cat';
      if(tied)K.choose(K.cats[Math.random()*K.cats.length|0]);else turnTo()},
    /* the player whose turn it was to choose has left */
    fixTurn(){if(K.ph==='cat'&&K.p[K.turn].out)turnTo()},
    choose(c){if(K.ph!=='cat'||!K.cats.includes(c))return false;K.q=draw(c);K.ph='write';return true},
    /* '' = the time ran out: the game writes one for this player. Returns 'ok', 'true' (it is the right answer, write another), 'empty', 'num' */
    write(i,text,end){if(K.ph!=='write'||K.lies[i]!=null||!act().includes(i))return'no';
      let t=String(text||'').replace(/\s+/g,' ').trim().slice(0,40);
      if(t&&isNum(K.q)){t=number(t);if(t==null&&!end)return'num'}
      if(t&&isTrue(K.q,t)){K.knew[i]=true;if(!end)return'true';t=''}
      if(!t&&!end)return'empty';K.lies[i]=t||'';return'ok'},
    written:()=>act().every(i=>K.lies[i]!=null),
    options(){if(K.opts)return K.opts;const a=act(),o=[];
      for(const i of a){const t=K.lies[i];if(!t)continue;const x=o.find(x=>isNum(K.q)?x.t===t:same(x.t,t));x?x.by.push(i):o.push({t,by:[i]})}
      for(const t of fakes(K.q,o.map(x=>x.t),a.length-o.length))o.push({t,by:[]});
      o.push({t:K.q.a,by:[],true:true});K.ph='pick';return K.opts=shuffle(o)},
    pick(i,k,end){if(K.ph!=='pick'||K.picks[i]!=null||!act().includes(i))return false;
      const o=K.opts[k];if(!o||o.by.includes(i)){if(!end)return false;k=-1}K.picks[i]=k;return true},
    picked:()=>act().every(i=>K.picks[i]!=null),
    score(){const gain=K.p.map(()=>0);for(const i of act()){const o=K.opts[K.picks[i]];if(!o)continue;if(o.true)gain[i]+=POINT_TRUTH;else o.by.forEach(j=>gain[j]+=POINT_FOOL)}
      live().forEach(i=>K.p[i].score+=gain[i]);K.ph='reveal';const n=i=>K.p[i].name,who=k=>act().filter(i=>K.picks[i]===k).map(n);
      const lies=K.opts.map((o,k)=>({t:o.t,by:o.by.map(n),pk:who(k),true:o.true})).filter(o=>!o.true).sort((a,b)=>b.pk.length-a.pk.length);
      return K.res={lies,truth:K.q.a,tpk:who(K.opts.findIndex(o=>o.true)),board:K.board(gain),next:K.after()}},
    board:gain=>live().map(i=>({name:K.p[i].name,score:K.p[i].score,gain:gain?gain[i]:0})).sort((a,b)=>b.score-a.score),
    /* what comes after this question: 'round', 'tie' or 'final' */
    after:()=>K.r+1<K.rounds?'round':top().length>1&&K.tie<TIE_MAX?'tie':'final',
    next(){const a=K.after();if(a==='final'){K.ph='final';return a}K.r++;if(a==='tie'){K.tie++;K.round(top())}else K.round();return a}
  })}
