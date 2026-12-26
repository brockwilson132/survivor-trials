// Materials: skin, eyes, cloth, blood and wounds are all painted in rest space, so nothing needs UVs and wounds stay where they landed.
import * as THREE from 'three';
export const MAXW = 10;
const { floor, max, min } = Math;
// One tiling noise texture shared by bodies, items and effects. R soft, G fine, B creases, A thread.
let NT; export function noiseTex() {
  if (NT) return NT; const N = 256, d = new Uint8Array(N * N * 4); let s = 77; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const lat = n => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); return (x, y) => { x = x / N * n; y = y / N * n; const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, k) => g[(k % n) * n + p % n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const L = [4, 8, 16, 32, 64].map(lat), M = [6, 13, 26, 52].map(lat), F = lat(128), W = new Float32Array(N * N).map(r);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; let a = 0, b = 0, w = .5; for (const l of L) { a += l(x, y) * w; w *= .55; } w = .5; for (const l of M) { b += (1 - Math.abs(l(x, y) * 2 - 1)) * w; w *= .5; }
    d[i] = min(255, max(0, (a / 1.06 - .5) * 300 + 128)); d[i + 1] = min(255, max(0, (F(x, y) * .5 + W[y * N + x] * .5) * 255)); d[i + 2] = min(255, max(0, (b / .94 - .5) * 300 + 115)); d[i + 3] = 128 + 60 * Math.sin(x * Math.PI / 4) + 60 * Math.sin(y * Math.PI / 4) * (((x >> 3) + (y >> 3)) & 1 ? 1 : -1) * .8; }
  NT = new THREE.DataTexture(d, N, N); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.magFilter = THREE.LinearFilter; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.generateMipmaps = true; NT.anisotropy = 4; NT.needsUpdate = true; return NT;
}
let DT; function digits() { if (DT) return DT; const c = document.createElement('canvas'); c.width = 320; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 320, 48); x.fillStyle = '#fff'; x.font = '700 46px "Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; for (let i = 0; i < 10; i++) x.fillText(i, i * 32 + 16, 41, 26); DT = new THREE.CanvasTexture(c); DT.anisotropy = 4; return DT; }

export const PARS = `
vec3 bumpN(vec3 p, vec3 n, float h){ vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1),la=length(a),lb=length(b); vec3 g=sign(d)*(clamp(dFdx(h),-.8*la,.8*la)*r1+clamp(dFdy(h),-.8*lb,.8*lb)*r2); return normalize(abs(d)*n-g); }
vec3 bloodCol(float age,float t){ return mix(mix(vec3(.30,.006,.005),vec3(.115,.004,.004),t),vec3(.050,.010,.007),age); }`;
const WET = `
#if NUM_HEMI_LIGHTS > 0
{ vec3 rv=reflect(-normalize(vViewPosition),normal); float up=dot(rv,normalize(hemisphereLights[0].direction)); vec3 sky=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,smoothstep(-.3,.7,up)); float fr=.04+.55*pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.); reflectedLight.indirectSpecular+=sky*fr*gGloss*.55*smoothstep(-.1,.8,up); }
#endif`;
// Light wraps a little around skin and turns red at the edge of shadow.
const wrap = s => s.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float rawNL = dot( geometryNormal, directLight.direction ); vec3 irradiance = mix( vec3( dotNL ), saturate( ( vec3( rawNL ) + vec3( .44, .27, .21 ) ) / vec3( 1.44, 1.27, 1.21 ) ), gSkin ) * directLight.color;'));

const VP = `
attribute vec4 aR; varying vec3 vR; varying vec3 vH; varying vec4 vA; varying vec3 vRN; varying float vJ; varying float vK;
uniform vec4 uHead,uMouth,uFx,uEx;`;
const VB = `#include <begin_vertex>
vR=position; vA=aR; vRN=normal; vJ=0.; vK=aR.w*255./32.; vec3 h0=(position-uHead.xyz)/uHead.w; vH=h0;
if(vK>.5&&vK<1.6){ float ax=abs(h0.x), f=-h0.z, my=uMouth.x, mw=uMouth.y; vec3 d=vec3(0.);
  float sp=smoothstep(mw*.75,mw*1.7,ax); float jf=smoothstep(my+.0007+sp*.016,my-.0013-sp*.030,h0.y)*smoothstep(-.035,.030,f+(my-h0.y)*.2)*smoothstep(-.155,-.118,h0.y-f*.12)*step(vK,1.2); vJ=jf; float J=uFx.w;
  d.y-=J*.026*jf*(1.-.35*sp); d.z+=J*.010*jf;
  float um=exp(-pow(ax/.020,2.))*exp(-pow((h0.y-my-.004)/.006,2.))*step(my,h0.y)*step(.05,f); d.y+=um*(J*.0025+uEx.z*.0022);
  float mc=exp(-pow((ax-mw)/.010,2.))*exp(-pow((h0.y-my)/.010,2.))*smoothstep(.03,.06,f); d.x+=sign(h0.x)*mc*uEx.z*.0045; d.y+=mc*(uEx.z*.0020-uEx.x*.0022-uEx.y*.0022); d.z+=mc*uEx.z*.002;
  float bl=exp(-pow((h0.y-.021)/.010,2.))*smoothstep(.035,.055,f); float inn=smoothstep(.034,.008,ax); d.y+=bl*(uEx.x*.0062*mix(.75,1.15,inn)-uEx.y*.0046*mix(.35,1.,inn)-uEx.z*.0030); d.x-=sign(h0.x)*bl*uEx.y*.0022*smoothstep(0.,.010,ax);
  d.y+=exp(-pow((ax-.040)/.014,2.)-pow((h0.y+.026)/.013,2.))*smoothstep(.02,.05,f)*uEx.z*.0042;
  vH=h0+vec3(0.,bl*0.,0.); transformed+=d*uHead.w; }`;
const FP = `
varying vec3 vR; varying vec3 vH; varying vec4 vA; varying vec3 vRN; varying float vJ; varying float vK;
uniform sampler2D uN,uDig; uniform vec4 uHead,uMouth,uFx,uEx,uGeo,uSh,uSt,uEye,uFeat; uniform vec3 uTopC,uLayC,uLegC,uBootC,uSkin,uHairC,uIris; uniform vec4 uW[${MAXW}]; uniform vec4 uWd[${MAXW}]; uniform vec4 uWk[${MAXW}]; uniform int uWn; uniform vec4 uCond; uniform vec4 uMark; uniform mat3 uHM; uniform float uNum; uniform vec4 uFace;
float gRough=.85,gGloss=0.,gAO=1.,gSkin=0.,gH=0.,gEye=0.; vec3 gEN=vec3(0.);
${PARS}`;
const FC = `
{ vec3 p=vR; float ax=abs(p.x),H=uGeo.w,ao=vA.z; vec3 col=uSkin; float cloth=0.; float armS=(ax-uSh.x)*uSh.z+(p.y-uSh.y)*uSh.w; vec3 grav=vec3(0.,-1.,0.);
  vec3 an=abs(vRN); vec2 cu=an.z>an.x?p.xy:p.zy; bool arm=vA.x>(uSt.y>.5&&uSt.y<1.5?.16:.42)&&vK<.5; if(arm){ cu=vec2(an.z>.6?(ax-uSh.x)*uSh.w-(p.y-uSh.y)*uSh.z:p.z,armS); grav=vec3(sign(p.x)*uSh.z,uSh.w,0.); }
  vec4 nA=texture2D(uN,cu*3.1), nB=texture2D(uN,cu*13.+.37); float skin=0.; gAO=ao;
  if(vK<.5||vK>3.5){ // cloth, and the skin a short sleeve leaves bare
    cloth=1.; float top=uSt.x,lay=uSt.y; bool isLay=false,legs=false; float edge=0.;
    if(vK>3.5){ isLay=vA.x>.5; edge=smoothstep(.12,.0,abs(vA.y-.38))*.25; }
    else if(arm){ isLay=uSt.w>.5; if(armS>uGeo.y){ skin=1.; cloth=0.; } edge=smoothstep(.010,.0,uGeo.y-armS); if(uGeo.y>.3&&armS<uGeo.y) edge=max(edge,smoothstep(.0012,.0,abs(uGeo.y-armS-.030))*.8); }
    else if(p.y<uGeo.x){ legs=true; edge=smoothstep(.014,.0,uGeo.x-p.y)*1.3; }
    else { edge=smoothstep(.006,.0,p.y-uGeo.x)+smoothstep(.0012,.0,abs(p.y-uGeo.x-.022))*.7; if(lay>.5){ float hw=uSt.z*(.55+.9*smoothstep(.60*H,.84*H,p.y)); isLay=!(vRN.z<.35&&p.z<.01&&ax<hw+.002*sin(p.y*40.)); edge=max(edge*(isLay?1.:0.),smoothstep(.006,.0,abs(ax-hw))*step(p.z,.01)*step(vRN.z,.35)); if(!isLay) gAO*=mix(.45,1.,smoothstep(.0,.030,hw-ax)); else if(p.z<0.) edge=max(edge,smoothstep(.0012,.0,abs(ax-hw-.020))*.7); } }
    float w=(nB.a-.5)*smoothstep(1.6,.5,length(vViewPosition)); vec3 c; float bump=w*.00008; float cr=nA.b*.6+texture2D(uN,cu*vec2(5.,1.7)+.2).b*.4; gRough=.9;
    if(legs){ c=uLegC*(.80+.42*nA.r); float sx=abs(ax-.057*H); // work trousers: side seams, thigh pocket, worn knees
      if(p.y<uGeo.z-.02){ float sm=smoothstep(.0016,.0,abs(p.z-.004))*step(.04,an.x); c*=1.-.45*sm; bump-=sm*.0006; }
      vec2 pk=vec2(p.z+.004,p.y-.385*H); float pd=max(abs(pk.x)-.062,abs(pk.y)-.058); if(an.x>.45&&ax>.057*H&&uFeat.z>.5){ c*=1.-.5*smoothstep(.0022,.0,abs(pd)); bump+=.0016*smoothstep(.002,-.002,pd)+.001*smoothstep(.002,-.002,max(pd,-(pk.y-.026))); }
      float kn=exp(-pow((p.y-.283*H)/.05,2.))*smoothstep(.02,-.05,p.z); c=mix(c,c*1.35+.012,kn*.45*nA.g); float fly=smoothstep(.0012,.0,ax)*step(p.z,0.)*step(uGeo.z-.05,p.y); c*=1.-.5*fly;
      float bt=smoothstep(.002,.0,abs(p.y-.540*H)-.017); if(bt>0.){ c=mix(c,vec3(.035,.024,.016)*(.7+nA.r),bt); bump+=.0015*bt; gRough=.6; if(ax<.022&&p.z<0.&&max(ax-.022,abs(p.y-.540*H)-.017)>-.006){ c=vec3(.22,.20,.17); gRough=.35; } }
      bump+=w*.00012; }
    else { vec3 b=isLay?uLayC:uTopC; c=b*(.82+.36*nA.r); float t=isLay?lay+20.:top;
      if(t<1.5){ bump+=w*.0001; } // jersey
      else if(t<2.5){ float ph=smoothstep(.013,.0115,ax)*step(p.z,0.)*step(.745*H,p.y); c*=1.-.25*ph*step(.0105,ax); float bn=length(vec2(ax,mod(p.y,.034)-.017)); if(p.z<0.&&p.y>.745*H&&bn<.0048){ c=b*.35+.05; bump+=.0012; gRough=.4; }  }
      else if(t<4.5){ if(t>3.5){ vec2 q=cu*vec2(1.,1.); float a1=smoothstep(.35,.45,abs(fract(q.x/.062)-.5)),a2=smoothstep(.35,.45,abs(fract(q.y/.062)-.5)),t1=smoothstep(.03,.015,abs(fract(q.x/.062+.5)-.5)),t2=smoothstep(.03,.015,abs(fract(q.y/.062+.5)-.5)); c*=mix(1.,.38,(a1+a2)*.5); c=mix(c,b*1.5+.10,(t1+t2)*.35); }
        float pl=step(p.z,0.)*step(ax,.017); if(p.y>uGeo.x&&!arm){ c*=1.-.35*pl*smoothstep(.0020,.0,abs(ax-.016)); float bn=length(vec2(ax,mod(p.y,.085)-.04)); if(p.z<0.&&bn<.0052&&vK<.5){ c=b*.5+.22; bump+=.0010; gRough=.35; } vec2 cp=vec2(ax-.075,p.y-.735*H); float cd=max(abs(cp.x)-.045,abs(cp.y)-.052); if(p.z<0.&&uSt.y<.5) { c*=1.-.32*smoothstep(.0018,.0,abs(cd)); bump+=.0008*smoothstep(.002,-.002,cd); } } }
      else if(t<5.5){ float rb=sin(cu.x*900.); bump+=rb*.0006; c*=.86+.14*rb; c*=.8+.4*nB.g; }
      else if(t<6.5){ float pq=max(ax-.13+(p.y-.56*H)*.5,abs(p.y-.555*H)-.075); if(p.z<0.&&vK<.5&&!arm){ c*=1.-.45*smoothstep(.003,.0,abs(pq)); bump+=.002*smoothstep(.002,-.002,pq); } float cd=max(abs(ax-.035)-.0022,.0); if(p.z<0.&&p.y>.72*H&&p.y<.82*H&&cd<=0.) { c=vec3(.42,.40,.36); bump+=.002; } c*=.9+.2*nB.g; }
      else if(t<7.5){ c*=.9; gRough=.55; float sm=smoothstep(.0010,.0,abs(ax-.10-.05*sin(p.y*6.)))*step(vK,.5); c=mix(c,b*1.9+.04,sm*.5); }
      else { bool ve=lay<1.5,ca=lay>1.5&&lay<2.5,ja=lay>2.5&&lay<3.5,sh=lay>3.5&&lay<4.5; gRough=sh?.48:.88;
        if(ve){ float q=abs(fract(p.y/.062)-.5)*2.; if(vK<.5) { bump+=.0045*sqrt(1.-q*q*.98); c*=1.-.45*smoothstep(.90,1.,q); } gRough=.6; }
        else if(ca){ bump+=sin(cu.x*700.)*.0007; c*=.8+.4*nB.g; }
        else if(p.y>uGeo.x&&!arm&&vK<.5){ vec2 cp=vec2(ax-.105,p.y-.735*H),lp=vec2(ax-.115,p.y-.565*H); float cd=min(max(abs(cp.x)-.040,abs(cp.y)-.050),max(abs(lp.x)-.055,abs(lp.y)-.065)); if(p.z<.01&&vRN.z<.3){ c*=1.-.45*smoothstep(.0020,.0,abs(cd)); bump+=.0014*smoothstep(.002,-.002,cd); } float yk=smoothstep(.0014,.0,abs(p.y-.785*H)); c*=1.-.35*yk; }
        if(sh){ bump+=(nA.b-.4)*.0010; } else bump+=w*.00010; } }
    c*=.88+.22*smoothstep(.35,.75,nA.b); bump+=(cr-.4)*.0030*(legs?1.:.8); { float thr=uSt.y>.5&&uSt.y<1.5?.16:.42; if(vK<.5&&p.y>uGeo.x){ float sq=abs(vA.x-thr); bump*=smoothstep(.0,.035,sq); edge=max(edge,smoothstep(.014,.002,sq)*.6); } } c*=1.-.5*edge; bump-=edge*.0010; if(skin<.5) col=c; gH=bump;
    if(uNum>.5&&vK<.5&&!arm&&p.z>0.&&vRN.z>.3){ vec2 q=vec2(.5-p.x/.20,(p.y-.655*H)/.15); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float dg=q.x<.5?floor(uNum/10.):mod(uNum,10.); float m=texture2D(uDig,vec2((dg+clamp((fract(q.x*2.)-.5)*1.06+.5,.03,.97))/10.,q.y)).r; m*=smoothstep(.10,.32,nB.r+nA.r*.4); col=mix(col,vec3(.62,.60,.54),m*.8); } }
  }
  if(vK>.5&&vK<2.5||skin>.5){ // skin
    gSkin=1.; cloth=0.; vec3 h=vH; float f=-h.z,hx=abs(h.x); bool face=vK<1.7&&vK>.5; vec2 su=face?vec2(atan(h.x,f+.02)*.09,h.y):cu; vec4 s1=texture2D(uN,su*7.),s2=texture2D(uN,su*31.); float lum=dot(uSkin,vec3(.3,.6,.1)); float pale=uCond.x; gAO=mix(.42,1.,smoothstep(.0,1.,ao));
    vec3 red=mix(vec3(1.10,.80,.76),vec3(1.12,.90,.86),step(lum,.12)); col=uSkin*(.90+.20*s1.r); col*=mix(vec3(1.),vec3(1.03,.97,.94),s1.b); gRough=.52+.16*s2.g; gH=(s2.g*.6+s2.r*.4)*.00016;
    float old=uEx.w;
    if(face){ float ex=uEye.x,my=uMouth.x,mw=uMouth.y; vec3 hh=h;
      float ck=exp(-pow((hx-.043)/.017,2.)-pow((h.y+.032)/.017,2.)),ns=exp(-pow(hx/.014,2.)-pow((h.y+.041)/.013,2.))*step(.08,f),er=step(1.25,vK); col*=mix(vec3(1.),red,min(1.,ck*(.55+uMark.y)+ns*(.75+uMark.y)+er*.9)); gRough-=.10*ns+.07*exp(-pow(hx/.03,2.)-pow((h.y-.050)/.02,2.));
      col*=1.-.16*exp(-pow((hx-ex+.001)/.015,2.)-pow((h.y+.013)/.0055,2.))*step(.05,f)*(1.+old*.6+pale); // under the eyes
      if(uMark.x>.5){ float fr=smoothstep(.70,.80,texture2D(uN,su*17.).g*.6+s1.r*.45); col=mix(col,col*vec3(.72,.55,.42),fr*.7*smoothstep(.0,.03,f)*smoothstep(.05,.0,h.y)); }
      // age lines
      float ln=0.; float fy=h.y+.004*sin(h.x*60.); ln+=(smoothstep(.0016,.0,abs(fy-.046))+smoothstep(.0014,.0,abs(fy-.056))+smoothstep(.0014,.0,abs(fy-.037)))*smoothstep(.046,.02,hx)*step(.05,f)*(old+uEx.x*.6); ln+=smoothstep(.0011,.0,abs(hx-.0065-.02*(h.y-.02)*0.))*exp(-pow((h.y-.021)/.007,2.))*step(.05,f)*(old*.7+uEx.y); float cx=hx-ex-.017; ln+=smoothstep(0.,.004,cx)*smoothstep(.018,.006,cx)*smoothstep(.45,.0,abs(fract((h.y-uEye.w*.004)/max(.0045+cx*.12,.001)+.5)-.5)*2.-.25)*smoothstep(.009,.004,abs(h.y))*(old*.45+uEx.z*.5);
      ln*=.5+s1.g*.8; col*=1.-.26*min(1.,ln); gH-=ln*.00045; float ar=1.-.35*uEx.z;
      // beard and scalp under the hair
      vec4 hn=texture2D(uN,vec2(su.x*26.,su.y*9.)); float sc=(vA.x-.5)/12.; float sm=smoothstep(-.007,.008,sc+(hn.g-.5)*.014)*step(vK,1.2); col=mix(col,mix(col*.62,uHairC*.75,uFeat.x),sm*(.55+.45*hn.r)*mix(.62,1.,uFeat.x)); gRough=mix(gRough,.75,sm); float bd=uMouth.w>.5?smoothstep(.0,.8,vA.y)*vA.y+vA.y*.25:0.; bd=min(1.,bd); bd*=step(vK,1.2); float dn=smoothstep(.30,.75,hn.g*.55+hn.r*.45+bd*.25); col=mix(col,mix(uHairC*.8,col*.45,.35),bd*dn*(uMouth.w>1.5?.95:.62)); gH+=bd*hn.g*.0003; gRough=mix(gRough,.8,bd*.6);
      // brows
      vec2 be=vec2(hx-.0105,h.y-(.0172+(mix(.0044,.0030,step(.8,uMark.w))+uFace.y*.0026)*smoothstep(.0,.62,(hx-.010)/.038)-(mix(.0046,.0045,step(.8,uMark.w))+uFace.y*.0014)*smoothstep(.50,1.05,(hx-.010)/.038))-uFeat.w); float bw=uFace.x*smoothstep(-.002,.006,be.x)*smoothstep(.040,.018,be.x)+.0006; float bn=texture2D(uN,vec2((hx*.8+h.y*.9)*22.,(h.y*.8-hx*.5)*7.)).g; float bm=smoothstep(bw,bw*.35,abs(be.y)+(bn-.5)*.0030)*step(be.x,.039)*step(-.0015,be.x)*step(.04,f); col=mix(col,uHairC*.62,bm*uMark.w); gH+=bm*bn*.0004;
      if(uMark.z>.5&&uMark.z<1.5&&h.x>0.){ float q=smoothstep(.0013,.0003,abs(h.x-.030-(h.y-.018)*.35))*smoothstep(.034,.030,h.y)*smoothstep(.006,.010,h.y); col=mix(col,uSkin*vec3(1.18,1.0,.98)+.05,q*.8); gH-=q*.0005; } if(uMark.z>1.5&&uMark.z<2.5){ float q=smoothstep(.0014,.0003,abs(h.y+.098-(h.x-.004)*.6))*smoothstep(.013,.010,abs(h.x-.006))*step(.04,f); col=mix(col,uSkin*vec3(1.18,1.,.98)+.05,q*.8); gH-=q*.0005; }
      if(uMark.z>2.5&&uMark.z<3.5&&h.x<0.){ float q=smoothstep(.55,.7,s1.r*.5+.55*exp(-pow((hx-.046)/.013,2.)-pow((h.y+.033)/.011,2.))); col=mix(col,vec3(.42,.20,.18),q*.45); } if(uMark.z>3.5&&h.x>-.02){ float q=smoothstep(-.09,-.105,h.y)*smoothstep(-.17,-.15,h.y)*smoothstep(.42,.60,s1.r); col=mix(col,uSkin*vec3(1.05,.72,.68),q*.7); gH+=q*(s1.b-.5)*.0016; gRough-=q*.12; }
      // lips and mouth
      float mu=hx/mw,m2=max(0.,1.-mu*mu); float cen=my+.0005*cos(hx*260.)-.0010*mu*mu; float yT=cen+(.0045+.0040*uMouth.z)*pow(m2,.75)*(1.-.24*exp(-pow(hx/.0042,2.))),yB=cen-(.0052+.0050*uMouth.z)*pow(m2,.6); float lp=smoothstep(-.0007,.0007,min(yT-h.y,h.y-yB))*step(mu,1.)*step(.05,f); vec3 lc=uSkin*mix(vec3(.86,.60,.56),vec3(.80,.66,.62),step(lum,.10)); if(uFeat.z>1.5||uMark.w<.8) lc*=vec3(.96,.80,.80); lc=mix(lc,vec3(dot(lc,vec3(.33)))*vec3(.95,.92,1.),pale*.7); lc*=h.y>cen?.86:1.02; float lw2=texture2D(uN,vec2(h.x*22.,h.y*3.)).g; col=mix(col,lc*(.88+.24*lw2),lp*.82); gRough=mix(gRough,.40,lp); gH+=lp*lw2*.0002;
      float line=smoothstep(.0009,.0,abs(h.y-cen))*step(mu,1.06)*step(.05,f); col*=1.-.72*line*(1.-uFx.w*.5);
      if(uFx.w>.02&&abs(h.y-my)<.012&&vJ>.2&&vJ<.8&&mu<1.1&&vK<1.2){ float wd2=.30*sqrt(m2)+.001; float q=smoothstep(.5-wd2,.5-wd2*.75,vJ)*smoothstep(.5+wd2,.5+wd2*.75,vJ); vec3 mc=vec3(.075,.016,.015); float th=vJ; if(th<.30+.09/max(uFx.w,.3)) { float tt=abs(fract(h.x/.0085)-.5); mc=vec3(.50,.45,.36)*(1.-.5*smoothstep(.38,.5,tt))*(1.-.6*mu); } else if(th>.60) mc=vec3(.24,.06,.055); col=mix(col,mc,q); gRough=.25; gAO*=mix(1.,.6,q); gSkin=1.-q; }
      col*=1.-.75*smoothstep(.0036,.0012,length(vec2(hx-.0066,(f-uFeat.y)*.62)))*step(.7,-vRN.y)*step(h.y,-.040); // nostril
      // eye: lids are painted so they can close; the ball under them has its own normal
      vec3 E=vec3(ex,0.,uEye.y); vec2 d=vec2(hx-ex,h.y); d.y-=d.x*uEye.w; float hw=uFace.w,u=clamp(d.x/hw,-1.2,1.2),op=uEye.z*(1.-uEx.z*.42+uEx.x*.22)*(1.-uFx.x); float yu=mix(-.0043,.0043,op)*pow(max(0.,1.-pow(abs(u+.10*(1.-u*u)),2.2)),.72),yl=-.0044*pow(max(0.,1.-u*u),.85); if(op<.02) yu=yl; float inE=step(.04,f)*step(abs(u),1.); float a=min(yu-d.y,d.y-yl); float aa=fwidth(d.y)*.7+.00012; float eye=inE*smoothstep(-aa,aa,a)*step(.02,op); 
      float eg=smoothstep(1.12,.80,abs(u))*step(.04,f),up=d.y-yu; float cy2=.0036-.0020*uFace.z-.0008*u*u; float crs=eg*smoothstep(.0011,.0,abs(up-cy2))*(.45+.25*old); col*=1.-crs*.62; gH-=crs*.0005; // the fold above, and the rounded rim of each lid
      gH+=eg*(smoothstep(.0022,.0004,abs(up-.0012))*.00045+smoothstep(.0020,.0003,abs(yl-d.y-.0011))*.00035); col*=1.-eg*.20*smoothstep(.0032,.0,max(0.,yl-d.y))*step(d.y,yl); col*=1.-eg*(.16+.12*max(0.,uFace.z))*smoothstep(cy2+.007,cy2,up)*step(cy2,up);
      float lash=eg*smoothstep(1.02,.93,abs(u))*(smoothstep((uMark.w<.8?.00125:.00080)+aa,.0,abs(up-(uMark.w<.8?.0003:.0001)))*(uMark.w<.8?1.:.84)+smoothstep(.0005+aa,.0,abs(d.y-yl+.0002))*.22);
      if(abs(d.x)<.03&&f>.04){ col*=1.-.14*smoothstep(.012,.002,abs(d.y-.003))*smoothstep(.022,.008,abs(d.x)); }
      if(eye>.01){ float sg=h.x<0.?-1.:1.; vec3 q=vec3((hx-ex),h.y,h.z+uEye.y); vec3 n=normalize(vec3(d.x,h.y,-sqrt(max(1e-6,.0125*.0125-dot(d,d))))); vec2 g=vec2(uFx.y*sg,uFx.z)*.0125; vec2 r=n.xy*.0125-g; float rr=length(r); vec3 scl=vec3(.40,.352,.318)*(.88+.12*s1.r); scl=mix(scl,vec3(.30,.155,.13),smoothstep(.45,1.,abs(u))*.70+.10*s1.b); float fib=texture2D(uN,vec2(atan(r.y,r.x)*.6,rr*30.)).g; vec3 ir=uIris*(.55+.95*fib)*mix(1.25,.6,smoothstep(.003,.0058,rr)); ir*=1.-.75*smoothstep(.0049,.0060,rr); float pu=.0021+.0006*uEx.x; ir=mix(vec3(.004),ir,smoothstep(pu-.0003-aa,pu+.0003+aa,rr)); vec3 ec=mix(ir,scl,smoothstep(.0057-aa,.0062+aa,rr)); ec*=mix(.22,1.,smoothstep(-.0004,.0042,yu-d.y))*mix(.62,1.,smoothstep(1.,.55,abs(u))); ec=mix(uSkin*vec3(.86,.60,.55)*.9,ec,smoothstep(.0004,.0010,d.y-yl)); col=mix(col,ec,eye); gRough=mix(gRough,.09,eye); gGloss=eye; gSkin*=1.-eye; gH*=1.-eye; gEye=eye; n.x*=sg; gEN=uHM*n; gAO=mix(gAO,1.,eye*.8); }
      col=mix(col,col*.10,min(1.,lash)*.88*(1.-eye*.3)); 
    } else { float kn=vK>1.5?smoothstep(.55,.95,vA.y):0.; if(vK>1.5){ // hands
        float u=vA.x; col*=mix(vec3(1.),red,.30+.35*smoothstep(.75,1.,u)); float jt=smoothstep(.035,.0,abs(u-.36))+smoothstep(.030,.0,abs(u-.62)); jt*=step(.12,u); col*=1.-.20*jt*(.6+.6*s1.g)*(.4+.6*vA.y); gH-=jt*s2.g*.0005; float pal=smoothstep(.40,.15,vA.y); col=mix(col,mix(col*1.12,uSkin*.75+vec3(.17,.105,.085),step(lum,.16)*.8),pal*.65); float nl=smoothstep(.865,.885,u)*smoothstep(1.0,.985,u)*smoothstep(.80,.90,vA.y); col=mix(col,mix(uSkin,vec3(.62,.44,.39),.5),nl*.75); gRough=mix(gRough,.33,nl); gH+=nl*.0003; float tn=(u<.1)?smoothstep(.55,.8,texture2D(uN,vec2(p.z*16.,p.y*2.)).r)*smoothstep(.6,.9,vA.y):0.; gH+=tn*.0006; }
      if(skin>.5){ gH+=(texture2D(uN,vec2(cu.x*2.,cu.y*1.)).r-.5)*.0012; }
      if(uMark.z>4.5&&arm&&p.x>0.){} }
    col=mix(col,vec3(dot(col,vec3(.33,.5,.17)))*vec3(1.04,1.,1.),pale*.55); col*=mix(1.,.82,uCond.z*.3);
  }
  if(vK>2.5&&vK<3.5){ // boots
    vec2 fz=vec2(p.z,p.y); vec4 b1=texture2D(uN,fz*9.); col=uBootC*(.72+.5*b1.r); gRough=.62; gH=b1.b*.0010+nB.g*.0002; float so=smoothstep(.027,.0245,p.y); float lug=step(.45,fract(p.z/.016+step(.0,p.x)*.5)); col=mix(col,vec3(.022,.021,.020)*(.8+.5*nB.g)*(p.y<.010?mix(.5,1.,lug):1.),so); gRough=mix(gRough,.92,so); col*=1.-.55*smoothstep(.0018,.0,abs(p.y-.029)); float tx=.057*H,lx=abs(ax-tx-.002); float lz=smoothstep(.024,.021,lx)*step(p.z,.0)*step(.055,p.y); if(lz>.5&&vRN.z<.2){ col=uBootC*.45; float ly=mod(p.y+p.z*.35,.017); float lc2=smoothstep(.0030,.0016,abs(ly-.0085+lx*.12)); col=mix(col,vec3(.12,.105,.08)*(.7+nB.g*.6),lc2); gH+=lc2*.0022; float ey=length(vec2(lx-.0195,ly-.0085)); if(ey<.0032){ col=vec3(.25,.23,.19); gRough=.35; } } float tcp=smoothstep(.0014,.0,abs(p.z+.150-.4*(ax-tx)*(ax-tx)*10.)); col*=1.-.5*tcp*(1.-so); float cf2=smoothstep(.0,.006,p.y-.158*H/1.75); col*=1.-.4*cf2; cloth=.6; }
  // mud and wet from below, blood and wounds
  float mud=smoothstep(uCond.w,uCond.w-.22,p.y+(nA.r-.5)*.25)*smoothstep(.25,.7,nA.b*.5+nB.r*.5+.15); col=mix(col,vec3(.085,.060,.038)*(.7+.5*nB.r),mud*.75*(1.-gEye)); float dz=uCond.z*smoothstep(.45,.8,nA.r*.6+nB.b*.4); col=mix(col,vec3(.10,.075,.05),dz*.55*(1.-gEye)); gRough=mix(gRough,.95,mud*.6);
  float wt=uCond.y*(1.-gEye); col*=1.-.38*wt*cloth; gRough=mix(gRough,cloth>.5?.45:.30,wt); gGloss=max(gGloss,wt*(cloth>.5?.18:.35));
  float bl=0.,bage=0.,flesh=0.,fl2=0.,wrap=0.,seep=0.; vec3 brC=vec3(1.);
  for(int i=0;i<${MAXW};i++){ if(i>=uWn) break; vec3 d=p-uW[i].xyz; float R=uW[i].w; float reach=max(R*3.4,uWd[i].w)+.03; bool bnd=uWk[i].x>9.5; if(bnd) reach=max(reach,.19); if(dot(d,d)>reach*reach) continue; float kind=bnd?uWk[i].x-10.:uWk[i].x,sev=uWk[i].y,run=uWk[i].z,ag=uWk[i].w; vec3 dir=uWd[i].xyz; float L=length(d);
    float t=dot(d,grav); vec3 lt=d-grav*t; float l=length(lt); float nz=nA.r*.55+nB.r*.45; if(bnd&&vK<3.5){ float w=.040+.010*sev; float band=smoothstep(w,w-.003,abs(t+.006*sin(l*40.)))*step(L,.19)*step(-.0004,p.x*uW[i].x*step(p.y,uGeo.z)); wrap=max(wrap,band); seep=max(seep,smoothstep(.045,.012,L*(.7+.6*nz))*sev); if(band>.5){ gH+=.0022*band+.00035*sin((t+l*.12)*700.); continue; } }
    if(kind<2.5||kind>3.5){ float r=L*(.72+.62*nz); float soak=smoothstep(R,R*.66,r); float cd=dot(lt,normalize(vec3(-grav.y,grav.x,.001)))+lt.z; float st=texture2D(uN,vec2(cd*9.+float(i)*.37,t*.55+.1*float(i))).r; float len=run*(.35+1.1*st); float drip=smoothstep(R*1.15+.004,R*.5,l)*smoothstep(.40,.56,st+.12*(1.-t/max(len,.001)))*smoothstep(len,len*.82,t)*step(0.,t); float spat=smoothstep(.79,.83,texture2D(uN,p.xy*6.+p.z*3.+float(i)*.2).g*.6+nB.r*.45-L/reach*.35)*.9*step(.2,sev); float v=max(soak,max(drip,spat)); if(v>bl){ bl=v; bage=ag; } }
    float al=dot(d,dir),ac=length(d-dir*al);
    if(kind<.5){ float hl=uWd[i].w*.5,q=al/hl; if(abs(q)<1.15){ float wd=(.0018+.0058*sev)*sqrt(max(0.,1.-q*q))*(.75+.6*nB.r); float g=smoothstep(wd+.0008,wd-.0008,ac); float lip=smoothstep(wd+.0075,wd+.001,ac)*step(abs(q),1.); fl2=max(fl2,lip*(1.-g)); flesh=max(flesh,g); gH-=g*.0045*sev+0.; gH+=lip*.0012; brC=mix(brC,vec3(.55,.10,.085)*(.6+.9*nB.g),g*.6); } }
    else if(kind<1.5){ float wd=.0035+.0050*sev; float g=smoothstep(wd,wd*.7,ac*(.8+.4*nB.r)); fl2=max(fl2,smoothstep(wd*2.2,wd,ac)*(1.-g)); flesh=max(flesh,g); gH-=g*.004; }
    else if(kind<2.5){ // bite: two arcs of punctures
      float ar=atan(ac,al); float rg=.022+.012*sev; float hole=smoothstep(.0035+.003*sev,.0018,abs(L-rg))*smoothstep(.30,.75,sin(ar*9.)*.5+.5+nB.r*.3); flesh=max(flesh,hole); fl2=max(fl2,smoothstep(rg*1.4,rg*.6,L)*.6); gH-=hole*.003; }
    else if(kind<3.5){ float br=smoothstep(R*1.25,R*.25,L*(.7+.6*nz)); if(cloth<.3){ vec3 bc=mix(vec3(.62,.34,.44),vec3(.36,.16,.30),br); col=mix(col,col*bc*1.25,br*(.35+.6*sev)); float gz=smoothstep(.62,.72,texture2D(uN,cu*vec2(4.,22.)).r)*br*sev; col=mix(col,vec3(.24,.03,.025),gz*.7); } else col*=1.-.3*br; }
    else { float ch=smoothstep(R*1.3,R*.5,L*(.6+.8*nz)); col=mix(col,mix(vec3(.02,.017,.015),vec3(.30,.05,.035),smoothstep(.45,.62,nB.r)*(1.-cloth)),ch*.92); gRough=mix(gRough,.7,ch); gH+=ch*nB.b*.003; bl*=1.-ch; } }
  if(wrap>0.){ vec3 gz=vec3(.60,.565,.49)*(.78+.3*nB.g+.12*nA.r); gz=mix(gz,vec3(.27,.012,.010),seep*.85); col=mix(col,gz,wrap); gRough=mix(gRough,.95,wrap); gSkin*=1.-wrap; cloth=max(cloth,wrap); gGloss*=1.-wrap; }
  bl*=1.-wrap; flesh*=1.-wrap; fl2*=1.-wrap; bl*=1.-gEye*.8; float thick=smoothstep(.55,1.,bl)*(.55+.45*nA.r); vec3 bc=bloodCol(bage,thick)*(.70+.55*nB.r); if(cloth>.5) bc=mix(bc,bc*col*3.2,.25)*.72; col=mix(col,bc,smoothstep(.12,.72,bl)*.95); gRough=mix(gRough,mix(cloth>.5?.42:.20,.75,bage),bl); gGloss=max(gGloss,bl*(1.-bage)*(cloth>.5?.35:.8)); gSkin*=1.-bl*.7; gH+=bl*(1.-cloth)*.0005;
  if(fl2>0.){ col=mix(col,cloth>.5?col*.45:mix(uSkin*vec3(1.05,.62,.55),vec3(.33,.03,.025),.45),fl2*.8); } if(flesh>0.){ col=mix(col,mix(vec3(.12,.006,.006),brC,.16*step(brC.y,.99)),flesh); gRough=mix(gRough,.16,flesh); gGloss=max(gGloss,flesh*.55); gAO*=1.-.35*flesh; }
  diffuseColor.rgb=col; }`;
const FN = `#include <normal_fragment_maps>
{ float dst=length(vViewPosition); normal=bumpN(-vViewPosition,normal,gH*smoothstep(9.,2.,dst)); if(gEye>.01) normal=normalize(mix(normal,(viewMatrix*vec4(gEN,0.)).xyz,gEye)); }`;
const FA = `reflectedLight.indirectDiffuse*=gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.55); reflectedLight.directSpecular*=gAO*mix(1.,.55,gSkin); reflectedLight.indirectSpecular*=gAO;` + WET;

const col = h => new THREE.Color(h);
const TOP = { tee: 1, henley: 2, shirt: 3, flannel: 4, sweater: 5, hoodie: 6, rashguard: 7 }, LAY = { vest: 1, cardigan: 2, jacket: 3, shell: 4, coat: 5 }, SCAR = { 'scar-brow': 1, 'scar-chin': 2, 'frostbite-cheek': 3, 'burn-neck': 4 };
const std = (key, extra) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, ...extra }); m.customProgramCacheKey = () => key; return m; };
export function bodyMaterial(S) {
  const { P, F, O, hs } = S, V4 = (...a) => new THREE.Vector4(...a), old = Math.min(1, Math.max(.04, (P.age - 32) / 30 + P.K.ag * .25)), hc = col(P.hair.color), has = P.hair.style !== 'shaved', buzz = ['shaved', 'cropped', 'fade', 'undercut'].includes(P.hair.style);
  const u = { uN: { value: noiseTex() }, uDig: { value: digits() }, uHead: { value: V4(...O, hs) }, uMouth: { value: V4(F.my, F.mw, F.lips, { stubble: 1, full: 2, short: 2, goatee: 2 }[P.beard] || 0) }, uFx: { value: V4(0, 0, 0, 0) }, uEx: { value: V4(0, 0, 0, old) },
    uGeo: { value: V4(S.hem, S.sleeveEnd, S.hp[1], S.H) }, uSh: { value: V4(S.sh[0], S.sh[1], S.ad[0], S.ad[1]) }, uSt: { value: V4(TOP[P.top] || 2, LAY[P.layer] || 0, S.open, S.layerSleeve ? 1 : 0) }, uEye: { value: V4(F.ex, F.ez, F.eo, F.tilt) }, uFeat: { value: V4(buzz ? .35 : 1, .0915 + P.K.np * .002, P.top === 'rashguard' ? 0 : P.f ? 2 : 1, (P.brow - .5) * .002 + (P.f ? .0012 : 0)) },
    uTopC: { value: col(P.topColor) }, uLayC: { value: col(P.layerColor) }, uLegC: { value: col(P.legs) }, uBootC: { value: col(P.boots) }, uSkin: { value: col(P.skin) }, uHairC: { value: hc }, uIris: { value: col(P.eyes) },
    uW: { value: Array.from({ length: MAXW }, () => V4()) }, uWd: { value: Array.from({ length: MAXW }, () => V4()) }, uWk: { value: Array.from({ length: MAXW }, () => V4()) }, uWn: { value: 0 }, uCond: { value: V4(0, 0, 0, -.3) }, uMark: { value: V4(P.marks.includes('freckles') ? 1 : 0, P.marks.includes('sunburn') ? .9 : P.marks.includes('weathered') ? .4 : 0, SCAR[P.marks.find(m => SCAR[m])] || 0, P.f ? .72 : .85) }, uHM: { value: new THREE.Matrix3() }, uNum: { value: P.number || 0 }, uFace: { value: V4((P.f ? .0031 : .0044) * (1 + P.K.bt * .42), P.K.ba, P.K.hd, .0141 + P.K.es * .0008) } }; void has;
  const m = std('st-body', {}); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VP).replace('#include <begin_vertex>', VB);
    s.fragmentShader = wrap(s.fragmentShader.replace('#include <common>', '#include <common>' + FP).replace('#include <color_fragment>', FC).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', FN).replace('#include <aomap_fragment>', FA)); };
  return m;
}
export function hairMaterial(S, body) {
  const { P } = S, st = P.hair.style, u = { uN: { value: noiseTex() }, uHairC: { value: col(P.hair.color) }, uCurl: { value: { curly: 1, 'locs-short': .3, wavy: .4, fade: .8 }[st] || .05 }, uGrey: { value: P.age > 44 ? .16 : .04 }, uHatC: { value: col(P.layerColor) }, uCond: body.userData.u.uCond, uSoak: { value: 0 } };
  const m = std('st-hair', { side: THREE.DoubleSide, alphaToCoverage: true }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; attribute vec2 aT; varying vec4 vA; varying vec2 vT; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aR; vT=aT; vP=position;');
    s.fragmentShader = wrap(s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vA; varying vec2 vT; varying vec3 vP; uniform sampler2D uN; uniform vec3 uHairC,uHatC; uniform float uCurl,uGrey,uSoak; uniform vec4 uCond; float gRough=.6,gGloss=0.,gAO=1.,gSkin=0.,gH=0.; ${PARS}`)
      .replace('#include <color_fragment>', `{ float k=vA.w*255./32.; vec2 w=vT; float wv=(texture2D(uN,vT*vec2(5.,4.)).r-.5); w.x+=wv*(.010+uCurl*.05); w.y+=wv*uCurl*.03; vec4 a=texture2D(uN,vec2(w.x*9.,w.y*mix(1.1,7.,uCurl))),b=texture2D(uN,vec2(w.x*23.,w.y*mix(1.6,14.,uCurl))+.3); vec3 col; float al=1.;
        if(k<1.5){ float s=a.g*.45+b.g*.35+a.r*.30; if(k<.1&&!gl_FrontFacing) discard; if(k<.9){ float dst=length(vViewPosition),lim=mix(.18,mix(.62,.46,uCurl),vA.x*vA.x)+(1.-vA.y)*.62; lim=mix(lim,min(lim,.45),smoothstep(3.,9.,dst)*.7); float w2=max(fwidth(s)*.9,.05); al=smoothstep(lim-w2,lim+w2,s); if(al<.12) discard; } col=uHairC*(.38+1.05*s); col=mix(col,vec3(.55,.53,.50)*(.5+s*.6),step(1.-uGrey,b.g*.72+.18)*.7); gAO=mix(.35,1.,vA.z)*mix(.55,1.,smoothstep(.25,.75,s)); gH=s*.0016; gRough=.50; gGloss=.12*s; }
        else { bool knit=k<2.3; float rb=sin(vT.x*(knit?800.:0.)); col=uHatC*(.8+.3*a.r)*(.85+.15*rb)*mix(.6,1.,vA.z); gH=rb*.0008+(knit?0.:(b.a-.5)*.0002); gRough=.95; if(knit&&vA.x>.72) col*=.9+.2*step(.75,vA.x); }
        col*=1.-.4*uCond.y; gRough=mix(gRough,.3,uCond.y*.6); float bl=smoothstep(.62-uSoak*.5,.72-uSoak*.5,texture2D(uN,vP.xy*3.+vP.z).r)*step(.01,uSoak); col=mix(col,bloodCol(.2,.7),bl*.9); gRough=mix(gRough,.25,bl); diffuseColor.rgb=col; diffuseColor.a=al; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(-vViewPosition,normal,gH*smoothstep(8.,1.5,length(vViewPosition)));').replace('#include <aomap_fragment>', FA)); };
  return m;
}
