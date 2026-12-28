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
mkdirSync(join(pkg,'skill/scripts'),{recursive:true})
for(const f of ['package.json','web/client.js','auto-paper.mjs','skill/scripts/schema.mjs','skill/scripts/results.mjs'])copyFileSync(f,join(pkg,f))
copyFileSync('cordis.patch.yml',join(profile,'cordis.patch.yml'))
// Capture the registered tool in this fixture only; simulate an agent without an API key.
const src=readFileSync('plugin.js','utf8').replace('let paperEvent=null','let onStep,paperEvent=null').replace('listenForPapers(ctx,', "listenForPapers({on(k,h){onStep=h;ctx.on(k,h)}},")
assert.doesNotMatch(src,/child_process|xdg-open|rundll32|window\.open/)
writeFileSync(join(pkg,'plugin.js'),src.replace('ctx.tools.register({name:',`
 const register=tool=>{
   ctx.tools.register(tool)
   let done=false,triggered=false,saved=false
   const timer=setInterval(()=>{
     if(!triggered&&existsSync(join(dir,'paper.flag'))){
       triggered=true
       const messages=[{role:'user',source:{kind:'user'},content:[{type:'text',text:'https://arxiv.org/abs/2501.12706'}]}]
       onStep({messages},async()=>({kind:'enter',messages}))
     }
     if(!saved&&existsSync(join(dir,'save.flag'))){
       saved=true
       tool.execute({action:'paper',payload:readFileSync(join(dir,'save.flag'),'utf8')})
     }
     if(!done&&existsSync(join(dir,'open.flag'))){
       done=true
       tool.execute({action:'open'})
     }
   },100)
   ctx.on('dispose',()=>clearInterval(timer))
 }
 register({name:`))
const env={...process.env,DSH_HOME:home,FLOW_HOME:join(home,'data')}
if(process.env.KA_TEST_COPY){
 mkdirSync(env.FLOW_HOME,{recursive:true})
 const {g}=JSON.parse(readFileSync(process.env.KA_TEST_COPY,'utf8'))
 writeFileSync(join(env.FLOW_HOME,'canvas.json'),JSON.stringify({rev:0,g,past:[],future:[],versions:[]}))
}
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
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('response',r=>{if(r.url().endsWith('/api/knowledge-accelerator')&&!r.ok())errors.push(r.status())})
 await p.goto(url,{timeout:20000})
 const item=p.getByText('Knowledge Accelerator',{exact:true}).first()
 await item.waitFor({timeout:35000})
 await p.addLocatorHandler(p.getByText('预览版说明',{exact:true}),async()=>{
   await p.getByText('继续',{exact:true}).click()
 })
 await p.addLocatorHandler(p.getByText('开始使用',{exact:true}),()=>p.keyboard.press('Escape'))
 const panel=p.locator('[data-ka-panel]')
 const click=async name=>{await sleep(260);await panel.getByRole('button',{name,exact:true}).click({delay:70})}
 await item.click()
 await panel.getByText('● Harness 在线',{exact:true}).waitFor()
 if(process.env.KA_TEST_COPY){
   const graph=()=>JSON.parse(readFileSync(join(env.FLOW_HOME,'canvas.json'))).g
   const initial=graph()
   await panel.getByRole('button',{name:/Otsu 推演/}).click()
   const bar=panel.locator('.tracebar')
   await bar.waitFor()
   const total=Number((await bar.innerText()).match(/\/ (\d+)/)[1])
   for(let i=1;i<=total;i++){
     await bar.getByText(new RegExp('^'+i+' / '+total)).waitFor()
     assert.ok(await panel.locator('.lit').count())
   }
   await click('重播')
   await click('返回分支')
   await click('重新推演')
   await bar.waitFor()
   await click('← 方法框架')
   await click('完整画布')
   await panel.locator('.react-flow__node').first().waitFor()
   await click('适应画布')
   await click('方法框架')
   assert.deepEqual(graph(),initial)
   assert.deepEqual(errors,[])
   console.log('PASS copied canvas',initial.nodes.length,total)
 }else{
 if(!process.env.KA_PAPER_ONLY){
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
 for(const name of ['数据处理','评估口径','待核实 · 4','字段与结构']){
   await click(name);assert.ok(await panel.locator('tbody tr').count())
 }
 await click('合成金融')
 await click('Sachs 单细胞')
 await click('合成基准')
 const dl=p.waitForEvent('download')
 await click('↓ 导出数据卡')
 assert.equal(JSON.parse(readFileSync(await (await dl).path(),'utf8')).dataset.name,'合成基准')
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
 const file=JSON.parse(readFileSync('method-examples/Library.json'))[0]
 file.title='测试导入'
 await click('方法框架')
 await panel.locator('input[type=file]').setInputFiles({name:'map.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
 await panel.getByRole('button',{name:/测试导入.*方法框架/}).waitFor()
 await click('＋')
 await click('−')
 await click('全图')
 await click('完整画布')
 await click('方法框架')
 await panel.getByRole('button',{name:/测试导入.*方法框架/}).waitFor()
 await paper.selectOption({label:'ReX'})
 await click('完整画布')
 await click('＋ 创建首个节点')
 await panel.locator('.react-flow__node').waitFor()
 assert.equal(JSON.parse(readFileSync(join(env.FLOW_HOME,'canvas.json'))).g.nodes.length,1)
 await sleep(500)
 await click('↶ 撤销')
 await panel.getByText('＋ 创建首个节点').waitFor()
 const state=()=>JSON.parse(readFileSync(join(env.FLOW_HOME,'canvas.json')))
 const waitForState=async pred=>{for(let i=0;i<60;i++){if(pred(state()))return;await sleep(100)}console.log(state().g,await panel.locator('output,article,form').allTextContents());throw Error(String(pred))}
 // Let React Flow finish the initial fit animation before changing the graph again.
 await sleep(500)
 assert.equal(state().future.length,1)
 await panel.getByRole('button',{name:'↷ 重做',exact:true}).click()
 await waitForState(s=>s.g.nodes.length===1)
 await click('＋ 节点')
 await waitForState(s=>s.g.nodes.length===2)
 await panel.locator('article h3').filter({hasText:'节点 2'}).waitFor()
 await click('编辑 / 替换')
 await panel.locator('form input').first().fill('修改测试');await sleep(300)
 await click('保存修改')
 await sleep(600)
 await waitForState(s=>s.g.nodes[1].label==='修改测试')
 await click('保存版本')
 await waitForState(s=>s.versions.length===1)
 await click('关闭')
 await click('⤨ 排列')
 await sleep(900)
 await click('适应画布')
 await sleep(500)
 for(const kind of ['条件','回边','状态','数据'])await panel.locator('aside button').filter({hasText:kind}).click()
 const from=panel.locator('.react-flow__handle.source').first(),to=panel.locator('.react-flow__handle.target').last()
 await from.dragTo(to)
 await waitForState(s=>s.g.edges.length===1)
 await panel.locator('.react-flow__edge-interaction').first().click({force:true})
 await click('编辑连线')
 await panel.locator('form select').first().selectOption({label:'条件'})
 await click('保存修改')
 await waitForState(s=>s.g.edges[0].kind==='条件')
 await click('删除')
 await waitForState(s=>!s.g.edges.length)
 await sleep(350)
 await panel.locator('.react-flow__node .card').last().dblclick({delay:80})
 await panel.locator('form select').last().selectOption({index:1})
 await click('保存原版并替换')
 await waitForState(s=>s.g.nodes.length===1)
 await panel.getByRole('button',{name:/版本 · 2/}).click()
 await panel.getByRole('button',{name:/· 对比/}).first().click()
 await click('恢复版本')
 await waitForState(s=>s.g.nodes.length===2)
 await click('导入变更')
 const rev=JSON.parse(readFileSync(join(env.FLOW_HOME,'canvas.json'))).rev
 await panel.locator('textarea[name=patch]').fill(JSON.stringify({rev,nodes:[
 {id:'mod',label:'筛选',group:true,closed:true,x:0,y:0},
 {id:'base',label:'DBSCAN',parent:'mod',x:0,y:0},
 {id:'rx_otsu',label:'Otsu',alternativeOf:'base',parent:'mod',x:0,y:130},
 {id:'out',label:'输出',x:450,y:0}],edges:[{id:'edge',source:'rx_otsu',target:'out',kind:'数据'}]}))
 await click('保存原版并应用')
 await panel.locator('.react-flow__node[data-id=mod]').waitFor()
 await click('方法框架')
 await panel.getByRole('button',{name:/Otsu 推演/}).click()
 await panel.locator('.tracebar').getByText(/2 \/ 2/).waitFor()
 await click('重播')
 await click('返回分支')
 await click('重新推演')
 await panel.locator('.tracebar').waitFor()
 await click('← 方法框架')
 console.log('PASS Otsu replay, restart and return')
 console.log('PASS results, edit, disk persistence, undo')
 }
 await p.getByText('新会话',{exact:true}).first().click()
 await panel.waitFor({state:'hidden'})
 writeFileSync(join(env.FLOW_HOME,'open.flag'),'')
 await panel.getByText('● Harness 在线',{exact:true}).waitFor()
 await p.getByText('新会话',{exact:true}).first().click()
 await panel.waitFor({state:'hidden'})
 writeFileSync(join(env.FLOW_HOME,'paper.flag'),'')
 await panel.getByText(/检测到单篇论文/).waitFor()
 const sample=JSON.parse(readFileSync('method-examples/Library.json'))[0]
 delete sample.datasets;delete sample.variant
 sample.title='单篇方法图集成测试'
 writeFileSync(join(env.FLOW_HOME,'save.flag'),JSON.stringify(sample))
 await panel.getByRole('button',{name:/单篇方法图集成测试.*方法框架/}).waitFor()
 await panel.getByRole('button',{name:/判定方向 DFN/}).click()
 await click('展开算法 →')
 await panel.getByRole('heading',{name:'判定方向',exact:true}).waitFor()
 for(const [tab,title] of [['数据要求','暂未整理数据要求'],['公开资源','暂无公开资源记录'],['复现结果','暂无复现结果']]){
   await click(tab)
   const empty=panel.locator('.dataset[role=status]')
   await empty.getByRole('heading',{name:title,exact:true}).waitFor()
   assert.doesNotMatch(await empty.innerText(),/Codex/i)
   assert.equal(await empty.locator('button,table').count(),0)
 }
 await click('方法图')
 await panel.getByRole('heading',{name:'判定方向',exact:true}).waitFor()
 console.log('PASS distinct empty tabs and return to expanded method')
 console.log('PASS simulated paper input opens DSH, saved map selected and expanded')
 // Edge exposes its native download flyout as a Playwright page.
 assert.deepEqual(opened.map(q=>q.url()).filter(url=>url!=='edge://downloads-hub/'),[])
 assert.equal(context.pages().filter(q=>q.url()!=='edge://downloads-hub/').length,1)
 assert.deepEqual(errors,[])
 console.log('PASS flow_canvas open from chat, no extra tab or page errors')
 }
}finally{
 await browser?.close()
 if(host.exitCode===null){
   if(process.platform==='win32')spawnSync('taskkill',['/pid',String(host.pid),'/t','/f'],{windowsHide:true})
   else host.kill()
 }
 rmSync(home,{recursive:true,force:true,maxRetries:5})
}
