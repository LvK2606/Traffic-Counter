import * as ort from 'onnxruntime-web/webgpu';
import {MODEL_URL,MODEL_HASH,SIZE,crops,decode,suppress,type Box} from './detector';
const scope=self as unknown as {onmessage:((e:MessageEvent)=>void)|null;postMessage:(x:unknown)=>void};
ort.env.wasm.wasmPaths=new URL('/ort/',self.location.origin).href;
ort.env.wasm.numThreads=1;
let session:ort.InferenceSession|null=null,weights:ArrayBuffer|null=null,backend='';let busy=false;
const canvas=new OffscreenCanvas(SIZE,SIZE),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
async function init(model:ArrayBuffer|undefined,preferred:string){
 if(session)await session.release();session=null;
 if(!model){const response=await fetch(MODEL_URL,{credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Không tải được model: HTTP '+response.status);model=await response.arrayBuffer();}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',model)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==MODEL_HASH)throw Error('SHA-256 model không khớp; không thực thi.');
 weights=model;
 if(preferred!=='wasm'&&'gpu' in navigator){try{session=await ort.InferenceSession.create(weights,{executionProviders:['webgpu']});backend='webgpu';}catch{/* fallback */}}
 if(!session){session=await ort.InferenceSession.create(weights,{executionProviders:['wasm']});backend='wasm';}
 return backend;
}
async function detect(bitmap:ImageBitmap,threshold:number,tiled:boolean){
 if(!session||!weights)throw Error('Model chưa sẵn sàng');
 const boxes:Box[]=[];
 for(const crop of crops(bitmap.width,bitmap.height,tiled)){
  const ratio=Math.min(SIZE/crop.w,SIZE/crop.h);
  ctx.fillStyle='rgb(114,114,114)';ctx.fillRect(0,0,SIZE,SIZE);
  ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,0,0,Math.floor(crop.w*ratio),Math.floor(crop.h*ratio));
  const rgba=ctx.getImageData(0,0,SIZE,SIZE).data,n=SIZE*SIZE,input=new Float32Array(n*3);
  // Official OpenCV demo uses BGR, raw 0..255 and upper-left letterbox.
  for(let p=0;p<n;p++){input[p]=rgba[4*p+2];input[n+p]=rgba[4*p+1];input[2*n+p]=rgba[4*p];}
  const tensor=new ort.Tensor('float32',input,[1,3,SIZE,SIZE]);
  let outputs:ort.InferenceSession.ReturnType;
  try{try{outputs=await session.run({[session.inputNames[0]]:tensor});}catch(e){if(backend!=='webgpu')throw e;await session.release();session=await ort.InferenceSession.create(weights,{executionProviders:['wasm']});backend='wasm';outputs=await session.run({[session.inputNames[0]]:tensor});}
   try{const output=outputs[session.outputNames[0]];if(output.dims.join(',')!=='1,8400,85'||output.type!=='float32')throw Error('Model output không tương thích');boxes.push(...decode(output.data as Float32Array,crop,threshold));}finally{Object.values(outputs).forEach(t=>t.dispose());}
  }finally{tensor.dispose();}
 }
 return suppress(boxes);
}
scope.onmessage=async(e)=>{const m=e.data;if(busy){m.bitmap?.close();scope.postMessage({id:m.id,error:'Worker đang bận'});return;}busy=true;try{if(m.type==='init'){await init(m.model,m.preferred);scope.postMessage({id:m.id,backend});}else if(m.type==='frame'){const started=performance.now();const boxes=await detect(m.bitmap,m.threshold,m.tiled);scope.postMessage({id:m.id,boxes,backend,ms:performance.now()-started});}else throw Error('Lệnh không hợp lệ');}catch(e){scope.postMessage({id:m.id,error:(e as Error).message});}finally{m.bitmap?.close();busy=false;}};
