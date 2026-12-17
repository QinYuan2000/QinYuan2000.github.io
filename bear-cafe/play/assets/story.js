'use strict';
// Scene changes and chapter checkpoints are separate. A conversation can cut
// between locations without changing what returning to the chapter will do.
const shelf=['',key,'bearCafe.borrow.5','bearCafe.three.5'];
let scenery='',leaveFrame=null;
const sceneNames={
 rainy:'下雨了。胖胖鸟还是坐在馒头猪头顶。',now:'碎花猪刚好躺满两把圆凳。',mocha:'一杯摩卡，底下垫着与碎花猪同花色的小圆垫。',
 porch:'檐下的碎花猪',walk:'胖胖鸟坐在碎花猪背上打伞，到江边去了。',pier:'码头上，猪妈妈已经下船了。',
 bare:'窗口只剩下馒头猪和大头熊。',hat:'馒头猪戴着大头熊的礼帽。',scarf:'馒头猪的两只耳朵都包进了大头熊的围巾。',
 three:'馒头猪把脸贴在木桌上。',ear:'贴着桌面看过去，木头这头是馒头猪，那头是可可杯、勺子和铜铃。',
 testdesk:'放在碎花杯垫上的热可可。',empty:'大头熊摘了帽子，把下巴搁在两只熊掌之间。',wood:'咖啡放在桌上。',cloth:'杯垫挪到了大头熊面前。',lift:'咖啡放在原处的杯垫上。',
 siesta:'夕阳下，大头熊睡着了。',shift:'胖胖鸟坐在馒头猪头顶，刚好够着咖啡机。'
};
const stills={};
const fileFor=n=>PRINTS[n]||'assets/scenes/'+n+'.webp';
function preload(n){
 if(!stills[n]){const image=new Image();image.src=fileFor(n);stills[n]=image}
 return stills[n]
}
function setScenery(n){scenery=n}
function syncScene(){
 const n=chapter===1?'':scenery;
 game.classList.toggle('night',mode!=='cover'&&chapter===1&&state.ended);
 if(n&&$('rain').dataset.scene!==n){
  $('rain').src=preload(n).src;$('rain').alt=sceneNames[n];$('rain').dataset.scene=n
 }
 game.dataset.scene=n; game.classList.toggle('rain',!!n);
}
function cleanupScene(){
 if(leaveFrame){const f=leaveFrame;leaveFrame=null;f()}
}
function mountStills(){if(chapter>1)for(const n of pathsToCache[chapter][state.step]||[])preload(n)}
const pathsToCache=[null,null,[['now'],['mocha'],['porch','brolly','perch'],['walk'],['pier'],['bare'],['hat','scarf'],['hat','scarf']],[['ear'],['ear'],['testdesk','cocoa'],['empty'],['wood','cloth','lift'],['siesta'],['siesta'],['shift']]];
function storyTime(){
 if(chapter===2)return ['14:35','14:36','14:48','14:55','14:58','15:00','15:01','15:02','15:03','15:03'][state.step];
 return state.step===0?'几天后　15:17':state.step===2&&!state.present?'昨天　15:17':state.step<4?'15:17':state.step<7?'次日　15:17':'16:17';
}
function loadChapter(n){
 if(chapter===n)return state;
 if(inMemory[shelf[n]])return inMemory[shelf[n]];
 try{return JSON.parse(localStorage.getItem(shelf[n]))}catch(e){return null}
}
function changeChapter(n){
 stopSequence();cleanupScene();closeAll();
 const muted=state.muted;save();
 const saved=loadChapter(n);chapter=n;key=shelf[n];
 scenery='';state={...initial(),step:0,...saved,muted};save();
}
function backHome(){
 Object.values(sfx).forEach(x=>x.pause());changeChapter(1);audioEnabled=false;soundtrack();cover();
}
const bar=content=>'<div class="bar">'+content+'</div>';
const choice=(id,txt)=>btn(id,txt,'soft');
const visitHint=()=>btn('v-reset','重玩本话','paperAction');
function restartChapter(){
 showSheet('<h2>再玩这一话？</h2><p>只重置第'+(chapter===2?'二':'三')+'话。其他两话的进度会保留。</p><div class="foot">'+btn('dismiss','等等','paperAction')+btn('v-restart','重新开始','green')+'</div>');
}
function chatter(id,lines,end){
 state.asides=state.asides||{};
 const k=state.asides[id]||0;
 state.asides[id]=(k+1)%lines.length;save();
 talk(lines[k],end);
}
function markStep(step){stopSequence();state.step=step;save();soundtrack()}
function nodeAt(a,label,x,y,tip=false){
 return btn(a,'<span class="bead"></span><span>'+label+'</span>','findMe'+(tip?' bright':''),'style="left:'+x+'%;top:'+y+'%" aria-label="'+label+'"');
}
function keepScene(n){download(fileFor(n),'熊熊咖啡馆_'+({hat:'礼帽',scarf:'围巾',pier:'码头',mocha:'碎花摩卡',walk:'借把伞',siesta:'午睡',shift:'替班'}[n]||'三点十七分')+'.webp')}
function gallery(items){
 const markup=items.map(n=>btn('v-view-'+n,'<img src="'+fileFor(n)+'" alt="'+sceneNames[n]+'">','mini')).join('');
 return '<div class="plateRow">'+markup+'</div>'
}
function seePlate(n){
 showSheet('<img class="largePlate" src="'+fileFor(n)+'" alt="'+sceneNames[n]+'"><div class="foot">'+btn('book','返回手记','paperAction')+btn('v-save-'+n,svg('save')+'保存原图','green')+'</div>','plate','book');
}
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const streaks=Array.from({length:380},()=>[rand()*1344,rand()*780,rand()*165+215,rand()*13+8]);
function weather(t){
 if(chapter===2){
  const open=['walk','pier','porch'].includes(scenery);
  const middle=mode==='umbrella'?state.umb:scenery==='pier'?67:50;
  g.save();g.strokeStyle='#deecff';g.lineWidth=1;
  for(let k=0;k<streaks.length;k++){
   const [x,y,v,l]=streaks[k];const h=((t*v*(open?1.9:.36)+y)%805)-30;
   const px=x-h*(open?.13:.025);
   if(open){
    const dist=Math.abs(px/13.44-middle);
    if(dist<(scenery==='pier'?24:41)&&h>(scenery==='pier'?167:45)+dist*dist*.12)continue;
    if(scenery==='pier'&&px<400)continue;
    if(scenery==='porch'&&h>340&&px>150&&px<1170)continue;
   }else if(k>170||h>(['now','mocha'].includes(scenery)?258:360)||px<117||px>820)continue;
   g.globalAlpha=open?.25:.09;g.beginPath();g.moveTo(px,h);g.lineTo(px-l*(open?.14:.024),h+l);g.stroke();
  }
  g.restore()
 }
 if(chapter===3&&['siesta','shift'].includes(scenery)){
  for(const [x,y,r,k] of dust){
   g.globalAlpha=.15*(1+Math.sin(k+t*.55));g.fillStyle='#ffe3a6';g.beginPath();
   g.arc(x+30*Math.cos(k+t*.23),((y+630-t*2)%640+640)%640,r,0,2*Math.PI);g.fill()
  }
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
}
