const rows=[
['HSIC','Hilbert-Schmidt Independence Criterion','统计学','基于核方法衡量两个随机变量之间统计依赖程度的准则。',98],
['SHAP','SHapley Additive exPlanations','可解释人工智能','通过量化特征对预测结果的贡献，解释机器学习模型的输出。',97,'XAI-001'],
['条件独立性','Conditional Independence','统计学','给定一组变量后，另外两个变量相互独立。理解部分因果发现方法可能需要这一概念。',82],
['ANM','Additive Noise Model','因果推断','将结果变量表示为原因变量的函数与独立噪声之和。',96],
['GBT','Gradient Boosted Trees','机器学习','通过逐步添加决策树来优化损失函数的集成方法。',94],
['DFN','','因果发现','缩写含义待核实，请对照原文。',55],
['Bootstrap','Bootstrap Resampling','统计学','通过有放回重采样估计统计量的抽样分布。',99,'STAT-002'],
['DBSCAN','Density-Based Spatial Clustering of Applications with Noise','机器学习','利用密度连接识别聚类与噪声点。',96,'ML-003'],
['因果发现','Causal Discovery','因果推断','从数据中推断潜在因果结构。',99,'CD-001'],
['核方法','Kernel Methods','统计学','借助核函数计算特征空间中的内积。',98,'STAT-003'],
['决策树','Decision Tree','机器学习','通过分支规则进行预测。',98,'ML-005'],
['回归分析','Regression Analysis','统计学','分析响应变量与解释变量间的关系。',96,'STAT-004']]
export const types=['新知识','已有知识','前置知识推断']
export const relations={related_to:'关联',prerequisite:'是其前置',contains:'包含',applied_in:'应用于'}
const uid=()=>crypto.randomUUID(), now=()=>new Date().toISOString()
export function seed(){
const s={version:0,doc:'rex',file:'ReX_Causal_Discovery.pdf',items:[],library:[],edges:[],records:[],evidence:[]}
rows.forEach(([name,english_name,domain,definition,extraction_confidence,match],i)=>{
const inferred=i===2,source_section=['Introduction','Methods','Experiments'][i%3]
const original_ai_content={name,english_name,domain,definition,knowledge_type:match?types[1]:inferred?types[2]:types[0],relation_type:match||i===5?'':'related_to',target_node_id:['STAT-003','','CD-001','CD-001','ML-005'][i]||''}
const n={...original_ai_content,id:'rex-'+i,original_ai_content,extraction_confidence,match,inferred,source_document_id:s.doc,source_page:i+2,source_section,source_excerpt:inferred?'Causal discovery methods are compared.': 'The discussion includes '+name+'.',created_at:now(),updated_at:now(),review_status:'pending',mastery_status:'未验证'}
s.items.push(n)
if(match)s.library.push({...n,id:match,source_document_id:'prior',review_status:'confirmed'})
})
for(const n of s.items.slice(7))review(s,{ids:[n.id],action:'linked'})
return s}
const keys=n=>[n.name,n.english_name].filter(Boolean).map(x=>x.normalize('NFKC').toLowerCase().replace(/[\s-]/g,''))
function check(ok,msg){if(!ok)throw Error(msg)}
export function review(s,{ids,action,fields={},reason='',target,batch}){
check(ids.length&&['linked','confirmed','edited','ignored','restore'].includes(action),'请选择有效操作')
for(const id of ids){
const n=s.items.find(x=>x.id===id&&x.source_document_id===s.doc)
check(n&&n.review_status===(action==='restore'?'ignored':'pending'),'状态已变化，请刷新')
const before={...n},time=now()
if(batch||ids.length>1){
check(['linked','confirmed','ignored'].includes(action)&&!Object.keys(fields).length&&!target,'批量操作无效')
if(action!=='ignored')check(n.extraction_confidence>=90&&!n.conflict&&(action==='linked'?n.match&&s.library.find(x=>x.id===n.match)?.definition===n.definition:n.knowledge_type===types[0]&&!n.match),'仅支持高置信度且无冲突的同类节点')
}
if(action==='linked'){
const dest=s.library.find(x=>x.id===(target||n.match))
check(dest,'请选择已有节点')
n.library_id=dest.id
}
if(['confirmed','edited'].includes(action)){
for(const k in n.original_ai_content)if(k in fields)n[k]=fields[k].trim()
check(n.name&&n.definition&&n.domain&&types.includes(n.knowledge_type)&&n.knowledge_type!==types[1],'请填写完整信息，已有知识请使用关联')
check(!s.library.some(x=>keys(x).some(k=>keys(n).includes(k))),'名称或英文名重复，请关联已有节点或修改名称')
n.library_id=uid()
if(n.relation_type){
check(Object.hasOwn(relations,n.relation_type)&&s.library.some(x=>x.id===n.target_node_id)&&n.target_node_id!==n.library_id,'关系冲突，请检查目标')
s.edges.push({id:uid(),source_node_id:n.library_id,target_node_id:n.target_node_id,relation_type:n.relation_type,inferred:n.inferred,document_id:s.doc,confidence:n.extraction_confidence,evidence:n.source_excerpt,review_status:'confirmed'})
}}
if(action==='ignored')check(reason.trim(),'请选择忽略原因')
n.review_status=action==='restore'?'pending':action
n.updated_at=time
if(n.library_id)n.confirmed_at=time
if(['confirmed','edited'].includes(action))s.library.push({...n,id:n.library_id,created_at:time})
s.records.push({id:uid(),node_id:id,action,original_content:before,modified_content:{...n},reason,created_at:time})
}
s.version++
}
export function changeEdge(s,{action,id,source_node_id:a,target_node_id:b,relation_type:t}){
 const old=s.edges.find(e=>e.id===id)
 check(['create','update','delete'].includes(action)&& (action==='create'?!id:!!old),'关系已变化')
 const others=s.edges.filter(e=>e!==old)
 let next=null
 if(action!=='delete'){
 check(a!==b&&[a,b].every(k=>s.library.some(n=>n.id===k))&&Object.hasOwn(relations,t),'请指定两个不同的入库节点和关系类型')
 check(!others.some(e=>e.relation_type===t&&((e.source_node_id===a&&e.target_node_id===b)||(t==='related_to'&&e.source_node_id===b&&e.target_node_id===a))),'关系已存在')
 if(['contains','prerequisite'].includes(t)){
 const seen=new Set([b])
 for(const k of seen)for(const e of others)if(e.relation_type===t&&e.source_node_id===k)seen.add(e.target_node_id)
 check(!seen.has(a),'此关系会形成循环')
 }
 next={id:old?.id||uid(),source_node_id:a,target_node_id:b,relation_type:t,review_status:'confirmed',evidence:'用户维护',confidence:null,manual:true}
 others.push(next)
 }
 s.edges=others
 s.records.push({id:uid(),node_id:old?.source_node_id||a,action:'edge_'+action,original_content:old||null,modified_content:next,created_at:now()})
 s.version++
}

