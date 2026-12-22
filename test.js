import {chromium} from 'playwright-core'
import {start} from './server.js'
import assert from 'node:assert/strict'
const server=start(0,':memory:')
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage()
p.setDefaultTimeout(2500)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:'+server.address().port)
const click=t=>p.getByRole('button',{name:t,exact:true}).first().click()
await p.waitForSelector('article')
for(const width of [390,1440]){
await p.setViewportSize({width,height:900})
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
await click('查看来源');await click('关闭')
await click('确认');await click('确认入库')
await click('修改后新建');await click('保存并入库');await p.waitForSelector('#error:not(:empty)');await click('关闭')
await click('关联已有节点');await click('确认关联')
await click('忽略');await click('确认忽略');await click('恢复');await click('确认操作')
await click('修改');await p.locator('[name=name]').fill('条件独立');await click('保存并入库')
await p.waitForSelector('dialog',{state:'hidden'})
await p.reload()
await p.getByText('条件独立',{exact:true}).waitFor()
const search=p.locator('.search input')
await search.fill('xxx');await p.waitForSelector('#list section')
await search.fill('')
await click('批量审核');await click('批量确认');await click('确认操作');await p.waitForSelector('#error:not(:empty)');await click('关闭');await click('取消选择')
for(const [type,action] of [['已有知识','批量关联'],['新知识','批量确认']]){
await click(type);if(type==='新知识')await p.selectOption('#level','高')
await click('批量审核');await click(action);await click('确认操作');await p.waitForSelector('dialog',{state:'hidden'})}
await p.selectOption('#level','');await click('批量审核');await click('批量忽略');await click('确认忽略')
await p.getByText('知识更新报告').waitFor()
console.log(await p.locator('section').first().innerText())
assert((await p.locator('section').first().innerText()).includes('新增 4（含修改 1） · 关联已有 7 · 忽略 1 · 新增关系 4'))
await click('查看个人知识图谱');await p.waitForSelector('canvas');assert.equal(await p.locator('#results button').count(),11)
}finally{await browser.close();server.close()}

