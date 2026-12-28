import React,{useState} from 'react'
import {Methods} from './methods.jsx'
import {validateMap} from '../skill/scripts/schema.mjs'
import './library.css'

const key='knowledge-library:1:'+location.pathname
function read(name,otherwise){
 try{return JSON.parse(localStorage.getItem(key+name)??'null')??otherwise}catch{return otherwise}
}
function save(name,value){
 try{localStorage.setItem(key+name,JSON.stringify(value));return true}catch{return false}
}
const id=m=>JSON.stringify([m.title,m.source||m.citation])
const category=m=>typeof m.category==='string'&&m.category.trim()||'未分类'
const progress=new Map()
function stateFor(m,failed){
 const k=':pos:'+id(m)
 if(!progress.has(k)){
  const pos=read(k,{})
  pos.save=()=>{if(!save(k,pos))failed()}
  progress.set(k,pos)
 }
 return progress.get(k)
}
export function Library({builtins}){
 const [extra,add]=useState(()=>read(':imports',[]).filter(m=>{try{return validateMap(m)}catch{return false}}))
 const [current,change]=useState(()=>read(':last',id(builtins[0])))
 const [err,report]=useState(''),[query,search]=useState(''),[collapsed,fold]=useState(()=>innerWidth<800||read(':hidden',false))
 const all=[...builtins,...extra],active=all.find(m=>id(m)===current)||all[0]
 const filtered=all.filter(m=>[m.title,m.summary,m.question,category(m)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const groups=[...new Set(filtered.map(category))]
 function failed(){report('浏览器无法保存到本机，本次打开期间仍可切换。')}
 function usePaper(m){
   change(id(m));if(!save(':last',id(m)))failed()
   if(innerWidth<800)fold(true)
 }
 function toggle(){fold(!collapsed);save(':hidden',!collapsed)}
 async function importMap(e){
   try{
     const file=e.target.files[0];if(!file)return
     const doc=JSON.parse((await file.text()).replace(/^\uFEFF/,''));validateMap(doc)
     const duplicate=all.find(m=>id(m)===id(doc))
     if(duplicate){report('已在库中，已切换至原图。');usePaper(duplicate);return}
     const next=[...extra,doc];report('');if(!save(':imports',next))failed()
     add(next);search('');usePaper(doc)
   }catch(ex){report(ex.message)}
   finally{e.target.value=''}
 }
 const pos=stateFor(active,failed)
 return <div className={'library '+(collapsed?'hiddenShelf':'')}>
 {!collapsed&&<div className="paperShelf">
 <div className="shelfTitle"><strong>论文库</strong><small>{all.length} 篇</small><button aria-label="收起论文库" onClick={toggle}>«</button></div>
 <input type="search" placeholder="搜索论文或方向" aria-label="搜索论文" value={query} onChange={e=>search(e.target.value)}/>
 <div className="paperList">{groups.map(group=><div key={group}><h3>{group}</h3>
 {filtered.filter(m=>category(m)===group).map(m=><button className="paperLink" aria-current={active===m?'page':undefined} key={id(m)} onClick={()=>usePaper(m)}>
 <div>▤</div><div><b>{m.title}</b><small>{stateFor(m,failed).where||'方法总览'}</small></div></button>)}</div>)}
 {!groups.length&&<p>没有匹配的论文</p>}</div>
 <label className="addPaper">＋ 导入方法图<input type="file" hidden accept=".json" onChange={importMap}/></label>
 <small className="localHint">JSON 文件 · 仅保存在本机</small>
 </div>}
 {err&&<button className="shelfNotice" onClick={()=>report('')}>{err}　×</button>}
 <Methods key={id(active)} maps={[active]} memory={pos} menu={collapsed?<button className="showShelf" onClick={toggle}>☰ 论文库</button>:null}/>
 </div>
}
