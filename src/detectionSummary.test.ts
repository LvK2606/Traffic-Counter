import {describe,it,expect} from 'vitest';
import {summarize,parseEvidence} from './detectionSummary';
const a={classId:2,score:.8,x:0,y:0,w:100,h:100},b={...a,classId:7,score:.4};
const frames=[{time:1,boxes:[a,b],ms:100,backend:'wasm'},{time:2,boxes:[a,b],ms:200,backend:'wasm'},{time:3,boxes:[],ms:50,backend:'wasm'}];
describe('detection evidence summary',()=>{it('counts observations, not unique vehicles',()=>{const s=summarize(frames);expect(s.total).toBe(4);expect(s.samples).toBe(3);expect(s.empty).toBe(1);expect(s.meanConfidence).toBeCloseTo(.6);expect(s.overlapPairs).toBe(2);expect(s.repeated).toBe(1);expect(s.inferenceMs).toBe(350);});it('accepts legacy evidence and rejects malformed input',()=>{const d={schema:1,model:'YOLOX-S COCO',filename:'local.mp4',complete:true,anchor:'2026-10-31T10:27:00',factor:6,range:{from:1,to:4},frames};expect(parseEvidence(d).frames).toHaveLength(3);expect(()=>parseEvidence({...d,frames:[{...frames[0],boxes:[{...a,w:-1}]}]})).toThrow();});});
