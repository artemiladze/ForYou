import test from 'node:test';
import assert from 'node:assert/strict';
import {createBouquet} from '../src/geometry.js';
import {GardenRenderer} from '../src/renderer.js';
globalThis.devicePixelRatio=1;
const geometry=createBouquet();
function fixture(width,height){
 const draws=[];
 const context={setTransform(){},fillRect(){draws.length=0;},fillText(char,x,y){draws.push({char,x,y});}};
 const canvas={dataset:{},getContext:()=>context,getBoundingClientRect:()=>({width,height})};
 return {renderer:new GardenRenderer(canvas,geometry),canvas,draws};
}
test('geometry is finite and has seven procedural flowers',()=>{
 assert.equal(geometry.flowerCount,7);assert.ok(geometry.data.length>0);
 assert.ok(geometry.data.every(Number.isFinite));
 assert.equal(geometry.groups.filter(g=>g.kind==='petal').length,42);
});
for(const [width,height] of [[320,568],[390,844],[576,680],[844,390],[1280,800]]){
 test(`one printable ASCII glyph per fixed cell at ${width}x${height}`,()=>{
  const {renderer:r,draws}=fixture(width,height);
  for(const time of [0,.5,2,3.5,6,9,12,13.65,15,18.1,21.4,24.7,28.15,90]){
   r.render(time,[.12,-.04]);const occupied=new Set();
   for(const {char,x,y} of draws){
    assert.match(char,/^[\x21-\x7e✦✧]$/);assert.ok(x>=0&&x<width&&y>=0&&y<height);
    const col=(x-r.offsetX)/r.cellW-.5,row=(y-r.offsetY)/r.cellH-.5;
    assert.ok(Math.abs(col-Math.round(col))<1e-7);assert.ok(Math.abs(row-Math.round(row))<1e-7);
    const cell=`${Math.round(col)},${Math.round(row)}`;
    assert.ok(!occupied.has(cell),`overprinted cell ${cell} at ${time}s`);occupied.add(cell);
   }
  }
 });
}
test('reference sequence grows, blooms, types a dedication, and never loops',()=>{
 const {renderer:r,canvas}=fixture(576,680);
 r.render(0);assert.equal(canvas.dataset.cells,'0');
 r.render(.5);const stem=Number(canvas.dataset.cells);assert.ok(stem>0);
 r.render(3.5);const closed=Number(canvas.dataset.cells);assert.ok(closed>stem);
 r.render(12);assert.ok(Number(canvas.dataset.cells)>closed);assert.equal(canvas.dataset.dedication,'');
 r.render(12.9);assert.equal(canvas.dataset.dedication,'For');
 r.render(15);assert.equal(canvas.dataset.dedication,'For you');
 r.render(90);assert.equal(canvas.dataset.dedication,'For you');
});

test('dedication remains screen-fixed throughout the 3D turn',()=>{
 const {renderer:r,draws}=fixture(390,844);
 let expected;
 for(const time of [14.65,18.1,21.4,24.7,28.15,60]){
  r.render(time);
  const letters=draws.filter(d=>'Fyu'.includes(d.char));
  assert.equal(letters.length,3);
  if(expected)assert.deepEqual(letters,expected);else expected=structuredClone(letters);
 }
});

test('background lights vary independently and continue after the turn',()=>{
 const {renderer:r}=fixture(390,844);
 r.render(32);
 const first=Array.from(r.color),background=Array.from(r.depth, (d,i)=>d===-Infinity&&r.glyph[i]?i:-1).filter(i=>i>=0);
 r.render(33);
 let brighter=0,dimmer=0;
 const brightness=id=>r.colors[id].match(/\d+/g).map(Number).reduce((a,b)=>a+b,0);
 for(const i of background){
  if(r.depth[i]!==-Infinity||!r.glyph[i])continue;
  const delta=brightness(r.color[i])-brightness(first[i]);
  if(delta>0)brighter++;if(delta<0)dimmer++;
 }
 assert.ok(brighter>5&&dimmer>5,`${brighter} brightening, ${dimmer} fading`);
});
