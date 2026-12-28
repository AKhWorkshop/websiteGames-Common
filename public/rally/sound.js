// Twelve mono recordings in 250 ms slots. Start decoding on first input
// so that browsers which require a gesture can resume their audio context.
const impacts=(()=>{
 let context,master,clips,loading=false,raw
 const ranges={paddle:[0,4],smash:[4,3],table:[7,4],net:[11,1]}
 const last={}
 function preload(){
  raw=fetch('impacts.wav').then(r=>{if(!r.ok)throw Error('Sound bank');return r.arrayBuffer()}).catch(()=>null)
 }
 preload()
 function unlock(){
  if(!window.AudioContext&&!window.webkitAudioContext)return
  if(!context){
   context=new (window.AudioContext||window.webkitAudioContext)()
   master=context.createGain();master.gain.value=muted?0:1;master.connect(context.destination)
  }
  if(context.state==='suspended')context.resume().catch(()=>{})
  if(!clips&&!loading){
   loading=true
   raw.then(data=>{if(!data)throw Error('Sound bank unavailable')
    return context.decodeAudioData(data.slice(0))}).then(buf=>{clips=buf})
    .catch(()=>preload()).finally(()=>{loading=false})
  }
 }
 function mute(value){if(master)master.gain.setTargetAtTime(value?0:1,context.currentTime,.004)}
 function play(type,force=1,x=0,depth=0){
  if(muted||!clips||context.state!=='running')return
  const [first,n]=ranges[type]
  let slot=first+Math.floor(Math.random()*n)
  if(last[type]===slot)slot=first+(slot-first+1)%n
  last[type]=slot
  const source=context.createBufferSource(),gain=context.createGain()
  source.buffer=clips
  const power=clamp(force,.18,1.35)
  source.playbackRate.value=(.94+.065*power+Math.random()*.042)*(type==='net'?.93:1)
  const base=type==='table'?.78:type==='net'?.53:type==='smash'?.58:.64
  gain.gain.value=Math.min(.89,base*power*(1-.21*clamp(depth,0,1)))
  source.connect(gain)
  if(context.createStereoPanner){
   const pan=context.createStereoPanner()
   pan.pan.value=clamp(x*.47,-.68,.68);gain.connect(pan);pan.connect(master)
  }else gain.connect(master)
  source.start(0,slot*.25,.205)
 }
 return {unlock,mute,play}
})()
