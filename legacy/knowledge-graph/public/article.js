export function mountArticle({main,s,esc,opts,icon,icons,settings}){
const articles=s.articles||[]
const id=location.hash.split('/')[1]
const article=articles.find(a=>a.id===id)||articles[0]
const $=q=>main.querySelector(q)
main.insertAdjacentHTML('beforeend',`<div class="tools row"><div class="switch"><button data-mode="network">关系网络</button><button data-mode="cluster">知识聚类</button><button class="primary">文章逻辑链</button><button data-mode="idea">想法推演</button></div>${article?`<select aria-label="选择文章" id="paper">${opts(Object.fromEntries(articles.map(a=>[a.id,a.title+' · '+new Date(a.created_at).toLocaleString()])),article.id)}</select><div class="grow"></div><button id="outline">${icon('list')}精简视图</button>`:''}</div>`)
for(const b of main.querySelectorAll('[data-mode]'))b.onclick=()=>{settings.cluster=b.dataset.mode==='cluster';settings.group='';location.hash=b.dataset.mode==='idea'?'idea':'graph'}
if(!article){
main.insertAdjacentHTML('beforeend',`<div class="articleBlank"><b>${icon('file-text')}</b><h2>等待第一篇文章</h2><p>在 Harness 会话中说「开始记录知识」，然后粘贴文章或上传可读文件。</p><small>模型提取论证步骤后，逻辑链会自动出现在这里。</small></div>`)
icons()
return {settings,dispose(){}}
}
$('#paper').onchange=e=>location.hash='article/'+e.target.value
const {steps}=article
const nodes=new Map(s.library.map(n=>[n.id,n]))
const number=i=>String(i+1).padStart(2,'0')
main.insertAdjacentHTML('beforeend',`<div class="reading"><div class="flow"><div class="paperTitle"><small>${icon('file-text')} ${steps.length} 个论证步骤 · ${new Set(steps.map(x=>x.nodeId)).size} 个知识点</small><h2>${esc(article.title)}</h2><small>${esc(article.source)}</small></div>
${steps.map((x,i)=>`<div class="stage">${i?`<div class="transition ${x.inferred?'guess':''}">${icon('arrow-down')}<span>${esc(x.link)}</span></div>`:''}<button class="step" data-step="${i}"><strong>${number(i)}</strong><div><div class="row"><em class="blue">${esc(x.role)}</em>${x.inferred?'<em class="yellow">模型推断</em>':''}<small>${esc(x.location)}</small></div><h3>${esc(x.name)}</h3><div class="point">${esc(x.point)}</div></div></button></div>`).join('')}</div>
<div class="readerPanel"><div class="row"><h3>论证脉络</h3><div class="grow"></div><button aria-label="上一步" id="prev">${icon('chevron-up')}</button><button aria-label="下一步" id="next">${icon('chevron-down')}</button></div>
<div class="outlineList">${steps.map((x,i)=>`<button data-step="${i}">${number(i)}　${esc(x.role)} · ${esc(x.name)}</button>`).join('')}</div><div id="stepDetail"></div></div></div>`)
let current=0
function select(i,scroll=true){
current=i
const x=steps[i],n=nodes.get(x.nodeId)
for(const b of main.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===i))
$('#prev').disabled=i===0;$('#next').disabled=i===steps.length-1
$('#stepDetail').innerHTML=`<small>步骤 ${number(i)} / ${steps.length} · ${esc(x.location)}</small><h3>${esc(x.name)}</h3><em>${esc(n?.domain)}</em><p>${esc(n?.definition)}</p><small>${x.inferred?'模型推断，请对照原文核实':'文章内容由模型概括，请以原文为准'}</small><p>箭头表示论证顺序，不代表因果关系。</p>`
if(scroll){
$(`.step[data-step="${i}"]`).scrollIntoView({block:'center',behavior:'smooth'})
$(`.outlineList [data-step="${i}"]`).scrollIntoView({block:'nearest'})
}
}
for(const b of main.querySelectorAll('[data-step]'))b.onclick=()=>select(+b.dataset.step)
$('#prev').onclick=()=>select(current-1)
$('#next').onclick=()=>select(current+1)
$('#outline').onclick=()=>{
const compact=$('.flow').classList.toggle('compact')
$('#outline').textContent=compact?'展开论证':'精简视图'
}
select(0,false);icons()
return {settings,dispose(){}}
}
