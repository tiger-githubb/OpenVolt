# PROTOTYPE jetable : prépare les contours et assemble la maquette.
import json,math,sys
S=sys.argv[1]; K=math.cos(math.radians(6.2)); U=1000/0.32
def pr(lon,lat): return ((lon-1.05)*K*U,(6.35-lat)*U)
def dp(p,t):
    if len(p)<3: return p
    keep=[False]*len(p); keep[0]=keep[-1]=True; st=[(0,len(p)-1)]
    while st:
        a,b=st.pop(); (x1,y1),(x2,y2)=p[a],p[b]; L=math.hypot(x2-x1,y2-y1); m=0;k=-1
        for i in range(a+1,b):
            x,y=p[i]; d=abs((x2-x1)*(y1-y)-(x1-x)*(y2-y1))/L if L else math.hypot(x-x1,y-y1)
            if d>m: m,k=d,i
        if m>t: keep[k]=True; st+=[(a,k),(k,b)]
    return [q for q,z in zip(p,keep) if z]
def ringdp(r,t):
    k=max(range(len(r)),key=lambda i:math.dist(r[0],r[i])); return dp(r[:k+1],t)+dp(r[k:],t)[1:]
def area(r): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:]+r[:1])))/2
def inside(x,y,r):
    c=False
    for (x1,y1),(x2,y2) in zip(r,r[1:]+r[:1]):
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
def seg(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy; t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L)) if L else 0
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def rec(i,n,sub,k,rings):
    r=max(rings,key=area); xs=[p[0] for p in r]; ys=[p[1] for p in r]; bb=[min(xs),min(ys),max(xs),max(ys)]
    best=(-1,0,0)
    for a in range(1,16):
        for b in range(1,16):
            x=bb[0]+(bb[2]-bb[0])*a/16; y=bb[1]+(bb[3]-bb[1])*b/16
            if inside(x,y,r):
                d=min(seg(x,y,p,q) for p,q in zip(r,r[1:]+r[:1]))
                if d>best[0]: best=(d,x,y)
    d=''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+'Z' for q in rings)
    return dict(i=i,n=n,s=sub,k=k,d=d,b=[round(v,1) for v in bb],c=[round(best[1],1),round(best[2],1)])
out=[];LOME=[]
for e in json.load(open(S+'/data/osm.json'))['elements']:
    ways=[dp([pr(g['lon'],g['lat']) for g in m['geometry']],.6) for m in e['members'] if m['type']=='way' and m['role']!='inner']
    rings=[]
    while ways:
        r=ways.pop(0)
        while math.dist(r[0],r[-1])>1e-6:
            for j,w in enumerate(ways):
                if math.dist(w[0],r[-1])<1e-6: r=r+w[1:]; ways.pop(j); break
                if math.dist(w[-1],r[-1])<1e-6: r=r+w[::-1][1:]; ways.pop(j); break
            else: print('open ring',e['tags']['name']); break
        rings.append(r)
    LOME+=rings; out.append(rec('o%d'%e['id'],e['tags']['name'],'Lomé','q',rings))
def polys(g): return [p[0] for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates'])]
N={'Adetikope':'Adétikopé','Agoenyive':'Agoè-Nyivé','Legbassito':'Légbassito','Togblekope':'Togblékopé','Zanguera':'Zanguéra','Aflao Gakli':'Aflao-Gakli (périphérie)','Amoutive':'Amoutivé (périphérie)','Tsevie':'Tsévié','Davie':'Davié','Dalave':'Dalavé','Djagble':'Djagblé','Kpome':'Kpomé','Mission-Tove':'Mission-Tové'}
from shapely.geometry import Polygon,MultiPoint,Point
from shapely.ops import voronoi_diagram,unary_union
SP={'Agoenyive':['Agoè-Assiyéyé','Agoè-Démakpoè','Agoè-Kitidjan','Agoè-Nyivé','Cacaveli','Minamadou'],'Baguida':['Baguida','Adamavo','Avépozo','Dévégo','Kpogan'],'Aflao Gakli':['Adidogomé'],'Sagbado':['Sagbado','Klémé'],'Abobo':['Abobo','Aveta','Kpogédé','Lowe'],'Djagble':['Akakopé','Cité de Djagblé','Gbama Kopé'],'Zanguera':['Zanguéra','Kohé'],'Davie':['Davié','Agondavi','Assomé'],'Dalave':['Dalavé','Améblevé','Todokpoui'],'Mission-Tove':['Mission-Tové','Agovémé']}
AL={'Sanguera':'Zanguéra','Kohe':'Kohé'}; PL={}
for e in json.load(open(S+'/data/places.json'))['elements']:
    q=e.get('center',e); n=AL.get(e['tags']['name'],e['tags']['name'])
    if e['type']!='relation' and 'lat' in q: PL.setdefault(n,[]).append(pr(q['lon'],q['lat']))
def rg(g): return [list(p.exterior.coords)[:-1] for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>6]
town=unary_union([Polygon(r).buffer(0) for r in LOME]); base=None
for f in json.load(open(S+'/data/tgo_admin3.geojson'))['features']:
    p=f['properties']; a2,n=p['adm2_name'],p['adm3_name']
    if a2 not in('Golfe','Agoe-Nyive','Zio','Lome Commune') or a2=='Zio' and n not in('Tsevie','Davie','Dalave','Djagble','Kpome','Mission-Tove','Abobo'): continue
    g=unary_union([Polygon(ringdp([pr(*q[:2]) for q in x],.6)).buffer(0) for x in polys(f['geometry'])])
    if a2=='Lome Commune': base=''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in r)+'Z' for r in rg(g)); continue
    g=g.difference(town); sub={'Agoe-Nyive':'Agoè-Nyivé'}.get(a2,a2); pts=[]
    for m in SP.get(n,[]):
        h=[q for q in PL.get(m,[]) if g.contains(Point(q))]
        if h: pts.append((m,h[0]))
        else: print('absent',n,m)
    if len(pts)<2: out.append(rec(p['adm3_pcode'],pts[0][0] if pts else N.get(n,n),sub,'c',rg(g))); continue
    for i,cell in enumerate(voronoi_diagram(MultiPoint([q for _,q in pts]),envelope=g.buffer(50)).geoms):
        m=next(m for m,q in pts if cell.contains(Point(q))); r=rec(p['adm3_pcode']+'.'+m,m,sub,'c',rg(cell.intersection(g))); r['v']=1; out.append(r)
regs=[]
for f in json.load(open(S+'/data/tgo_admin1.geojson'))['features']:
    n=f['properties']['adm1_name']; regs.append(rec(f['properties']['adm1_pcode'],n,'Togo','r',[ringdp([pr(*q[:2]) for q in x],6) for x in polys(f['geometry']) ]))

def D(q,close=True): return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+('Z' if close else '')
ways=[[pr(g['lon'],g['lat']) for g in e['geometry']] for e in json.load(open(S+'/data/coast.json'))['elements'] if e['geometry'][0]!=e['geometry'][-1]]
start=next(w for w in ways if abs(w[0][0]-pr(1.1107188,6)[0])<.01); ways.remove(start); c=start
while True:
    for j,w in enumerate(ways):
        if math.dist(w[0],c[-1])<1e-6: c=c+w[1:]; ways.pop(j); break
        if math.dist(w[-1],c[0])<1e-6: c=w[:-1]+c; ways.pop(j); break
    else: break
c=dp(c,.8); sea=D([(-90000,c[0][1]+20000)]+c+[(90000,c[-1][1]-9000),(90000,60000),(-90000,60000)])
print('cote',len(c),c[0],c[-1])
wat=[]
for e in json.load(open(S+'/data/water.json'))['elements']:
    if e['type']=='way': rs=[[pr(g['lon'],g['lat']) for g in e['geometry']]]
    else:
        ws=[[pr(g['lon'],g['lat']) for g in m['geometry']] for m in e['members'] if m['type']=='way' and m['role']!='inner']; rs=[]
        while ws:
            r=ws.pop(0); go=True
            while go and math.dist(r[0],r[-1])>1e-6:
                go=False
                for j,w in enumerate(ws):
                    if math.dist(w[0],r[-1])<1e-6: r=r+w[1:]; ws.pop(j); go=True; break
                    if math.dist(w[-1],r[-1])<1e-6: r=r+w[::-1][1:]; ws.pop(j); go=True; break
            rs.append(r)
    for r in rs:
        if area(r)>12: wat.append(D(ringdp(r,.4)))
data=json.dumps(dict(z=out,r=regs,base=base,sea=sea,water=''.join(wat)),ensure_ascii=False,separators=(',',':'))
open(S+'/v3/index.html','w').write(open(S+'/v3/template.html').read().replace('/*DATA*/null',data)); print(len(out),len(wat),len(data)//1024,'KB')
