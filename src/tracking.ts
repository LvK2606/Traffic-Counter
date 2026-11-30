import {type Shape,type Point,validShape} from './core';
import type {SummaryFrame} from './detectionSummary';
type Box=SummaryFrame['boxes'][number];
export type TrackingFrame=SummaryFrame&{width?:number;height?:number};
export type Crossing={trackId:number;lineId:string;lineName:string;direction:'A'|'B';time:number;fromTime:number;toTime:number;point:Point;classId:number;score:number;gap:number};
type Seen={p:Point;time:number;side:number};
type Track={id:number;box:Box;t:number;vx:number;vy:number;hits:number;votes:Map<number,number>;sides:Map<string,Seen>;counted:Set<string>};
const center=(b:Box)=>({x:b.x+b.w/2,y:b.y+b.h/2});
const foot=(b:Box,w:number,h:number)=>({x:(b.x+b.w/2)/w,y:(b.y+b.h)/h});
function iou(a:Box,b:Box){const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return w*h/(a.w*a.h+b.w*b.h-w*h||1);}
export function deduplicate(boxes:Box[]){const kept:Box[]=[];for(const b of [...boxes].sort((a,b)=>b.score-a.score)){if(!kept.some(a=>iou(a,b)>(a.classId===b.classId?.65:.85)))kept.push(b);}return kept;}
// Rectangular minimum-cost assignment; dummy columns allow unmatched tracks.
function assign(cost:number[][],n:number){const m=cost.length;if(!m||!n)return [] as [number,number][];const cols=n+m,u=Array(m+1).fill(0),v=Array(cols+1).fill(0),p=Array(cols+1).fill(0),way=Array(cols+1).fill(0);
 for(let i=1;i<=m;i++){p[0]=i;let j0=0;const min=Array(cols+1).fill(Infinity),used=Array(cols+1).fill(false);do{used[j0]=true;const i0=p[j0];let delta=Infinity,j1=0;for(let j=1;j<=cols;j++)if(!used[j]){const c=(j<=n?cost[i0-1][j-1]:.96)-u[i0]-v[j];if(c<min[j]){min[j]=c;way[j]=j0;}if(min[j]<delta){delta=min[j];j1=j;}}for(let j=0;j<=cols;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;j0=j1;}while(p[j0]);do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0);}
 const pairs:[number,number][]=[];for(let j=1;j<=n;j++)if(p[j]&&cost[p[j]-1][j-1]<.96)pairs.push([p[j]-1,j-1]);return pairs;
}
function association(t:Track,b:Box,time:number){const dt=time-t.t,pred={...t.box,x:t.box.x+t.vx*dt,y:t.box.y+t.vy*dt};const a=center(pred),c=center(b);const dist=Math.hypot(a.x-c.x,a.y-c.y)/Math.max(6,Math.hypot(pred.w,pred.h));const overlap=iou(pred,b);const ratio=Math.max(b.w/pred.w,pred.w/b.w,b.h/pred.h,pred.h/b.h);if(ratio>2.8||(overlap<.02&&dist>.72))return 10;return .55*(1-overlap)+.35*Math.min(1,dist)+.07*(b.classId!==t.box.classId?1:0);}
function side(p:Point,a:Point,b:Point){return ((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y);}
function intersection(old:Seen,p:Point,time:number,a:Point,b:Point){const s0=side(old.p,a,b),s1=side(p,a,b),f=s0/(s0-s1);if(!Number.isFinite(f)||f<0||f>1)return null;const q={x:old.p.x+f*(p.x-old.p.x),y:old.p.y+f*(p.y-old.p.y)};const z=((q.x-a.x)*(b.x-a.x)+(q.y-a.y)*(b.y-a.y))/((b.x-a.x)**2+(b.y-a.y)**2);return z>=0&&z<=1?{point:q,time:old.time+f*(time-old.time)}:null;}
export function trackVehicles(frames:TrackingFrame[],line:Shape,width:number,height:number,options={high:.3,low:.1,maxGap:.6,deadband:.002,minHits:2}){
 if(!validShape(line)||line.kind!=='line'||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Cần vạch đếm hợp lệ và kích thước video gốc');
 const {high,low,maxGap,deadband,minHits}=options;if(![high,low,maxGap,deadband,minHits].every(Number.isFinite)||low<0||high<low||high>1||maxGap<=0||deadband<0||minHits<2)throw Error('Tham số tracking không hợp lệ');
 if(!frames.length)throw Error('Không có dữ liệu');const [a,b]=line.points;let active:Track[]=[],nextId=1,previous=-Infinity,duplicates=0,gaps=0,repeated=0,expired=0;const events:Crossing[]=[];const frameTracks:{time:number;tracks:{id:number;box:Box}[]}[]=[];
 function observe(t:Track,time:number){const p=foot(t.box,width,height),s=side(p,a,b);if(Math.abs(s)<=deadband)return;const sign=Math.sign(s),old=t.sides.get(line.id);if(old&&old.side!==sign&&!t.counted.has(line.id)&&t.hits>=minHits&&time-old.time<=maxGap){const cross=intersection(old,p,time,a,b);if(cross){const classId=[...t.votes].sort((x,y)=>y[1]-x[1])[0][0];events.push({trackId:t.id,lineId:line.id,lineName:line.name,direction:sign>0?'A':'B',...cross,fromTime:old.time,toTime:time,classId,score:t.box.score,gap:time-old.time});t.counted.add(line.id);}}t.sides.set(line.id,{p,time,side:sign});}
 for(const f of frames){if(!Number.isFinite(f.time)||f.time<0||f.time<previous)throw Error('Thời gian mẫu không tăng');if((f.width!==undefined&&f.width!==width)||(f.height!==undefined&&f.height!==height))throw Error('Kích thước khung không đồng nhất');if(f.time===previous){repeated++;continue;}if(f.time-previous>maxGap&&previous!==-Infinity)gaps++;previous=f.time;
 const before=active.length;active=active.filter(t=>f.time-t.t<=maxGap+1e-9);expired+=before-active.length;
 const boxes=deduplicate(f.boxes.filter(x=>x.score>=low));duplicates+=f.boxes.filter(x=>x.score>=low).length-boxes.length;const used=new Set<number>(),matched=new Set<number>();
 function pass(indices:number[],tracks:Track[]){const pairs=assign(tracks.map(t=>indices.map(i=>association(t,boxes[i],f.time))),indices.length);for(const [ti,di] of pairs){const t=tracks[ti],i=indices[di],box=boxes[i],dt=f.time-t.t;const x=center(t.box),y=center(box);if(dt>0){const alpha=t.hits===1?1:.65;t.vx=alpha*(y.x-x.x)/dt+(1-alpha)*t.vx;t.vy=alpha*(y.y-x.y)/dt+(1-alpha)*t.vy;}t.box=box;t.t=f.time;t.hits++;t.votes.set(box.classId,(t.votes.get(box.classId)||0)+box.score);observe(t,f.time);used.add(i);matched.add(t.id);}}
 const hi=boxes.map((_,i)=>i).filter(i=>boxes[i].score>=high),lo=boxes.map((_,i)=>i).filter(i=>boxes[i].score<high);
 pass(hi,active);pass(lo,active.filter(t=>!matched.has(t.id)&&t.hits>=2));
 for(const i of hi)if(!used.has(i)){const box=boxes[i],t:Track={id:nextId++,box,t:f.time,vx:0,vy:0,hits:1,votes:new Map([[box.classId,box.score]]),sides:new Map(),counted:new Set()};observe(t,f.time);active.push(t);matched.add(t.id);}
 frameTracks.push({time:f.time,tracks:active.filter(t=>matched.has(t.id)).map(t=>({id:t.id,box:t.box}))});
 }
 return {events:events.sort((a,b)=>a.time-b.time),A:events.filter(e=>e.direction==='A').length,B:events.filter(e=>e.direction==='B').length,tracksCreated:nextId-1,duplicates,gaps,repeated,expired,frameTracks};
}
