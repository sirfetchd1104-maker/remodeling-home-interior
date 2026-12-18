(()=>{
const root=document.documentElement, hero=$('.hero'), ctrl=$('.motion'),query=matchMedia('(prefers-reduced-motion:reduce)');
let paused=false,queued=false,edited=false,scrollHint=$('.down'),bar=$('.progress'),head=$('header');
const all=s=>[...document.querySelectorAll(s)],slider=$('.compare input'),jobs=new Set();
function motion(pause){
 paused=pause;
 root.classList.toggle('still',pause);root.classList.toggle('allow',!pause);
 root.classList.toggle('animated',!pause);
 ctrl.title=pause?'움직임 켜기':'움직임 멈추기';
 ctrl.setAttribute('aria-label',ctrl.title);ctrl.setAttribute('aria-pressed',String(pause));
 ctrl.querySelector('path').setAttribute('d',pause?'M6 4 16 10 6 16Z':'M5 4h3v12H5zm7 0h3v12h-3z');
 if(pause){root.classList.add('played');jobs.forEach(a=>a.finish());document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===1).forEach(a=>a.finish())}
}
motion(query.matches);ctrl.onclick=()=>motion(!paused);query.addEventListener('change',e=>motion(e.matches));
const links=all('nav a[href^="#"]'),sections=links.map(a=>$(a.hash));
function paint(){
 queued=false;const y=window.scrollY,h=hero.offsetHeight;
 head.classList.toggle('shrink',y>72);
 bar.style.transform='scaleX('+Math.min(1,Math.max(0,y/(root.scrollHeight-innerHeight||1)))+')';
 if(y<h+100&&!paused){
  hero.style.setProperty('--sy',Math.min(55,Math.max(0,y*.115))+'px');
  scrollHint.style.visibility=y>100?'hidden':'visible';
 }
 const active=sections.find(el=>{const r=el.getBoundingClientRect();return r.top<=innerHeight*.38&&r.bottom>innerHeight*.38});
 links.forEach((a,i)=>a.classList.toggle('current',sections[i]===active));
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(paint)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);paint();
function parallax(x,y){
 hero.style.setProperty('--mx',-x*5+'px');hero.style.setProperty('--my',-y*5+'px');
 hero.style.setProperty('--cx',x*7+'px');
}
hero.addEventListener('pointermove',e=>{if(!paused&&e.pointerType==='mouse')parallax(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)});
hero.onpointerleave=()=>parallax(0,0);
function tween(ms,fn){
 const start=performance.now(),a={finish(){jobs.delete(a);fn(1)}};
 jobs.add(a);
 function tick(now){if(!jobs.has(a))return;let t=Math.min(1,(now-start)/ms);if(t===1||paused){a.finish();return}fn(Math.max(0,t));requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}
const interrupt=()=>{edited=true};
for(const type of ['pointerdown','keydown','input'])slider.addEventListener(type,interrupt);
function sweep(t){
 if(edited)return;
 const v=Math.round(50+22*Math.sin(Math.PI*2*t)*Math.sin(Math.PI*t));
 slider.value=v;slider.oninput({target:slider});
}
function reveal(el){
 el.classList.add('seen');
 if(el.matches('#care')&&!paused){
  el.querySelectorAll('strong b').forEach(b=>{
    const end=Number(b.textContent);
    b.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:580,easing:'ease-out'});
    tween(920,t=>b.textContent=Math.round(end*(1-(1-t)**3)));
  })
 }
 if(el.matches('.compare')&&!paused)setTimeout(()=>{if(!edited&&!paused)tween(1750,sweep)},850);
 setTimeout(()=>el.classList.remove('wait'),1300);
}
const io=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries)if(isIntersecting){io.unobserve(target);reveal(target.id==='work'?target.querySelector('.compare'):target)}},{threshold:.05});
all('#care, .split>div, section>h2, section>.tag, .card, details, form').forEach(el=>{
 el.classList.add('wait');if(el.matches('.card'))el.style.setProperty('--d',Array.from(el.parentNode.children).indexOf(el)*.09+'s');
 io.observe(el.matches('.compare')?el.parentElement:el);
});
all('details').forEach(el=>el.ontoggle=()=>{if(el.open&&!paused)el.querySelector('p').animate([{transform:'translateY(-7px)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'ease-out'})});
$('.care-title a').onclick=()=>$('#terms').open=true;
all('[data-image]').forEach(b=>b.addEventListener('click',()=>{if(!paused)$('dialog').animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:350,easing:'ease-out'})}));
const floor=$('#surface'),launch=$('#studio .primary');
all('[data-tone]').forEach(b=>b.onclick=()=>{
 all('[data-tone]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
 floor.style.fill={sand:'#d8c8af',sage:'#779387',coal:'#514f4a'}[b.dataset.tone];
 launch.href='simulator.html?tone='+b.dataset.tone;
 if(!paused)floor.parentNode.animate([{opacity:.45},{opacity:1}],{duration:400});
});
launch.href='simulator.html?tone=sand';
document.addEventListener('click',e=>{if(!head.contains(e.target))toggle(false)});
})();

