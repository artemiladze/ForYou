import {smooth} from './geometry.js';

// Reference alphabet: slashes/marks on edges, brackets and digits in surfaces.
// Exactly one glyph occupies each cell; projected samples never draw directly.
const INK=['.',':','-','/','\\','|','(',')','[',']','{','}','<','>','r','c','v','x','o','0','8','$','@','+','*','=','_','F','y','u','B','Q','✦','✧'];
const PETAL='rcvx<>[]{}o0088$@BQ',STEM='|/\\()08$Q',PAPER='..::--/\\|_';
function hash(n){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return(n^(n>>>16))>>>0;}
export class GardenRenderer{
 constructor(canvas,geometry){
  this.canvas=canvas;this.context=canvas.getContext('2d',{alpha:false});this.geometry=geometry;
  this.colors=[];this.colorMap=new Map();this.fontFamily='TerminalMono, monospace';this.resize();
 }
 resize(){
  const r=this.canvas.getBoundingClientRect();this.width=r.width;this.height=r.height;
  this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);
  this.fontSize=r.width<600?10.5:11.5;this.cellW=r.width<600?6.5:7;this.cellH=r.width<600?9.5:10.5;
  this.cols=Math.floor(r.width/this.cellW);this.rows=Math.floor(r.height/this.cellH);
  this.offsetX=(r.width-this.cols*this.cellW)/2;this.offsetY=(r.height-this.rows*this.cellH)/2;
  this.scale=Math.min(r.width*.91/9.2,r.height*.89/11.65);this.originY=r.height*.39;
  const count=this.cols*this.rows;
  this.depth=new Float32Array(count);this.glyph=new Uint8Array(count);this.color=new Uint16Array(count);
  this.noise=new Uint32Array(count);for(let i=0;i<count;i++)this.noise[i]=hash(i+917);
  const ctx=this.context;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.font=`${this.fontSize}px ${this.fontFamily}`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.imageSmoothingEnabled=false;
 }
 colorId(r,g,b){
  // Quantized terminal palette, without photographic tonal gradients.
  r=Math.max(0,Math.min(248,Math.round(r/8)*8));g=Math.max(0,Math.min(248,Math.round(g/8)*8));b=Math.max(0,Math.min(248,Math.round(b/8)*8));
  const key=(r<<16)|(g<<8)|b;
  if(!this.colorMap.has(key)){this.colorMap.set(key,this.colors.length);this.colors.push(`rgb(${r},${g},${b})`);}
  return this.colorMap.get(key);
 }
 project(x,y,z){const p=18/(18-z);return [(this.width*.5+x*this.scale*p*1.12-this.offsetX)/this.cellW,(this.originY-y*this.scale*p-this.offsetY)/this.cellH];}
 render(time,turn=[0,0]){
  const ctx=this.context,{data,groups}=this.geometry,{depth,glyph,color,noise,cols,rows}=this;
  depth.fill(-Infinity);glyph.fill(0);
  const spin=smooth(14.65,28.15,time)*Math.PI*2;
  const yaw=turn[0]+spin+Math.sin(time*.3)*.14*(1-smooth(13.65,14.65,time)+smooth(28.15,29.15,time)),pitch=turn[1],roll=Math.sin(time*.23)*.018;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const originX=this.width*.5-this.offsetX,originY=this.originY-this.offsetY;
  for(const group of groups){
   const growth=smooth(group.grow,group.grow+group.duration,time);if(growth<.025)continue;
   const bloom=group.bloom?smooth(group.bloom,group.bloom+group.bloomDuration,time):1;
   const {kind,anchor}=group;
   if((kind==='filament'||kind==='anther')&&bloom<.3)continue;
   const flower=kind==='petal'||kind==='filament'||kind==='anther';
   const isPaper=kind==='paper'||kind==='paperFront',isEdge=kind==='edge';
   const end=(group.start+group.count)*12;
   for(let i=group.start*12;i<end;i+=12){
    let x=data[i+3]+(data[i]-data[i+3])*bloom,y=data[i+4]+(data[i+1]-data[i+4])*bloom,z=data[i+5]+(data[i+2]-data[i+5])*bloom;

    if(growth<1&&!flower){x=anchor[0]+(x-anchor[0])*growth;y=anchor[1]+(y-anchor[1])*growth;z=anchor[2]+(z-anchor[2])*growth;}
    const xx=x*cy+z*sy,zz=-x*sy+z*cy,yy=y*cx-zz*sx;
    z=y*sx+zz*cx;x=xx*cr-yy*sr;y=xx*sr+yy*cr;
    const perspective=18/(18-z),col=Math.floor((originX+x*this.scale*perspective*1.12)/this.cellW),row=Math.floor((originY-y*this.scale*perspective)/this.cellH);
    if(col<1||col>=cols-1||row<1||row>=rows-1)continue;
    const cell=row*cols+col,h=noise[cell];
    // Preserve the approved front; let flowers show through the rear tissue.
    if(isPaper&&h%100<(kind==='paper'?52+26*(1-cy)/2:62))continue;
    if(z<depth[cell])continue;
    const nx=data[i+6],ny=data[i+7],nz=data[i+8],light=Math.abs(-.26*nx+.5*ny+.82*nz),shade=.7+Math.round(light*3)/3*.25;
    let char;
    if(isPaper||isEdge)char=isEdge?(Math.abs(nx)>.65?'|':ny>.2?'/':'\\'):PAPER[h%PAPER.length];
    else if(kind==='stem'||kind==='leaf'||kind==='bud')char=STEM[h%STEM.length];
    else if(kind==='filament')char=Math.abs(ny)>.6?'-':'/';
    else if(kind==='anther'||kind==='ribbon')char='08$@'[h%4];
    else char=light<.22?'/:()'[h%4]:PETAL[h%PETAL.length];
    const intensity=(flower?growth:1)*((kind==='filament'||kind==='anther')?smooth(.3,.55,bloom):1)*(isPaper?.8:isEdge?.9:kind==='filament'?1.12:1)*shade;
    depth[cell]=z;glyph[cell]=INK.indexOf(char)+1;color[cell]=this.colorId(data[i+9]*intensity,data[i+10]*intensity,data[i+11]*intensity);
   }
  }
  // Terminal stars: their footprint expands through fading grid-aligned rays.
  // All layers respect bouquet depth; no blur, bloom or overprinted cells.
  for(let cell=0;cell<glyph.length;cell++){
   if(glyph[cell]||noise[cell]%47)continue;
   const h=noise[cell],phase=(h%997)/997*Math.PI*2,frequency=.35+((h>>>10)%100)/100*.9;
   const pulse=(.5+.5*Math.sin(time*frequency+phase))**2*(.45+((h>>>19)%100)/100*.55);
   glyph[cell]=INK.indexOf(['+','*','✧','✦'][h%4])+1;
   color[cell]=this.colorId(240*pulse,232*pulse,224*pulse);
  }
  const sites=[[.14,.12],[.72,.08],[.9,.22],[.08,.48],[.92,.53],[.18,.68],[.78,.72],[.45,.83],[.13,.91],[.88,.91],[.43,.07],[.61,.95]];
  for(let star=0;star<sites.length;star++){
   const [px,py]=sites[star],c=Math.round(px*(cols-9))+4,r=Math.round(py*(rows-9))+4;
   const flash=(.5+.5*Math.sin(time*(.55+star*.027)+star*2.399))**3;
   const size=star%3,reach=(size===2?3.6:size===1?2.5:1.3)*Math.sqrt(flash);
   const tint=star%7===0?[255,207,225]:star%7===3?[255,226,173]:[255,247,239];
   const put=(dx,dy,char,power)=>{
    const x=c+dx,y=r+dy;if(x<1||x>=cols-1||y<1||y>=rows-1||power<.012)return;
    const cell=y*cols+x;if(depth[cell]!==-Infinity)return;
    glyph[cell]=INK.indexOf(char)+1;color[cell]=this.colorId(...tint.map(v=>v*power));
   };
   // Bright core, softer inner rays, and a sparse outer corona.
   put(0,0,size===0?'*':size===1?'✧':'✦',Math.min(1,flash*1.8));
   for(let d=1;d<=4;d++){
    const power=flash*smooth(d-.9,d+.3,reach)*(d===1?.85:.55);
    put(d,0,'-',power);put(-d,0,'-',power);
    put(0,d,'|',power);put(0,-d,'|',power);
   }
   if(size===2)for(const [dx,dy] of [[2,2],[-2,2],[2,-2],[-2,-2]])
    put(dx,dy,'+',flash*smooth(.45,.95,flash)*.5);
  }
  const message='For you',shown=Math.min(message.length,Math.max(0,Math.floor((time-12.1)/.25)));
  const textRow=Math.min(rows-3,Math.floor(this.project(0,-5.65,0)[1])),textCol=Math.floor((cols-(message.length*2-1))/2);
  if(time>12.1){
   // Reserve a quiet line for the inscription; stars cannot overprint its letters.
   for(let r=textRow-1;r<=textRow+1;r++)for(let c=textCol-1;c<=textCol+message.length*2;c++)glyph[r*cols+c]=0;
   for(let i=0;i<shown;i++)if(message[i]!==' '){const cell=textRow*cols+textCol+i*2;glyph[cell]=INK.indexOf(message[i])+1;color[cell]=this.colorId(197,195,184);}
  }
  ctx.fillStyle='#000';ctx.fillRect(0,0,this.width,this.height);
  let count=0,drawn=0,lastColor=-1;
  for(let cell=0;cell<glyph.length;cell++)if(glyph[cell]){
   if(color[cell]!==lastColor){lastColor=color[cell];ctx.fillStyle=this.colors[lastColor];}
   this.draw(INK[glyph[cell]-1],cell%cols,Math.floor(cell/cols));drawn++;if(depth[cell]>-Infinity)count++;
  }
  this.canvas.dataset.cells=String(count);this.canvas.dataset.drawn=String(drawn);this.canvas.dataset.grid=`${cols}x${rows}`;this.canvas.dataset.font=`${this.fontSize}px`;this.canvas.dataset.dedication=message.slice(0,shown);
 }
 draw(char,col,row){this.context.fillText(char,this.offsetX+(col+.5)*this.cellW,this.offsetY+(row+.5)*this.cellH);}
}
