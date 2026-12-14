import {random, blossom, leaf, paintFlower, tau} from './botany.js'
const arrangements=[
 // centre x and y, size, stem attachment, turn, tilt, type, colour
 [.048,.59,.189,.09,-.22,.9,0,'iris'],
 [.189,.815,.105,.125,.36,.81,1,'sun'],
 [.037,.936,.072,.014,-.3,.89,2,'peony'],
 [.14,.347,.058,.03,.25,.86,1,'poppy'],
 [.948,.542,.168,.965,.35,.87,2,'poppy'],
 [.807,.788,.112,.945,-.5,.88,0,'lilac'],
 [.962,.916,.073,.90,.29,.94,1,'corn'],
 [.917,.297,.046,.987,.51,.84,1,'sun']
]
const compact=[
 [.046,.815,.17,.1,-.35,.85,0,'iris'],[.228,.921,.091,.155,.28,.9,1,'sun'],
 [.932,.807,.161,.878,.46,.89,2,'poppy'],[.755,.921,.101,.878,-.33,.89,0,'lilac']
]
export function flowers(canvas,reduced){
 const c=canvas.getContext('2d'),rng=random(409)
 let w,h,rows=[],t=0,previous=0,frame,x=0,y=0,dx=0,dy=0,finished=false
 let palette=['#ee7856','#e483ab','#7159d5','#ee9d35','#355279']
 const dust=Array.from({length:52},(_,i)=>[.03+rng()*.94,.08+rng()*.9,1.25+1.9*rng(),i%5])
 const rendered=new Map()
 function resize(){
   w=canvas.clientWidth;h=canvas.clientHeight
   const d=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(3800000/(w*h)))
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
   c.setTransform(d,0,0,d,0,0)
   const phone=w<=540,unit=phone?Math.min(w,.54*h):Math.min(w*.72,h*1.06)
   rows=(phone?compact:arrangements).map(([px,py,scale,root,rotation,tilt,kind,name],i)=>{
     const key=name+kind
     if(!rendered.has(key))rendered.set(key,blossom(name,kind,Math.round(Math.max(195,scale*2520))))
     let nx=px,ny=py
     if(!phone&&w<930){if(i===1||i===5)ny+=.065}
     if(!phone&&w<720){if(i===1||i===5)ny+=.045}
     if(!phone&&w<1040&&h<680){if(i===1||i===5)nx=i===1?.115:.90}
     return {x:nx*w,y:ny*h,r:scale*unit,root:root*w,rot:rotation,tilt,tex:rendered.get(key)}
   })
   paint(performance.now())
 }
 function paint(now){
   if(finished)return
   cancelAnimationFrame(frame)
   const dt=Math.min(.07,(now-previous)/1000)
   previous=now;t+=dt
   x+=(dx-x)*.085;y+=(dy-y)*.085
   c.clearRect(0,0,w,h)
   for(const [u,v,r,col] of dust){
     if((u>.25&&u<.75&&v>.14&&v<.82)||(w<660&&v<.78))continue
     c.fillStyle=palette[col]+'78'
     c.beginPath();c.arc(w*u+5*Math.sin(t+v*15),h*v+Math.sin(t*.7+u*16)*8,r*.69,0,tau);c.fill()
   }
   for(let i=0;i<rows.length;i++){
     const b=rows[i]
     b.cx=b.x+b.r*(.05*Math.sin(t*.66+3*i)+.22*x)
     b.cy=b.y+b.r*(.036*Math.sin(t*1.01+2*i)+.18*y)
     const dir=b.cx<w/2?1:-1,root=b.root,base=h+42
     const mid=(root+b.cx)/2-dir*b.r*.55
     c.beginPath();c.moveTo(root,base);c.quadraticCurveTo(mid,(base+b.cy)/2,b.cx,b.cy)
     c.strokeStyle='#477c6d';c.lineWidth=Math.min(4,Math.max(1.7,b.r*.023));c.stroke()
     const u=.32
     c.save()
     c.translate(root*(1-u)**2+mid*2*u*(1-u)+u*u*b.cx,base+u*(b.cy-base))
     c.scale(dir,1)
     leaf(c,0,0,b.r*.83,-.48+.12*Math.sin(i+t),.85)
     c.restore()
   }
   for(let i=rows.length-1;i>=0;i--){
     const b=rows[i]
     paintFlower(c,b.tex,b.cx,b.cy,b.r,b.rot+.08*Math.sin(i+t*.45)+.27*x,b.tilt,1,t*.77)
   }
   if(!reduced&&!document.hidden)frame=requestAnimationFrame(loop)
 }
 function loop(now){
   if(now-previous>=32)paint(now)
   else frame=requestAnimationFrame(loop)
 }
 const vis=()=>{if(!document.hidden&&!finished)paint(performance.now())}
 document.addEventListener('visibilitychange',vis)
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 return {lean(a,b){dx=a;dy=b},destroy(){
   finished=true;cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',vis)
   rendered.clear();canvas.width=canvas.height=1
 }}
}
