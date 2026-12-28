import {start} from './plugin.js'
import {chromium} from 'playwright-core'
import {mkdtempSync,copyFileSync} from 'node:fs'
import {tmpdir,homedir} from 'node:os'
import assert from 'node:assert/strict'
process.env.FLOW_HOME=mkdtempSync(tmpdir()+'/jitter-')
copyFileSync(homedir()+'/.dsh-flow-canvas/canvas.json',process.env.FLOW_HOME+'/canvas.json')
process.env.FLOW_OPEN='0'
let dispose
const url=await new Promise(resolve=>start({tools:{register(){}},on:(_,cb)=>dispose=cb},resolve))
const browser=await chromium.launch({channel:'msedge',ignoreDefaultArgs:['--hide-scrollbars'],args:['--disable-features=OverlayScrollbar']})
try{
const p=await browser.newPage({viewport:{width:1526,height:819},deviceScaleFactor:2.25})
p.setDefaultTimeout(30000)
await p.goto(url,{waitUntil:'domcontentloaded'})
await p.getByText('方法框架',{exact:true}).click()
const n=p.locator('.paperNode').filter({hasText:'判定方向'}).first()
await n.click()
const sample=async()=>p.evaluate(async()=>{
 let a=[],q=s=>document.querySelector(s)
 for(let i=0;i<14;i++){
 await new Promise(requestAnimationFrame)
 const m=q('.methods'),e=q('.paperScroll'),b=q('.paperNode')
 a.push([m.clientWidth,m.scrollHeight,e.clientWidth,e.clientHeight,b.getBoundingClientRect().x.toFixed(2),b.getBoundingClientRect().y.toFixed(2)].join('/'))
 }
 return [...new Set(a.slice(5))]
})
let failures=0
for(const width of [1526,1440,1366,1200]){
 await p.setViewportSize({width,height:900})
 let s=await sample()
 let h=await p.evaluate(()=>Math.round((document.querySelector('.methodBody').getBoundingClientRect().bottom+32-45)/.95))
 for(const height of [...new Set([819,h-3,h-1,h,h+1,h+2,h+3,...({1526:[831,832,833],1440:[812,813,814]}[width]||[])])]){
 await p.setViewportSize({width,height})
 let r=await sample()
 if(r.length>1||height===819)console.log(width,height,r)
 if(r.length>1)failures++
 }}
assert.equal(failures,0);console.log('PASS stable frames')
}finally{dispose();await browser.close()}



