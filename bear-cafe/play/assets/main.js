'use strict';
const $=id=>document.getElementById(id);
const game=$('game'),shop=$('shop'),desk=$('desk'),modal=$('modal');
const svg=s=>'<svg aria-hidden="true"><use href="#'+s+'"/></svg>';
const btn=(act,content,cls='',extra='')=>'<button type="button" data-do="'+act+'" class="'+cls+'" '+extra+'>'+content+'</button>';
const round=(a,s,tip)=>btn(a,svg(s),'round','aria-label="'+tip+'" title="'+tip+'"');
const alias={...names,mother:'猪妈妈'};
const initial=()=>({orders:{},opened:false,ended:false,secret:false,muted:false,active:null});
let chapter=1;
let key='bearCafe.windowSeat.5';
let state=initial();
try{
 const json=JSON.parse(localStorage.getItem(key));
 if(json && json.orders && Object.keys(json.orders).every(id=>names[id]))state={...state,...json};
}catch(e){}
const inMemory={};
function save(){
 inMemory[key]=state;
 try{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem('bearCafe.quiet',String(state.muted))}catch(e){}
}
try{const quiet=localStorage.getItem('bearCafe.quiet');if(quiet!==null)state.muted=quiet==='true'}catch(e){}
let mode='cover',speech=[],callback=null,animating=false,progress=0,tipTimer,modalReturn='',prevFocus;
let audioEnabled=false,track=-1;
const music=['JazzBrunch','Schumann'].map(name=>{const a=new Audio();a.preload='none';a.src='assets/'+name+'.mp3';a.loop=true;return a});
const sfx={};
for(const n of ['bell','cup','stir','pour'])sfx[n]=new Audio('assets/'+n+'.mp3');
function sound(label){
 if(state.muted||document.hidden)return;
 const a=sfx[label];a.volume=({bell:.18,cup:.24,pour:.78,stir:.52})[label];
 try{a.currentTime=0;a.play().catch(()=>{})}catch(e){}
}
const rainLoop=new Audio();rainLoop.preload='none';rainLoop.src='assets/rain.mp3';
rainLoop.loop=true;rainLoop.volume=.31;
function soundtrack(){
 const quiet=!audioEnabled||state.muted||document.hidden;
 if(quiet||chapter!==2||state.step>12)rainLoop.pause();
 else if(rainLoop.paused)rainLoop.play().catch(()=>{});
 const target=state.ended?1:0;
 if(track!==target){music.forEach(a=>a.pause());track=target}
 const a=music[track];a.volume=target?.39:chapter===2?.095:.17;
 if(quiet||(chapter===3&&!state.ended)){
  music.forEach(a=>a.pause());return
 }
 if(a.paused)a.play().catch(()=>{});
}
document.addEventListener('visibilitychange',soundtrack);
function tools(){
 $('tools').innerHTML=(mode==='cover'?'':round('home','back','回到标题页'))+btn('book',svg('book')+'手记','topbtn')+
 round('music',state.muted?'mute':'note',state.muted?'打开声音':'关闭声音')+
 ((document.fullscreenEnabled||document.webkitFullscreenEnabled)?round('max','big','切换全屏'):'');
}
function notice(txt){
 const t=$('toast');t.textContent=txt;t.classList.add('on');clearTimeout(tipTimer);tipTimer=setTimeout(()=>t.classList.remove('on'),2300);
}
function cut(fn){
 if(animating)return;animating=true;
 $('fade').classList.add('on');
 setTimeout(()=>{fn();$('fade').classList.remove('on');$('fade').getBoundingClientRect();$('fade').classList.add('out')},290);
 setTimeout(()=>{$('fade').classList.remove('out');animating=false},625);
}
const done=()=>Object.keys(state.orders).length;
function enter(next,content){
 $('toast').classList.remove('on');
 if(typeof cleanupScene==='function')cleanupScene();
 mode=next;shop.hidden=next==='work';desk.hidden=!shop.hidden;
 syncScene();
 game.dataset.mode=mode;game.dataset.chapter=chapter;game.dataset.step=state.step||0;
 tools();
 if(!shop.hidden){shop.innerHTML=content;mountStills()}
}
function cover(){
 const progressList=[1,2,3].map(loadChapter);
 const current=progressList.findIndex(u=>!u?.ended);
 const links=['start','second','third'].map((a,i)=>{
  const data=loadChapter(i+1);
  const played=(data?.step||data?.opened||data?.ended);
  return btn(a,'<small>第'+['一','二','三'][i]+'话'+(played?data.ended?'　·　已读':'　·　继续':'')+'</small>'+['靠窗的位子','借把伞','三点十七分'][i],i===current?'gold':'green')
 }).join('');
 enter('cover','<div class="cover"><div class="title"><h1>熊熊咖啡馆</h1><div class="subtitle"><span class="rule"></span>江畔小店　·　营业中<span class="rule"></span></div></div><div class="chapters">'+links+'</div></div>');
 tools();
}
function start(){
 audioEnabled=true;soundtrack();sound('bell');
 if(state.ended)return afterHours();
 if(state.opened)return lounge();
 talk([['bear','欢迎光临。两位，靠窗的位子只剩一个了。'],['bird','没关系，我已经坐好了。'],['pig','……你坐的是我。']],()=>{state.opened=true;save();lounge()});
}
function ribbon(){
 if(chapter!==1){
  const when=storyTime();
  return '<aside class="ribbon"><b>'+when+'</b><i></i><span>'+(chapter===2?'借把伞':'三点十七分')+'</span></aside>';
 }
 const hour=state.ended?'18:40':['15:20','16:05','17:30','18:10'][done()];
 return '<aside class="ribbon"><b>'+hour+'</b><i></i><span>'+(state.ended?'打烊后':'靠窗的位子')+'</span></aside>';
}
function talk(lines,end,caption,drink){
 const out=drink?'<aside class="souvenir"><img alt="刚刚完成的饮料" src="'+cupFor(drink).toDataURL()+'"><div>'+names[drink.id]+' · '+drinkName(drink.recipe)+'</div></aside>':'';
 speech=lines;progress=0;callback=end||lounge;
 function show(){
  const [id,line,scene,fx]=lines[progress],last=progress===lines.length-1;
  if(fx&&fx==='bell')sound('bell');
  if(scene)setScenery(scene);
  state.spoken=state.spoken||[];
  state.spoken.push([id,line]);if(state.spoken.length>120)state.spoken.shift();save();
  
  enter('talk',ribbon()+out+'<div class="talk active" data-do="advance"><span class="name '+id+'">'+alias[id]+'</span><p>'+line+'</p>'+
   (last&&caption?btn('advance',caption+svg('arrow'),'green'):btn('advance',svg('arrow'),'next','aria-label="继续"'))+'</div>');
 }
 window.advanceSpeech=()=>{if(++progress<speech.length)show();else callback()};
 show();
}
function spot(a,title,x,y,w,h,flag='',spark=false){
 return btn(a,(flag?'<span class="flag">'+svg('cup')+flag+'</span>':'<span class="label">'+title+'</span>')+
 (spark?'<i class="glint">✦</i>':''),'hot','aria-label="'+title+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"');
}
function room(){
 const n=state.ended;
 return ribbon()+spot('window','窗外的上海',5,15,13,43,'',!state.secret)+spot('bell','按铃',n?91:87,71,9,15)+
 spot('bear','大头熊',46,19,33,58,done()===2?'给大头熊一杯':'')+
 spot('bird','胖胖鸟',n?12:19,n?60:25,n?30:21,n?26:31,!state.orders.bird?'胖胖鸟':'')+
 spot('pig','馒头猪',13,n?28:56,32,n?32:27,!state.orders.pig?'馒头猪':'')+
 spot('machine','咖啡机',82,33,17,36)+spot('hat','礼帽',n?76:61,n?72:6,n?15:17,n?14:14)+
 spot('flowers','小黄花',0,53,6,28);
}
function lounge(){
 if(chapter===2)return visit();
 if(chapter===3)return listenRoom();
 if(state.ended)return afterHours();
 if(done()===3)return closing();
 const d=state.active;
 enter('shop',room()+'<div class="bar">'+(d?btn('resume',svg('cup')+'继续给'+names[d.id]+'做饮料','gold'):
  '<p class="hint">'+(done()===0?'点一点馒头猪或胖胖鸟，听听谁想先喝。':done()===1?'再问问另一位客人吧。':'这回，给大头熊也做一杯。')+'</p>')+'</div>');
}
function afterHours(){
 enter('night',room()+'<div class="bar">'+btn('free',svg('pen')+(state.active?'接着画':'再画一杯'),'soft')+
 btn('book',svg('book')+'翻看今日手记','gold')+btn('reset','再玩一次','soft')+btn('second','第二话'+svg('arrow'),'gold')+'</div>');
}
const orders={
 pig:{title:'馒头猪的热可可',line:'多一点热牛奶，少一点可可粉。别加咖啡，我下午还有一觉。',want:[0,2,1],wish:'能画个胖胖鸟吗？他老坐我头上，我看不见。'},
 bird:{title:'胖胖鸟的拿铁',line:'一杯拿铁。奶多点，我喝浓了脚会抖。',want:[1,2,0],wish:'能在奶泡上画一下馒头猪吗？我低头只看得见他的耳朵。'},
 bear:{title:'店长的休息时间',line:'这杯你来定。咖啡、牛奶、可可，选你觉得大头熊会喜欢的。',wish:'给大头熊留个纪念吧。'},
 free:{title:'打烊后的吧台',line:'随意调一杯自己喜欢的饮料。可以在杯面上画画，留作纪念。',wish:'可以拖动画笔，也可以盖一个小印花。'}
};
function order(id){
 if(state.orders[id]){
  if(!state.ended)return chatter('day'+id,{
   pig:[[['pig','小声一点。我刚刚睡到一个很好吃的地方。']],[['pig','我想往左挪一点。'],['bird','等下，我先把杯子放稳。']]],
   bird:[[['bird','你低一下头，我想下去。'],['pig','你还要从我鼻子上滑一次？']],[['bird','大头熊，借根吸管。'],['bear','长的短的？'],['bird','两根长的。帮我接起来。']]]
  }[id]);
  return chatter('night'+id,{
   pig:[[['pig','小声一点。我刚刚睡到一个很好吃的地方。']],[['pig','你有没有觉得今天的江有点斜？'],['bird','我已经尽量坐正了。']]],
   bird:[[['bird','现在连东方明珠都躺下了。']],[['bird','馒头猪，你睡着没有？'],['pig','嗯。'],['bird','那我翻个身。'],['pig','不行。']]],
   bear:[[['bear','今天的杯子，明天再洗。']],[['bear','明天要硬座还是软座？'],['bird','软的。'],['pig','现在呢？'],['bird','现在我想站着。']]]
  }[id]);
 }
 if(state.active&&state.active.id!==id)return talk([['bear','先把手上这杯做好吧。也可以在吧台上点「收起这杯」。']],lounge);
 if(state.active)return work();
 if(id==='bear'&&done()<2)return chatter('shopbear',[
  [['bear','每天第一杯咖啡都是我给自己做的。'],['bear','也是每天最后才喝上的。']],
  [['bird','你那杯怎么不喝？'],['bear','等它凉一点。'],['pig','他上次也是这么说的。后来往里加了冰。']]
 ]);
 if(id==='bear')return talk([['bird','大头熊，你那杯还没动呢？'],['bear','等忙完这阵子。'],['pig','都凉了。给他换杯热的吧。'],
  ['bird','咖啡浓一点，陪我们坐到打烊。'],['pig','我看还是热牛奶吧。'],['bear','我不挑。你做什么我喝什么。']],()=>openOrder('bear'),'给店长做一杯');
 const sequence=[[id,orders[id].line],[id,orders[id].wish]];
 if(id==='pig'&&state.orders.bird)sequence.unshift(['pig','刚才是不是有人提到我的耳朵？']);
 if(id==='bird'&&state.orders.pig)sequence.unshift(['bird','你喝慢一点。'],['pig','怎么了？'],['bird','你一仰头，我就得往回爬。']);
 talk(sequence,()=>openOrder(id),'去吧台');
}
function openOrder(id){state.active={id,recipe:[],art:[],stage:0};save();work()}
function serve(){
 const d=state.active;
 if(!d||!d.stage||!check(d))return;
 if(d.id==='free')return solo();
 
 const id=d.id,sign=d.art.find(el=>typeof el==='string'),isDrawn=d.art.some(Array.isArray);
 let lines;
 const faces={
  pig:{
   bird:[['pig','原来你是圆的。'],['bird','为了显瘦，我今天还特意系了领结。']],
   pig:[['pig','怎么把我也放进杯子里了？'],['bird','现在我往下一看，有两只馒头猪。']],
   bear:[['pig','我背上坐着的……难道是大头熊？'],['bear','我要是坐上去了，你就不用问了。']],
   heart:[['pig','胖胖鸟，低头。'],['bird','嗯？'],['pig','这颗心给你。可可归我。']],
   drawn:[['pig','这张画，我能连杯子一起带回家吗？']],
   plain:[['pig','闻起来像一床晒过太阳的被子。'],['bird','那快喝，一会儿凉了。']]
  },
  bird:{
   pig:[['bird','原来馒头猪睡觉的时候，眼睛是两条线。'],['pig','我醒着的时候也是。']],
   bird:[['bird','我有这么圆吗？'],['pig','你坐在我头上的时候，我就知道了。']],
   bear:[['bird','店长，你这里少了点东西。'],['bear','帽子？'],['bird','嗯。差点没敢认。']],
   heart:[['bird','馒头猪你看，爱心。'],['pig','你得把杯子端下来。']],
   drawn:[['bird','我决定从边上喝。这样能多看一会儿。']],
   plain:[['bird','咖啡淡淡的，刚刚好。'],['pig','脚还抖吗？'],['bird','我在踮脚够杯子。']]
  }
 };
 if(id!=='bear')lines=faces[id][sign||(isDrawn?'drawn':'plain')];
 if(id==='bear'){
  const [c,m,k]=counts(d.recipe);
  const taste=c===0?(k?'热可可？那我也歇一觉。':'热牛奶。看来馒头猪那一票管用。'):k?'我小时候也偷偷往咖啡里放可可。':c>=2?'这么浓。你们打算几点走？':'奶放得正好。喝完这杯，我就收工。';
  const extra={bear:'杯子里的我，今天也辛苦了。',pig:'他在我杯子里也睡得着。',bird:'胖胖鸟，这回你坐我杯子里了。',heart:'这杯我得端出去，给隔壁看看。'};
  lines=[['bear',taste],['bear',extra[sign]||(isDrawn?'我去拿相机。先别搅。':'这杯，我坐下来慢慢喝。')]];
 }
 if(sign==='duo')lines=[...(id==='bear'?[lines[0]]:[]),['bird','画得真像。'],['pig','能给我也画把椅子吗？']];
 if(sign==='flip')lines=[...(id==='bear'?[lines[0]]:[]),['pig','这个好。'],['bird','……你先别学。']];
 state.orders[id]={recipe:d.recipe,art:d.art};state.active=null;save();sound('cup');
 cut(()=>talk(lines,done()===3?closing:lounge,done()===3?'收拾吧台':undefined,d));
}
function closing(){
 talk([['bear','明天还给你们留靠窗的位子？'],['pig','留。就是想换个座。'],['bird','这还用等到明天？']],()=>{
  state.ended=true;save();soundtrack();
  cut(()=>talk([['pig','嗯，还是这里看得远。'],['bird','大头熊，明天麻烦你……'],['bird','多搬一把椅子。']],afterHours,'打烊'));
 },'看看窗边');
}

const base=square(627);
let stroke=null;
function check(d){
 const w=orders[d.id].want;
 return d.recipe.length===3&&(w?w.every((v,i)=>counts(d.recipe)[i]===v):d.recipe.some(a=>a!==2));
}
let surfaceVersion=0;
function drawBase(){
 surfaceVersion++;
 const d=state.active;if(!d||!$('cupCanvas'))return;
 renderBase(base,d.recipe);redraw();
}
function redraw(){const d=state.active;renderArt($('cupCanvas'),base,d.recipe,d.art)}
atlas.addEventListener('load',drawBase);
function feedback(msg,error=false){
 $('feedback').textContent=msg;$('feedback').className=error?'error':'';
}
function work(){
 const d=state.active,ord=orders[d.id],stage=d.stage;
 enter('work');stroke=null;
 desk.innerHTML=btn('return',svg('back')+'回店里','soft','id="returnBtn"')+
 '<h2 id="workTitle">'+(stage?'画在杯面上':'调一杯饮料')+'</h2>'+
 '<article class="ticket"><div class="smallcap">'+(d.id==='free'?'自由练习':'靠窗一桌')+'<i>'+(d.id==='free'?'✧':'Nº 0'+(done()+1))+'</i></div><h2>'+
 ord.title+'</h2><p>'+(stage?ord.wish:ord.line)+'</p>'+
 '<div class="mix" id="mix"></div><div id="feedback" aria-live="polite"></div>'+
 btn('cancel','收起这杯','paperAction')+'</article>'+
 '<canvas id="cupCanvas" class="'+(stage?'draw':'')+'" width="627" height="627" aria-label="杯子"></canvas>'+
 (stage?'<aside class="artKit"><h3>选个印花</h3><div class="stamps">'+['pig','bird','bear','heart'].map(id=>btn('stamp-'+id,stampIcon(id)+(names[id]||(id==='bloom'?'小花':'爱心')),'')).join('')+'</div>'+btn('stack','两位叠着画','pile','id="stackArt"')+btn('clean','擦掉重画','paperAction')+'</aside>':
 '<div id="items">'+['100% 0','0 100%','100% 100%'].map((pos,i)=>btn('add'+i,'<span class="obj" style="background-position:'+pos+'"></span><b>'+['浓咖啡','热牛奶','可可粉'][i]+'</b>','ingredient','aria-label="'+ingredients[i]+'"')).join('')+'</div>')+
 '<div id="actions">'+(stage?btn('mix','改配方','soft'):'')+
 btn('undo',svg('undo')+(stage?'撤回一笔':'撤回一份'),'soft','id="undoBtn"')+
 (stage?btn('serve',d.id==='free'?svg('save')+'留下这杯':svg('cup')+'端给'+names[d.id],'gold'):
 btn('decorate','画杯面'+svg('arrow'),'gold','id="finishMix"'))+'</div>';
 updateDesk();drawBase();
 if(!stage)enableDrag();
 if(stage){
  const can=$('cupCanvas');
  function point(e){
   let rect=can.getBoundingClientRect();
   return [Math.round((e.clientX-rect.left)*627/rect.width),Math.round((e.clientY-rect.top)*627/rect.height)];
  }
  can.onpointerdown=e=>{
   if(stroke||e.button>0)return;
   const [x,y]=point(e);
   if((x-cx)**2+(y-cy)**2>169**2)return;
   e.preventDefault();can.setPointerCapture(e.pointerId);
   stroke=[x,y];d.art.push(stroke);redraw();updateDesk();
  };
  can.onpointermove=e=>{
   if(!stroke||!can.hasPointerCapture(e.pointerId))return;
   const [x,y]=point(e);
   if(Math.hypot(x-stroke[stroke.length-2],y-stroke[stroke.length-1])<2)return;
   stroke.push(x,y);redraw();
  };
  can.onlostpointercapture=can.onpointercancel=can.onpointerup=()=>{stroke=null;save()};
 }
}
function updateDesk(){
 const d=state.active;
 $('mix').innerHTML=[0,1,2].map(i=>d.stage||i>=d.recipe.length?'<div class="slot '+(i<d.recipe.length?'ready':'')+'">'+(ingredients[d.recipe[i]]||'空')+'</div>':btn('remove'+i,ingredients[d.recipe[i]]+' ×','slot ready','aria-label="取出'+ingredients[d.recipe[i]]+'"')).join('');
 $('undoBtn').disabled=!(d.stage?d.art:d.recipe).length;
 if(!d.stage){
  $('finishMix').disabled=d.recipe.length<3;
  if(d.recipe.length<3)feedback('点击材料或拖入杯中。每杯共三份。');
  else if(!check(d)){
   const [c,m,k]=counts(d.recipe);
   const fix=d.id==='pig'?(c?'下午还得睡觉呢，咖啡先拿掉。':!k?'还闻不到可可香。':'奶味再重一点就好。'):d.id==='bird'?(k?'拿铁里不用撒可可。':!c?'牛奶里得有点咖啡香。':'太浓了，胖胖鸟会脚抖的。'):'全是干粉啦。加点牛奶或咖啡吧。';
   feedback(fix+' 点小票上的材料就能取出。',true);
  }else feedback(drinkName(d.recipe)+'调好了。接下来可以在杯面上画画。');
 }else{
  const pair=d.art[0]==='duo'||d.art[0]==='flip';
  $('stackArt').textContent=pair?'上下换一换':'两位叠着画';
  feedback(pair?'点「上下换一换」试试。':'可以手绘，也可以选印花。');
  desk.querySelectorAll('.stamps button').forEach(b=>b.classList.toggle('chosen',d.art.includes(b.dataset.do.slice(6))));
 }
}
function change(a){
 const d=state.active;if(!d)return;
 $('toast').classList.remove('on');
 if(a==='stack'&&d.stage){d.art=[d.art[0]==='duo'?'flip':'duo'];sound('stir')}
 else if(a.startsWith('remove')&&!d.stage){d.recipe.splice(Number(a.slice(6)),1)}
 else if(a.startsWith('add')){
  if(d.stage)return;
  const i=Number(a.slice(3));if(d.recipe.length===3)return notice('点小票上的材料，就能把它取出来。');
  d.recipe.push(i);sound(i===2?'stir':'pour');
  const node=desk.querySelectorAll('.obj')[i];
  if(node.animate)node.animate([{transform:'rotate(0deg)'},{transform:'translateX(-1em) rotate(-13deg)'},{transform:'rotate(0deg)'}],{duration:440});
 }else if(a.startsWith('stamp-')){d.art=[a.slice(6)];sound('stir')}
 else if(a==='undo'){(d.stage?d.art:d.recipe).pop()}
 else if(a==='clean')d.art=[];
 else if(a==='decorate'){
  if(!check(d)){notice('还有一点要调整，看看左边的小票。');return}
  d.stage=1;save();sound('stir');return work();
 }else if(a==='mix'){d.stage=0;save();return work()}
 else return;
 updateDesk();drawBase();save();if(a.startsWith('add'))ripples(Number(a.slice(3)));
}
function showSheet(html,type='',ret=''){
 if(modal.hidden)prevFocus=document.activeElement;
 modalReturn=ret;
 modal.hidden=false;
 modal.innerHTML='<div class="sheet '+type+'">'+btn('dismiss',svg('x'),'close','aria-label="关闭"')+html+'</div>';
 for(const id of ['desk','shop','tools'])$(id).inert=true;
 modal.querySelector('button').focus({preventScroll:true});
}
function dismiss(){
 if(modalReturn==='book')return book();
 modal.hidden=true;modal.innerHTML='';modalReturn='';
 for(const id of ['desk','shop','tools'])$(id).inert=false;
 if(mode==='talk')shop.querySelector('button[data-do=advance]')?.focus({preventScroll:true});
 else if(prevFocus&&prevFocus.isConnected)prevFocus.focus({preventScroll:true});
}
function closeAll(){modalReturn='';dismiss()}
function transcript(){
 const history=state.spoken||[];
 const markup=history.map(([id,line])=>'<section><strong class="name '+(alias[id]?id:'bear')+'"></strong><span></span></section>').join('');
 showSheet('<h2>刚才的话</h2><div class="ledger" tabindex="0">'+markup+'</div><div class="foot">'+btn('book','回手记','paperAction')+btn('clearbook','接着玩','green')+'</div>','recap','book');
 const box=modal.querySelector('.ledger');
 Array.from(box.children).forEach((el,i)=>{el.firstChild.textContent=alias[history[i][0]]||'';el.lastChild.textContent=history[i][1]});
 box.scrollTop=box.scrollHeight
}
function book(){
 displayNotes();
 if(state.spoken?.length){
  const head=modal.querySelector('h2');
  head?.insertAdjacentHTML('afterend',btn('recap',svg('book')+'对白回看','paperAction historyBtn'))
 }
}
function displayNotes(){

 if(chapter===2)return visitBook();
 if(chapter===3)return soundBook();
 const ids=Object.keys(state.orders);
 for(const id of ['pig','bird','bear'])if(!ids.includes(id))ids.push(id);
 showSheet('<h2>大头熊的营业手记</h2><p>'+(state.ended?'两位客人，三杯饮料。一把椅子，轮流坐。':done()?'每做完一杯，大头熊就在这里留一张照片。':'点客人听他们说话。每杯饮料用三份材料，画完就能端给他们。')+'</p><div class="rows">'+
 ids.map(id=>{
  const o=state.orders[id];
  return '<div class="memoSlot">'+(o?'<img alt="'+names[id]+'的饮料" src="'+cupFor(o).toDataURL()+'">':'<div class="empty">'+svg('cup')+'</div>')+
  '<div>'+names[id]+'</div><small>'+(o?drinkName(o.recipe):'等一杯')+'</small></div>';
 }).join('')+'</div><div class="foot">'+btn('credits','音乐与制作','paperAction')+
 (btn('help','怎么玩','paperAction')+(state.secret?btn('post','窗外的照片','paperAction'):''))+
 (done()?btn('save',svg('save')+'保存合照','green'):btn('dismiss','合上手记','green'))+
 (state.opened?btn('reset','重新开店','paperAction'):'')+'</div>');
}
function help(){
 showSheet('<h2>今天你来帮忙</h2><p>开门以后，点馒头猪或胖胖鸟听他们点单。点对话或按空格继续。</p><p>每杯三份。点小票能取出放错的材料。可以手绘或选印花，点「两位叠着画」还能换座。</p><p>对话时，按左方向键回看对白。点窗户、礼帽和铜铃，听听他们怎么说。</p>','','book');
}
function credits(){
 showSheet('<h2>店里的唱片</h2><p><strong>下午　Jazz Brunch</strong><br>Kevin MacLeod · incompetech.com · CC BY 4.0</p><p><strong>夜晚　舒曼《童年情景》第一首</strong><br>Leonard Vertighel 演奏、录音 · CC BY-SA 3.0</p><p>上海天际线参考摄影　Quintin Soloviev · CC BY 4.0<br>木纹　Poly Haven　／　音效　RealSquink、AlaskaRobotics<br>汽笛　Nachtbold　／　雨声　Cori Samuel<br>字体　霞鹜文楷　／　主场景按玩偶照片生成</p><p><a href="CREDITS.txt" target="_blank" rel="noopener" style="color:inherit">完整来源与许可</a></p>','credit','book');
}
function postcard(fromBook){
 state.secret=true;save();
 showSheet('<div class="post"><img src="assets/postcard.webp" alt="巨大的馒头猪和上海的楼群"><div><h3>上周日，江对岸</h3><span class="sep"></span><p>馒头猪　「站到这里，能拍到整个上海了吗？」</p><p>大头熊　「能。」</p><p>馒头猪　「那我呢？」</p><p>大头熊　「你得再往后一点。」</p><button class="paperAction" data-do="poster">看右下角的广告牌</button></div></div>','',fromBook?'book':'');
}
function confirmReset(){
 showSheet('<h2>再过一次这个下午？</h2><p>重新开店会清空这次的手记。'+(done()?'可以先把合照保存下来。':'')+'</p><div class="foot">'+btn('dismiss','先等等','paperAction')+(done()?btn('save','保存合照','paperAction'):'')+btn('restart','重新开店','green')+'</div>');
}
function solo(){
 const d=state.active;
 showSheet('<h2>'+drinkName(d.recipe)+'</h2><img id="solo" style="width:26em;filter:drop-shadow(.4em .5em .4em #41250444)" alt="这杯饮料" src="'+cupFor(d).toDataURL()+'"><div class="foot">'+btn('dismiss','接着画','paperAction')+
 btn('single',svg('save')+'保存杯子','green')+btn('newcup','换一杯','paperAction')+'</div>');
}
function download(url,name){
 const a=document.createElement('a');a.href=url;a.download=name.endsWith('.webp')?name:name+'.png';document.body.appendChild(a);a.click();a.remove();
}
function control(a){
 if(animating)return;
 if(a.startsWith('add')&&suppressTap)return;
 if(a==='home')return backHome();
 if(a==='second')return beginVisit();
 if(a==='third')return beginListen();
 if(a.startsWith('t-'))return soundAction(a.slice(2));
 if(a.startsWith('v-'))return visitAction(a.slice(2));
 switch(a){
 case 'advance':if(mode==='talk'&&modal.hidden)window.advanceSpeech();break;
 case 'start':start();break;
 case 'music':
  state.muted=!state.muted;save();audioEnabled=!state.muted;
  if(state.muted){Object.values(sfx).forEach(x=>x.pause());silenceAudio()}else unlock();
  soundtrack();tools();notice(state.muted?'已关声音':chapter===3?'已开声音':(state.ended?'舒曼 · 异国和异国的人们':'Kevin MacLeod · Jazz Brunch'));break;
 case 'max':
  if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement);
  break;
 case 'bird':case 'pig':case 'bear':order(a);break;
 case 'window':postcard(false);break;
 case 'poster':modal.querySelector('.post div').innerHTML='<h3>如猪得水</h3><span class="sep"></span><p>胖胖鸟　「这广告是你拍的？」</p><p>馒头猪　「嗯。说好只在一栋楼上露个脸。」</p>';break;
 case 'post':postcard(true);break;
 case 'bell':sound('bell');chatter('bell'+state.ended,[
  [['bear',state.ended?'打烊啦。明天见。':'来了。'],['pig','……才睡着。']],
  [['pig','给我也来一个。'],['bear','铃？'],['pig','嗯。翻不了身的时候，好叫你。']]
 ]);break;
 case 'hat':chatter('hat',[
  [['bear','戴上这顶帽子，大家就知道我是店长了。'],['bird','主要是店里只有你够得着咖啡机。']],
  [['pig','有你头这么大的帽子，挺难买吧？'],['bear','所以你看，我就只戴了半边。']]
 ]);break;
 case 'flowers':talk([['bird','今天的花是我挑的。'],['pig','跟你的领结一个颜色。']]);break;
 case 'machine':
  if(state.active)work();else if(state.ended)openOrder('free');else if(done()===2)order('bear');else talk([['bear','小心烫。你先问问那两位喝什么。']]);break;
 case 'resume':work();break;
 case 'return':save();lounge();break;
 case 'free':if(state.active)work();else openOrder('free');break;
 case 'serve':serve();break;
 case 'cancel':
  if(!state.active.recipe.length){state.active=null;save();return lounge()}
  showSheet('<h2>把材料收起来？</h2><p>这杯要从头做起，已送出的饮料会保留。</p><div class="foot">'+btn('dismiss','继续做','paperAction')+btn('cancelOK','收起来','green')+'</div>');break;
 case 'cancelOK':closeAll();state.active=null;save();lounge();break;
 case 'book':book();break;
 case 'credits':credits();break;
 case 'recap':transcript();break;
 case 'clearbook':closeAll();break;
 case 'help':help();break;
 case 'dismiss':dismiss();break;
 case 'save':download(portrait(state.orders),'熊熊咖啡馆_靠窗的位子');break;
 case 'newcup':closeAll();openOrder('free');break;
 case 'single':download($('solo').src,'熊熊咖啡馆_我的杯子');break;
 case 'reset':confirmReset();break;
 case 'restart':
  closeAll();state={...initial(),muted:state.muted,secret:state.secret};save();
  music.forEach(a=>{a.pause();a.currentTime=0});track=-1;cover();break;
 default:if(mode==='work')change(a);
 }
}
game.addEventListener('click',e=>{
 if(e.target===modal)return dismiss();
 const node=e.target.closest('[data-do]');
 if(node)control(node.dataset.do);
 else if(mode==='talk'&&modal.hidden)control('advance');
});
window.addEventListener('keydown',e=>{
 if(e.repeat||animating)return;
 if(e.key==='ArrowLeft'&&mode==='talk'&&modal.hidden){e.preventDefault();transcript();return}
 if(e.key==='Escape'){
  if(!modal.hidden)dismiss();else if(mode==='work')control('return');else if(mode!=='cover')control('home');
 }else if((e.key===' '||e.key==='Enter'||e.key==='ArrowRight')&&modal.hidden&&mode==='talk'&&!e.target.closest('#tools')){
  e.preventDefault();control('advance')
 }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&mode==='work'&&modal.hidden){e.preventDefault();change('undo')}
});

// Backlit dust, glints on the river, and a slowly dispersing plume from the cup.
const air=$('air'),g=air.getContext('2d'),rand=rng(210);
const dust=Array.from({length:54},()=>[rand()*1180,rand()*630,.5+1.35*rand(),rand()*8]);
const sparkles=Array.from({length:32},()=>[106+rand()*86,404+rand()*57,rand()*8]);
const haze=document.createElement('canvas');haze.width=100;haze.height=100;
const h=haze.getContext('2d'),glow=h.createRadialGradient(50,50,0,50,50,49);
glow.addColorStop(0,'#fffdfa');glow.addColorStop(.6,'#fff9ec63');glow.addColorStop(1,'#fff9ec00');h.fillStyle=glow;h.fillRect(0,0,100,100);
let prev=0;
function ambient(ms){
 requestAnimationFrame(ambient);
 if(ms-prev<42||mode==='work'||document.hidden)return;
 prev=ms;let t=ms/1000;
 g.clearRect(0,0,1344,756);g.globalCompositeOperation='screen';
 if(chapter!==1)return weather(t);
 const x=state.ended&&mode!=='cover'?838:844,y=state.ended&&mode!=='cover'?403:558;
 const warmth=mode==='cover'||state.ended||!done()?1:done()===1?.26:0;
 for(let i=0;i<60;i++){
  const n=(i/60+t*.27)%1,r=9+23*n;
  g.globalAlpha=.052*warmth*(state.ended?.5:1)*(1-n)*Math.sin(Math.PI*n);
  g.drawImage(haze,x-r+Math.sin(10*n-t*2)*11*n+Math.sin(19*n+t*1.2)*9-n*n*16,y-r-121*n,r*2,r*1.42);
 }
 g.fillStyle='#ffe3a6';
 for(const [x,y,r,k] of dust){
  g.globalAlpha=(state.ended?.06:.15)*(1+Math.sin(k+t*.81));
  g.beginPath();g.arc(x+20*Math.cos(k+t*.29),((y+640-t*3*(.4+r))%640+640)%640,r,0,Math.PI*2);g.fill();
 }
 for(const [x,y,k] of sparkles){
  
  g.globalAlpha=Math.max(0,Math.sin(k*11+t*(1.2+k*.42)))**4*.58;
  g.fillRect(x+Math.sin(t+k)*3,y,2+k,1);
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(ambient);

let suppressTap=false;
function enableDrag(){
 const cup=$('cupCanvas');
 desk.querySelectorAll('.ingredient').forEach(b=>{
  let drag=null,ghost=null;
  function inside(e){
   const r=cup.getBoundingClientRect();
   return Math.hypot(e.clientX-r.x-r.width*.47,e.clientY-r.y-r.height*.48)<r.width*.44;
  }
  b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   suppressTap=false;
   drag=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId);
  };
  b.onpointermove=e=>{
   if(!drag||!e.isPrimary)return;
   if(!ghost&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7)return;
   if(!ghost){ghost=b.querySelector('.obj').cloneNode();ghost.classList.add('dragging');desk.append(ghost);b.style.opacity='.5'}
   const box=desk.getBoundingClientRect();
   ghost.style.left=(e.clientX-box.x)+'px';ghost.style.top=(e.clientY-box.y)+'px';
   cup.classList.toggle('over',inside(e));
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
   if(!drag||!e.isPrimary)return;drag=null;
   if(!ghost)return;
   ghost.remove();ghost=null;b.style.opacity='';cup.classList.remove('over');
   suppressTap=true;setTimeout(()=>suppressTap=false,90);
   if(e.type==='pointerup'&&inside(e))change(b.dataset.do);
  };
 });
}
function ripples(ingredient){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const start=performance.now(),v=surfaceVersion,can=$('cupCanvas'),ctx=can.getContext('2d'),r=[0,124,151,174][state.active.recipe.length];
 const rand=rng(34),dots=Array.from({length:160},()=>[Math.PI*2*rand(),(rand()**.5)*r,rand()*3+1]);
 function loop(t){
  if(surfaceVersion!==v||!can.isConnected||mode!=='work')return;
  const p=Math.min(1,Math.max(0,(t-start)/780));
  redraw();
  if(p>=1)return;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  if(ingredient===2){
   ctx.fillStyle='#692909';
   for(const [a,d,s] of dots){
    ctx.globalAlpha=(1-p)*.62;
    const x=cx+Math.cos(a+1.8*p)*d*(.64+.5*p),y=cy+Math.sin(a+1.8*p)*d*(.65+.5*p)-28*(1-p)**4;
    ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.fill();
   }
  }else{
   for(let i=0;i<4;i++){
    const f=p*1.32-i*.125;
    if(f<0||f>1)continue;
    ctx.globalAlpha=.54*(1-f)**1.7;
    ctx.lineWidth=8*(1-f)+1;
    ctx.beginPath();ctx.arc(cx+26,cy-9,r*f,0,Math.PI*2);
    ctx.strokeStyle=i%2?'#885023':'#fff6ce';ctx.stroke();
   }
  }
  ctx.restore();requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
}
