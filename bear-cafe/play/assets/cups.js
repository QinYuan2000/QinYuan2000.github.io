'use strict';
const atlas = new Image();
atlas.src = window.CAFE_ATLAS || 'assets/objects.png';
const names = {pig:'馒头猪',bird:'胖胖鸟',bear:'大头熊',flower:'碎花猪'};
const ingredients = ['咖啡','牛奶','可可'];
const paths = {
 pig:'M31 26 Q11 14 13 26 L15 40 Q20 45 28 34 M69 26 Q89 14 87 26 L85 40 Q80 45 72 34 M30 25 Q50 17 70 25 M18 41 C4 99 96 99 82 41 M28 48 H39 M61 48 H72 M38 63 C38 51 62 51 62 63 C62 75 38 75 38 63 Z M46 61 v4 M54 61 v4',
 bird:'M16 54 C12 8 88 8 84 54 Q93 82 50 82 Q7 82 16 54 Z M30 45v1 M70 45v1 M43 50 Q50 46 57 50 L50 56 Z M50 66 Q32 51 34 68 Q34 81 50 68 Q66 81 66 68 Q68 51 50 66 Z',
 bear:'M19 33 C1 18 25 4 34 22 M66 22 C75 4 99 18 81 33 M50 19 A36 33 0 1 1 49.9 19 M39 44v1 M61 44v1 M45 53h10l-5 5z M50 58v6l-6 7 M50 64l6 7',
 bloom:'M50 32 C28 0 8 25 29 43 C-4 44 9 77 36 62 C23 95 65 95 56 66 C79 90 99 53 69 49 C98 25 64 6 50 32Z M50 39 A10 10 0 1 1 49.9 39Z',
 heart:'M50 83 C41 73 10 55 13 34 C16 13 41 13 50 33 C59 13 84 13 87 34 C90 55 59 73 50 83Z'
};
function stampIcon(id){
 return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+paths[id]+'" style="stroke-width:5.4"/></svg>';
}
function counts(recipe){
 return ingredients.map((_,i)=>recipe.filter(v=>v===i).length);
}
function drinkName(recipe){
 const [c,m,k]=counts(recipe);
 if(k && c && m)return '摩卡';
 if(k && c)return '可可浓咖啡';
 if(k && m)return k===1?'热可可':'浓热可可';
 if(m && c)return m>c?'拿铁':'浓咖啡牛奶';
 return c?'黑咖啡':m?'热牛奶':'可可粉';
}
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const cx=294,cy=302;
function renderBase(canvas,recipe){
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,627,627);
 if(atlas.naturalWidth)ctx.drawImage(atlas,0,0,627,627,0,0,627,627);
 if(!recipe.length)return;
 const [c,m,k]=counts(recipe),n=recipe.length;
 const col=!m&&!c?'#894526':!c&&!k?'#fff6df':!m?'#51210d':
 k&&c?'#ad6640':k===2?'#964e31':k?'#cb8455':c===1?'#d99a60':'#955127';
 const r=n===1?124:n===2?151:174;
 const rand=rng(c+10*m+100*k);
 ctx.save();ctx.translate(cx,cy);ctx.scale(1,1.027);
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
 ctx.fillStyle=col;ctx.fillRect(-r,-r,r*2,r*2);
 const light=ctx.createLinearGradient(-r,-r,r,r);light.addColorStop(0,'#3717015f');light.addColorStop(.63,'#fff5d312');light.addColorStop(.95,'#fff6df40');
 ctx.fillStyle=light;ctx.fillRect(-r,-r,r*2,r*2);
 const rim=ctx.createRadialGradient(0,0,r*.6,0,0,r);
 rim.addColorStop(0,'#89491a00');rim.addColorStop(.65,!m?'#b96b204c':'#92430a10');rim.addColorStop(.88,!m?'#e6a147e6':'#ffde9a66');rim.addColorStop(.975,'#fff0c0a1');rim.addColorStop(1,'#713109a6');
 ctx.fillStyle=rim;ctx.fillRect(-r,-r,r*2,r*2);
 // Minute bubbles concentrate at the rim. Use a fixed seed so they do not flicker during drawing.
 for(let i=0;i<4200;i++){
  const a=rand()*Math.PI*2,d=r*(1-Math.pow(rand(),4)),x=d*Math.cos(a),y=d*Math.sin(a),s=.26+rand()**6*3;
  ctx.fillStyle=rand()>.5?'#fffbdc30':'#32190518';ctx.fillRect(x,y,s,s);
  if(d>r*.85&&i%3===0){
   ctx.beginPath();ctx.arc(x,y,s,0,2*Math.PI);ctx.fillStyle=m?'#91532b41':'#32100199';ctx.fill();
   ctx.fillStyle='#fff8dc94';ctx.fillRect(x-s*.56,y-s*.66,s*.7,s*.57);
  }
 }
 ctx.lineCap='round';ctx.lineWidth=1.6;ctx.strokeStyle='#fffff080';
 ctx.beginPath();ctx.arc(1,1,r*.955,.32,1.05);ctx.stroke();
 if(!c&&!m){ctx.drawImage(atlas,780,740,252,267,-r,-r,r*2,r*2)}
 ctx.restore();
}
function renderArt(canvas,base,recipe,art){
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,627,627);ctx.drawImage(base,0,0);
 if(!art.length)return;
 ctx.save();
 ctx.beginPath();ctx.arc(cx,cy,168,0,Math.PI*2);ctx.clip();
 ctx.lineWidth=12;ctx.lineJoin='round';ctx.lineCap='round';
 const dark=counts(recipe)[1]>=2;
 ctx.strokeStyle=dark?'#71391be8':'#fff4d9';ctx.shadowBlur=3;ctx.shadowColor=dark?'#68391b9e':'#ffeabcdb';
 for(const item of art){
  if(typeof item==='string'){
   if(item==='duo'||item==='flip'){
    const pair=item==='duo'?['bird','pig']:['pig','bird'];
    pair.forEach((face,i)=>{
     const size=i?2.27:1.91;
     ctx.save();ctx.translate(cx-size*50,cy+(i?67:-62)-50*size);
     ctx.scale(size,size);ctx.lineWidth=4.2;ctx.stroke(new Path2D(paths[face]));ctx.restore()
    });continue
   }
   ctx.save();ctx.translate(cx-156,cy-156);ctx.scale(3.12,3.12);ctx.lineWidth=3.65;
   ctx.stroke(new Path2D(paths[item]));ctx.restore();
  }else{
   ctx.beginPath();ctx.moveTo(item[0],item[1]);ctx.lineTo(item[0]+.04,item[1]+.04);
   for(let j=2;j<item.length;j+=2)ctx.lineTo(item[j],item[j+1]);
   ctx.stroke();
  }
 }
 ctx.restore();
}
function square(n){const c=document.createElement('canvas');c.width=c.height=n;return c}
function cupFor(o){
 const base=square(627),result=square(627);
 renderBase(base,o.recipe);renderArt(result,base,o.recipe,o.art);return result;
}
function portrait(orders){
 const page=document.createElement('canvas');page.width=1600;page.height=1200;
 const g=page.getContext('2d');
 g.fillStyle='#fff2d6';g.fillRect(0,0,1600,1200);
 g.strokeStyle='#bd8f51';g.lineWidth=2;g.strokeRect(31,31,1538,1138);g.strokeRect(38,38,1524,1124);
 g.textAlign='center';
 function line(txt,x,y,size,color='#274b3f'){g.fillStyle=color;g.font=size+'px Cafe,"Kaiti SC",serif';g.fillText(txt,x,y)}
 line('熊熊咖啡馆',800,184,92);line('第 一 话    ·    靠 窗 的 位 子',800,265,38,'#985b2f');
 g.fillStyle='#d5af75';g.fillRect(245,323,1110,2);
 const ids=Object.keys(orders);
 ids.forEach((id,i)=>{
  const x=800+(i-(ids.length-1)/2)*490;
  g.save();g.shadowOffsetY=20;g.shadowOffsetX=8;g.shadowBlur=28;g.shadowColor='#4c220a5a';g.drawImage(cupFor(orders[id]),x-212,383,450,450);g.restore();
  line(names[id],x,905,54);line(drinkName(orders[id].recipe),x,969,36,'#86532a');
 });
 line(ids.length===3?'明天，还是靠窗的位子。':'今天的第一批客人。',800,1108,34,'#935b39');
 return page.toDataURL('image/png');
}
