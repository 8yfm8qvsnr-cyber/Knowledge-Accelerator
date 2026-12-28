import {score} from './results.mjs'
export function validateMap(m){
 const fail=msg=>{throw Error('方法图校验失败 · '+msg)}
 const text=(x,k)=>{if(typeof x!=='string'||!x.trim())fail(k+' 需要文本')}
 if(m?.format!=='method-map/1')fail('format')
 for(const k of ['title','question','summary','citation'])text(m[k],k)
 if(m.source&&!/^https?:\/\//i.test(m.source))fail('source 仅支持 HTTP(S)')
 for(const k of ['source','variant','notice'])if(m[k]!=null)text(m[k],k)
 if(m.datasets!=null){
  if(!Array.isArray(m.datasets))fail('datasets 应为数组')
  const ids=new Set()
  for(const d of m.datasets){
   for(const key of ['id','name','title','unit','size','scoring','rule','evidence','files','interpretation'])text(d[key],key)
   if(!/^[a-zA-Z0-9_-]+$/.test(d.id)||ids.has(d.id))fail('实验 ID 无效或重复')
   ids.add(d.id)
   if(d.runs!=null){if(!Array.isArray(d.runs))fail("实测批次应为数组");d.runs.forEach(score)}
   if(d.resources!=null){
    const {checked,verdict,items}=d.resources
    text(checked,'checked');text(verdict,'verdict')
    if(!Array.isArray(items)||!items.length)fail('资源列表为空')
    for(const x of items){
     for(const k of ['kind','label','status','note'])text(x[k],k)
     if(x.url!=null){
      text(x.url,'url')
      const u=new URL(x.url)
      if(!['http:','https:'].includes(u.protocol)||u.username||u.password)fail('资源链接无效')
     }
    }
   }
   if(!Number.isInteger(d.page)||d.page<1)fail('缺少数据来源页码')
   for(const [key,n] of Object.entries({fields:4,steps:3,metrics:4,gaps:2})){
    if(!Array.isArray(d[key])||!d[key].length)fail('缺少 '+key)
    for(const row of d[key]){
     if(!Array.isArray(row)||row.length!==n)fail(key+' 列数错误')
     row.forEach(v=>text(v,key))
    }
   }
  }
 }
 let count=0
 function check(g,path){
  if(!Array.isArray(g.nodes)||!g.nodes.length||!Array.isArray(g.edges))fail(path+' 缺少节点或连线')
  const ids=new Set(),used=new Set()
  for(const n of g.nodes){
   if(typeof n.id!=='string'||!/^\w[\w-]*$/.test(n.id)||ids.has(n.id))fail(path+' 重复或无效 ID '+n.id)
   ids.add(n.id);count++
   for(const k of ['title','evidence'])text(n[k],path+'/'+n.id+' '+k)
   for(const k of ['subtitle','purpose','operation','result','formula','uncertainty'])if(n[k]!=null)text(n[k],k)
   if(n.detail)check(n.detail,path+'/'+n.id)
  }
  for(const e of g.edges){
   if(!Array.isArray(e)||!ids.has(e[0])||!ids.has(e[1]))fail(path+' 悬空连线 '+JSON.stringify(e))
   if(e[2]!=null)text(e[2],'连线注释')
   if(e[3]&&!['flow','loop','condition','state','uncertain'].includes(e[3]))fail(path+' 未知连线种类')
   used.add(e[0]);used.add(e[1])
  }
  if(ids.size>1)for(const id of ids)if(!used.has(id))fail(path+' 孤立节点 '+id)
 }
 check(m,m.title);return count
}
