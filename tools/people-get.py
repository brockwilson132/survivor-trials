# python3 -I tools/people-get.py <absolute folder outside git> : downloads the MakeHuman files that tools/people-make.mjs reads (all CC0, about 45 MB). Files already there are kept. Only data, nothing is run.
import urllib.request,struct,sys,os,zlib,time,json
from concurrent.futures import ThreadPoolExecutor as P
D=os.path.abspath(sys.argv[1]); os.makedirs(D,exist_ok=True); U="https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip"; N=280737770; G="https://raw.githubusercontent.com/makehumancommunity/makehuman/master/"
def free(): s=os.statvfs(D); return s.f_bavail*s.f_frsize/1e9
def fetch(u,r=None):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"Range":r} if r else {}),timeout=90).read()
        except Exception as e:
            if k==3: raise
            time.sleep(2**k)
def rng(a,b): return fetch(U,f"bytes={a}-{b}")
def put(n,b):
    if free()<1.5: raise SystemExit("under 1.5 GB free, stopping")
    f=os.path.normpath(os.path.join(D,n)); assert f.startswith(D+"/"); os.makedirs(os.path.dirname(f),exist_ok=True); open(f,"wb").write(b); return len(b)
T="makehuman/data/targets/"; parts="head eyes nose mouth ears neck chin cheek forehead eyebrows expression".split()
def want(b):
    if b in ("LICENSE.md","LICENSE.ASSETS.md","makehuman/data/3dobjs/base.obj","makehuman/data/rigs/default.mhskel","makehuman/data/rigs/default_weights.mhw"): return True
    if b.startswith(T+"macrodetails/") and b.count("/")==4 and "-young" in b: return True
    if b.startswith((T+"macrodetails/height/",T+"macrodetails/proportions/")) and "-young-averagemuscle-averageweight" in b: return True
    return b.endswith(".target") and b.split("/")[3] in parts
mh=json.loads(fetch("https://api.github.com/repos/makehumancommunity/makehuman/git/trees/master?recursive=1"))["tree"]; todo=[x["path"] for x in mh if x["type"]=="blob" and want(x["path"])]
def g(b):
    if os.path.exists(D+"/mh/"+b): return 0
    return put("mh/"+b,fetch(G+urllib.request.quote(b)))
with P(8) as p: r=list(p.map(g,todo))
print("github",len(r),sum(r)/1e6,"MB")
t=rng(N-65557,N-1); i=t.rfind(b"PK\5\6"); n,_,sz,off=struct.unpack("<HHII",t[i+8:i+20]); d=rng(off,off+sz-1); q=0; Z=[]
def wz(b): return not b.endswith(("/","thumb")) and (b.startswith("skins/young_") and "suit" not in b or b.startswith(("eyelashes/eyelashes02/","teeth/teeth_base/")) or "icen" in b)
while q<len(d) and d[q:q+4]==b"PK\1\2":
    m,crc,cs,us,nl,el,cl=struct.unpack("<HxxxxIIIHHH",d[q+10:q+34]); o=struct.unpack("<I",d[q+42:q+46])[0]; nm=d[q+46:q+46+nl].decode(); q+=46+nl+el+cl
    if wz(nm): Z.append((nm,m,crc,cs,us,o))
def h(x):
    nm,m,crc,cs,us,o=x
    if os.path.exists(D+"/pack/"+nm) and os.path.getsize(D+"/pack/"+nm)==us: return 0
    b=rng(o,o+30+600+cs); nl,el=struct.unpack("<HH",b[26:30]); b=b[30+nl+el:30+nl+el+cs]; b=zlib.decompress(b,-15) if m==8 else b; assert len(b)==us and zlib.crc32(b)==crc,nm; return put("pack/"+nm,b)
with P(4) as p: r=list(p.map(h,Z))
print("pack",len(r),sum(r)/1e6,"MB; free",round(free(),2),"GB")
