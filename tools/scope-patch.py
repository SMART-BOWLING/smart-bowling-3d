"""Scope a saved assembly folder's selected articles to its own physical instances.
Global marketplace selections retain their original all-instance behavior."""
from pathlib import Path
import sys
path=Path(sys.argv[1]);s=path.read_text()
a=" let mode=validMode(options.selection),spread=0,zoom=1,activeView='iso',disposed=false,panMode=false;"
b=""" // When a saved folder is named for an actual assembly, show only physical
 // instances belonging to that assembly; the same catalog code may be used
 // elsewhere in the full distributor. Preserve unscoped catalog selections.
 const requestedScope=distributorExtraParents.has(options.assemblyScope)?options.assemblyScope:null,
  scopeIds=new Set(requestedScope?distributorExtraSpecs.filter(s=>(s.groups||[]).includes(requestedScope)).map(s=>s.id):[]),
  scopedMode=options.selection==='selection'&&selectedSet.size&&requestedScope&&[...selectedSet].every(id=>scopeIds.has(id))?requestedScope:null;
 let mode=scopedMode||validMode(options.selection),spread=0,zoom=1,activeView='iso',disposed=false,panMode=false;"""
assert s.count(a)==1
s=s.replace(a,b)
a="inParent=extraParent&&(s.id===mode||(s.groups||[]).includes(mode)),"
b="inParent=extraParent&&(s.id===mode||(s.groups||[]).includes(mode))&&(!scopedMode||mode!==scopedMode||selectedSet.has(s.id)),"
assert s.count(a)==1
path.write_text(s.replace(a,b))
