"""Apply the OEM spacer dimensions to all 3 physical 070-006-064 occurrences.
Adjust only their dependent bearing stacks, seats, collars and connected hardware.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def r(a,b,count=1):
 global s
 assert s.count(a)==count,(a[:75],s.count(a),count)
 s=s.replace(a,b)
r('const castNear=63,castFar=143,castCam=[100,-60],castArm=[178,-155],castCamNear=63,castCamFar=121;',
'''const castNear=63,castFar=143,castCam=[100,-60],castArm=[178,-155],castCamNear=63,castCamFar=121;
// OEM QubicaAMF 070006064, round female spacer: .64 ID × .80 OD × 1.75 L.
// Inner-race faces of the existing 000024679 pair are at center ±3.95.
const spacer064L=1.75*25.4*gearScale,spacer064RO=.80*25.4*gearScale/2,spacer064RI=.64*25.4*gearScale/2,
 spacer064RaceHalf=3.95,spacer064DriveShift=spacer064L-(11.4-(-15.7)-2*spacer064RaceHalf),
 castCamBearingFar=castCamFar,castCamBearingNear=castCamBearingFar-(spacer064L+2*spacer064RaceHalf),
 castCamBearingMid=(castCamBearingNear+castCamBearingFar)/2;''')
r('// Bore and groove dimensions retain installed HO-137 ring radius.',
'''// One identical, closed revolved thin-wall tube for all three occurrences.
// The OEM photo shows a small edge break and an uninterrupted bore, not a split.
function spacer064(cx,cz,lo,col=castSteel){
 const hi=lo+spacer064L,ro=spacer064RO,ri=spacer064RI,e=.17,j=.12;
 castSeatProfile(cx,cz,[[ro-e,lo],[ro,lo+e],[ro,hi-e],[ro-e,hi],[ri+j,hi],[ri,hi-j],[ri,lo+j],[ri+j,lo]],'y',col,castMach,4);
}
// Bore and groove dimensions retain installed HO-137 ring radius.''')
# Preserve the gear-side bearing face, move only the opposite bearing and
# shrink its surrounding boss to fit the confirmed spacer; ribs meet the boss.
r('castBeam([6,-73],castCam,pivotY,(castCamNear+castCamFar)/2,27,27,62,60,9,10,5,0,14.7);','castBeam([6,-73],castCam,pivotY,castCamBearingMid,27,27,62,50,9,10,5,0,14.7);')
r('castBeam(upperRibK,castCam,castNear+1,(castCamNear+castCamFar)/2,28,31,16,62,8,11,4.4,0,14.7);','castBeam(upperRibK,castCam,castNear+1,castCamBearingMid,28,31,16,50,8,11,4.4,0,14.7);')
r("castPiece('castspacer',[0,-1,0],78,[.48,.85],()=>castTube(x,z,lo+4.2,hi-4.2,8.7,shaftR+.22,castSteel,'y',.28));","castPiece('castspacer',[0,-1,0],78,[.48,.85],()=>spacer064(x,z,lo+spacer064RaceHalf));")
r('castBearingHousing(...castCam,castCamNear,castCamFar);','castBearingHousing(...castCam,castCamBearingNear,castCamBearingFar);')
r('castBeam(castCam,castArm,(castCamNear+castCamFar)/2,(castCamNear+castCamFar)/2,35,31,62,59,8.8,8.8,5.4,14.6,14.6);','castBeam(castCam,castArm,castCamBearingMid,castCamBearingMid,35,31,50,50,8.8,8.8,5.4,14.6,14.6);')
r('castBearingHousing(...castArm,castCamNear,castCamFar);','castBearingHousing(...castArm,castCamBearingNear,castCamBearingFar);')
r('camArmShaftFace=castCamNear-3.95','camArmShaftFace=castCamBearingNear-spacer064RaceHalf')
r('camArmShaftShoulder=castCamFar+3.95','camArmShaftShoulder=castCamBearingFar+spacer064RaceHalf')
r('const castFastFace=castCamNear-3.95','const castFastFace=castCamBearingNear-spacer064RaceHalf')
# Lateral arm follows the confirmed longer inner-race stack.
r("[['outer',-15.7],['inner',11.4]]","[['outer',-15.7],['inner',11.4+spacer064DriveShift]]")
r("(key==='outer'?-20.45:16.15)-bounds(1)","(key==='outer'?-20.45:16.15+spacer064DriveShift)-bounds(1)")
r('const dcDriveSpacer=[];dcTube(dcDriveSpacer,...dcDrivePivot,-11.5,7.2,8.7,5.84,dcMach,.28);','const dcSpacerAt=mainCasting.length;spacer064(...dcDrivePivot,-15.7+spacer064RaceHalf,dcMach);const dcDriveSpacer=mainCasting.splice(dcSpacerAt);')
r('dcTube(dcClamp,...dcDrivePivot,17.7,30.4,9.3,5.84,dcMach,.32);','dcTube(dcClamp,...dcDrivePivot,dcDriveY1,dcDriveY1+12.7,9.3,5.84,dcMach,.32);')
r('const dcLinkA=[dcDriveLink[0],24.55,dcDriveLink[1]]','const dcLinkA=[dcDriveLink[0],24.55+spacer064DriveShift,dcDriveLink[1]]')
r('dcTube(dcRod,...dcDriveLink,17.8,31.3,5.7,3.32,dcMach,.27);','dcTube(dcRod,...dcDriveLink,17.8+spacer064DriveShift,31.3+spacer064DriveShift,5.7,3.32,dcMach,.27);')
r('dcRoundPlate(dcRod,dcRodTab,[[5,-69,2.5]],28.8,31.1,dcSteel,.14);','dcRoundPlate(dcRod,dcRodTab,[[5,-69,2.5]],28.8+spacer064DriveShift,31.1+spacer064DriveShift,dcSteel,.14);')
r("const list=castPieceBuffers[id],count=castAll||hasBaseCast?list.length:1;","const list=castPieceBuffers[id],count=castAll||hasBaseCast||isGroup&&id==='castspacer'&&show(id)?list.length:1;")
p.write_text(s)
