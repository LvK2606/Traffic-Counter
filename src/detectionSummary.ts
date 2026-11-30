import {vehicleLabels} from './detector';
export type SummaryFrame={time:number;boxes:{classId:number;score:number;x:number;y:number;w:number;h:number}[];ms:number;backend:string};
export function summarize(frames:SummaryFrame[]){
 const rows=Object.entries(vehicleLabels).map(([id,label])=>({id:Number(id),label,count:0}));let total=0,confidence=0,empty=0,inferenceMs=0,overlapPairs=0,repeated=0;
 const backends=new Set<string>();let prev:SummaryFrame|undefined;
 for(const f of frames){inferenceMs+=f.ms;backends.add(f.backend);if(!f.boxes.length)empty++;
 if(prev&&f.boxes.length&&JSON.stringify(prev.boxes)===JSON.stringify(f.boxes))repeated++;prev=f;
 for(let i=0;i<f.boxes.length;i++){const b=f.boxes[i];total++;confidence+=b.score;const r=rows.find(x=>x.id===b.classId);if(r)r.count++;
 for(let j=0;j<i;j++){const a=f.boxes[j];if(a.classId===b.classId)continue;const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));if(w*h/(a.w*a.h+b.w*b.h-w*h||1)>.8)overlapPairs++;}
 }}
 return {samples:frames.length,total,meanConfidence:total?confidence/total:null,empty,inferenceMs,rows,backends:[...backends],overlapPairs,repeated};
}
export function parseEvidence(value:unknown){
 if(!value||typeof value!=='object')throw Error('JSON không hợp lệ');
 const d=value as {schema:number;model:string;filename:string;complete:boolean;frames:SummaryFrame[];anchor:string;factor:number;range:{from:number;to:number}};
 if(![1,2].includes(d.schema)||d.model!=='YOLOX-S COCO'||typeof d.filename!=='string'||typeof d.complete!=='boolean'||!Array.isArray(d.frames)||!d.frames.length||d.frames.length>50000||!d.range||!Number.isFinite(d.range.from)||!Number.isFinite(d.range.to)||d.range.to<=d.range.from||typeof d.anchor!=='string'||!Number.isFinite(d.factor)||d.factor<=0)throw Error('Bằng chứng không đúng định dạng');
 for(const f of d.frames){if(!f||!Number.isFinite(f.time)||!Number.isFinite(f.ms)||f.ms<0||typeof f.backend!=='string'||!Array.isArray(f.boxes)||f.boxes.length>10000)throw Error('Khung hình không hợp lệ');for(const b of f.boxes){if(!b||!(b.classId in vehicleLabels)||![b.x,b.y,b.w,b.h,b.score].every(Number.isFinite)||b.w<=0||b.h<=0||b.score<0||b.score>1.001)throw Error('Bounding box không hợp lệ');}}
 return d;
}
