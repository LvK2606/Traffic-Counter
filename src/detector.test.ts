import {describe,it,expect} from 'vitest';
import {decode,crops,suppress,type Box} from './detector';
describe('YOLOX postprocessing',()=>{
 it('decodes raw grid and BGR-letterbox coordinates',()=>{const a=new Float32Array(8400*85);const i=(10*80+20)*85;a[i]=.5;a[i+1]=.5;a[i+2]=Math.log(4);a[i+3]=Math.log(2);a[i+4]=.9;a[i+7]=.8;const b=decode(a,{x:100,y:50,w:640,h:360},.3);expect(b).toHaveLength(1);expect(b[0].x).toBeCloseTo(248);expect(b[0].y).toBeCloseTo(126);expect(b[0].score).toBeCloseTo(.72);});
 it('rejects incompatible output',()=>expect(()=>decode(new Float32Array(1),{x:0,y:0,w:640,h:640},.3)).toThrow());
 it('does not invent detections for empty logits',()=>expect(decode(new Float32Array(8400*85),{x:0,y:0,w:640,h:640},.3)).toEqual([]));
 it('suppresses same class overlapping boxes',()=>{const a:Box={x:0,y:0,w:20,h:20,score:.8,label:'car',classId:2};expect(suppress([a,{...a,score:.7},{...a,classId:3}])).toHaveLength(2);});
 it('covers full frame plus four overlapping tiles',()=>{const c=crops(1920,1080,true);expect(c).toHaveLength(5);expect(c[4].x+c[4].w).toBe(1920);expect(c[4].y+c[4].h).toBe(1080);});
});