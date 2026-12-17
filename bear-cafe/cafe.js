const find=s=>document.querySelector(s);
const scenes=document.querySelectorAll('#stage img');
const stories=document.querySelectorAll('.list button');
const times=['15:20','14:36','15:17'];
stories.forEach((b,i)=>b.onclick=()=>{
 stories.forEach((el,j)=>{el.setAttribute('aria-pressed',i===j);scenes[j].hidden=i!==j});
 find('figcaption time').textContent=times[i];
 find('figcaption span').textContent=b.querySelector('strong').textContent;
 if(find('#stage').getBoundingClientRect().top<0) find('#stage').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
});
document.querySelectorAll('[data-dialog]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.dialog).showModal());
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
const audio=find('audio'), music=find('#musicBtn');
if(audio && music){
 audio.volume=.23;
 function update(){music.setAttribute('aria-pressed',!audio.paused);music.querySelector('span').textContent=audio.paused?'听听店里的音乐':'暂停音乐'}
 audio.onplay=audio.onpause=update;
 music.onclick=async()=>{if(!audio.paused)return audio.pause();try{await audio.play()}catch(e){music.querySelector('span').textContent='重新播放'}};
 window.addEventListener('pagehide',()=>audio.pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()});
}
