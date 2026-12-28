import {start} from './plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir,homedir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const file=join(homedir(),'.dsh-flow-canvas/canvas.json')
const orig=JSON.parse(readFileSync(file))
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/methods-')
process.env.FLOW_OPEN='0'
const temp=join(process.env.FLOW_HOME,'canvas.json')
writeFileSync(temp,JSON.stringify({...orig,versions:[],past:[],future:[]}))
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1528,height:828}})
p.setDefaultTimeout(15000)
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.goto(url)
const click=t=>p.getByText(t,{exact:true}).first().click()
const shot=async name=>{await p.waitForTimeout(800);await p.screenshot({path:name+'.png'})}
await p.locator('.methodBody').waitFor()
await shot('methods')
await p.locator('.lane0 .tile').nth(1).click()
await shot('purpose')
await click('展开算法 →')
await shot('loop')
assert.equal(await p.locator('[data-id="rx_otsu"]').count(),0)
await p.locator('[data-id="rx_g_d2"] button').click()
await shot('dbscan')
await p.locator('[data-id="rx_d2_db"]').waitFor()
await click('返回抽样循环')
await click('← 方法框架')
for(const i of [0,2,3,4,5,6,7]){
 await p.locator('.tile').nth(i).click()
 await click('展开算法 →')
 await p.locator('.react-flow__edge').first().waitFor()
 await click('← 方法框架')
}
await p.locator('.methods .playbranch').click()
await p.locator('[data-id="rx_m_out"].lit').waitFor({timeout:19000})
await click('← 方法框架')
await click('完整画布 ↗')
await click('方法框架')
assert.equal(JSON.parse(readFileSync(temp)).rev,orig.rev)
assert.deepEqual(errors,[])
console.log('PASS methods, 8 cards, DBSCAN drill-down, Otsu playback and no persisted edits')
}finally{dispose();await browser.close()}
