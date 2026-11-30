import {useState,useMemo} from 'react';
import TrackingPanel from './TrackingPanel';
import type {Shape} from './core';
import {summarize,parseEvidence,type SummaryFrame} from './detectionSummary';
export default function DetectionSummary({frames,complete,filename,lines,meta,videoSize}:{frames:SummaryFrame[];complete:boolean;filename:string;lines:Shape[];meta:{anchor:string;factor:number;range:{from:number;to:number}}|null;videoSize:{w:number;h:number}}){
 const [imported,setImported]=useState<ReturnType<typeof parseEvidence>|null>(null),[error,setError]=useState('');
 const current=imported?.frames??frames;const countLines=useMemo(()=>lines.filter(l=>l.kind==='line'),[lines]);const data=summarize(current);const fmt=(n:number)=>n.toLocaleString('vi-VN');
 async function load(f:File|undefined){if(!f)return;setError('');try{if(f.size>100*1024*1024)throw Error('Tệp vượt 100 MiB');setImported(parseEvidence(JSON.parse(await f.text())));}catch(e){setError((e as Error).message);}}
 return <section style={{marginTop:16}} aria-label="Tổng hợp nhận diện"><div className="panelhead"><strong>06 / Tổng hợp kết quả nhận diện COCO</strong></div>
 <p className="hint">Lượt phát hiện trên các khung hình, không phải số xe riêng biệt, không phải kết quả TTS.</p>
 <label>Đọc lại bằng chứng JSON (cục bộ)<input type="file" accept=".json,application/json" data-testid="evidence-input" onChange={e=>void load(e.target.files?.[0])}/></label>
 {imported&&<button onClick={()=>{setImported(null);setError('');}}>Trở về kết quả phiên hiện tại</button>}{error&&<p role="alert">{error}</p>}
 {current.length>0?<><p>{imported?'Tệp đã nhập: ':'Phiên hiện tại: '}{imported?.filename??filename} · {(imported?.complete??complete)?'Hoàn tất':'Một phần'}</p>
 <p data-testid="detection-summary-total"><strong>{fmt(data.total)} lượt phát hiện</strong> · {fmt(data.samples)} mẫu</p>
 <table><thead><tr><th>Nhóm COCO</th><th>Lượt phát hiện</th></tr></thead><tbody>{data.rows.map(r=><tr key={r.id}><td>{r.label}</td><td>{fmt(r.count)}</td></tr>)}</tbody></table>
 <p>Confidence trung bình: {data.meanConfidence===null?'—':(data.meanConfidence*100).toFixed(2)+'%'} · Mẫu không phát hiện: {data.empty} · Inference: {(data.inferenceMs/1000).toFixed(1)}s · {data.backends.join(', ')}</p>
 <p className="hint">Cặp khác nhóm chồng lấn IoU &gt; 80%: {data.overlapPairs} · Cặp mẫu liên tiếp có box giống hệt: {data.repeated}. Chỉ là tín hiệu cần kiểm tra, không phải số lỗi đã xác minh.</p></>:<p>Chưa có dữ liệu nhận diện. Hãy chạy AI hoặc nhập lại JSON đã xuất.</p>}<TrackingPanel frames={current} lines={countLines} zones={lines} filename={imported?.filename??filename} complete={imported?.complete??complete} meta={imported??meta} videoSize={imported&&imported.filename!==filename?{w:0,h:0}:videoSize}/></section>;
}
