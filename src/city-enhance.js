import * as THREE from 'three'
import {isDeck} from './runway.js'

// Lightweight city-scale landmark & rooftop detail pass built directly from
// city.lots so every LED billboard, helipad, beacon spire, and roof water tower
// sits flush against real skyscrapers while keeping mobile draw calls tiny.

const SIGNS=[
  {title:'IRON FUSER',sub:'MARK 85 · ONLINE',bg:['#090418','#33102f','#d93a54'],ink:'#ffe6b0',accent:'#7be9ff'},
  {title:'NEXUS LABS',sub:'QUANTUM TRANSIT',bg:['#041322','#0a3154','#1888a8'],ink:'#e6fbff',accent:'#67ffd6'},
  {title:'MERIDIAN',sub:'SKYPORT EXPRESS',bg:['#1b0b26','#52185c','#e6603c'],ink:'#fff2d4',accent:'#ffb84d'},
  {title:'NORTHSTAR',sub:'PIER · COASTWAY',bg:['#071728','#14366b','#ff5b7f'],ink:'#f8fbff',accent:'#ffe27a'},
  {title:'ARC CORE',sub:'CLEAN ENERGY 2049',bg:['#03181a','#0d4a4d','#21b3b3'],ink:'#e3fff9',accent:'#75f5ff'},
  {title:'NIGHTLINE',sub:'DOWNTOWN · 24H',bg:['#16071c','#3b124d','#f23c8c'],ink:'#ffe8f3',accent:'#ffbd4d'},
]

function makeSignTexture(sign){
  const c=document.createElement('canvas')
  c.width=512;c.height=256
  const g=c.getContext('2d')
  const grad=g.createLinearGradient(0,0,512,256)
  grad.addColorStop(0,sign.bg[0])
  grad.addColorStop(.52,sign.bg[1])
  grad.addColorStop(1,sign.bg[2])
  g.fillStyle=grad
  g.fillRect(0,0,512,256)

  // Subtle LED pixel scanlines
  g.fillStyle='rgba(0,0,0,0.16)'
  for(let y=0;y<256;y+=4)g.fillRect(0,y,512,1.5)

  // Crisp architectural frame bars
  g.strokeStyle=sign.accent
  g.lineWidth=6
  g.strokeRect(10,10,492,236)
  g.fillStyle=sign.accent
  g.fillRect(28,34,92,8)
  g.fillRect(392,214,92,8)

  // Geometric skyline pulse motif
  g.fillStyle='rgba(255,255,255,0.14)'
  for(let i=0;i<7;i++){
    const bx=352+i*20,bh=24+((i*37)%58)
    g.fillRect(bx,124-bh/2,12,bh)
  }

  g.fillStyle=sign.ink
  g.font='800 58px "Barlow Condensed","Oxanium",system-ui,sans-serif'
  g.textBaseline='middle'
  g.fillText(sign.title,34,116)

  g.fillStyle=sign.accent
  g.font='600 22px "Oxanium",system-ui,sans-serif'
  g.fillText(sign.sub,36,174)

  const tex=new THREE.CanvasTexture(c)
  tex.colorSpace=THREE.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

function makeHelipadTexture(){
  const c=document.createElement('canvas')
  c.width=256;c.height=256
  const g=c.getContext('2d')
  g.clearRect(0,0,256,256)
  g.fillStyle='rgba(28,34,46,0.92)'
  g.beginPath();g.arc(128,128,120,0,Math.PI*2);g.fill()
  g.strokeStyle='#ffc24f'
  g.lineWidth=14
  g.beginPath();g.arc(128,128,100,0,Math.PI*2);g.stroke()
  g.fillStyle='#f8f9fc'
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
  const anchors=[]

  // Pre-build billboard materials & textures
  const signMats=SIGNS.map(s=>new THREE.MeshBasicMaterial({
    map:makeSignTexture(s),
    toneMapped:false,
    color:new THREE.Color(1.05,1.05,1.05)
  }))
  const boardGeo=new THREE.PlaneGeometry(1,1)
  const frameMat=new THREE.MeshStandardMaterial({color:0x151822,roughness:.55,metalness:.75})
  const frameGeo=new THREE.BoxGeometry(1,1,1)

  const mastPos=[],beaconPos=[],padPos=[],trimPos=[],towerPos=[]
  const boardPlacements=[]

  for(let i=0;i<lots.length;i++){
    const lot=lots[i]
    if(!lot||isDeck(lot))continue
    if(lot.x===32&&lot.z===248)continue
    const {x,z,w,d,floors,style}=lot
    const top=floors*4
    const r=seeded((lot.seed||lot.id||i)+91)

    // Store real rooftop swing anchors for the Web-Swinger character
    if(floors>=6){
      anchors.push({x,y:top,z,w,d,floors})
    }

    // Glowing Times-Square-style downtown LED billboards flush on tall avenue towers
    const nearCenter=Math.abs(x)<230&&z>-240&&z<460
    const maxBoards=isMobile?22:42
    if(nearCenter&&floors>=10&&w>=16&&d>=16&&boardPlacements.length<maxBoards&&r()<.46){
      const signIdx=Math.floor(r()*SIGNS.length)
      const bw=Math.min(w*.74,24),bh=bw*.5
      const by=Math.max(18,Math.min(top-bh*.75,top*(.46+r()*.28)))
      // Face toward the central boulevard/player spawn direction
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

    // Rooftop details via InstancedMesh
    if(floors>=14&&w>=16&&d>=16&&r()<.52){
      const mx=x+(r()-.5)*w*.32
      const mz=z+(r()-.5)*d*.32
      const mh=9+r()*12
      mastPos.push([mx,top,mz,mh])
      beaconPos.push([mx,top+mh+.25,mz])
    }

    if(floors>=8&&floors<=28&&w>=22&&d>=22&&r()<.24){
      padPos.push([x,top+.09,z,Math.min(w,d)*.34])
    }

    // Warm/cyan neon crown edge strips along tall skyscrapers
    if(floors>=16&&(style===1||r()<.26)){
      trimPos.push([x,top-.35,z,w+.28,d+.28,i%3])
    }

    // Classic rooftop timber/steel water towers
    if(floors>=7&&floors<=18&&w>=15&&d>=15&&r()<.22){
      towerPos.push([x-w*.26,top,z+d*.22])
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

  // Instanced antenna masts
  const mastMat=new THREE.MeshStandardMaterial({color:0x95a0b3,metalness:.75,roughness:.38})
  if(mastPos.length){
    const masts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.28,1,6),mastMat,mastPos.length)
    mastPos.forEach(([x,y,z,h],i)=>{
      dummy.position.set(x,y+h*.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,h,1);dummy.updateMatrix()
      masts.setMatrixAt(i,dummy.matrix)
    })
    masts.instanceMatrix.needsUpdate=true
    root.add(masts)
  }

  // Blinking red aviation beacons
  const beaconMat=new THREE.MeshBasicMaterial({color:0xff3348,toneMapped:false})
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
  const trimColors=[new THREE.Color(0x52dcff),new THREE.Color(0xff9c4a),new THREE.Color(0xff528e)]
  let trims=null
  if(trimPos.length){
    trims=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.42,1),trimMat,trimPos.length)
    trimPos.forEach(([x,y,z,w,d,c],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,1,d);dummy.updateMatrix()
      trims.setMatrixAt(i,dummy.matrix)
      trims.setColorAt(i,trimColors[c])
    })
    trims.instanceMatrix.needsUpdate=true
    if(trims.instanceColor)trims.instanceColor.needsUpdate=true
    root.add(trims)
  }

  // Classic rooftop water towers (tank + legs grouped cleanly as 2 instanced meshes)
  if(towerPos.length){
    const tankMat=new THREE.MeshStandardMaterial({color:0x6d5746,roughness:.85,metalness:.1})
    const capMat=new THREE.MeshStandardMaterial({color:0x3f434a,roughness:.6,metalness:.5})
    const tanks=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.75,1.8,3.6,10),tankMat,towerPos.length)
    const caps=new THREE.InstancedMesh(new THREE.ConeGeometry(2.05,1.35,10),capMat,towerPos.length)
    towerPos.forEach(([x,y,z],i)=>{
      dummy.position.set(x,y+2.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
      tanks.setMatrixAt(i,dummy.matrix)
      dummy.position.set(x,y+4.95,z);dummy.updateMatrix()
      caps.setMatrixAt(i,dummy.matrix)
    })
    tanks.instanceMatrix.needsUpdate=true
    caps.instanceMatrix.needsUpdate=true
    root.add(tanks,caps)
  }

  function update(time,isNight,isDusk){
    const pulse=.55+.45*Math.sin(time*2.8)
    beaconMat.color.setRGB(1.1+pulse*1.6,.12+.14*pulse,.16+.14*pulse)
    const boost=isNight?1.85:isDusk?1.35:.95
    for(const m of signMats){
      m.color.setRGB(boost,boost,boost)
    }
    if(trims){
      trims.visible=isNight||isDusk
      trimMat.color.setScalar(isNight?1.8:.9)
    }
  }

  return {root,anchors,update,count:{billboards:boardPlacements.length,rooftops:mastPos.length+padPos.length+towerPos.length}}
}
