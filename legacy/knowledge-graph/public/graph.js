function mountGraph({main,s,esc,opts,map,rel,icon,icons,toast,load,modal,settings={scope:'all',layout:'d3-force',color:'领域',domain:'',preview:!s.edges.length}}){
const cfg=settings,$=q=>main.querySelector(q)
const palette=['#5367ea','#0f9e91','#9a5bdc','#ed8745','#db5087','#2987b0','#799a36','#a76953','#3278d6','#9161b5','#078d76','#dd6565','#5264ab']
const domains=[...new Set([...s.library,...s.items].map(n=>n.domain))]
const mastery={'未验证':'#8596af','已掌握':'#199971','学习中':'#357bec','薄弱':'#e25368'}
let clusters
cfg.resolution??="1"
const color=n=>clusters?.owner.get(n.id)?.color||baseColor(n)
const baseColor=n=>cfg.color==='领域'?palette[domains.indexOf(n.domain)%palette.length]:mastery[n.mastery_status]||'#8596af'
const button=(key,label,i='',cls='')=>`<button class="${cls}" data-g="${key}" title="${label}" aria-label="${label}">${i?icon(i):label}</button>`
const pick=(k,label,o)=>`<select aria-label="${label}" data-config="${k}">${opts(o,cfg[k])}</select>`
main.insertAdjacentHTML('beforeend',`<div class="tools row">${s.live?'<div class="switch">'+button('network','关系网络')+button('cluster','知识聚类')+button('article','文章逻辑链')+button('play','网络推演')+button('idea','方案明细')+'</div>'+pick('resolution','聚类粒度',{'0.55':'粗粒度','1':'标准粒度','1.8':'细粒度'})+button('overview','返回聚类总览'):''}${s.live?'':pick('scope','图谱范围',{all:'全局图谱',paper:s.file})}${pick('layout','布局',{'d3-force':'力导向布局',dagre:'层次布局',radial:'径向布局',circular:'环形布局'})}${pick('color','着色',{领域:'按领域着色',掌握:'按掌握状态'})}${pick('domain','领域',{'':'全部领域',...map(domains)})}<label ${s.live?'style="display:none"':''}><input type="checkbox" id="preview" ${cfg.preview?'checked':''}>预览待审</label><div class="grow"></div>${'<button data-g="png">'+icon('download')+'导出 PNG</button>'}</div>
<div class="workspace"><div class="scene"><div id="canvasHost"></div><div id="stats"></div><div id="legend"></div><div class="zoom">${button('plus','放大','plus')}${button('minus','缩小','minus')}${button('fit','居中适配','scan')}${button('full','切换全屏','maximize')}</div></div>
<div class="panel"><div class="search">${icon('search')}<input placeholder="搜索并定位知识"></div><div id="details"></div><div id="results"></div></div></div>`)
let replay,graph,all,edges,focus='',dead=false,serial=Promise.resolve()
const host=$('#canvasHost'),panel=$('.panel')
const name=id=>esc(all.find(n=>n.id===id)?.name)
const linked=e=>e.source_node_id===focus||e.target_node_id===focus
const suggested=e=>e.pending||(!e.manual&&(e.inferred||s.library.find(n=>n.id===e.source_node_id)?.inferred))
async function overview(){
const groups=clusters.sorted,links=clusters.bridges
const nodes=groups.map((g,i)=>{
const angle=2*Math.PI*i/groups.length-Math.PI/2,r=Math.max(195,groups.length*36)
return {id:g.id,style:{x:host.clientWidth/2+r*Math.cos(angle)*1.48,y:host.clientHeight/2+r*Math.sin(angle),size:43+Math.sqrt(g.members.length)*15,fill:g.color,stroke:g.color,lineWidth:9,strokeOpacity:.14,labelText:g.label.length>16?g.label.slice(0,15)+'…':g.label,labelPlacement:'bottom',labelOffsetY:10,labelFontWeight:600,labelFontSize:15,labelFill:'#243754',labelBackground:true,labelBackgroundFill:'#fafcff',icon:true,iconText:String(g.members.length),iconFill:'white',iconFontSize:20}}
})
const lines=links.map(({source,target,id,count,inferred})=>({source,target,id,style:{increasedLineWidthForHitTesting:10,lineWidth:1+Math.sqrt(count)*1.6,stroke:'#9aaeca',lineDash:inferred?[6,5]:[],labelText:String(count),labelFontSize:14,labelBackground:true,labelBackgroundFill:'white',labelFill:'#435779'}}))
graph=new G6.Graph({container:host,width:host.clientWidth,height:host.clientHeight,animation:false,padding:[65,65,80,65],data:{nodes,edges:lines},behaviors:['drag-canvas','zoom-canvas','drag-element']})
graph.on('node:click',ev=>openGroup(ev.target.id))
graph.on('canvas:click',()=>details())
graph.on('edge:click',ev=>{
const link=links.find(l=>l.id===ev.target.id)
if(!link)return
const g=groups.find(x=>x.id===link.source)
$('#details').innerHTML=`<button data-g="groups">返回知识群</button><h3>跨群关系 · ${link.count}</h3>`+bridgeRows(g.outside.filter(e=>[e.source_node_id,e.target_node_id].some(id=>clusters.owner.get(id).id===link.target)))
})
await graph.render();if(groups.length>7||host.clientWidth<800||host.clientHeight<650)await graph.fitView({},false)
}
function bridgeRows(rows){
return rows.map(e=>`<div class="edge"><button class="plain" data-node="${e.source_node_id}">${esc(s.library.find(n=>n.id===e.source_node_id)?.name)}</button><small>${rel[e.relation_type]} ${e.inferred?'· 推断':''}</small><button class="plain" data-node="${e.target_node_id}">${esc(s.library.find(n=>n.id===e.target_node_id)?.name)}</button></div>`).join('')
}
function groupInfo(){
const g=clusters.sorted.find(x=>x.id===cfg.group)
if(g)return `<h3>${esc(g.label)} · ${g.members.length} 个知识</h3><p>${g.inside} 条群内关系 · ${g.outside.length} 条跨群关系</p>${g.outside.length?`<details><summary>查看跨群关系</summary>${bridgeRows(g.outside)}</details>`:''}`
return '<h3>知识群</h3><p>按连接紧密程度分组，以连接权重最高的知识命名。点击圆点查看群内知识，点击连线查看跨群关系。</p>'+clusters.sorted.map(x=>`<button class="groupRow" data-g="open:${x.id}"><span style="background:${x.color}"></span>${esc(x.label)}<small>${x.weight?x.members.length+' 项':'孤立'}</small></button>`).join('')
}
function openGroup(id,node){
cfg.group=id
run(async()=>{await draw();if(node)await select(node)})
}
function details(){
const n=all.find(x=>x.id===focus)
const query=$('.search input').value.trim().toLowerCase()
$('#details').innerHTML=n?`<div class="row"><h2>${esc(n.name)}</h2>${button('back','返回全部','x','plain')}</div><small>${esc(n.english_name)}</small><p>${esc(n.definition)}</p><em>${esc(n.domain)}</em> <em>${n.draft?'待审核':esc(n.mastery_status)}</em>
${s.live?n.sources.map(t=>'<p>来源 · '+esc(t)+'</p>').join(''):s.items.filter(x=>x.library_id===focus||x.id===focus).map(x=>`<p>${s.file}<small>${x.inferred?'AI 推断依据':'演示来源'} · 第 ${x.source_page} 页 · ${x.source_section}</small></p>`).join('')||'<p>已有知识库</p>'}
<div class="row">相邻关系 ${n.draft?'':button('add','添加关系','','primary')}</div>
${edges.filter(linked).map(e=>`<div class="edge"><button class="plain" data-node="${e.source_node_id===focus?e.target_node_id:e.source_node_id}">${name(e.source_node_id)} ${rel[e.relation_type]} ${name(e.target_node_id)}</button><div class="row"><small>${e.pending?'待审核':suggested(e)?'AI 推断':e.manual?'手动添加':s.live?'聊天提取':'已审核'}</small>${e.pending?'':button('edit:'+e.id,'修改','pencil','plain')+button('delete:'+e.id,'删除','trash-2','plain')}</div></div>`).join('')||'<p>暂无可见关系</p>'}`:''
if(clusters&&!n)$('#details').innerHTML=groupInfo()
const found=all.filter(n=>(n.name+' '+n.english_name).toLowerCase().includes(query))
$('#results').innerHTML=`<small>${query?'搜索结果':'节点目录'} · ${found.length}</small>`+found.map(n=>`<button data-node="${n.id}" class="${focus===n.id?'active':''}"><span style="background:${color(n)}"></span>${esc(n.name)}<small>${n.draft?'待审核':esc(n.mastery_status)}</small></button>`).join('')
icons()
}
async function select(id){
focus=id;details();panel.scrollTop=0
const nearby=new Set([id])
edges.filter(linked).forEach(e=>{nearby.add(e.source_node_id);nearby.add(e.target_node_id)})
const states={}
for(const n of all)states[n.id]=!id?[]:n.id===id?['selected']:nearby.has(n.id)?[]:['dim']
for(const e of edges)states[e.id]=!id?[]:linked(e)?['active']:['dim']
if(all.length){await graph.setElementState(states,false);if(id)await graph.focusElement(id,matchMedia('(prefers-reduced-motion: reduce)').matches?false:{duration:320,easing:'ease-in-out'})}
}
function run(task){
serial=serial.then(()=>!dead&&task()).catch(err=>{console.error(err);toast('图谱操作失败，请重试')})
}
async function draw(){
replay?.dispose();replay=null
graph?.destroy();graph=null;focus=''
const ids=new Set(s.items.filter(n=>n.source_document_id===s.doc&&n.library_id).map(n=>n.library_id))
all=s.library.filter(n=>cfg.scope==='all'||ids.has(n.id))
edges=[...s.edges]
if(cfg.preview)for(const n of s.items.filter(x=>x.review_status==='pending'&&!x.match)){
all.push({...n,draft:true})
if(n.relation_type)edges.push({id:'preview-'+n.id,source_node_id:n.id,target_node_id:n.target_node_id,relation_type:n.relation_type,pending:true})
}
all=all.filter(n=>!cfg.domain||cfg.domain===n.domain)
const visible=new Set(all.map(n=>n.id))
edges=edges.filter(e=>visible.has(e.source_node_id)&&visible.has(e.target_node_id))
clusters=cfg.cluster?communities(all,edges,+cfg.resolution):null
const group=clusters?.sorted.find(g=>g.id===cfg.group)
if(group){
all=group.members
edges=edges.filter(e=>clusters.owner.get(e.source_node_id)===group&&clusters.owner.get(e.target_node_id)===group)
}else cfg.group=''
if(s.live){
for(const key of ['network','cluster'])$('.switch [data-g='+key+']').classList.toggle('primary',key===(cfg.cluster?'cluster':'network'))
$('[data-config=resolution]').hidden=!cfg.cluster
$('[data-config=color]').hidden=!!cfg.cluster
$('[data-g=overview]').hidden=!group
$('[data-config=layout]').hidden=!!clusters&&!group
}
$('#stats').textContent=`${all.filter(n=>!n.draft).length} 个知识 · ${edges.filter(e=>!e.pending).length} 条关系`+(cfg.preview?` · ${all.filter(n=>n.draft).length} 项待审`:'')
$('#legend').innerHTML=[...new Map(all.map(n=>[cfg.color==='领域'?n.domain:n.mastery_status,color(n)]))].map(([k,c])=>`<span style="background:${c}"></span>${esc(k)}`).join('')+(s.live?'　┄ 推断关系':'　┄ 推断或待审')
if(clusters){
$('#legend').textContent=group?'虚线表示推断关系':'圆点大小表示知识数量 · 连线粗细表示跨群关系数'
if(!group)$('#stats').textContent=clusters.sorted.filter(g=>g.weight).length+' 个知识群 · '+clusters.sorted.filter(g=>!g.weight).length+' 个孤立节点 · '+all.length+' 个知识'
}
details()
host.replaceChildren()
if(!all.length){if(s.live&&!s.library.length){host.innerHTML='<div class="welcome"><b>⌘</b><h2>从一次对话开始</h2><p>在 DeepSeek Harness 中说「开始记录知识」，<br>然后讨论一个概念，或请模型分析一篇论文。</p><small>模型保存知识后，图谱会自动更新。</small></div>';return}host.textContent='暂无节点，请调整筛选或先审核知识。';return}
if(clusters&&!group)return overview()
const degree=new Map(all.map(n=>[n.id,edges.filter(e=>[e.source_node_id,e.target_node_id].includes(n.id)).length]))
const nodes=all.map(n=>({id:n.id,style:{cursor:'pointer',size:19+Math.min(32,Math.sqrt(degree.get(n.id))*6.8),halo:degree.get(n.id)>=5,haloStroke:color(n),haloStrokeOpacity:.13,haloLineWidth:9,fill:color(n),fillOpacity:n.draft?.18:1,stroke:n.draft?color(n):'#fff',lineWidth:2,lineDash:n.draft?[4,3]:[],labelText:n.name,labelMaxWidth:160,labelWordWrap:true,labelMaxLines:2,labelFill:'#263954',labelFontSize:15,labelFontWeight:degree.get(n.id)>4?650:500,labelOffsetY:5,labelBackground:true,labelBackgroundFill:'#fcfdff',labelBackgroundFillOpacity:.88,labelBackgroundRadius:4,labelPadding:[1,3]}}))
const lines=edges.map(e=>({id:e.id,source:e.source_node_id,target:e.target_node_id,style:{endArrow:e.relation_type!=='related_to',lineDash:suggested(e)?[6,5]:[],lineWidth:1.45,stroke:'#b4c4db',labelText:rel[e.relation_type],label:all.length<=15,labelFill:'#637690',labelBackground:true,labelBackgroundFill:'#fff',labelFontSize:11}}))
graph=new G6.Graph({container:host,width:host.clientWidth,height:host.clientHeight,animation:false,autoFit:'view',padding:host.clientWidth<520?[50,24,39,22]:[68,65,95,65],data:{nodes,edges:lines},behaviors:['drag-canvas','zoom-canvas','drag-element'],transforms:['process-parallel-edges'],node:{state:{lit:{opacity:1,fill:'#1a68e5',stroke:'#b4d8ff',lineWidth:5,halo:true,haloStroke:'#2084fc',haloLineWidth:16,labelFontWeight:700},seen:{opacity:1,fill:'#1a9b84',stroke:'#aeebdd',lineWidth:3},hover:{halo:true,haloStroke:'#5367ea',haloStrokeOpacity:.24,haloLineWidth:14,stroke:'#5367ea',lineWidth:3,labelFontWeight:700},selected:{stroke:'#5367ea',lineWidth:4,halo:true},dim:{opacity:.27}}},edge:{state:{dim:{opacity:.14},active:{stroke:'#4666dd',lineWidth:2.6,label:true,labelFontSize:13,labelFill:'#2e4daf'},hover:{stroke:'#5470e7',lineWidth:2.8,label:true,labelFontSize:13}}},layout:all.length<3?{type:'circular',radius:90}:cfg.layout==='d3-force'?{type:'d3-force',link:{distance:170},manyBody:{strength:-140},x:{strength:0.08},y:{strength:0.13},collide:{radius:58},animation:false}:{type:cfg.layout,nodeSize:105,unitRadius:155,preventOverlap:true}})
let hovered=''
function highlight(id){
 if(replay||focus||hovered===id)return
 hovered=id
 const instance=graph
 run(async()=>{
 if(replay||focus||instance!==graph||hovered!==id)return
 const near=new Set([id]),states={}
 for(const e of edges){
 const on=e.source_node_id===id||e.target_node_id===id
 if(on){near.add(e.source_node_id);near.add(e.target_node_id)}
 states[e.id]=!id?[]:[on?'hover':'dim']
 }
 for(const n of all)states[n.id]=!id?[]:n.id===id?['hover']:near.has(n.id)?[]:['dim']
 await graph.setElementState(states,false)
 })
}
graph.on('node:pointerenter',e=>highlight(e.target.id))
graph.on('node:pointerleave',()=>highlight(''))
graph.on('node:click',e=>replay?replay.inspect(e.target.id):run(()=>select(e.target.id)))
graph.on('canvas:click',()=>{if(!replay)run(()=>select(''))})
await graph.render()
}
function edit(mode,id){
const e=edges.find(x=>x.id===id)
const choices=Object.fromEntries(s.library.map(n=>[n.id,n.name]))
const {['']:empty,...types}=rel
modal.innerHTML=`<form><h2>${mode==='delete'?'删除':e?'修改':'添加'}关系</h2>${mode==='delete'?`<p>${name(e.source_node_id)} ${rel[e.relation_type]} ${name(e.target_node_id)}？仅删除这条关系。</p>`:`<label>起点<select name="source_node_id">${opts(choices,e?.source_node_id||focus)}</select></label><label>关系<select name="relation_type">${opts(types,e?.relation_type||'related_to')}</select></label><label>终点<select name="target_node_id">${opts(choices,e?.target_node_id||s.library.find(n=>n.id!==focus)?.id)}</select></label>`}<p id="error"></p><div class="row"><button class="primary">${mode==='delete'?'确认删除':'保存关系'}</button><button type="button" data-act="close">取消</button></div></form>`
modal.querySelector('form').onsubmit=async ev=>{
ev.preventDefault()
try{await load({edge:true,action:mode==='add'?'create':mode==='edit'?'update':'delete',id,...Object.fromEntries(new FormData(ev.target))});modal.close();toast('关系已更新')}
catch(err){modal.querySelector('#error').textContent=err.message}
}
modal.showModal()
}
const workspace=$('.workspace')
workspace.onclick=ev=>{
const target=ev.target.closest('button')
if(!target)return
if(target.dataset.node&&clusters&&clusters.owner.get(target.dataset.node)?.id!==cfg.group)return openGroup(clusters.owner.get(target.dataset.node).id,target.dataset.node)
if(target.dataset.node)return run(()=>select(target.dataset.node))
const [act,id]=target.dataset.g.split(':')
if(act==='play'){location.hash='play';return}
if(replay&&['network','cluster'].includes(act)){cfg.cluster=act==='cluster';location.hash='graph';return}
if(act==='idea'){location.hash='idea';return}if(act==='article'){location.hash='article';return}if(act==='groups')return details();if(act==='open')return openGroup(id)
if(['network','cluster','overview'].includes(act)){cfg.cluster=act!=='network';$('.search input').value='';return openGroup('')}
if(['add','edit','delete'].includes(act))return edit(act,id)
if(act==='back')return run(()=>select(''))
if(act==='full')return workspace.classList.toggle('expanded')
run(async()=>{
if(!graph)return toast('暂无可显示的节点')
if(act==='fit')return graph.fitView()
if(act==='png'){
const a=document.createElement('a')
a.href=await graph.toDataURL({mode:'overall',type:'image/png'})
a.download='Knowledge-Accelerator.png';a.click();return
}
await graph.zoomBy(act==='plus'?1.2:1/1.2)
})
}
$('.tools').onclick=workspace.onclick
$('.tools').onchange=e=>{
if(['resolution','domain'].includes(e.target.dataset.config))cfg.group=''
cfg[e.target.dataset.config||'preview']=e.target.id==='preview'?e.target.checked:e.target.value
run(draw)
}
$('.search input').oninput=details
$('.search input').onkeydown=e=>{if(e.key==='Enter')$('#results button')?.click()}
const observer=new ResizeObserver(()=>run(async()=>{if(graph){graph.resize(host.clientWidth,host.clientHeight);await graph.fitView({},false);if(replay&&graph.getZoom()>1.5)await graph.zoomTo(1.5,false)}}))
observer.observe(host)
run(draw)
function play(p,plans,live){
run(async()=>{
 if(dead)return
 replay?.dispose();replay=null
 if(cfg.cluster||cfg.domain){cfg.cluster=false;cfg.group='';cfg.domain='';$('[data-config=domain]').value='';await draw()}
 if(dead)return
 if(!all.length)host.replaceChildren()
else if(graph.getZoom()>1.5)await graph.zoomTo(1.5,false)
 const close=()=>{location.hash='graph'}
 replay=networkReplay({graph,all,edges,workspace,esc,run,button,icons,plans,p,live,close})
})
}
return {play,mind:false,settings:cfg,dispose(){dead=true;replay?.dispose();observer.disconnect();serial.then(()=>graph?.destroy())}}
}
function communities(nodes,edges,resolution=1){
const owner=new Map(),groups=new Set(),degree=new Map()
for(const n of nodes){
const g={members:[n],weight:0,links:new Map(),inside:0,outside:[]}
groups.add(g);owner.set(n.id,g)
}
function connect(a,b,w){a.links.set(b,(a.links.get(b)||0)+w);b.links.set(a,a.links.get(b))}
let total=0
for(const e of edges){
const a=owner.get(e.source_node_id),b=owner.get(e.target_node_id)
if(!a||!b||a===b)continue
const w=(e.inferred||e.pending)?0.4:1
total+=w;a.weight+=w;b.weight+=w;connect(a,b,w)
}
for(const [id,g] of owner)degree.set(id,g.weight)
// Merge the pair with largest positive modularity gain, scaled by total weight.
while(total){
let best=1e-10,left,right
for(const a of groups)for(const [b,w] of a.links){
const gain=w-resolution*a.weight*b.weight/(2*total)
if(gain>best){best=gain;left=a;right=b}
}
if(!left)break
groups.delete(right);left.weight+=right.weight;left.links.delete(right)
for(const [other,w] of right.links){
other.links.delete(right)
if(other!==left)connect(left,other,w)
}
for(const n of right.members){owner.set(n.id,left);left.members.push(n)}
}
const sorted=[...groups].sort((a,b)=>b.members.length-a.members.length||b.weight-a.weight)
sorted.forEach((g,i)=>{
g.members.sort((a,b)=>degree.get(b.id)-degree.get(a.id))
g.id='community-'+i;g.label=g.members[0].name
g.color=!g.weight?'#8995a6':['#316fea','#0e9982','#8657cf','#d57924','#ca5080','#3382a1'][i]||`hsl(${i*137%360},55%,46%)`
})
const bridges=new Map()
for(const e of edges){
const a=owner.get(e.source_node_id),b=owner.get(e.target_node_id)
if(!a||!b)continue
if(a===b){a.inside++;continue}
a.outside.push(e);b.outside.push(e)
const [source,target]=[a.id,b.id].sort(),id=source+'_'+target
if(!bridges.has(id))bridges.set(id,{source,target,id,count:0,inferred:true})
const link=bridges.get(id);link.count++;if(!e.inferred&&!e.pending)link.inferred=false
}
return {sorted,owner,bridges:[...bridges.values()]}
}
function networkReplay({graph,all,edges,workspace,esc,run,button,icons,plans,p,live,close}){
const scene=workspace.querySelector('.scene'),panel=workspace.querySelector('.panel')
const doc=document.createElement('div')
doc.className='replayInfo'
panel.append(doc)
const layer=document.createElementNS('http://www.w3.org/2000/svg','svg')
layer.classList.add('linkLayer')
scene.append(layer)
const controls=document.createElement('div')
controls.className='replayControls'
scene.append(controls)
workspace.classList.add('showReplay')
const selected=new Map(),frames=[],pool=p.candidates||p.evidence
for(const x of pool){
const n=all.find(n=>n.id===x.nodeId)||all.find(n=>n.name===x.name)
if(n)selected.set(x.ref,n)
}
const add=(title,text,refs=[],gap='',kind='step')=>frames.push({title,text,refs,gap,kind})
if(!p.pending)add('提出假设',p.hypothesis)
for(const [i,x] of (p.steps||[]).entries()){
add('论证 '+(i+1),x.claim,x.refs,x.gap||(!x.refs.length?'缺少直接引用':''))
}
const remaining=p.evidence.filter(x=>!frames.some(f=>f.refs.includes(x.ref)))
for(const x of remaining)add('方案引用',x.name+' · 未记录对应环节，按引用列表展示',[x.ref])
if(p.pending&&!frames.length)add('已完成知识检索',`找到 ${pool.length} 个候选知识，等待实际引用。`,[],'','pending')
if(!p.pending){
add('证据缺口',p.gap,[],p.gap,'gap')
add('最小验证',p.test+'　判据：'+p.criterion,[],'','test')
if(!p.feedback.length)add('等待验证','还没有实际结果。未达标时的调整方案：'+p.fallback,[],'等待结果','waiting')
for(const [j,f] of p.feedback.entries()){
const passed=f.outcome==='met'
add(`第 ${j+1} 轮 · ${passed?'达到判据':f.outcome==='missed'?'未达标':'待判定'}`,f.result+' · '+f.assessment,[],passed?'':'需要进一步验证','result')
add(passed?'反馈至目标':'调整后再验证',f.next,[],passed?'':'尚未完成验证',passed?'closed':'retry')
}
}
let index=live&&p.pending?frames.length-1:0,playing=!p.pending,timer,dead=false,paintTimer,last=''
const keyFor=r=>pool.find(x=>x.ref===r)
const getPos=id=>graph.getViewportByCanvas(graph.getElementPosition(id))
function paint(){
if(dead)return
const f=frames[index],w=scene.clientWidth,h=scene.clientHeight
const done=frames.slice(0,index+1),active=new Set(f.refs)
const refs=[...new Set(done.flatMap(x=>x.refs))].filter(r=>selected.has(r))
const coords=refs.map(r=>[r,...getPos(selected.get(r).id)])
const signature=JSON.stringify([w,h,index,coords,graph.getZoom()])
if(signature===last)return
last=signature
const rail=i=>[60+(w-120)*(frames.length===1?.5:i/(frames.length-1)),h-96]
const hub=rail(index),orange='#d47a0d',blue='#1867e3'
const link=([x,y],[u,v],dashed=false)=>`<path class="${dashed?'absent':'route'}" d="M${x} ${y} Q${(x+u)/2+28} ${(y+v)/2-24} ${u} ${v}" fill="none" stroke="${dashed?orange:blue}" stroke-width="2.4" ${dashed?'stroke-dasharray="7 6"':''}/>`
const tag=([x,y],label,c)=>`<g transform="translate(${x},${y})"><rect x="-58" y="-15" width="116" height="30" rx="15" fill="white" stroke="${c}" stroke-width="1.5"/><text y="5" font-size="13" font-weight="600" text-anchor="middle" fill="${c}">${esc(label)}</text></g>`
let paths='',dots=''
for(const [r,x,y] of coords){
const isActive=active.has(r),radius=Math.max(10,graph.getZoom()*graph.getNodeData(selected.get(r).id).style.size/2+5)
if(isActive){const route=link([x,y],hub);paths+=route+route.replace('class="route"','class="spark" pathLength="100"')}
else {
const where=done.findIndex(step=>step.refs.includes(r))
paths+='<g opacity=".36">'+link([x,y],rail(where))+'</g>'
}
dots+=`<g class="${isActive?'lit':'visited'}" data-knowledge="${esc(r)}" transform="translate(${x},${y})"><circle r="${radius}" stroke="${isActive?blue:'#22a68d'}" fill="none" stroke-width="${isActive?4:2}"/><circle cy="${-radius-8}" r="11" fill="${isActive?blue:'#128575'}"/><text y="${-radius-4}" text-anchor="middle" font-size="11" fill="white">${esc(r)}</text></g>`
}
let railDots=''
for(let i=0;i<=index;i++){
 const [x,y]=rail(i),step=frames[i],c=step.gap?orange:step.kind==='closed'?'#087e66':blue
 if(i){
 const prev=rail(i-1)
 const dashed=step.gap||frames[i-1].gap
 paths+='<line class="'+(dashed?'absent':'complete')+'" x1="'+prev[0]+'" y1="'+prev[1]+'" x2="'+x+'" y2="'+y+'" stroke="'+(dashed?orange:'#168977')+'" stroke-width="3" '+(dashed?'stroke-dasharray="5 4"':'')+'/>'
 }
 railDots+=`<circle cx="${x}" cy="${y}" r="8" stroke="white" stroke-width="2" fill="${c}"/>`
 if(i!==index&&i%Math.max(1,Math.ceil(frames.length*44/w))===0)railDots+=`<text x="${x}" y="${y+20}" text-anchor="middle" fill="${c}" font-size="11">${i+1}</text>`
}
const label=[hub[0],hub[1]-32]
paths+=link(label,hub,!!f.gap)
if(f.kind==='closed'||f.kind==='retry'||f.kind==='waiting'){
 const met=f.kind==='closed'
 paths+=`<path d="M${hub[0]},${hub[1]} C${hub[0]},${h-69} 60,${h-69} 60,${hub[1]}" fill="none" stroke="${met?'#008362':orange}" stroke-width="2.5" ${met?'':'stroke-dasharray="6 4"'} />`
}
layer.innerHTML=paths+dots+railDots+tag(label,f.title,f.gap?orange:f.kind==='closed'?'#087e66':blue)
}
function buttons(){
controls.innerHTML=`<button data-r="prev" ${index===0?'disabled':''} aria-label="上一步"><i data-lucide="skip-back"></i></button><button data-r="play"><i data-lucide="${playing?'pause':index===frames.length-1?'rotate-ccw':'play'}"></i>${playing?'暂停':index===frames.length-1?'重播':'播放'}</button><input type="range" min="0" max="${frames.length-1}" value="${index}" aria-label="推演进度"><small>${index+1} / ${frames.length}</small><button data-r="next" ${index===frames.length-1?'disabled':''} aria-label="下一步"><i data-lucide="skip-forward"></i></button>`
icons()
controls.style.setProperty('--progress',(100*index/Math.max(1,frames.length-1))+'%')
}
function show(){
clearTimeout(timer)
if(dead)return
const f=frames[index]
if(index===frames.length-1)playing=false
buttons()
doc.innerHTML=`<div class="row"><em class="blue">${p.pending?'实时提交':'方案回放'}</em><button data-r="close">退出</button></div><select aria-label="切换方案">${[p,...plans.filter(x=>x.id!==p.id)].map(x=>`<option value="${esc(x.id)}">${esc(x.idea)}</option>`).join('')}</select><h3>${esc(p.idea)}</h3><div class="replayCard"><small>${esc(f.title)}</small><p>${esc(f.text)}</p>${f.gap&&f.gap!==f.text?`<div class="gap">${esc(f.gap)}</div>`:''}${f.refs.map(r=>`<button data-focus="${esc(r)}">${esc(r)} · ${esc(keyFor(r)?.name)}${selected.has(r)?'':'（未匹配）'}</button>`).join('')}</div><div id="kbNote"></div><small>蓝色为当前引用，绿色为已引用。橙色虚线表示缺口或待验证路径。</small><div class="replayList">${frames.map((x,i)=>`<button data-index="${i}" class="${i===index?'active':''}">${i+1}　${esc(x.title==='方案引用'?(keyFor(x.refs[0])?.name||x.title):x.title)}${x.gap?' · 待核实':''}</button>`).join('')}</div><button data-r="details">查看方案明细</button>`
doc.querySelector('select').onchange=e=>{location.hash='play/'+e.target.value}
const used=new Set(frames.slice(0,index+1).flatMap(x=>x.refs).map(r=>selected.get(r)?.id))
const now=new Set(f.refs.map(r=>selected.get(r)?.id))
const states={}
for(const n of all)states[n.id]=now.has(n.id)?['lit']:used.has(n.id)?['seen']:['dim']
for(const e of edges)states[e.id]=used.has(e.source_node_id)&&used.has(e.target_node_id)?['active']:['dim']
run(async()=>{if(!dead&&all.length)await graph.setElementState(states,false)})
paint()
const track=doc.querySelector('.replayList'),step=track.querySelector('.active');if(step)track.scrollTop=step.offsetTop-track.offsetTop-track.clientHeight/2
if(playing)timer=setTimeout(()=>{index++;show()},2700)
}
function inspect(id){
const n=all.find(n=>n.id===id)
if(!n)return
playing=false;clearTimeout(timer);buttons()
doc.querySelector('#kbNote').innerHTML=`<h4>${esc(n.name)}</h4><p>${esc(n.definition)}</p><small>${esc(n.sources?.join(' · '))}</small>`
}
doc.onclick=controls.onclick=e=>{
const b=e.target.closest('button')
if(!b)return
e.stopPropagation()
const {r,index:i,focus}=b.dataset
if(r==='close')return close()
if(r==='details'){location.hash='idea/'+p.id;return}
if(focus){
const id=selected.get(focus)?.id
if(id){inspect(id);run(()=>graph.focusElement(id,false))}
return
}
if(r==='play'){playing=!playing;if(playing&&index===frames.length-1)index=0}
else{playing=false;index=i!==undefined?+i:index+(r==='prev'?-1:1)}
show()
}
controls.onchange=e=>{e.stopPropagation();playing=false;index=+e.target.value;show()}
show()
paintTimer=setInterval(paint,100)
return {inspect,dispose(){dead=true;clearInterval(paintTimer);clearTimeout(timer);workspace.classList.remove('showReplay');doc.remove();controls.remove();layer.remove()}}
}

