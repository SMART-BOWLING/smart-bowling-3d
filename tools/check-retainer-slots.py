from pathlib import Path
import numpy as np
r=18.542
def geo(kind,id,index=0):return np.fromfile(f'external-drive-{kind}-{id}-{index}.bin',np.float32).reshape(-1,9)[:,:3].astype(float)
def pts(a):
 # vertices, subdivide triangles at 8 points per side to catch sloping surfaces.
 t=a.reshape(-1,3,3)
 return np.concatenate([t[:,0]*(1-i/8-j/8)+t[:,1]*i/8+t[:,2]*j/8 for i in range(9) for j in range(9-i)])
for kind in ['short','long']:
 c=geo(kind,'driveclip');p=pts(c);pin=geo(kind,'drivepindowel');dowel=geo(kind,'drivedowel')
 pincenter=(pin.min(0)+pin.max(0))/2;dcenter=(dowel.min(0)+dowel.max(0))/2
 # Both slot mouth sides contain no metal within the spring pin cylinder.
 in_pin_span=(p[:,2]>pin[:,2].min())&(p[:,2]<pin[:,2].max())
 dist=np.linalg.norm((p-pincenter)[:,:2],axis=1)
 pin_clear=dist[in_pin_span].min()-(pin[:,0].max()-pin[:,0].min())/2
 # Clearance for shaft through the circular opening.
 shaft_r=.25*r
 shaft_clear=np.linalg.norm(p[:,[0,2]],axis=1).min()-shaft_r
 # Relief through the folded webs around each spacer on the transverse dowel.
 min_sp=1000
 for i in [0,1]:
  sp=geo(kind,'drivespacer',i);center=(sp.min(0)+sp.max(0))/2
  m=(p[:,0]>sp[:,0].min()+.005)&(p[:,0]<sp[:,0].max()-.005)
  radius=(sp[:,2].max()-sp[:,2].min())/2
  if m.any():min_sp=min(min_sp,(np.linalg.norm((p-center)[:,1:3],axis=1)[m].min()-radius))
 # Wing lies towards free end relative to balls; no wing contact in nominal geometry.
 wing_clear=1000
 for i in [0,1]:
  ball=geo(kind,'driveball',i);center=(ball.min(0)+ball.max(0))/2
  m=(p[:,0]>ball[:,0].min()+.005)&(p[:,0]<ball[:,0].max()-.005)
  assert m.any()
  h=(ball[:,0].max()-ball[:,0].min())/2;R=.375*r;face=.168*r
  axial=h/(1-(face/R)**2)**.5
  radial=R*np.sqrt(np.maximum(0,1-((p[m,0]-center[0])/axial)**2))
  wing_clear=min(wing_clear,np.min(center[1]-radial-p[m,1]))
 print(kind,'shaft clearance',shaft_clear,'pin-slot clearance',pin_clear,'spacer relief',min_sp,'wing front clearance',wing_clear)
 assert shaft_clear>0 and pin_clear>.04 and min_sp>=-.03 and wing_clear>=-.03
