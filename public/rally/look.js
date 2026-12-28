// Colors and patterns are cosmetic. The simulation uses the same ball and paddle sizes for every look.
const looks={
 ball:[
  ['عاجية','#492049','#ffac49','#ffed98','#fffef6'],
  ['برتقالية','#622139','#ff5025','#ff8d1e','#ffae28'],
  ['ليمونية','#182d37','#64ae20','#b5e737','#e6ff4a'],
  ['جليدية','#271453','#3582ff','#53dfff','#aaffff'],
  ['وردية','#441544','#c0236d','#ff518f','#ff98ca']
 ],
 racket:[
  ['كلاسيكي',['#a51d46','#db2340','#ff3846','#ff5760','#ff9180','#ffcf95'],'#ffc26a','#db8044'],
  ['برق',['#271473','#4d27a6','#6943ce','#915af3','#c89bff','#f9e8ff'],'#ffe963','#4737a0'],
  ['موجة',['#073858','#005682','#018591','#11bfae','#71efe6','#e7fffb'],'#6dffea','#0a5371'],
  ['زهرة',['#861452','#c73471','#e54c89','#ff78ae','#ffaacc','#fff4e5'],'#ffb4d7','#b23873'],
  ['تاج',['#110e23','#211934','#34274a','#514266','#a2725a','#ffce6f'],'#ffdb67','#654037']
 ],
 table:[
  ['زرقاء','#257abb','#34ade8','#e1fbff','#243968','#71c8e9'],
  ['زمردية','#076655','#13ad86','#e2ffeb','#0d374a','#69ffcd'],
  ['مرجانية','#992541','#ed6355','#ffedcc','#4d233c','#ffab72'],
  ['أركيد','#381476','#7c3cca','#84f9ff','#2a1b5c','#ff65db'],
  ['سوداء','#181829','#393949','#ffde8b','#211c36','#ce9446'],
  // the site's own table: the first look, until the player picks another
  ['{{NAME}}','#3b3425','#6b6040','#EFE6D2','#141414','#C9A227']
 ]
}
const siteTable=()=>document.documentElement.dataset.th==='own'?0:5
function defaults(){
 return {ball:0,racket:0,table:siteTable(),motion:!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
}
const look=defaults()
try{
 const saved=JSON.parse(localStorage.getItem('rally-look-v1'))
 if(saved){
  for(const key in looks)if(Number.isInteger(saved[key])&&looks[key][saved[key]])look[key]=saved[key]
  if(typeof saved.motion==='boolean')look.motion=saved.motion
 }
}catch{}
function ramp(a,b,t){
 const mix=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t)
 return 'rgb('+[1,3,5].map(mix).join(',')+')'
}
const stamps=[
 [],
 ['        XXXX ','       XXXX  ','      XXXX   ','     XXXX    ','    XXXX     ','   XXXXXXXXX ','  XXXXXXXXX  ','       XXX   ','      XXX    ','     XXX     ','    XX       ','   X         '],
 ['         XXXX  ','       XXXXXXX ','      XXXX  XXX','     XXX      X','    XXX        ','  XXXX  XXXX   ',' XXXX  XXXXXX  ','XXXX  XX   XXX ','XX  XXX      XX','  XXX          '],
 ['     XX XX     ','    XXXXXXX    ',' XX  XXXXX  XX ','XXXXX XXX XXXXX',' XXXXX   XXXXX ','  XXX  O  XXX  ','    XX   XX    ','   XXX X XXX   ','  XXXX X XXXX  ','  XXX  X  XXX  ','   X       X   '],
 ['       X       ','      XXX      ','X     XXX     X','XX   XXXXX   XX','XXX XXXXXXX XXX',' XXXXXXXXXXXXX ',' XXXXXXXXXXXXX ','  XXXXXXXXXXX  ','               ','  XXXXXXXXXXX  ']
]
function emblem(variant,u,v){
 const stamp=stamps[variant],row=stamp[Math.floor((v+2)/1.65+stamp.length/2)]
 const dot=row?.[Math.floor(u/1.65+row.length/2)]
 if(dot==='X')return ['','#ffea62','#cdfff2','#fff1ee','#ffcf52'][variant]
 if(dot==='O')return '#ffbf33'
}
