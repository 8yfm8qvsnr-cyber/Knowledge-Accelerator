import {Datasets} from './datasets.jsx'
import React,{useState,useEffect,useRef} from 'react'
import ELK from 'elkjs/lib/elk.bundled.js'
import {validateMap} from '../skill/scripts/schema.mjs'
import './methods.css'
const engine=new ELK()
const colors={flow:'#4c8176',condition:'#bd771f',loop:'#8152bc',state:'#3576ac',uncertain:'#8d8d89'}
export async function layout(g){
 const children=g.nodes.map(n=>({id:'n_'+n.id,width:202,height:110}))
 const edges=g.edges.map(([a,b,label,kind],i)=>({id:'e'+i,sources:['n_'+a],targets:['n_'+b],labels:label?[{text:label,width:Math.min(180,12*Array.from(label).length+14),height:22}]:[]}))
 const model=await engine.layout({id:'graph',layoutOptions:{
 'elk.algorithm':'layered','elk.direction':g.direction==='down'?'DOWN':'RIGHT',
 'elk.edgeRouting':'ORTHOGONAL','elk.spacing.nodeNode':'40','elk.layered.spacing.nodeNodeBetweenLayers':'53',
 'elk.layered.spacing.edgeNodeBetweenLayers':'22','elk.layered.considerModelOrder.strategy':'NODES_AND_EDGES',
 'elk.padding':'[top=30,left=27,bottom=30,right=27]'},children,edges})
 return model
}
function Diagram({graph,select,active,memory,level,page}){
 const [shape,draw]=useState(),[zoom,setZoom]=useState(()=>memory?.positions?.[level]?.zoom||1),[width,resize]=useState(1000),[err,setErr]=useState('')
 const scroller=useRef(null),drag=useRef()
 useEffect(()=>{const el=scroller.current,observer=new ResizeObserver(()=>resize(el.clientWidth));observer.observe(el);return()=>observer.disconnect()},[])
 useEffect(()=>{let dead=false;draw(null);setErr('');layout(graph).then(m=>{if(!dead){draw(m)}}).catch(e=>{if(!dead)setErr(e.message)});return()=>{dead=true}},[graph])
 const ready=useRef(false)
 React.useLayoutEffect(()=>{
   if(!shape||!memory)return
   const el=scroller.current,outer=page.current
   const saved=memory.positions?.[level]||{}
   el.scrollTo(saved.x||0,saved.y||0);outer.scrollTop=saved.top||0
   ready.current=true
   return ()=>{ready.current=false}
 },[shape])
 React.useLayoutEffect(()=>{
   if(!memory||!shape||!ready.current)return
   const el=scroller.current,outer=page.current
   function remember(){
     if(!ready.current)return
     memory.positions??={}
     memory.positions[level]={zoom,x:el.scrollLeft,y:el.scrollTop,top:outer.scrollTop}
     memory.save()
   }
   remember()
   el.addEventListener('scroll',remember);outer.addEventListener('scroll',remember)
   window.addEventListener('pagehide',remember)
   return ()=>{el.removeEventListener('scroll',remember);outer.removeEventListener('scroll',remember);window.removeEventListener('pagehide',remember)}
 },[shape,zoom])
 const scale=shape?Math.max(.69,Math.min(1.17,width/shape.width))*zoom:1
 const [hover,over]=useState('')
 return <div className="diagramWrap">
 <div className="diagramTools"><small>{graph.nodes.length} 个节点　{graph.edges.length} 条连接</small><span/>
 {Object.keys(colors).filter(k=>graph.edges.some(e=>(e[3]||'flow')===k)).map((k,i)=><small key={k} style={{color:colors[k]}}>━ {({flow:'数据',condition:'条件',loop:'循环',state:'状态',uncertain:'待确认'})[k]}</small>)}
 <button onClick={()=>setZoom(Math.max(.35,zoom/1.2))}>−</button><button onClick={()=>{if(shape)setZoom(Math.min(1,width/shape.width)/Math.max(.69,Math.min(1.17,width/shape.width)))}}>全图</button><button onClick={()=>setZoom(Math.min(2,zoom*1.2))}>＋</button></div>
 <div className="paperScroll" ref={scroller} onPointerDown={e=>{if(e.target.closest('button')||e.pointerType!=='mouse')return;const el=e.currentTarget;el.setPointerCapture(e.pointerId);drag.current=[e.clientX+el.scrollLeft,e.clientY+el.scrollTop]}} onLostPointerCapture={()=>drag.current=null} onPointerMove={e=>{if(drag.current)e.currentTarget.scrollTo(drag.current[0]-e.clientX,drag.current[1]-e.clientY)}}>
 {err||(!shape?'正在排版…':<div style={{width:shape.width*scale,height:shape.height*scale,margin:'auto',position:'relative',overflow:'hidden'}}>
 <div className="sheet" style={{width:shape.width,height:shape.height,transform:'scale('+scale+')'}}>
 <svg width={shape.width} height={shape.height}>
 <defs>{Object.entries(colors).map(([k,c])=><marker key={k} id={'tip_'+k} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill={c} d="M0 0L6 3 0 6Z"/></marker>)}</defs>
 {shape.edges.map(e=>{
 const [a,b,label,k='flow']=graph.edges[+e.id.slice(1)],selected=[a,b].includes(hover||active?.id)
 return <g key={e.id} opacity={hover&&!selected?0.35:1}>
 {e.sections?.map((s,i)=><path key={i} d={'M'+[s.startPoint,...s.bendPoints||[],s.endPoint].map(p=>p.x+' '+p.y).join(' L')} markerEnd={'url(#tip_'+k+')'} fill="none" stroke={colors[k]} strokeWidth={selected?2.8:1.9} strokeLinejoin="round" strokeDasharray={['loop','uncertain'].includes(k)?'6 4':undefined}/>)}
 {label&&e.labels.map((l,i)=><text key={i} x={l.x+l.width/2} y={l.y+15} fontSize="12" fill={colors[k]} textAnchor="middle" stroke="white" strokeWidth="4" paintOrder="stroke">{label}</text>)}
 </g>})}</svg>
 {shape.children.map(o=>{
 const n=graph.nodes.find(n=>'n_'+n.id===o.id)
 return <button style={{left:o.x,top:o.y,width:o.width,height:o.height}} className={'paperNode '+(!graph.edges.some(e=>e[0]===n.id)?'sink':n.detail?'expandable':'leaf')} key={n.id} title={n.title} aria-pressed={active===n} onMouseEnter={()=>over(n.id)} onMouseLeave={()=>over('')} onClick={()=>select(n)}>
 <small>{n.evidence}</small><i>{n.detail?'＋':'↗'}</i><b>{n.title}</b><span>{n.subtitle||n.result||n.operation}</span></button>
 })}
 </div></div>)}</div></div>
}
const paperId=m=>m.paperKey||JSON.stringify([m.title,m.source||m.citation])
export function Methods(props){
 const {maps,session}=props
 const [custom,setCustom]=useState(session?.custom||[])
 const [selected,choose]=useState(session?.selected)
 const all=[...custom,...maps.filter(m=>!custom.some(x=>paperId(m)===paperId(x)))]
 const idx=Math.max(0,all.findIndex(m=>paperId(m)===selected))
 const m=all[idx],id=m&&paperId(m)
 function change(i,doc){
   if(doc){
     const next=[doc,...custom.filter(x=>paperId(x)!==paperId(doc))]
     setCustom(next)
     if(session)session.custom=next
   }
   const key=paperId(doc||all[i])
   if(session)session.selected=key
   choose(key)
 }
 if(session&&!session.positions.has(id))session.positions.set(id,{save(){}})
 return <Paper key={id+':'+custom.length} {...props} all={all} m={m} idx={idx} change={change} memory={session?.positions.get(id)||props.memory}/>
}
function Paper({embedded,full,replay,online,nodes=[],memory,menu,all,m,idx,change}){
 const page=useRef()
 const [dataView,setDataView]=useState((memory?.dataView===true||memory?.dataView==='数据与复现')?({4:'公开资源',5:'复现结果'}[memory.dataSection]||'数据要求'):memory?.dataView||false)
 const initial=React.useMemo(()=>{
   const path=[];let g=m
   for(const key of memory?.path||[]){
     const n=g?.nodes.find(n=>n.id===key)
     if(!n?.detail)break
     path.push(n);g=n.detail
   }
   return {path,active:g?.nodes.find(n=>n.id===memory?.active)||null}
 },[])
 const [path,go]=useState(initial.path),[active,select]=useState(initial.active),[error,warn]=useState('')

 const graph=path.at(-1)?.detail||m
 const variant=nodes.find(n=>n.id===m?.variant&&n.alternativeOf)
 const level=JSON.stringify(path.map(n=>n.id))
 React.useLayoutEffect(()=>{
   if(!memory)return
   memory.path=path.map(n=>n.id)
   memory.active=active?.id||null
   memory.dataView=dataView;memory.where=dataView||active?.title||path.at(-1)?.title||'方法总览'
   memory.save()
 },[path,active,dataView])
 function navigate(next){select(null);go(next)}

 useEffect(()=>{const key=e=>{if(e.key==='Escape'){if(dataView)setDataView(false);else if(active)select(null);else navigate(path.slice(0,-1))}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[active,path,dataView])
 async function load(e){
 try{const doc=JSON.parse((await e.target.files[0].text()).replace(/^\uFEFF/,''));validateMap(doc);change(0,doc);warn('')}catch(x){warn(x.message)}e.target.value=''
 }
 return <div className="methods" ref={page}>
 <nav>{menu}<strong><em>⌘</em> Knowledge Accelerator</strong><small>{full?(online?(embedded?'● Harness 在线':'● 本地画布'):'离线'):'离线交互图'}</small><span/>
 {m&&<div className="viewChoices">{['方法图','数据要求','公开资源','复现结果'].map((name,i)=>
 <button key={name} aria-pressed={(dataView||'方法图')===name} onClick={()=>setDataView(i?name:false)}>
 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d={['M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3M12 12v6h3','M3 5h18v14H3zM3 10h18M3 15h18M10 10v9','M3 6h7l2 3h9v11H3z','M3 3v18h18M8 17v-6M13 17V5M18 17V9'][i]}/></svg>
 {name}</button>)}</div>}
 {all.length>1&&<select aria-label="选择论文" value={idx} onChange={e=>change(+e.target.value)}>{all.map((x,i)=><option key={i} value={i}>{x.title}</option>)}</select>}
 {(embedded||!memory)&&<label className="pickPaper">打开图谱<input hidden type="file" accept=".json" onChange={load}/></label>}
 {variant&&replay&&<button className="playbranch" onClick={()=>replay(variant.id)}>▶ {variant.label} 推演</button>}
 {full&&<button onClick={full}>{embedded?'完整画布':'完整画布 ↗'}</button>}</nav>
 <div className="methodBody">{error&&<p role="alert">{error}</p>}
 {m&&dataView?<Datasets view={dataView} switchView={setDataView} key={paperId(m)} paper={m} memory={memory} page={page}/>:m?<><div className="methodKicker"><button onClick={()=>navigate([])}>{m.title}　/　方法框架</button>
 {path.map((n,i)=><React.Fragment key={i}> › <button onClick={()=>navigate(path.slice(0,i+1))}>{n.title}</button></React.Fragment>)}</div>
 <h1>{path.at(-1)?.title||m.question}</h1>
 <p>{path.at(-1)?.operation||m.summary}</p>
 {path.length>0&&<button className="back" onClick={()=>navigate(path.slice(0,-1))}>← 返回上层</button>}
 <Diagram page={page} memory={memory} level={level} key={level} graph={graph} select={n=>select(n===active?null:n)} active={active}/>
 {active?<div className="explain" key={active.id}>
 <div><small>{active.evidence}</small><h2>{active.title}</h2>{active.detail&&<button className="primary" onClick={()=>navigate([...path,active])}>展开算法 →</button>}</div>
 {['目的','方法','输出'].map((x,i)=><div key={x}><b>{x}</b><p>{[active.purpose,active.operation,active.result][i]||'未单独说明'}</p>{i===1&&active.formula&&<code>{active.formula}</code>}</div>)}
 {active.uncertainty&&<p className="uncertain">待核对 · {active.uncertainty}</p>}
 </div>:<div className="mapHint">点击节点读细节。带 ＋ 的节点可以展开，用 Esc 返回。拖动画布可查看其他区域。</div>}
 <div className="methodFoot">{m.source?<a href={m.source} target="_blank" rel="noreferrer">{m.citation} ↗</a>:<small>{m.citation}</small>}<span>{m.notice}</span></div></>:<div role="status"><h1>暂无方法图</h1><p>可通过「打开图谱」导入方法图 JSON 文件。</p></div>}
 </div></div>
}
