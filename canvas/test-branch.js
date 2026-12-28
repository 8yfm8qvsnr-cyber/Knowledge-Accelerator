import {start} from './plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir,homedir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const file=join(homedir(),'.dsh-flow-canvas/canvas.json')
const orig=JSON.parse(readFileSync(file))
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/branch-')
process.env.FLOW_OPEN='0'
const temp=join(process.env.FLOW_HOME,'canvas.json')
writeFileSync(temp,JSON.stringify({rev:83,g:orig.versions.find(v=>v.g.nodes.some(n=>n.id==='otsu_lab'))?.g||orig.g,past:[],future:[],versions:[]}))
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1528,height:828}})
p.setDefaultTimeout(30000)
p.on('pageerror',e=>console.log(e.message))
await p.goto(url);await p.getByText('完整画布 ↗',{exact:true}).click()
const click=t=>p.getByText(t,{exact:true}).click()
await click('导入变更')
await p.locator('textarea').fill(readFileSync('rex-otsu.json','utf8').replace(/^\uFEFF/,''))
await click('保存原版并应用')
await p.waitForTimeout(700)
await p.locator('.playbranch').click()
await p.waitForTimeout(3200)
await p.screenshot({path:'branch.png'})
await p.waitForTimeout(7500)
const lit=await p.locator('.lit').evaluateAll(ns=>ns.map(n=>n.dataset.id))
console.log(lit)
assert.ok(lit.includes('rx_m_out')&&!lit.includes('rx_d_shap')&&!lit.includes('rx_d_alg2'))
await p.screenshot({path:'main-path.png'})
assert.equal(JSON.parse(readFileSync(temp)).versions.length,1)
}finally{dispose();await browser.close()}


