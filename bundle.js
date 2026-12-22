// Run with npm run bundle. The shipped package has no runtime npm dependencies.
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,cpSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const manifest=JSON.parse(readFileSync('package.json','utf8'))
const staging=mkdtempSync(join(tmpdir(),'ka-build-'))
const dist=resolve('dist')
mkdirSync(dist,{recursive:true})
for(const file of manifest.files)cpSync(file,join(staging,file),{recursive:true})
const server=join(staging,'server.js')
const source=readFileSync(server,'utf8')
const ref="new URL('../dist/g6.min.js',import.meta.resolve('@antv/g6'))"
if(!source.includes(ref))throw Error('G6 asset route changed')
writeFileSync(server,source.replace(ref,"new URL('./g6.min.js',import.meta.url)"))
copyFileSync('node_modules/@antv/g6/dist/g6.min.js',join(staging,'g6.min.js'))
copyFileSync('node_modules/@antv/g6/LICENSE',join(staging,'G6-LICENSE'))
copyFileSync('INSTALL.md',join(staging,'README.md'))
manifest.files.push('g6.min.js','G6-LICENSE')
delete manifest.dependencies
delete manifest.devDependencies
manifest.scripts={start:'node server.js'}
writeFileSync(join(staging,'package.json'),JSON.stringify(manifest,null,2))
execFileSync(process.execPath,[process.env.npm_execpath,'pack','--ignore-scripts','--pack-destination',dist],{cwd:staging,stdio:'inherit'})
console.log('Built',manifest.name,manifest.version)

