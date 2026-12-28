import {start} from './plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir,homedir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const orig=JSON.parse(readFileSync(join(homedir(),'.dsh-flow-canvas/canvas.json')))
const g=orig.g
for(const n of g.nodes)if(['rx_g_d','rx_g_d2'].includes(n.id))n.closed=true
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/focus-')
process.env.FLOW_OPEN='0'
const file=join(process.env.FLOW_HOME,'canvas.json')
writeFileSync(file,JSON.stringify({rev:0,g,past:[],future:[],versions:[]}))
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1528,height:781}})
p.on('pageerror',e=>console.log(e.message))
await p.goto(url);await p.getByText('完整画布 ↗',{exact:true}).click()
const box=id=>p.locator('[data-id="'+id+'"]')
const view=()=>p.locator('.react-flow__viewport').evaluate(x=>x.style.transform)
const snap=()=>p.locator('.react-flow__node').evaluateAll(ns=>ns.map(x=>[x.dataset.id,x.style.transform,x.style.width,x.style.height]))
const toggle=async id=>{
 await box(id).locator('button').click({timeout:5000})
 await p.waitForTimeout(850)
}
await box('rx_g_d').waitFor()
await p.waitForTimeout(950)
const before=await snap(),v=await view()
for(const id of ['rx_g_d','rx_g_d2']){
 await toggle(id)
 const b=await box(id).boundingBox()
 console.log(id,b,await view())
 await p.screenshot({path:id+'.png'})
 assert.ok(b.x>110&&b.y>72&&b.x+b.width<1528&&b.y+b.height<780)
 if(id==='rx_g_d')assert.notEqual((await snap()).find(a=>a[0]==='rx_g_e')[1],before.find(a=>a[0]==='rx_g_e')[1])
}
await toggle('rx_g_d2');await toggle('rx_g_d')
assert.deepEqual(await snap(),before)
assert.equal(await view(),v)
assert.deepEqual(JSON.parse(readFileSync(file)).g,g)
console.log('Exact viewport, layout and graph restored')
}finally{dispose();await browser.close()}

