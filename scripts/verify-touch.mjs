import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchBrowser} from './browser.mjs';
const url=process.env.BASE_URL||'http://127.0.0.1:8081/',browser=await launchBrowser(),result={url,date:new Date().toISOString(),checks:[],errors:[],warnings:[]};
try{
 for(const [width,height,name] of [[1024,768,'tablet'],[390,844,'mobile']]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1}),page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text());if(m.type()==='warning')result.warnings.push(m.text())});await page.goto(url);await page.waitForFunction(()=>window.safetyGame?.getState().ready);await page.waitForTimeout(600);await page.click('#start-button');await page.waitForTimeout(500);
  const btn=page.locator('#interact-button');assert(await btn.evaluate(e=>{const r=e.getBoundingClientRect();return [0.15,0.5,0.85].every(x=>[0.15,0.5,0.85].every(y=>e.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}),'상호작용 버튼 9개 지점 모두 가리지 않음');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);await page.screenshot({path:`shots/${name==='tablet'?'11-tablet':'12-mobile'}.png`});await btn.tap();assert.equal(await page.evaluate(()=>safetyGame.getState().phase),'challenge');result.checks.push(`${width}×${height}: 상호작용 버튼 9지점 노출·실제 탭으로 미션 시작·가로 넘침 없음`);
  await page.waitForFunction(()=>safetyGame.getState().stageIndex===1);await page.locator('[data-look="left"]').tap();await page.locator('[data-look="right"]').tap();assert(await page.locator('#confirm-look').isEnabled());if(name==='mobile')await page.screenshot({path:'shots/13-mobile-interaction.png'});await context.close();
 }
 assert.equal(result.errors.length,0);assert.equal(result.warnings.length,0);result.passed=true;console.log(JSON.stringify(result,null,2));
}catch(e){result.passed=false;result.failure=e.stack;throw e;}finally{await writeFile('shots/touch-verification.json',JSON.stringify(result,null,2));await browser.close()}
