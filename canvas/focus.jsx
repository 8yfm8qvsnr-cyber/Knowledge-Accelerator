import React,{useLayoutEffect,useRef} from 'react'
import {BaseEdge,useReactFlow} from '@xyflow/react'
export function GridEdge({id,data,style,markerEnd,label,labelStyle}){
 const p=data.path
 let seg=1,best=0
 for(let i=1;i<p.length;i++){
   const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])
   if(d>best){best=d;seg=i}
 }
 if(p.length===6&&p[0][0]===p[1][0])seg=2;const [x,y]=p[seg-1], [X,Y]=p[seg]
 return <BaseEdge id={id} path={'M'+p.join(' L')} markerEnd={markerEnd} style={{...style,strokeLinejoin:'round'}} label={label} labelStyle={{...labelStyle,fontSize:12}} labelX={(x+X)/2} labelY={(y+Y)/2+(p.length===6&&seg===2?15:0)} labelBgPadding={[5,3]} labelBgBorderRadius={5}/>
}
export const edgeTypes={grid:GridEdge}
export function Focus({surface,boxes,request,rev}){
 const rf=useReactFlow(),previous=useRef(new Map())
 useLayoutEffect(()=>{
   const q=request.current
   if(!q||q.rev>=rev)return
   request.current=null
   const b=boxes.get(q.id)
   if(!b||Boolean(b.items.length)!==q.open)return
   const main=surface.current
   if(!main)return
   const {clientWidth:innerWidth,clientHeight:innerHeight}=main
   const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?0:420
   let view=previous.current.get(q.id)
   if(q.open||!view){
     if(q.open)previous.current.set(q.id,q.viewport)
     const target=q.open?b:boxes.get(q.parent)||b
     const zoom=Math.min(1.18,(innerWidth-248)/target.w,(innerHeight-190)/target.h)
     view={x:innerWidth/2+44-(target.x+target.w/2)*zoom,y:innerHeight/2+19-(target.y+target.h/2)*zoom,zoom}
   }
   if(!q.open)previous.current.delete(q.id)
   main.classList.add('reflow')
   rf.setViewport(view,{duration:motion})
   const timer=setTimeout(()=>main.classList.remove('reflow'),motion+60)
   return ()=>{clearTimeout(timer);main.classList.remove('reflow')}
 },[rev])
 return null
}

