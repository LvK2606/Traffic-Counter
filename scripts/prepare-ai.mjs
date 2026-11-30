import {mkdir,copyFile,readdir} from 'node:fs/promises';
const src='node_modules/onnxruntime-web/dist',dest='public/ort';
await mkdir(dest,{recursive:true});
for(const name of await readdir(src))if(/^ort-wasm.*\.(wasm|mjs)$/.test(name))await copyFile(src+'/'+name,dest+'/'+name);
