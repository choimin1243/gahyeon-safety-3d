import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser} from './browser.mjs';
import {MISSIONS} from '../src/missions.js';
const base=process.env.BASE_URL||'http://127.0.0.1:8081/';
const result={url:base,date:new Date().toISOString(),browserPath:'Browser plugin not available; Playwright',flow:'시작 → 각 미션의 상황 판단·행동 → 배지 10개 → 완료 화면',checks:[],missions:[],screenshots:[],errors:[],warnings:[],httpFailures:[],external:[]};
const browser=await launchBrowser();let page;
function watch(p){p.on('pageerror',e=>{result.errors.push(e.message);console.log('ERROR',e.message)});p.on('console',m=>{if(m.type()==='error'){result.errors.push(m.text());console.log('CONSOLE',m.text())}else if(m.type()==='warning')result.warnings.push(m.text())});p.on('response',r=>{if(r.status()>=400)result.httpFailures.push(`${r.status()} ${r.url()}`)});p.on('request',r=>{if(!r.url().startsWith(new URL(base).origin))result.external.push(r.url())});}
async function ready(p){await p.waitForFunction(()=>window.safetyGame?.getState().ready,null,{timeout:60000});await p.waitForTimeout(750);}
async function shot(p,name){await p.screenshot({path:`shots/${name}.png`});result.screenshots.push(`shots/${name}.png`);}
async function state(){return page.evaluate(()=>safetyGame.getState())}
async function changed(index,stage){await page.waitForFunction(([i,s])=>{const a=safetyGame.getState();return a.index!==i||a.stageIndex!==s||a.phase!=='challenge'},[index,stage],{timeout:18000})}
async function walkGoal(index,stage){await page.click('#face-goal');await page.keyboard.down('w');let last;try{for(let n=0;n<160;n++){await page.waitForTimeout(140);last=await state();if(last.index!==index||last.stageIndex!==stage||last.phase!=='challenge')return;}}finally{await page.keyboard.up('w')}throw Error(`목표 이동 실패 ${index+1}/${stage+1}: ${JSON.stringify(last)}`)}
try{
 await mkdir('shots',{recursive:true});const context=await browser.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1});page=await context.newPage();watch(page);const response=await page.goto(base);assert.equal(response.status(),200);await ready(page);assert.match(await page.title(),/가현 안전 탐험대/);assert(await page.locator('#start-button').isVisible());assert.equal(await page.locator('body').innerText().then(t=>t.includes('Error overlay')),false);result.checks.push('페이지 식별·의미 있는 첫 화면·오류 오버레이 없음');await shot(page,'01-intro');
 result.stats=await page.evaluate(()=>safetyGame.getStats());result.gpu=await page.evaluate(()=>{const gl=document.querySelector('#world canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
 await page.click('#mission-list-button');assert(await page.locator('[data-mission="1"]').isDisabled());await page.locator('#missions-dialog [data-close]').click();result.checks.push('미완료 순서 잠금');
 await page.click('#start-button');await page.waitForTimeout(500);await shot(page,'02-school-street');
 for(let i=0;i<10;i++){
  let a=await state();assert.equal(a.index,i);assert.equal(a.phase,'travel');await page.click('#begin-mission');
  for(let j=0;j<MISSIONS[i].steps.length;j++){
   a=await state();assert.equal(a.stageIndex,j,`단계 ${i+1}/${j+1}`);const s=MISSIONS[i].steps[j];
   if(s.type==='hold'||s.type==='wait'){
    if(s.action==='protect'){await page.waitForTimeout(700);assert.equal((await state()).elapsed,0);await page.click('#protect-button');await page.waitForTimeout(350);assert.equal((await state()).protected,true);await shot(page,'14-earthquake-cover');}
    if(i===0&&j===0){await page.click('#help-button');const before=(await state()).elapsed;await page.waitForTimeout(650);assert.equal((await state()).elapsed,before);await page.locator('#help-dialog [data-close]').last().click();result.checks.push('도움말 중 미션 타이머 정지');}
    await changed(i,j);
   }else if(s.type==='look'){
    if(i===0)await shot(page,'03-look-both-ways');await page.click('[data-look="left"]');assert(await page.locator('#confirm-look').isDisabled());const left=(await state()).yaw;await page.click('[data-look="right"]');assert.notEqual((await state()).yaw,left);await page.click('#confirm-look');
   }else if(s.type==='choice'){
    if(i===0){const bad=s.options.find(o=>o.id!==s.answer);await page.click(`[data-choice="${bad.id}"]`);assert.equal((await state()).stageIndex,j);assert((await page.locator('#feedback').textContent()).length>10);await shot(page,'04-retry-feedback');result.checks.push('오답 피드백·단계 진행 차단');}
    if(i===8&&j===0)await shot(page,'08-fire-practice');await page.click(`[data-choice="${s.answer}"]`);
   }else if(s.type==='select'){
    if(i===3){await page.click(`[data-choice="${s.answers[0]}"]`);await page.click('#submit-selection');assert.equal((await state()).stageIndex,j);await page.click(`[data-choice="${s.answers[0]}"]`);result.checks.push('다중 선택 일부 정답만으로 완료 불가');}
    for(const id of s.answers)await page.click(`[data-choice="${id}"]`);await page.click('#submit-selection');
   }else if(s.type==='move'){
    if(i===5&&j===1)await shot(page,'07-rain-route');await walkGoal(i,j);
   }
  }
  a=await state();assert.equal(a.badges,i+1);result.missions.push({id:MISSIONS[i].id,title:MISSIONS[i].title,steps:MISSIONS[i].steps.length,passed:true});console.log(`완료 ${i+1}/10: ${MISSIONS[i].title}`);
  if(i===0){await page.reload();await ready(page);assert.equal((await state()).badges,1);assert.equal((await state()).index,1);await page.click('#start-button');result.checks.push('새로고침 후 배지 저장·다음 미션 이어하기');}
  else if(i<9)await page.click('#next-mission');
 }
 assert(await page.locator('#completion-dialog').isVisible());await shot(page,'09-all-missions-complete');assert.equal(await page.locator('#complete-count').textContent(),'10');result.checks.push('10개 미션 실제 UI·키보드 진행 및 최종 완료 화면');
 await page.click('#review-button');assert.equal(await page.locator('.mission-tile.done').count(),10);await shot(page,'10-badge-passport');await page.locator('#missions-dialog [data-close]').click();
 await page.click('#camera-button');await page.click('#time-button');await page.waitForTimeout(1000);await shot(page,'05-sunset-overview');await page.click('#time-button');await page.waitForTimeout(1000);await shot(page,'06-night-overview');result.checks.push('낮·노을·밤·상공 전환');
 const samples=[];for(let n=0;n<3;n++){await page.waitForTimeout(1050);samples.push((await state()).fps)}result.performance={viewport:'1600x1000',quality:'auto',nightOverviewFPS:samples,render:await page.evaluate(()=>safetyGame.getRenderer())};
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);await page.reload();await ready(page);assert.equal((await state()).badges,10);await page.click('#start-button');assert(await page.locator('#completion-dialog').isVisible());await context.setOffline(false);result.checks.push('오프라인 새로고침·10개 배지 보존');
 await page.click('#review-button');await page.click('#restart-button');await page.locator('#reset-dialog [data-close]').click();assert.equal((await state()).badges,10);await page.click('#mission-list-button');await page.click('#restart-button');await page.click('#confirm-reset');assert.equal((await state()).badges,0);assert.equal((await state()).index,0);result.checks.push('진행 초기화 취소·확인');
 const mobileContext=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:1}),tp=await mobileContext.newPage();watch(tp);await tp.goto(base);await ready(tp);await tp.click('#start-button');await tp.waitForTimeout(500);assert(await tp.locator('#joystick').isVisible());assert(await tp.locator('#interact-button').evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
 const rect=await tp.locator('#joystick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2,cdp=await mobileContext.newCDPSession(tp);const from=await tp.evaluate(()=>safetyGame.getState().position);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+28}]});await tp.waitForTimeout(1000);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const to=await tp.evaluate(()=>safetyGame.getState().position);assert(Math.hypot(to[0]-from[0],to[2]-from[2])>.7);await shot(tp,'11-tablet');
 await tp.setViewportSize({width:390,height:844});await tp.waitForTimeout(500);assert.equal(await tp.evaluate(()=>document.documentElement.scrollWidth),390);await shot(tp,'12-mobile');await tp.click('#begin-mission');await tp.waitForFunction(()=>safetyGame.getState().stageIndex===1);await tp.click('[data-look="left"]');await tp.click('[data-look="right"]');assert(await tp.locator('#confirm-look').isEnabled());await shot(tp,'13-mobile-interaction');result.checks.push('태블릿 실제 터치 이벤트 이동·모바일 좌우 살피기·가로 넘침 없음');
 assert.equal(result.errors.length,0,JSON.stringify(result.errors));assert.equal(result.warnings.length,0,JSON.stringify(result.warnings));assert.equal(result.httpFailures.length,0);assert.equal(result.external.length,0);result.checks.push('콘솔 오류·HTTP 실패·외부 런타임 요청 0개');result.passed=true;console.log(JSON.stringify(result,null,2));
}catch(e){result.passed=false;result.failure=e.stack;if(page){result.lastState=await page.evaluate(()=>window.safetyGame?.getState()).catch(()=>null);await page.screenshot({path:'shots/iterations/test-failure.png'}).catch(()=>{});}throw e;}finally{await writeFile('shots/verification.json',JSON.stringify(result,null,2));await browser.close();}
