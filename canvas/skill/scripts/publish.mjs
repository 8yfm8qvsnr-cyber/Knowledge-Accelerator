import {validateMap} from './schema.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'


const [src,...flags]=process.argv.slice(2)
if(!src)throw Error('node publish.mjs paper.json [--check]')
const raw=readFileSync(src,'utf8').replace(/^\uFEFF/,'')
const m=JSON.parse(raw)
for(const doc of Array.isArray(m)?m:[m]){const n=validateMap(doc)
console.log(doc.title,n,'nodes')}
if(Array.isArray(m)&&(!m.length||new Set(m.map(x=>JSON.stringify([x.title,x.source||x.citation]))).size!==m.length))throw Error('论文库为空或存在重复论文')
if(flags.includes('--check'))process.exit(0)
const asset=name=>readFileSync(new URL('../assets/'+name,import.meta.url),'utf8')
const json=JSON.stringify(m)
const html='<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Knowledge Accelerator</title><style>'+asset('reader.css')+'</style><div id="root"></div><script type="application/json" id="paper">'+json.replaceAll('<','\\u003c')+'</script><script>'+asset('reader.js').replace(/<\/script/gi,'<\\/script')+'</script></html>'
const stem=resolve(src).replace(/\.json$/i,'')
let dest=stem+'.html'
if(existsSync(dest)&&readFileSync(dest,'utf8')!==html)dest=stem+'-'+Date.now()+'.html'
writeFileSync(dest,html);console.log(dest)

