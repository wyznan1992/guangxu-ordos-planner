const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true}),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gx-ui-'));
 try{
 const pg=await browser.newPage({viewport:{width:1344,height:860},offline:true});
 const errors=[];pg.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});pg.setDefaultTimeout(15000);
 const url=pathToFileURL(path.resolve(__dirname,'../光序 · 光储充规划台.html')).href;
 await pg.goto(url);const val=expr=>pg.evaluate(expr);
 const click=a=>pg.locator('[data-act="'+a+'"]:visible').first().click();
 const match=async expr=>assert(await val(expr),expr);
 const slide=async(k,v)=>{await pg.locator('#sl-'+k).fill(String(v));await pg.waitForTimeout(125);await match('getVal("'+k+'")==='+v)};
 await click('optim');await pg.locator('#allowGrid').check();await click('select:goal:2');await pg.screenshot({animations:"disabled",path:'/tmp/gyopt.png'});await match("picks.some(t=>!t.why.length)");await pg.locator('[data-act^="pick:"]').first().click();await match("page===4");await click('reset');await click('confirmReset');await click('page:0');
 await click('plus');await click('locate');await click('compareSites');await click('site:1');await match('p.site===1');
 await click('mapMenu');await click('site:0');await match('p.site===0');
 await click('select:scenario:2');await slide('share',60);await slide('arrivals',100);await match('run.day.priv===60');
 await click('precise:grid');await pg.locator('[data-key=grid]').fill('145');await click('apply');await match('p.grid===145');
 await click('params:0');await pg.locator('[data-range=privateK][data-col="2"]').fill('18');
 await click('tab:1');await click('tab:2');await pg.locator('[data-key=maxSOC]').fill('7');await click('apply');await match("modal==='params'");
 await pg.locator('[data-key=maxSOC]').fill('90');await click('tab:3');await click('tab:4');await click('tab:5');
 await pg.locator('[data-price="2"]').selectOption('1');await click('apply');await match('p.prices[2]===1&&p.ranges.privateK[2]===18');
 await click('reset');await click('confirmReset');await match('p.grid===400');await pg.locator('.panel .next').click();
 await click('select:layout:1');await slide('width',18);await match('run.l.active===0');await slide('width',50);
 await pg.locator('.panel .next').click();await slide('batt',320);await click('select:sky:0');await click('hour:14');
 await pg.locator('.panel .next').click();await click('select:battery:1');await match('run.day.gin>0');await slide('cap',30);await match('run.day.gin<=30.001');
 await click('select:battery:2');await click('detail');await click('close');await pg.locator('.panel .next').click();
 await click('select:mode:1');await click('select:mode:4');await slide('period',12);await match('run.f.cash.length===13');
 await click('traffic');await click('close');await click('annual');await click('close');await click('save');await click('confirmSave');await click('library');await click('restore:0');
 await match('p.period===12');await click('export');
 const download=async(action,file)=>{
 const [data]=await Promise.all([pg.waitForEvent('download'),click(action)]);const name=path.join(tmp,file);await data.saveAs(name);assert(fs.statSync(name).size>150);return name};
 const j=await download('json','params.json'), report=await download('report','report.html');await download('csv:hour','hour.csv');await download('csv:year','year.csv');
 await click('close');await click('reset');await click('confirmReset');await click('library');
 const [fc]=await Promise.all([pg.waitForEvent('filechooser'),click('import')]);await fc.setFiles(j);await pg.waitForTimeout(200);await match('p.period===12');
 await pg.goto(pathToFileURL(report).href);await match("document.body.innerText.includes('年度现金流与增量')");assert.deepEqual(errors,[]);
 console.log('PASS offline controls, calculations, save, restore, invalid input, report and all exports');
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})()
