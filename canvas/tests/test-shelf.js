import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
try{
 const p=await b.newPage({viewport:{width:1360,height:740}})
 p.setDefaultTimeout(7000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.goto(new URL('../method-examples/Library.html',import.meta.url).href,{timeout:24000})
 const side=t=>p.locator('.paperLink').filter({hasText:t}).click()
 const node=t=>p.locator('.paperNode').filter({hasText:t}).first()
 async function drill(t){await node(t).click();await p.locator('.explain button').click();await p.locator('.sheet').waitFor()}
 async function saveState(){
   await p.waitForTimeout(260)
   return p.evaluate(()=>[document.querySelector('.paperLink[aria-current] b').innerText,document.querySelector('.methodKicker').innerText,document.querySelector('.explain h2')?.innerText,document.querySelector('.sheet').style.transform,...['.paperScroll','.methods'].flatMap(k=>[document.querySelector(k).scrollLeft,document.querySelector(k).scrollTop])])
 }
 await p.locator('.sheet').waitFor()
 await p.screenshot({path:'shelf.png'})
 await drill('发现候选边')
 await p.locator('.diagramTools button').last().click()
 await p.locator('.diagramTools button').last().click()
 await node('遍历目标变量').click()
 await p.locator('.paperScroll').evaluate(e=>e.scrollLeft=210)
 await p.locator('.methods').evaluate(e=>e.scrollTop=125)
 const r=await saveState();console.log(r);assert.ok(r[4]>0&&r[7]>0)
 await side('ResNet')
 await drill('四个残差阶段');await drill('基本残差块')
 await node('恒等捷径').click()
 const n=await saveState();console.log(n)
 await side('ReX');await p.locator('.sheet').waitFor()
 assert.deepEqual(await saveState(),r)
 await p.reload();await p.locator('.sheet').waitFor();assert.deepEqual(await saveState(),r)
 await side('ResNet');await p.locator('.sheet').waitFor();assert.deepEqual(await saveState(),n)
 await p.reload();await p.locator('.sheet').waitFor();assert.deepEqual(await saveState(),n)
 await p.getByPlaceholder('搜索论文或方向').fill('因果')
 assert.equal(await p.locator('.paperLink').count(),1)
 await p.getByLabel('收起论文库').click();await p.locator('.showShelf').click()
 assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}
