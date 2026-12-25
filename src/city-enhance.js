import * as THREE from 'three'
import {isDeck} from './runway.js'

// Neo-Coastal skyline redesign built directly on top of city.lots with minimal
// InstancedMesh draw calls: illuminated sky-bridges connecting towers, lush
// green rooftop gardens with canopy trees, vertical architectural LED light
// fins, coastal landmark LED billboards, solar terraces, helipads, and spires.

const SIGNS=[
  {title:'IRON FUSER',sub:'EMERALD BAY · MK 85',bg:['#041824','#0c4b6e','#25b8c9'],ink:'#f2fcff',accent:'#ffd479'},
  {title:'COASTLINE',sub:'SKYWAY TRANSIT',bg:['#06262a','#0f6a6b','#44d9b8'],ink:'#effffb',accent:'#ffe28a'},
  {title:'SOLARIS',sub:'TOWER RESIDENCES',bg:['#231326','#78324c','#f27f5c'],ink:'#fff5eb',accent:'#79f0ff'},
  {title:'VERTIGO',sub:'OBSERVATION DECK',bg:['#0b1830','#1d4587','#4cb4e6'],ink:'#f4fbff',accent:'#ff9d7a'},
  {title:'NOVA BAY',sub:'MARINA DISTRICT',bg:['#062129','#135266','#38c7c4'],ink:'#ecfffd',accent:'#ffd166'},
  {title:'PALM TOWERS',sub:'WATERFRONT PLAZA',bg:['#1b1224','#59245e','#ff6e7f'],ink:'#fff1f5',accent:'#7af5e8'},
]

function makeSignTexture(sign,isMobile=false){
  const c=document.createElement('canvas')
  const scale=isMobile?.5:1
  c.width=512*scale;c.height=256*scale
  const g=c.getContext('2d')
  if(scale!==1)g.scale(scale,scale)
  const grad=g.createLinearGradient(0,0,512,256)
  grad.addColorStop(0,sign.bg[0])
  grad.addColorStop(.52,sign.bg[1])
  grad.addColorStop(1,sign.bg[2])
  g.fillStyle=grad
  g.fillRect(0,0,512,256)

  // Subtle architectural louver lines
  g.fillStyle='rgba(0,0,0,0.14)'
  for(let y=0;y<256;y+=4)g.fillRect(0,y,512,1.5)

  // Crisp coastal frame bars
  g.strokeStyle=sign.accent
  g.lineWidth=6
  g.strokeRect(10,10,492,236)
  g.fillStyle=sign.accent
  g.fillRect(28,34,104,8)
  g.fillRect(380,214,104,8)

  // Wave / skyline graphic accent
  g.fillStyle='rgba(255,255,255,0.18)'
  for(let i=0;i<7;i++){
    const bx=354+i*19,bh=26+((i*31)%56)
    g.fillRect(bx,124-bh/2,11,bh)
  }

  g.fillStyle=sign.ink
  g.font='800 56px "Barlow Condensed","Oxanium",system-ui,sans-serif'
  g.textBaseline='middle'
  g.fillText(sign.title,34,116)

  g.fillStyle=sign.accent
  g.font='600 22px "Oxanium",system-ui,sans-serif'
  g.fillText(sign.sub,36,174)

  const tex=new THREE.CanvasTexture(c)
  tex.colorSpace=THREE.SRGBColorSpace
  tex.anisotropy=isMobile?2:4
  return tex
}

function makeHelipadTexture(){
  const c=document.createElement('canvas')
  c.width=256;c.height=256
  const g=c.getContext('2d')
  g.clearRect(0,0,256,256)
  g.fillStyle='rgba(20,30,44,0.92)'
  g.beginPath();g.arc(128,128,120,0,Math.PI*2);g.fill()
  g.strokeStyle='#5de0e6'
  g.lineWidth=14
  g.beginPath();g.arc(128,128,100,0,Math.PI*2);g.stroke()
  g.fillStyle='#f4f8fc'
  g.fillRect(88,68,20,120)
  g.fillRect(148,68,20,120)
  g.fillRect(88,118,80,20)
  const tex=new THREE.CanvasTexture(c)
  tex.colorSpace=THREE.SRGBColorSpace
  return tex
}

function seeded(seed){
  let s=(seed*2654435761)>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}

export function enhanceCity(scene,lots){
  const isMobile=!!globalThis.matchMedia?.('(pointer:coarse)').matches
  const root=new THREE.Group()
  root.name='CityEnhance'
  scene.add(root)

  const dummy=new THREE.Object3D()

  // Pre-build billboard materials & textures
  const signMats=SIGNS.map(s=>new THREE.MeshBasicMaterial({
    map:makeSignTexture(s,isMobile),
    toneMapped:false,
    color:new THREE.Color(1.04,1.04,1.04)
  }))
  const boardGeo=new THREE.PlaneGeometry(1,1)
  const frameMat=new THREE.MeshStandardMaterial({color:0x101c2b,roughness:.45,metalness:.8})
  const frameGeo=new THREE.BoxGeometry(1,1,1)

  const mastPos=[],beaconPos=[],padPos=[],trimPos=[],solarPos=[],finPos=[]
  const gardenPos=[],treePos=[],bridgeDefs=[]
  const boardPlacements=[]
  const tallLots=[]

  for(let i=0;i<lots.length;i++){
    const lot=lots[i]
    if(!lot||isDeck(lot))continue
    if(lot.x===32&&lot.z===248)continue
    const {x,z,w,d,floors,style}=lot
    const top=floors*4
    const r=seeded((lot.seed||lot.id||i)+173)

    if(floors>=12&&Math.abs(x)<340&&z>-360&&z<520){
      tallLots.push({x,z,w,d,top,floors})
    }

    // Coastal landmark LED billboards flush on prominent avenue towers
    const nearCenter=Math.abs(x)<250&&z>-260&&z<460
    const maxBoards=isMobile?20:38
    if(nearCenter&&floors>=10&&w>=16&&d>=16&&boardPlacements.length<maxBoards&&r()<.44){
      const signIdx=Math.floor(r()*SIGNS.length)
      const bw=Math.min(w*.74,24),bh=bw*.5
      const by=Math.max(18,Math.min(top-bh*.75,top*(.46+r()*.28)))
      const faceZ=z<320?1:-1
      const faceX=Math.abs(x)>70?(x>0?-1:1):0
      if(faceX!==0&&r()<.45){
        const sideW=Math.min(d*.74,24),sideH=sideW*.5
        boardPlacements.push({
          x:x+faceX*(w*.5+.32),y:by,z,
          bw:sideW,bh:sideH,rotY:faceX>0?Math.PI*.5:-Math.PI*.5,signIdx
        })
      }else{
        boardPlacements.push({
          x,y:by,z:z+faceZ*(d*.5+.32),
          bw,bh,rotY:faceZ>0?0:Math.PI,signIdx
        })
      }
    }

    // Vertical architectural LED light fins along flagship skyscrapers
    if(floors>=15&&w>=14&&d>=14&&finPos.length<(isMobile?140:260)&&r()<.58){
      const finH=top*.84
      const finY=top*.5
      const cIdx=i%3
      finPos.push([x+w*.5+.18,finY,z+d*.5-.6,finH,cIdx])
      finPos.push([x-w*.5-.18,finY,z-d*.5+.6,finH,cIdx])
    }

    // Spire masts + blinking aviation beacons
    if(floors>=14&&w>=16&&d>=16&&r()<.52){
      const mx=x+(r()-.5)*w*.28
      const mz=z+(r()-.5)*d*.28
      const mh=10+r()*14
      mastPos.push([mx,top,mz,mh])
      beaconPos.push([mx,top+mh+.25,mz])
    }

    // Modern turquoise helipads
    if(floors>=9&&floors<=28&&w>=22&&d>=22&&r()<.24){
      padPos.push([x,top+.09,z,Math.min(w,d)*.34])
    }else if(floors>=5&&floors<=18&&w>=16&&d>=16&&gardenPos.length<(isMobile?75:150)&&r()<.38){
      // Lush green rooftop garden terraces + stylized canopy tree clusters
      const gw=w*.74,gd=d*.74
      gardenPos.push([x,top+.14,z,gw,gd])
      const treeCount=Math.min(isMobile?3:5,2+Math.floor(r()*3))
      for(let k=0;k<treeCount;k++){
        const tx=x+(r()-.5)*(gw-3.2)
        const tz=z+(r()-.5)*(gd-3.2)
        const sc=.75+r()*.75
        treePos.push([tx,top+.28,tz,sc,k%2])
      }
    }

    // Architectural crown accent bands
    if(floors>=14&&(style===1||r()<.34)){
      trimPos.push([x,top-.35,z,w+.32,d+.32,i%3])
    }

    // Sleek rooftop solar arrays replacing old timber water towers
    if(floors>=7&&floors<=20&&w>=15&&d>=15&&r()<.26){
      solarPos.push([x-w*.2,top+.26,z+d*.18,Math.min(w*.42,8),Math.min(d*.38,6)])
    }
  }

  // Pair neighboring skyscrapers with glowing elevated sky-bridges
  const maxBridges=isMobile?14:26
  const usedPairs=new Set()
  for(let i=0;i<tallLots.length&&bridgeDefs.length<maxBridges;i++){
    const a=tallLots[i]
    for(let j=i+1;j<tallLots.length&&bridgeDefs.length<maxBridges;j++){
      const b=tallLots[j]
      const dx=b.x-a.x,dz=b.z-a.z
      const dist=Math.hypot(dx,dz)
      const sameAxis=(Math.abs(dx)<12&&dist>a.d*.5+b.d*.5+8&&dist<a.d*.5+b.d*.5+34)||
                     (Math.abs(dz)<12&&dist>a.w*.5+b.w*.5+8&&dist<a.w*.5+b.w*.5+34)
      if(!sameAxis)continue
      const key=i+':'+j
      if(usedPairs.has(key))continue
      const sharedTop=Math.min(a.top,b.top)
      if(sharedTop<46)continue
      const y=Math.round(sharedTop*(.58+((i+j)%3)*.09))
      const span=Math.max(10,dist-(Math.abs(dx)<12?(a.d+b.d)*.48:(a.w+b.w)*.48))
      if(span<8||span>36)continue
      usedPairs.add(key)
      bridgeDefs.push({
        cx:(a.x+b.x)*.5,y,cz:(a.z+b.z)*.5,
        span,rotY:Math.atan2(dx,dz)
      })
      break
    }
  }

  // Mount billboards
  const signGroup=new THREE.Group()
  signGroup.name='CityBillboards'
  for(const b of boardPlacements){
    const back=new THREE.Mesh(frameGeo,frameMat)
    back.scale.set(b.bw+1.1,b.bh+1.1,.55)
    back.position.set(b.x,b.y,b.z)
    back.rotation.y=b.rotY
    signGroup.add(back)

    const face=new THREE.Mesh(boardGeo,signMats[b.signIdx])
    face.scale.set(b.bw,b.bh,1)
    face.position.set(
      b.x+Math.sin(b.rotY)*.31,
      b.y,
      b.z+Math.cos(b.rotY)*.31
    )
    face.rotation.y=b.rotY
    signGroup.add(face)
  }
  root.add(signGroup)

  // Glowing Sky-Bridges (3 instanced meshes total)
  const bridgeTrimMat=new THREE.MeshBasicMaterial({color:0x63f0ff,toneMapped:false})
  if(bridgeDefs.length){
    const deckMat=new THREE.MeshStandardMaterial({color:0xdde6f0,metalness:.55,roughness:.3})
    const glassMat=new THREE.MeshStandardMaterial({color:0x4bc8de,metalness:.75,roughness:.18,transparent:true,opacity:.68})
    const decks=new THREE.InstancedMesh(new THREE.BoxGeometry(5.2,.8,1),deckMat,bridgeDefs.length)
    const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(5.4,2.8,1),glassMat,bridgeDefs.length)
    const glowStrips=new THREE.InstancedMesh(new THREE.BoxGeometry(5.5,.38,1),bridgeTrimMat,bridgeDefs.length)
    bridgeDefs.forEach((b,i)=>{
      dummy.position.set(b.cx,b.y,b.cz);dummy.rotation.set(0,b.rotY,0);dummy.scale.set(1,1,b.span);dummy.updateMatrix()
      decks.setMatrixAt(i,dummy.matrix)
      dummy.position.set(b.cx,b.y+1.6,b.cz);dummy.updateMatrix()
      rails.setMatrixAt(i,dummy.matrix)
      dummy.position.set(b.cx,b.y-.45,b.cz);dummy.updateMatrix()
      glowStrips.setMatrixAt(i,dummy.matrix)
    })
    decks.instanceMatrix.needsUpdate=true
    rails.instanceMatrix.needsUpdate=true
    glowStrips.instanceMatrix.needsUpdate=true
    root.add(decks,rails,glowStrips)
  }

  // Vertical architectural LED light fins
  const finColors=[new THREE.Color(0x52ecff),new THREE.Color(0xff9c73),new THREE.Color(0x63ffd6)]
  const finMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
  let fins=null
  if(finPos.length){
    fins=new THREE.InstancedMesh(new THREE.BoxGeometry(.36,1,.36),finMat,finPos.length)
    finPos.forEach(([x,y,z,h,c],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,h,1);dummy.updateMatrix()
      fins.setMatrixAt(i,dummy.matrix)
      fins.setColorAt(i,finColors[c])
    })
    fins.instanceMatrix.needsUpdate=true
    if(fins.instanceColor)fins.instanceColor.needsUpdate=true
    root.add(fins)
  }

  // Rooftop garden decks + stylized canopy trees
  if(gardenPos.length){
    const turfMat=new THREE.MeshStandardMaterial({color:0x328a58,roughness:.9,metalness:.02})
    const turfs=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.28,1),turfMat,gardenPos.length)
    gardenPos.forEach(([x,y,z,gw,gd],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(gw,1,gd);dummy.updateMatrix()
      turfs.setMatrixAt(i,dummy.matrix)
    })
    turfs.instanceMatrix.needsUpdate=true
    root.add(turfs)
  }
  if(treePos.length){
    const trunkMat=new THREE.MeshStandardMaterial({color:0x5e493a,roughness:.92})
    const leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78})
    const leafPalette=[new THREE.Color(0x2ea062),new THREE.Color(0x4fbf6f)]
    const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.28,1.8,5),trunkMat,treePos.length)
    const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.45,0),leafMat,treePos.length)
    treePos.forEach(([x,y,z,sc,c],i)=>{
      dummy.position.set(x,y+.9*sc,z);dummy.rotation.set(0,0,0);dummy.scale.set(sc,sc,sc);dummy.updateMatrix()
      trunks.setMatrixAt(i,dummy.matrix)
      dummy.position.set(x,y+2.5*sc,z);dummy.rotation.set(0,i*.9,0);dummy.scale.set(sc,sc*.86,sc);dummy.updateMatrix()
      crowns.setMatrixAt(i,dummy.matrix)
      crowns.setColorAt(i,leafPalette[c])
    })
    trunks.instanceMatrix.needsUpdate=true
    crowns.instanceMatrix.needsUpdate=true
    if(crowns.instanceColor)crowns.instanceColor.needsUpdate=true
    root.add(trunks,crowns)
  }

  // Instanced antenna masts
  const mastMat=new THREE.MeshStandardMaterial({color:0xb5c9dc,metalness:.82,roughness:.28})
  if(mastPos.length){
    const masts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.3,1,6),mastMat,mastPos.length)
    mastPos.forEach(([x,y,z,h],i)=>{
      dummy.position.set(x,y+h*.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,h,1);dummy.updateMatrix()
      masts.setMatrixAt(i,dummy.matrix)
    })
    masts.instanceMatrix.needsUpdate=true
    root.add(masts)
  }

  // Blinking aviation beacons
  const beaconMat=new THREE.MeshBasicMaterial({color:0xff4054,toneMapped:false})
  if(beaconPos.length){
    const beacons=new THREE.InstancedMesh(new THREE.SphereGeometry(.42,8,6),beaconMat,beaconPos.length)
    beaconPos.forEach(([x,y,z],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
      beacons.setMatrixAt(i,dummy.matrix)
    })
    beacons.instanceMatrix.needsUpdate=true
    root.add(beacons)
  }

  // Helipads
  const padMat=new THREE.MeshBasicMaterial({map:makeHelipadTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  if(padPos.length){
    const pads=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),padMat,padPos.length)
    padPos.forEach(([x,y,z,s],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(-Math.PI*.5,0,0);dummy.scale.set(s,s,1);dummy.updateMatrix()
      pads.setMatrixAt(i,dummy.matrix)
    })
    pads.instanceMatrix.needsUpdate=true
    root.add(pads)
  }

  // Rooftop crown accent light bands
  const trimMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
  const trimColors=[new THREE.Color(0x52ecff),new THREE.Color(0xffc971),new THREE.Color(0xff6b8b)]
  let trims=null
  if(trimPos.length){
    trims=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.46,1),trimMat,trimPos.length)
    trimPos.forEach(([x,y,z,w,d,c],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,1,d);dummy.updateMatrix()
      trims.setMatrixAt(i,dummy.matrix)
      trims.setColorAt(i,trimColors[c])
    })
    trims.instanceMatrix.needsUpdate=true
    if(trims.instanceColor)trims.instanceColor.needsUpdate=true
    root.add(trims)
  }

  // Rooftop tilted solar arrays
  if(solarPos.length){
    const panelMat=new THREE.MeshStandardMaterial({color:0x102f52,metalness:.88,roughness:.16})
    const panels=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.18,1),panelMat,solarPos.length)
    solarPos.forEach(([x,y,z,sw,sd],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(.24,0,0);dummy.scale.set(sw,1,sd);dummy.updateMatrix()
      panels.setMatrixAt(i,dummy.matrix)
    })
    panels.instanceMatrix.needsUpdate=true
    root.add(panels)
  }

  function update(time,isNight,isDusk,bloomOn=true){
    const pulse=.55+.45*Math.sin(time*2.8)
    // Slight vibrancy boost compensates cleanly when post-process bloom is off on low-end phones.
    const glowGain=bloomOn?1:1.18
    beaconMat.color.setRGB((1.1+pulse*1.6)*glowGain,(.14+.14*pulse)*glowGain,(.18+.14*pulse)*glowGain)
    const boost=(isNight?1.85:isDusk?1.35:.95)*(bloomOn?1:1.12)
    for(const m of signMats){
      m.color.setRGB(boost,boost,boost)
    }
    if(trims){
      trims.visible=isNight||isDusk
      trimMat.color.setScalar((isNight?1.85:.95)*glowGain)
    }
    if(fins){
      fins.visible=isNight||isDusk
      finMat.color.setScalar((isNight?1.55:.82)*glowGain)
    }
    const bt=(isNight?1.9:isDusk?1.3:.75)*glowGain
    bridgeTrimMat.color.setRGB(.38*bt,.92*bt,bt)
  }

  return {root,update,count:{billboards:boardPlacements.length,bridges:bridgeDefs.length,gardens:gardenPos.length,fins:finPos.length}}
}
