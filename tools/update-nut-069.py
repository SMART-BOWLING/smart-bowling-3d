"""070-006-069 according to the OEM photograph and installed manual/video views.
All unpublished dimensions are visual estimates, matched to the existing 5/16-24 stud.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
a=s.index('// Separate 070006069 flanged special nut');b=s.index("dcAdd('rodlinknut'",a)
s=s[:a]+'''// 070006069: one-piece blackened steel sleeve nut with low six-flat flange.
// OEM photograph: WCS-070006069.jpg; video at 10:29, manual drawing 6-3 item 17.
// Neck enters the short-arm eye, flange seats against its rear face.
// Visual estimates, not a measured production drawing.
const dcRodNut=(()=>{
 const B=[],major=5/16*fastIn/2,pitch=fastIn/24,root=major-.61*pitch,H=2.20,L=8.20,
  ro=(25/64)*fastIn/2,AF=7/16*fastIn,R=AF/Math.sqrt(3),
  metal=[.25,.265,.275],cut=[.31,.325,.335],boreCol=[.205,.215,.225];
 // Rounded-six-flat footprint with narrow machined edge breaks.
 const corner=.105,step=TAU/6,center=R-corner/Math.sin(PI/3),
  limit=Math.atan2(corner*.5,center+corner*Math.cos(PI/6));
 const hex=a=>{const d=Math.abs(((a+step/2)%step+step)%step-step/2);
  return d<limit?center*Math.cos(d)+Math.sqrt(Math.max(0,corner*corner-center*center*Math.sin(d)**2)):polyR(a,R,6)};
 const bevel=.13;
 ringSurface(B,0,bevel,(y,a)=>hex(a)-bevel+y,metal,1,144);
 ringSurface(B,bevel,H-bevel,(_,a)=>hex(a),metal,1,144);
 ringSurface(B,H-bevel,H,(y,a)=>hex(a)-(y-H+bevel),metal,1,144);
 // Continuous round neck with a subtle root blend; no extra washer or flange.
 cylinder(B,ro+.105,ro,H,H+.18,metal);
 cylinder(B,ro,ro,H+.18,L-.16,metal);cylinder(B,ro,ro-.16,L-.16,L,cut);
 radialFace(B,H,()=>ro+.105,a=>hex(a)-bevel,metal,144,true);
 // Real helical through-thread, phase aligned with the matching stud.
 // Sufficient clearance to accept crest/root; two short lead-in chamfers.
 const origin=9.05+H;
 const inn=(y,a)=>Math.max(fastThreadRadius(y,a,pitch,origin,root+.09,major+.09),major+.23-1.8*Math.min(y,L-y));
 ringSurface(B,0,L,inn,boreCol,Math.ceil(L/pitch*28),144,true);
 radialFace(B,0,a=>inn(0,a),a=>hex(a)-bevel,cut,144,false);
 radialFace(B,L,a=>inn(L,a),()=>ro-.16,cut,144,true);
 return dcY(B,dcDriveLink[0],dcDriveY1-10-H,dcDriveLink[1],1);
})();
'''+s[b:]
# Tip roughly flush with flange as in installed video, not extending out of hex.
assert 'fastMaleThread(stud,8.25,20.55' in s
s=s.replace('fastMaleThread(stud,8.25,20.55','fastMaleThread(stud,8.25,19.45')
p.write_text(s)
