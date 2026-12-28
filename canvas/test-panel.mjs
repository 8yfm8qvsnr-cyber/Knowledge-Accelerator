import {chromium} from 'playwright-core'
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {spawn,spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'

// Temporary profile only. No plugin manager, model, user data or desktop restart.
const home=mkdtempSync(join(tmpdir(),'ka-panel-'))
const profile=join(home,'profiles/web')
const pkg=join(profile,'node_modules/dsh-flow-canvas')
mkdirSync(join(pkg,'web'),{recursive:true})
for(const f of ['package.json','web/client.js'])copyFileSync(f,join(pkg,f))
copyFileSync('cordis.patch.yml',join(profile,'cordis.patch.yml'))
// Capture the registered tool in this fixture only; simulate an agent without an API key.
const src=readFileSync('plugin.js','utf8')
assert.doesNotMatch(src,/child_process|xdg-open|rundll32|window\.open/)
writeFileSync(join(pkg,'plugin.js'),src.replace('ctx.tools.register({name:',`
 const register=tool=>{
   ctx.tools.register(tool)
   let done=false
   const timer=setInterval(()=>{
     if(!done&&existsSync(join(dir,'open.flag'))){
       done=true
       tool.execute({action:'open'})
     }
   },100)
   ctx.on('dispose',()=>clearInterval(timer))
 }
 register({name:`))
const env={...process.env,DSH_HOME:home,FLOW_HOME:join(home,'data')}
const host=spawn(process.platform==='win32'?'cmd.exe':'dsh',[
 ...(process.platform==='win32'?['/d','/c','dsh']:[]),'web','--no-open','--port','0'
],{env,windowsHide:true})
let log='',browser
for(const stream of [host.stdout,host.stderr])stream.on('data',d=>log+=d)
try{
 for(let i=0;i<300&&!/token=\S+/.test(log)&&host.exitCode===null;i++)await sleep(200)
 const url=log.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/)?.[0]
 if(!url)throw Error(log.replace(/token=\S+/g,'').slice(-550))
 browser=await chromium.launch({channel:'msedge'})
 const context=await browser.newContext({viewport:{width:1600,height:920}})
 const p=await context.newPage(),errors=[]
 p.setDefaultTimeout(6500)
 const opened=[]
 context.on('page',q=>opened.push(q))
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.url().endsWith('/api/knowledge-accelerator')&&!r.ok())errors.push(r.status())})
 await p.goto(url,{timeout:20000})
 const item=p.getByText('Knowledge Accelerator',{exact:true}).first()
 await item.waitFor({timeout:35000})
 await p.addLocatorHandler(p.getByText('预览版说明',{exact:true}),async()=>{
   await p.getByText('继续',{exact:true}).click()
 })
 await p.addLocatorHandler(p.getByText('开始使用',{exact:true}),()=>p.keyboard.press('Escape'))
 const panel=p.locator('[data-ka-panel]')
 const click=name=>panel.getByRole('button',{name,exact:true}).click()
 await item.click()
 await panel.getByText('● Harness 在线',{exact:true}).waitFor()
 const box=await panel.boundingBox()
 assert.ok(box.width>900&&box.height>600)
 const paper=panel.getByRole('combobox',{name:'选择论文'})
 await paper.selectOption({label:'ResNet-34'})
 await panel.getByRole('button',{name:/ResNet-34.*方法框架/}).waitFor()
 await paper.selectOption({label:'ReX'})
 await panel.getByRole('button',{name:/判定方向 DFN/}).click({timeout:3500})
 await panel.getByText('展开算法 →',{exact:true}).waitFor()
 const node=panel.getByRole('button',{name:/判定方向 DFN/})
 for(const height of [831,832,833]){
   await p.setViewportSize({width:1526,height})
   const stable=await node.evaluate(async el=>{
     const frame=()=>new Promise(requestAnimationFrame)
     for(let i=0;i<6;i++)await frame()
     const samples=new Set()
     for(let i=0;i<20;i++){
       await frame()
       const {x,y,width,height}=el.getBoundingClientRect()
       samples.add([x,y,width,height].join(','))
     }
     return samples.size
   })
   assert.equal(stable,1)
 }
 await click('展开算法 →')
 await panel.getByRole('heading',{name:'判定方向',exact:true}).waitFor()
 await panel.getByRole('button',{name:/ReX.*方法框架/}).click()
 console.log('PASS sidebar, ReX, ResNet, stable layout and drill-down')
 await p.screenshot({path:'preview-method.png'})
 await click('数据要求')
 await panel.getByText('输入与评估',{exact:true}).waitFor()
 assert.match(await panel.locator('.grain').innerText(),/500 × p/)
 await p.screenshot({path:'preview-data.png'})
 await click('公开资源')
 await panel.locator('.availability').first().waitFor()
 await click('复现结果')
 await click('Sachs 单细胞 · 0')
 await panel.getByText(/此实验暂无实测结果/).waitFor()
 await click('合成基准 · 1')
 await panel.locator('.scores').waitFor()
 await p.screenshot({path:'preview-results.png'})
 for(let [label,count] of [['真值图',16],['预测图',10],['只看错误',8],['差异叠加',16]]){
 await click(label);assert.equal(await panel.locator('.runLayout svg>path').count(),count)}
 await panel.locator('.runLayout g').first().click()
 assert.equal(await panel.locator('.edgeList button').count(),2)
 await click('清除选择')
 for(let name of ['↓ 逐边对照 CSV','↓ 实测 JSON']){
 let pending=p.waitForEvent('download');await click(name)
 let text=readFileSync(await (await pending).path(),'utf8')
 if(name.endsWith('CSV'))assert.equal(text.split('\n').length,17)
 else assert.equal(JSON.parse(text).shd,10)}

 await click('数据要求')
 await p.setViewportSize({width:900,height:740})
 assert.ok(await panel.locator('.methods').evaluate(e=>e.scrollWidth<=e.clientWidth))
 await panel.locator('.resultLink').click()
 await p.setViewportSize({width:1526,height:900})
 await panel.locator('.measured').waitFor()
 await click('方法图')
 await click('完整画布')
 await click('＋ 创建首个节点')
 await panel.locator('.react-flow__node').waitFor()
 assert.equal(JSON.parse(readFileSync(join(env.FLOW_HOME,'canvas.json'))).g.nodes.length,1)
 await click('↶ 撤销')
 await panel.getByText('＋ 创建首个节点').waitFor()
 console.log('PASS results, edit, disk persistence, undo')
 await p.getByText('新会话',{exact:true}).first().click()
 await panel.waitFor({state:'hidden'})
 writeFileSync(join(env.FLOW_HOME,'open.flag'),'')
 await panel.getByText('● Harness 在线',{exact:true}).waitFor()
 // Edge exposes its native download flyout as a Playwright page.
 assert.deepEqual(opened.map(q=>q.url()).filter(url=>url!=='edge://downloads-hub/'),[])
 assert.equal(context.pages().filter(q=>q.url()!=='edge://downloads-hub/').length,1)
 assert.deepEqual(errors,[])
 console.log('PASS flow_canvas open from chat, no extra tab or page errors')
}finally{
 await browser?.close()
 if(host.exitCode===null){
   if(process.platform==='win32')spawnSync('taskkill',['/pid',String(host.pid),'/t','/f'],{windowsHide:true})
   else host.kill()
 }
 rmSync(home,{recursive:true,force:true,maxRetries:5})
}
