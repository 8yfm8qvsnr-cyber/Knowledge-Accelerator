import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1440,height:860}})
p.setDefaultTimeout(14000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const click=t=>p.getByRole('button',{name:t,exact:true}).click()
const side=t=>p.locator('.paperLink').filter({hasText:t}).click()
await p.goto(new URL('../method-examples/Library.html',import.meta.url).href)
await p.locator('.paperNode').filter({hasText:'发现候选边'}).first().click()
await click('展开算法 →')
await p.locator('.sheet').waitFor()
await click('数据与复现')
await p.getByText('X · 观测表').waitFor()
await p.screenshot({path:'data-panel.png',fullPage:true})
for(const n of ['合成基准','Sachs 单细胞','合成金融','ImageNet 2012']){
 if(n==='ImageNet 2012'){await side('ResNet');await click('数据与复现')}
 await click(n)
 await click('公开资源')
 assert.ok(await p.locator('tbody a').count()>=2)
 await p.getByText(/核查日期/).waitFor()
 for(const t of ['数据结构','划分与处理','待核实','指标与对照']){
  await p.locator('.datasetTabs button').filter({hasText:t}).click()
  assert.ok(await p.locator('tbody tr').count()>=2)
 }
}
await p.getByText('24.52% / 7.46%').waitFor()
await side('ReX')
await p.getByText('0.850 ± 0.05').waitFor()
await p.reload()
await p.getByText('0.850 ± 0.05').waitFor()
const download=p.waitForEvent('download')
await click('↓ 导出数据说明')
assert.match((await download).suggestedFilename(),/finance/)
await click('方法图')
await p.getByText('遍历目标变量',{exact:true}).waitFor()
assert.deepEqual(errors,[])
console.log('PASS 4 experiments, 16 views, score references, download, restore')
}finally{await browser.close()}
