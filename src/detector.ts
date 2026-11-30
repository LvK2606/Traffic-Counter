export const MODEL_URL='https://huggingface.co/Heliosoph/yolox-onnx/resolve/main/yolox_s.onnx';
export const MODEL_HASH='c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063';
export const SIZE=640;
export const vehicleLabels:Record<number,string>={1:'Xe đạp',2:'Ô tô (COCO)',3:'Xe máy',5:'Bus (COCO)',7:'Truck (COCO)'};
export type Box={x:number;y:number;w:number;h:number;label:string;score:number;classId:number};
export type Crop={x:number;y:number;w:number;h:number};
export function overlap(a:Box,b:Box){const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return w*h/(a.w*a.h+b.w*b.h-w*h||1);}
export function suppress(boxes:Box[],threshold=.5){const kept:Box[]=[];for(const b of boxes.sort((a,b)=>b.score-a.score)){if(!kept.some(a=>a.classId===b.classId&&overlap(a,b)>threshold))kept.push(b);}return kept;}
export function crops(w:number,h:number,tiled:boolean):Crop[]{const full={x:0,y:0,w,h};if(!tiled)return[full];const cw=Math.ceil(w*.60),ch=Math.ceil(h*.60);return[full,...[0,h-ch].flatMap(y=>[0,w-cw].map(x=>({x,y,w:cw,h:ch})))];}
export function decode(data:ArrayLike<number>,crop:Crop,threshold:number):Box[]{
 if(data.length!==8400*85)throw Error('YOLOX output không đúng 8400 × 85');
 const scale=Math.min(SIZE/crop.w,SIZE/crop.h),out:Box[]=[];let row=0;
 for(const stride of [8,16,32])for(let gy=0;gy<SIZE/stride;gy++)for(let gx=0;gx<SIZE/stride;gx++,row++){
  const i=row*85,obj=data[i+4];if(!Number.isFinite(obj)||obj<threshold)continue;
  let cls=0;for(let j=1;j<80;j++)if(data[i+5+j]>data[i+5+cls])cls=j;
  const score=obj*data[i+5+cls];if(!vehicleLabels[cls]||!Number.isFinite(score)||score<threshold||score>1.001)continue;
  const cx=(data[i]+gx)*stride/scale,cy=(data[i+1]+gy)*stride/scale,bw=Math.exp(data[i+2])*stride/scale,bh=Math.exp(data[i+3])*stride/scale;
  const x1=Math.max(0,cx-bw/2),y1=Math.max(0,cy-bh/2),x2=Math.min(crop.w,cx+bw/2),y2=Math.min(crop.h,cy+bh/2);
  if([x1,y1,x2,y2].every(Number.isFinite)&&x2>x1&&y2>y1)out.push({x:x1+crop.x,y:y1+crop.y,w:x2-x1,h:y2-y1,label:vehicleLabels[cls],classId:cls,score});
 }
 return suppress(out);
}
