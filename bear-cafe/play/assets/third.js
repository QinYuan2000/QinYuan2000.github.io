'use strict';
// Use the same sample for a remembered sound and its source on the counter.
const rate=24000,beat=.56;
let context=null,playing=null,cues=[];
const pcm={};
function unlock(){
 if(state.muted)return;
 try{
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!context)context=new Context();
  if(context.state==='suspended')context.resume().catch(()=>{});
 }catch(e){}
}
function clip(id){
 if(!pcm[id]){
  const data=atob(SAMPLES[id]),samples=new Float32Array(data.length/2);
  for(let i=0;i<samples.length;i++)samples[i]=((data.charCodeAt(i*2+1)<<24>>16)+data.charCodeAt(i*2))/32768;
  pcm[id]=samples;
 }
 return pcm[id];
}
function mix(seq){
 let duration=seq.length*beat;
 seq.forEach((id,i)=>{if(id!=='rest')duration=Math.max(duration,i*beat+clip(id).length/rate)});
 const result=new Float32Array(Math.ceil((duration+.07)*rate));
 seq.forEach((id,i)=>{
  if(id==='rest')return;
  const buff=clip(id),start=Math.round(beat*i*rate);
  for(let j=0;j<buff.length;j++)result[start+j]+=buff[j];
 });
 let peak=.92;for(const v of result)peak=Math.max(peak,Math.abs(v));
 if(peak>.92)for(let j=0;j<result.length;j++)result[j]*=.92/peak;
 return result;
}
function silenceAudio(){
 if(playing)try{playing.stop()}catch(e){}playing=null;
}
function stopSequence(){
 silenceAudio();cues.forEach(clearTimeout);cues=[];
 document.querySelectorAll('.playing').forEach(el=>el.classList.remove('playing'));

}
function cue(fn,ms){cues.push(setTimeout(fn,ms))}
function playNotes(seq,pulse,finish){
 stopSequence();unlock();
 const samples=mix(seq);
 if(context&&!state.muted&&!document.hidden)try{
  const data=context.createBuffer(1,samples.length,rate);data.getChannelData(0).set(samples);
  const src=context.createBufferSource();src.buffer=data;src.connect(context.destination);
  src.start();playing=src;
 }catch(e){}
 if(pulse)seq.forEach((id,i)=>cue(()=>pulse(id,i),i*beat*1000));
 if(finish)cue(finish,1000*samples.length/rate);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSequence()});
// The horn crosses twice. The last impact overlaps the second call, so its
// wood-borne part can surface when the listener lowers their head.
const surfaceShot={wood:'wood',slide:'cloth',rest:'lift'};

function passage(last,depth){
 const res=new Float32Array(rate*3.36);
 function lay(name,start,gain,low){
  let y=0;const s=clip(name),offset=Math.floor(start*rate);
  for(let i=0;i<s.length&&i+offset<res.length;i++){
   y+=low*(s[i]-y);res[i+offset]+=y*gain;
  }
 }
 const hull=.66-depth*.43;
 lay('ship',0,hull,1-.9*depth);lay('ship',1.46,hull,1-.9*depth);
 if(last)lay(last,2.25,last==='pad'?.19:(.012+.95*depth),.7);
 return res
}
function audition(samples){
 stopSequence();unlock();
 if(context&&!state.muted&&!document.hidden)try{
  const b=context.createBuffer(1,samples.length,rate);b.getChannelData(0).set(samples);
  let src=context.createBufferSource();src.buffer=b;src.connect(context.destination);src.start();playing=src
 }catch(e){}
}
function beginListen(){
 changeChapter(3);audioEnabled=true;unlock();state.takes=state.takes||{};
 soundtrack();listenRoom()
}
function nextSound(n){markStep(n);listenRoom()}
function listenRoom(){
 const k=state.step;
 setScenery(['three','three','ear','three','empty',surfaceShot[state.surface],surfaceShot[state.surface],'siesta','shift'][k]);
 switch(k){
  case 0:return talk([
   ['bird','馒头猪，你把左脸贴在桌上，整整十七分钟了。'],
   ['pig','十五分钟。'],['bird','我看着钟呢。'],['pig','头两分钟贴的是右脸。']
  ],()=>nextSound(1),'听窗外');
  case 1:return sailing();
  case 2:return state.present?compareDesk():memory();
  case 3:return talk([
   ['bear','我都挑汽笛响的时候放杯子了。你这也听得见？'],
   ['pig','你干吗非得等汽笛响？'],['bear','怕吵醒你啊。昨天一放下你就抬头了，我今天才垫了块布。'],
   ['pig','我在等你说话呢。'],['bear','等我？'],['pig','你敲桌子，不是叫我吗？'],
   ['bear','趴那儿听着有这么响？'],['pig','明天三点一刻，你来趴一回。'],['bird','船是三点十七分。'],
   ['pig','给他两分钟，挑一边脸。']
  ],()=>cut(()=>nextSound(4)),'第二天');
  case 4:return serveQuiet();
  case 5:return response();
  case 6:return waitForBoat();
  case 7:return nap();
  case 8:return shift();
 }
}
function sailing(){
 enter('listen',ribbon()+'<div class="fogWord" aria-live="polite" id="boatWord"></div>'+bar(choice('t-river',svg('play')+'再听一遍')+btn('t-missing','问问馒头猪'+svg('arrow'),'gold','id="askPig"')));
 audition(passage('pad',1));
 const word=$('boatWord');
 word.textContent='呜……';cue(()=>word.textContent+='　呜……',1450);
 cue(()=>{word.textContent+='　？';if($('askPig'))$('askPig').classList.add('ready')},2510)
}
function recall(){
 stopSequence();talk([
  ['pig','咦，今天怎么少了一声？'],['bear','这班船一直响两声。'],
  ['pig','昨天还有一下。很短，就在第二声快完的时候。'],
  ['bird','我也在，怎么从没听见过？'],['pig','你把脸贴这儿。']
 ],()=>cut(()=>nextSound(2)),'回想昨天')
}
// Render actual audio envelopes, with a travelling highlight while playing.
function plotAudio(id,data,color='#ffdfa1'){
 const el=$(id);if(!el)return;
 const c=el.getContext('2d'),w=el.width,h=el.height;
 c.clearRect(0,0,w,h);c.lineWidth=2.5;c.strokeStyle=color;c.lineCap='round';c.beginPath();
 for(let x=1;x<w;x+=5){
  let v=0;
  for(let i=Math.floor(x/w*data.length);i<Math.floor((x+5)/w*data.length);i+=2)v=Math.max(v,Math.abs(data[i]||0));
  const m=Math.max(1,Math.min(.48,Math.sqrt(v)*.52)*h);c.moveTo(x,h/2-m);c.lineTo(x,h/2+m)
 }
 c.stroke()
}
function memory(){
 const depth=state.depth||0;
 enter('listenboard',ribbon()+
 '<div class="earMeter"><span>抬头</span><input type="range" aria-label="耳朵离桌面的距离" min="0" max="100" value="'+Math.round(depth*100)+'" id="distance"><span>贴桌</span></div>'+
 '<div class="earZone" id="lower"></div><div class="woodEcho" id="echo"></div>'+
 '<div id="match">'+nodeAt('t-try-tap','杯子',68,42)+nodeAt('t-try-spoon','金匙',81,56)+nodeAt('t-try-ring','铜铃',92,39)+'</div>'+
 '<section class="listening"><div class="leftmix"><span id="earText"></span><div class="audioStrip"><canvas id="wave" width="810" height="78"></canvas><i id="playMark"></i></div></div>'+
 '<div class="listenMsg"><div id="listenLine" aria-live="polite"></div><div class="listenBtns">'+choice('t-repeat',svg('play')+'重听')+btn('t-depth','贴桌听','gold','id="bend"')+btn('t-today','试试今天这杯'+svg('arrow'),'gold','id="found" hidden')+'</div></div></section>');
 const slider=$('distance'),panel=$('lower');
 slider.oninput=()=>{silenceAudio();setEar(+slider.value/100)};
 slider.onchange=()=>{state.depth=+slider.value/100;save();playMemory()};
 let moved=false,y0=0,z0=0;
 panel.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;panel.setPointerCapture(e.pointerId);moved=false;y0=e.clientY;z0=state.depth||0};
 panel.onpointermove=e=>{
  if(!panel.hasPointerCapture(e.pointerId))return;
  if(Math.abs(e.clientY-y0)>4)moved=true;
  if(moved)setEar(Math.min(1,Math.max(0,z0+(e.clientY-y0)/game.clientHeight*3)))
 };
 panel.onpointerup=e=>{
  if(!panel.hasPointerCapture(e.pointerId))return;
  if(!moved&&z0>=.65){
   const rect=game.getBoundingClientRect(),x=100*(e.clientX-rect.left)/rect.width,y=100*(e.clientY-rect.top)/rect.height;
   if(y>42&&y<67){
    if(x>65&&x<=75)return tryObject('tap');
    if(x>75&&x<87)return tryObject('spoon');
    if(x>=87)return tryObject('ring');
   }
  }
  if(!moved)setEar(z0<.65?1:0);save();playMemory()
 };
 panel.onpointercancel=()=>{save();playMemory()};
 setEar(depth);playMemory()
}
function setEar(d){
 state.depth=d;const low=d>=.65;$('distance').value=Math.round(d*100);
 game.style.setProperty('--depth',d);
 $('bend').textContent=low?'抬头听':'贴桌听';
 $('earText').textContent='昨天　·　'+(low?'脸贴着木桌':'抬头听');
 $('listenLine').textContent=low?'呜……　呜……　嗒。　哪样东西响了？':'呜……　呜……　　把耳朵往下移。';
 $('match').hidden=!low;$('found').hidden=!state.found;$('bend').hidden=false;
 plotAudio('wave',passage('tap',d))
}
function playMemory(){
 const d=state.depth||0;setEar(d);
 const pipe=passage('tap',d);audition(pipe);
 const m=$('playMark');m.getAnimations?.().forEach(a=>a.cancel());
 if(!quietMotion)m.animate?.([{left:'0%',opacity:1},{left:'100%',opacity:.4}],{duration:3360});
 if(d>=.65){
  save();cue(()=>{if(mode==='listenboard'&&state.depth>=.65&&$('echo')){$('echo').style.left='25%';ripple()}},2250)
 }
}
function ripple(){
 const e=$('echo');if(!e)return;
 e.innerHTML='<i></i><i></i><i></i>'
}
function tryObject(which){
 if(mode!=='listenboard'||state.depth<.65)return;
 const txt={tap:'馒头猪　「对，就是这一下。」',ring:'叮……　馒头猪　「这声还在响呢。」',spoon:'叮叮叮。　胖胖鸟　「倒是很像有人在吃布丁。」'};
 const vec=passage(which,1);
 playNotes([which]);plotAudio('wave',vec,which==='tap'?'#ffdfa1':'#ffd3c4');
 $('earText').textContent='换成'+({ring:'铜铃',tap:'杯底碰木头',spoon:'金匙碰杯沿'}[which])+'的声音';
 $('listenLine').textContent=txt[which];$('playMark').getAnimations?.().forEach(a=>a.cancel());
 if(which==='tap'){
  $('echo').style.left='70%';ripple();state.found=true;save();$('found').hidden=false;$('bend').hidden=false;
 }
}
function compareDesk(){
 setScenery('testdesk');
 enter('replace',ribbon()+
  '<div class="woodEcho" id="echo"></div><div id="land" aria-hidden="true"></div>'+
  '<div id="trial" tabindex="0" role="slider" aria-label="放下可可杯的位置" aria-valuemin="37" aria-valuemax="69"><span id="softShadow"></span><img id="mug" alt="" src="'+fileFor('cocoa')+'"></div>'+
  '<section class="listening"><div class="leftmix"><span id="earText">今天　·　胖胖鸟试着放了一次</span><div class="audioStrip"><canvas id="wave" width="810" height="78"></canvas><i id="playMark"></i></div></div>'+
  '<div class="listenMsg"><div id="listenLine" aria-live="polite"></div><div class="listenBtns">'+choice('t-old',svg('play')+'再听昨天')+btn('t-drop','换个地方放','gold','id="moveMug"')+btn('t-solve','告诉大头熊'+svg('arrow'),'gold','id="found" hidden')+'</div></div></section>');
 let active=false;
 const trial=$('trial'),spot=$('land');
 const toX=e=>100*(e.clientX-game.getBoundingClientRect().left)/game.clientWidth;
 function see(x){
  x=x>61?69:Math.max(37,Math.min(58,x));
  trial.style.setProperty('--mx',x+'%');trial.setAttribute('aria-valuenow',Math.round(x));
  trial.setAttribute('aria-valuetext',x===69?'杯垫上':'木头上');trial.classList.toggle('mat',x===69);
  return x
 }
 function drop(x){
  active=false;trial.classList.remove('holding');
  x=state.cupX=see(x);
  const hard=x<62;
  const clipName=hard?'tap':'pad';playNotes([clipName]);
  const data=passage(clipName,1);plotAudio('wave',data);
  $('earText').textContent=hard?'今天　·　嗒！':'今天　·　扑。';
  $('listenLine').textContent=hard?(x<42?'馒头猪　「我听见了，别再往我这儿挪了。」':'胖胖鸟　「怪不得今天听不见。」'):'挪一挪可可杯，找回昨天的声音。';
  $('moveMug').textContent=hard?'再放回去':'换个地方放';
  spot.style.left=(hard?69:48)+'%';
  $('found').hidden=!hard;
  if(hard){$('echo').style.left=x+'%';ripple()}else $('echo').innerHTML='';
  save()
 }
 trial.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  silenceAudio();trial.setPointerCapture(e.pointerId);active=true;trial.classList.add('holding');see(toX(e))
 };
 trial.onpointermove=e=>{if(active&&e.isPrimary)see(toX(e))};
 trial.onpointerup=e=>{if(active&&e.isPrimary)drop(toX(e))};
 trial.onpointercancel=()=>drop(state.cupX||69);
 trial.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Enter'){
   e.preventDefault();drop(e.key==='ArrowLeft'?48:e.key==='ArrowRight'?69:state.cupX)
  }
 };
 $('moveMug').onclick=()=>{drop(state.cupX===69?48:69)};
 drop(state.cupX||69)
}

function serveQuiet(){
 if(!state.ready)return talk([['pig','挑好哪边脸了？'],['bear','下巴。']],()=>{
  state.ready=true;save();serveQuiet()
 });
 enter('serving',ribbon()+
  spot('t-rest','杯子放上杯垫',39,79,11.6,10)+spot('t-wood','直接放在木桌上',51,80,13,10)+
  spot('t-hat','礼帽',85,64,14,20)+
  '<div id="targets"><i></i><i></i></div><p class="taskline">把咖啡放在他面前，试试他听不听得见。</p>'+
  bar(btn('t-rest','放到杯垫上','soft')+btn('t-slide','先拖过杯垫','soft')+btn('t-wood','直接放木桌上','gold')));
 playNotes(['ship','rest','rest','ship'])
}
function placeAt(where){
 if(mode!=='serving')return;
 state.surface=where;state.takes[where]=true;state.step=5;save();
 setScenery(surfaceShot[where]);
 const caption={wood:'嗒。',slide:'沙……',rest:'……'};
 enter('impact',ribbon()+'<span class="fogWord">'+caption[where]+'</span>');
 playNotes([where==='wood'?'tap':where==='slide'?'slide':'pad']);
 const timer=setTimeout(()=>{if(mode==='impact')response()},where==='wood'?480:930);
 leaveFrame=()=>clearTimeout(timer);
}
function response(){
 const lines={
  wood:[['bear','哎。'],['pig','我没叫你。'],['bear','……我知道。']],
  slide:[['bear','哎。'],['pig','我都垫上了。'],['bear','我听见你把垫子拖过来了。']],
  rest:[['bird','听见了吗？'],['bear','你问我之前，没有。']]
 };
 talk([...lines[state.surface],['bird','还不起来啊？'],['bear','等下一班。']],()=>nextSound(6));
}
function waitForBoat(){
 enter('afternoon',ribbon()+
  spot('t-ship','下一班船',26,36,14,13,'',true)+
  spot('t-bear','大头熊',58,39,25,37)+spot('t-pig','馒头猪',8,46,25,32)+spot('t-bird','胖胖鸟',36,45,17,32)+
  spot('t-hat','礼帽',84,64,15,18)+spot('t-pad','碎花杯垫',state.surface==='slide'?51:40,78,10,10)+
  bar(choice('t-alt','换个放法')+btn('t-ship',svg('ship')+'等下一班船','gold')));
}
function nap(){
 playNotes(['ship']);talk([
  ['bird','睡着了。'],['pig','你怎么知道？'],['bird','眼睛都闭上了。'],['pig','那可不一定。'],
  ['bird','来客人了。咱俩谁够得着咖啡机啊？',null,'bell'],['pig','上来。']
 ],()=>{state.ended=true;cut(()=>{nextSound(8);sound('pour')})},'去吧台')
}
function shift(){
 enter('shift',ribbon()+spot('t-buns','蝴蝶酥',81,72,18,19,'',true)+spot('t-sleep','大头熊',6,35,25,34)+
 spot('t-button','咖啡机',72,12,22,39)+spot('t-coffee','咖啡杯',73,52,12,17,'',true)+spot('t-crew','两位店员',37,14,32,73)+spot('t-coat','礼帽',0,61,15,14)+
 spot('t-boat','渡轮',32,28,9,16)+bar(choice('book',svg('book')+'手记')+choice('t-alt','再放一次咖啡')+btn('home','回到标题页','green')));
}
function soundBook(){
 let shots=Object.keys(state.takes||{}).map(n=>surfaceShot[n]);if(state.ended)shots.push('siesta','shift');
 const msg=state.ended?'大头熊睡着的这一小时，店照常开着。':state.step<3?(state.present?'试着把杯子放在别的地方。点杯垫可以放回原处。':'往下拖，或点「贴桌听」。点桌上的东西，试着找出昨天多出来的那一声。'):'试试挪动杯子和挪动杯垫有什么不同。';
 showSheet('<h2>三点十七分</h2><p>'+msg+'</p>'+gallery(shots)+
  '<div class="foot">'+btn('dismiss','回去','green')+btn('credits','音乐与制作','paperAction')+visitHint()+'</div>')
}
function soundAction(a){
 if(a.startsWith('try-'))return tryObject(a.slice(4));
 switch(a){
  case 'river':return sailing();
  case 'missing':return recall();
  case 'depth':setEar(state.depth>=.65?0:1);save();return playMemory();
  case 'repeat':return playMemory();
  case 'old':
   audition(passage('tap',1));plotAudio('wave',passage('tap',1));$('earText').textContent='昨天　·　呜……　呜……　嗒！';break;
  case 'today':
   stopSequence();state.present=true;save();return cut(compareDesk);
  case 'solve':if(state.found&&state.cupX<62)return cut(()=>nextSound(3));break;
  case 'rest':case 'slide':case 'wood':return placeAt(a);
  case 'alt':state.ended=false;return nextSound(4);
  case 'ship':return cut(()=>nextSound(7));
  case 'hat':return talk([['pig','刚才怎么摘帽子了？'],['bear','我上回一低头，就拿它接了半杯咖啡。']],listenRoom);
  case 'bear':return talk([['pig','怎么样？'],['bear','你平时趴多久？'],['pig','看你几点打烊。']],waitForBoat);
  case 'bird':return talk([['bird','馒头猪，你每天在这儿听多久？'],['pig','听到你坐上来为止。']],waitForBoat);
  case 'pig':return talk([['pig','你怎么不用左脸？'],['bear','下巴搁这儿，两边都听得见。']],waitForBoat);
  case 'pad':return talk([['bird','碎花猪订座了？'],['bear','一位，靠窗。'],['bird','那还差一块。']],waitForBoat);
  case 'coffee':{
   const last=loadChapter(1)?.orders?.bear;
   return talk([
    ['bird',last?'给大头熊也做杯'+drinkName(last.recipe)+'？上回他喝的就是这个。':'大头熊那杯也一起做吗？'],
    ['pig','等他睁眼了再做，省得凉。'],['bird','那你的呢？'],['pig','我的现在就做。']
   ],shift,null,last?{...last,id:'bear'}:null)
  }
  case 'button':sound('pour');return talk([['bird','往左一点。'],['pig','你刚叫我往右。'],['bird','刚才是接咖啡，现在要打奶泡。']],shift);
  case 'crew':return chatter('firstJob',[
   [['bird','我重不重？'],['pig','你今天吃了几块蝴蝶酥？'],['bird','两块。'],['pig','嗯。没猜错。']],
   [['bird','馒头猪，你耳朵能往前翻一点吗？'],['pig','干吗？'],['bird','挡着价目表了。']]
  ],shift);
  case 'coat':return talk(loadChapter(2)?.loan==='hat'?
    [['bird','店长的帽子，要不要再戴一回？'],['pig','你坐哪儿？']]:
    [['bird','大头熊说，戴上帽子就是店长。'],['pig','你想戴？'],['bird','我是怕他醒了，发现店长换人了。']],shift);
  case 'sleep':return talk([['bird','我看他没睡着。'],['pig','怎么说？'],['bird','刚才有人说结账，他耳朵动了一下。']],shift);
  case 'buns':return chatter('crumbs',[
   [['bird','那块蝴蝶酥，我能吃吗？'],['pig','下来吃。'],['bird','为什么？'],['pig','上回我一低头，可可上漂了一层酥皮。']],
   [['pig','你不是说就吃一块吗？'],['bird','刚才那块一拿就碎了。'],['pig','所以？'],['bird','我还没吃过整的。']]
  ],shift);
  case 'boat':return talk([['bird','咱们替他看店，他就能坐一趟船了。'],['pig','行。'],['bird','那你明天有空吗？'],['pig','你这是在约我上班？']],shift)
 }
}
cover();
