import {chromium} from 'playwright-core'
import {randomUUID} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {unlinkSync} from 'node:fs'
import assert from 'node:assert/strict'
process.env.KA_PORT='0'
process.env.KA_DB=join(tmpdir(),randomUUID()+'.sqlite')
const {apply}=await import('./plugin.js')
let tool,dispose,port
const log=console.log
console.log=(...a)=>{if(String(a[0]).includes('127.0.0.1:'))port=a[0].split(':').at(-1)}
apply({tools:{register(t){tool=t}},on(_,cb){dispose=cb}})
const browser=await chromium.launch({channel:'msedge'})
console.log=log
const call=(action,payload,id='a')=>tool.execute({action,payload:JSON.stringify(payload)},{agent:{session:{id}}})
try{
const p=await browser.newPage()
p.setDefaultTimeout(6000)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:'+port)
await p.waitForSelector('.welcome')
const data={source:'论文 p.5',nodes:[{name:'HSIC',definition:'统计依赖度量',domain:'统计学'},{name:'核方法',definition:'核函数方法'}],edges:[{from:'HSIC',to:'核方法',inferred:true}]}
await call('start')
assert.match(await call('save',data,'b'),/未开启/)
await assert.rejects(call('save',{...data,edges:[{from:'HSIC',to:'missing'}]}))
assert.equal((await (await p.request.get(p.url()+'api')).json()).library.length,0)
await call('save',data);await call('save',data)
await p.waitForSelector('canvas')
await p.click('#results button')
await p.getByText('来源 · 论文 p.5').waitFor()
assert.equal(await p.locator('#results button').count(),2)
await call('stop')
assert.match(await call('save',data),/未开启/)
await p.reload()
await p.waitForSelector('canvas')
assert.equal(await p.locator('#stats').innerText(),'2 个知识 · 1 条关系')
const paper={title:'校园图书馆的午间排队问题',source:'演示文章 · 模拟数据',domain:'运营管理',steps:[
{role:'提出问题',name:'午间排队',location:'第 1 段',point:'午休期间，自助借书机前常常排起长队。'},
{role:'寻找原因',name:'到达率',location:'第 2 段',point:'读者在下课后集中到达，短时间内超过了设备处理能力。',link:'为了说明排队为何集中在午间，作者比较了各时段的到达人数。'},
{role:'提出方案',name:'错峰借阅',location:'第 3 段',point:'作者建议延长预约取书时间，引导部分读者错峰借阅。',link:'针对集中到达的问题，作者提出分散需求。'},
{role:'说明限制',name:'午间排队',location:'讨论',point:'方案能否缩短等待时间，还需比较实施前后的排队时长。',link:'方案尚未经过实际检验，仍需验证。',inferred:true}
]}
await p.click('[data-g=article]')
await p.waitForSelector('.articleBlank')
assert.match(await call('article',paper),/未开启/)
await call('start')
await assert.rejects(call('article',{...paper,steps:paper.steps.slice(0,1)}))
const link=await call('article',paper)
assert.equal(await call('article',paper),link)
await p.waitForSelector('.step')
assert.equal(await p.locator('.step').count(),4)
assert.equal(await p.locator('.guess').count(),1)
await p.click('#next')
await p.waitForSelector('.step[data-step="1"][aria-pressed=true]')
await p.click('#outline')
assert(!await p.locator('.point').first().isVisible())
await p.reload()
await p.waitForSelector('.step')
await p.screenshot({path:'article-preview.png'})
await call('article',{...paper,title:'另一篇文章'})
await p.waitForFunction(()=>document.querySelector('.paperTitle h2')?.innerText==='另一篇文章')
assert.equal(await p.locator('#paper option').count(),2)
await p.selectOption('#paper',{index:1})
await p.waitForFunction(()=>document.querySelector('.paperTitle h2')?.innerText.includes('图书馆'))
await p.setViewportSize({width:390,height:844})
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.click('[data-mode=network]')
await p.waitForSelector('canvas')
const result=await (await p.request.get(new URL('/api',p.url()).href)).json()
assert.equal(result.edges.length,1)
assert.equal(result.library.length,5)
console.log('Article OK')
const question={idea:'如何用错峰借阅减少午间排队？',terms:['错峰借阅']}
const found=JSON.parse(await call('idea',question))
assert(found.evidence.some(x=>x.article?.location==='第 3 段'))
assert.equal(JSON.parse(await call('idea',{idea:'火星大气'})).evidence.length,0)
const {token}=JSON.parse(await call('idea',question))
await p.locator('.replayCard').getByText('已完成知识检索').waitFor()
await assert.rejects(call('stage',{token,claim:'错误',refs:['K99']}))
await call('stage',{token,claim:'高峰可分流',refs:['K1'],gap:'缺少人数统计'})
await p.waitForSelector('.lit')
await p.waitForSelector('path.absent')
await p.setViewportSize({width:1440,height:900})
await p.waitForTimeout(500)
await p.screenshot({path:'network-replay.png'})
await call('stage',{token,claim:'实际效果待测',refs:[]})
await p.getByText('缺少直接引用').waitFor()
const plan={token,refs:['K1'],stages:[{claim:'高峰可分流',refs:['K1'],gap:'缺少人数统计'},{claim:'实际效果待测',refs:[]}],hypothesis:'错峰后等待缩短',gap:'没有基线',test:'比较同一时段两周的排队时长',criterion:'中位数降低一成',fallback:'检查高峰期到达率'}
await assert.rejects(call('plan',{...plan,refs:['K99']}))
await call('start',{},'b')
await assert.rejects(call('plan',plan,'b'))
await assert.rejects(call('plan',{...plan,stages:[{claim:'无效',refs:['K99']}]}))
await call('plan',plan)
await p.getByText('方案回放').waitFor()
await p.click('[data-r=details]')
await p.getByText('缺少直接引用').waitFor()
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.setViewportSize({width:1440,height:900})
await p.locator('.reasoning .cite').first().click()
assert.equal(await p.locator('.marked').count(),1)
assert.equal(JSON.parse(await call('recall',{}))[0].id,token)
await call('feedback',{id:token,outcome:'missed',result:'降低5%',assessment:'未达到目标',next:'调整时段'})
assert.equal(JSON.parse(await call('recall',{id:token})).feedback[0].result,'降低5%')
await p.getByText('方案回放').waitFor()
await p.click('[data-r=play]')
await p.click('[data-index="1"]')
await p.waitForSelector('.lit')
await p.click('[data-index="6"]')
await p.waitForSelector('.linkLayer path.absent');assert(await p.locator('.linkLayer line.absent').count()>0)
await p.click('[data-r=details]')
await p.getByText('降低5%').waitFor()
await p.reload()
await p.getByText('降低5%').waitFor()
await p.screenshot({path:'idea-preview.png'})
await p.click('[data-mode=network]')
await p.click('[data-g=idea]')
await p.getByText('降低5%').waitFor()
await call('stop')
assert.equal(JSON.parse(await call('idea',question)).recording,false)
assert.match(await call('plan',plan),/未开启/)
assert.match(await call('feedback',{id:token}),/未开启/)
assert.equal(JSON.parse(await call('recall',{id:token})).feedback.length,1)
const adjacent=JSON.parse(await call('idea',{idea:'HSIC'}))
assert(adjacent.evidence.some(x=>x.match==='关联扩展'))
assert.equal(adjacent.relations[0].inferred,true)
assert.deepEqual(await (await p.request.get(new URL('/api',p.url()).href)).json(),result)
console.log('Idea OK')

}finally{await browser.close();dispose();await new Promise(resolve=>setTimeout(resolve,200));unlinkSync(process.env.KA_DB)}






