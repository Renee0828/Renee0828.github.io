// Botanical studies. Petals are bundles of fine, curved filaments. Cache the
// geometry at print resolution and animate the different whorls independently.
export const tau = Math.PI*2
export function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export const colors = {
  iris: ['#38147f','#6430cf','#9971ff','#dfceff','#ffe089'],
  poppy:['#a52254','#ec4655','#ff7a4b','#ffc78c','#ffd665'],
  peony:['#8d2767','#dc4280','#f576b2','#ffd1dc','#ffd874'],
  corn:['#233582','#2451d5','#70a6ff','#cde9ff','#ffe1a4'],
  sun:['#b3461b','#f68919','#ffbf26','#ffef95','#7b3111'],
  lilac:['#5e3288','#9265d3','#caa1ff','#f5dbfe','#ffcc52'],
  pool:['#114452','#017a8a','#2abeb8','#affad7','#ffe38d']
}
function layer(size) {
  const can=document.createElement('canvas')
  can.width=can.height=size
  const c=can.getContext('2d')
  c.translate(size/2,size/2)
  c.scale(size/600,size/600)
  return c
}
const circle=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function whorl(rng,pal,count,ratio,offset,inner,kind,quality){
  const c=layer(quality)
  const width=(kind===1?1.16:1.46)*Math.PI/count
  const [ink,deep,mid,edge]=pal
  // Gradients, silk veins and tiny scallops along the tips of the petals.
  for(let i=0;i<count;i++){
    c.save()
    let a=offset+tau*((i*3)%count)/count
    if(count%3===0)a=offset+tau*i/count
    c.rotate(a+(rng()-.5)*.13)
    const len=ratio*(236+38*rng()),w=width*len*(.91+.2*rng())
    const bend=(rng()-.45)*len*.28, phase=rng()*tau
    const g=c.createLinearGradient(0,-4,0,-len)
    g.addColorStop(0,ink+'fe');g.addColorStop(.23,deep+'ed')
    g.addColorStop(.62,mid+(inner?'b7':'ad'));g.addColorStop(.9,mid+'62');g.addColorStop(1,edge+'47')
    function position(t,u){
      const round=kind===1?.48:.23
      let lift=(1-round*(1-Math.sqrt(Math.max(0,1-u*u))) - .04*Math.cos(6*u+phase)-.014*Math.sin(17*u+phase)-.012*Math.cos(38*u+phase))
      const side=u*w*(.16*Math.sin(Math.PI*t)+.75*t+.105*Math.sin(t*5+phase)*t)
      return [side+bend*t*t+13*Math.sin(3*t)*t,-(6+len*t*lift)+side*.65*(1-t)*Math.cos(phase)]
    }
    c.beginPath()
    for(let k=0;k<=16;k++)c.lineTo(...position(k/16,-1))
    for(let k=-100;k<=100;k++)c.lineTo(...position(1,k/100))
    for(let k=16;k>=0;k--)c.lineTo(...position(k/16,1))
    c.closePath();c.fillStyle=g;c.fill()
    c.strokeStyle=deep+'52';c.lineWidth=.8;c.stroke()
    c.save();c.clip()
    const h=c.createLinearGradient(-w*.85,0,w*.9,0)
    h.addColorStop(0,ink+'29');h.addColorStop(.35,'#ffffff2a');h.addColorStop(.66,'#ffffff08');h.addColorStop(.95,deep+'47')
    c.fillStyle=h;c.fillRect(-300,-300,600,320);c.restore()
    const n=Math.floor(w*2.5)
    for(let k=0;k<n;k++){
      let u=2*(k+rng())/n-1
      const start=.7*rng()**2,end=1-.68*rng()**5
      c.beginPath()
      for(let j=0;j<=12;j++){
        let t=start+(end-start)*j/12
        let [x,y]=position(t,u)
        c.lineTo(x,y)
      }
      c.globalAlpha=.12+.36*rng()
      c.lineWidth=.28+.78*rng()
      c.strokeStyle=rng()>.55?'#fffef7':rng()>.34?deep:ink
      c.stroke()
    }
    for(let k=0;k<500;k++){
      let [x,y]=position(.15+.84*rng(),rng()*2-1)
      c.fillStyle=rng()>.5?'white':deep
      c.globalAlpha=.2+rng()*.48
      circle(c,x,y,.22+rng()*.62)
    }
    c.restore()
  }
  return c.canvas
}
function heart(rng,pal,kind){
  const c=layer(360)
  c.scale(kind===1?1.05:.85,kind===1?1.05:.85)
  const g=c.createRadialGradient(0,0,2,0,0,60)
  g.addColorStop(0,pal[0]);g.addColorStop(.63,'#381638');g.addColorStop(1,pal[0]+'00')
  c.fillStyle=g;circle(c,0,0,75)
  for(let k=0;k<96;k++){
    const a=tau*k/96,r=40+rng()*31
    c.save();c.rotate(a);c.beginPath();c.moveTo(18,0)
    c.quadraticCurveTo(35,6,r,0);c.lineWidth=1.4
    c.strokeStyle=k%4===0?'#fff3b0':'#462034';c.stroke()
    c.fillStyle=k%4===0?'#3d1d46':pal[4]
    c.beginPath();c.ellipse(r,0,1+rng()*3,1+rng()*1.8,rng(),0,tau);c.fill();c.restore()
  }
  for(let k=0;k<390;k++){
    const a=k*2.39996,r=Math.sqrt(k)*2.02
    c.fillStyle=['#fd9d37','#ffd343','#ffed96','#b84b1a','#fff7bb'][Math.floor(rng()*5)]
    circle(c,r*Math.cos(a),r*Math.sin(a),1.35+rng()*2.7)
  }
  return c.canvas
}
export function blossom(name,kind,quality=780){
  const p=colors[name],rng=random(7234+kind*11+name.charCodeAt(0))
  const count=[8,13,6][kind]
  return [whorl(rng,p,count,1,0,false,kind,quality),
          whorl(rng,p,kind===1?11:count,.81,Math.PI/count,true,kind,quality),heart(rng,p,kind)]
}
export function paintFlower(c,layers,x,y,r,turn,tilt,open,t){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(1,tilt)
  layers.forEach((l,i)=>{
    c.save()
    let radius=r*(i===2?.765:i===1?.80+.20*open:.9+.1*open)
    c.rotate(i===1?(.24*(1-open)+Math.sin(t)*.055):i===2?t*.04:0)
    c.drawImage(l,-radius,-radius,2*radius,2*radius)
    c.restore()
  })
  c.restore()
}
export function leaf(c,x,y,length,angle,slender=1){
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(length/180,length/180*slender)
  const g=c.createLinearGradient(0,0,160,-28)
  g.addColorStop(0,'#254c5d');g.addColorStop(.52,'#337864');g.addColorStop(1,'#7bad7b')
  c.fillStyle=g
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(47,-30,111,-70,180,-47);c.bezierCurveTo(114,-45,75,20,0,0);c.fill()
  c.lineWidth=1.2;c.strokeStyle='#b5d1a0'
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(54,-12,111,-57,180,-47);c.stroke()
  c.lineWidth=.65;c.strokeStyle='#d2ecb373'
  for(let j=0;j<12;j++){
    c.beginPath();c.moveTo(15,0)
    c.bezierCurveTo(64,-27+(j-5)*4,117,-58+(j-5)*2,179,-47);c.stroke()
  }
  c.restore()
}
