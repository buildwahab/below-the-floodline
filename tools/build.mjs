import { build } from 'esbuild';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const dev=process.argv.includes('--dev');
const result=await build({
  absWorkingDir:root, entryPoints:['src/main.js'], bundle:true, write:false,
  target:['es2020'], platform:'browser', format:'iife', charset:'utf8',
  loader:{'.webp':'dataurl','.png':'dataurl','.jpg':'dataurl','.glsl':'text','.bin':'binary'},
  minify:!dev, legalComments:'inline',define:{__DEV__:JSON.stringify(dev)}
});
const html=await readFile(join(root,'src/index.html'),'utf8');
const css=await readFile(join(root,'src/style.css'),'utf8');
const license=await readFile(join(root,'node_modules/three/LICENSE'),'utf8');
const cover=await readFile(join(root,'art/cover.webp'));
const out=html.replace('<!-- COVER -->','data:image/webp;base64,'+cover.toString('base64')).replace('/* STYLE */',()=>css).replace('/* GAME */',()=>'/*!\n'+license+'*/\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
await mkdir(join(root,'dist'),{recursive:true});
await writeFile(join(root,'dist/.built'),out);
await rename(join(root,'dist/.built'),join(root,'dist/index.html'));
console.log('Built standalone dist/index.html',Buffer.byteLength(out),'bytes');
