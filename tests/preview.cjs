const {chromium}=require('playwright');
const {pathToFileURL}=require('url'), path=require('path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:950}});
 page.on('pageerror',e=>console.log('ERROR',e.stack));page.on('console',e=>console.log(e.text()));
 await page.goto(pathToFileURL(path.resolve(__dirname,'../光序 · 光储充规划台.html')).href);
 for(const i of [0,1,2,3,4]){
  if(i)await page.locator('[data-act="page:'+i+'"]').first().click({timeout:3000});
  await page.screenshot({path:'/tmp/gy'+i+'.png'});
 }
 await page.setViewportSize({width:390,height:844});
 for(let i of [0,1,2,3,4]){
  await page.locator('[data-act="page:'+i+'"]').first().click();console.log(i,await page.evaluate(()=>document.body.scrollWidth));await page.screenshot({path:'/tmp/gym'+i+'.png'})
 }
 } finally{await browser.close()}
})()
