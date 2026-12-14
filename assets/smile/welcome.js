// A welcome, not an access check. Any visitor can dismiss it without a device.
;(() => {
  const welcome = document.getElementById('welcome')
  if (!welcome || !welcome.showModal) return
  const base = new URL('.', document.currentScript.src)
  const get = s => welcome.querySelector(s)
  const form = get('form')
  const cameraButton = get('#camera-button'), direct = get('.direct')
  const message = get('#welcome-message')
  const originalMessage = message.textContent
  const view = get('#self-view'), indicator = get('.feedback'), progress = get('#smile-progress')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const seenKey = 'yutong.smile.welcome.v1'
  // Use the open-source FaceExpressionNet score as a visual smile cue only.
  const smileThreshold = .65
  let active, loading, engine, flora, run = 0
  let replay, afterReplay = false
  const visited = () => {try { return sessionStorage.getItem(seenKey) === '1' } catch {return false}}
  const say = s => { if(message.textContent !== s) message.textContent=s }
  const kill = stream => stream?.getTracks().forEach(track => track.stop())

  function stop(){
    const last=active
    active = null
    if (last) {
      clearTimeout(last.tick);clearTimeout(last.limit)
      kill(last.stream)
    }
    view.pause();view.srcObject = null
    view.hidden=indicator.hidden=true
    welcome.classList.remove('tracking')
    progress.setAttribute('stroke-dashoffset',100)
    cameraButton.querySelector('span').textContent='Enable camera'
    direct.textContent='Enter without camera'
  }
  function error(text){
    stop()
    welcome.classList.add('error')
    cameraButton.querySelector('span').textContent='Try again'
    say(text)
  }
  function scatterPetals(){
    if(reduced.matches || !document.body.animate)return
    const spray=document.createElement('div')
    spray.className='welcome-spray'
    spray.setAttribute('aria-hidden','true')
    document.body.appendChild(spray)
    const colors=['#ef795a','#eb91b2','#7457d7','#ffc04c','#baa2ff']
    const animations=[]
    for(let i=0;i<62;i++){
      const petal=document.createElement('i')
      petal.style.backgroundColor=colors[i%colors.length]
      const size=6+Math.random()*12
      petal.style.width=size+'px'
      petal.style.height=(size*.57)+'px'
      spray.appendChild(petal)
      const angle=(i+.5)*Math.PI*2/62
      const x=(.15+.52*Math.random())*innerWidth*Math.cos(angle)
      const y=(.1+.5*Math.random())*innerHeight*Math.sin(angle)
      const rotation=180+Math.random()*400
      animations.push(petal.animate([
        {transform:'translate(0,0) scale(.4)',opacity:0},
        {transform:'translate('+x*.44+'px,'+y*.44+'px) rotate('+rotation*.35+'deg)',opacity:.86,offset:.22},
        {transform:'translate('+x+'px,'+(y+innerHeight*.24)+'px) rotate('+rotation+'deg)',opacity:0}
      ],{duration:720+Math.random()*420,easing:'cubic-bezier(.18,.62,.45,1)',fill:'both'}).finished)
    }
    Promise.allSettled(animations).then(()=>spray.remove())
  }

  // Stop the stream and reveal the underlying page in this same callback.
  // The decoration lives outside the dialog and never blocks navigation.
  function finish(smiled=false){
    if(!welcome.open)return
    run++
    stop()
    welcome.close()
    flora?.destroy();flora=null
    try {sessionStorage.setItem(seenKey,'1')} catch {}
    if (location.hash==='#welcome') history.replaceState(null,'',location.pathname+location.search)
    if (afterReplay && !smiled) replay?.focus({preventScroll:true})
    else {
      if(smiled)window.scrollTo({top:0,behavior:'instant'})
      const content=document.querySelector('#main')
      content?.setAttribute('tabindex','-1')
      content?.focus({preventScroll:true})
    }
    if(smiled)scatterPetals()
  }
  form.addEventListener('submit',e=>{e.preventDefault();finish()})
  welcome.addEventListener('cancel',e=>{e.preventDefault();finish()})
  welcome.addEventListener('keydown',()=>welcome.classList.remove('just-open'))
  welcome.addEventListener('pointermove',e=>{
    if(reduced.matches||!welcome.open)return
    const dx = e.clientX/innerWidth-.5,dy = e.clientY/innerHeight-.5
    welcome.style.setProperty('--ex',dx*10+'px')
    welcome.style.setProperty('--ey',dy*9+'px')
    flora?.lean(dx,dy)
  })
  direct.addEventListener('mouseenter',()=>welcome.classList.add('happy'))
  direct.addEventListener('mouseleave',()=>{welcome.classList.remove('happy')})
  function show(fromFooter=false){
    if(welcome.open)return
    afterReplay=fromFooter
    say(originalMessage)
    welcome.className='just-open'
    welcome.showModal()
    welcome.scrollTop=0
    const n=++run
    import(new URL('flowers.js',base).href).then(({flowers})=>{
      if(welcome.open && n===run)flora=flowers(get('#petals'),reduced.matches)
    }).catch(()=>{}) // A missing illustration must never trap a visitor.
  }

  // Detector code and both model weights are local. Load after camera permission.
  async function loadModel(){
    if(engine)return engine
    if(!loading){
      loading=(async()=>{
        const vendor=new URL('vendor/',base)
        if(!window.faceapi)await new Promise((ok,fail)=>{
          const script=document.createElement('script')
          script.src=new URL('face-api.min.js',vendor).href
          script.onload=ok;script.onerror=fail
          document.head.appendChild(script)
        })
        const api=window.faceapi
        await api.tf.ready()
        const root=vendor.href.slice(0,-1)
        await Promise.all([api.nets.tinyFaceDetector.loadFromUri(root),api.nets.faceExpressionNet.loadFromUri(root)])
        const size=api.tf.getBackend()==='webgl'?224:160
        const options=new api.TinyFaceDetectorOptions({inputSize:size,scoreThreshold:.42})
        engine=async video=>{
          const face=await api.detectSingleFace(video,options).withFaceExpressions()
          return face ? face.expressions.happy : null
        }
        return engine
      })().catch(e=>{loading=null;throw e})
    }
    return loading
  }
  async function watch(session,detect){
    if(active!==session)return
    try{
      const score=await detect(view)
      if(active!==session)return
      if(score!=null && score>=smileThreshold){
        finish(true)
        return
      }
      progress.setAttribute('stroke-dashoffset',100-100*(score || 0)/smileThreshold)
      say(score==null?'Center your face in the flower.':'Smile to open my portfolio.')
      session.tick=setTimeout(()=>watch(session,detect),50)
    }catch(err){
      if(active===session)error('Tracking stopped. You can enter without the camera.')
    }
  }
  cameraButton.addEventListener('click',async()=>{
    if(active){stop();say(originalMessage);return}
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
      error('Camera unavailable here. You can still enter below.');return
    }
    const session={}
    active=session
    welcome.classList.remove('error','happy')
    cameraButton.querySelector('span').textContent='Cancel'
    say('Allow camera access to try it.')
    // Stop even a forgotten preview. A late permission grant is released too.
    session.limit=setTimeout(()=>{
      if(active===session)error('Camera session ended. Try again or enter directly.')
    },60000)
    let stage='permission'
    try{
      const stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:'user',width:{ideal:480},height:{ideal:480},frameRate:{ideal:16,max:30}},audio:false
      })
      if(active!==session){kill(stream);return}
      stage='playback';session.stream=stream
      stream.getVideoTracks()[0]?.addEventListener('ended',()=>{
        if(active===session)error('Camera disconnected. You can enter directly.')
      },{once:true})
      view.srcObject=stream;view.muted=true;view.hidden=indicator.hidden=false
      welcome.classList.add('tracking')
      cameraButton.querySelector('span').textContent='Stop camera'
      direct.textContent='Enter now'
      say('Getting the smile detector ready…')
      await view.play()
      if(active!==session)return
      stage='model'
      const detect=await loadModel()
      if(active!==session)return
      say('Look into the flower and smile.')
      watch(session,detect)
    }catch(e){
      if(active!==session)return
      if(stage==='model')error('The smile detector couldn’t load. You can enter directly.')
      else if(e.name==='NotAllowedError'||e.name==='SecurityError')error('Camera access is off. You can still enter below.')
      else if(e.name==='NotFoundError')error('No camera found. You can still enter below.')
      else error('The camera is unavailable. You can still enter below.')
    }
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && active){stop();say('Camera paused. Enable it again or enter directly.')}
  })
  window.addEventListener('pagehide',()=>{if(active){stop();say(originalMessage)}})
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#welcome')show(true)
    else if(welcome.open)finish()
  })
  document.addEventListener('DOMContentLoaded',()=>{
    replay=document.getElementById('replay-welcome')
    if(replay){replay.hidden=false;replay.onclick=()=>show(true)}
  })
  if(location.hash==='#welcome'||(!location.hash&&!visited()))show()
})()
