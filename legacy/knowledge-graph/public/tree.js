export function tree(s,mode){
const doc=mode==='paper',key=doc?'doc:'+s.doc:mode
if(!['paper','domain','mastery','prerequisite'].includes(mode))throw Error('未知视图')
const saved=s.maps?.[key]||[],root={id:'root',label:doc?s.file.replace(/\.pdf$/i,'').replaceAll('_',' '):({domain:'个人知识体系',mastery:'掌握状态',prerequisite:'前置知识'})[mode]}
const list=[root]
const add=n=>{list.push(n);return n.id}
const group=label=>list.find(n=>n.group&&n.label===label)?.id||add({id:'g'+encodeURIComponent(label),label,parent:'root',group:true})
const nodes=doc?s.items.filter(x=>x.source_document_id===s.doc&&x.review_status!=='ignored'):s.library
for(const x of nodes){
const item=doc&&x.library_id?s.library.find(n=>n.id===x.library_id):x
const parent=mode==='prerequisite'?'root':group(mode==='mastery'?item.mastery_status:item.domain)
add({id:'n'+x.id,label:item.name,parent,item,source:x})
}
if(mode==='prerequisite')for(const e of s.edges.filter(e=>e.relation_type==='prerequisite')){
const child=list.find(n=>n.id==='n'+e.source_node_id)
if(child&&child.parent==='root')child.parent='n'+e.target_node_id
}
for(const x of saved)if(x.custom)add({...x,parent:'root'})
for(const n of list){
const x=saved.find(x=>x.id===n.id)
if(!x)continue
if(x.label)n.label=x.label
n.fold=x.fold
if(n.parent&&x.parent&&list.some(v=>v.id===x.parent)){
let p=list.find(v=>v.id===x.parent)
while(p&&p!==n)p=list.find(v=>v.id===p.parent)
if(!p)n.parent=x.parent
}
}
return {list,key,saved}
}
export function updateMind(s,{mode,id,action,value}){
const {list,key,saved}=tree(s,mode)
const n=list.find(x=>x.id===id)
if(!n)throw Error('节点不存在')
function patch(id,data){
let x=saved.find(v=>v.id===id)
if(!x){x={id};saved.push(x)}
Object.assign(x,data)
}
if(action==='rename'||action==='add'){
if(typeof value!=='string'||!value.trim()||value.length>100)throw Error('名称需为 1 至 100 个字符')
if(action==='rename')patch(id,{label:value.trim()})
else {patch('c'+crypto.randomUUID(),{label:value.trim(),custom:true,parent:id});patch(id,{fold:false})}
}else if(action==='move'){
let p=list.find(x=>x.id===value)
if(!p||!n.parent)throw Error('请选择有效分支')
while(p){
if(p===n)throw Error('不能移到自身或下级节点')
p=list.find(x=>x.id===p.parent)
}
patch(id,{parent:value});patch(value,{fold:false})
}else if(action==='delete'&&n.custom){
for(const v of list.filter(v=>v.parent===id))patch(v.id,{parent:n.parent})
saved.splice(saved.findIndex(v=>v.id===id),1)
}else if(action==='fold')patch(id,{fold:!n.fold})
else if(action==='all')list.forEach(v=>patch(v.id,{fold:!!value&&v.id!=='root'}))
else throw Error('导图操作无效')
s.maps??={}
s.maps[key]=saved
s.version++
}
