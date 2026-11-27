// Procedural surfaces feed a fixed terminal cell buffer, never point sprites.
const PI=Math.PI,TAU=PI*2;
export const palette={ivory:[230,223,215],pink:[209,139,166],rose:[194,73,124],leaf:[35,147,68],gold:[179,154,77],paper:[95,105,100]};
export const smooth=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const length=Math.hypot(...a)||1;return a.map(x=>x/length);};
function rotate(p,rx=0,ry=0,rz=0){let[x,y,z]=p;[y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];[x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];return[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz),z];}

export function createBouquet(){
 const data=[],groups=[];
 // Samples: open.xyz, closed.xyz, normal.xyz, color.rgb. Groups share clocks.
 function surface(fn,color,options={}){
  const {nu=42,nv=15,kind='leaf',anchor=[0,-4.5,0],grow=1,duration=1.2,bloom=0,bloomDuration=1}=options;
  const start=data.length/12;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
   const u=(i+.025)/(nu+.05),v=(j+.025)/(nv+.05),p=fn(u,v,1),q=fn(u,v,0);
   const du=sub(fn(Math.min(.9999,u+.001),v,1),fn(Math.max(.0001,u-.001),v,1));
   const dv=sub(fn(u,Math.min(.9999,v+.001),1),fn(u,Math.max(.0001,v-.001),1));
   data.push(...p,...q,...norm(cross(du,dv)),...color(u,v));
  }
  groups.push({start,count:data.length/12-start,kind,anchor,grow,duration,bloom,bloomDuration});
 }
 function tube(path,radius,color,options={}){
  surface((u,v,opened)=>{
   const p=path(u,opened),d=norm(sub(path(Math.min(1,u+.002),opened),path(Math.max(0,u-.002),opened)));
   const a=norm(cross(d,Math.abs(d[2])<.9?[0,0,1]:[0,1,0])),b=cross(d,a);
   return p.map((x,i)=>x+radius*(a[i]*Math.cos(v*TAU)+b[i]*Math.sin(v*TAU)));
  },()=>color,{nu:54,nv:5,...options});
 }
 const flowers=[
  {p:[-1.25,2.05,-.3],s:.82,r:[-.35,-.25,-.2],pink:true,bloom:4.25},
  {p:[.5,2.45,-.35],s:.75,r:[-.34,.15,.35],pink:false,bloom:4.5},
  {p:[2.02,1.35,-.05],s:.76,r:[-.15,.4,.1],pink:true,bloom:4.75},
  {p:[-2.13,.25,.35],s:.8,r:[.22,-.42,-.4],pink:false,bloom:7.0},
  {p:[2.0,-.4,.55],s:.78,r:[.25,.48,.4],pink:false,bloom:7.6},
  {p:[-.9,-.95,.8],s:.8,r:[.35,-.3,.1],pink:true,bloom:8.6},
  {p:[.35,.1,1.2],s:.85,r:[.07,-.08,.28],pink:true,bloom:9.8}
 ];
 flowers.forEach(({p,s,r,pink,bloom},f)=>{
  const tr=q=>add(p,rotate(q.map(x=>x*s),...r));
  const base=[(f-3)*.075,-4.5,-.15];
  tube(t=>mix(base,p,t),.055,palette.leaf,{kind:'stem',grow:f*.025,duration:2.05,anchor:base,nu:85});
  const timing={anchor:p,grow:1.6+f*.04,duration:.5,bloom,bloomDuration:3.4};
  for(let k=0;k<6;k++){
   const angle=k*TAU/6+.1,inner=k%2===0,length=1.46+(inner?0:.08),width=inner?.46:.4;
   surface((u,v,opened)=>{
    const w=width*Math.pow(Math.sin(PI*u),.68)*(2*v-1),radius=.06+length*Math.sin(u*PI/2);
    const z=1.1*Math.sin(u*PI*.83)-.68*u**5+.12*(2*v-1)**2*Math.sin(PI*u);
    const closedRadius=.32*Math.sin(PI*u);
    return tr(opened?[Math.cos(angle)*radius-Math.sin(angle)*w,Math.sin(angle)*radius+Math.cos(angle)*w,z]:[Math.cos(angle)*closedRadius-Math.sin(angle)*w*.16,1.35*u,Math.sin(angle)*closedRadius+Math.cos(angle)*w*.16]);
   },(u,v)=>{
    const stripe=Math.exp(-Math.pow((v-.5)*4.4,2)),throat=Math.exp(-u*8);
    return pink?mix(palette.ivory,palette.rose,.56+stripe*.4):mix(palette.ivory,[105,142,63],throat*.65);
   },{...timing,bloom:bloom+k*.09,kind:'petal',nu:42,nv:19});
  }
  for(let k=0;k<6;k++){
   const angle=k*TAU/6+.3,end=[.42*Math.cos(angle),.42*Math.sin(angle),1.1];
   tube((u,open)=>tr(open?[end[0]*u*u,end[1]*u*u,end[2]*u]:[.04*Math.cos(angle)*u,.15*u,.04*u]),.017,[147,148,77],{...timing,kind:'filament',nu:27,nv:3});
   surface((u,v,open)=>{
    const e=open?end:[0,.15,0];return tr(add(e,[.13*Math.cos(u*PI),.047*Math.sin(u*PI)*Math.cos(v*TAU),.055*Math.sin(u*PI)*Math.sin(v*TAU)]));
   },()=>[173,129,55],{...timing,kind:'anther',nu:10,nv:7});
  }
  tube((u,open)=>tr(open?[.025*u,-.02*u,1.3*u]:[0,.18*u,0]),.018,[151,166,91],{...timing,kind:'filament',nu:27,nv:3});
 });
 tube(u=>[0,-4.5+u*1.6,.25],.22,palette.leaf,{kind:'stem',anchor:[0,-4.5,.25],grow:0,duration:1.25,nu:65,nv:10});
 const leaves=[[-2,-.8,.1,-3.8,-1.3,.3],[2,-.8,.1,3.8,-1.35,.3]];
 // Short alternating leaves along the stems produce the reference's compact
 // green fan instead of a second bouquet of very long grass-like blades.
 flowers.forEach(({p},f)=>{
  for(let j=0;j<3;j++){
   const a=mix([0,-4.5,-.2],p,.43+j*.15),side=(f+j)%2?1:-1;
   const b=add(a,[side*(.78+.16*(f%3)),.6+.13*j,.16]);
   leaves.push([...a,...b]);
  }
 });
 leaves.forEach((l,i)=>{
  const a=l.slice(0,3),b=l.slice(3),d=sub(b,a),side=norm([-d[1],d[0],0]);
  surface((u,v)=>{
   const w=.37*Math.sin(PI*u)*(v*2-1),p=mix(a,b,u);
   return add(p,[side[0]*w,side[1]*w,.26*Math.sin(PI*u)-.16*Math.abs(v*2-1)*Math.sin(PI*u)]);
  },(u,v)=>mix([25,91,44],[61,159,82],.22+.5*Math.exp(-Math.pow((v-.5)*9,2))),{kind:'leaf',anchor:a,grow:.75+(i%6)*.075,duration:1.35,nu:42,nv:13});
 });
 [[-2.8,2.35,-.15,.3],[2.75,2.45,-.25,-.25],[-.4,3.15,-.3,.12]].forEach(([x,y,z,tilt],i)=>{
  const p=[x,y,z],base=[0,-4.5,-.1];
  tube(t=>mix(base,p,t),.035,palette.leaf,{kind:'stem',anchor:base,grow:.15,duration:2.05});
  surface((u,v)=>add(p,rotate([.18*Math.sin(PI*u)*Math.cos(v*TAU),u*.6,.18*Math.sin(PI*u)*Math.sin(v*TAU)],0,0,tilt)),(u,v)=>mix(palette.leaf,[169,159,133],u*.7),{kind:'bud',anchor:p,grow:1.9+i*.12,duration:.75,nu:24,nv:15});
 });
 // Tall angular tissue surrounds the head of the bouquet as in the reference.
 const rim=[[-4.05,.4,-1.0],[-3.55,2.9,-1.3],[-2.7,4.0,-1.4],[-.8,4.4,-1.5],[1.6,4.15,-1.4],[3.5,2.7,-1.2],[4.1,.1,-.8]];
 const tie=[0,-2.85,.05];
 function edge(v){const section=Math.min(rim.length-2,Math.floor(v*(rim.length-1)));return mix(rim[section],rim[section+1],v*(rim.length-1)-section);}
 surface((u,v)=>{const p=mix(tie,edge(v),u);p[2]+=.11*Math.sin(v*38)*u;return p;},(u,v)=>palette.paper.map(x=>x*(.6+.35*Math.abs(Math.sin(v*23)))),{kind:'paper',anchor:tie,grow:1.6,duration:1.2,nu:70,nv:100});
 tube(v=>edge(v),.018,[104,112,102],{kind:'edge',anchor:tie,grow:1.6,duration:1.2,nu:190,nv:3});
 for(const side of [-1,1]){
  surface((u,v)=>{
   const wide=.26+u*3.8;
   return [side*wide*(.22+.78*v),-2.85+u*(1.1+1.3*v),.65+.14*Math.sin(v*16)+u*.25];
  },(u,v)=>palette.paper.map(x=>x*(.8+.3*Math.sin(v*12))),{kind:'paperFront',anchor:tie,grow:1.4,duration:1,nu:50,nv:55});
  tube(t=>[side*(.15+3.8*t),-2.65+2.18*t,.9],.018,[94,105,97],{kind:'edge',anchor:tie,grow:1.4,duration:1,nu:100,nv:3});
 }
 for(const side of [-1,1]){
  surface((u,v)=>[side*(.08+.46*Math.sin(u*PI)), -2.9+.22*Math.sin(u*TAU)+(v-.5)*.14,.95+.08*Math.sin(u*TAU)],()=>palette.gold,{kind:'ribbon',anchor:[0,-2.9,.95],grow:3.15,duration:.55,nu:32,nv:8});
  surface((u,v)=>[side*(.09+.19*u+.08*Math.sin(u*5))+(v-.5)*.16,-2.98-.6*u,1+.06*Math.sin(u*5)],()=>palette.gold,{kind:'ribbon',anchor:[0,-2.9,1],grow:3.3,duration:.6,nu:25,nv:7});
 }
 tube(t=>[.24*Math.cos(t*TAU),-2.9,.5+.45*Math.sin(t*TAU)],.06,palette.gold,{kind:'ribbon',anchor:[0,-2.9,.9],grow:3.1,duration:.55,nu:35,nv:6});
 return {data:new Float32Array(data),groups,flowerCount:flowers.length};
}
