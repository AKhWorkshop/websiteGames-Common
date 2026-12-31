// The start, pause, result and help menus. The game itself is in play.js.
const LEVELS=['سهل','متوسط','صعب']
const store={
 all(){try{return JSON.parse(localStorage.getItem('rally'))||{}}catch{return {}}},
 get(k,d){return this.all()[k]??d},
 set(k,v){try{localStorage.setItem('rally',JSON.stringify({...this.all(),[k]:v}))}catch{}}
}
const safe=t=>PIFOnline.esc(t)
let menuMode='',overTimer=0,counted=false
const wins=i=>{const r=store.get('rec',{})[i];return r?'فزت '+r[0]+' من '+r[1]:'لم تلعب بعد'}
const levelButtons=()=>'<div class="g g3">'+LEVELS.map((n,i)=>'<button data-level="'+i+'">'+n+'<small>'+wins(i)+'</small></button>').join('')+'</div>'
const settings=()=>'<h2>الإعدادات</h2><div class="g g2"><button data-do="look">المظهر</button><button data-do="sound"></button></div><div class="g"><button data-do="help">كيف ألعب</button></div>'
const menus={
 home:()=>'<h1>تنس الطاولة</h1><p>يفوز من يصل إلى 11 نقطة أولًا.</p><div class="g"><button class="yellow" data-do="net">العب عبر الشبكة<small>كل لاعب يلعب من جواله</small></button></div><h2>ضد الكمبيوتر</h2>'+levelButtons()+
  '<h2>تعلّم الضربات</h2><div class="g"><button data-do="shots">جرّب الضربات<small>شاهد مسار كل ضربة</small></button></div>'+settings(),
 pause:()=>link?'<h1>قائمة اللعبة</h1><p>النتيجة: أنت '+score[0]+'، '+safe(link.name)+' '+score[1]+'<br>اللعب مستمر عند خصمك.</p><div class="g"><button class="yellow" data-do="resume">متابعة اللعب</button></div>'+settings()+'<div class="g"><button data-do="quit">اخرج من الغرفة</button></div>':'<h1>توقف مؤقت</h1><p>النتيجة: أنت '+score[0]+'، الكمبيوتر '+score[1]+' · '+LEVELS[difficulty]+(score[0]<score[1]?'<br>إن خرجت الآن وأنت متأخر تُحسب خسارة.':'')+'</p><div class="g"><button class="yellow" data-do="resume">متابعة اللعب</button></div>'+settings()+
  '<div class="g g2"><button data-do="again">ابدأ من جديد</button><button data-do="home">قائمة اللعبة</button></div>',
 ended:()=>'<h1>انتهت اللعبة</h1><p>'+safe(endText)+'</p><div class="g"><button class="yellow" data-do="home">قائمة اللعبة</button></div>',
 over:()=>link?'<h1>'+(winner?'فاز '+safe(link.name):'فزت!')+'</h1><p>النتيجة: أنت '+score[0]+'، '+safe(link.name)+' '+score[1]+(link.asked&&!link.waiting?'<br>خصمك يريد مباراة أخرى.':'')+'</p><div class="g"><button class="yellow" data-do="again"'+(link.waiting?' disabled>ننتظر خصمك…':'>مرة أخرى')+'</button><button data-do="quit">اخرج من الغرفة</button></div>':'<h1>'+(winner?'فاز الكمبيوتر':'فزت!')+'</h1><p>النتيجة: أنت '+score[0]+'، الكمبيوتر '+score[1]+' · '+LEVELS[difficulty]+'<br>هذا المستوى: '+wins(difficulty)+'</p><div class="g"><button class="yellow" data-do="again">مرة أخرى</button><button data-do="home">قائمة اللعبة</button></div>',
 help:()=>'<h1>كيف ألعب</h1><ul><li><b>الإرسال:</b> اختر نوعه، وحرّك إصبعك أو الفأرة للتصويب، ثم المس الطاولة لترفع الكرة. اضرب وهي تنزل، حين يصل المؤشر إلى المنطقة الخضراء.</li>'+
  '<li><b>الرد:</b> اسحب المضرب إلى مكان الكرة بعد ارتدادها، فيضربها وحده. اقترب للكرات القصيرة، وابتعد للطويلة.</li>'+
  '<li><b>الضربات:</b> العلوية ترفع الكرة المنخفضة ثم تهبط بها، والسفلية تُبطئها بعد الارتداد، والعالية تمنحك وقتًا، والساحقة للكرات المرتفعة فقط. وإن لم تختر فالضربة مباشرة.</li>'+
  '<li><b>القوانين:</b> يفوز من يصل إلى 11 نقطة بفارق نقطتين. ويتبدل الإرسال كل نقطتين. وإذا لمس الإرسال الشبكة وعبرها يُعاد.</li>'+
  '<li><b>لوحة المفاتيح:</b> الأسهم للحركة، و1 إلى 5 لاختيار الضربة، والمسافة للضرب، وP للتوقف.</li></ul>'+
  '<div class="g"><button class="yellow" data-do="back">رجوع</button></div><p><a href="credits.html" target="_blank" rel="noopener">مصادر الأصوات</a></p>'
}
function soundLabel(){const el=$('menu').querySelector('[data-do=sound]');if(el)el.textContent='الصوت: '+(muted?'مغلق':'يعمل')}
function openMenu(mode){
 clearTimeout(overTimer);overTimer=0;keys={};drag=null
 menuMode=mode;modal=mode==='home'||mode==='over'||mode==='ended'?'':'menu'
 $('menu').innerHTML='<div class="sheet">'+menus[mode]()+'</div>';$('menu').hidden=false;$('menu').scrollTop=0
 document.body.classList.add('menuOn');soundLabel()
 const first=$('menu').querySelector('.yellow');if(first)first.focus({preventScroll:true})
}
function closeMenu(){$('menu').hidden=true;menuMode='';modal='';document.body.classList.remove('menuOn');canvas.focus({preventScroll:true})}
// a match against the computer left while behind counts as lost, also when the page was closed
function record(level,won){const rec=store.get('rec',{}),r=rec[level]||[0,0];rec[level]=[r[0]+(won?1:0),r[1]+1];store.set('rec',rec)}
function leftMatch(){const o=store.get('open',null);if(!o)return;store.set('open',null);if(o[1]<o[2])record(o[0],false)}
function goHome(){leftMatch();practice=false;newMatch();openMenu('home')}
function play(level){leftMatch();difficulty=level;store.set('level',level);practice=false;counted=false;newMatch();phase='ready';reset();closeMenu()}
let helpFrom='home'
const acts={
 resume:closeMenu,home:goHome,again:()=>link?link.again():play(difficulty),quit:()=>link.quit(),
 net(){$('menu').hidden=true;menuMode='';PIFOnline.open(NET)},
 look:()=>openLook(),sound:()=>$('sound').click(),
 help(){helpFrom=menuMode;openMenu('help')},back:()=>openMenu(helpFrom),
 shots(){closeMenu();preview('drive')}
}
$('menu').onclick=e=>{
 const el=e.target.closest('button');if(!el)return
 unlock()
 if(el.dataset.level)play(+el.dataset.level);else acts[el.dataset.do]()
}
// called by play.js whenever the page changes: a finished match is counted once, then its result is shown
function matchState(){
 if(phase==='point'&&!link&&!practice)store.set('open',[difficulty,...score])
 if(phase!=='over'||overTimer||menuMode)return
 if(link){link.asked=link.waiting=false;overTimer=setTimeout(()=>openMenu('over'),1100);return}
 if(counted)return
 counted=true
 store.set('open',null);record(difficulty,!winner)
 overTimer=setTimeout(()=>openMenu('over'),1100)
}
leftMatch();muted=store.get('muted',false);difficulty=clamp(store.get('level',1),0,2);updateIcons()
if(PIFOnline.fromLink(NET))$('menu').hidden=true;else openMenu('home')
