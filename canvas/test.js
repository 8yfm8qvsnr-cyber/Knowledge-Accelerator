import {start} from './plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/flow-')
process.env.FLOW_OPEN='0'
let tool,dispose
const boot=()=>new Promise(resolve=>start({tools:{register:t=>tool=t},on:(_,fn)=>dispose=fn},resolve))
const call=(action,payload)=>tool.execute({action,payload:JSON.stringify(payload)})
const read=async()=>JSON.parse(await call('read'))
const patch=async data=>call('patch',{rev:(await read()).rev,...data})
const browser=await chromium.launch({channel:'msedge'})
try{
const page=await browser.newPage(),errors=[]
page.setDefaultTimeout(13000)
page.on('pageerror',e=>{errors.push(e);console.log(e.message)})
const click=t=>page.getByText(t,{exact:true}).first().click()
await page.goto(await boot())
await click('＋ 创建首个节点')
await click('↶ 撤销')
await page.waitForSelector('section')
const n=(id,x,y,parent,group=false)=>({id,label:id,x,y,parent,group})
const e=(id,source,target,kind='数据')=>({id,source,target,kind})
await patch({nodes:[n('outer',0,0,null,true),n('inner',0,0,'outer',true),n('A',100,200,'inner'),n('B',410,200,'inner'),n('C',800,200),n('D',800,500)],edges:[e('ab','A','B'),e('ba','B','A','回边'),e('bc','B','C')]})
await page.waitForTimeout(600)
const card=i=>page.locator('[data-id="'+i+'"] header b')
await page.locator('[data-id="inner"] button').click()
await page.waitForSelector('[data-id="A"]',{state:'detached'})
await page.waitForTimeout(350);assert.equal(await page.locator('.react-flow__edge').count(),1)
await page.locator('[data-id="inner"] button').click()
await page.waitForTimeout(350);await card('A').click();await click('编辑 / 替换')
await page.locator('input').first().fill('edited')
await click('保存修改')
await page.waitForTimeout(200)
assert.equal((await read()).nodes[2].label,'edited')
await card('A').click()
await click('▶ 推演下游')
await page.waitForTimeout(1350)
assert.equal(await page.locator('.lit').count(),3)
await patch({nodes:[{id:'A',label:'change'},n('E',100,400)]})
assert.equal((await read()).nodes.length,6)
await click('取消')
await page.waitForTimeout(150)
await patch({nodes:[{id:'A',label:'change'}]})
await click('确认应用')
await page.waitForTimeout(150)
assert.equal((await read()).nodes[2].label,'change')
await assert.rejects(call('patch',{rev:0}))
await assert.rejects(patch({nodes:[{id:'A',output:'x'},{id:'B',input:'y'}]}))
await click('保存版本')
await page.waitForTimeout(200)
dispose()
await page.goto(await boot())
await page.waitForSelector('[data-id="A"]')
assert.equal((await read()).nodes[2].label,'change')
await card('A').click();await click('编辑 / 替换');await page.locator('form select').last().selectOption('D');await click('保存原版并替换');await page.waitForTimeout(300);assert.ok((await read()).edges.some(e=>e.source==='D'&&e.target==='B'));assert.deepEqual(errors,[])
console.log('PASS')
}finally{dispose?.();await browser.close()}




