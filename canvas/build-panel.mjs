import {build} from 'esbuild'
import {readFileSync, writeFileSync} from 'node:fs'
const result = await build({entryPoints:['ui/app.jsx'],bundle:true,format:'iife',globalName:'canvas',
  define:{KA_PANEL:'true'},write:false,minify:true,outdir:'web',legalComments:'inline'})
const asset = ext => result.outputFiles.find(f=>f.path.endsWith(ext)).text
const css = asset('.css').replace(/\bbody\s*\{/g,':host{') +
  ':host{display:block}#root,main{height:100%;width:100%;position:relative;overflow:hidden}'
  + readFileSync('ui/panel.css','utf8')
writeFileSync('web/client.js', `window.__ModuleLoader__.load({id:"dsh-flow-canvas",factory:require=>{
const React=require("react"),css=${JSON.stringify(css)};
${asset('.js')}
${readFileSync('ui/panel.js','utf8')}
return {inject,apply}
},meta:()=>({stylesheets:{}})});`)
