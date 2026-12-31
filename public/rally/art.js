const $=id=>document.getElementById(id),canvas=$('court'),c=canvas.getContext('2d'),R=Math.round,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
let W,H,X,half,near,far,scale,portrait,layer,net,ctx=c
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(R(x),R(y),R(w),R(h))}
function disk(x,y,w,h,color){
 for(let i=-R(h);i<=R(h);i++){let a=R(w*Math.sqrt(Math.max(0,1-i*i/(h+.35)**2)));rect(R(x)-a,R(y)+i,2*a+1,1,color)}
}
function line(x,y,x2,y2,size,col){
 let steps=Math.max(1,Math.ceil(Math.hypot(x2-x,y2-y)))
 for(let i=0;i<=steps;i++)rect(x+(x2-x)*i/steps,y+(y2-y)*i/steps,size,size,col)
}
function buffer(w,h){let el=document.createElement('canvas');el.width=w;el.height=h;return el}
const dark='#17142f',deep='#242142'
function factor(z){return 1/(1+.94*z)}
function project(x,z,h=0){let f=factor(z);return [X+x*half*f,near-(near-far)*1.94*z*f-h*scale*f,f]}
function resize(){
 let ratio=innerWidth/innerHeight
 portrait=ratio<1;H=portrait?Math.min(850,R(425/ratio)):450;W=2*R(H*ratio/2);canvas.width=W;canvas.height=H;X=W/2
 near=R(H*(portrait?.745:.782));far=R(H*(portrait?.405:.397));half=R(Math.min(W*(portrait?.455:.412),H*.63));scale=Math.min(half*.85,H*.5)
 layer=buffer(W,H);net=buffer(W,H);ctx=layer.getContext('2d')
 const [,base,bright,chalk,frame,trim]=looks.table[look.table]
 let q=half/282,d=Math.max(1,R(2*q)),rim=R(14*q),foot=near+R(H*(portrait?.29:.31)),rail=near+rim
 for(let i=far;i<=near;i++){
  let width=half*(1/1.94+(1-1/1.94)*(i-far)/(near-far))
  rect(X-width+H*.09,i+H*.275,width*2,3,'#21164088')
 }
 for(let s of [-1,1]){
  let a=X+s*half*.815,b=X+s*half*.45,fy=near-H*.035,thick=R(16*q)
  rect(b-thick/2,fy-H*.10,thick,H*.115,dark)
  line(a,foot,b,fy,thick*.65,dark);line(a,foot,b,fy,thick*.18,'#665486')
  line(a,rail+H*.03,b,fy,thick*.6,dark)
  rect(a-thick*.5,near,thick,foot-near,dark);rect(a-thick*.5+d,rail,thick*.61,foot-rail,'#44376c')
  rect(a-thick*.5+d,rail,thick*.16,foot-rail,'#9377ac');rect(a-thick*.5,rail,thick,7,dark)
  rect(a-thick*.7,near+H*.104,thick*1.4,thick*.55,dark);rect(a-thick*.63,near+H*.104+d,thick*.96,d,'#635694')
 }
 rect(X-half*.82,rail+H*.1,half*1.64,12,dark);rect(X-half*.82,rail+H*.1+2,half*1.64,3,'#534472')
 rect(X-half-d,near,half*2+d*2,rim+3,dark);rect(X-half,near+1,half*2,rim-1,frame);rect(X-half,near+2,half*2,3,trim)
 rect(X-half,near+rim-2,half*2,2,'#18284f')
 for(let s of [-1,1]){
  for(let i=0;i<3;i++)line(X+s*(half-14-i*7),near+6,X+s*(half-18-i*7),near+10,2,trim)
  rect(X+half*s-3,near,6,rim+2,dark);rect(X+half*s-2,near+3,4,rim-4,'#434875')
 }
 let colors=['#257abb','#2680c4','#2685c8','#248ace','#238ed0','#2390d5','#2396d8','#269adb','#289edf','#2ca3e2','#30aae5','#34ade8']
 if(look.table)colors=Array.from({length:12},(_,i)=>ramp(base,bright,i/11))
 let mid=R(project(0,.5)[1])
 let seed=1,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=far-2;y<=near;y++){
  let u=(y-far)/(near-far),w=R(half*(1/1.94+(1-1/1.94)*Math.max(0,u))),l=X-w,border=R((3+3*u)*q)
  rect(l-d,y,2*w+2*d,1,dark)
  if(y<far)continue
  rect(l,y,w*2,1,colors[Math.floor(u*11)])
  for(let k=0;k<5;k++){
    let a=R(l+random()*(w*2-12));rect(a,y,random()*11+1,1,k%2?'#ffffff0b':'#072f740b')
  }
  rect(l,y,w*.3,1,'#96e9fd0b')
  let shine=R(l+w*.18+u*20)
  for(let [a,b] of [[0,.12],[.15,.025],[.18,.19]]) rect(shine+w*a,y,w*b,1,'#90eeff12')
  rect(X+w*.79,y,w*.21,1,'#18259a10')
  if(look.table===3){
   for(let i=-3;i<=3;i++)rect(X+w*i/4,y,1,1,'#cc89ff48')
   if(Math.floor(Math.sqrt(1+u*3)*10)!==Math.floor(Math.sqrt(1+(u-1/(near-far))*3)*10))rect(l,y,2*w,1,'#c2aeff4b')
  }else if(look.table===4||look.table===1||look.table===2){
   for(const dir of [-1,1]){
    const step=1+u,at=dist=>X+dir*(w-dist*step)
    if(look.table===4){
     rect(at(7),y,1,1,'#ffca6970')
     const stripe=Math.abs(((y-far)%28)-14)
     rect(at(8+stripe*.57),y,2,1,'#ffcd6440')
    }else if(look.table===1){
     for(let i=0;i<3;i++)rect(at(8+i*5+3*Math.cos(u*28)),y,2,1,'#98ffe034')
    }else{
     let dash=((y-far)%26)
     if(dash<16)rect(at(10+dash*.7),y,step*4,1,'#ffc68f44')
    }
   }
  }
  rect(X-1,y,2,1,chalk)
  if(y<far+2||y>near-R(4*q))rect(l,y,w*2,1,chalk)
  for(let a of [l,X+w-border])rect(a,y,border,1,chalk)
 }
 rect(X-half,near+1,2*half,1,trim)
 let nw=R(half*factor(.5)),nh=R(.157*scale*factor(.5)),top=mid-nh
 for(let y=0;y<nh*.48;y++)rect(X-nw+y*2,mid+y,2*nw-y,1,'#19115844')
 ctx=net.getContext('2d')
 rect(X-nw-6,top,2*nw+12,nh,'#161c49a8')
 for(let i=0;i<2*nw+12;i+=3)rect(X-nw-6+i,top,1,nh,'#171735cc')
 for(let i=1;i<nh;i+=3)rect(X-nw-6,top+i,2*nw+12,1,'#171735cc')
 rect(X-nw-6,mid-1,2*nw+12,2,'#15214a');rect(X-nw-6,top-1,nw*2+12,5,'#24305c');rect(X-nw-6,top,nw*2+12,3,look.table===4?chalk:'#fff9ee')
 for(let s of [-1,1]){
  let x=X+s*(nw+6);rect(x-5,top-3,11,nh+13,dark);rect(x-3,top,6,nh+6,'#534c77')
  rect(x-3,top,2,nh+4,'#9295b5');rect(x-3,top-2,7,2,'#fff0cb')
  rect(x-6,mid-2,13,5,dark);rect(x-4,mid,8,2,'#8ca7c9')
 }
 ctx=c;c.imageSmoothingEnabled=false
}
const palette=[['#a51d46','#db2340','#ff3846','#ff5760','#ff9180','#ffcf95'],['#101635','#242454','#333778','#42519a','#7782c6','#b5c4ff'],['#0e1428','#1c213a','#313348','#42445c','#72758b','#a1abc6']]
function paddle(x,y,r,angle,blue=false,tilt=1,variant=0){
 if(blue===1)variant=0
 const [,skin,accent,handle]=looks.racket[variant]
 const p=blue?palette[+blue]:skin,ca=Math.cos(angle),sa=Math.sin(angle),sz=r/25
 for(let j=-Math.ceil(r*2.45);j<=r*2.45;j++){
  for(let i=-Math.ceil(r*2.35);i<=r*2.35;i++){
   let u=R((i*ca+j*sa)/sz),v=R((j*ca-i*sa)/sz),a=Math.abs(u),color=null
   if(v<18)v=R(18+(v-18)/tilt)
   let ell=(dx,dy,rad)=>(u-dx)**2*.98+(v-dy)**2*.88<=rad**2
   if(v>=16&&v<=57&&a<=(v>=54?8:7))color=dark
   if(v>=20&&v<56&&a<=5)color=u<-3?'#ffdc91':u<2?handle:u<4?'#ad4c38':'#793044'
   if(v>29&&v<54&&u>=-2&&u<=1)color=variant?accent:'#62344b'
   if(v>=52&&v<=54&&a<=5)color=v==52?'#67334b':'#ffba62'
   if(ell(-2,2,26)||ell(0,0,26))color=dark
   if(ell(-2,2,24))color='#d28252'
   if(ell(-1,1,24))color=variant?accent:'#ffe3a3'
   if(ell(0,0,24))color=dark
   if(ell(1,-1,23))color=p[0]
   if(ell(1,-2,22))color=p[1]
   if(ell(1,-4,21))color=p[2]
   if(ell(0,-6,19)&&v<1+u*.3)color=p[3]
   if(ell(1,-2,22)&&!ell(2,0,22)&&v<-5)color=p[4]
   if(ell(1,-2,21)&&!ell(1,0,21)&&u<-4&&v<-12)color=p[5]
   if((v===-15&&u>=-14&&u<=-11)||(v===-17&&u>=-12&&u<=-7)||(v===-18&&u>=-9&&u<=-6))color=p[5]
   if(variant&&Math.abs(u)<15&&Math.abs(v)<15){
    if(blue===2&&ell(0,0,21)&&!ell(0,0,19))color=accent
    if(blue!==2)color=emblem(variant,u,v)||color
   }
   if(v>=18&&v<=29&&a<=(v<23?11-(v-18):7))color=dark
   if(v>=20&&v<=28&&a<=(v<24?9-(v-20):5))color=v<22?'#ffedaf':u<0?accent:'#cd7441'
   if(a<=5&&v>=25&&v<=27)color=v==25?'#4d2a47':'#291e40'
   if(color)rect(x+i,y+j,1,1,color)
  }
 }
}
function mark(){
 ctx=$('mark').getContext('2d')
 paddle(24,12,10.5,.79)
 disk(6,9,5,5,dark);disk(6,9,3,3,'#fffce5');rect(4,11,5,1,'#ffc960')
 ctx=c
}
mark();resize();window.addEventListener('resize',resize)
function ball(x,y,r,variant=look.ball,preview=false){
 const [,rim,shadow,base,light]=looks.ball[variant]
 disk(x,y,r+.9,r+.9,rim);disk(x,y,r,r,shadow);disk(x,y-1,r-.5,r-1,base);disk(x-1,y-r*.21,r*.79,r*.72,light)
 if(variant){
  disk(x-r*.32,y-r*.5,Math.max(1,r*.19),Math.max(1,r*.12),'#ffffffed')
  if(variant===1||variant===3){
   for(let i=-R(.82*r);i<=R(.82*r);i++){
    const dy=(variant===1?1:-1)*i*.38+.15*r
    rect(x+i,y+dy,1,Math.max(1,r*.15),variant===1?'#f65e26':'#3889f5')
   }
  }else if(variant===4){
   const h=r*.22
   for(let i=0;i<5;i++)rect(x-(5-i)*h*.45,y+(i-1)*h*.4,(5-i)*h*.9,h*.5,'#c0236d')
   disk(x-h,y-h*.55,h*.86,h*.7,'#c0236d');disk(x+h,y-h*.55,h*.86,h*.7,'#c0236d')
  }
 }
 if(!preview&&b.rotation&&phase==='rally'){
  const side=Math.abs(b.side)>.75,t=b.rotation
  const offset=Math.sin(t)*r*.65
  disk(x+(side?offset:0),y+(side?0:offset),Math.max(1,r*.21),Math.max(1,r*.21),Math.cos(t)<0?'#dcc8a3':(b.spin<0?'#228fc7':'#d16c48'))
 }
}
// Leave room for the score and preview chart when a high lob is in flight.
function ballPosition(v,extra=0){
 const point=project(v.x,v.z,v.y+extra)
 const limit=H*(practice?(portrait?.36:.305):portrait?.24:.19)
 if(point[1]<limit+H*.045)point[1]=limit+H*.045*Math.exp((point[1]-limit-H*.045)/(H*.045))
 return point
}
function paint(now){
 c.clearRect(0,0,W,H)
 if(look.motion)skyline(now/1000)
 let idle=phase==='home'||phase==='ready',bob=Math.sin(now*.003)*.009
 function drawPad(p,ai){
  const st=Math.sin(p.swing*Math.PI),sign=ai?-1:1
  // Each stroke has a separate follow-through: lift, chop, scoop or punch.
  const [lift,reach,across,twist]=({
   lob:[.27,.025,.05,-.54],smash:[-.09,.19,.13,1.03],
   topspin:[.16,.09,.14,.95],slice:[-.11,.11,.028,-.35],left:[.015,.07,.23,.65],right:[.015,.07,-.23,-.65]
  })[p.style]||[.035,.066,.1,.5]
  let h=Math.max(.07,p.y+(idle?bob:0)+st*lift),z=ai?p.z-st*reach:Math.min(p.z+st*reach,Math.max(p.z,.46))
  const slicing=p.style==='slice'
  const side=p.swing>0?p.strokeSide||p.side:p.side
  const backhand=!ai&&side<0
  if(backhand){h+=.035*st;z=Math.min(z+.045*st,.47)}
  let [x,y,f]=project(p.x-side*across*st*(backhand?.48:1.46),z,h),r=scale*f*(ai?.128:.141)
  if(!ai)r*=(1-.13*positionFactor(p.z))*(touch&&!practice?TOUCH_SIZE:1)
  if(!ai)disk(x+8,Math.min(near-5,project(p.x,z,0)[1]-4),r*.88,r*.19,'#10277765')
  paddle(R(x),R(y),R(r),(ai?Math.PI:0)+p.angle+st*(backhand?-twist-.64:twist*side),ai?1:backhand?2:0,slicing?1-.49*st:1,ai?0:look.racket)
 }
 // the computer plays above the table's far half, so its paddle goes over the table (and behind the net)
 c.drawImage(layer,0,0)
 if(!practice)drawPad(cpu,true)
 if(!serving&&(phase==='ready'||phase==='toss')){
  const plan=servePlan()
  const [cx,cy]=project(clamp(plan.x,-1,1),clamp(plan.depth,.5,1))
  const guideY=Math.min(cy-9,project(0,.5,TAPE)[1]-9)
  const color=plan.net==='mesh'||plan.depth<.5||plan.depth>1||Math.abs(plan.x)>1?'#ff594e':deliveries[delivery].color
  for(let row=0;row<5;row++){
   rect(cx-6+row,guideY+row,13-2*row,2,'#17122e')
   rect(cx-4+row,guideY+row,9-2*row,1,color)
  }
  disk(cx,cy,14,5,'#122959');disk(cx,cy,12,4,color)
  disk(cx,cy,8,2,'#2674b4');rect(cx-1,cy-1,3,3,color)
  if(phase==='toss'){
   const progress=clamp(timer/TOSS_TIME,0,1),len=R(half*.39)
   rect(X-len/2-2,near+6,len+4,7,'#16122f')
   rect(X-len/2,near+8,len,3,'#716997')
   rect(X+len*.16,near+8,len*.17,3,'#64ffca')
   rect(X-len/2+len*progress-2,near+5,4,9,'#fff7cf')
  }
 }
 function drawNet(){
  c.drawImage(net,0,netTime>0?R(Math.sin(netTime*88)*netTime*7):0)
 }
 let [x,y,f]=ballPosition(b,idle?bob*1.5:0),r=Math.max(4,scale*f*.042)
 if(b.z>=0&&b.z<=1&&Math.abs(b.x)<1){
  let sy=project(b.x,b.z)[1]
  disk(x+4,sy,r*(1.22-b.y*.5),r*.32,'#10296486')
 }
 if(b.z<=.5)drawNet()
 if(phase==='rally'||phase==='toss')trail.forEach((v,i)=>{
   let [x,y,f]=ballPosition(v)
   const hue=strokes[v.kind]?.color||deliveries[v.delivery]?.color||'#fff5a3',size=r*(i+1)*.085
   disk(x,y,size,size,hue+(i>4?'b8':'65'))
 })
 if(b.z>.5){ball(x,y,r);drawNet()}
 drawPad(player,false)
 if(b.z<=.5)ball(x,y,r)
 if(idle){
  for(let s of [-1,1]){
   let a=(.5+.5*Math.sin(now*.005+s*2))*3+1
   rect(x+r*1.8*s-a,y-r*s,2*a+1,1,'#fffada');rect(x+r*1.8*s,y-r*s-a,1,2*a+1,'#fffada')
  }
 }
 for(let v of sparks){let [x,y]=project(v.x,v.z,v.y);rect(x,y,2+v.life*7,2+v.life*7,v.color)}
}

function drawChart(t){
 const el=$('chart'),g=el.getContext('2d')
 g.clearRect(0,0,el.width,el.height)
 g.fillStyle='#302956';g.fillRect(0,0,360,112)
 const x=v=>R(34+v.z*300),y=v=>R(98-v.y*83)
 g.fillStyle='#7babdb';g.fillRect(34,100,301,3)
 g.fillStyle='#fff0eb';g.fillRect(183,85,3,15)
 for(let k of [...shotNames.filter(key=>key!==selected),selected]){
  const frames=pathsByShot[k],active=k===selected
  g.beginPath()
  frames.forEach((v,i)=>i?g.lineTo(x(v),y(v)):g.moveTo(x(v),y(v)))
  g.strokeStyle=active?strokes[k].color:'#958eb5';g.lineWidth=active?3:1.25
  g.setLineDash(active?[]:[3,4]);g.stroke()
  if(active){
   const b=frames[Math.min(frames.length-1,Math.floor(t*180))]
   g.fillStyle='#201735';g.fillRect(x(b)-6,y(b)-6,12,12)
   g.fillStyle='white';g.fillRect(x(b)-4,y(b)-4,8,8)
  }
 }
}

// Scenery moves on a separate clock from the match and never enters collision tests.
const skyArt=new Image()
skyArt.src='sky.webp'
const birds=[[458,222,7],[508,206,6],[526,248,5],[558,236,5]]
const rooftops=[[1354,112],[87,294],[282,399],[1040,454],[1639,304]]
const windowsAt=[[64,362],[99,370],[72,391],[112,383],[45,458],[169,425],[198,455],[282,470],[321,494],[549,464],[1261,493],[1219,433],[1234,424],[1461,435],[1609,390],[1637,377],[1476,480],[1548,461]]
function skyline(t){
 const width=portrait?H*1672/941:W,ox=portrait?(W-width)*.25:0
 const px=x=>ox+width*x/1672,py=y=>H*y/941
 const busy=phase==='rally'||phase==='toss'
 if(skyArt.naturalWidth){
  // The painted birds become sprites. Continue the sky behind their starting positions.
  for(const [x,y] of birds){
   const left=Math.floor(px(x-17)),top=Math.floor(py(y-11))
   c.drawImage(skyArt,x===558?575:x-24,y-11,6,22,left,top,Math.ceil(width*34/1672)+1,Math.ceil(H*22/941)+1)
  }
 }
 for(let j=0;j<3;j++){
  const cx=((.08+j*.456+t*(.014+j*.002))%1.35-.18)*W,cy=H*(.161+j*.063)
  const tint=j===0?'#ff9baf72':'#ffb47e74'
  for(const [dx,dy,w] of [[-17,0,20],[-7,-2,12],[3,-3,26],[9,-5,24],[15,-7,11],[24,-2,24],[49,-4,8],[-32,2,10]]){
   rect(cx+dx,cy+dy,w,2,tint)
  }
 }
 for(let j=0;j<4;j++){
  const [sx,sy,span]=birds[j]
  const u=((t*.039+.35)%1.3)-.35
  const x=R((portrait?W*.38:px(458))-u*W+(sx-458)*.5+4*Math.sin(t*1.4+j))
  const y=R(py(sy)+6*Math.sin(t*1.2+j*.48)-u*25)
  const a=Math.cos(t*(4.85+.16*j)+j*1.2)
  const tint='#452751da'
  for(let i=-span;i<=span;i++){
   const f=Math.abs(i/span)
   rect(x+i,y-a*f*span*.48-1.3*Math.sin(f*3.14),1,f<.35?2:1,tint)
  }
 }
 // Sun glints and rooftop lights.
 for(let j=0;j<5;j++){
  const x=px(314)+Math.sin(t*.43+j*2.5)*width*.032
  rect(x,py(282+j*10),10+Math.sin(t*.87+j)*7,1,'#fff2b49c')
 }
 for(let j=0;j<rooftops.length;j++){
  const [x,y]=rooftops[j],f=Math.max(0,Math.cos(t*3.2+j*1.83))**6
  if(f>.06){
   c.globalAlpha=f
   disk(px(x),py(y),j?2:4,j?2:4,'#ff574e52')
   rect(px(x)-1,py(y)-1,2,2,'#fff2c5')
   c.globalAlpha=1
  }
 }
 windowsAt.forEach(([x,y],i)=>{
  c.globalAlpha=.42*Math.max(0,Math.sin(t*.83+i*4.1))
  rect(px(x),py(y),2,2,'#ffdf80')
 });c.globalAlpha=1
 // Petals stay behind the table. Keep the central return lane clear.
 for(let i=0;i<26;i++){
  const d=i%5,age=(t*(.04+.006*d)+i*.381966)%1
  const v=(age*(.39+.04*d)+i*.732+t*.007)%1
  const x=(v*1.22-.11)*W+16*Math.sin(t*1.8+i)
  const y=H*(age*1.18-.115)+9*Math.sin(t*1.74+i*3)
  if(y>.255*H&&Math.abs(x-X)<half*(busy?.82:.62))continue
  const tilt=Math.sin(t*(2.2+.16*d)+i*3),size=d===4?4:2
  c.globalAlpha=(busy?.51:.92)*clamp((Math.abs(x-X)/W-.11)*7,0,1)
  rect(x,y,size,1,'#f86893')
  rect(x+size*.5,y-tilt,size,2,'#ffacc3')
  rect(x+size,y-tilt*2,size*.67,1,'#ffe0ca')
 }
 c.globalAlpha=1
}
