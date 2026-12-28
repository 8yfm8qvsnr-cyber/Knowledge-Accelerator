import {start} from '../plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,mkdirSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const orig={rev:0,g:{nodes:[
 {id:'base',label:'DBSCAN',x:0,y:0},
 {id:'rx_otsu',label:'Otsu',alternativeOf:'base',x:0,y:130},
 {id:'rx_m_out',label:'输出',x:450,y:0}
],edges:[{id:'edge',source:'rx_otsu',target:'rx_m_out',kind:'数据'}]}}
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/methods-')
process.env.FLOW_OPEN='0'
const temp=join(process.env.FLOW_HOME,'canvas.json')
writeFileSync(temp,JSON.stringify({...orig,versions:[],past:[],future:[]}))
const library=join(process.env.FLOW_HOME,'papers')
mkdirSync(library)
const rex=JSON.parse(readFileSync('method-examples/Library.json'))[0]
writeFileSync(join(library,'rex.json'),JSON.stringify(rex))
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
const cards=p.locator('.paperNode')
await cards.nth(8).waitFor()
const expand=async node=>{
 await node.click()
 await click('展开算法 →')
}
await expand(cards.nth(2))
await expand(p.getByTitle('遍历目标变量',{exact:true}))
await p.getByTitle('DBSCAN 筛选',{exact:true}).waitFor()
assert.equal(await p.locator('.methods [data-id="rx_otsu"],.methods [title*="Otsu"]').count(),0)
await click('← 返回上层')
await p.getByTitle('遍历目标变量',{exact:true}).waitFor()
await click('← 返回上层')
for(const [i,n] of rex.nodes.entries()){
 if(!n.detail)continue
 await expand(cards.nth(i))
 await p.locator('h1').filter({hasText:n.title}).waitFor()
 await cards.nth(n.detail.nodes.length-1).waitFor()
 await click('← 返回上层')
 await cards.nth(8).waitFor()
}
await p.locator('.methods .playbranch').click()
await p.locator('[data-id="rx_m_out"].lit').waitFor({timeout:19000})
await click('← 方法框架')
await click('完整画布 ↗')
await click('方法框架')
assert.equal(JSON.parse(readFileSync(temp)).rev,orig.rev)
assert.deepEqual(errors,[])
console.log('PASS methods, 8 cards, DBSCAN drill-down, Otsu playback and no persisted edits')
}finally{dispose();await browser.close();rmSync(process.env.FLOW_HOME,{recursive:true,force:true})}
