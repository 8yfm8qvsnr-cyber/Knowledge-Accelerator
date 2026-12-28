// Loaded by the DSH browser module factory. React belongs to the host shell.
const id = 'knowledge-accelerator'
const inject = ['connection', 'slots', 'layout']
function apply(ctx) {
  let current, timer, stopped = false, opened = Date.now()
  const abort = new AbortController()
  async function call(op, data) {
    const reply = await ctx.connection.rpc.call('/api', id, {op, data}, abort.signal)
    if (!reply.ok || reply.value?.problem) throw Error(reply.value?.problem || 'Harness 连接失败')
    return reply.value
  }
  function update(sub, value) {
    if (sub && current === sub && value.change > sub.change) {
      sub.change = value.change
      sub.next(value.state)
    }
  }
  const bridge = {
    reader:{custom:[],positions:new Map()},
    call,
    subscribePaper(fn){
      bridge.receive=fn
      if(bridge.queued)fn(bridge.queued)
      bridge.queued=null
      return ()=>{if(bridge.receive===fn)bridge.receive=null}
    },
    watch(next, error) {
      const sub = current = {next, error, change: -1}
      call('state').then(v => update(sub, v)).catch(error)
      return () => { if (current === sub) current = null }
    },
    async edit(data) {
      const sub = current
      update(sub, await call('edit', data))
    }
  }
  async function sync() {
    try {
      const status = await call('status')
      if (stopped) return
      if (status.opened > opened) {
        const event=status.paperEvent
        if(event?.at>opened){
          if(bridge.receive)bridge.receive(event)
          else bridge.queued=event
        }
        ctx.layout.selectPanel(id)
      }
      opened = Math.max(opened, status.opened)
      const sub = current
      if (sub && sub.change !== status.change) update(sub, await call('state'))
    } catch {
      if (current) { current.change = -1; current.error() }
    } finally {
      if (!stopped) timer = setTimeout(sync, current ? 600 : 1200)
    }
  }
  function Panel() {
    const ref = React.useRef(null)
    React.useEffect(() => {
      const shadow = ref.current.shadowRoot || ref.current.attachShadow({mode:'open'})
      const style = document.createElement('style')
      style.textContent = css
      const element = document.createElement('div')
      element.id = 'root'
      shadow.replaceChildren(style, element)
      return canvas.mount(element, bridge)
    }, [])
    return React.createElement('div', {ref, 'data-ka-panel':'', style:{position:'relative',width:'100%',height:'100%',minWidth:0,flex:1,overflow:'hidden'}})
  }
  function Icon({size}) {
    return React.createElement('svg',{width:size,height:size,viewBox:'0 0 24 24',stroke:'currentColor',strokeWidth:1.8,fill:'none'},
      React.createElement('path',{d:'M8 6h4v12h4M12 6h4'}),
      ...[[5,6],[19,6],[19,18]].map(([cx,cy])=>React.createElement('circle',{key:cx+'-'+cy,cx,cy,r:3})))
  }
  ctx.slots.inject('main', () => ctx.slots.register({name:'main',key:id}, Panel))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name:'sidebar.panellist',id,order:30,label:()=> 'Knowledge Accelerator'
  }, Icon))
  ctx.effect(() => {
    sync()
    return () => { stopped=true; clearTimeout(timer); abort.abort(); current=null }
  }, 'Knowledge Accelerator panel sync')
}
