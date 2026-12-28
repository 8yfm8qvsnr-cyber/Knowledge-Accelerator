import {updateMind} from './public/tree.js'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {seed,review,changeEdge} from './model.js'
export const name='knowledge-review'
export function start(port=Number(process.env.KA_PORT||4173),path=join(homedir(),'knowledge-review.sqlite'),initial=seed()){
const db=new DatabaseSync(path)
db.exec('CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, data TEXT)')
db.prepare('INSERT OR IGNORE INTO workspace VALUES(1,?)').run(JSON.stringify(initial))
const viewers=new Set()
const server=createServer(async(req,res)=>{
try{
if(req.headers.host!=='127.0.0.1:'+server.address().port)throw Error('地址错误')
const mime={'/trace.js':'text/javascript','/article.js':'text/javascript','/tree.js':'text/javascript','/mind.js':'text/javascript','/graph.js':'text/javascript','/g6.js':'text/javascript','/graph.css':'text/css','/':'text/html','/app.js':'text/javascript','/icons.js':'text/javascript','/style.css':'text/css'}
if(Object.hasOwn(mime,req.url)){
res.setHeader('Content-Type',mime[req.url]+';charset=utf-8')
return res.end(readFileSync(req.url==='/g6.js'?new URL('../dist/g6.min.js',import.meta.resolve('@antv/g6')):new URL('./public'+(req.url==='/'?'/index.html':req.url),import.meta.url)))}
if(req.url==='/watch'||req.url==='/plans'){
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')throw Error('仅允许本地图谱访问')
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/watch'){
 res.writeHead(200,{'Content-Type':'text/event-stream'})
 res.write(': connected\n\n')
 viewers.add(res)
 res.on('close',()=>viewers.delete(res))
 return
 }
 const exists=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='idea_plans'").get()
 const plans=exists?db.prepare('SELECT body,updated FROM idea_plans ORDER BY updated DESC').all().map(x=>({...JSON.parse(x.body),updated:x.updated})):[]
 return res.end(JSON.stringify(plans))
}
if(req.url!=='/api'){res.writeHead(404);return res.end()}
let body=''
for await(const chunk of req.setEncoding('utf8')){body+=chunk;if(body.length>100000)throw Error('内容过长')}
const raw=db.prepare('SELECT data FROM workspace').get().data,s=JSON.parse(raw)
if(req.method==='POST'){
if(req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+req.headers.host)throw Error('请求无效')
const op=JSON.parse(body)
if(op.version!==s.version)throw Error('记录已更新，请刷新')
if(s.live&&!op.edge)throw Error('请通过 Harness 添加知识');if(op.mind)updateMind(s,op);else if(op.edge)changeEdge(s,op);else review(s,op)
if(!db.prepare('UPDATE workspace SET data=? WHERE id=1 AND data=?').run(JSON.stringify(s),raw).changes)throw Error('请刷新重试')
}
res.setHeader('Cache-Control','no-store')
res.end(JSON.stringify(s))
}catch(e){res.writeHead(400);res.end(e.message)}
})
server.viewers=viewers
server.notify=(type,data)=>{for(const res of viewers)res.write('data: '+JSON.stringify({type,data})+'\n\n')}
server.on('close',()=>db.close())
server.on('error',e=>console.error(e.message))
return server.listen(port,'127.0.0.1',()=>console.log('Knowledge Accelerator http://127.0.0.1:'+server.address().port))}
export function apply(ctx){const server=start();ctx.on('dispose',()=>server.close())}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 import('./plugin.js').then(({dbPath,blank})=>start(Number(process.env.KA_PORT||4173),dbPath,blank()))
}



