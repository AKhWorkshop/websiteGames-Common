let savedLook,lookFrom=''
const themeKeys=['ball','racket','table']
const themeButtons=[]
function drawTile(el,key,i){
 const tile=el.getContext('2d')
 ctx=tile
 if(key==='racket'){
  paddle(32,19,16,-.68,0,1,i)
 }else if(key==='ball'){
  ball(40,26,13,i,true)
 }else{
  const [,base,bright,chalk,frame,trim]=looks.table[i]
  rect(13,38,4,9,frame);rect(63,38,4,9,frame)
  rect(13,38,2,9,trim);rect(63,38,2,9,trim)
  rect(5,36,70,5,frame);rect(5,38,70,1,trim)
  for(let y=0;y<26;y++){
   const w=22+Math.floor(y*.52)
   rect(40-w,11+y,2*w,1,ramp(base,bright,y/25))
   if(i===3&&y%5===0)rect(40-w,11+y,2*w,1,'#b481ee')
   if(i===3||i===4)for(const s of [-1,1])rect(40+s*w*(i===3?.52:.82),11+y,1,1,trim)
   rect(40-w,11+y,2,1,chalk);rect(38+w,11+y,2,1,chalk)
   rect(39,11+y,2,1,chalk)
  }
  rect(18,10,44,2,chalk);rect(5,35,70,2,chalk)
  rect(9,17,62,7,'#181638ca');rect(9,16,62,1,chalk)
  for(let i=9;i<72;i+=3)rect(i,17,1,7,'#170e35')
  rect(9,17,62,1,'#fff8f1');rect(9,22,62,1,'#181638')
 }
 ctx=c
}
for(const key of themeKeys){
 const group=document.createElement('fieldset')
 const heading=document.createElement('legend')
 heading.textContent={ball:'الكرة',racket:'المضرب',table:'الطاولة'}[key];group.append(heading)
 const row=document.createElement('div');row.className='choiceRow';group.append(row)
 looks[key].forEach(([name],i)=>{
  const el=document.createElement('button')
  el.innerHTML='<canvas width="80" height="54" aria-hidden="true"></canvas><span>'+name+'</span>'
  el.setAttribute('aria-label',heading.textContent+' · '+name)
  drawTile(el.firstChild,key,i)
  el.onclick=()=>{look[key]=i;refreshLook();if(key==='racket')impact('paddle',.54);if(key==='table')impact('table',.79)}
  row.append(el);themeButtons.push({el,key,i})
 })
 $('choices').append(group)
}
function refreshLook(){
 for(const {el,key,i} of themeButtons)el.setAttribute('aria-pressed',look[key]===i)
 $('motion').setAttribute('aria-checked',look.motion)
 $('motion').textContent=look.motion?'تعمل':'متوقفة'
 resize();paint(now)
}
function openLook(){
 if(modal==='themes')return
 lookFrom=modal;keys={};drag=null;modal='themes';savedLook={...look}
 $('wardrobe').hidden=false;refreshLook();$('applyLook').focus({preventScroll:true})
}
function closeLook(apply){
 if(apply){
  try{localStorage.setItem('rally-look-v1',JSON.stringify(look))}catch{}
 }else Object.assign(look,savedLook)
 $('wardrobe').hidden=true;modal=lookFrom;refreshLook();if($('menu').hidden)canvas.focus({preventScroll:true})
}
function cycleFocus(e){
 const buttons=Array.from($('wardrobe').querySelectorAll('button'))
 const i=buttons.indexOf(document.activeElement)
 if(i===0&&e.shiftKey||i===buttons.length-1&&!e.shiftKey){
  e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus()
 }
}
$('closeThemes').onclick=()=>closeLook(false)
$('applyLook').onclick=()=>closeLook(true)
$('motion').onclick=()=>{look.motion=!look.motion;refreshLook()}
$('resetLook').onclick=()=>{Object.assign(look,defaults());refreshLook()}
$('wardrobe').onclick=e=>{if(e.target===$('wardrobe'))closeLook(false)}

// the colours switch at the top also changes the table, unless the player picked another one
new MutationObserver(()=>{if(look.table===0||look.table===5){look.table=siteTable();refreshLook()}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-th']})
