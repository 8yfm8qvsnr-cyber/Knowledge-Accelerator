export function mountTrace({main,icons,esc,opts,settings,plans,draft,rel}){
const id=location.hash.split('/')[1]
const list=draft?[draft,...plans.filter(x=>x.id!==draft.id)]:plans
const p=list.find(x=>x.id===id)||list[0]
const $=q=>main.querySelector(q)
main.insertAdjacentHTML('beforeend',`<div class="tools row"><div class="switch"><button data-mode="network">关系网络</button><button data-mode="cluster">知识聚类</button><button data-mode="article">文章逻辑链</button><button class="primary" aria-current="page">想法推演</button></div>${p?`<button id="onMap">在网络上回放</button><select id="planPick" aria-label="选择想法">${opts(Object.fromEntries(list.map(x=>[x.id,(x.pending?'检索中':new Date(x.updated).toLocaleString())+' · '+x.idea.slice(0,65)])),p.id)}</select>`:''}</div>`)
for(const b of main.querySelectorAll('[data-mode]'))b.onclick=()=>{settings.cluster=b.dataset.mode==='cluster';settings.group='';location.hash=b.dataset.mode==='article'?'article':'graph'}
icons();const handle={settings,dispose(){}}
if(!p){
 main.insertAdjacentHTML('beforeend','<div class="articleBlank"><h2>从一个想法开始</h2><p>在 Harness 里说「开始记录知识」，再提出想法。检索结果、方案和反馈会在这里依次出现。</p></div>')
 return handle
}
$('#onMap').onclick=()=>location.hash='play/'+p.id
$('#planPick').onchange=e=>location.hash='idea/'+e.target.value
const used=new Set(p.evidence.map(x=>x.ref)),pool=p.candidates||p.evidence
const latest=p.feedback.at(-1)
const outcome=f=>({met:'达到本轮判据',missed:'未达标，需调整',uncertain:'尚无定论'})[f?.outcome]||'已有反馈，待判定'
const status=p.pending?'等待模型提交方案':latest?outcome(latest):'待验证'
const chip=x=>`<button data-ref="${esc(x.ref)}" class="cite ${used.has(x.ref)?'used':''}">${esc(x.ref)} · ${esc(x.name)}</button>`
const chips=refs=>pool.filter(x=>refs.includes(x.ref)).map(chip).join('')
const box=(title,text,cls='',extra='')=>`<div class="traceBox ${cls}"><h3>${title}</h3><p>${esc(text)}</p>${extra}</div>`
const arrow='<div class="flowArrow">↓</div>'
const steps=p.steps?.length?p.steps.map((x,i)=>box(`环节 ${i+1}`,x.claim,'',`<div class="row">${chips(x.refs)}</div>${!x.refs.length?'<em class="yellow">缺少直接引用</em>':''}${x.gap?`<p class="gap">尚缺 · ${esc(x.gap)}</p>`:''}`)).join(arrow):box('引用说明','此方案未记录逐步引用，以下依据仅对应整体方案。')
const result=p.feedback.map((f,i)=>box(`第 ${i+1} 轮 · ${outcome(f)}`,f.result,f.outcome==='met'?'passed':'',`<small>${esc(new Date(f.time).toLocaleString())}</small><p>判据对比 · ${esc(f.assessment)}</p><p>↻ 下一步 · ${esc(f.next)}</p>`)).join(arrow)
main.insertAdjacentHTML('beforeend',`<div class="traceGrid">
<div class="traceColumn"><h3>知识库检索</h3><small>${p.candidates?`命中 ${pool.length} 项`:'历史方案 · 仅保存引用'}${p.pending?'':` · 引用 ${used.size} 项`}</small>
${!p.pending?`<h4>方案引用</h4>${p.evidence.map(chip).join('')||'<em class="yellow">没有引用已有知识</em>'}`:''}
${pool.length>used.size?`<h4>${p.pending?'候选知识':'检索到但未引用'}</h4>${pool.filter(x=>!used.has(x.ref)).map(chip).join('')}`:''}
<div id="citation"></div></div>
<div class="traceColumn reasoning"><small>推演路径　·　${status}</small><h2>${esc(p.idea)}</h2>
${p.pending?box('已完成知识检索','等待 Harness 返回可核验的方案和证据缺口。'):box('可检验假设',p.hypothesis,'hypothesis')+arrow+steps+arrow+box('证据缺口',p.gap,'missing')+arrow+box('最小验证',p.test,'',`<p><bdi>判据</bdi> · ${esc(p.criterion)}</p>`)+arrow+box('验证结果 → 反馈',status,'',`<button id="seeResult">查看反馈与调整路径 →</button>`)}
</div>
<div class="traceColumn outcomes"><h3>验证与迭代</h3>${p.pending?'<p>方案尚未生成。</p>':`${result||box('等待验证结果','在 Harness 中告诉模型实际结果，并提供下方方案编号。收到反馈后再对照判据。','missing')}${arrow}${box('未达标时的调整方案',p.fallback)}<button id="returnTest">↻ 回看假设与判据</button><small>方案编号 · ${esc(p.id)}</small>`}</div></div>`)
function cite(ref){
 const x=pool.find(v=>v.ref===ref)
 if(!x)return
 for(const b of main.querySelectorAll('[data-ref]'))b.setAttribute('aria-pressed',String(b.dataset.ref===ref))
 for(const b of main.querySelectorAll('.reasoning .traceBox'))b.classList.toggle('marked',!!b.querySelector('[aria-pressed=true]'))
 const links=p.relations.filter(e=>e.from===ref||e.to===ref)
 const label=k=>esc(pool.find(v=>v.ref===k)?.name||k)
 $('#citation').innerHTML=`<h3>${esc(x.name)}</h3><small>${esc(x.match)} · ${esc(x.domain)}</small><p>${esc(x.definition)}</p>${x.sources.map(t=>`<small>来源 · ${esc(t)}</small>`).join('')}${x.article?`<p>${x.article.inferred?'推断':'文章摘要'} · ${esc(x.article.point)}</p><small>${esc(x.article.source)} · ${esc(x.article.location)}</small>`:''}${links.map(e=>`<p>${label(e.from)} ${esc(rel[e.type]||e.type)} ${label(e.to)}${e.inferred?'（推断）':''}</p>`).join('')}`
}
for(const b of main.querySelectorAll('[data-ref]'))b.onclick=()=>{cite(b.dataset.ref);$('#citation').scrollIntoView({block:'nearest'})}
cite(p.evidence[0]?.ref||pool[0]?.ref)
if(!p.pending){
 $('#seeResult').onclick=()=>{$('.outcomes').scrollIntoView({block:'nearest'});$('.outcomes').scrollTop=0;$('.outcomes').animate([{background:'#e7f3ff'},{background:'white'}],600)}
 $('#returnTest').onclick=()=>$('.hypothesis').scrollIntoView({block:'center'})
}
return handle
}

