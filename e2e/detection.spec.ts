import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('real YOLOX-S WASM inference with upstream photo, no video upload',async({page})=>{
 test.setTimeout(240000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const outbound:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))outbound.push(r.url());});
 await page.goto('/');
 await page.getByTestId('video-input').setInputFiles('e2e/ai-demo.webm');
 await expect(page.locator('video')).toHaveJSProperty('readyState',4,{timeout:20000}).catch(async()=>{await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.readyState)).toBeGreaterThanOrEqual(2);});
 await page.getByLabel('Giờ camera gốc').fill('2026-10-31T10:00');
 await page.getByLabel('Bắt đầu khảo sát').fill('10:00:01');
 await page.getByLabel('Kết thúc khảo sát').fill('10:00:03');
 const panel=page.locator('.detection');
 await panel.getByLabel('Backend').selectOption('wasm');
 await panel.getByLabel('Số mẫu / giây video').selectOption('1');
 await page.getByTestId('model-input').setInputFiles('e2e/yolox_s.onnx');
 await panel.getByRole('button',{name:'Bắt đầu nhận diện AI'}).click();
 await expect(page.getByTestId('ai-status')).toHaveText('Hoàn tất lấy mẫu nhận diện — chưa đếm xe',{timeout:180000});
 await expect(page.getByTestId('ai-progress')).toContainText('2/2 mẫu');
 const downloadPromise=page.waitForEvent('download');
 await panel.getByRole('button',{name:'Xuất bằng chứng JSON'}).click();
 const download=await downloadPromise;await download.saveAs('test-results/ai-demo-evidence.json');
 const evidence=JSON.parse(await readFile('test-results/ai-demo-evidence.json','utf8'));
 expect(evidence.complete).toBe(true);expect(evidence.frames).toHaveLength(2);
 for(const f of evidence.frames){expect(f.backend).toBe('wasm');expect(f.time).toBeGreaterThanOrEqual(1);expect(f.time).toBeLessThan(3);expect(f.boxes.some((b:{classId:number;score:number})=>[1,2,7].includes(b.classId)&&b.score>=.3)).toBe(true);}
 expect(outbound).toEqual([]);expect(errors).toEqual([]);
 await page.screenshot({path:'test-results/ai-demo.png',fullPage:true});
});
