import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const path=fileURLToPath(new URL('./plugin.js',import.meta.url)).replaceAll('\\','/')
writeFileSync('local.patch.yml','- insert:\n    - id: knowledge-accelerator\n      name: '+JSON.stringify(path)+'\n')
process.exitCode=spawnSync('dsh web --patch ./local.patch.yml --port 3099',{shell:true,stdio:'inherit'}).status??1
