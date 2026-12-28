import {score} from '../skill/scripts/results.mjs'
import {Runs} from './runs.jsx'
import React,{useState,useLayoutEffect} from 'react'
import './datasets.css'

function Table({columns,rows}){
 return <div className="dataTable"><table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
}
export function Datasets({paper,memory,page,view,switchView}){
 const all=paper.datasets||[]
 const [key,pick]=useState(memory?.dataset),[tab,show]=useState(memory?.dataSection<4?memory.dataSection:0)
 const section=view==='公开资源'?4:view==='复现结果'?5:tab
 const d=all.find(x=>x.id===key)||all[0]
 useLayoutEffect(()=>{
   if(!d)return
   const el=page.current
   if(!el)return
   const id=JSON.stringify([d.id,section])
   el.scrollTop=memory?.dataScroll?.[id]||0
   if(!memory)return
   memory.dataset=d.id;memory.dataSection=tab;memory.save()
   const save=()=>{memory.dataScroll??={};memory.dataScroll[id]=el.scrollTop;memory.save()}
   el.addEventListener('scroll',save)
   return()=>el.removeEventListener('scroll',save)
 },[d,section])
 if(!d){
   const [title,description]=section===4
     ? ['暂无公开资源记录','尚未收录这篇论文的数据集、代码仓库或下载链接。资源是否公开仍待核实。']
     : section===5
       ? ['暂无复现结果','这篇论文还没有本地实验记录。完成复现并保存结果后，可在这里查看实测指标。']
       : ['暂未整理数据要求','这篇论文尚未收录输入字段、样本规模和评估口径。可先查阅原文的实验设置。']
   return <div className="dataset" role="status">
     <div className="methodKicker">{paper.title}　/　{view}</div>
     <h1>{title}</h1><p>{description}</p>
   </div>
 }
 const run=d.runs?.[0]
 const result=run&&score(run)
 function download(){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({paper:paper.title,source:paper.source,dataset:d},null,2)],{type:'application/json'}))
   a.download=paper.title+'-'+d.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 return <div className="dataset">
 <div className="dataHead"><div><div className="methodKicker">{paper.title}　/　{view}</div><h1>{d.title}</h1></div>
 <button onClick={download}>↓ 导出数据卡</button></div>
 <div className="sets">{all.map(x=><button key={x.id} aria-pressed={x.id===d.id} onClick={()=>pick(x.id)}>{x.name}{section===5?' · '+(x.runs?.length||0):''}</button>)}</div>
 {section<4&&<>
 <div className="overview">
 <div><h2>输入与评估</h2><div className="grain">{[d.fields[0]?.[1]||'待核实',d.size,d.unit,d.scoring].map((value,i)=><div key={i}><small>{['输入格式','数据规模','一条样本','评估单位'][i]}</small><b>{value}</b></div>)}</div>
 <p className="dataSummary">{d.rule}</p>
 </div>
 <button className="resultLink" onClick={()=>switchView('复现结果')}>
 <h2>复现结果　→</h2>
 {run?<><small>{run.name}</small><div>F1　<b>{result.f1?.toFixed(3)??'—'}</b></div>
 命中 {result.groups[0].length} / {run.truth.length} 条真值边 · SHD {result.shd}
 <small>{d.runs.length>1?'首个批次 · ':''}查看逐边对照 →</small></>:<small>当前数据集暂无实测记录</small>}
 </button></div>
 <div className="datasetTabs">{['字段与结构','数据处理','评估口径','待核实'].map((t,i)=><button key={t} aria-pressed={i===section} onClick={()=>show(i)}>{t}{i===3?' · '+d.gaps.length:''}</button>)}</div></>}
 {section===5&&<Runs key={d.id} runs={d.runs}/>}
 {section===0&&<><Table columns={['数据对象','逻辑类型 / 形状','用途与对齐规则','依据']} rows={d.fields}/>
 <p className="suggestion"><b>建议的文件组织</b>　{d.files}</p><small>字段名和形状用于说明逻辑结构。文件组织为复现建议，文件抽查范围见公开资源。</small></>}
 {section===1&&<Table columns={['步骤','执行口径','依据']} rows={d.steps}/>}
 {section===2&&<><Table columns={['指标 / 方案','如何计算或比较','论文报告值','依据']} rows={d.metrics}/><p>{d.interpretation}</p><small>此处仅展示论文报告值。本机运行记录请查看「复现结果」。</small></>}
 {section===4&&(d.resources?<><p className="suggestion"><strong>{d.resources.verdict}</strong></p>
 <Table columns={['用途','资源','状态','核查范围与下一步']} rows={d.resources.items.map(x=>[x.kind,x.url?<a href={x.url} target="_blank" rel="noreferrer">{x.label} ↗</a>:x.label,<span className="availability" data-ok={x.status==='已核验'}>{x.status}</span>,x.note])}/>
 <small>核查日期 {d.resources.checked}　·　资源状态仅说明可用性。实验结果单独列出。</small></>:<p>当前数据集暂无资源核查记录，数据和代码的公开情况待确认。</p>)}
 {section===3&&<><p>以下条件需要在运行前核实。论文未明确的值不能直接用默认参数代替。</p><Table columns={['缺口','需要检查什么']} rows={d.gaps}/></>}
 <div className="methodFoot">{paper.source&&<a href={paper.source.split('#')[0]+'#page='+d.page} target="_blank" rel="noreferrer">查看原文 · PDF 第 {d.page} 页 ↗</a>}<span>{d.evidence}</span></div>
 </div>
}
