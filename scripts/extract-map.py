"""기존 OSM PBF에서 인천가현초 반경 약 1km를 추출. 추가 네트워크 요청 없음."""
import sys,json,math
from pathlib import Path
import osmium
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import polygonize,unary_union
ROOT=Path(__file__).resolve().parents[1]
ORIGIN=[126.6682,37.5221];BOUNDS=[126.6562,37.5131,126.6802,37.5311];VIEW=box(*BOUNDS)
FIELDS=['building','highway','landuse','natural','leisure','railway','water','waterway','amenity','barrier']
class Collect(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.ways={};self.poi=[];self.rels=[]
 def node(self,n):
  if not any(k in n.tags for k in ['highway','amenity','barrier','leisure']):return
  p=(n.location.lon,n.location.lat)
  if VIEW.covers(Point(p)):self.poi.append({'id':n.id,'tags':dict(n.tags),'coord':p})
 def way(self,w):
  try:pts=[(n.lon,n.lat) for n in w.nodes]
  except osmium.InvalidLocationError:return
  if len(pts)>1 and max(p[0] for p in pts)>=BOUNDS[0] and min(p[0] for p in pts)<=BOUNDS[2] and max(p[1] for p in pts)>=BOUNDS[1] and min(p[1] for p in pts)<=BOUNDS[3]:self.ways[w.id]={'id':w.id,'tags':dict(w.tags),'pts':pts}
 def relation(self,r):
  if r.tags.get('type')=='multipolygon' and any(k in r.tags for k in FIELDS):self.rels.append({'id':r.id,'tags':dict(r.tags),'members':[(m.ref,m.role) for m in r.members if m.type=='w']})
c=Collect();c.apply_file(sys.argv[1],locations=True,idx='flex_mem')
local_rels=[r for r in c.rels if any(i in c.ways for i,_ in r['members'])];needed={i for r in local_rels for i,_ in r['members'] if i not in c.ways}
class Missing(osmium.SimpleHandler):
 def way(self,w):
  if w.id in needed:
   try:pts=[(n.lon,n.lat) for n in w.nodes]
   except osmium.InvalidLocationError:return
   c.ways[w.id]={'id':w.id,'tags':dict(w.tags),'pts':pts}
if needed:Missing().apply_file(sys.argv[1],locations=True,idx='flex_mem')
def projection(p):return [round((p[0]-ORIGIN[0])*111320*math.cos(math.radians(ORIGIN[1])),2),round(-(p[1]-ORIGIN[1])*111320,2)]
def polys(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
  for a in g.geoms:yield from polys(a)
def lines(g):
 if g.geom_type=='LineString':yield g
 elif hasattr(g,'geoms'):
  for a in g.geoms:yield from lines(a)
def polydata(g):return {'ring':[projection(p) for p in list(g.exterior.coords)[:-1]],'holes':[[projection(p) for p in list(h.coords)[:-1]] for h in g.interiors]}
features=[];consumed=set()
for r in local_rels:
 rings={role:list(polygonize([LineString(c.ways[i]['pts']) for i,k in r['members'] if k==role and i in c.ways])) for role in ['outer','inner','']}
 g=unary_union([p.buffer(0) for p in rings['outer']+rings['']]).difference(unary_union([p.buffer(0) for p in rings['inner']]))
 if not g.is_empty:features.append((r['id'],r['tags'],g,'relation'));consumed.update(i for i,_ in r['members'])
result={'meta':{'origin':ORIGIN,'bounds':BOUNDS,'schoolName':'인천가현초등학교','schoolAddress':'인천광역시 염곡로 417','schoolOsmId':931715759,'source':'OpenStreetMap / Geofabrik','snapshot':'2026-11-27','sourceURL':'https://download.geofabrik.de/asia/south-korea-261127.osm.pbf','pbfSha256':'7f9deb852c60495fa3049a48747192ac41bab60d4a968c8ab6679a48f82f3de7','license':'ODbL-1.0','note':'고촌 작업에서 확보한 원본 PBF를 재사용. 네트워크 재요청 없음. 미션·위험 상황은 교육용 가상 설정.'},'boundary':[polydata(VIEW)],'buildings':[],'roads':[],'water':[],'landuse':[],'railway':[],'poi':[],'campuses':[]}
for w in c.ways.values():
 t=w['tags'];pts=w['pts']
 if w['id'] not in consumed and len(pts)>3 and pts[0]==pts[-1] and any(k in t for k in FIELDS):features.append((w['id'],t,Polygon(pts).buffer(0),'way'))
 if 'highway' in t or 'railway' in t:
  kind='roads' if 'highway' in t else 'railway'
  for p in lines(LineString(pts).intersection(VIEW)):
   if len(p.coords)>1:result[kind].append({'id':w['id'],'tags':t,'points':[projection(a) for a in p.coords]})
for id,t,g,typ in features:
 if 'building' in t:kind='buildings'
 elif t.get('natural')=='water' or 'water' in t:kind='water'
 elif t.get('amenity')=='school':kind='campuses'
 elif 'landuse' in t or 'leisure' in t or t.get('natural') in ['wood','grassland','scrub']:kind='landuse'
 else:continue
 for p in polys(g.intersection(VIEW)):
  if p.area>1e-10:result[kind].append({'id':id,'osmType':typ,'tags':{k:v for k,v in t.items() if k not in ['phone','contact:phone','email','contact:email']},**polydata(p.simplify(.000001))})
for p in c.poi:result['poi'].append({'id':p['id'],'tags':{k:v for k,v in p['tags'].items() if k not in ['phone','contact:phone','email','contact:email']},'point':projection(p['coord'])})
school=next(c for c in result['campuses'] if c['id']==931715759)
result['school']=school
(ROOT/'data/neighborhood.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print(json.dumps({'counts':{k:len(result[k]) for k in ['buildings','roads','water','landuse','railway','poi','campuses']},'school':school},ensure_ascii=False,indent=2))
