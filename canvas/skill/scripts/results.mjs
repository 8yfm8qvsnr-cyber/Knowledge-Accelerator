export function score(r){
 const {nodes,edges,truth}=r
 if(![r.name,r.setup].every(x=>typeof x==='string'&&x.trim())||!Array.isArray(nodes)||!nodes.length||nodes.some(x=>typeof x!=='string'||!x.trim())||new Set(nodes).size!==nodes.length)throw Error('实测信息或节点无效')
 const key=e=>JSON.stringify(e),flip=([a,b])=>[b,a]
 const index=xs=>{
  if(!Array.isArray(xs))throw Error('缺少实测边表')
  const set=new Set()
  for(const e of xs){
   if(!Array.isArray(e)||e.length!==2||e[0]===e[1]||!e.every(x=>nodes.includes(x))||set.has(key(e))||set.has(key(flip(e))))throw Error('需使用无重复、无双向边的有向图')
   set.add(key(e))
  }
  return e=>set.has(key(e))
 }
 const t=index(truth),p=index(edges)
 if(r.positions&&(!Array.isArray(r.positions)||r.positions.length!==nodes.length||r.positions.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))))throw Error('节点坐标无效')
 if(r.sid!=null&&(!Number.isInteger(r.sid)||r.sid<0))throw Error('SID 无效')
 const groups=[edges.filter(t),edges.filter(e=>t(flip(e))),truth.filter(e=>!p(e)&&!p(flip(e))),edges.filter(e=>!t(e)&&!t(flip(e)))]
 const h=groups[0].length,n=edges.length,m=truth.length
 return {groups,precision:n?h/n:null,recall:m?h/m:null,f1:n+m?2*h/(n+m):null,shd:n+m-2*h}
}
