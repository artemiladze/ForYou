import {mkdir,copyFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
// A fixed allowlist keeps reference media, QA captures and local tools private.
const output=resolve('dist');
if(output!==resolve(process.cwd(),'dist'))throw new Error('Invalid output directory');
await rm(output,{recursive:true,force:true});
const files=['index.html','style.css','.nojekyll','src/main.js','src/geometry.js','src/renderer.js','assets/terminal-mono.ttf','assets/TERMINAL-FONT-LICENSE.txt'];
for(const file of files){
 const target=resolve(output,file);
 await mkdir(resolve(target,'..'),{recursive:true});
 await copyFile(file,target);
}
console.log('Production site ready in dist/ (8 allowlisted files).');
