(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=540,worldW=2880,ground=478;
const $=id=>document.getElementById(id);
let running=false,paused=false,raf=0,last=0,camera=0,toastTimer=0,soundOn=true;
const keys={};let particles=[];
const player={x:70,y:420,w:25,h:42,vx:0,vy:0,face:1,onGround:false,jumps:0,hp:3,inv:0,dash:0,dashCd:0,attack:0,hasRelic:false,checkpoint:70};
const platforms=[
{x:0,y:478,w:650,h:100},{x:700,y:478,w:520,h:100},{x:1270,y:478,w:540,h:100},{x:1870,y:478,w:1010,h:100},
{x:190,y:390,w:120,h:16},{x:390,y:330,w:120,h:16},{x:570,y:410,w:90,h:16},
{x:790,y:390,w:130,h:16},{x:1000,y:325,w:130,h:16},{x:1150,y:410,w:100,h:16},
{x:1370,y:390,w:140,h:16},{x:1580,y:330,w:130,h:16},{x:1770,y:400,w:100,h:16},
{x:1980,y:390,w:140,h:16},{x:2190,y:330,w:140,h:16},{x:2440,y:390,w:150,h:16}
];
const enemies=[
{x:470,y:446,w:27,h:32,min:420,max:610,vx:1.05,hp:2,alive:true,hit:0},
{x:930,y:446,w:27,h:32,min:830,max:1170,vx:-1.1,hp:2,alive:true,hit:0},
{x:1770,y:446,w:27,h:32,min:1330,max:1790,vx:1.25,hp:2,alive:true,hit:0},
{x:2250,y:446,w:27,h:32,min:1990,max:2390,vx:-1.2,hp:2,alive:true,hit:0}
];
const relic={x:1660,y:285,r:13,taken:false};
const gate={x:2700,y:378,w:35,h:100};
const exit={x:2820,y:418,w:30,h:60};
function say(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2100)}
function reset(){Object.assign(player,{x:70,y:420,vx:0,vy:0,face:1,onGround:false,jumps:0,hp:3,inv:0,dash:0,dashCd:0,attack:0,hasRelic:false,checkpoint:70});relic.taken=false;enemies.forEach((e,i)=>{e.alive=true;e.hp=2;e.x=[470,930,1770,2250][i];e.hit=0});particles=[];camera=0;updateHud()}
function start(){if(!running){reset();running=true;paused=false;$('overlay').classList.add('hidden');last=performance.now();raf=requestAnimationFrame(loop)}else if(paused){paused=false;$('overlay').classList.add('hidden');last=performance.now();raf=requestAnimationFrame(loop)}}
function end(title,copy,button){running=false;paused=false;$('overlayTitle').innerHTML=title;$('overlayText').textContent=copy;$('startBtn').textContent=button;$('overlay').classList.remove('hidden')}
function updateHud(){$('hearts').textContent='♥ '.repeat(player.hp).trim()||'—';$('relicStatus').textContent=player.hasRelic?'ANCIENT SPARK':'NOT FOUND';$('relicStatus').classList.toggle('found',player.hasRelic);$('depth').textContent=String(Math.floor(player.x/10)).padStart(3,'0');$('progressFill').style.width=Math.min(100,player.x/worldW*100)+'%'}
function rectHit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*4,vy:(Math.random()-.7)*4,life:25+Math.random()*18,color})}
function hurt(){if(player.inv>0)return;player.hp--;player.inv=85;player.vy=-5;player.vx=-player.face*3;burst(player.x+12,player.y+20,'#ff6b78',12);updateHud();if(player.hp<=0){end('THE DARK<br><em>CLAIMS YOU.</em>','The Hollow is patient. Your journey begins again.','TRY AGAIN')}}
function attack(){if(player.attack>0)return;player.attack=16;const box={x:player.face>0?player.x+player.w:player.x-34,y:player.y+7,w:34,h:30};enemies.forEach(e=>{if(e.alive&&rectHit(box,e)){e.hp--;e.hit=12;e.vx=player.face*2.7;burst(e.x+13,e.y+15,'#b5f36d',7);if(e.hp<=0){e.alive=false;burst(e.x+13,e.y+15,'#d7e8b6',14)}}})}
function move(dt){
const p=player,step=Math.min(dt/16.67,2.2);if(p.inv>0)p.inv-=step;if(p.attack>0)p.attack-=step;if(p.dashCd>0)p.dashCd-=step;
const left=keys.a||keys.ArrowLeft,right=keys.d||keys.ArrowRight;
if((keys.j||keys.J)&&p.attack<=0)attack();
if((keys[' ']||keys.w||keys.ArrowUp)&&!keys.jumpLock){if(p.onGround||p.jumps<(p.hasRelic?2:1)){p.vy=-10.8;p.onGround=false;p.jumps++;burst(p.x+12,p.y+40,'#9aa7b8',4)}keys.jumpLock=true}
if(!(keys[' ']||keys.w||keys.ArrowUp))keys.jumpLock=false;
if((keys.Shift||keys.k||keys.K)&&p.dashCd<=0&&p.dash<=0){p.dash=10;p.dashCd=48;p.vx=p.face*10;burst(p.x+12,p.y+20,'#b5f36d',5)}
if(p.dash>0){p.dash-=step;p.vy=0}else{if(left){p.vx-=.65*step;p.face=-1}if(right){p.vx+=.65*step;p.face=1}if(!left&&!right)p.vx*=Math.pow(.78,step);p.vx=Math.max(-4.2,Math.min(4.2,p.vx));p.vy+=.52*step;p.vy=Math.min(12,p.vy)}
let oldY=p.y;p.x+=p.vx*step;p.x=Math.max(0,Math.min(worldW-p.w,p.x));
for(const q of platforms){if(rectHit(p,q)){if(p.vx>0)p.x=q.x-p.w;else if(p.vx<0)p.x=q.x+q.w;p.vx=0}}
p.y+=p.vy*step;p.onGround=false;
for(const q of platforms){if(rectHit(p,q)){if(p.vy>0&&oldY+p.h<=q.y+8){p.y=q.y-p.h;p.vy=0;p.onGround=true;p.jumps=0}else if(p.vy<0){p.y=q.y+q.h;p.vy=0}}}
if(p.y>650){hurt();p.x=p.checkpoint;p.y=380;p.vy=0}
enemies.forEach(e=>{if(!e.alive)return;if(e.hit>0)e.hit-=step;else{e.x+=e.vx*step;if(e.x<e.min||e.x>e.max)e.vx*=-1}if(rectHit(p,e)&&p.inv<=0)hurt()});
if(!relic.taken&&Math.hypot(p.x+12-relic.x,p.y+20-relic.y)<36){relic.taken=true;p.hasRelic=true;burst(relic.x,relic.y,'#b5f36d',24);say('ANCIENT SPARK ACQUIRED — DOUBLE JUMP UNLOCKED');updateHud()}
if(p.x>1330&&p.checkpoint<1300){p.checkpoint=1320;say('CHECKPOINT REACHED')}
if(rectHit(p,gate)&&!p.hasRelic){p.x=gate.x-p.w;say('A SEALED PASSAGE — SEEK THE SPARK')}
if(rectHit(p,exit)&&p.hasRelic){end('THE HOLLOW<br><em>IS YOURS.</em>','You found the Ancient Spark and escaped the first depths. This is only the beginning.','PLAY AGAIN')}
particles.forEach(a=>{a.x+=a.vx*step;a.y+=a.vy*step;a.life-=step});particles=particles.filter(a=>a.life>0);
camera=Math.max(0,Math.min(worldW-W,p.x-W*.38));updateHud();
}
function draw(){
ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#111a29');g.addColorStop(.58,'#101724');g.addColorStop(1,'#080c13');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
ctx.save();ctx.translate(-camera,0);
for(let i=0;i<42;i++){let x=i*83,y=40+(Math.sin(i*12.3)*.5+.5)*260;ctx.fillStyle=i%3?'#aab8cf22':'#b5f36d35';ctx.fillRect(x,y,2,2)}
// distant cave silhouettes
for(let i=0;i<12;i++){let x=i*270-20;ctx.fillStyle='#0a111c';ctx.beginPath();ctx.moveTo(x,478);ctx.lineTo(x+65,280+(i%3)*32);ctx.lineTo(x+145,478);ctx.fill()}
platforms.forEach((q,i)=>{ctx.fillStyle='#202b3b';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#48586a';ctx.fillRect(q.x,q.y,q.w,3);ctx.fillStyle='#111a27';for(let x=q.x+15;x<q.x+q.w-8;x+=37)ctx.fillRect(x,q.y+15,3,7);if(q.y<470){ctx.fillStyle='#b5f36d55';ctx.fillRect(q.x,q.y,q.w,1)}});
for(let i=0;i<6;i++){let x=160+i*480;ctx.fillStyle='#263447';ctx.fillRect(x,100,5,170);ctx.fillStyle='#3c4b60';ctx.fillRect(x-9,100,23,5);ctx.fillRect(x-9,265,23,5)}
// checkpoint
ctx.fillStyle='#b5f36d';ctx.fillRect(1310,430,3,48);ctx.fillStyle='#b5f36d66';ctx.beginPath();ctx.arc(1312,426,12,0,Math.PI*2);ctx.fill();
// relic
if(!relic.taken){let pulse=1+Math.sin(performance.now()/220)*.16;ctx.save();ctx.translate(relic.x,relic.y);ctx.scale(pulse,pulse);ctx.shadowColor='#b5f36d';ctx.shadowBlur=22;ctx.fillStyle='#d9ff9c';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(10,0);ctx.lineTo(0,17);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();ctx.restore()}
// gate and exit
ctx.fillStyle=player.hasRelic?'#b5f36d33':'#6d778a';ctx.fillRect(gate.x,gate.y,gate.w,gate.h);ctx.strokeStyle=player.hasRelic?'#b5f36d':'#9aa3b3';ctx.lineWidth=3;ctx.strokeRect(gate.x,gate.y,gate.w,gate.h);for(let y=gate.y+10;y<gate.y+gate.h;y+=16){ctx.fillRect(gate.x+7,y,gate.w-14,2)}
ctx.fillStyle='#b5f36d';ctx.globalAlpha=.35+Math.sin(performance.now()/180)*.15;ctx.fillRect(exit.x,exit.y,exit.w,exit.h);ctx.globalAlpha=1;ctx.strokeStyle='#b5f36d';ctx.strokeRect(exit.x,exit.y,exit.w,exit.h);
// enemies
enemies.forEach(e=>{if(!e.alive)return;ctx.fillStyle=e.hit>0?'#d9ff9c':'#d06b79';ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle='#111722';ctx.fillRect(e.x+5,e.y+9,5,4);ctx.fillRect(e.x+17,e.y+9,5,4);ctx.fillStyle='#f0a2a9';ctx.fillRect(e.x+3,e.y-4,21,3)});
// player
const p=player;ctx.save();if(p.inv>0&&Math.floor(p.inv/5)%2===0)ctx.globalAlpha=.35;ctx.fillStyle='#b5f36d';ctx.fillRect(p.x+5,p.y+3,15,12);ctx.fillStyle='#e3e9ee';ctx.fillRect(p.x+7,p.y+6,3,3);ctx.fillRect(p.x+15,p.y+6,3,3);ctx.fillStyle='#d5dce7';ctx.fillRect(p.x+4,p.y+15,17,18);ctx.fillStyle='#7d8a9d';ctx.fillRect(p.x+3,p.y+32,8,10);ctx.fillRect(p.x+15,p.y+32,8,10);ctx.fillStyle='#b5f36d';ctx.fillRect(p.x+(p.face>0?18:-3),p.y+17,10,3);if(p.attack>0){ctx.strokeStyle='#e8f3d2';ctx.lineWidth=4;ctx.beginPath();let sx=p.face>0?p.x+24:p.x+1;ctx.arc(sx,p.y+22,27,p.face>0?-1.1:Math.PI-.9,p.face>0?1.1:Math.PI+.9);ctx.stroke()}ctx.restore();
particles.forEach(a=>{ctx.globalAlpha=Math.max(0,a.life/35);ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,3,3);ctx.globalAlpha=1});
ctx.restore();
// subtle vignette
const v=ctx.createRadialGradient(W/2,H/2,120,W/2,H/2,590);v.addColorStop(0,'#0000');v.addColorStop(1,'#02040a99');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}
function loop(t){if(!running||paused)return;let dt=Math.min(34,t-last);last=t;move(dt);draw();raf=requestAnimationFrame(loop)}
function pause(){if(!running)return;paused=true;cancelAnimationFrame(raf);$('overlayTitle').innerHTML='TAKE A<br><em>BREATHER.</em>';$('overlayText').textContent='The Hollow waits. Your progress is safe.';$('startBtn').textContent='RESUME';$('overlay').classList.remove('hidden')}
window.addEventListener('keydown',e=>{if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(e.key==='Escape'){if(paused)start();else pause();return}keys[e.key]=true;keys[e.key.toLowerCase()]=true});
window.addEventListener('keyup',e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;const down=e=>{e.preventDefault();keys[k]=true;if(k===' ')keys.jumpLock=false};const up=e=>{e.preventDefault();keys[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up)});
$('startBtn').addEventListener('click',start);
$('soundBtn').addEventListener('click',()=>{soundOn=!soundOn;$('soundState').textContent=soundOn?'ON':'OFF';say('SOUND '+(soundOn?'ON':'OFF')+' — AMBIENT AUDIO COMING SOON')});
draw();updateHud();
})();