import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {matchesPaper} from '../auto-paper.mjs'
import {apply} from '../plugin.js'
const text=text=>({type:'text',text})
const msg=(...content)=>({role:'user',source:{kind:'user'},content})
const pdf=name=>({type:'file',attachment:{name}})
const arxiv=msg(text('https://arxiv.org/pdf/2501.12706'))
for(const m of [arxiv,msg(pdf('2501.12706v1.pdf')),msg(pdf('研究论文.pdf')),msg(text('https://doi.org/10.1000/abc')),msg(text('https://openreview.net/forum?id=abc')),msg(text('10.1000/abc')),msg(text('论文\n摘要\n'+'正文'.repeat(310)+'\n研究方法\n实验'))])assert.ok(matchesPaper([m]))
for(const m of [msg(pdf('receipt.pdf')),msg(pdf('论文.pdf'),text('请翻译')),msg(pdf('论文.pdf'),pdf('论文2.pdf')),msg(text('https://arxiv.org.evil.example/pdf/2501.12706')),msg(text('只总结 https://arxiv.org/pdf/2501.12706')),msg(text('你好')),msg(text('https://example.com')), {...arxiv,source:{kind:'retry'}}])assert.equal(matchesPaper([m]),false)
assert.equal(matchesPaper([arxiv,arxiv]),false)
const dir=process.env.FLOW_HOME=mkdtempSync(join(tmpdir(),'ka-paper-'))
let handler,tool,api
try{
 apply({on(k,h){if(k==='agent/pre-step')handler=h},tools:{register(t){tool=t}},connection:{fetch:{register(t){api=t.fetch;return ()=>{}}}}})
 const status=async()=> (await (await api(new Request('http://localhost/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'client-request',method:'knowledge-accelerator',rpcId:'test',payload:{op:'status'}})}))).json()).result.value
 const step=async(messages,kind='enter')=>{
   const decision={kind,messages}
   assert.equal(await handler({messages},async()=>decision),decision)
 }
 await step([arxiv],'reject')
 await step([msg(text('请翻译'),pdf('论文.pdf'))])
 assert.equal((await status()).opened,0)
 await step([arxiv])
 assert.equal((await status()).paperEvent.status,'detected')
 assert.match(tool.guidance.text,/paper_start/)
 const call=(action,m)=>tool.execute({action,payload:JSON.stringify(m)})
 const before=await call('read')
 assert.match(await call('paper_start'),/method-map/)
 await call('paper_unavailable')
 assert.equal((await status()).paperEvent.status,'unavailable')
 const doc={format:'method-map/1',title:'测试',question:'问题',summary:'摘要',citation:'§1',nodes:[{id:'a',title:'方法',evidence:'§1'}],edges:[]}
 for(const invalid of [{}, {...doc,edges:[['a','missing']]},{...doc,source:'file:///tmp/test'},{...doc,datasets:[]}] )await assert.rejects(call('paper',invalid))
 await call('paper',doc);await call('paper',doc)
 assert.equal(readdirSync(join(dir,'papers')).length,1)
 assert.equal((await status()).paperEvent.status,'ready')
 assert.equal(await call('read'),before)
 console.log('PASS paper detection, exclusions, hook, prompt, validation, save and deduplication, unchanged canvas')
}finally{rmSync(dir,{recursive:true,force:true})}
