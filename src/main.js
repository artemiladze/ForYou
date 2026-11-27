import {createBouquet} from './geometry.js';
import {GardenRenderer} from './renderer.js';
const canvas=document.querySelector('#garden');
await document.fonts.load('12px TerminalMono').catch(()=>{});
const renderer=new GardenRenderer(canvas,createBouquet());
const query=new URLSearchParams(location.search),isLocal=['localhost','127.0.0.1'].includes(location.hostname);
const inspect=isLocal&&query.has('inspect')?Math.max(0,Number(query.get('inspect'))||0):null;
let origin=performance.now(),last=origin,pausedAt=0,raf=0,drawnAt=-Infinity,frames=0,frameStart=origin;
let target=[0,0],turn=[0,0],held=false,lastInput=0,lastTap=0,down=null,frameInterval=1000/30;
let workTotal=0,workCount=0;
function resize(){renderer.resize();drawnAt=-Infinity;}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
function reset(){origin=performance.now();lastTap=0;target=[0,0];drawnAt=-Infinity;}
function move(e){const r=canvas.getBoundingClientRect();target=[((e.clientX-r.left)/r.width-.5)*.3,((e.clientY-r.top)/r.height-.5)*.12];lastInput=performance.now();}
canvas.addEventListener('pointerdown',e=>{held=true;down={x:e.clientX,y:e.clientY,time:performance.now()};canvas.setPointerCapture(e.pointerId);move(e);});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||held)move(e);});
canvas.addEventListener('pointerup',e=>{
 held=false;target=[0,0];const now=performance.now();
 if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<16&&now-down.time<350){if(now-lastTap<330)reset();else lastTap=now;}else lastTap=0;down=null;
});
canvas.addEventListener('pointercancel',()=>{held=false;down=null;lastTap=0;target=[0,0];});
canvas.addEventListener('pointerleave',()=>{if(!held)target=[0,0];});
canvas.addEventListener('dblclick',e=>{e.preventDefault();reset();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function frame(now){
 const dt=Math.min((now-last)/1000,.1);last=now;
 if(!held&&now-lastInput>800)target=[0,0];
 const ease=1-Math.exp(-dt*5);turn=turn.map((v,i)=>v+(target[i]-v)*ease);
 if(now-drawnAt>=frameInterval-1){
  const time=inspect??(now-origin)/1000,before=performance.now();renderer.render(time,turn);
  workTotal+=performance.now()-before;workCount++;drawnAt=now;frames++;
  if(now-frameStart>=2000){canvas.dataset.fps=(frames*1000/(now-frameStart)).toFixed(1);canvas.dataset.renderMs=(workTotal/workCount).toFixed(1);
   // Reduce update rate on slow devices, never the size/readability of letters.
   frameInterval=workTotal/workCount>25?1000/24:1000/30;frames=0;frameStart=now;workCount=0;workTotal=0;
  }
  canvas.dataset.time=time.toFixed(2);canvas.dataset.turn=turn.map(v=>v.toFixed(3)).join(',');
 }
 raf=requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pausedAt=performance.now();cancelAnimationFrame(raf);}else{if(pausedAt)origin+=performance.now()-pausedAt;pausedAt=0;last=performance.now();frameStart=last;frames=0;raf=requestAnimationFrame(frame);}
});
window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
window.addEventListener('pageshow',e=>{if(e.persisted){last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);}});
raf=requestAnimationFrame(frame);
