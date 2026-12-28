import {start} from '../plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validateMap} from '../skill/scripts/schema.mjs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync('method-examples/'+name+'.json','utf8').replace(/^\uFEFF/,''))
const broken=read('ResNet-34');broken.edges.push(['x','xx']);assert.throws(()=>validateMap(broken))
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/papers-')
process.env.FLOW_OPEN='0'
const folder=join(process.env.FLOW_HOME,'papers')
mkdirSync(folder)
for(const name of ['ReX','ResNet-34'])copyFileSync('method-examples/'+name+'.json',join(folder,name+'.json'))
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1440,height:860}})
p.setDefaultTimeout(8000)
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
const buttons=p.locator('.paperNode')
const click=t=>p.getByText(t,{exact:true}).first().click()
async function inspect(g,depth=0){
 await buttons.first().waitFor()
 assert.equal(await buttons.count(),g.nodes.length)
 assert.equal(await p.locator('.sheet svg > g').count(),g.edges.length)
 for(let i=0;i<g.nodes.length;i++){
 const n=g.nodes[i];if(!n.detail)continue
 await buttons.nth(i).click();await click('展开算法 →')
 await inspect(n.detail,depth+1)
 await click('← 返回上层')
 await buttons.first().waitFor()
 }
}
for(const name of ['ResNet-34','ReX']){
 await p.goto(new URL('../method-examples/'+name+'.html',import.meta.url).href,{timeout:25000})
 await buttons.first().waitFor()
 await p.screenshot({path:name+'-view.png'})
 await inspect(read(name))
 console.log(name,'all levels pass')
}
await p.goto(url,{timeout:22000})
await p.locator('.methods select').waitFor()
await p.locator('.methods select').selectOption({label:'ReX'})
await p.getByText('DFN',{exact:true}).first().waitFor()
await click('完整画布 ↗')
await click('方法框架')
await buttons.first().waitFor()
assert.deepEqual(errors,[])
console.log('library OK')
}finally{dispose();await browser.close()}
