import {describe,it,expect} from 'vitest';
import {applyTrafficRules,inside,type RuleConfig} from './trafficRules';
import {trackVehicles,type Crossing} from './tracking';
import type {Shape,Kind} from './core';
const zone=(kind:Kind,x1:number,x2:number,y1=0,y2=1):Shape=>({id:kind,name:kind,kind,direction:'A/B',points:[{x:x1,y:y1},{x:x2,y:y1},{x:x2,y:y2},{x:x1,y:y2}]});
const cfg:RuleConfig={anchor:'2026-10-31T10:27:52',factor:6,start:'2026-10-31T11:00:00',end:'2026-10-31T11:15:00',range:{from:1928/6,to:2828/6},width:100,height:100,flip:false,splitDirection:'A',complete:true,zones:[zone('main',0,.39),zone('branch',.61,1),zone('merge',.4,.6,0,.49),zone('split',.4,.6,.51,1)]};
const line=(time=330):Crossing=>({trackId:1,lineId:'l',lineName:'l',direction:'B',time,fromTime:time-.05,toTime:time+.05,point:{x:.2,y:.5},classId:2,score:.9,gap:.1});
function fixture(xs:number[],y:number,events:Crossing[]=[],base=330,step=.1):ReturnType<typeof trackVehicles>{return {events,A:0,B:events.length,tracksCreated:1,duplicates:0,gaps:0,repeated:0,expired:0,frameTracks:xs.map((x,i)=>({time:base+i*step,tracks:[{id:1,box:{x:x*100-5,y:y*100-10,w:10,h:10,classId:2,score:.9}}]}))};}
describe('Phase 4 synthetic route rules, not ground truth',()=>{
 it('converts camera civil time x6 exactly',()=>{const r=applyTrafficRules(fixture([.2,.3],.7,[line()]),cfg);expect(r.from).toBeCloseTo(321.333333);expect(r.to).toBeCloseTo(471.333333);expect(r.B).toBe(1);});
 it('excludes observed branch-to-main merge even with line crossing',()=>{const r=applyTrafficRules(fixture([.8,.7,.5,.3,.2],.3,[line()]),cfg);expect(r.B).toBe(0);expect(r.decisions[0].reason).toBe('branch-to-main');});
 it('counts observed split without line with explicit direction',()=>{const r=applyTrafficRules(fixture([.2,.3,.5,.7,.8],.7),cfg);expect(r.A).toBe(1);expect(r.decisions[0].reason).toBe('main-to-branch');});
 it('counts same ID line and split only once',()=>{const r=applyTrafficRules(fixture([.2,.3,.5,.7,.8],.7,[line()]),cfg);expect(r.A+r.B).toBe(1);expect(r.decisions[0].reason).toBe('line-and-split-once');});
 it('reviews unresolved gate trajectory',()=>{const r=applyTrafficRules(fixture([.2,.3,.5],.7,[line()]),cfg);expect(r.review).toBe(1);});
 it('does not infer transitions across long missing samples',()=>{const r=applyTrafficRules(fixture([.2,.3,.5,.7,.8],.7,[line()],330,1),cfg);expect(r.review).toBe(1);});
 it('includes start and excludes end exactly',()=>{expect(applyTrafficRules(fixture([.2,.3],.7,[line(cfg.range.from)]),cfg).B).toBe(1);expect(applyTrafficRules(fixture([.2,.3],.7,[line(cfg.range.to)]),cfg).excluded).toBe(1);});
 it('does not count partial evidence',()=>expect(applyTrafficRules(fixture([.2,.3],.7,[line()]),{...cfg,complete:false}).review).toBe(1));
 it('flips line direction, not explicit split direction',()=>expect(applyTrafficRules(fixture([.2,.3],.7,[line()]),{...cfg,flip:true}).A).toBe(1));
 it('rejects missing zones and uncovered time',()=>{expect(()=>applyTrafficRules(fixture([.2,.3],.7,[line()]),{...cfg,zones:[]})).toThrow();expect(()=>applyTrafficRules(fixture([.2,.3],.7,[line()]),{...cfg,end:'2026-10-31T11:16:00'})).toThrow();});
 it('respects exclusion zones',()=>expect(applyTrafficRules(fixture([.2,.3],.7,[line()]),{...cfg,zones:[...cfg.zones,zone('exclude',.1,.3)]}).excluded).toBe(1));
 it('handles polygon boundaries',()=>expect(inside({x:.4,y:.3},cfg.zones[2].points)).toBe(true));
});
