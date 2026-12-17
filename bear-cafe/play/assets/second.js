'use strict';
function beginVisit(){
 changeChapter(2);audioEnabled=true;unlock();soundtrack();visit()
}
function nextVisit(n){markStep(n);visit()}
function visit(){
 const k=state.step;
 setScenery(['rainy','now','mocha','porch','walk','pier','bare','bare',state.loan,state.loan][k]);
 switch(k){
 case 0:
  return talk([
   ['bear','椅子给你搬来了。怎么又坐他身上了？'],
   ['bird','我坐过了。没馒头猪舒服。'],
   ['pig','他问我「这儿能坐吗」，我以为他指的是椅子。'],
   ['flower','打扰一下。窗边这两把椅子，能不能并一并？',null,'bell'],
   ['bear','行啊。请问几位？'],['flower','一位。']
  ],()=>cut(()=>nextVisit(1)),'把椅子并上');
 case 1:
  return talk([
   ['bear','……正好。'],['flower','来杯摩卡。门口那把黄伞，能借我用一下吗？'],
   ['flower','一会儿去码头接我妈。我那把伞小，走一路，尾巴淋一路。'],
   ['bear','行。等你喝完，咱们去门口试试。']
  ],()=>{sound('cup');cut(()=>nextVisit(2))},'端上摩卡');
 case 2:
  if(!state.booked)return talk([
   ['bear','你还自己带了杯垫？'],['flower','我缝的。这块留在你这儿吧。'],
   ['flower','下回我打电话来订座，你就把它往椅子上一放。'],
   ['bear','行，谁看了都知道是你的座。'],
   ['flower','……等一下。我再给你一块。']
  ],()=>{state.booked=true;save();tableForOne()});
  return tableForOne();
 case 3:
  if(!state.seated)return talk([
   ['bear','得把伞撑在正中间，才能两头都遮住。'],
   ['flower','可我的手长在这头啊。'],
   ['bird','那我帮你撑。我能坐这儿吗？'],
   ['flower','哪儿？'],['pig','让他指清楚。']
  ],()=>{state.seated=true;save();openBrolly()},'试着坐上去');
  return openBrolly();
 case 4:
  return talk([
   ['flower','坐稳了吗？'],['bird','稳了。'],['flower','那你爪子能不能松一点？']
  ],()=>{playNotes(['ship']);cut(()=>nextVisit(5))},'到码头了');
 case 5:
  return talk([
   ['mother','哟，这么漂亮的伞，哪儿来的？'],['flower','咖啡馆借的。'],
   ['mother','那这只小鸟呢？'],['bird','我也得还。']
  ],()=>cut(()=>nextVisit(6)),'回咖啡馆');
 case 6:
  return talk([
   ['pig','大头熊，窗户是不是没关严？'],['bear','关严了。哪儿冷？'],['pig','头顶。']
  ],()=>nextVisit(7),'借件东西');
 case 7:return closet();
 case 8:
  return talk(state.loan==='hat'?[
   ['bear','合适吗？'],['pig','嗯。就是……'],['bear','大了？'],['pig','轻了点。']
  ]:[
   ['bear','耳朵也给你裹上了。还冷吗？'],['pig','不冷了。'],
   ['bear','那就好。'],['bear','……这窗户好像还真有点漏风。']
  ],()=>{state.ended=true;nextVisit(9)});
 case 9:return rainyEnd();
 }
}
function tableForOne(){
 enter('mocha',ribbon()+spot('v-coffee','摩卡',59,61,17,31,'',true)+
  spot('v-ears','碎花猪',10,41,33,43)+spot('v-tail','小尾巴',82,35,10,17)+
  spot('v-view','江面',23,8,42,27)+bar(btn('v-porch','去檐下试伞'+svg('arrow'),'gold')));
}
function closet(){
 enter('borrow',ribbon()+
  spot('v-hat','借礼帽',56,7,23,24)+spot('v-scarf','借围巾',47,65,31,11)+
  spot('v-bell','铜铃',87,68,11,15)+spot('v-cold','馒头猪',12,56,31,27)+
  nodeAt('v-hat','礼帽',68,24)+nodeAt('v-scarf','围巾',57,71)+
  bar('<p class="hint">点一下大头熊身上能借的东西。</p>'))
}
function rainyEnd(){
 const hat=state.loan==='hat';
 enter('rainend',ribbon()+spot('v-outside','码头',9,17,27,22,'',true)+
  spot('v-warm','馒头猪',12,41,34,44)+spot('v-beard','大头熊',48,25,31,49)+
  spot('v-bell','铜铃',88,68,10,16)+bar(choice('v-change','试试'+(hat?'围巾':'礼帽'))+
   choice('book',svg('book')+'手记')+btn('third','第三话'+svg('arrow'),'gold')));
}
function openBrolly(){
 state.umb=state.umb??26;
 enter('umbrella','<div id="dry"><div id="rig"><div class="pole"></div><img class="canopy" src="'+fileFor('brolly')+'" alt=""><img class="rider" src="'+fileFor('perch')+'" alt="胖胖鸟拿着伞"><span id="edgeL"></span><span id="edgeR"></span></div>'+
 '<div id="riderCtrl" role="slider" tabindex="0" aria-label="胖胖鸟坐的位置" aria-valuemin="23" aria-valuemax="78"></div></div>'+
 ribbon()+'<div class="under">'+choice('v-prompt','怎么挪？')+'<span id="judgement" aria-live="polite"></span>'+btn('v-go','出发'+svg('arrow'),'gold','id="rollOn"')+'</div>');
 const el=$('riderCtrl'),rig=$('rig');
 let down=false,dx=0,moved=false,start=0;
 const clamp=n=>Math.max(23,Math.min(78,n));
 function aim(n,commit){
  if(commit&&Math.abs(n-50)<3)n=50;
  const x=state.umb=clamp(n);
  rig.style.left=x+'%';
  rig.style.top=((x<32?-.35:0)+(x-50)*.018)+'em';
  const msg=x<46?(x<=28?'胖胖鸟　我平时就坐这儿。':'碎花猪　尾巴还在伞外面呢。'):
   x>54?(x>70?'碎花猪　脸都在伞外头啦。':'胖胖鸟　哎，耳朵露出来了。'):'碎花猪　嗯，尾巴也遮住了。';
  $('judgement').textContent=msg;
  $('rollOn').disabled=x<46||x>54;
  el.setAttribute('aria-valuenow',Math.round(x));el.setAttribute('aria-valuetext',msg);
  if(commit)save()
 }
 const coord=e=>100*(e.clientX-game.getBoundingClientRect().x)/game.clientWidth;
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  start=coord(e);moved=false;down=true;dx=Math.abs(start-state.umb)<13?start-state.umb:0;
  el.setPointerCapture(e.pointerId);rig.classList.add('moving')
 };
 el.onpointermove=e=>{
  if(!down||!e.isPrimary)return;
  if(Math.abs(coord(e)-start)>.5)moved=true;
  if(moved)aim(coord(e)-dx,false)
 };
 el.onpointercancel=el.onpointerup=e=>{
  if(!down)return;down=false;rig.classList.remove('moving');
  aim(e.type==='pointercancel'?state.umb:coord(e)-(moved?dx:0),true)
 };
 el.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();aim(e.key==='Home'?23:e.key==='End'?78:state.umb+(e.key==='ArrowLeft'?-5:5),true)
 };
 aim(state.umb,false);
}
function visitBook(){
 const images=state.step>=2?['mocha']:[];if(state.step>=4)images.push('walk');if(state.step>=5)images.push('pier');
 for(const n of ['hat','scarf'])if(state.tried?.[n])images.push(n);
 showSheet('<h2>借把伞</h2><p>'+(state.step===3?'拖动胖胖鸟，或点一下碎花猪背上的空位。':state.ended?'一把伞，一只鸟。借出去的都得还。':'一位客人，靠窗两座。')+'</p>'+
  gallery(images)+'<div class="foot">'+btn('dismiss','回去','green')+btn('credits','音乐与制作','paperAction')+visitHint()+'</div>')
}
function visitAction(a){
 if(a.startsWith('view-'))return seePlate(a.slice(5));
 if(a.startsWith('save-'))return keepScene(a.slice(5));
 switch(a){
  case 'reset':return restartChapter();
  case 'restart':{
   closeAll();stopSequence();const muted=state.muted;state={...initial(),step:0,muted};save();
   return chapter===2?beginVisit():beginListen();
  }
  case 'porch':return cut(()=>nextVisit(3));
  case 'prompt':return notice('拖着胖胖鸟左右挪，也能直接点想坐的地方。');
  case 'go':if(Math.abs(state.umb-50)<=4)return cut(()=>nextVisit(4));break;
  case 'coffee':return chatter(a,[
   [['flower','这朵花是怎么撒上去的？'],['bear','拿纸剪个花样，筛一层可可粉。'],['flower','下次借我用用吧。我剪布老剪掉一片花瓣。']],
   [['flower','我等它凉一点。'],['bear','不急，我这杯也在等。'],['pig','他那杯从早上就开始等了。']]
  ],tableForOne);
  case 'ears':return talk([['bird','你第一次来？'],['flower','小时候就来过。你们这儿的椅子，是不是……'],['bear','没换过。']],tableForOne);
  case 'tail':return talk([['flower','你帮我看一眼，尾巴还卷着吗？'],['bird','卷着呢。'],['flower','那就好。上回淋直了。']],tableForOne);
  case 'view':return talk([['flower','我妈来电话，说她在船上朝我招手呢。'],['bird','看见她了吗？'],['flower','刚才看见了。我一招手，现在一船人都在跟我招手。']],tableForOne);
  case 'cold':return talk([['pig','平时一到这时候，他就把肚子整个儿贴下来了。']],closet);
  case 'bell':return talk([['pig','这个不行。翻个身，全店都知道了。']],state.ended?rainyEnd:closet);
  case 'change':a=state.loan==='hat'?'scarf':'hat';
  case 'hat':case 'scarf':
   state.loan=a;state.tried=state.tried||{};state.tried[a]=true;state.ended=false;
   playNotes(['slide']);return cut(()=>nextVisit(8));
  case 'outside':return seePlate('pier');
  case 'warm':return talk(state.loan==='hat'?[['pig','刚才有人问我，今天几点打烊。'],['bear','你说几点？'],['pig','我说你问旁边那位。']]:
   [['pig','能不能给我留个小缝？'],['bear','勒着了？'],['pig','我想听门铃。']],rainyEnd);
  case 'beard':return talk([['bear','要不，我再备一把大伞？'],['pig','先问问胖胖鸟还有没有空。']],rainyEnd);
 }
}
