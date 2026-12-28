import {Library} from './library.jsx'
import React from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {Methods} from './methods.jsx'
import {validateMap} from '../skill/scripts/schema.mjs'
const m=JSON.parse(document.getElementById('paper').textContent)
const library=Array.isArray(m)
if(library)m.forEach(validateMap);else validateMap(m)
document.title=(library?'我的论文库':m.title)+' · Knowledge Accelerator'
createRoot(document.querySelector('#root')).render(library?<Library builtins={m}/>:<Methods maps={[m]}/>)
