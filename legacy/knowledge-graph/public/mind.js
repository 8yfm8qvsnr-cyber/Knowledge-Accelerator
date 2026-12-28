import {tree} from './tree.js'
export function mountMind({main,s,esc,opts,icon,icons,toast,load,modal,settings:cfg={mode:'paper',layout:'both',id:'root'}}){
const {list}=tree(s,cfg.mode),root=list[0],get=id=>list.find(n=>n.id===id),kids=n=>list.filter(x=>x.parent===n.id)
let active=get(cfg.id)||root,scale=1,drag,clickTimer,busy=false
const $=q=>main.querySelector(q),colors=['#3474dc','#0a9887','#8760d5','#d38028','#c64f85','#40769b']
const button=(a,t,i)=>`<button data-m="${a}" title="${t}" aria-label="${t}">${i?icon(i):t}</button>`
main.insertAdjacentHTML('beforeend',`<div class="tools row"><select aria-label="组织方式" id="organization">${opts({paper:'按论文组织',domain:'按学科组织',prerequisite:'按前置知识',mastery:'按掌握程度'},cfg.mode)}</select><select id="direction" aria-label="导图布局">${opts({both:'双侧布局',right:'向右展开',down:'向下展开'},cfg.layout)}</select>${button('expand','展开全部')}${button('collapse','折叠全部')}<div class="grow"></div>${button('svg','导出 SVG')}${button('png','导出 PNG')}</div>
<div class="workspace mind"><div class="scene"><div class="sheet"><svg xmlns="http://www.w3.org/2000/svg" role="tree" class="map"></svg></div><div class="zoom">${button('plus','放大','plus')}${button('minus','缩小','minus')}${button('fit','适应窗口','scan')}${button('full','切换全屏','maximize')}</div></div>
<div class="panel"><div class="search">${icon('search')}<input placeholder="搜索节点，回车定位"></div><div id="info"></div></div></div>`)
const ws=$('.mind'),sheet=$('.sheet'),svg=$('.map'),down=cfg.layout==='down'
const textWidth=document.createElement('canvas').getContext('2d')
textWidth.font='600 15px Microsoft YaHei'
function measure(n){
n.width=Math.max(108,Math.min(228,Math.ceil(textWidth.measureText(n.label).width)+54))
n.children=n.fold?[]:kids(n)
n.span=Math.max(down?248:93,n.children.reduce((sum,c)=>sum+measure(c),0))
return n.span
}
measure(root)
const spacing=[0]
function space(n,d){
for(const c of n.children){
spacing[d+1]=Math.max(spacing[d+1]||194,(n.width+c.width)/2+54)
space(c,d+1)
}
}
space(root,0)
for(let i=1;i<spacing.length;i++)spacing[i]+=spacing[i-1]
root.x=root.y=0;root.color='#255fcb'
const visible=[root]
function layout(nodes,side,depth,center,color){
let start=center-nodes.reduce((v,n)=>v+n.span,0)/2
for(const n of nodes){
const mid=start+n.span/2
n.x=down?mid:side*spacing[depth]
n.y=down?depth*125:mid
n.color=color||colors[root.children.indexOf(n)%colors.length]
visible.push(n)
layout(n.children,side,depth+1,mid,n.color)
start+=n.span
}
}
if(cfg.layout==='both'){
const sides=[[],[]],sums=[0,0]
for(const n of root.children){const i=Number(sums[0]>sums[1]);sides[i].push(n);sums[i]+=n.span}
layout(sides[0],1,1,0);layout(sides[1],-1,1,0)
}else layout(root.children,1,1,0)
const minX=Math.min(...visible.map(n=>n.x-n.width/2))-44,minY=Math.min(...visible.map(n=>n.y))-80
const width=Math.max(...visible.map(n=>n.x+n.width/2))-minX+44,height=Math.max(...visible.map(n=>n.y))-minY+80
svg.setAttribute('viewBox',`${minX} ${minY} ${width} ${height}`)
svg.innerHTML=visible.slice(1).map(n=>{
const p=get(n.parent),x=(p.x+n.x)/2,y=(p.y+n.y)/2
return `<path d="M${p.x},${p.y} C${down?`${p.x},${y} ${n.x},${y}`:`${x},${p.y} ${x},${n.y}`} ${n.x},${n.y}" fill="none" stroke="${n.color}" stroke-width="2.5" opacity=".65" ${n.source?.inferred?'stroke-dasharray="6 5"':''}/>`
}).join('')+visible.map(n=>{
const draft=n.source?.review_status==='pending',has=kids(n).length
let label=n.label
while(label.length>1&&textWidth.measureText(label).width>n.width-38)label=label.slice(0,-1)
return `<g role="treeitem" aria-label="${esc(n.label)}" data-id="${n.id}" transform="translate(${n.x},${n.y})" font-family="Microsoft YaHei, sans-serif" text-anchor="middle" style="cursor:pointer"><title>${esc(n.label)}</title><rect x="${-n.width/2}" y="-23" width="${n.width}" height="46" rx="13" fill="${n===root?n.color:n.group?['#eaf2ff','#def6f1','#f2eaff','#fff1df','#ffedf5','#ebf4fc'][colors.indexOf(n.color)]:'white'}" stroke="${n.color}" ${draft?'stroke-dasharray="5 4"':''}/><text y="5" font-size="16" font-weight="${has?650:500}" fill="${n===root?'white':n.group?n.color:'#263650'}">${esc(label)}${label!==n.label?'…':''}</text>${has?`<g data-fold="1" transform="translate(${down?0:(n.x<0?-1:1)*n.width/2},${down?23:0})"><circle r="11" fill="white" stroke="${n.color}"/><text y="5" fill="${n.color}" font-size="16">${n.fold?'+':'−'}</text></g>`:''}</g>`
}).join('')
function resize(z){
scale=Math.min(3,Math.max(.08,z))
sheet.style.setProperty('--mw',width*scale+'px');sheet.style.setProperty('--mh',height*scale+'px');svg.setAttribute('width',width*scale);svg.setAttribute('height',height*scale)
}
const fit=()=>resize(Math.min(sheet.clientWidth/width,sheet.clientHeight/height,1.35))
function select(n){
active=n;cfg.id=n.id
for(const g of svg.querySelectorAll('[data-id]'))g.querySelector('rect').setAttribute('stroke-width',g.dataset.id===n.id?3:1.4)
const x=n.source
$('#info').innerHTML=`<h2>${esc(n.label)}</h2>${x?`<em>${x.review_status==='pending'?'待审核':esc(n.item.mastery_status)}</em><p>${esc(n.item.definition)}</p>${x.source_document_id===s.doc?`<small>${x.inferred?'AI 推断 · ':''}${s.file} · 第 ${x.source_page} 页（演示）</small><p>${esc(x.source_excerpt)}</p>`:''}`:`<p>${n===root&&cfg.mode==='paper'?'按领域自动组织 · 虚线框表示待审，虚线分支表示推断。':n.custom?'自定义笔记':cfg.mode==='prerequisite'?'上级为学习目标，下级为前置知识。多条路径默认取第一条。':'知识分支'} 共 ${kids(n).length} 个子节点</p>`}
<div class="row">${button('add','添加子节点')}${n.parent?button('peer','添加同级'):''}${button('rename','修改名称')}${n.custom?button('delete','删除笔记'):''}</div>
${n.parent?`<label>移动到<select id="parent">${opts(Object.fromEntries(list.filter(v=>v!==n).map(v=>[v.id,v.label])),n.parent)}</select></label>`:''}
<hr><small>拖到其他节点可调整分支，双击改名。Tab 添加子节点，Enter 添加同级。修改自动保存，仅影响本导图。</small>`
if($('#parent'))$('#parent').onchange=e=>save('move',e.target.value)
}
async function save(action,value,id=active.id){
if(busy)return
busy=true
try{await load({mind:true,mode:cfg.mode,id,action,value});modal.close()}
catch(e){if(modal.open)modal.querySelector('#error').textContent=e.message;else{toast(e.message);select(active)}}finally{busy=false}
}
function promptEdit(a){
const del=a==='delete',rename=a==='rename'
modal.innerHTML=`<form><h2>${del?'删除笔记':rename?'修改导图名称':a==='peer'?'添加同级笔记':'添加子节点'}</h2>${del?'<p>下级节点会保留并移至上一层。</p>':`<label>显示名称<input required maxlength="100" value="${rename?esc(active.label):''}"></label>`}<p id="error"></p><div class="row"><button class="primary">${del?'确认删除':'保存'}</button><button type="button" data-act="close">取消</button></div></form>`
modal.querySelector('form').onsubmit=e=>{e.preventDefault();save(del||rename?a:'add',modal.querySelector('input')?.value,a==='peer'?active.parent:active.id)}
modal.showModal();modal.querySelector('input')?.select()
}
function exportMap(type){
const clone=svg.cloneNode(true)
clone.setAttribute('width',width);clone.setAttribute('height',height)
const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}))
const download=href=>{const a=document.createElement('a');a.href=href;a.download='Knowledge-Map.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
if(type==='svg')return download(url)
const img=new Image()
img.onload=()=>{
const canvas=document.createElement('canvas'),ratio=Math.min(3,8192/Math.max(width,height))
canvas.width=width*ratio;canvas.height=height*ratio
const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height)
download(canvas.toDataURL())
}
img.onerror=()=>toast('图片导出失败');img.src=url
}
function buttons(e){
const a=e.target.closest('button')?.dataset.m
if(!a)return
if(['add','peer','rename','delete'].includes(a))return promptEdit(a)
if(['png','svg'].includes(a))return exportMap(a)
if(a==='full')return ws.classList.toggle('expanded')
if(a==='fit')return fit()
if(['plus','minus'].includes(a))return resize(scale*(a==='plus'?1.2:.83))
save('all',a==='collapse','root')
}
ws.onclick=$('.tools').onclick=buttons
function redraw(){main.querySelector('.modes [data-act=mind]').click()}
$('#organization').onchange=e=>{cfg.mode=e.target.value;cfg.id='root';redraw()}
$('#direction').onchange=e=>{cfg.layout=e.target.value;redraw()}
const observer=new ResizeObserver(fit);observer.observe(sheet)
sheet.onpointerdown=e=>{
const g=e.target.closest('[data-id]')
if(e.button!==0)return
drag={n:get(g?.dataset.id),fold:e.target.closest('[data-fold]'),x:e.clientX,y:e.clientY,l:sheet.scrollLeft,t:sheet.scrollTop}
sheet.setPointerCapture(e.pointerId)
}
sheet.onpointermove=e=>{
if(!drag)return
const dx=e.clientX-drag.x,dy=e.clientY-drag.y
if(Math.hypot(dx,dy)>6)drag.moving=true
if(!drag.n){sheet.scrollLeft=drag.l-dx;sheet.scrollTop=drag.t-dy}
else if(drag.moving)sheet.style.cursor='grabbing'
}
sheet.onpointercancel=()=>{drag=null}
sheet.onpointerup=e=>{
if(!drag)return
const {n,fold,moving}=drag;drag=null;sheet.style.cursor=''
if(!n)return
select(n)
if(moving){
const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-id]')
if(target&&target.dataset.id!==n.id)save('move',target.dataset.id)
}else if(fold)save('fold')
else if(clickTimer===n)promptEdit('rename')
else{clickTimer=n;setTimeout(()=>clickTimer=null,320)}
}
sheet.oncontextmenu=e=>{const g=e.target.closest('[data-id]');if(g){e.preventDefault();select(get(g.dataset.id));$('.panel').scrollTop=0;$('#info button').focus()}}
sheet.onwheel=e=>{e.preventDefault();resize(scale*(e.deltaY<0?1.1:.9))}
$('.search input').onkeydown=e=>{
if(e.key!=='Enter')return
const n=list.find(x=>x.label.toLowerCase().includes(e.target.value.trim().toLowerCase()))
if(!n)return toast('没有找到节点')
select(n)
if(!visible.includes(n))return save('all',false,'root')
resize(Math.max(1,scale))
requestAnimationFrame(()=>[...svg.querySelectorAll('[data-id]')].find(g=>g.dataset.id===n.id).scrollIntoView({block:'center',inline:'center'}))
}
function key(e){
if(modal.open||e.target!==document.body||e.shiftKey||e.ctrlKey||e.altKey)return
if(e.key==='Tab'||(e.key==='Enter'&&active.parent)){e.preventDefault();promptEdit(e.key==='Tab'?'add':'peer')}
}
document.addEventListener('keydown',key)
select(active);fit();icons()
return {mind:true,settings:cfg,dispose(){observer.disconnect();document.removeEventListener('keydown',key)}}
}

