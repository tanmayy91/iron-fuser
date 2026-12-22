import * as T from 'three'

// Normalize camera vibration by actual flight load. Aim suppresses shake but
// never removes the sense of speed completely.
export function flightShakeLoad({flying,speed,boost=0,drift=0,slip=0,roll=0,acceleration=0,aim=0}){
  if(!flying)return 0
  const speedLoad=T.MathUtils.smoothstep(Math.max(0,speed),18,105)
  const boostLoad=T.MathUtils.clamp(boost,0,1)*(1-T.MathUtils.clamp(aim,0,1)*.72)
  const turbulence=T.MathUtils.clamp(Math.abs(drift)*.55+Math.abs(slip)*.65+Math.abs(roll)*.22,0,1)
  // Keep the airframe readable: camera movement is a subtle cockpit/chase
  // response, not handheld footage. Smooth follow and horizon stability are
  // the dominant cues; vibration is a low-amplitude secondary cue.
  return Math.min(.24,speedLoad*.085+boostLoad*.105+turbulence*.045+Math.min(.025,Math.abs(acceleration)*.00055))
}
