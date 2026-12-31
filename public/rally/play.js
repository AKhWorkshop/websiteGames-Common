const paths={
sound:'M0 5H3V4H5V2H7V14H5V12H3V11H0Z M9 5H11V6H12V10H11V11H9V9H10V7H9Z M11 1H13V2H14V4H15V5H16V11H15V12H14V14H13V15H11V13H12V12H13V10H14V6H13V4H12V3H11Z',
mute:'M0 5H3V4H5V2H7V14H5V12H3V11H0Z M9 5H11V6H12V7H13V6H14V5H16V7H15V8H14V9H15V10H16V12H14V11H13V10H12V11H11V12H9V10H10V9H11V8H10V7H9Z',
pause:'M3 2H7V14H3Z M10 2H14V14H10Z',
full:'M1 1H7V3H3V7H1Z M9 1H15V7H13V3H9Z M1 9H3V13H7V15H1Z M13 9H15V15H9V13H13Z',
exit:'M5 1H7V7H1V5H5Z M9 1H11V5H15V7H9Z M1 9H7V15H5V11H1Z M9 9H15V11H11V15H9Z',
start:'M3 1H5V2H7V3H9V4H11V5H13V6H15V10H13V11H11V12H9V13H7V14H5V15H3Z',
arrow:'M0 8H4V6H6V4H8V2H10V4H12V6H14V8H18V11H12V9H10V7H8V9H6V11H0Z',
help:'M3 2H19V4H21V7H22V14H18V12H16V11H6V12H4V14H0V7H1V4H3Z M5 4V6H3V8H5V10H7V8H9V6H7V4Z M14 7V9H16V7Z M17 4V6H19V4Z'
}
function icon(name){let w=name==='help'?22:name==='arrow'?18:16;return '<svg aria-hidden="true" viewBox="0 0 '+w+' 16"><path fill-rule="evenodd" d="'+paths[name]+'"/></svg>'}
// link: the other player over the network (link.js), or null against the computer
let link=null,slip=null
let phase='home',modal='',difficulty=1,muted=false,score=[0,0],serving=0,count=0,timer=0,now=0,winner=0,
player={},cpu={},b={},keys={},trail=[],sparks=[],last=0,tx=.41,tz=.045,shot='',drag=null,aiError=0,aiTarget=0,aiDelay=0,aiDepth=.99,practice=false,previewTime=0,selected="drive",lastShot=""
// FRONT is the usual forward stance; for a ball that drops near the net the paddle can go on to CLOSE, just before it
const BACK=-.12, MID=.045, FRONT=.225, CLOSE=.43, TOSS_TIME=1.65
// On a touch screen the finger holds the handle: the head stays above it, a little larger, and the handle hangs down.
const TOUCH_SIZE=1.3,GRIP=2.15
let touch=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
let serveAim=0,previewZ=MID,previewSide=1,lockedY=null,lastMouseY=null
function depthLabel(z){return z>.3?'عند الشبكة':z<-.025?'بعيد':z>.117?'قريب':'وسط'}
function positionFactor(z){return clamp((z-MID)/(z>MID?FRONT-MID:MID-BACK),-1,1)}
function handLabel(p){return p.side===1?'ضربة أمامية':'ضربة خلفية'}
const strokes={
 drive:  {label:'مباشرة',  color:'#ffdd71',speed:1.06,depth:.765,spin:.65,bias:.005,desc:'رد مستقيم متوسط السرعة'},
 topspin:{label:'دوران علوي', color:'#60ffb9',speed:1.22,depth:.79,spin:2.12,bias:.025,desc:'ترفع الكرة المنخفضة ثم تهبط بها سريعًا'},
 slice:  {label:'دوران سفلي',color:'#59eaff',speed:1.035,depth:.72,spin:-2.05,bias:-.01,desc:'تُبطئ الكرة بعد ارتدادها فتبقى قصيرة'},
 lob:    {label:'عالية',    color:'#e4aaff',speed:.64,depth:.775,spin:.13,bias:.008,desc:'قوس مرتفع يمنحك وقتًا للعودة'},
 smash:  {label:'ساحقة',  color:'#ff805e',speed:1.87,depth:.885,spin:.38,bias:.005,desc:'للكرات المرتفعة. أما المنخفضة فقد تصيب الشبكة'}
}
const reasons={NET:'في الشبكة',OUT:'خارج الطاولة',MISSED:'لم تُلحق الكرة','DOUBLE BOUNCE':'ارتدّت مرتين','SERVICE FAULT':'إرسال خاطئ',LOST:'تأخر الاتصال',SHORT:'لم تعبر الشبكة',TIME:'انتهى وقت الإرسال',AWAY:'توقف عن اللعب'}
// how many times in a row the player used the same stroke: the computer reads a stroke that keeps coming
let habit={kind:'',n:0}
let delivery=0,netTime=0,reason='',strikeWindow=false
const shotButtons=Array.from(document.querySelectorAll('[data-shot]'))
const shotNames=Object.keys(strokes)
function showShot(){
 let pending=style()
 let hit=!practice&&phase==='rally'&&b.last===0&&b.kind!=='serve'&&!shot&&player.swing>0
 let current=practice?selected:hit?b.kind:pending
 let stroke=strokes[current]
 const stepIn=!practice&&b.last===1&&(b.delivery===2||b.net==='tape')&&player.z<.13
 const caption=practice?stroke.desc:stepIn?'كرة قصيرة · اقترب من الطاولة':hit?lastShot:depthLabel(player.z)+'  ·  '+handLabel(player)+'  ·  '+stroke.label
 if($('readout').textContent===caption)return
 $('readout').textContent=caption
 $('readout').style.color=stroke.color
 for(let el of shotButtons){
  el.style.setProperty('--accent',strokes[el.dataset.shot].color)
  el.setAttribute('aria-pressed',current===el.dataset.shot)
 }
}
function unlock(){if(typeof impacts!=='undefined')impacts.unlock()}
function impact(...args){if(typeof impacts!=='undefined')impacts.play(...args)}
function paddleImpact(v){
 const hard=v.kind==='smash',speed=Math.abs(v.vz)
 impact(hard?'smash':'paddle',clamp(.25+.54*speed,.55,1.25),v.x,v.z)
}
function label(id,str){$(id).title=str;$(id).setAttribute('aria-label',str)}
function updateIcons(){
 $('sound').innerHTML=icon(muted?'mute':'sound');label('sound',(muted?'تشغيل':'إغلاق')+' الصوت (M)')
 $('pause').innerHTML=icon('pause');label('pause','قائمة اللعبة (P)')
 $('full').innerHTML=icon(document.fullscreenElement?'exit':'full');label('full',document.fullscreenElement?'إنهاء ملء الشاشة (F)':'ملء الشاشة (F)')
}
const serveButtons=Array.from(document.querySelectorAll('[data-serve]'))
function servingNow(){return !practice&&!serving&&(phase==='ready'||phase==='toss')}
function selectServe(index){
 delivery=index
 ui()
 canvas.focus()
}
serveButtons.forEach((el,i)=>el.onclick=()=>selectServe(i))
function ui(){
 let playing=practice||['rally','toss','point','let'].includes(phase)
 const manual=phase==='toss'&&!serving
 $('action').hidden=playing&&!manual||phase==='home'||phase==='over'||!!link&&!!serving
 const rival=link?link.name:'الكمبيوتر'
 $('themName').textContent=rival
 $('start').innerHTML=icon('start')+({ready:serving?'استعد':'ارفع الكرة',toss:strikeWindow?'اضرب':'انتظر'}[phase]||'')
 $('serves').hidden=!servingNow()
 $('serveHelp').hidden=!servingNow()
 if(servingNow()){
  const choice=deliveries[delivery]
  $('serveHelp').textContent=manual?(strikeWindow?'اضرب الآن في المنطقة الخضراء':'راقب الكرة، واضرب وهي تنزل'):(choice.hint+' · صوّب ثم المس الطاولة')
  for(const [i,el] of serveButtons.entries()){
   el.setAttribute('aria-pressed',i===delivery)
   el.style.setProperty('--accent',deliveries[i].color)
  }
 }
 $('stance').hidden=!practice
 $('face').textContent=handLabel(player)
 $('depth').textContent=depthLabel(player.z)
 $('me').textContent=score[0];$('them').textContent=score[1]
 $('goal').textContent=phase==='rally'?'التبادل '+count:score.every(n=>n>=10)?'الفوز بفارق نقطتين':'إلى 11 نقطة'
 $('powers').hidden=!playing||phase==='point'||phase==='let'||manual
 $('leave').hidden=!practice
 $('chart').hidden=!practice
 $('board').hidden=practice
 $('pause').hidden=practice
 showShot()
 $('notice').textContent=phase==='point'?(winner?(link?'النقطة: '+rival:'نقطة للكمبيوتر'):'نقطة لك'):phase==='over'?(winner?'فاز '+rival:'فزت!'):phase==='ready'?(serving?'إرسال '+rival:'إرسالك'):manual?(strikeWindow?'اضرب الآن':'انتظر نزول الكرة'):phase==='let'?'يُعاد الإرسال':''

 if(phase==='point'&&reason)$('goal').textContent=reasons[reason]||reason
 if(phase==='let')$('goal').textContent=reason?reasons[reason]||reason:'لمس الشبكة'
 if(phase==='rally'&&b.kind==='serve')$('goal').textContent='إرسال '+deliveries[b.delivery].name
 if(phase==='rally'&&b.last===1&&b.kind==='slice')$('goal').textContent='دوران سفلي'
 canvas.style.cursor=playing&&!manual?'none':'default'
 if(typeof matchState==='function')matchState()
}
function reset(){
 count=timer=netTime=0;slip=null;reason='';shot='';drag=null;trail=[];sparks=[];tx=.415;tz=MID;serveAim=0;lockedY=null
 if(phase==='ready'&&!serving){tx=.18;tz=0}
 player={x:tx,z:tz,y:.187,side:1,swing:0,angle:-.68,vx:0}
 cpu={x:-.18,z:.99,y:.22,side:1,swing:0,angle:-.72,vx:0}
 b={x:serving?cpu.x+.16:.085,z:serving?.96:.13,y:serving?.26:.267,vx:0,vy:0,vz:0}
 if(phase==="ready"&&!serving)holdBall()
 ui()
}
// two serves each, then one each from 10-10
function nextServer(){const total=score[0]+score[1];return ((total>=20?total:Math.floor(total/2))+(link?link.shift:0))%2}
function newMatch(){habit={kind:'',n:0};delivery=0;score=[0,0];serving=0;phase='home';reset()}
function holdBall(){
 b.x=player.x-.18*player.side;b.y=.16;b.z=0
}
function servePlan(){
 // Show the anticipated landing spot, using the live flight model.
 const trial={x:b.x,z:0,y:phase==='toss'?b.y:tossHeight(.75)}
 serveLaunch(trial,delivery,serveAim)
 for(let i=0;i<360;i++){
  stepFlight(trial,1/180)
  if(trial.y<=FLOOR&&trial.vy<0){
   if(!trial.serve||trial.net==='mesh')break
   rebound(trial,true)
  }
 }
 return {x:trial.x,depth:trial.z,net:trial.net}
}
function serve(){
 if(link&&(serving||phase!=='ready'&&phase!=='toss'))return
 if(phase==='toss'&&!serving){
  if(timer<TOSS_TIME*.5){$('notice').textContent='انتظر نزول الكرة';return}
  phase='rally';player.x=b.x;player.y=b.y;player.z=0
  tx=b.x;tz=MID;player.vx=0;player.vz=0
  strike(0,true);return
 }
 if(phase!=='ready')return
 phase='toss';timer=0;strikeWindow=false
 if(serving){b.x=cpu.x+.12;b.z=.99;b.y=.21}
 else holdBall()
 if(link)link.toss()
 ui()
}
function aimAt(x){serveAim=clamp(x,-.8,.8)}
function burst(n=9){
 for(let i=0;i<n;i++){
  let a=Math.random()*Math.PI*2
  sparks.push({x:b.x,y:b.y,z:b.z,vx:Math.cos(a)*.72,vy:Math.sin(a)*.8,life:.1+Math.random()*.12,color:i%2?'#fffbd0':'#ffd047'})
 }
}
function point(side,why=''){
 reason=why
 if(phase!=='rally')return
 if(link){if(b.last===1)link.call(side,why);return}
 winner=side;score[side]++;phase='point';timer=0;trail=[];ui()
}
function style(){
 if(shot)return shot
 if(keys.KeyS)return 'slice'
 if(keys.KeyW)return 'topspin'
 return 'drive'
}
// Speeds are normalized to the court. Spin is the signed surface speed
// along the flight direction, positive for topspin. Side is lateral curl.
const GRAVITY=4.05, FLOOR=.012, TAPE=.157, BALL=.018
const deliveries=[
 {name:'مستقيم',color:'#ffe082',speed:.99,down:.53,spin:.08,side:0,hint:'إرسال مباشر بلا دوران يُذكر'},
 {name:'علوي',color:'#75efab',speed:.775,down:.49,spin:1.38,side:0,hint:'يهبط سريعًا ثم يندفع'},
 {name:'سفلي',color:'#62eaff',speed:.94,down:.4,spin:-1.95,side:0,hint:'يبطئ كثيرًا بعد الارتداد'},
 {name:'يسار',color:'#e4aaff',speed:.96,down:.51,spin:.24,side:-1.68,hint:'ينحني إلى يسارك'},
 {name:'يمين',color:'#ff9e87',speed:.96,down:.51,spin:.24,side:1.68,hint:'ينحني إلى يمينك'}
]
function gravity(v){return GRAVITY+.55*clamp(v.spin,-1.7,2.35)*Math.min(1.35,Math.abs(v.vz))}
function tossHeight(t){return .16+1.24*t*(1-t)}
function serveLaunch(v,index,aim,ai=false){
 const cfg=deliveries[index],dir=ai?-1:1
 v.spin=cfg.spin;v.side=cfg.side*dir;v.rotation=0;v.delivery=index
 v.vz=dir*cfg.speed;v.vy=-cfg.down
 v.vx=(aim-v.x)*1.23-v.side*.31
 v.serve=true;v.kind='serve';v.last=ai?1:0;v.bounces=0;v.net=null
}
function launch(v,kind,ai,aim,stance=0,side=1,error=0,brush=0){
 const cfg=strokes[kind],dir=ai?-1:1,back=side<0
 const incoming=v.spin||0,cut=Math.max(0,-incoming)
 const pace=(1+.13*stance)*(back?.94:1)
 const opening=kind==='slice'||kind==='topspin'
 const speed=cfg.speed*(ai?[.89,.97,1.04][difficulty]:pace)*(opening?1-.25*Math.min(cut,1):1)
 v.spin=cfg.spin+(kind==='slice'?-.3*Math.max(0,-brush):kind==='topspin'?.35*Math.max(0,brush):0)
 v.side=clamp((v.ax||0)+.18*(v.side||0),-2,2)
 v.vz=speed*dir
 // Prepare the stroke for a typical contact height. A low or off-centre
 // hit loses clearance. There is no correction against the net.
 const from=ai?1-v.z:v.z
 const t=(cfg.depth+.038*stance-(back?.02:0)-from)/speed
 const g=gravity(v)
 const open=opening||kind==='lob'
 const spinResponse=kind==='slice'?.31:open?.105:-.23
 // The computer judges a high ball better than a set stroke would, or it would send every lob out.
 const judge=ai&&v.y>.185?[.68,.76,.84][difficulty]:kind==='smash'?.37:.63
 const contact=.185+(v.y-.185)*judge
 v.vy=g*t*.5-(contact-FLOOR)/t+cfg.bias+cut*spinResponse
 v.vy+=clamp(incoming,0,2)*.026-error*(kind==='lob'?.14:.26)+brush*.055
 v.vx=(aim-v.x)/t-.39*v.side*t
 v.rotation=0;v.net=null;v.delivery=null
}
function rebound(v,first=false){
 // Tangential friction couples spin to travel. Limit the impulse by the
 // normal impact speed so a grazing shot keeps more of its spin.
 const dir=Math.sign(v.vz),speed=Math.abs(v.vz)
 const impact=Math.abs(v.vy),limit=.286*impact
 const impulse=clamp(.4*(v.spin-speed),-limit,limit)
 v.vz=dir*(speed+impulse)
 v.spin-=1.5*impulse
 v.vx=v.vx*.87+v.side*.063;v.side*=.82
 v.vy=impact*(first?.795:.805)
 v.afterBounce=0;v.bounces=first?0:1;v.serve=false;v.y=FLOOR
}
function fly(v,dt){
 const g=gravity(v)
 if(v.bounces)v.afterBounce+=dt
 v.rotation+=(v.spin*12+v.side*4)*dt
 const lateral=v.side*Math.abs(v.vz)
 v.z+=v.vz*dt;v.x+=v.vx*dt+.5*lateral*dt*dt;v.vx+=lateral*dt
 v.y+=v.vy*dt-.5*g*dt*dt;v.vy-=g*dt
 v.side*=Math.exp(-.21*dt);v.spin*=Math.exp(-.095*dt)
}
// Split at the crossing for consistent tape contact at any frame rate.
function stepFlight(v,dt){
 const crosses=(v.z-.5)*(v.z+v.vz*dt-.5)<=0
 if(!crosses||v.net||!v.vz){fly(v,dt);return}
 const before=(.5-v.z)/v.vz
 fly(v,before);v.z=.5
 if(v.y<=TAPE+BALL&&v.y>0&&Math.abs(v.x)<=1.06){
  if(v.y<TAPE-.007){
   v.net='mesh';v.vz*=-.145;v.vx*=.35;v.vy=Math.min(-.14,v.vy*.21)
  }else{
   v.net='tape';v.y=TAPE+BALL
   v.vz*=.52;v.vx*=.68;v.vy=.36+Math.abs(v.vy)*.23
  }
  v.side*=.4;v.spin*=.55
 }
 fly(v,dt-before)
 return v.net
}
// Close to the net a full stroke has no room to rise: play it softer and higher, so that it clears the net and still lands.
function overTheNet(v,aim){
 const full=v.vz,rise=v.vy
 for(const soft of [1,.85,.72,.6,.5,.42])for(let up=rise;up<2.4;up+=.06){
  const t={...v,vz:full*soft,vy:up,bounces:0,serve:false,net:null};let time=0
  while(time<2&&(t.y>FLOOR||t.vy>0)&&!t.net){stepFlight(t,1/120);time+=1/120}
  if(t.net)continue
  if(t.z>.95)break
  if(t.z>.56){v.vz=full*soft;v.vy=up+.03;v.vx=(aim-v.x)/time-.39*v.side*time;return}
 }
}
// Where the player's ball comes down for the second time, so the computer walks in for a short one too.
function secondBounce(v){
 const t={...v};let n=0
 for(let k=0;k<500;k++){stepFlight(t,1/120);if(t.y<=FLOOR&&t.vy<0){if(t.net==='mesh'||Math.abs(t.x)>1||t.z>1)return 2;if(t.serve){if(t.z>.5)return 2;rebound(t,true)}else if(n++)return t.z;else rebound(t)}}
 return 2
}
// The computer has seen this stroke before: lift or lower its own answer until it goes over the net and lands.
function corrected(v){
 for(let i=0;i<14;i++){
  const t={...v,bounces:0,serve:false};let low=false
  for(let k=0;k<400&&(t.y>FLOOR||t.vy>0);k++)if(stepFlight(t,1/120)==='mesh'||t.net){low=true;break}
  if(low)v.vy+=.05;else if(t.z<.03)v.vy-=.05;else if(t.z>.44)v.vy+=.05;else return
 }
}
function strike(who,isServe=false){
 let ai=who===1,p=ai?cpu:player
 let kind=ai?(['drive','topspin','slice','lob','smash'][Math.random()<.55?0:1+Math.floor(Math.random()*(difficulty+2))]):style()
 if(ai&&!isServe){
  if((b.spin||0)<-.32&&Math.random()<[.56,.76,.92][difficulty])kind=Math.random()<.5?'topspin':'slice'
  if(kind==='smash'&&b.y<.17)kind='drive'
 }
 if(isServe)kind='serve'
 let smash=kind==='smash',lob=kind==='lob',slice=kind==='slice',top=kind==='topspin'
 p.swing=1;p.style=kind;p.strokeSide=p.side
 let offset=clamp((b.x-p.x)*2.9,-1,1)
 let aim=ai?(Math.random()-.5)*[1.08,1.59,1.8][difficulty]:-.65*b.x+.71*offset+clamp(p.vx*.19,-.58,.58)
 if(ai&&count===1)aim*=.58
 if(!ai&&!isServe&&p.side<0)aim+=.145
 if(isServe)aim=ai?aim*.65:serveAim
 aim=clamp(aim,-.89,.89)
 b.ax=ai?(Math.random()-.5)*.7:clamp(p.vx*.65,-1.6,1.6)
 b.last=who;b.bounces=0;b.serve=isServe;b.kind=kind
 if(isServe){
  const index=ai?Math.floor(Math.random()*deliveries.length):delivery
  if(ai){b.z=1;b.y=tossHeight(.69+.16*Math.random())}
  serveLaunch(b,index,aim,ai)
  p.style=['drive','topspin','slice','left','right'][index]
 }else{
  const edge=clamp((Math.abs(offset)-.23)/.58,0,1)
  launch(b,kind,ai,aim,ai?0:positionFactor(p.z),ai?1:p.side,
   edge*edge*(ai?.68:1),ai?0:clamp(p.vz||0,-1,1))
  if(!ai&&p.z>.25&&(kind!=='smash'||b.y>.17)){const off=edge*edge;b.vy+=off*(kind==='lob'?.14:.26);overTheNet(b,aim);b.vy-=off*.26}
  if(ai&&habit.n>2&&Math.random()<[.15,.4,.7][difficulty])corrected(b)
 }
 if(!ai){
  const second=link?2:secondBounce(b);aiDepth=second<1.02?clamp(second-.07,.6,.99):.99
  aiDelay=[.26,.19,.12][difficulty]+Math.random()*.07
  // Estimate the return once per shot. Fast shots and spin are harder to read.
  let pressure=(smash?.14:top?.065:slice?.06:lob?-.02:0)+Math.abs(b.ax)*.038+Math.min(.5,count*.009)
  let spread=isServe?.08:[.242,.193,.136][difficulty]+pressure
  if(!isServe){
   habit=habit.kind===kind?{kind,n:habit.n+1}:{kind,n:1}
   // from the third time in a row the same stroke is easier to reach
   spread*=Math.max([.9,.8,.7][difficulty],1-[.03,.08,.12][difficulty]*Math.max(0,habit.n-2))
  }
  aiError=(Math.random()*2-1)*spread
  aiTarget=aim+aiError
  if(!isServe){
   shot=''
   lastShot=depthLabel(p.z)+'  ·  '+handLabel(p)+'  ·  '+strokes[kind].label
  }
 }
 count++;burst(smash?17:8)
 if(link)link.hit(p)
 paddleImpact(b)
 trail=[];ui()
}
function bounce(){
 // over the network the other player judges the ball I sent: here it only lands
 if(link&&b.last===0){
  if(b.net==='mesh'||Math.abs(b.x)>1||b.z<0||b.z>1||b.bounces||b.kind==='serve'&&b.net==='tape'&&b.z>.5){b.dead=true;return}
  impact('table',.41+.31*Math.abs(b.vy),b.x,b.z);rebound(b,b.serve&&b.z<.5);return
 }
 if(b.net==='mesh'){point(1-b.last,'NET');return}
 if(Math.abs(b.x)>1||b.z<0||b.z>1){
  point(b.bounces?b.last:1-b.last,b.bounces?'MISSED':'OUT');return
 }
 impact('table',.41+.31*Math.abs(b.vy),b.x,b.z)
 const own=b.last===0?b.z<.5:b.z>.5
 if(b.serve){
  if(!own){point(1-b.last,'SERVICE FAULT');return}
  rebound(b,true)
 }else{
  if(b.bounces){point(b.last,'DOUBLE BOUNCE');return}
  if(own){point(1-b.last,'SHORT');return}
  if(b.kind==='serve'&&b.net==='tape'){
   if(link){link.let();return}
   phase='let';timer=0;trail=[];ui();return
  }
  b.land=b.z;rebound(b)
 }

}
function update(dt){
 timer+=dt;netTime=Math.max(0,netTime-dt)
 if(link)link.tick(dt)
 if(phase==='let'){
  if(timer>1.35){phase='ready';reset()}
  return
 }
 sparks=sparks.filter(v=>{v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy-=3*dt;v.life-=dt;return v.life>0})
 for(let p of [cpu,player])p.swing=Math.max(0,p.swing-dt*(p.style==="lob"?2.2:p.style==="smash"?4.6:3.3))
 if(phase==='point'){
  if(timer>1.24){
   if(link?link.isOver:Math.max(...score)>=11&&Math.abs(score[0]-score[1])>=2){phase='over';ui();return}
   serving=nextServer()
   phase='ready';reset()
  }return
 }
 if(phase==='over')return
 let horizontal=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),vertical=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)
 if(!serving&&(phase==='ready'||phase==='toss')){
  aimAt(serveAim+horizontal*dt*1.8)
  if(phase==='ready'){
   player.x=tx=.18+serveAim*.44;player.z=tz=0;player.side=1
   holdBall()
  }else{
   const t=timer/TOSS_TIME
   b.y=tossHeight(t)
   if(t>=.5&&!strikeWindow){strikeWindow=true;ui()}
   player.x=b.x+.18+.055*Math.sin(Math.PI*t)
   player.y=.187+.16*Math.sin(Math.PI*t)
   if(t>=1){
    phase='ready';timer=0;player.y=.187;player.x=tx=.18+serveAim*.44
    holdBall();ui();$('notice').textContent='ارفعها من جديد'
   }
  }
  return
 }
 tx=clamp(tx+horizontal*dt*3.45,-1.24,1.24)
 tz=clamp(tz+vertical*dt*.94,BACK,CLOSE)
 let dx=clamp((tx-player.x)*24,-6.4,6.4)
 player.vx+=(dx-player.vx)*dt*15;player.x+=dx*dt
 // once a deep ball has come down behind the paddle, step back to it
 const goZ=phase==='rally'&&b.last===1&&b.bounces?Math.min(tz,Math.max(FRONT,b.land+.03)):tz
 player.vz=(goZ-player.z)*18;player.z+=player.vz*dt
 if(player.x<-.1)player.side=-1
 if(player.x>.1)player.side=1
 player.angle+=((player.side===1?-.68:1.04)*(touch?.3:1)+clamp(player.vx*.09,-.29,.29)-player.angle)*dt*14
 cpu.angle+=((-cpu.side*.68)-cpu.angle)*dt*11
 if(phase==='home'||phase==='ready'){
  if(!serving)b.x=clamp(player.x-.33*player.side,-.86,.86)
  return
 }
 if(phase==='toss'&&link){   // the other player's toss, until his stroke arrives
  const t=timer/TOSS_TIME
  b.y=tossHeight(Math.min(1,t))
  if(t>1.4){phase='ready';b.y=.26;ui()}
  return
 }
 if(phase==='toss'){
  let t=timer/.95
  b.y=.225+1.07*t*(1-t)
  cpu.x+=(b.x-cpu.x)*dt*4
  if(t>=1){phase='rally';strike(1,true)}
  return
 }
 const mine=!!link&&b.last===0
 if(link&&(link.claimed||mine&&b.dead))return
 // the answer to my ball needs the time of the trip there and back: slow it a little instead of stopping it at his paddle
 if(mine){const T=1/Math.max(.4,Math.abs(b.vz));dt*=b.bounces&&!b.serve&&b.z>cpu.z-.04?.35:T/(T+link.lag())}
 const short=b.kind==='slice'||b.delivery===2||b.net==='tape'
 const cpuDepth=b.last!==0?.99:b.net==='tape'?.62:Math.min(aiDepth,b.delivery===2?.69:short?.835:.99)
 if(!link){
 cpu.z+=clamp(cpuDepth-cpu.z,-dt*.52,dt*.52)
 aiDelay-=dt
 if(b.last===0&&aiDelay<0){
  let dest=aiTarget
  if(b.bounces===1)dest=b.x+b.vx*clamp((cpu.z-b.z)/Math.max(.06,b.vz),0,.45)+aiError
  let speed=[1.38,1.84,2.48][difficulty]
  cpu.x+=clamp(dest-cpu.x,-speed*dt,speed*dt)
 }else if(b.last===1)cpu.x+=(0-cpu.x)*dt*2
 if(Math.abs(cpu.x)>.09)cpu.side=Math.sign(-cpu.x)
 }
 const collision=stepFlight(b,dt)
 if(collision){netTime=.38;$('goal').textContent=collision==='mesh'?'في الشبكة':'لمست الشبكة';burst(6);impact('net',collision==='mesh'?.88:.61,b.x,.5)}
 if(b.y<=.012&&b.vy<0){bounce();if(phase!=='rally')return}
 if(b.net==='mesh'||mine)return
 let ai=b.last===0,p=ai?cpu:player
 // Deep incoming shots must bounce before the paddle can intercept them.
 const near=!ai&&p.z>FRONT&&(short||b.land>FRONT+.045)
 const contactZ=near?p.z:Math.min(p.z,b.kind==='smash'?.065:b.kind==='topspin'?.15:FRONT)
 let dist=ai?p.z-b.z:b.z-contactZ
 let reach=ai?.238:p.side<0?.303:.265
 if(b.bounces===1&&dist<.23)p.y+=(Math.max(.105,b.y)-p.y)*dt*14
 else p.y+=((ai?.22:.187)-p.y)*dt*8
 const extension=ai?(short||aiDepth<.99?.065:.016):short&&p.z>.13?.145:near?.1:.052
 const readyHeight=b.y>.145||b.vy<=0||dist<-.042||b.afterBounce>.14
 if(b.bounces===1&&dist<extension&&dist>-.13&&Math.abs(b.x-p.x)<reach&&b.y>.028&&readyHeight){
  strike(1-b.last)
 }else if(b.z<-.24||b.z>1.22){   // past the end: never while it can still land on the table or be reached
  point(b.bounces?b.last:1-b.last,b.bounces?'MISSED':'OUT')
 }
}
function swing(type='smash'){
 if(practice){preview(type);return}
 if(phase==='home'||phase==='ready'||phase==='over'||(phase==='toss'&&!serving)){return}
 if(phase!=='rally'&&phase!=='toss')return
 // A tap is reserved until the next player return, even before the CPU hits.
 shot=type;showShot()
}
function sample(kind){
 let ball={x:0,z:previewZ+.052,y:.2,ax:0,last:0,bounces:0,kind}
 launch(ball,kind,false,previewSide===1?0:.145,positionFactor(previewZ),previewSide)
 let frames=[]
 while(ball.z<=1.025&&frames.length<400){
  frames.push({...ball});stepFlight(ball,1/180)
  if(ball.y<=.012&&ball.vy<0){if(ball.bounces||ball.net==='mesh'||ball.z<.5||ball.z>1)break;rebound(ball)}
 }
 return frames
}
function buildPaths(){return Object.fromEntries(shotNames.map(k=>[k,sample(k)]))}
let pathsByShot=buildPaths()
function changePreview(z,side){
 previewZ=z;previewSide=side;pathsByShot=buildPaths();preview(selected)
}
$('face').onclick=()=>changePreview(previewZ,-previewSide)
$('depth').onclick=()=>changePreview(previewZ===MID?FRONT:previewZ===FRONT?BACK:MID,previewSide)
function preview(type){
 practice=true;selected=type;phase='rally';reset();previewTime=0
 player.x=0;player.z=previewZ;player.side=previewSide;player.angle=previewSide>0?-.68:1.04;player.y=.2;player.style=type
 b={...pathsByShot[type][0]};ui()
}
function stopPreview(){
 practice=false;newMatch();if(typeof goHome==='function')goHome();else canvas.focus()
 if(location.hash==='#shots')history.replaceState(null,'',location.pathname+location.search)
}
function animatePreview(dt){
 let frames=pathsByShot[selected]
 let old=previewTime;previewTime+=dt
 if(previewTime>frames.length/180+.96){previewTime=0;old=0}
 let elapsed=Math.max(0,previewTime-.26),idx=Math.min(frames.length-1,Math.floor(elapsed*180))
 if(old<.26&&previewTime>=.26)paddleImpact(frames[0])
 if(!b.bounces&&frames[idx].bounces)impact('table',.9,frames[idx].x,frames[idx].z)
 if(!b.net&&frames[idx].net)impact('net',.7,frames[idx].x,.5)
 player.swing=previewTime<.26?0:Math.max(0,1-elapsed*(selected==='lob'?2.2:selected==='smash'?4.6:3.3))
 b=frames[idx];trail=frames.slice(Math.max(0,Math.floor(elapsed*180)-24),idx).filter((_,i)=>i%3===0)
 drawChart(elapsed)
}
$('leave').onclick=stopPreview
window.addEventListener('resize',()=>paint(now))
function move(x,y){
 if(!serving&&(phase==='ready'||phase==='toss')){
  if(y<near)aimAt((x-X)/(half*.59));return
 }
 lastMouseY=y
 if(lockedY===null||Math.abs(lockedY-y)>H*.05){
  lockedY=null
  const lift=touch?scale*(.141*TOUCH_SIZE*GRIP-.187):-H*.085
  let pos=clamp((near-y+lift)/(near-far),-.32,.6)
  tz=clamp(pos/(1.94-.94*pos),BACK,CLOSE)
 }
 tx=clamp((x-X)/(half*factor(tz)),-1.24,1.24)
}
canvas.onpointermove=e=>{
 touch=e.pointerType==='touch'
 if(practice||modal)return
 if(e.pointerType==='touch'&&!drag)return
 if(phase==='home'||phase==='over'||phase==='point'||phase==='let')return
 move(e.clientX*W/innerWidth,e.clientY*H/innerHeight)
}
canvas.onpointerdown=e=>{
 touch=e.pointerType==='touch'
 if(practice){preview(selected);return}
 unlock()
 if(phase==='home'||phase==='over')return
 if(phase==='ready'&&!(link&&serving)||(phase==='toss'&&!serving)){
  if(!serving&&(phase==='ready'||phase==='toss'))move(e.clientX*W/innerWidth,e.clientY*H/innerHeight)
  // the finger that serves keeps the paddle, without lifting it first
  if(touch){canvas.setPointerCapture(e.pointerId);drag={time:-1e4,x:e.clientX,y:e.clientY}}
  serve();return
 }
 if(phase==='rally'||phase==='toss'||link){
  canvas.setPointerCapture(e.pointerId);drag={time:performance.now(),x:e.clientX,y:e.clientY}
  move(e.clientX*W/innerWidth,e.clientY*H/innerHeight)
  if(e.pointerType!=='touch')swing(e.button===2?'lob':(shot||'smash'))
 }
}
canvas.onpointerup=e=>{if(drag&&e.pointerType==='touch'&&performance.now()-drag.time<200&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10)swing(shot||'smash');drag=null}
canvas.onpointercancel=()=>drag=null;canvas.oncontextmenu=e=>e.preventDefault()
document.addEventListener('pointerdown',unlock)
$('start').onclick=()=>{serve();canvas.focus()}
$('sound').onclick=()=>{muted=!muted;unlock();impacts.mute(muted);if(!muted)impact('paddle',.68);updateIcons();store.set('muted',muted);soundLabel()}
$('pause').onclick=()=>openMenu('pause')
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
if(!document.fullscreenEnabled)$('full').hidden=true
document.onfullscreenchange=updateIcons
shotButtons.forEach(el=>el.onclick=()=>{swing(el.dataset.shot);canvas.focus()})
document.onkeydown=e=>{
 let k=e.code;if(e.ctrlKey||e.altKey||e.metaKey)return
 if(modal==='themes'){
  if((k==='Escape'||k==='KeyT')&&!e.repeat){e.preventDefault();closeLook(false)}
  if(k==='Tab')cycleFocus(e)
  return
 }
 if(typeof menuMode==='string'&&menuMode){
  if((k==='Escape'||k==='KeyP')&&!e.repeat){if(menuMode==='pause')closeMenu();else if(menuMode==='help')acts.back()}
  return
 }
 if(k==='KeyT'&&!e.repeat){openLook();return}
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(practice&&['Escape','KeyP'].includes(k)){stopPreview();return}
 if(k==='KeyP'||k==='Escape'){if(phase!=='over')openMenu('pause');return}
 unlock()
 if(servingNow()&&/^Digit[1-5]$/.test(k)){selectServe(Number(k[5])-1);return}
 if(practice&&k.startsWith('Arrow')){
  changePreview(k==='ArrowUp'?FRONT:k==='ArrowDown'?BACK:previewZ,k==='ArrowLeft'?-1:k==='ArrowRight'?1:previewSide)
  return
 }
 if((phase==='rally'||(phase==='toss'&&serving))&&!practice&&(k==='ArrowDown'||k==='ArrowUp')){
  lockedY=lastMouseY;tz=k==='ArrowUp'?FRONT:BACK
 }
 keys[k]=true
 if(k==='KeyM')$('sound').click()
 if(k==='KeyF')$('full').click()
 if(k==='KeyH'&&!practice){openMenu('pause');acts.help()}
 if(k==='Space'&&!practice&&(phase==='home'||phase==='ready'||phase==='over'||(phase==='toss'&&!serving))){
  serve();return   // a finished match starts again from its menu only
 }
 const choice={KeyW:'topspin',KeyS:'slice',KeyL:'lob',Space:'smash',Digit1:'drive',Digit2:'topspin',Digit3:'slice',Digit4:'lob',Digit5:'smash'}[k]
 if(choice&&(practice||phase==='toss'||phase==='rally'||k==='Space'))swing(choice)
}
document.onkeyup=e=>{keys[e.code]=false}
window.onblur=()=>{keys={};drag=null;if(!link&&!practice&&!modal&&['rally','toss'].includes(phase))openMenu('pause')}
function frame(t){
 let elapsed=Math.min((t-last)/1000,.08);last=t
 if(!modal||link){
  now+=elapsed*1000
  if(practice){animatePreview(elapsed);paint(now);requestAnimationFrame(frame);return}
  if(phase==='rally'){trail.push({...b});if(trail.length>10)trail.shift()}
  while(elapsed>0){let dt=Math.min(elapsed,1/180);update(dt);elapsed-=dt}
  if(phase==='rally'||phase==='toss')showShot()
  // a stroke that arrived from the network starts where the ball was on this screen, then joins its real way
  const real=b;if(slip&&phase==='rally'){slip.t-=Math.min(.08,(t-(frame.was||t))/1000)*7;if(slip.t>0)b={...b,x:b.x+slip.x*slip.t,y:b.y+slip.y*slip.t,z:b.z+slip.z*slip.t};else slip=null}
  frame.was=t;paint(now);b=real
 }
 requestAnimationFrame(frame)
}
updateIcons();newMatch()
if(location.hash==='#shots')preview('drive')
requestAnimationFrame(frame)
