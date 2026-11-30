import {useState,useMemo} from 'react';
import {civil,type Shape} from './core';
import type {trackVehicles} from './tracking';
import {applyTrafficRules,type RuleConfig} from './trafficRules';
type Tracking=ReturnType<typeof trackVehicles>;
type Meta={anchor:string;factor:number;range:{from:number;to:number}};
const labels:Record<string,string>={'line-crossing':'Qua vạch','main-to-branch':'Tách làn','line-and-split-once':'Qua vạch và tách làn (chỉ 1 lần)','branch-to-main':'Nhập làn','outside-survey':'Ngoài giờ khảo sát','conflicting-route':'Quỹ đạo mâu thuẫn','unresolved-route':'Chưa rõ quỹ đạo','no-confirmed-event':'Chưa xác định sự kiện','partial-evidence':'Bằng chứng một phần','split-time-boundary':'Tách làn sát ranh giới thời gian','outside-count-zone':'Ngoài vùng tính'};
function localStamp(anchor:string,t:number,factor:number){try{return new Date(civil(anchor)+Math.round(t*factor)*1000).toISOString().slice(0,19);}catch{return '';}}
export default function TrafficRulesPanel({tracking,zones,line,meta,width,height,filename,flip,complete}:{tracking:Tracking;zones:Shape[];line:Shape;meta:Meta|null;width:number;height:number;filename:string;flip:boolean;complete:boolean}){
 const [anchor,setAnchor]=useState(meta?.anchor??''),[start,setStart]=useState(meta?localStamp(meta.anchor,meta.range.from,meta.factor):''),[end,setEnd]=useState(meta?localStamp(meta.anchor,meta.range.to,meta.factor):''),[split,setSplit]=useState<'A'|'B'|''>(''),[confirmed,setConfirmed]=useState(false),[page,setPage]=useState(0),[filter,setFilter]=useState('all');
 const config=useMemo<RuleConfig|null>(()=>meta&&split?{anchor,factor:meta.factor,start,end,range:meta.range,width,height,flip,splitDirection:split,zones,complete}:null,[anchor,start,end,split,zones,width,height,flip,complete,meta]);
 const report=useMemo(()=>{if(!confirmed||!config)return null;try{return {data:applyTrafficRules(tracking,config),error:''};}catch(e){return {data:null,error:(e as Error).message};}},[confirmed,config,tracking]);
 const invalidate=()=>{setConfirmed(false);setPage(0);};
 const data=report?.data,rows=data?.decisions.filter(d=>filter==='all'||d.status===filter)??[];
 function download(){if(!data||!config)return;const u=URL.createObjectURL(new Blob([JSON.stringify({schema:1,phase:4,filename,line,config,algorithm:'observed zone transitions; experimental',...data},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='traffic-rules-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 return <section aria-label="Phase 4 traffic rules" style={{marginTop:24}}><div className="panelhead"><strong>08 / Quy tắc giao thông (Phase 4 thử nghiệm)</strong></div>
 <p className="hint">Vẽ vùng đường chính, đường nhánh, nhập làn, tách làn trong cấu hình camera. Chọn hướng cho xe tách làn không qua vạch. Chân box phải xuất hiện ít nhất 2 mẫu liên tiếp trong mỗi vùng đường; không suy đoán đường đi qua khoảng mất mẫu dài. Một ID chỉ tính một lần. Kết quả cần kiểm tra với video thật.</p>
 <p>{(['main','branch','merge','split','include','exclude'] as const).map(k=>k+': '+zones.filter(z=>z.kind===k).length).join(' · ')}</p>
 <svg viewBox={'0 0 '+width+' '+height} style={{width:'100%',maxHeight:240,background:'#152332'}} aria-label="Sơ đồ vùng giao thông">{zones.filter(z=>z.kind!=='line').map(z=><g key={z.id}><polygon points={z.points.map(p=>p.x*width+','+p.y*height).join(' ')} fill={{main:'#38bdf8',branch:'#c084fc',merge:'#fb923c',split:'#a3e635',include:'#34d399',exclude:'#f87171'}[z.kind as 'main'|'branch'|'merge'|'split'|'include'|'exclude']} fillOpacity=".26" stroke="#ddd" strokeWidth={width/500}/><text x={z.points[0].x*width} y={z.points[0].y*height} fill="white" fontSize={width/55}>{z.name}</text></g>)}<line x1={line.points[0].x*width} y1={line.points[0].y*height} x2={line.points[1].x*width} y2={line.points[1].y*height} stroke="#facc15" strokeWidth={width/250}/></svg>
 {!meta&&<p role="alert">Thiếu giờ gốc/hệ số/phạm vi bằng chứng; không thể tính theo giờ khảo sát.</p>}
 <label>Giờ gốc camera<input type="datetime-local" step="1" value={anchor} onChange={e=>{setAnchor(e.target.value);invalidate();}}/></label>
 <label>Bắt đầu khảo sát<input type="datetime-local" step="1" value={start} onChange={e=>{setStart(e.target.value);invalidate();}}/></label>
 <label>Kết thúc khảo sát<input type="datetime-local" step="1" value={end} onChange={e=>{setEnd(e.target.value);invalidate();}}/></label>
 <p className="hint">Hệ số video: x{meta?.factor??'—'}. Tính từ thời điểm bắt đầu, không tính tại thời điểm kết thúc. Nếu hiệu chỉnh giờ gốc, kiểm tra lại khoảng khảo sát.</p>
 <label>Hướng xe tách làn không qua vạch<select value={split} onChange={e=>{setSplit(e.target.value as 'A'|'B'|'');invalidate();}}><option value="">Chọn hướng</option><option>A</option><option>B</option></select></label>
 <label><input type="checkbox" checked={confirmed} disabled={!config} onChange={e=>{setConfirmed(e.target.checked);setPage(0);}}/> Tôi xác nhận vùng, giờ camera và hướng tách làn đúng với video</label>
 {report?.error&&<p role="alert">{report.error}</p>}
 {data&&<><p data-testid="rules-total"><strong>{data.A+data.B} xe dự kiến sau quy tắc</strong> · A: {data.A} · B: {data.B} · Loại: {data.excluded} · Cần kiểm tra: {data.review}</p><p className="hint">Video {data.from.toFixed(3)}–{data.to.toFixed(3)} giây. Không phải kết quả TTS đã nghiệm thu. Không cộng các ID cần kiểm tra.</p>
 <label>Lọc quyết định<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="all">Tất cả</option><option value="counted">Tính</option><option value="excluded">Loại</option><option value="review">Cần kiểm tra</option></select></label>
 <div style={{overflowX:'auto'}}><table><thead><tr><th>ID</th><th>Giờ camera</th><th>Hướng</th><th>Quyết định</th><th>Lý do</th></tr></thead><tbody>{rows.slice(page*50,page*50+50).map(d=><tr key={d.trackId}><td>{d.trackId}</td><td>{d.surveyTime??'—'}</td><td>{d.direction??'—'}</td><td>{{counted:'Tính',excluded:'Loại',review:'Kiểm tra'}[d.status]}</td><td>{labels[d.reason]??d.reason}</td></tr>)}</tbody></table></div>
 <div className="actions"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>Trước</button><span>{page+1}/{Math.max(1,Math.ceil(rows.length/50))}</span><button disabled={(page+1)*50>=rows.length} onClick={()=>setPage(p=>p+1)}>Sau</button><button onClick={download}>Xuất bằng chứng quy tắc JSON</button></div></>}
 </section>;
}
