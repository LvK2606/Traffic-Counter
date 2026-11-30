import {civil,validShape,type Shape,type Point} from './core';
import type {trackVehicles,Crossing} from './tracking';
type Tracking=ReturnType<typeof trackVehicles>;
export type RuleConfig={anchor:string;factor:number;start:string;end:string;range:{from:number;to:number};width:number;height:number;flip:boolean;splitDirection:'A'|'B';zones:Shape[];complete:boolean};
type Sample={time:number;p:Point;classId:number;score:number};
type Transition={kind:'merge'|'split';fromTime:number;toTime:number;time:number;zoneIds:string[];classId:number;score:number};
export type Decision={trackId:number;status:'counted'|'excluded'|'review';reason:string;direction:'A'|'B'|null;time:number|null;surveyTime:string|null;source:'line'|'split'|'route';crossing:Crossing|null;transitions:Transition[];classId:number|null};
const EPS=1e-8, GAP=.6;
export function inside(p:Point,polygon:Point[]){let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[j],b=polygon[i];const cross=(p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x);if(Math.abs(cross)<EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS)return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;}
export function applyTrafficRules(tracking:Tracking,c:RuleConfig){
 const anchor=civil(c.anchor),start=civil(c.start),end=civil(c.end);
 if(![c.factor,c.width,c.height,c.range.from,c.range.to].every(Number.isFinite)||c.factor<=0||c.width<=0||c.height<=0||c.range.from<0||c.range.to<=c.range.from||end<=start)throw Error('Thời gian/kích thước không hợp lệ');
 const from=(start-anchor)/1000/c.factor,to=(end-anchor)/1000/c.factor;
 if(from<c.range.from-EPS||to>c.range.to+EPS)throw Error('Khoảng khảo sát vượt phạm vi bằng chứng AI');
 if(!c.zones.every(validShape)||new Set(c.zones.map(z=>z.id)).size!==c.zones.length)throw Error('Vùng khảo sát không hợp lệ');
 for(const k of ['main','branch','merge','split'])if(!c.zones.some(z=>z.kind===k))throw Error('Cần vẽ đủ đường chính, đường nhánh, vùng nhập làn và vùng tách làn');
 const zones=c.zones.filter(z=>z.kind!=='line'),paths=new Map<number,Sample[]>(),crossings=new Map<number,Crossing>();
 const has=(p:Point,kind:string)=>zones.some(z=>z.kind===kind&&inside(p,z.points));
 const includes=zones.some(z=>z.kind==='include');
 for(const f of tracking.frameTracks)for(const t of f.tracks){const p={x:(t.box.x+t.box.w/2)/c.width,y:(t.box.y+t.box.h)/c.height};const s={time:f.time,p,classId:t.box.classId,score:t.box.score};const list=paths.get(t.id);if(list)list.push(s);else paths.set(t.id,[s]);}
 for(const e of tracking.events)if(!crossings.has(e.trackId))crossings.set(e.trackId,e);
 const decisions:Decision[]=[];
 const inTime=(t:number)=>t>=from-EPS&&t<to-EPS;
 const stamp=(t:number)=>new Date(anchor+t*c.factor*1000).toISOString().slice(0,23).replace('T',' ');
 for(const [id,path] of paths){
  const crossing=crossings.get(id)??null,transitions:Transition[]=[];
  let stable:'main'|'branch'|null=null,stableSample:Sample|null=null,pending:'main'|'branch'|null=null,pendingCount=0,gateHits=new Set<string>(),touched=false,ambiguous=false,broken=false;
  let prev:Sample|null=null;
  for(const s of path){
   if(prev&&s.time-prev.time>GAP+EPS){stable=null;stableSample=null;pending=null;pendingCount=0;gateHits.clear();broken=true;}
   prev=s;
   const hits=zones.filter(z=>(z.kind==='merge'||z.kind==='split')&&inside(s.p,z.points));if(hits.length)touched=true;
   for(const z of hits)gateHits.add(z.id);
   const m=has(s.p,'main'),b=has(s.p,'branch');
   if(m&&b){if(hits.length)ambiguous=true;pending=null;pendingCount=0;continue;}
   const current=m?'main':b?'branch':null;
   if(!current){pending=null;pendingCount=0;continue;}
   if(current===stable){stableSample=s;pending=null;pendingCount=0;if(!hits.length)gateHits.clear();continue;}
   if(current===pending)pendingCount++;else{pending=current;pendingCount=1;}
   if(pendingCount<2)continue;
   if(stable&&stableSample){
    const kind=stable==='branch'?'merge':'split';
    const ids=zones.filter(z=>z.kind===kind&&gateHits.has(z.id)).map(z=>z.id);
    const opposite=zones.some(z=>z.kind!==kind&&(z.kind==='merge'||z.kind==='split')&&gateHits.has(z.id));
    if(ids.length&&!opposite){transitions.push({kind,fromTime:stableSample.time,toTime:s.time,time:(stableSample.time+s.time)/2,zoneIds:ids,classId:s.classId,score:s.score});}else ambiguous=true;
   }
   stable=current;stableSample=s;pending=null;pendingCount=0;gateHits.clear();
  }
  const merges=transitions.filter(t=>t.kind==='merge'),splits=transitions.filter(t=>t.kind==='split');
  const split=splits[0];
  const source=crossing?'line':split?'split':'route';
  const time=crossing?.time??split?.time??merges[0]?.time??null;
  const point=crossing?.point??(split?path.find(s=>s.time===split.toTime)?.p:undefined);
  const direction=crossing?(c.flip?(crossing.direction==='A'?'B':'A'):crossing.direction):split?c.splitDirection:null;
  if(!crossing&&!split&&!merges.length&&!touched&&!ambiguous)continue;
  let status:Decision['status']='counted',reason='line-crossing';
  if(time!==null&&!inTime(time)){status='excluded';reason='outside-survey';}
  else if(merges.length&&splits.length){status='review';reason='conflicting-route';}
  else if(merges.length){status='excluded';reason='branch-to-main';}
  else if(ambiguous||broken||(touched&&!split)){status='review';reason='unresolved-route';}
  else if(!crossing&&!split){status='review';reason='no-confirmed-event';}
  else if(!c.complete){status='review';reason='partial-evidence';}
  else if(split&&!crossing&&(!inTime(split.fromTime)||!inTime(split.toTime))){status='review';reason='split-time-boundary';}
  else if(point&&(has(point,'exclude')||(includes&&!has(point,'include')))){status='excluded';reason='outside-count-zone';}
  else if(split&&!crossing){reason='main-to-branch';}
  else if(split&&crossing){reason='line-and-split-once';}
  decisions.push({trackId:id,status,reason,direction,time,surveyTime:time===null?null:stamp(time),source,crossing,transitions,classId:crossing?.classId??split?.classId??merges[0]?.classId??null});
 }
 decisions.sort((a,b)=>(a.time??Infinity)-(b.time??Infinity)||a.trackId-b.trackId);
 const counted=decisions.filter(d=>d.status==='counted');
 return {verified:false,from,to,decisions,A:counted.filter(d=>d.direction==='A').length,B:counted.filter(d=>d.direction==='B').length,excluded:decisions.filter(d=>d.status==='excluded').length,review:decisions.filter(d=>d.status==='review').length};
}
