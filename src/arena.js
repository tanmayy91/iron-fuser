// Wave-based Combat Simulation mode layered over City Patrol incidents.
export function makeArena({incidents,notify,sound}){
  let active=false,wave=0,score=0,bestWave=0,bestScore=0
  let lastClears=0,lastKills=0,cooldown=0
  function start(pos,yaw){
    active=true;wave=1;score=0;lastClears=0;lastKills=0;cooldown=0
    incidents.start(pos,yaw)
    notify('Combat simulation   /   Wave 1',1.4)
  }
  function clear(){
    active=false;wave=0;score=0;lastClears=0;lastKills=0;cooldown=0
  }
  function update(dt,pos,yaw){
    if(!active)return
    const s=incidents.stats()
    if(s.kills>lastKills){
      score+=(s.kills-lastKills)*(100+wave*25)
      lastKills=s.kills
      bestScore=Math.max(bestScore,score)
    }
    if(s.clears>lastClears){
      lastClears=s.clears
      score+=250*wave
      bestScore=Math.max(bestScore,score)
      cooldown=1.8
      notify('Wave '+wave+' cleared   /   Score '+score,1.3)
    }
    if(cooldown>0){
      cooldown=Math.max(0,cooldown-dt)
      if(cooldown===0){
        wave++
        bestWave=Math.max(bestWave,wave)
        incidents.start(pos,yaw)
        sound.click()
        notify('Combat simulation   /   Wave '+wave,1.35)
      }
    }
    bestWave=Math.max(bestWave,wave)
  }
  return {
    start,clear,update,
    get active(){return active},
    stats:()=>({active,wave,score,bestWave,bestScore})
  }
}
