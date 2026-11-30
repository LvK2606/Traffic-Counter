export type Point={x:number;y:number};
export const kinds=['line','main','branch','include','exclude','merge','split'] as const;
export type Kind=typeof kinds[number];
export type Shape={id:string;kind:Kind;name:string;points:Point[];direction:string};
export type Profile={version:1;camera:string;shapes:Shape[]};
export const labels:Record<Kind,string>={line:'Vạch đếm',main:'Đường chính',branch:'Đường nhánh',include:'Vùng khảo sát',exclude:'Vùng loại trừ',merge:'Vùng nhập làn',split:'Vùng tách làn'};
export const colors:Record<Kind,string>={line:'#facc15',main:'#38bdf8',branch:'#c084fc',include:'#34d399',exclude:'#f87171',merge:'#fb923c',split:'#a3e635'};
export const classes=['CAR','LGV','OGV1','OGV2','BUS','Xe máy','Xe đạp'] as const;
export function normalized(x:number,y:number,width:number,height:number):Point {if(width<=0||height<=0)throw Error('Khung hình chưa sẵn sàng');return {x:Math.max(0,Math.min(1,x/width)),y:Math.max(0,Math.min(1,y/height))};}
export function validShape(s:Shape):boolean {
 if(!s||typeof s.id!=='string'||!s.id||typeof s.name!=='string'||!s.name.trim()||typeof s.direction!=='string'||!kinds.includes(s.kind)||!Array.isArray(s.points)||s.points.length>200) return false;
 if(s.points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1))return false;
 if(s.kind==='line')return s.points.length===2&&Math.hypot(s.points[0].x-s.points[1].x,s.points[0].y-s.points[1].y)>0.001&&s.direction.trim().length>0;
 if(s.points.length<3)return false;
 let area=0;for(let i=0;i<s.points.length;i++){const a=s.points[i],b=s.points[(i+1)%s.points.length];area+=a.x*b.y-b.x*a.y;}return Math.abs(area)>0.00001;
}
export function parseProfile(raw:unknown):Profile {
 const p=raw as Profile;
 if(!p||p.version!==1||typeof p.camera!=='string'||!p.camera.trim()||!Array.isArray(p.shapes)||p.shapes.length>100||!p.shapes.every(validShape)||new Set(p.shapes.map(s=>s.id)).size!==p.shapes.length)throw Error('Cấu hình camera không hợp lệ');
 return {version:1,camera:p.camera.trim(),shapes:p.shapes.map(s=>({id:s.id,kind:s.kind,name:s.name,direction:s.direction,points:s.points.map(q=>({x:q.x,y:q.y}))}))};
}
// Treat overlay timestamps as civil camera time, independent of browser timezone.
export function civil(s:string):number {if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s))throw Error('Ngày giờ không hợp lệ');const canonical=s.length===16?s+':00':s;const ms=Date.parse(canonical+'Z');if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,19)!==canonical)throw Error('Ngày giờ không hợp lệ');return ms;}
export function cameraTime(anchor:string,seconds:number,factor:number):string {if(!Number.isFinite(factor)||factor<=0||!Number.isFinite(seconds)||seconds<0)throw Error('Tốc độ hoặc thời gian không hợp lệ');return new Date(civil(anchor)+seconds*factor*1000).toISOString().slice(0,19).replace('T',' ');}
export function surveyRange(anchor:string,start:string,end:string,factor:number,duration:number){if(!Number.isFinite(factor)||factor<=0||!Number.isFinite(duration)||duration<=0)throw Error('Video hoặc hệ số chưa hợp lệ');const a=civil(anchor);const from=(civil(start)-a)/1000/factor;const to=(civil(end)-a)/1000/factor;if(from<0||to>duration+0.000001||to<=from)throw Error('Khoảng khảo sát phải nằm trong video và kết thúc sau bắt đầu');return {from,to:Math.min(to,duration)};}
export function formatTime(s:number):string {if(!Number.isFinite(s)||s<0)return '—';const n=Math.floor(s*1000);const hh=Math.floor(n/3600000);const mm=Math.floor(n/60000)%60;const ss=Math.floor(n/1000)%60;return [hh,mm,ss].map(x=>String(x).padStart(2,'0')).join(':')+'.'+String(n%1000).padStart(3,'0');}
