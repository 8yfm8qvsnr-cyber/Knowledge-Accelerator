import React,{useState} from 'react'
import {score} from './skill/scripts/results.mjs'
const colors=['#087c68','#b55709','#bf4056','#7055ae'],labels=['命中','反向','漏检','多报']
function save(name,data,type){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function Result({r}){
 const [mode,view]=useState(0),[focus,pick]=useState(null)
 const {groups,precision,recall,f1,shd}=score(r)
 const pct=x=>x==null?'—':(100*x).toFixed(1)+'%'
 const entries=groups.flatMap((g,i)=>g.map(([a,b])=>({a,b,i})))
 const shown=entries.filter(({i})=>i!==[null,3,2,0][mode]).map(({a,b,i})=>mode===1&&i===1?{a:b,b:a,i}:{a,b,i})
 const pos=r.positions||r.nodes.map((_,i)=>{const t=2*Math.PI*i/r.nodes.length;return [355+290*Math.cos(t),210+175*Math.sin(t)]})
 const ix=a=>r.nodes.indexOf(a)
 function path(a,b){
  const [x,y]=pos[ix(a)],[u,v]=pos[ix(b)],l=Math.hypot(u-x,v-y)||1
  const z=(ix(a)<ix(b)?-1:1)*Math.min(75,l/8)
  const cx=(x+u)/2-z*(v-y)/l,cy=(y+v)/2+z*(u-x)/l
  function end(x,y){const d=Math.hypot(cx-x,cy-y)||1;return (x+21*(cx-x)/d)+','+(y+21*(cy-y)/d)}
  return 'M'+end(x,y)+' Q'+cx+','+cy+' '+end(u,v)
 }
 const active=(a,b)=>!focus||(focus.length===1?[a,b].includes(focus[0]):focus[0]===a&&focus[1]===b)
 const toggle=f=>pick(JSON.stringify(f)===JSON.stringify(focus)?null:f)
 function csv(){
  const q=s=>'"'+String(s).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
  const rows=entries.map(({a,b,i})=>[i===3?'':i===1?b:a,i===3?'':i===1?a:b,i===2?'':a,i===2?'':b,labels[i]])
  save('edge-comparison.csv','\uFEFF真值源,真值目标,预测源,预测目标,判定\r\n'+rows.map(row=>row.map(q).join(',')).join('\r\n'),'text/csv')
 }
 return <div className="measured"><div className="dataHead"><strong>{r.name}</strong><div><button onClick={csv}>↓ 逐边对照 CSV</button> <button onClick={()=>save('run.json',JSON.stringify({...r,precision,recall,f1,shd},null,2),'application/json')}>↓ 实测 JSON</button></div></div>
 <p>{r.setup}</p>
 <div className="scores">{[['命中 / 真值',groups[0].length+' / '+r.truth.length],['预测边',r.edges.length],['精确率',pct(precision)],['召回率',pct(recall)],['F1',f1?.toFixed(3)??'—'],['SHD',shd],['SID',r.sid??'—']].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
 <div className="sets">{['差异叠加','真值图','预测图','只看错误'].map((l,i)=><button key={l} aria-pressed={mode===i} onClick={()=>{view(i);pick(null)}}>{l}</button>)}{focus&&<button onClick={()=>pick(null)}>清除选择</button>}</div>
 <div className="runLayout"><div><div>{labels.map((l,i)=><strong key={l} style={{color:colors[i],marginRight:16}}>{l} {groups[i].length}</strong>)}</div>
 <svg viewBox="0 0 710 425" onClick={()=>pick(null)} aria-label="有向边对比">
 <defs>{colors.map((c,i)=><marker key={i} id={'resultArrow'+i} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path fill={c} d="M0 0L10 5L0 10Z"/></marker>)}</defs>
 {shown.map(({a,b,i},j)=><path key={j} d={path(a,b)} fill="none" stroke={colors[i]} strokeWidth={focus&&active(a,b)?4:2.6} opacity={active(a,b)?1:.09} strokeDasharray={i===2?'7 5':undefined} markerEnd={'url(#resultArrow'+i+')'}><title>{a} → {b}</title></path>)}
 {r.nodes.map((a,j)=><g key={a} transform={'translate('+pos[j]+')'} onClick={e=>{e.stopPropagation();toggle([a])}}><title>{a}</title><circle r="19" fill={focus?.includes(a)?'#abe7d6':'white'} stroke="#325958" strokeWidth="2"/><text textAnchor="middle" y="5" fontSize="14" fill="#183d38">{a.length>4?a.slice(0,3)+'…':a}</text></g>)}</svg>
 <small>点击节点查看相邻边。橙色边在真值图中按原方向绘制，其他视图按预测方向绘制。虚线表示漏检。</small></div>
 <div><b>逐边核对</b><div className="edgeList">{shown.filter(({a,b})=>focus?.length!==1||active(a,b)).map(({a,b,i},j)=><button key={j} style={{color:colors[i],background:colors[i]+'10'}} aria-pressed={!!focus&&active(a,b)} onClick={()=>toggle([a,b])}>{a} → {b}<small>{labels[i]}</small></button>)}</div></div></div>
 <p>按有向边评分。反向在图中单列，在 SHD 中计 2，同时计一次误报和一次漏报。{r.sid!=null?'SID 来自原评估程序。':''}</p></div>
}
export function Runs({runs}){
 const [index,set]=useState(0)
 if(!runs?.length)return <p>此实验暂无实测结果。可在「公开资源」查看数据与代码的核查进度。</p>
 return <>{runs.length>1&&<select aria-label="实测批次" value={index} onChange={e=>set(+e.target.value)}>{runs.map((r,i)=><option key={i} value={i}>{r.name}</option>)}</select>}<Result r={runs[index]} key={index}/></>
}

