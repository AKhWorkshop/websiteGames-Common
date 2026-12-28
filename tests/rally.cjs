// Execute the same update, keyboard handlers and trajectory code as the page.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const elements=new Map()
function $(id){
 if(!elements.has(id))elements.set(id,{style:{},children:[],focus(){},setAttribute(){}})
 return elements.get(id)
}
const context=vm.createContext({
 $,canvas:$('court'),document:{addEventListener(){},querySelectorAll(){return []}},
 window:{addEventListener(){}},location:{hash:''},requestAnimationFrame(){},
 clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),assert,console
})
vm.runInContext(fs.readFileSync(__dirname+'/../public/rally/play.js','utf8'),context)
vm.runInContext(`
Math.random=()=>.5
function tap(code){
 document.onkeydown({code,preventDefault(){}})
 document.onkeyup({code})
}
const regular=['Digit1','KeyW','KeyS','KeyL','Space']
for(const [i,k] of shotNames.entries()){
 const frames=pathsByShot[k]
 const bounceIndex=frames.findIndex(v=>v.bounces)
 assert(bounceIndex>0)
 const hit=frames[bounceIndex]
 assert(hit.z>.5&&hit.z<1)
 assert(frames.find(v=>v.z>=.5).y>.168)
 assert(frames.at(-1).z>=1)
 console.log(k,'seconds to bounce', (bounceIndex/180).toFixed(3),'peak',Math.max(...frames.map(v=>v.y)).toFixed(3),'after bounce',hit.vz.toFixed(3))
 for(const code of [regular[i],'Digit'+(i+1)]){
  for(const server of [0,1]){
   newMatch();phase='ready';serving=server;serve();if(!server){advance(1.25);serve()}else tz=FRONT;tx=0
   tap(code)
   assert.equal(shot,k)
   for(let j=0;j<720;j++){
    update(1/180)
    if(b.last===0&&b.kind!=='serve')break
   }
   assert.equal(b.kind,k,code+' should survive the serve and CPU return')
   assert.equal(b.last,0);assert.equal(shot,'')
   assert(lastShot.includes(strokes[k].label))
  }
 }
}
const peak=k=>Math.max(...pathsByShot[k].map(p=>p.y))
const duration=k=>pathsByShot[k].findIndex(p=>p.bounces)
assert(peak('lob')>peak('drive')*1.9)
assert(duration('smash')*2<duration('lob'))
assert(pathsByShot.topspin.at(-1).vz>pathsByShot.slice.at(-1).vz*2)
newMatch();serve();serve();advance(1.23);serve();tap('KeyL');tap('KeyW');assert.equal(shot,'topspin')
newMatch();assert.equal(shot,'')
for(difficulty=0;difficulty<3;difficulty++){
 newMatch()
 for(let frame=0;frame<90000&&phase!=='over';frame++){
  if(phase==='ready'||phase==='home'){serve();tx=1.16}
  if(phase==='toss'&&!serving&&timer>1.22)serve()
  if(phase==='rally')tx=1.16
  update(1/180)
 }
 assert.equal(phase,'over');assert.equal(winner,1)
 serve();assert.equal(score[0]+score[1],0)
}
// Starting or tossing alone must never send the ball over the net.
function advance(seconds){for(let i=0;i<Math.round(seconds*180);i++)update(1/180)}
newMatch();tap('Space');advance(4);assert.equal(phase,'ready')
tap('Space');advance(4);assert.equal(phase,'ready');assert.equal(count,0);assert.equal(score[0]+score[1],0)
// The previous demo forced every serve over the net. Now an early tap
// waits, a tape clip replays, a mesh hit loses and deep serves can be out.
function send(index,delay,aim=0){
 newMatch();tap('Space');tap('Digit'+(index+1));assert.equal(delivery,index)
 aimAt(aim);advance(.1);tap('Space');advance(delay);tap('Space')
 if(phase==='toss')return
 assert.equal(count,1)
 for(let j=0;j<320&&!b.bounces&&phase==='rally';j++)update(1/180)
}
send(1,.35);assert.equal(phase,'toss');assert.equal(count,0)
send(0,268/180);assert.equal(phase,'let');assert.equal(b.net,'tape')
advance(1.4);assert.equal(phase,'ready');assert.equal(serving,0);assert.deepEqual(score,[0,0])
send(0,280/180);assert.equal(phase,'point');assert.equal(b.net,'mesh')
assert.equal(reason,'NET');assert.deepEqual(score,[0,1])
send(1,.9);assert.equal(reason,'OUT')
const centered=[]
for(let i=0;i<5;i++)for(const aim of [-.45,0,.45])for(const delay of [1.11,1.24,1.35]){
 send(i,delay,aim)
 assert.equal(phase,'rally');assert.equal(count,1);assert.equal(b.bounces,1)
 assert(b.z>.5&&b.z<1);assert.equal(b.net,null)
 if(!aim&&delay===1.24)centered.push({...b})
}
assert(centered[3].x<-.1&&centered[4].x>.1)
assert(centered[2].spin<0&&centered[2].vz<centered[0].vz*.35)
assert(centered[1].vz>centered[0].vz)
console.log('Passed 45 manual serves, early input, net, let, fault, spin and sidespin direction')
function againstCut(kind){
 const v={x:0,y:.125,z:.3,spin:-.57,side:0,ax:0}
 launch(v,kind,false,0,1)
 for(let i=0;i<250&&v.z<.5&&v.y>FLOOR&&!v.net;i++)stepFlight(v,1/180)
 return v
}
assert.equal(againstCut('smash').net,'mesh')
assert(!againstCut('topspin').net&&againstCut('topspin').z>=.5)
assert(!againstCut('slice').net&&againstCut('slice').z>=.5)
for(const ai of [0,1]){
 newMatch();phase='rally'
 b={x:0,y:.16,z:ai?.51:.49,vz:ai?-1:1,vy:0,vx:0,spin:0,side:0,rotation:0,kind:'drive',last:ai,bounces:0}
 advance(.5)
 assert.equal(b.net,'tape');assert.equal(phase,'rally');assert.equal(b.bounces,1)
 assert.deepEqual(score,[0,0])
}
for(const k of shotNames){
 const drives=[]
 for(const z of [BACK,MID,FRONT]){
  for(const side of [1,-1]){
   changePreview(z,side)
   const frames=pathsByShot[k]
   const first=frames.find(v=>v.bounces)
   assert(first&&first.z>.5&&first.z<1)
   assert(frames.find(v=>v.z>=.5).y>.168)
   if(side===1)drives.push({speed:frames[0].vz,height:Math.max(...frames.filter(v=>!v.bounces).map(v=>v.y))})
   else assert(frames[0].vz<drives.at(-1).speed&&frames[0].vx>0)
  }
 }
 assert(drives[0].speed<drives[1].speed&&drives[1].speed<drives[2].speed)
 assert(drives[0].height>drives[2].height)
 console.log(k,drives[0].height.toFixed(3),'back vs forward',drives[2].height.toFixed(3))
}
stopPreview()

let seed=137
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
for(difficulty=0;difficulty<3;difficulty++){
 newMatch()
 let n=0
 while(phase!=='over'&&n++<300000){
  if(phase==='home'||phase==='ready'){
   const total=score[0]+score[1]
   assert.equal(serving,(total>=20?total:Math.floor(total/2))%2)
   delivery=total%5;serve()
  }
  if(phase==='toss'&&!serving&&timer>=1.23)serve()
  if(phase==='rally'&&b.last===1){
   tx=b.x
   tz=b.delivery===2||b.net==='tape'?FRONT:MID
   if(b.spin<-.3)shot='topspin'
   else if(b.y>.24)shot='smash'
  }
  update(1/180)
  assert(Number.isFinite(b.x+b.y+b.z))
 }
 assert.equal(phase,'over');assert(Math.abs(score[0]-score[1])>=2)
 console.log('Match',difficulty,score,n)
}

console.log('Passed shot selection, trajectories, serves, scoring and restarts')
`,context)
