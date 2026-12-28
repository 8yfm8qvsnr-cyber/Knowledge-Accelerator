// Derived view only. Never persist offsets produced by collision resolution.
export function arrange(nodes){
 const children=new Map(),boxes=new Map()
 for(const n of nodes){
   const k=n.parent||null
   if(!children.has(k))children.set(k,[])
   children.get(k).push(n)
 }
 function build(n){
   const b={id:n.id,x:n.x,y:n.y,w:206,h:90,items:[]}
   const list=children.get(n.id)
   if(n.closed||!list?.length)return b
   const items=list.map(build)
   const spread=key=>Math.max(...list.map(x=>x[key]))-Math.min(...list.map(x=>x[key]))
   const compact=list.length>=4&&spread('x')<155&&spread('y')>300&&!list.some(x=>x.free)
   if(compact){
     items.sort((a,b)=>list.find(i=>i.id===a.id).y-list.find(i=>i.id===b.id).y)
     const alternatives=items.filter(c=>list.some(n=>n.id===c.id&&n.alternativeOf&&list.some(m=>m.id===n.alternativeOf&&!m.alternativeOf)))
     const cols=Math.min(4,Math.ceil(Math.sqrt(items.length*0.8)))
     let top=78,row=0,line=[]
     function flush(){
       if(!line.length)return
       line.forEach((c,i)=>{
         c.x=62+(row%2?cols-1-i:i)*336
         c.y=top;c.grid=true;c.order=row*cols+i+1
       })
       const branches=alternatives.filter(c=>line.some(m=>m.id===list.find(n=>n.id===c.id).alternativeOf))
       for(const [k,c] of branches.entries()){
         const src=line.find(m=>m.id===list.find(n=>n.id===c.id).alternativeOf)
         c.x=src.x-142;c.y=top+143+k*143;c.grid=true;c.alt=true;c.order='B'
       }
       top+=182+branches.length*143;row++;line=[]
     }
     for(const child of items){
       if(alternatives.includes(child))continue; if(child.items.length){flush();child.x=48;child.y=top;top+=child.h+68;row++;continue}
       line.push(child);if(line.length===cols)flush()
     }
     flush()
     b.w=Math.max(...items.map(c=>c.x+c.w))+62
     b.h=Math.max(...items.map(c=>c.y+c.h))+54
   }else{
     clearSpace(items)
     b.x=Math.min(...items.map(c=>c.x))-34
     b.y=Math.min(...items.map(c=>c.y))-72
     b.w=Math.max(...items.map(c=>c.x+c.w))-b.x+34
     b.h=Math.max(...items.map(c=>c.y+c.h))-b.y+34
     for(const c of items){c.x-=b.x;c.y-=b.y}
   }
   b.items=items
   return b
 }
 function clearSpace(items){
   const placed=[]
   for(const c of [...items].sort((a,b)=>a.x-b.x||a.y-b.y)){
     for(;;){
       const hit=placed.find(p=>c.x<p.x+p.w+32&&p.x<c.x+c.w+32&&c.y<p.y+p.h+26&&p.y<c.y+c.h+26)
       if(!hit)break
       if(Math.abs(c.x-hit.x)<30&&c.y>hit.y)c.y=hit.y+hit.h+52
       else c.x=hit.x+hit.w+72
     }
     placed.push(c)
   }
 }
 function publish(b,x=0,y=0){
   b.x+=x;b.y+=y;boxes.set(b.id,b)
   for(const c of b.items)publish(c,b.x,b.y)
 }
 const roots=(children.get(null)||[]).map(build)
 clearSpace(roots);roots.forEach(b=>publish(b))
 return boxes
}

// Ports for the folded rows. Loop lanes run in the gaps around the cards.
export function route(a,b,loop){
 const x=a.x+103,y=a.y+45,X=b.x+103,Y=b.y+45
 if(!loop&&y===Y&&Math.abs(x-X)<340){
   const d=Math.sign(X-x)
   return [[x+103*d,y],[X-103*d,Y]]
 }
 if(!loop&&x===X&&Math.abs(y-Y)<185){
   const d=Math.sign(Y-y)
   return [[x,y+45*d],[X,Y-45*d]]
 }
 if(loop&&Y<y){
   const mid=y-81,top=Y-72
   const lane=x===X?x-144:x+(X>x?146:-146)
   return [[x,y-45],[x,mid],[lane,mid],[lane,top],[X,top],[X,Y-45]]
 }
 const side=x<X?1:-1
 const lane=x+side*(138+(a.order%3)*11)
 const endY=Y+(loop?-1:1)*(67+(a.order%3)*8)
 return [[x+side*103,y],[lane,y],[lane,endY],[X,endY],[X,Y+(loop?-45:45)]]
}

