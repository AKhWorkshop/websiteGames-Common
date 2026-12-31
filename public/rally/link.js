// Two players over the network. Each device runs its own half: it moves its own paddle, decides its own hits,
// and judges the ball that comes to it. The other player's ball arrives as the state right after the stroke.
// The host keeps the score and sends it to both (net.show), so a player who drops and comes back gets it again.
// Hiding the page or walking away does not save a point: whoever has to play the ball has AWAY seconds, and SERVE seconds to serve.
// Everything sent is seen from the sender's side of the table; flip() turns it around.
const flip=v=>({...v,x:-v.x,z:1-v.z,vx:-v.vx,vz:-v.vz,side:-v.side})
const BALLKEYS=['x','y','z','vx','vy','vz','spin','side']
const NET={game:'rally',title:'تنس الطاولة',min:2,max:2,accent:'#C9A227',onAccent:'#141414',
 note:'لاعبان، كل واحد من جواله. افتح غرفة وأرسل الرابط إلى صديقك، أو ادخل برمز.',
 ready:()=>'اكتمل اللاعبان. الإرسال الأول للمضيف.',start:startLink,back:()=>openMenu('home')}
const AWAY=6,SERVE=30
function startLink(net){
 const seat=net.isHost?0:1,other=net.players[1-seat]
 let seen=-1,target=null,sentAt=0,lastPad='',claim=null,claimAt=0,stroke=0,turn=performance.now(),ended=false
 const say=a=>seat?net.toHost(a):net.all(a)
 // host only: the true score
 const table={n:0,first:0,score:[0,0],over:false,last:null},want=new Set()
 const show=()=>{for(const p of net.players)net.show(p.id,JSON.parse(JSON.stringify(table)))}
 function settle(r){   // r.win: 0 the host, 1 the guest; or r.let
  if(table.over)return
  table.n++;table.last=r
  if(!r.let){table.score[r.win]++;const [a,c]=table.score;table.over=Math.max(a,c)>=11&&Math.abs(a-c)>=2}
  show()
 }
 function rematch(who){want.add(who);if(want.size<2)return;want.clear();table.n++;table.first=1-table.first;table.score=[0,0];table.over=false;table.last=null;show()}
 link={name:other.name,seat,shift:seat,n:0,claimed:false,lag:()=>clamp((net.room.ping||0)/500,0,.5),
  toss(){say({k:'toss',n:seen,x:b.x})},
  hit(p){const v={};for(const k of BALLKEYS)v[k]=+b[k].toFixed(5);stroke=performance.now();say({k:'hit',n:seen,c:count,v,kind:b.kind,d:b.delivery??null,s:p.style,h:p.side,px:+p.x.toFixed(3)})},
  // the ball that came to me is finished: tell the host who won it
  call(side,why){if(claim)return;claim={k:'res',n:seen,win:side,why};link.claimed=true;claimAt=0;sendClaim()},
  let(){if(claim)return;claim={k:'res',n:seen,let:true};link.claimed=true;claimAt=0;sendClaim()},
  tick(dt){
   if(ended)return
   if(claim&&(claimAt+=dt)>1){claimAt=0;sendClaim()}
   sentAt+=dt
   if(sentAt>.05){sentAt=0;const a=[+player.x.toFixed(3),+player.z.toFixed(3),+player.y.toFixed(3),player.side],s=a.join();if(s!==lastPad){lastPad=s;say({k:'pad',a})}}
   if(target){const f=Math.min(1,dt*16);cpu.x+=(-target[0]-cpu.x)*f;cpu.z+=(1-target[1]-cpu.z)*f;cpu.y+=(target[2]-cpu.y)*f;cpu.side=target[3]}
   const left=Math.ceil(SERVE-(performance.now()-turn)/1000)
   if((phase==='ready'||phase==='toss')&&left<=10&&left>=0){const t=(serving?'إرسال '+other.name:'أرسل')+' خلال '+left;if($('notice').textContent!==t)$('notice').textContent=t}
  },
  again(){if(seat)net.toHost({k:'again'});else rematch(0);link.waiting=true;openMenu('over')},
  quit(){say({k:'bye'});ended=true;clearInterval(clock);setTimeout(()=>net.leave(),150);link=null;goHome()}
 }
 // The host's clock. A timer and not the drawing loop, which stops while the page is hidden.
 function watch(){
  if(ended||table.over||claim)return
  const t=performance.now()
  if(phase==='rally'){if(t-stroke>AWAY*1000)settle({win:b.last===0?0:1,why:'AWAY'})}
  else if(t-turn>SERVE*1000)settle({win:nextServer()?0:1,why:'TIME'})
 }
 const clock=seat?0:setInterval(watch,500)
 // the guest is still in an older point: a message was lost, send him the score again
 let told=0
 function remind(){if(!seat&&performance.now()-told>500){told=performance.now();net.show(other.id,JSON.parse(JSON.stringify(table)))}}
 function sendClaim(){if(seat)net.toHost(claim);else hostResult(claim,0)}
 function hostResult(r,who){if(r.n<table.n)return remind();if(r.n!==table.n||table.over)return;settle(r.let?{let:true}:{win:who?1-r.win:r.win,why:String(r.why||'').slice(0,20)})}
 function got(a){   // from the other player
  if(!a)return
  if(a.k==='pad'&&Array.isArray(a.a)&&a.a.length===4&&a.a.every(Number.isFinite)){target=a.a;return}
  if(a.n<seen)return remind()
  if(a.k==='bye')return stop(link&&link.name+' خرج من اللعبة.')
  if((a.k==='toss'||a.k==='hit')&&a.n===seen&&phase!=='over'&&!claim){
   if(phase==='point'||phase==='let'){serving=nextServer();phase='ready';reset()}   // he is a moment ahead of us
   if(a.k==='toss'){if(phase!=='ready'||!serving||!Number.isFinite(a.x))return;phase='toss';timer=0;b.x=-a.x;b.z=1;ui();return}
   if(!a.v||!BALLKEYS.every(k=>Number.isFinite(a.v[k]))||a.kind!=='serve'&&!strokes[a.kind])return
   if(a.kind==='serve'?phase==='rally'||!serving||!deliveries[a.d]:phase!=='rally'||b.last!==0)return
   stroke=performance.now();const was={x:b.x,y:b.y,z:b.z},v=flip(a.v)
   b={...v,last:1,bounces:0,serve:a.kind==='serve',kind:a.kind,delivery:a.d,net:null,rotation:0,ax:0,afterBounce:0}
   slip={x:was.x-b.x,y:was.y-b.y,z:was.z-b.z,t:1}
   phase='rally';count=a.c|0;cpu.style=String(a.s);cpu.strokeSide=cpu.side=a.h<0?-1:1;cpu.swing=1
   trail=[];burst(a.kind==='smash'?17:8);paddleImpact(b);ui()
  }
 }
 function stop(text){if(ended)return;ended=true;clearInterval(clock);net.leave();link=null;practice=false;newMatch();endText=text;openMenu('ended')}
 net.onView(v=>{
  if(ended||!v||v.n===seen)return
  const fresh=seen<0||v.n!==seen+1||!v.last;seen=v.n;link.n=v.n;claim=null;link.claimed=false;turn=performance.now()
  score=seat?[v.score[1],v.score[0]]:[...v.score];link.shift=(v.first+seat)%2;link.isOver=v.over
  if(v.last&&!v.last.let)winner=seat?1-v.last.win:v.last.win
  if(fresh){want.clear();link.waiting=false;serving=nextServer();phase=v.over?'over':'ready';reset();if(!v.over)closeMenu();else openMenu('over');return}
  timer=0;trail=[];phase=v.last.let?'let':'point';reason=v.last.why||'';ui()
 })
 net.onEvent(a=>{if(a&&a.k==='again'){link.asked=true;if(menuMode==='over')openMenu('over')}else got(a)})
 net.onEnd(t=>stop(t))
 if(!seat){
  net.onAction((a,id)=>{
   if(id===net.me||!a)return
   if(a.k==='res')hostResult(a,1)
   else if(a.k==='again'){if(table.over){link.asked=true;rematch(1);if(menuMode==='over'&&table.over)openMenu('over')}}
   else got(a)
  }).onDrop(()=>stop(other.name+' خرج من اللعبة.'))
 }
 practice=false;counted=true;slip=null;score=[0,0];serving=nextServer();phase='ready';reset();closeMenu()
 $('themName').textContent=other.name
 if(!seat)show()
}
let endText=''
