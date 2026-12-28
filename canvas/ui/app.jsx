import examples from '../method-examples/Library.json'
function withExamples(maps){
 const same=(a,b)=>a.source===b.source&&a.title===b.title
 return [...maps.map(m=>m.datasets?m:{...m,datasets:examples.find(b=>same(m,b))?.datasets}),...examples.filter(b=>!maps.some(m=>same(m,b)))]
}
import {validateMap} from '../skill/scripts/schema.mjs'
import {Methods} from './methods.jsx'
import {arrange,route} from './layout.js'
import {Focus,edgeTypes} from './focus.jsx'
import React,{useState as use,useEffect as effect} from 'react'
import {createRoot} from 'react-dom/client'
import {ReactFlow,ReactFlowProvider,Handle,Position,Background,useReactFlow,applyNodeChanges,MarkerType} from '@xyflow/react'
import ELK from 'elkjs/lib/elk.bundled.js'
import '@xyflow/react/dist/style.css'
import './style.css'
const id=()=>crypto.randomUUID(),kinds=['数据','条件','回边','状态'],colors=['#45796e','#cb8934','#8060bc','#498ec0'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function Card({data:d}){
 return <div className={'card '+(d.group?'group ':'')+(d.frame?'frame ':'')+d.diff}>
 <Handle type="target" position={Position.Left}/><header><i>{d.group?'▦':d.order==='B'?'B':d.order?String(d.order).padStart(2,'0'):'◇'}</i><b>{d.label}</b>{d.group&&<button className="nodrag" onClick={e=>{e.stopPropagation();d.toggle()}}>{d.closed?'＋':'−'}</button>}</header>
 {!d.frame&&<small>{d.group?d.count+' 个子项':d.note||'双击编辑详情'}</small>}
 <Handle type="source" position={Position.Right}/></div>
}
const types={card:Card}
function Follow({current,origin,boxes,step,focus,representative}){
 const rf=useReactFlow()
 effect(()=>{
   if(step===1&&origin.parent&&boxes.has(origin.parent)){focus(origin);return}
   const target=boxes.get(representative(current.id))
   if(target)rf.fitBounds({x:target.x,y:target.y,width:target.w,height:target.h},{padding:.28,duration:360,maxZoom:1.1})
 },[step,current.id,origin.id])
 return null
}
function App({bridge}){
 const surface=React.useRef(null)
 const [paperNotice,notifyPaper]=use(''),[readerKey,refreshReader]=use(0)
 const [mode,view]=use('methods'),[maps,setMaps]=use([]),[target,aim]=use(null)

 const limit=React.useRef(0);const [local,setLocal]=use(false),[branch,selectBranch]=use(null),request=React.useRef(null),rf=useReactFlow(),[s,set]=use(null),[online,on]=use(false),[sel,pick]=use([]),[err,warn]=use(''),[drag,move]=use(null),[hist,show]=use(false),[compare,cmp]=use(null),[step,play]=use(0),[draft,edit]=use(null),[kind,line]=use('数据')
 effect(()=>{
   let live=true
   let sequence=0
   const load=async event=>{
     const ticket=++sequence
     try{
     const r=bridge?null:await fetch('papers.json',{cache:'no-store'})
     if(r&&!r.ok)return
     const data=bridge?await bridge.call('papers'):await r.json()
     if(!live||ticket!==sequence)return
     const valid=data.filter(m=>{try{return validateMap(m)>0}catch{return false}})
     setMaps(valid)
     const key=bridge?.nextPaper
     if(key){
       const m=valid.find(m=>m.paperKey===key)
       if(!m)throw Error('找不到新方法图')
       bridge.nextPaper=null
       bridge.reader.selected=key
       bridge.reader.positions.delete(key)
       refreshReader(v=>v+1)
       notifyPaper('方法图已保存 · '+m.title)
     }
   }catch{if(live&&bridge?.nextPaper)notifyPaper('方法图加载失败，切回窗口重试')}}
   const unsub=bridge?.subscribePaper(event=>{
     if(event.status==='ready'){bridge.nextPaper=event.key;load()}
     else notifyPaper(({detected:'检测到单篇论文，等待 Harness 读取正文。若未生成，请查看对话中的权限或工具提示。',reading:'Harness 已接收论文，等待方法图。',unavailable:'未取得方法正文，请在对话中补充可读取的全文。'})[event.status])
   })
   load();window.addEventListener('focus',load)
   return()=>{live=false;unsub?.();window.removeEventListener('focus',load)}
 },[])
 effect(()=>{
   if(bridge)return bridge.watch(state=>{set(state);on(true);move(null);cmp(null);play(0)},()=>on(false))
   let es=new EventSource('events');es.onerror=()=>on(false);es.onmessage=e=>{set(JSON.parse(e.data));on(true);move(null);cmp(null);play(0)};return()=>es.close()},[])
 effect(()=>{if(err){let t=setTimeout(()=>warn(''),5000);return()=>clearTimeout(t)}},[err])
 effect(()=>{if(step>0&&step<(branch?limit.current:(s?.g.nodes.length||0))){let t=setTimeout(()=>play(step+1),branch?850:400);return()=>clearTimeout(t)}},[step])
 effect(()=>{if(!s?.g.nodes.length||mode==='replay')return;const t=setTimeout(()=>rf.fitView({padding:.2,maxZoom:1,duration:320}),70);return()=>clearTimeout(t)},[!!s?.g.nodes.length,!!s?.pending,compare])
 effect(()=>{
 if(!s||s.pending||compare||mode==='methods')return
 const t=setTimeout(()=>{
   if(mode==='replay'){pick([]);selectBranch(target);play(1)}
   else rf.fitView({padding:.19,maxZoom:1.1,duration:320})
 },120)
 return ()=>clearTimeout(t)
 },[mode,target,!!s?.pending,!!compare])
 if(!s)return <center>连接 Harness…</center>

 const preview=s.pending||compare,map=maps.length>0||!!bridge
 const playing=mode==='replay'&&!preview&&s.g.nodes.some(n=>n.id===target)
 const locked=!!preview||!online||playing
 const parents=new Set()
 if(playing){
   let n=s.g.nodes.find(x=>x.id===target)
   while(n?.parent&&!parents.has(n.parent)){parents.add(n.parent);n=s.g.nodes.find(x=>x.id===n.parent)}
 }
 const base=playing?{...s.g,nodes:s.g.nodes.map(n=>n.group?{...n,closed:!parents.has(n.id)}:n)}:s.g,g=preview?.g||base
 function switchMode(next){play(0);selectBranch(null);pick([]);move(null);edit(null);show(false);view(next)}
 function startReplay(id){aim(id);switchMode('replay')}
 const merge=k=>[...g[k],...base[k].filter(x=>!g[k].some(y=>y.id===x.id))]
 const ns=merge('nodes'),es=merge('edges'),node=i=>ns.find(n=>n.id===i),all=[...ns,...es],cur=sel.length===1&&all.find(x=>x.id===sel[0])
 const diff=x=>{if(!preview)return '';let a=[...base.nodes,...base.edges].find(y=>x.id===y.id),b=[...g.nodes,...g.edges].find(y=>x.id===y.id);return !a?'added':!b?'removed':!same(a,b)?'changed':''}
 const chain=n=>{let a=[];while(n?.parent&&!a.includes(n.parent)){a.push(n.parent);n=node(n.parent)}return a}
 const rep=i=>chain(node(i)).filter(j=>node(j)?.closed).at(-1)||i
 const kids=n=>ns.filter(x=>chain(x).includes(n.id))
 const visible=ns.filter(x=>rep(x.id)===x.id)
 let reached=new Set(preview?all.filter(diff).flatMap(x=>x.source?[x.target,base.edges.find(e=>e.id===x.id)?.target].filter(Boolean):[x.id]):sel.flatMap(i=>node(i)?[i]:[es.find(e=>e.id===i)?.target].filter(Boolean)))
 let layers=[...reached].map(x=>[x])
 for(let i of reached){for(let j of [...(node(i)?.group?kids(node(i)).map(x=>x.id):[]),...[...es,...base.edges].filter(e=>e.source===i).map(e=>e.target)])if(!reached.has(j)){reached.add(j);layers.push([j])}}
 const variant=ns.find(n=>n.alternativeOf&&boxesVisible(n)),selectedBranch=node(branch)
 function boxesVisible(n){return rep(n.id)===n.id}
 const tracing=!!(step&&selectedBranch?.alternativeOf)
 if(tracing){
   reached=new Set([branch])
   for(const i of reached)for(const e of es)if(e.source===i&&e.kind!=='回边'&&e.kind!=='状态'&&!e.controlOnly)reached.add(e.target)
   layers=[...reached].filter(i=>i===branch||!node(i)?.controlOnly).map(i=>[i]);limit.current=layers.length
 }
 const hot=new Set(layers.slice(0,step|| (preview?Infinity:0)).flat().map(rep))
 async function send(action,g,id,rev=s.rev){
 if(!online)return
 try{if(bridge){await bridge.edit({action,rev,g,id});return true}let r=await fetch('edit',{method:'POST',body:JSON.stringify({action,rev,g,id})});if(!r.ok)throw Error(await r.text());return true}catch(e){warn(e.message);move(null)}
 }
 const save=(nodes,edges=g.edges)=>!locked&&send('edit',{nodes,edges})
 const update=(x,p)=>x.source?save(ns,es.map(e=>e===x?{...e,...p}:e)):save(ns.map(n=>n===x?{...n,...p}:n))

 const boxes=arrange(visible),rect=n=>boxes.get(n.id)
 const current=tracing?node(layers[Math.min(step,layers.length)-1][0]):null
 function replay(n){
   pick([]);show(false);selectBranch(n.id);play(1)
   if(step===1&&branch===n.id)focusBranch(n)
 }
 function focusBranch(n){
   const parent=rect(node(n.parent))
   if(!parent){rf.fitView({nodes:[{id:n.id}],maxZoom:1,duration:300});return}
   const {clientWidth:innerWidth,clientHeight:innerHeight}=surface.current
   const zoom=Math.max(.08,Math.min(1.13,(innerWidth-240)/parent.w,(innerHeight-220)/parent.h))
   rf.setViewport({x:innerWidth/2+45-(parent.x+parent.w/2)*zoom,y:innerHeight/2-(parent.y+parent.h/2)*zoom,zoom},{duration:460})
 }
 async function toggle(n){
   if(locked)return
   const q={id:n.id,rev:s.rev,open:!!n.closed,parent:n.parent,viewport:rf.getViewport()}
   request.current=q
   pick([]);show(false);play(0)
   if(!await update(n,{closed:!n.closed})&&request.current===q)request.current=null
 }
 const nodes=visible.sort((a,b)=>chain(a).length-chain(b).length).map(n=>{
 const {x,y,w,h}=rect(n),children=kids(n)
 return {id:n.id,type:'card',position:{x,y},style:{width:w,height:h},selected:sel.includes(n.id),className:[hot.has(n.id)?'lit':'',n.alternativeOf?'alternative':'',current?.id===n.id?'now':''].join(' '),data:{...n,count:children.length,frame:!n.closed&&children.length>0,diff:diff(n)||children.map(diff).find(Boolean)||'',order:rect(n).order,toggle:()=>toggle(n)}}
 })
 const edges=es.flatMap(e=>{
 const source=rep(e.source),target=rep(e.target),c=diff(e),color=({added:'#19a577',removed:'#df5555',changed:'#e69224'})[c]||colors[kinds.indexOf(e.kind)],active=(hot.has(source)||tracing&&node(source)?.controlOnly&&reached.has(source)&&hot.has(target))&&(hot.has(target)||tracing&&node(target)?.controlOnly&&reached.has(target))&&(!tracing||e.kind!=='回边')
 if(source===target&&e.source!==e.target)return []
 const a=boxes.get(source),b=boxes.get(target)
 if(e.summary&&(!tracing||!hot.has(source)))return []
 const grid=a?.grid&&b?.grid&&node(source).parent===node(target).parent&&source!==target
 const alt=node(source)?.alternativeOf||node(target)?.alternativeOf
 let path=grid?route(a,b,e.kind==='回边'):null
 if(grid&&b.alt)path=[[a.x+103,a.y+90],[a.x+103,b.y+45],[b.x,b.y+45]]
 if(grid&&a.alt)path=[[a.x+103,a.y+90],[a.x+103,b.y-32],[b.x+103,b.y-32],[b.x+103,b.y]]
 if(grid&&!alt&&a.x===b.x&&b.y-a.y>240)path=[[a.x+206,a.y+45],[a.x+245,a.y+45],[a.x+245,b.y+45],[b.x+206,b.y+45]]
 if(e.summary&&a&&b&&source!==target){const p=boxes.get(node(source).parent);if(p)path=[[a.x+103,a.y+90],[a.x+103,p.y+p.h-22],[p.x-16,p.y+p.h-22],[p.x-16,b.y+45],[b.x,b.y+45]]}
 return [{...e,source,target,data:path?{path}:undefined,selected:sel.includes(e.id),type:path?'grid':e.kind==='回边'?'smoothstep':'default',label:e.summary?null:[e.kind==='数据'?'':e.kind,e.note].filter(Boolean).join(' · '),labelStyle:{fill:color},animated:active,style:{stroke:active?'#008871':alt?'#d77b22':color,strokeWidth:sel.includes(e.id)||active?3.5:2,strokeDasharray:e.kind==='回边'||c==='removed'?'6 5':''},markerEnd:{type:MarkerType.ArrowClosed,color}}]
 })
 function add(group=false){
 const bounds=surface.current.getBoundingClientRect()
 let {x,y}=rf.screenToFlowPosition({x:bounds.left+bounds.width*.48,y:bounds.top+bounds.height*.46})
 while(ns.some(n=>Math.abs(n.x-x)<210&&Math.abs(n.y-y)<95)){x+=32;y+=120}
 const n={id:id(),label:group?'新模块':'节点 '+(ns.length+1),x,y,group}
 const wrap=group?sel.filter(i=>node(i)&&!chain(node(i)).some(j=>sel.includes(j))):[]
 if(wrap.length)n.parent=node(wrap[0]).parent
 save([...ns.map(a=>wrap.includes(a.id)?{...a,parent:n.id}:a),n]);pick([n.id])
 }
 async function replace(){
 const old=node(draft.id),next=node(draft.swap)
 if(!next||locked||draft.rev!==s.rev)return warn('请重新选择替代项')
 const drop=new Set([old.id,...kids(old).map(n=>n.id)])
 const edges=[]
 for(const e of es){
 if(drop.has(e.source)&&drop.has(e.target))continue
 if([e.source,e.target].some(i=>drop.has(i)&&i!==old.id))return warn('子项仍有跨层连线，请先改接到模块端口')
 edges.push({...e,source:e.source===old.id?next.id:e.source,target:e.target===old.id?next.id:e.target})
 }
 const nodes=ns.filter(n=>!drop.has(n.id))
 if(await send('replace',{nodes,edges})){edit(null);pick([next.id]);setTimeout(()=>play(1),200)}
 }
 function remove(){
 const drop=sel.filter(node)
 save(ns.filter(n=>!drop.includes(n.id)).map(n=>drop.includes(n.parent)?{...n,parent:chain(n).find(i=>!drop.includes(i))}:n),es.filter(e=>![e.id,e.source,e.target].some(x=>sel.includes(x))));pick([])
 }
 async function layout(){
 const result=await new ELK().layout({id:'root',layoutOptions:{'elk.algorithm':'layered','elk.spacing.nodeNode':'95','elk.layered.spacing.nodeNodeBetweenLayers':'180'},children:ns.map(n=>({id:n.id,width:206,height:90})),edges:es.map(e=>({id:e.id,sources:[e.source],targets:[e.target]}))})
 await save(ns.map(n=>{const {x,y}=result.children.find(a=>a.id===n.id);return {...n,x,y,free:false}}));setTimeout(()=>rf.fitView({padding:.18}),120)
 }
 const choose=(ev,x)=>{play(0);pick(ev.shiftKey||ev.ctrlKey?sel.includes(x.id)?sel.filter(i=>i!==x.id):[...sel,x.id]:[x.id])}
 const begin=x=>edit({...x,rev:s.rev})
 return <main ref={surface} className={mode==="methods"&&(map||target==="library")&&!preview?"isMethods":""}>
 {mode==="methods"&&(map||target==="library")&&!preview&&<Methods key={readerKey} embedded={!!bridge} session={bridge?.reader} maps={withExamples(maps)} nodes={ns} full={()=>switchMode("full")} replay={startReplay} online={online}/>}
 <ReactFlow nodes={drag||nodes} edges={edges} nodeTypes={types} edgeTypes={edgeTypes} nodesDraggable={!locked} nodesConnectable={!locked} deleteKeyCode={null} minZoom={.08} elevateNodesOnSelect={false}
 onNodeClick={choose} onEdgeClick={choose} onNodeDoubleClick={(_,x)=>!locked&&begin(node(x.id))} onPaneClick={()=>{pick([]);play(0);show(false)}}
 onNodesChange={changes=>{let a=changes.filter(x=>x.type==='position'&&x.position);if(a.length)move(d=>applyNodeChanges(a,d||nodes))}}
 onNodeDragStop={(_,n,list)=>{let delta=list.map(a=>{let b=rect(node(a.id));return {id:a.id,x:a.position.x-b.x,y:a.position.y-b.y}})
 save(ns.map(a=>{let d=delta.find(b=>b.id===a.id||chain(a).includes(b.id));const b=boxes.get(a.id)
 if(b?.grid&&delta.some(p=>node(p.id).parent===a.parent)&&!delta.some(p=>chain(a).includes(p.id))){
   return {...a,free:true,x:b.x+(d?.x||0),y:b.y+(d?.y||0)}
 }
 return d?{...a,x:a.x+d.x,y:a.y+d.y}:a}))}}
 onConnect={({source,target})=>save(ns,[...es,{source,target,id:id(),kind}])}>
 <Focus surface={surface} boxes={boxes} request={request} rev={s.rev}/><Background gap={22} size={1.1} color="#cbd5d4"/></ReactFlow>
 {tracing&&<Follow current={current} origin={selectedBranch} boxes={boxes} step={step} focus={focusBranch} representative={rep}/>}

 {playing?<nav><button className="primary" onClick={()=>switchMode('methods')}>← 方法框架</button><strong>{node(target)?.label} · 影响路径</strong><span/>
 {playing&&!step&&<button onClick={()=>replay(node(target))}>重新推演</button>}
 <button onClick={()=>switchMode('full')}>{bridge?'完整画布':'完整画布 ↗'}</button></nav>:<nav><strong><em>⌘</em> Knowledge Accelerator</strong><small>{online?'●  Harness 在线':'○  已断开 · 只读'}　/　v{s.rev}</small><span/>{!preview&&<button className="primary" onClick={()=>{aim("library");switchMode('methods')}}>方法框架</button>}{variant&&!preview&&<button className="playbranch" onClick={()=>replay(variant)}>▶ {variant.label} · 推演</button>}<button disabled={locked} onClick={()=>setLocal(true)}>导入变更</button>
 <button disabled={locked||!s.past} onClick={()=>send('undo')}>↶ 撤销</button><button disabled={locked||!s.future} onClick={()=>send('redo')}>↷ 重做</button>
 <button disabled={locked} onClick={()=>show(!hist)}>版本 · {s.versions.length}</button><button className="primary" disabled={locked} onClick={()=>{send('snapshot');show(true)}}>保存版本</button></nav>}
 {!ns.length&&<section><em>◇</em><h1>从一个节点开始</h1><p>在 Harness 中描述想法，或在这里手动搭建。</p><button className="primary" disabled={locked} onClick={()=>add()}>＋ 创建首个节点</button></section>}
 {!preview&&!playing&&<aside><button disabled={locked} onClick={()=>add()}>＋ 节点</button><button disabled={locked} onClick={()=>add(true)}>▦ {sel.length?'封装':'模块'}</button><hr/><small>连线类型</small>{kinds.map((k,i)=><button key={k} className={kind===k?'active':''} onClick={()=>line(k)}><i style={{color:colors[i]}}>↝</i> {k}</button>)}<hr/><button disabled={locked||!ns.length} onClick={layout}>⤨ 排列</button></aside>}
 {tracing&&<div className="tracebar"><b>{step} / {layers.length}　{current.label}</b>　{current.parent===selectedBranch.parent?'潜在影响 · 未实测':'骨架变化时才需复查 · 未实测'}　<button onClick={()=>replay(selectedBranch)}>重播</button><button onClick={()=>{play(0);focusBranch(selectedBranch)}}>返回分支</button></div>}
 {local&&<div className="shade"><form onSubmit={async ev=>{
 ev.preventDefault()
 try{
 const p=JSON.parse(ev.target.elements.patch.value)
 if(p.rev!==s.rev||locked)throw Error('版本已变化，请核对')
 const drop=new Set(p.remove||[])
 const nodes=ns.filter(n=>!drop.has(n.id)).map(n=>({...n,...p.update?.[n.id]})).concat(p.nodes||[])
 const edges=es.filter(e=>![e.id,e.source,e.target].some(i=>drop.has(i))).concat(p.edges||[])
 if(await send('replace',{nodes,edges})){setLocal(false);pick([]);show(false)}
 }catch(e){warn(e.message)}
 }}><h3>导入本地变更 · v{s.rev}</h3><p>应用前自动保存当前版本，可撤销。</p><textarea name="patch" required placeholder="粘贴 JSON 变更"/><button type="button" onClick={()=>setLocal(false)}>取消</button><button className="primary">保存原版并应用</button></form></div>}
 <footer><button onClick={()=>rf.zoomOut()}>−</button><button onClick={()=>rf.fitView({padding:.2,maxZoom:1})}>适应画布</button><button onClick={()=>rf.zoomIn()}>＋</button></footer>
 {!preview&&!hist&&cur&&playing&&<article><small>结构推演</small><h3>{cur.label||cur.kind}</h3><p>{cur.note}</p><button onClick={()=>pick([])}>关闭</button></article>}
 {!preview&&!hist&&cur&&!playing&&<article><small>{cur.source?'连接':cur.group?'模块':'节点'}　·　{reached.size} 项可达</small><h3>{cur.label||cur.kind}</h3><p>{cur.note||'从右侧圆点拖至目标左侧以连接。按住 Shift 多选后可封装。'}</p>
 <button disabled={locked} onClick={()=>begin(cur)}>{cur.source?'编辑连线':'编辑 / 替换'}</button><button className="danger" disabled={locked} onClick={remove}>删除</button><button className="primary" onClick={()=>cur.alternativeOf?replay(cur):(selectBranch(null),play(step?0:1))}>{step?'结束推演':'▶ 推演下游'}</button></article>}
 {hist&&!preview&&<article><button onClick={()=>show(false)}>关闭</button><h3>版本记录</h3>{!s.versions.length&&'尚未保存版本'}{s.versions.map(v=><button key={v.id} onClick={()=>{cmp(v);show(false)}}>{new Date(v.time).toLocaleString()} · 对比</button>)}</article>}
 {preview&&<article><small>{compare?'版本对比':'AI 修改预览'}</small><h3>检查变更</h3>{all.filter(diff).map(x=><p className={diff(x)} key={x.id}>{{added:'＋',removed:'−',changed:'↔'}[diff(x)]} {x.label||x.kind} {x.source&&node(x.source)?.label+' → '+node(x.target)?.label}</p>)}<p>虚线框表示可能受影响的路径</p><button onClick={()=>compare?cmp(null):send('cancel',null,preview.id)}>取消</button><button className="primary" disabled={!online} onClick={()=>compare?send('restore',null,compare.id):send('accept',null,preview.id)}>{compare?'恢复版本':'确认应用'}</button></article>}
 {draft&&<div className="shade"><form onSubmit={async e=>{e.preventDefault();if(draft.swap)return replace();const {rev,swap,...d}=draft
 if(rev!==s.rev||preview)return warn('画布已变化，请取消并重新编辑')
 if(await update(all.find(x=>x.id===d.id),d))edit(null)}}>
 <h3>{draft.source?'编辑连接':'编辑 / 替换模块'}</h3>
 {draft.source?<select value={draft.kind} onChange={e=>edit({...draft,kind:e.target.value})}>{kinds.map(k=><option key={k}>{k}</option>)}</select>:<>
 {['label','input','output'].map((k,i)=><label key={k}>{['名称','输入类型','输出类型'][i]}<input required={!i} placeholder="任意类型" value={draft[k]??''} onChange={e=>edit({...draft,[k]:e.target.value||undefined})}/></label>)}
 所属模块<select value={draft.parent||''} onChange={e=>edit({...draft,parent:e.target.value||undefined})}><option value="">顶层</option>{ns.filter(n=>n.group&&n.id!==draft.id&&!chain(n).includes(draft.id)).map(n=><option value={n.id} key={n.id}>{n.label}</option>)}</select><hr/>替换为已有节点或模块<select value={draft.swap||""} onChange={e=>edit({...draft,swap:e.target.value})}><option value="">保留当前项</option>{ns.filter(n=>n.id!==draft.id&&!chain(n).includes(draft.id)&&!chain(draft).includes(n.id)).map(n=><option key={n.id} value={n.id}>{n.label}</option>)}</select>{draft.swap&&<p>原项及内部子项将移除。输入和输出分别接至替代项对应端口，原方案自动保存。</p>}</>}
 说明<textarea value={draft.note||''} onChange={e=>edit({...draft,note:e.target.value})}/>
 <button type="button" onClick={()=>edit(null)}>取消</button>{draft.swap?<button type="button" className="primary" onClick={replace}>保存原版并替换</button>:<button className="primary">保存修改</button>}</form></div>}
 {paperNotice&&<div className="paperNotice" role="status">{paperNotice}
 {readerKey>0&&paperNotice.startsWith('方法图已保存')&&mode!=='methods'&&!preview&&<button disabled={!!draft||local} onClick={()=>switchMode('methods')}>查看方法图</button>}
 <button aria-label="关闭通知" onClick={()=>notifyPaper('')}>×</button></div>}
 {err&&<output>{err}</output>}
 </main>
}
export function mount(element,bridge){
 const root=createRoot(element)
 root.render(<ReactFlowProvider><App bridge={bridge}/></ReactFlowProvider>)
 return ()=>root.unmount()
}
if(typeof KA_PANEL==='undefined')mount(document.querySelector('#root'))
