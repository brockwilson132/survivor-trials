// The people shaders: clothes, and the frame that skin, eyes and wounds (look-skin.js) sit in. Used by bodies-shade.js and the player's hands.
//   bodyUniforms(S)       extra uniforms. uLk: x sweat 0..1. uJo: elbow along the arm, knee height, armpit x and y
//   BODY_VP, BODY_VB      vertex: how far elbows and knees are bent
//   BODY_FP, bodyColor(n) fragment. At most four reads a pixel from one shared array: two plain noises, one weave or pores, one folds, hair or creases
//   SKIN_NORMAL, SKIN_LATE, light()  bumps, sheen, and light that wraps round skin, glows through ears and shines in two parts
//   hairHooks(m, u)       hair cards; handHooks(m, U) the player's own hands and sleeves
import * as THREE from 'three';
import { surfaces, SURF_PARS, LAYER as L, TILE, quality } from './look-props.js';
import { skin, WOUNDS, tone } from './look-skin.js';
import { FOLK_VARS, FOLK_READ, FOLK_CLOTH, FOLK_SKIN, FOLK_BOOT } from './folk-shade.js';
const LOW = quality() === 'low';
export const skinColor = hex => { const c = new THREE.Color(hex), t = tone([c.r, c.g, c.b]); return c.setRGB(...t, THREE.LinearSRGBColorSpace); };
export const bodyUniforms = S => ({ uS: { value: surfaces() }, uLk: { value: new THREE.Vector4(0, 0, 0, 0) }, uJo: { value: new THREE.Vector4(S.ul, S.kn[1], S.sh[0] + S.ad[0] * .06, S.sh[1] - .115) } });
export const BODY_VP = '\nvarying vec2 vBd;';
export const BODY_VB = `
vBd=vec2(0.);
#if defined(USE_SKINNING)&&!defined(LOW)
{ int r=position.x>0.?1:0,w=textureSize(boneTexture,0).x; ivec4 b=(r==1?ivec4(13,14,23,24):ivec4(6,7,19,20))*4+1; vec3 a=texelFetch(boneTexture,ivec2(b.x%w,b.x/w),0).xyz,c=texelFetch(boneTexture,ivec2(b.y%w,b.y/w),0).xyz,d=texelFetch(boneTexture,ivec2(b.z%w,b.z/w),0).xyz,e=texelFetch(boneTexture,ivec2(b.w%w,b.w/w),0).xyz; vBd=vec2(1.-dot(a,c),1.-dot(d,e)); }
#endif`;
export const BODY_FP = `
varying vec2 vBd; uniform vec4 uLk,uJo; vec2 gS=vec2(0.),gDA,gDB; float gThin=0.,gFuzz=0.; vec4 gN=vec4(.5); ${SURF_PARS}
float stitch(float d,float t){ return smoothstep(.0010,.0004,abs(d))*step(.32,fract(t*230.)); }`;
// ---------------------------------------------------------------- clothes. cu is metres on the cloth: across, then along the limb
const CLOTH = `
    cloth=1.; float top=uSt.x,lay=uSt.y,H=uGeo.w; bool isLay=false,legs=false; float edge=0.,thread=0.; int wl=${L.twill}; float wk=1.,wa=1.,fold=1.;
    if(vK>3.5){ isLay=vA.x>.5; edge=smoothstep(.12,.0,abs(vA.y-.38))*.25; thread=stitch(abs(vA.y-.38)*.06-.004,p.x+p.z); }
    else if(arm){ isLay=uSt.w>.5; float ce=uGeo.y-armS; edge=smoothstep(.007,.0,ce); if(uGeo.y>.3){ edge=max(edge,smoothstep(.0012,.0,abs(ce-.030))*.8); thread=max(stitch(ce-.027,cu.x),stitch(ce-.004,cu.x)); } }
    else if(p.y<uGeo.x){ legs=true; edge=smoothstep(.014,.0,uGeo.x-p.y)*1.3; }
    else { float hm=p.y-uGeo.x; edge=smoothstep(.006,.0,hm)+smoothstep(.0012,.0,abs(hm-.022))*.7; thread=stitch(hm-.019,cu.x); if(lay>.5){ float hw=uSt.z*(.55+.9*smoothstep(.60*H,.84*H,p.y)); isLay=!(uSt.z>0.&&vRN.z<.35&&p.z<.01&&ax<hw+.002*sin(p.y*40.)); edge=max(edge*(isLay?1.:0.),smoothstep(.006,.0,abs(ax-hw))*step(p.z,.01)*step(vRN.z,.35)); if(!isLay) gAO*=mix(.40,1.,smoothstep(.0,.034,hw-ax)); else if(p.z<0.){ edge=max(edge,smoothstep(.0012,.0,abs(ax-hw-.020))*.7); thread=max(thread,max(stitch(ax-hw-.017,p.y),stitch(ax-hw-.023,p.y))); } } }
    vec3 c; float bump=0.; gRough=.92; float worn=0.;
    if(legs){ c=uLegC; wl=${L.twill}; float sx=abs(ax-.057*H); // work trousers: side seams, thigh pocket, worn knees
      if(p.y<uGeo.z-.02){ float dz=p.z-.004,sm=smoothstep(.0016,.0,abs(dz))*step(.04,an.x); edge=max(edge,sm*.9); bump-=sm*.0006; thread=max(thread,stitch(abs(dz)-.005,p.y)*step(.04,an.x)); }
      vec2 pk=vec2(p.z+.004,p.y-.385*H); float pd=max(abs(pk.x)-.062,abs(pk.y)-.058); if(an.x>.45&&ax>.057*H&&uFeat.z>.5){ c*=1.-.45*smoothstep(.0022,.0,abs(pd)); bump+=.0018*smoothstep(.002,-.002,pd)+.0012*smoothstep(.002,-.002,max(pd,-(pk.y-.026))); thread=max(thread,max(stitch(pd+.004,pk.x+pk.y),stitch(pd+.009,pk.x+pk.y))); gAO*=1.-.35*smoothstep(.012,.0,pd)*step(0.,pd); }
      worn=exp(-pow((p.y-uJo.y)/.06,2.))*smoothstep(.02,-.05,p.z); float fly=smoothstep(.0012,.0,ax)*step(p.z,0.)*step(uGeo.z-.05,p.y); c*=1.-.5*fly; thread=max(thread,stitch(ax-.016,p.y)*step(p.z,0.)*step(uGeo.z-.05,p.y)*step(p.x,0.));
      float bt=smoothstep(.002,.0,abs(p.y-.540*H)-.017); if(bt>0.){ c=mix(c,vec3(.050,.033,.022),bt); bump+=.0018*bt; gRough=.55; wl=${L.leather}; fold=.15; thread*=1.-bt; thread=max(thread,stitch(abs(p.y-.540*H)-.013,ax)*.6); if(ax<.022&&p.z<0.&&max(ax-.022,abs(p.y-.540*H)-.017)>-.006){ c=vec3(.27,.25,.21)*(.8+.4*nB.g); gRough=.30; wa=0.; gGloss=.5; } }
      fold*=.9+.7*exp(-pow((p.y-.06*H)/.05,2.))+.5*exp(-pow((p.y-.44*H)/.05,2.)); }
    else { vec3 b=isLay?uLayC:uTopC; c=b; float t=isLay?lay+20.:top;
      if(t<1.5){ wl=${L.jersey}; }
      else if(t<2.5){ wl=${L.jersey}; float ph=smoothstep(.013,.0115,ax)*step(p.z,0.)*step(.745*H,p.y); c*=1.-.25*ph*step(.0105,ax); float bn=length(vec2(ax,mod(p.y,.034)-.017)); if(p.z<0.&&p.y>.745*H&&bn<.0048){ c=b*.35+.05; bump+=.0012; gRough=.35; wa=0.; } }
      else if(t<4.5){ wl=t>3.5?${L.twill}:${L.plain}; if(t>3.5){ gFuzz=.6; vec2 q=cu; float a1=smoothstep(.35,.45,abs(fract(q.x/.062)-.5)),a2=smoothstep(.35,.45,abs(fract(q.y/.062)-.5)),t1=smoothstep(.03,.015,abs(fract(q.x/.062+.5)-.5)),t2=smoothstep(.03,.015,abs(fract(q.y/.062+.5)-.5)); float tw=.5+.5*sin((cu.x+cu.y)*2600.); c*=mix(1.,.30,clamp(a1*(.35+.3*tw)+a2*(.65-.3*tw),0.,1.)); c=mix(c,b*1.4+.07,(t1+t2)*.40); }
        float pl=step(p.z,0.)*step(ax,.017); if(p.y>uGeo.x&&!arm){ c*=1.-.35*pl*smoothstep(.0020,.0,abs(ax-.016)); thread=max(thread,pl*stitch(ax-.012,p.y)); float bn=length(vec2(ax,mod(p.y,.085)-.04)); if(p.z<0.&&bn<.0052&&vK<.5){ c=(b*.5+.20)*(1.-.5*smoothstep(.0009,.0005,abs(length(vec2(ax-.0012,mod(p.y,.085)-.04))-.0006))); bump+=.0010; gRough=.30; wa=0.; gGloss=.4; } vec2 cp=vec2(ax-.075,p.y-.735*H); float cd=max(abs(cp.x)-.045,abs(cp.y)-.052); if(p.z<0.&&uSt.y<.5){ c*=1.-.32*smoothstep(.0018,.0,abs(cd)); bump+=.0009*smoothstep(.002,-.002,cd); thread=max(thread,stitch(cd+.004,cp.x+cp.y)); } } }
      else if(t<5.5){ wl=${L.rib}; gFuzz=1.; fold=.7; }
      else if(t<6.5){ wl=${L.jersey}; gFuzz=.7; float pq=max(ax-.13+(p.y-.56*H)*.5,abs(p.y-.555*H)-.075); if(p.z<0.&&vK<.5&&!arm){ c*=1.-.45*smoothstep(.003,.0,abs(pq)); bump+=.002*smoothstep(.002,-.002,pq); thread=max(thread,stitch(pq+.005,p.y+ax)); } float cd=abs(ax-.035-.002*sin(p.y*70.))-.0024; if(p.z<0.&&p.y>.72*H&&p.y<.82*H&&cd<=0.){ c=vec3(.42,.40,.36)*(.6+.4*sin(p.y*1500.+ax*900.)); bump+=.002; thread=0.; } }
      else if(t<7.5){ wl=${L.jersey}; wa=.8; gRough=.84; fold=.85; float sm=abs(ax-.10-.05*sin(p.y*6.)); c=mix(c,b*1.9+.03,smoothstep(.0010,.0,sm)*.5*step(vK,.5)); }
      else { bool ve=lay<1.5,ca=lay>1.5&&lay<2.5,sh=lay>3.5&&lay<4.5; wl=ca?${L.rib}:ve||sh?${L.plain}:${L.twill}; gRough=(sh?.80:ve?.84:.93)+(nA.r-.5)*.16+(nB.b-.5)*.10; gFuzz=ca?1.:0.; fold=sh?1.35:ve?.5:lay>4.5?1.1:1.;
        if(ve){ float q=abs(fract(p.y/.062)-.5)*2.; if(vK<.5){ bump+=.0050*sqrt(1.-q*q*.98); c*=1.-.40*smoothstep(.86,1.,q); gAO*=1.-.35*smoothstep(.70,1.,q); thread=max(thread,smoothstep(.955,.985,q)*step(.32,fract(cu.x*230.))*.6); gS.x+=sin(cu.x*190.+nA.r*9.)*smoothstep(.45,1.,q)*.30; } } // stitched channels pucker
        else if(!ca&&p.y>uGeo.x&&!arm&&vK<.5){ vec2 cp=vec2(ax-.105,p.y-.735*H),lp=vec2(ax-.115,p.y-.565*H); float cd=min(max(abs(cp.x)-.040,abs(cp.y)-.050),max(abs(lp.x)-.055,abs(lp.y)-.065)); if(p.z<.01&&vRN.z<.3){ c*=1.-.40*smoothstep(.0020,.0,abs(cd)); bump+=.0016*smoothstep(.002,-.002,cd); thread=max(thread,max(stitch(cd+.004,p.x+p.y),stitch(cd+.009,p.x+p.y))); gAO*=1.-.3*smoothstep(.010,.0,cd)*step(0.,cd); } float yk=p.y-.785*H; c*=1.-.35*smoothstep(.0014,.0,abs(yk)); thread=max(thread,stitch(yk+.005,p.x)); } }
      if(arm) worn=exp(-pow((armS-uJo.x)/.06,2.))*smoothstep(-.02,.03,p.z);
      // The uniform: dark shoulders, a seam under them and an arm band in the trim color (small, so that people can still hide), and how the outer cloth takes the light
      if(isLay||lay<.5){ if(uKit.x>.5&&vK<.5){ float yk=p.y-.785*H,bs=arm?abs(armS-.115)-.013:1.; c*=mix(1.,.58,smoothstep(-.0006,.0006,yk)); float tr=max(smoothstep(.0006,-.0006,abs(yk+.005)-.005)*step(.5,bs),smoothstep(.0006,-.0006,bs)); c=mix(c,uTrimC,tr); thread=max(thread,max(stitch(yk-.004,p.x+p.z),stitch(bs+.003,p.z+p.x))); }
        gRough+=uKit.y; gGloss=max(gGloss,uKit.z); gFuzz=max(gFuzz,uKit.w); } }
    { float thr=uSt.y>.5&&uSt.y<1.5?.16:.42; if(vK<.5&&p.y>uGeo.x){ float sq=abs(vA.x-thr); bump*=smoothstep(.0,.035,sq); edge=max(edge,smoothstep(.014,.002,sq)*.6); thread=max(thread,smoothstep(.016,.020,sq)*smoothstep(.030,.024,sq)*step(.32,fract((p.y+p.z)*230.))*.8); } }
    vec4 D=surf(cu,wl,px); float df=smoothstep(4.5,.7,dist)*wa; gS+=(D.xy*2.-1.)*df*.85; float tn=mix(.5,D.w,.30+.70*df)*wa+.5*(1.-wa); c*=(.50+.88*tn)*(.84+.30*nA.r)*mix(1.,.72+.36*D.z,df); gRough+=(.5-D.w)*.12*df;
    if(vK<.5&&!legs&&!arm&&p.y>.79*H){ float in_=smoothstep(.092,.070,length(vec2(p.x,p.z-.012))); c*=1.-.75*in_; gAO*=1.-.75*in_; } // down inside the collar no sun gets in
    // folds: loose ones everywhere, tight ones packed into the crook of a bent joint
    // Where the number sits: across the back, small on the left of the chest and on the outside of each sleeve. It takes the place of the fold read there.
    vec2 nq=vec2(-1.); float nw=.17,mk=0.; if(vK<.5&&!legs){ if(arm){ if((isLay||lay<.5)&&vRN.x*sgx>.35){ nw=.060; mk=uPut.z; nq=vec2(.5-sgx*(p.z-.008)/nw,(.200-armS)/.052); } } else if(p.z>0.){ if(vRN.z>.3){ mk=uPut.y; nq=vec2(.5+p.x/nw,(p.y-.665*H)/.13); } } else if((isLay||lay<.5)&&vRN.z<-.2){ nw=.056; mk=uPut.x; nq=vec2(.5-(p.x+.105)/nw,(p.y-.735*H+.024)/.048); } }
    bool numb=mk!=0.&&nq.x>0.&&nq.x<1.&&nq.y>0.&&nq.y<1.;
#ifndef LOW
    if(!numb){ vec4 F=surf(cu*vec2(1.15,.50)+(isLay?.13:.0),${L.fold},px); float fs=fold*mix(1.,.55,smoothstep(1.5,6.,dist)); gS+=(F.xy*2.-1.)*fs*.72; c*=mix(1.,.84+.25*F.z,fs*.6); }
    float bend=arm?vBd.x:legs?vBd.y:0.; if(bend>.03&&vK<.5){ float q=arm?armS-uJo.x:p.y-uJo.y; float env=exp(-pow(q/(.035+.05*bend),2.))*min(1.,bend*1.3); float ph=q*(150.-55.*min(bend,1.))+(nA.r-.5)*7.+(nB.r-.5)*2.5+(arm?p.z:p.x)*22.; float sl=cos(ph)*.75+cos(ph*1.9+1.)*.30; gS.y-=sl*env*1.05; c*=1.-.15*env*(.5-.5*sin(ph)); gAO*=1.-.18*env*(.5-.5*sin(ph)); }
#endif
    c=mix(c,vec3(dot(c,vec3(.33)))*1.25+.012,worn*(.10+.45*nB.g)*.6+edge*smoothstep(.45,.75,nB.g)*.25); c*=1.-.42*edge; bump-=edge*.0010; c=mix(c,mix(c*1.7+.012,vec3(.30,.28,.24),.16),thread*.55*smoothstep(3.5,1.,dist)); bump+=thread*.00035; c=mix(c,c*vec3(.70,.62,.52),smoothstep(.55,.85,nA.b*.7+nB.b*.3)*.45); // old stains
    gAO*=1.-.45*exp(-dot(vec2(ax,p.y)-uJo.zw,vec2(ax,p.y)-uJo.zw)/.0022)*step(vK,.5); col=c; gH+=bump; gDA=cuv(dFdx(p)); gDB=cuv(dFdy(p));
    if(numb){ bool two=mk<0.; float dg=!two?mk:nq.x<.5?floor(uNum/10.):mod(uNum,10.),cx=two?(fract(nq.x*2.)-.5)*1.06+.5:nq.x; float m=textureLod(uDig,vec2((dg+clamp(cx,.03,.97))/16.,nq.y),log2(max(px*(two?128.:80.)/nw,1.))).r; m*=smoothstep(.10,.32,nB.r*.7+nA.r*.4+D.z*.25); col=mix(col,(two?uNumC:uBadgeC)*(.7+.4*D.z),m*.88); }`;
export const bodyColor = (N, photo = false, folk = false) => `
{ vec3 p=vR; float ax=abs(p.x),ao=vA.z,dist=length(vViewPosition); vec3 col=uSkin; float cloth=0.; float armS=(ax-uSh.x)*uSh.z+(p.y-uSh.y)*uSh.w; vec3 grav=vec3(0.,-1.,0.),an=abs(vRN);
  bool arm=${folk ? 'vA.x>.5' : 'vA.x>(uSt.y>.5&&uSt.y<1.5?.16:.42)'}&&vK<.5; if(arm) grav=vec3(sign(p.x)*uSh.z,uSh.w,0.); int cm=arm?(an.z>.6?2:3):an.z>an.x?0:1; float sgx=arm?sign(p.x):1.;
#define cuv(q) (cm==0?(q).xy:cm==1?(q).zy:vec2(cm==2?(q).x*sgx*uSh.w-(q).y*uSh.z:(q).z,(q).x*sgx*uSh.z+(q).y*uSh.w))
  vec2 cu=arm?cuv(p-vec3(sgx*uSh.x,uSh.y,0.)):cuv(p); float px=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))); gDA=cuv(dFdx(p)); gDB=cuv(dFdy(p));
  vec4 nA=surf(cu,0,px),nB=surf(cu*4.+.37,0,px*4.); gN=nB; gAO=mix(.30,1.,ao);${folk ? FOLK_READ : ''}
  ${WOUNDS(N)}
  bool bare=${folk ? 'false' : 'vK<.5&&arm&&armS>uGeo.y'};
  if(wrap>.5){ cloth=1.; vec4 D=surf(gauze*vec2(1.,1.3),${L.plain},px); float lap=fract(gauze.y/.021),ln=smoothstep(.0,.10,lap); gS=(D.xy*2.-1.)*.9; gS.y+=(1.-ln)*.8-.12; col=vec3(.41,.385,.33)*(.45+.55*D.z+.25*D.w)*(.80+.25*nA.r)*mix(.62,1.,ln); float sp=smoothstep(.15,.85,seep+(D.z-.5)*.35); col=mix(col,vec3(.20,.10,.05),smoothstep(.02,.35,seep)*(1.-sp)*.55); col=mix(col,mix(vec3(.21,.010,.008),vec3(.09,.008,.006),nB.r),sp*.9); gRough=mix(.95,.42,sp*.8); gGloss=sp*.15; gH+=.0022; gAO*=mix(.8,1.,ln); }
  else if(vK<.5&&!bare||vK>3.5){ ${folk ? FOLK_CLOTH.replace('TWILL', L.twill) : CLOTH}
    if(burnt>0.){ col=mix(col,vec3(.018,.015,.013)*(.6+nB.g),burnt*.92); gH+=burnt*nB.b*.002; } if(bruise>0.) col*=1.-.18*bruise; }
  else if(vK<2.5){ ${folk ? FOLK_SKIN.replace('PORES', L.skin) : skin(photo)}
    if(burnt>0.){ col=mix(col,mix(vec3(.022,.017,.015),mix(vec3(.34,.055,.038),vec3(.42,.20,.13),nB.b),smoothstep(.40,.62,nB.r)),burnt*.92); gRough=mix(gRough,.36,burnt); gH+=burnt*nB.b*.003; gSkin*=1.-burnt*.6; } }
${folk ? '  ' + FOLK_BOOT : `  if(vK>2.5&&vK<3.5){ // boots
    vec2 bu=an.y>.7?p.zx:vec2(p.z+p.x*.3,p.y); gDA=an.y>.7?dFdx(p).zx:dFdx(p).zy; gDB=an.y>.7?dFdy(p).zx:dFdy(p).zy; float H=uGeo.w; vec4 D=surf(bu,${L.leather},px); float so=smoothstep(.027,.0245,p.y); col=uBootC*(.42+.95*D.w)*(.75+.4*nA.r); gRough=.50+.25*(1.-D.z); gS=(D.xy*2.-1.)*.9*(1.-so); vec4 F=surf(vec2(p.x*.5,p.z)*1.6,${L.crease},px); float flex=exp(-pow((p.z+.105)/.030,2.))*(1.-so)*step(p.y,.09); gS+=F.yx*flex*.5-flex*.25; col*=1.-(1.-F.z)*flex*.5; float sc=smoothstep(.42,.70,nB.g*.6+nA.a*.4)*smoothstep(-.10,-.16,p.z)*(1.-so); col=mix(col,uBootC*1.9+.03,sc*.55);
    float lug=step(.45,fract(p.z/.016+step(.0,p.x)*.5)); col=mix(col,vec3(.022,.021,.020)*(.8+.5*nB.g)*(p.y<.010?mix(.4,1.,lug):1.),so); gRough=mix(gRough,.92,so); float wt=abs(p.y-.029); col*=1.-.55*smoothstep(.0018,.0,wt); col=mix(col,vec3(.26,.22,.15),stitch(p.y-.0325,p.z)*.5); float tx=.057*H,lx=abs(ax-tx-.002); float lz=smoothstep(.024,.021,lx)*step(p.z,.0)*step(.055,p.y); if(lz>.5&&vRN.z<.2){ col=uBootC*.40; float ly=mod(p.y+p.z*.35,.017); float lc2=smoothstep(.0030,.0016,abs(ly-.0085+lx*.12)); col=mix(col,vec3(.15,.13,.095)*(.5+.5*sin((lx+ly)*2400.)*.6+nB.g*.4),lc2); gH+=lc2*.0022; float ey=length(vec2(lx-.0195,ly-.0085)); if(ey<.0032){ col=vec3(.30,.28,.22); gRough=.30; gGloss=.5; } }
    float tcp=p.z+.150-.4*(ax-tx)*(ax-tx)*10.; col*=1.-.5*smoothstep(.0014,.0,abs(tcp))*(1.-so); col=mix(col,vec3(.26,.22,.15),stitch(tcp-.004,p.x)*.5*(1.-so)); float cf2=smoothstep(.0,.006,p.y-.158*H/1.75); col*=1.-.4*cf2; cloth=.6; }`}
  // mud from below, dust, water, blood
  float mk=(1.-gEye)*(1.-wrap*.6); float mud=smoothstep(uCond.w,uCond.w-.22,p.y+(nA.r-.5)*.28)*smoothstep(.22,.60,nA.b*.3+nB.r*.35+nB.g*.35); float dz=uCond.z*smoothstep(.40,.75,nA.r*.5+nB.b*.25+nB.g*.25); float mt=max(mud*.9,dz*.62)*mk; vec3 mc=mix(vec3(.078,.052,.031),vec3(.17,.125,.080),(1.-uCond.y)*nB.g)*(.75+.5*nB.r); col=mix(col,mc,mt); gRough=mix(gRough,mix(.96,.40,uCond.y),mt); gH+=mud*nB.g*.0011*mk; gSkin*=1.-mt*.7; gS*=1.-mud*.6*mk;
  float wt=uCond.y*(1.-gEye); if(cloth>.0){ float dr=smoothstep(.25,.6,wt+(nA.r-.5)*.5); col*=1.-.50*wt*cloth*dr; gRough=mix(gRough,.36,wt*.85); gGloss=max(gGloss,wt*.24); gFuzz*=1.-wt; float bead=smoothstep(.63,.70,nB.g)*wt*smoothstep(3.5,1.,dist)*(uSt.y>3.5&&uSt.y<4.5?1.:.25); gS+=(nB.gr-.5)*bead*2.; }
  bl*=1.-gEye*.8; float thick=smoothstep(.45,1.,bl)*(.45+.55*nA.r); vec3 bc=mix(mix(vec3(.21,.0045,.0035),vec3(.066,.0020,.0018),thick),mix(vec3(.075,.017,.010),vec3(.026,.0075,.0050),thick),smoothstep(.0,.75,bage))*(.72+.5*nB.r);
  if(cloth>.5){ bc=mix(bc,bc*(.35+col*5.),.35)*.62; } float ba=smoothstep(.12,.62,bl); col=mix(col,bc,ba*mix(.86,.97,thick)); gRough=mix(gRough,cloth>.5?mix(.50,.90,bage):mix(.17,.82,bage),ba); gGloss=max(gGloss*(1.-ba),ba*(1.-bage)*(cloth>.5?.22:.85)*(.4+.6*thick)); gSkin*=1.-ba*.8; gFuzz*=1.-ba; if(cloth<.5){ gH+=ba*thick*.0009; gS=mix(gS,(nB.gr-.5)*bage*1.1,ba*.8); }
  if(fl2>0.){ if(cloth>.5){ float fr=smoothstep(.35,.65,fract((cu.x*.7+cu.y*.7)*520.)); col=mix(col,mix(col*.35,col*1.6+.02,fr),fl2*.75); gH+=fl2*fr*.0006; } else { col=mix(col,mix(uSkin*vec3(1.02,.50,.44),vec3(.30,.03,.024),smoothstep(.45,1.,fl2)*.7),fl2*.85); gRough=mix(gRough,.34,fl2); } }
  if(flesh>0.){ col=mix(col,brC*mix(1.,.45,bage),flesh); gRough=mix(gRough,mix(.13,.6,bage),flesh); gGloss=max(gGloss,flesh*.7*(1.-bage)); gAO*=1.-.45*flesh; gSkin=max(gSkin*(1.-flesh),flesh*.3); gS=mix(gS,(nB.ar-.5)*1.4,flesh); }
  diffuseColor.rgb=col; }`;
export const SKIN_NORMAL = `#include <normal_fragment_maps>
{ float dst=length(vViewPosition); vec3 vp=-vViewPosition; normal=tilt(vp,normal,gDA,gDB,gS*faceDirection); normal=bumpN(vp,normal,gH*smoothstep(9.,2.,dst)); if(gEye>.01) normal=normalize(mix(normal,(viewMatrix*vec4(gEN,0.)).xyz,gEye)); }`;
/** Runs after the lights: shade, the sky on wet things, and light caught in the fuzz of wool. */
export const SKIN_LATE = `gAO=clamp(gAO,0.,1.); reflectedLight.indirectDiffuse*=mix(vec3(gAO),pow(vec3(gAO),vec3(.75,1.,1.08))*vec3(1.13,1.,.91),gSkin); /* light that has passed through skin comes back warmer */ reflectedLight.directDiffuse*=mix(1.,gAO,.55); { float sunLum=dot(reflectedLight.directDiffuse,vec3(.30,.59,.11)); reflectedLight.directDiffuse/=1.+max(0.,sunLum-.17)*2.6; } /* bright skin and cloth keep their detail in full sun */ reflectedLight.directSpecular*=gAO; reflectedLight.indirectSpecular*=gAO;
#if NUM_HEMI_LIGHTS > 0
{ vec3 vd=normalize(vViewPosition),rv=reflect(-vd,normal),hd=normalize(hemisphereLights[0].direction); float up=dot(rv,hd),nv=min(1.,abs(dot(normal,vd))); vec3 sky=mix(hemisphereLights[0].groundColor*.8,hemisphereLights[0].skyColor,smoothstep(-.3,.7,up)); { float un=1.-smoothstep(-.75,.55,dot(normal,hd)); reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(vec3(1.),vec3(.54,.58,.62),un),gSkin); } /* a face shades itself: less light, and less of the warm ground, under brow, nose and chin */ float fr=.04+.55*pow(1.-nv,4.); float win=gEye>.5?smoothstep(.45,.62,up)*3.2+.35:smoothstep(-.1,.8,up); reflectedLight.indirectSpecular+=sky*fr*gGloss*.55*win+sky*gSkin*(.035+.10*pow(1.-nv,4.))*(1.-gRough)*smoothstep(-.3,.7,up)*gAO;
  reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.02)*hemisphereLights[0].skyColor*gFuzz*pow(1.-nv,3.)*.20*gAO; { float dl=gSkin*(1.-smoothstep(.030,.150,dot(diffuseColor.rgb,vec3(.33,.5,.17))));
#if NUM_DIR_LIGHTS > 0
dl*=1.-.85*smoothstep(2.6,6.,max(directionalLights[0].color.r,directionalLights[0].color.b));
#endif
 reflectedLight.indirectSpecular+=(sky*.6+hemisphereLights[0].skyColor*.4)*dl*(.007+.032*pow(1.-nv,2.5))*gAO; reflectedLight.indirectDiffuse*=1.+.45*dl; } reflectedLight.indirectDiffuse+=vec3(.55,.10,.045)*diffuseColor.rgb*hemisphereLights[0].skyColor*gThin*gSkin*.09; }
#endif`;
/** Direct light for skin: soft red edge to shadow, light through ears and fingers, one broad and one tight shine. */
export const light = s => s.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; float rawNL = dot( geometryNormal, directLight.direction ); vec3 skinIrr = mix( irradiance, saturate( ( vec3( rawNL ) + vec3( .22, .15, .12 ) ) / vec3( 1.22, 1.15, 1.12 ) ) * directLight.color, gSkin );').replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', `reflectedLight.directDiffuse += skinIrr * diffuseBRDF * ( 1.0 - F );
	if ( gSkin > .01 ) { float NH = saturate( dot( geometryNormal, halfDir ) ), r2 = material.roughness * .66; reflectedLight.directSpecular *= .66; reflectedLight.directSpecular += irradiance * D_GGX( r2 * r2, NH ) * F * .25 * .26 / max( .12, dotVH * dotVH ) * gSkin; reflectedLight.directDiffuse += directLight.color * diffuseBRDF * vec3( 1.15, .24, .10 ) * gThin * gSkin * saturate( .35 - rawNL * .9 ) * saturate( .45 - dot( geometryViewDir, directLight.direction ) * .55 ) * .4; }`));
// ---------------------------------------------------------------- hair. aR: distance from the scalp, how full, shade, kind * 32 (0 shell, 1 card, 2 knit, 2.5 cap, 3 solid lock). aT: across and along in metres, with the strand direction packed above
export function hairHooks(m, u) {
  u.uS = { value: surfaces() }; m.userData.u = u; if (LOW) m.defines = { ...m.defines, LOW: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; attribute vec2 aT; attribute vec4 m0; uniform vec4 uFx; varying vec4 vA; varying vec2 vT; varying vec3 vP,vStr;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef PHOTO
transformed+=m0.xyz*.014*uFx.x;
#endif
vA=aR; vec2 oc=floor(aT/2.); vT=aT-oc*2.-1.; vP=position; oc=oc/127.-1.; vec3 sd=vec3(oc,1.-abs(oc.x)-abs(oc.y)); if(sd.z<0.) sd.xy=(1.-abs(sd.yx))*vec2(sd.x<0.?-1.:1.,sd.y<0.?-1.:1.); vStr=normalMatrix*normalize(sd);`);
    s.fragmentShader = light(s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vA; varying vec2 vT; varying vec3 vP,vStr; uniform vec3 uHairC,uHatC; uniform sampler2D uLockT; 
#ifdef PHOTO
uniform sampler2D uLashT;
#endif
#ifdef FOLK
uniform sampler2D uLockF;
#endif
 uniform float uCurl,uGrey,uSoak; uniform vec4 uCond; float gRough=.6,gGloss=0.,gAO=1.,gSkin=0.,gH=0.,gEye=0.,gThin=0.,gFuzz=0.,gLift=0.,gTone=.5; vec2 gS=vec2(0.); ${SURF_PARS}`)
      .replace('#include <color_fragment>', `{ float k=floor(vA.w*255./8.+.5)/4.,dist=length(vViewPosition),px=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))); vec3 col; float al=1.;
#ifdef FOLK
        if(k>4.75){ vec2 w=(vT+.95)/1.9; vec4 a=texture2D(uLockF,w); al=clamp((a.a-.40)/max(fwidth(a.a),.06)+.5,0.,1.); if(al<.10) discard; float s=dot(a.rgb,vec3(.3,.59,.11)); col=a.rgb*1.05; gAO=mix(.55,1.,smoothstep(.0,.10,s)); gRough=.72; gLift=.8; gTone=clamp(s*2.5,0.,1.); }
        else
#endif
#ifdef PHOTO
        if(k>4.25){ vec2 w=(vT+.95)/1.9; gRough=.55; // lashes
          al=min(1.,texture2D(uLashT,w,-.5).g*1.25); if(al<.12) discard; col=vec3(.010,.007,.006)+uHairC*.03; }
        else
#endif
        if(k>1.1&&k<1.4){ vec2 w=(vT+.95)/1.9; vec4 a=texture2D(uLockT,w); // a lock of hair
          float ck=a.g-(1.-vA.y)*.55; al=clamp((ck-.42)/max(fwidth(ck),.08)+.5,0.,1.); if(al<.10) discard; float s=a.r,far=smoothstep(2.,7.,dist); s=mix(s,.52,far*.6);
          vec4 n=surf(vP.xy*.8+vP.zx*.5,0,px); float pale=smoothstep(.10,.45,dot(uHairC,vec3(.3,.6,.1))); vec3 hc=mix(uHairC,vec3(dot(uHairC,vec3(.3,.6,.1))),.06+.05*pale); col=hc*mix(.30+1.15*s,.50+.75*s,pale)*(.84+.32*n.r); col=mix(col,col*vec3(1.14,1.05,.94)+hc*.05,vA.x*w.y*.7); col*=mix(vec3(1.),mix(vec3(1.10,.98,.90),vec3(.92,1.,1.06),a.b),.5); // strands differ a little in hue, tips are lighter
          col=mix(col,vec3(.50,.485,.46)*(.35+.7*s),step(a.b,(uGrey-.05)*.9)*.6); gAO=mix(.25,1.,vA.z)*mix(.62,1.,smoothstep(.15,.60,s)); col*=mix(.92,.66,pale); gS=vec2((s-.55)*.9,0.); gRough=.55; gLift=1.; gTone=a.b*.6+s*.4; }
        else if(k<1.5||k>2.8){ bool card=k>.6&&k<1.5; vec2 w=vT; vec4 n=surf(w*vec2(1.,.6),0,px); w.x+=(n.r-.5)*(.004+uCurl*.012); vec4 a=surf(w*vec2(1.,.45),17,px); float s=mix(.5,a.w,smoothstep(7.,2.,dist)*.8+.2);
          if(k<.1&&!gl_FrontFacing) discard;
          if(card){ float e=1.-vA.y,side=min(1.,abs(vA.w*255.-32.)/3.); al=smoothstep(.0,.16,s*.9+n.g*.25+.32-e*1.15-smoothstep(.30,1.,side)*.62); } else if(k<.6){ float lim=mix(.12,mix(.60,.44,uCurl),vA.x*vA.x)+(1.-vA.y)*.62; lim=mix(lim,min(lim,.40),smoothstep(3.,9.,dist)*.7); al=smoothstep(lim-.07,lim+.07,s*.8+n.g*.2); }
          if(al<.25) discard; float pale=smoothstep(.22,.55,dot(uHairC,vec3(.3,.6,.1))); col=uHairC*mix(.34+1.05*s,.66+.50*s,pale)*(.80+.40*n.r); col=mix(col,col*vec3(1.18,1.06,.92)+uHairC*.10,smoothstep(.2,1.,vA.x)*.55); col=mix(col,vec3(.50,.485,.46)*(.35+.7*s),mix(step(fract(sin(floor(vT.x*2400.)*12.9898)*43758.5),uGrey-.06),max(0.,uGrey-.06),smoothstep(.25,.9,fwidth(vT.x)*2400.))*.45*smoothstep(1.6,.6,dist)); gAO=mix(.22,1.,vA.z)*mix(.55,1.,smoothstep(.20,.70,s)); col*=mix(.92,.52,pale); gAO=mix(gAO,sqrt(gAO),pale*.85); gS=(a.xy*2.-1.)*.9; gRough=.55; gLift=1.; gTone=s; }
        else { bool knit=k<2.3; vec4 D=surf(vT,knit?${L.rib}:${L.twill},px); col=uHatC*(.45+.95*D.w)*mix(.55,1.,vA.z); gS=(D.xy*2.-1.)*.9; gAO=mix(.5,1.,vA.z)*mix(.8,1.,D.z); gRough=.95; gFuzz=knit?1.:0.; }
        float wt=uCond.y; col*=1.-.48*wt; gRough=mix(gRough,.30,wt*.7); vec4 q=surf(vP.xy*.6+vP.z*.3,0,px); float bl=smoothstep(.70-uSoak*.42,.78-uSoak*.42,q.r)*step(.01,uSoak); if(k>4.75) bl*=.5; col=mix(col,vec3(.055,.0025,.002)*(.6+gTone),bl*.92); gRough=mix(gRough,.24,bl); gGloss=max(bl*.4,wt*.15); \n#ifdef FOLK\nif(k>4.75){ gRough=max(gRough,.5); gGloss=min(gGloss,.06); }\n#endif\ndiffuseColor.rgb=col; diffuseColor.a=al; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 strand=normalize(vStr+1e-5); \n#ifndef FLAT_SHADED\nnormal=normalize(vNormal);\n#endif\n{ vec3 sideways=cross(strand,normal); normal=normalize(normal+sideways*gS.x*.8); }\n#ifdef FOLK\ngAO*=mix(.25,1.,smoothstep(-.35,.30,dot(normal,normalize(vViewPosition)))); // the far side of a lock, seen from inside, gets no sky\n#endif\n')
      .replace('#include <aomap_fragment>', SKIN_LATE + `
#if NUM_DIR_LIGHTS > 0
if(gLift>.5){ // two bands of shine across the strands: a pale one, and a coloured one a little nearer the tips
  vec3 vd=normalize(vViewPosition),ld=directionalLights[0].direction,hv=normalize(ld+vd); float nl=saturate(dot(normal,ld)*.75+.25); vec3 t1=normalize(strand+normal*(-.10+(gTone-.5)*.22)),t2=normalize(strand+normal*(.14+(gTone-.5)*.30)); float d1=dot(t1,hv),d2=dot(t2,hv),p1=pow(sqrt(max(0.,1.-d1*d1)),mix(70.,130.,uCond.y)),p2=pow(sqrt(max(0.,1.-d2*d2)),26.); reflectedLight.directSpecular=directionalLights[0].color*nl*gAO*(p1*.017*(1.+uCond.y)*smoothstep(.2,.7,vA.z)+p2*(diffuseColor.rgb*.30+.003)); reflectedLight.directDiffuse*=.85; float thru=pow(saturate(-dot(vd,ld)),3.); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*thru*.22*vA.x; }
#endif`)); };
  return m;
}
// ---------------------------------------------------------------- the player's own hands and sleeves, same skin and weaves as everyone else
const WEAVE = { tee: L.jersey, henley: L.jersey, hoodie: L.jersey, shirt: L.plain, flannel: L.twill, sweater: L.rib, rashguard: L.jersey, cardigan: L.rib, jacket: L.twill, shell: L.plain, coat: L.twill };
export const weaveOf = c => WEAVE[c?.layer && c.layer !== 'vest' ? c.layer : c?.top] || L.twill;
/** U: uBlood, uMud, uWet, uSkin, uCloth. Adds uWeave (a layer) and uAge (0 fresh .. 1 dried blood). */
export function handHooks(m, U) {
  U.uS = { value: surfaces() }; U.uWeave = { value: L.twill }; U.uAge = { value: 0 }; if (LOW) m.defines = { ...m.defines, LOW: '' }; let last = 0, was = 0;
  m.onBeforeRender = () => { const b = U.uBlood.value, t = performance.now(); if (b > was + .01) U.uAge.value *= .3; else U.uAge.value = b > 0 ? Math.min(1, U.uAge.value + Math.min(1000, t - last) / 18e4) : 0; was = b; last = t; };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cloth; varying float vCloth; varying vec3 vB,vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth; vB = position; vN0 = normal;');
    s.fragmentShader = light(s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uBlood,uMud,uWet,uAge; uniform int uWeave; uniform vec3 uSkin,uCloth; varying float vCloth; varying vec3 vB,vN0; float gRough=.6,gGloss=0.,gAO=1.,gSkin=0.,gEye=0.,gThin=0.,gFuzz=0.; vec2 gS=vec2(0.),gDA,gDB; ${SURF_PARS}`)
      .replace('#include <color_fragment>', `if(vCloth>.5&&length(vViewPosition)<mix(.17,.33,fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))))) discard; /* a raised arm passes right by the eyes and must not hang in front of them like a curtain */ { vec3 an=abs(vN0),dx=dFdx(vB),dy=dFdy(vB); bool xy=an.z>an.x; vec2 cu=xy?vB.xy:vB.zy; gDA=xy?dx.xy:dx.zy; gDB=xy?dy.xy:dy.zy; float px=max(length(dx),length(dy)); vec4 nA=surf(cu,0,px),nB=surf(cu*4.+.37,0,px*4.); vec3 c; float back=vN0.x;
        if(vCloth>.5){ vec4 D=surf(cu,uWeave,px); gS=(D.xy*2.-1.)*.85; c=uCloth*min(vColor.rgb,vec3(1.1))*(.50+.88*D.w)*(.84+.30*nA.r)*(.72+.36*D.z); gRough=.92; gFuzz=uWeave==${L.rib}?1.:.3;
#ifndef LOW
          vec4 F=surf(cu*vec2(1.15,.5),${L.fold},px); gS+=(F.xy*2.-1.)*.8; c*=.84+.25*F.z;
#endif
          float cuff=vB.y-.078; float e=smoothstep(.0012,.0,abs(cuff-.0485)); c*=1.-.45*e; c=mix(c,c*1.7+.01,smoothstep(.001,.0004,abs(cuff-.0445))*step(.32,fract(atan(vB.z-.002,vB.x-.027)*7.5))*.5); }
        else { gSkin=1.; float nail=step(1.105,vColor.r)*step(.0,back+.4); vec3 vc=min(vColor.rgb,vec3(1.12)); c=uSkin*vc*(.86+.20*nA.r+.10*nB.r); c*=mix(vec3(1.05,.95,.90),vec3(.96,1.01,1.03),nA.b); float crs=1.-smoothstep(.74,.98,vColor.g),pal=smoothstep(.15,-.45,back); c*=mix(vec3(1.),vec3(1.05,.92,.90),crs*.6);
          vec4 X=surf(pal>.4?cu.yx*.8:cu*1.2,${L.crease},px),D=surf(cu,${L.skin},px); gS=(X.xy*2.-1.)*(.30+crs*.5+pal*.45)*(1.-nail)+(D.xy*2.-1.)*.5*(1.-nail); c*=1.-(1.-X.z)*(.10+crs*.14+pal*.12); c*=1.+(D.w-.5)*.18; gRough=mix(.50+.10*nB.g+(1.-D.z)*.08,.26,nail); c=mix(c,mix(uSkin,vec3(.58,.37,.32),.45),nail*.7); gThin=.14*step(vB.y,.0);
          float vein=smoothstep(.50,.80,nA.a)*smoothstep(.4,.9,back)*step(.005,vB.y); c=mix(c,c*vec3(.90,.97,1.04),vein*.4); }
        float grime=smoothstep(1.-uMud*.9,1.25-uMud*.9,nA.r*.45+nB.r*.35+nB.g*.2+(1.-vColor.g)*.3)*.88; c=mix(c,vec3(.10,.070,.044)*(.6+.7*nB.g),grime); gRough=mix(gRough,.95,grime); gSkin*=1.-grime*.6;
        float wt=uWet; c*=1.-wt*mix(.10,.45,vCloth); gRough=mix(gRough,.26,wt*.8); gS+=(nB.gr-.5)*smoothstep(.62,.70,nB.g)*wt*(1.-vCloth)*1.3; gGloss=wt*.28;
        float bl=smoothstep(1.-uBlood,1.14-uBlood*.75,nA.r*.42+nB.r*.30+nA.a*.18+(1.-vColor.g)*.35+.05*(1.-vCloth))*step(.01,uBlood),th=smoothstep(.5,1.,bl)*nB.r*1.6,dry=clamp(uAge*(1.3-.5*th),0.,1.); vec3 bc=mix(mix(vec3(.19,.0045,.0035),vec3(.066,.002,.0018),th),mix(vec3(.075,.017,.010),vec3(.026,.0075,.005),th),dry); c=mix(c,bc*(1.-.45*vCloth),bl*.93); gRough=mix(gRough,mix(.18,.82,dry),bl); gGloss=max(gGloss,bl*(1.-dry)*.6*(1.-.7*vCloth)); gSkin*=1.-bl*.8; gFuzz*=1.-bl; diffuseColor.rgb=c*mix(.76,1.,vCloth); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=tilt(-vViewPosition,normal,gDA,gDB,gS);').replace('#include <aomap_fragment>', SKIN_LATE)); };
  m.customProgramCacheKey = () => 'st-hand-' + quality(); return m;
}
