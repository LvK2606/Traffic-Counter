import {test,expect} from '@playwright/test';
test('video, line, polygon, camera persistence and timeline',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Phân tích video giao thông'})).toBeVisible();
 await page.getByTestId('video-input').setInputFiles('e2e/fixture.webm');await expect(page.getByText('320 × 180')).toBeVisible();
 await page.getByText('Tên camera',{exact:true}).locator('input').fill('TEST-CAMERA');
 await page.getByRole('button',{name:'Bắt đầu vẽ'}).click();const svg=page.getByTestId('overlay');const box=(await svg.boundingBox())!;
 await svg.click({position:{x:box.width*.2,y:box.height*.2}});await svg.click({position:{x:box.width*.8,y:box.height*.8}});
 await expect(page.getByText('1 vùng/vạch')).toBeVisible();
 await page.getByText('Loại vùng / vạch',{exact:true}).locator('select').selectOption('main');await page.getByRole('button',{name:'Bắt đầu vẽ'}).click();
 for(const [x,y] of [[.1,.1],[.8,.1],[.8,.7]])await svg.click({position:{x:box.width*x,y:box.height*y}});
 await page.getByRole('button',{name:'Hoàn tất vùng'}).click();await expect(page.getByText('2 vùng/vạch')).toBeVisible();
 await page.getByRole('button',{name:'Lưu camera'}).click();await expect(page.getByText('Đã lưu cấu hình trên thiết bị')).toBeVisible();
 await page.getByLabel('Giờ camera gốc').fill('2026-10-31T10:00:00');await page.getByText('Hệ số tua của tệp',{exact:true}).locator('input').fill('6');await page.getByLabel('Bắt đầu khảo sát').fill('2026-10-31T10:00:06');await page.getByLabel('Kết thúc khảo sát').fill('2026-10-31T10:00:12');await expect(page.getByTestId('survey-range')).toHaveText('00:00:01.000 → 00:00:02.000');await page.getByRole('button',{name:'Đến đầu khảo sát'}).click();await expect(page.getByTestId('camera-time')).toHaveText('2026-10-31 10:00:06');
 await page.screenshot({path:'test-results/workspace-desktop.png',fullPage:true});await page.reload();await page.getByText('Camera đã lưu',{exact:true}).locator('select').selectOption('TEST-CAMERA');await expect(page.getByText('2 vùng/vạch')).toBeVisible();
});
test('mobile viewport has no horizontal overflow',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{name:'Phân tích video giao thông'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/workspace-mobile.png',fullPage:true});});