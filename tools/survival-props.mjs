// Contact sheet of every placed object. node tools/survival-props.mjs
import { page, report } from './survival-page.mjs';
const r = page('only=none', 'shots/survival-props.jpg', `const {createProps,GEOMS}=await import('/js/survival-props.js');const R=createProps(G);G.scene.background=new T.Color('#8d9a94');const s=new T.DirectionalLight('#fff1dc',2.6);s.position.set(-3,5,3);G.scene.add(s,new T.HemisphereLight('#c9d8df','#4a4436',1.4));G.scene.add(new T.Mesh(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#4a4434',roughness:1})));
const big=['shelter0','shelter1','shelter2','raft','alarm','decoy'];let i=0;for(const k of GEOMS){const b=big.includes(k),n=b?big.indexOf(k):i++;const small=['padlock','knot'].includes(k)?3:k==='anchor'||k==='band'||k==='strap'?.25:1;R.add(k,b?new T.Vector3((n%3-1)*2.9,0,-3.4-Math.floor(n/3)*2.6):new T.Vector3((n%8-3.5)*1.15,k==='lid'||k==='padlock'||k==='knot'||k==='anchor'||k==='strap'||k==='band'?.3:k==='line'?1:0,-Math.floor(n/8)*1.3+1.2),k==='crate'?.4:.3,small);}
G.camera.fov=62;G.camera.updateProjectionMatrix();cam(new T.Vector3(0,3.1,5.4),new T.Vector3(0,.1,-1.1));return ['geoms '+GEOMS.length];`);
report(r);
