import {start} from '../plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/runs-')
process.env.FLOW_OPEN='0'
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge'})
try{
for(const src of [new URL('../method-examples/Library.html',import.meta.url).href,url]){
 const p=await browser.newPage({viewport:{width:1480,height:950}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>console.error(e.message))
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 await p.goto(src)
 if(src===url)await click('方法框架')
 await click('数据与复现')
 await click('实测结果 · 1')
 await p.locator('.measured').scrollIntoViewIfNeeded()
 await p.locator('.measured').screenshot({path:'run-panel.png'})
 for(let [label,count] of [['真值图',16],['预测图',10],['只看错误',8],['差异叠加',16]]){
 await click(label);assert.equal(await p.locator('.runLayout svg>path').count(),count)}
 await p.locator('.runLayout g').first().click()
 assert.equal(await p.locator('.edgeList button').count(),2)
 await click('清除选择')
 for(let name of ['↓ 逐边对照 CSV','↓ 实测 JSON']){
 let pending=p.waitForEvent('download');await click(name)
 let text=readFileSync(await (await pending).path(),'utf8')
 if(name.endsWith('CSV'))assert.equal(text.split('\n').length,17)
 else assert.equal(JSON.parse(text).shd,10)}
 await click('Sachs 单细胞')
 await p.getByText(/此实验暂无/).waitFor()
 await click('合成基准')
 if(src!==url){await p.reload();await p.locator('.measured').waitFor()}
 console.log('PASS',src)
 await p.close()
}
}finally{dispose();await browser.close()}
