import {mountTrace} from './trace.js'
import {mountArticle} from './article.js'
import {mountMind} from './mind.js'
(function app(){
const $=q=>document.querySelector(q),main=$('main'),modal=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icon=n=>`<i data-lucide="${n}"></i>`,icons=()=>lucide.createIcons(),btn=(t,a,c='',i='')=>`<button type="button" class="${c}" data-act="${a}">${i?icon(i):''}${t}</button>`,gap='<div class="grow"></div>'
const pages=['学习首页','我的资料','知识图谱','认知成长','知识审核中心','知识掌握度测试'],types=['新知识','已有知识','前置知识推断'],tabs=['全部节点','待确认',...types,'已处理'],states={pending:'待审核',linked:'已关联',confirmed:'已确认',edited:'已修改',ignored:'已忽略'},rel={'':'无关系',related_to:'关联',contains:'包含',applied_in:'应用于',prerequisite:'是其前置'},pending=n=>n.review_status==='pending',selected=new Set()
let graphView,s,page=['#graph','#mind'].includes(location.hash)?2:4,tab=0,q='',level='',kind='',current,timer
function toast(t){const o=$('output');o.hidden=false;o.textContent=t;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,2500)}
async function load(op){
const r=await fetch('/api',op?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...op,version:s.version})}:{})
if(!r.ok)throw Error(await r.text())
s=await r.json()
selected.clear()
if(s.live){liveGraph();return}
render()
}
const opts=(values,value)=>Object.entries(values).map(([k,v])=>`<option value="${esc(k)}" ${k===value?'selected':''}>${esc(v)}</option>`).join('')
const map=a=>Object.fromEntries(a.map(v=>[v,v]))
function report(){
const count=k=>s.items.filter(n=>n.review_status===k).length
return `<section><h2>知识更新报告</h2><p>新增 ${count('confirmed')+count('edited')}（含修改 ${count('edited')}） · 关联已有 ${count('linked')} · 忽略 ${count('ignored')} · 新增关系 ${s.edges.filter(e=>!e.manual&&(e.document_id||s.doc)===s.doc).length}</p><h3>本次发现的潜在知识盲区</h3><p>${s.items.filter(n=>n.review_status!=='ignored'&&(n.inferred||n.original_ai_content.name==='HSIC')).map(n=>esc(n.name)+(n.inferred?' · 建议学习':' · 待检测')).join('　')||'暂无建议'}</p><small>仅为 AI 学习建议，尚未验证掌握程度。</small><br><div class="row">${btn('查看个人知识图谱','p2','primary')}${btn('开始知识掌握度测试','p5')}</div></section>`
}
function playCurrent(live=false){
 const id=location.hash.split('/')[1]
 const p=[draft,...plans].find(x=>x&&x.id===id)||draft||plans[0]
 if(p&&graphView?.play)graphView.play(p,plans,live)
 else if(!p&&live)location.hash='idea'
}
window.addEventListener('hashchange',()=>{
 if(!s?.live)return
 if(location.hash.startsWith('#play')&&graphView?.play){
 if(!plans.length&&!draft){location.hash='idea';return}
 playCurrent()
 }else liveGraph()
})
let plans=[],draft,watch,revision=0
async function syncPlans(event){
const rev=++revision
try{
 if(event?.type==='retrieval'||event?.type==='stage')draft=event.data
 else{
 const r=await fetch('/plans',{cache:'no-store'})
 if(!r.ok)throw Error()
 const result=await r.json()
 if(rev!==revision)return
 plans=result
 if(draft&&plans.some(p=>p.id===draft.id))draft=null
 }
 if(event){
 history.replaceState(null,'','#play/'+(event.type==='plan'?event.data:event.data.id))
 if(!graphView?.play)liveGraph()
 else playCurrent(true)
 return
 }
 if(location.hash.startsWith('#play'))playCurrent(true)
 if(location.hash.startsWith('#idea'))liveGraph()
}catch{toast('推演记录加载失败，请刷新')}
}
function liveGraph(){
if(!watch){
 watch=new EventSource('/watch')
 watch.onopen=()=>syncPlans()
 watch.onmessage=e=>syncPlans(JSON.parse(e.data))
}
document.body.classList.add('live')
document.title='知识图谱 · Knowledge Accelerator'
main.className='graphPage'
graphView?.dispose()
main.innerHTML='<div class="row brand"><b>'+'<svg viewBox="0 0 32 32" fill="none"><path d="M6 20 15 6 26 12 20 26 6 20 26 12" stroke="currentColor" stroke-width="1.8"/><g fill="currentColor"><circle cx="6" cy="20" r="4"/><circle cx="15" cy="6" r="3.4"/><circle cx="26" cy="12" r="3.7"/><circle cx="20" cy="26" r="3"/></g></svg></b><strong>Knowledge Accelerator</strong><h1>知识图谱</h1>'+gap+'<em class="green" id="sync">本地同步 · DeepSeek Harness</em></div>'
const settings=graphView?.settings||{scope:'all',layout:'d3-force',color:'领域',domain:'',preview:false}
graphView=(location.hash.startsWith('#idea')?mountTrace:location.hash.startsWith('#article')?mountArticle:mountGraph)({main,s,esc,opts,map,rel,icon,icons,toast,load,modal,settings,plans,draft})
const marks={'关系网络':'network','知识聚类':'shapes','文章逻辑链':'list-tree','网络推演':'orbit','想法推演':'orbit','方案明细':'clipboard-list'}
for(const el of main.querySelectorAll('.switch button')){
 const glyph=marks[el.textContent.trim()]
 if(glyph)el.insertAdjacentHTML('afterbegin',icon(glyph))
}
icons()
if(location.hash.startsWith('#play')&&(draft||plans.length))playCurrent()
}
let syncing=false
setInterval(async()=>{
if(!s?.live||modal.open||syncing||document.hidden)return
syncing=true
try{
const r=await fetch('/api',{cache:'no-store'})
if(!r.ok)throw Error()
const next=await r.json()
if(next.version>s.version&&!modal.open){if(next.articles?.[0]?.id&&next.articles[0].id!==s.articles?.[0]?.id)history.replaceState(null,'','#article/'+next.articles[0].id);s=next;liveGraph();toast('知识图谱已更新')}
$('#sync').textContent='本地同步 · DeepSeek Harness'
}catch{$('#sync').textContent='同步中断 · 正在重试'}finally{syncing=false}
},2500)
function render(){
graphView?.dispose()
main.classList.toggle('graphPage',page===2)
$('nav').innerHTML=pages.slice(0,4).map((p,i)=>btn(p,'p'+i,i===(page===4?1:page)?'active':'',['house','files','network','chart-no-axes-combined'][i])).join('')
const total=s.items.length,left=s.items.filter(pending).length,done=total-left,percent=total?Math.round(done*100/total):0
main.innerHTML=btn(page===4?'返回资料列表':'返回审核中心',page===4?'p1':'p4','plain','arrow-left')+`<h1>${pages[page]}</h1>`
if(page===2){
const mind=location.hash==='#mind'
main.insertAdjacentHTML('beforeend','<div class="row modes">'+btn('网络图','network',mind?'':'active','network')+btn('思维导图','mind',mind?'active':'','workflow')+'</div>')
graphView=(mind?mountMind:mountGraph)({main,s,esc,opts,map,rel,icon,icons,toast,load,modal,settings:graphView?.mind===mind?graphView.settings:undefined})
return
}
if(page!==4){
main.innerHTML+=page===1?`<header>${icon('file-text')}${s.file}${gap}解析已完成 ${btn('知识审核','p4','primary')}</header>`:'<p>此功能尚未开放。</p>'
return icons()}
main.innerHTML+=`<p>Review the knowledge extracted from your research materials.</p><header>${icon('file-text')}<strong style="margin:0;font-size:14px">${s.file}</strong><small>学术论文 · 演示数据</small>${gap}<em class="green">✓ 解析已完成</em></header>
<div class="metrics">${[['识别知识节点',total,'blocks','blue'],['已有知识',s.items.filter(n=>n.match).length,'database','green'],['待审核',left,'clock-3','yellow']].map(([t,v,i,c])=>`<div class="metric row"><em class="${c}">${icon(i)}</em><div><small>${t}</small><span>${v}</span></div></div>`).join('')}</div>
<div class="row">审核进度${gap}<small>已处理 ${done} / ${total}</small><span style="color:#2862db">${percent}%</span></div><progress value="${percent}" max="100"></progress>
${total&&!left?report():''}<div class="tabs row">${tabs.map((t,i)=>btn(t,'t'+i,i===tab?'active':'')).join('')}</div>
<div class="row"><div class="search grow">${icon('search')}<input placeholder="搜索知识名称或英文名" value="${esc(q)}"></div><select id="level">${opts({'':'全部置信度',高:'高 ≥ 90%',中:'中 70–89%',低:'低 < 70%'},level)}</select><select id="kind">${opts({'':'全部知识类型',...map(types)},kind)}</select>${btn('批量审核','batch','','list-checks')}</div><div id="selection"></div><div id="list"></div>`
$('.search input').oninput=e=>{q=e.target.value;list()}
$('#level').onchange=e=>{level=e.target.value;list()}
$('#kind').onchange=e=>{kind=e.target.value;list()}
list()
}
function list(){
const visible=s.items.filter(n=>[true,pending(n),...types.map(t=>n.knowledge_type===t),!pending(n)][tab]&&(!kind||kind===n.knowledge_type)&&(!level||level===(n.extraction_confidence>=90?'高':n.extraction_confidence>=70?'中':'低'))&&(n.name+' '+n.english_name).toLowerCase().includes(q.trim().toLowerCase()))
$('#list').innerHTML=visible.map(n=>{
const status=n.review_status
return `<article data-id="${n.id}"><div class="row">${pending(n)?`<input type="checkbox" aria-label="选择 ${esc(n.name)}" ${selected.has(n.id)?'checked':''}>`:''}<h2>${esc(n.name)}</h2><em class="${['blue','green','purple'][types.indexOf(n.knowledge_type)]}">${n.knowledge_type}</em>${gap}<em class="${pending(n)?'yellow':status==='ignored'?'':'green'}">● ${states[status]}</em></div><small>${esc(n.english_name)}</small><p>${esc(n.definition)}</p>
<small>${icon('tag')}${esc(n.domain)}　${icon('sparkles')} AI 置信度 ${n.extraction_confidence}%　${icon('book-open')}第 ${n.source_page} 页 · ${n.source_section} ${n.inferred?'（推断）':''}　${status==='linked'?'关联 '+n.library_id:n.match?'匹配 '+n.match:'未发现重复'}</small>
<div class="row actions">${btn('查看来源','source','plain','file-text')}${gap}${pending(n)?btn('忽略','ignored','plain')+btn(n.match?'修改后新建':'修改','edited')+btn(n.match?'关联已有节点':'确认',n.match?'linked':'confirmed','primary','check'):btn('审核记录','history')+(status==='ignored'?btn('恢复','restore'):'')}</div></article>`
}).join('')||`<section>没有符合条件的知识节点。${btn('清除筛选','clear')}</section>`
$('#list').onchange=e=>{const id=e.target.closest('article').dataset.id;selected[e.target.checked?'add':'delete'](id);selection()}
selection();icons()
}
function selection(){
$('#selection').innerHTML=selected.size?`<section class="row">已选 ${selected.size} 项（含隐藏项）${gap}${btn('批量确认','bconfirmed')}${btn('批量关联','blinked')}${btn('批量忽略','bignored')}${btn('取消选择','cancel')}</section>`:''
}
function popup(title,html,submit,op){
modal.innerHTML=`<form><div class="row"><h2>${title}</h2>${gap}${btn('关闭','close','plain')}</div>${html}<p id="error"></p>${submit?`<button class="primary">${submit}</button>`:''}</form>`
$('form').onsubmit=async e=>{
e.preventDefault()
const data=Object.fromEntries(new FormData(e.target)),{reason,target,...fields}=data
const b=e.target.querySelector('.primary');b.disabled=true
try{await load({...op,fields,reason,target});modal.close();toast('审核记录已保存');if(!s.items.some(pending))window.scrollTo(0,0)}
catch(err){$('#error').textContent=err.message;b.disabled=false}
}
modal.showModal()
}
document.onclick=e=>{
const a=e.target.closest('button')?.dataset.act
if(!a)return
if(['network','mind'].includes(a)){history.replaceState(null,'',a==='mind'?'#mind':'#graph');return render()}
if(a==='close')return modal.close()
if(/^p\d/.test(a)){page=+a[1];history.replaceState(null,'',page===2?'#graph':'/');render();return window.scrollTo(0,0)}
if(a==='clear'){q=kind=level='';tab=0;return render()}
if(/^t\d/.test(a)){tab=+a[1];return render()}
if(a==='cancel'){selected.clear();return list()}
if(a==='batch'){
if(!selected.size)document.querySelectorAll('article input').forEach(x=>selected.add(x.closest('article').dataset.id))
if(!selected.size)toast('当前没有待审核节点')
return list()}
const batch=a.startsWith('b'),action=batch?a.slice(1):a,ids=batch?[...selected]:[e.target.closest('article').dataset.id],op={ids,action,batch}
const nodes=ids.map(id=>s.items.find(n=>n.id===id)),n=nodes[0],names='<p>'+nodes.map(x=>esc(x.name)).join('、')+'</p>'
if(a==='source')return popup('原文依据',`<p>${s.file} · 第 ${n.source_page} 页 · ${n.source_section}</p><em class="yellow">演示数据 · 模拟页码与摘录</em><blockquote>${esc(n.source_excerpt)}</blockquote><p>${n.inferred?'AI 根据因果发现主题推断，原文未直接提及该概念。':'AI 根据片段中的术语识别候选概念 '+esc(n.original_ai_content.name)+'。'}</p>`)
if(a==='history')return popup('审核记录',s.records.filter(r=>r.node_id===n.id).map(r=>`<p>${new Date(r.created_at).toLocaleString()} · ${states[r.action]||'恢复'} ${esc(r.reason)}</p>${Object.keys(n.original_ai_content).filter(k=>r.original_content[k]!==r.modified_content[k]).map(k=>esc(r.original_content[k])+' → '+esc(r.modified_content[k])).join('<br>')}`).join(''))
if(action==='ignored')return popup('忽略知识节点',names+`<label>忽略原因<select name="reason">${opts(map(['已经掌握，不需要加入学习计划','与当前研究方向无关','AI 识别错误','其他原因']))}</select></label>`,'确认忽略',op)
if(batch||a==='restore')return popup(a==='restore'?'恢复审核':action==='linked'?'批量关联':'批量确认',names+(batch?'仅批量处理高置信度、无冲突的同类节点。':'将重新进入待审核列表。'),'确认操作',op)
const targets=Object.fromEntries(s.library.map(x=>[x.id,x.id+' / '+x.name]))
if(a==='linked')return popup('关联已有节点','AI 识别节点'+names+`<label>已有知识节点<select name="target">${opts(targets,n.match)}</select></label>`,'确认关联',op)
popup(a==='edited'?'修改知识节点':'确认知识节点',Object.entries({name:'知识名称',english_name:'英文名称',definition:'知识定义',domain:'所属领域'}).map(([k,t])=>`<label>${t}${k==='definition'?`<textarea name="${k}">${esc(n[k])}</textarea>`:`<input name="${k}" value="${esc(n[k])}">`}</label>`).join('')+`<label>知识类型<select name="knowledge_type">${opts(map([types[0],types[2]]),n.knowledge_type)}</select></label><label>推荐关系<select name="relation_type">${opts(rel,n.relation_type)}</select></label><label>目标节点<select name="target_node_id">${opts(targets,n.target_node_id)}</select></label><label>修改原因（可选）<input name="reason"></label><small>入库后掌握状态为「未验证」</small>`,a==='edited'?'保存并入库':'确认入库',op)
}
load().catch(e=>{main.textContent='加载失败，请刷新重试。'+e.message})
})()

