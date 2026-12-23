// 3D microscopic scenes: tissue -> cell -> nucleus -> DNA. Shapes are simplified teaching models, not scans.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let seed=7; const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}, rr=(a,b)=>a+(b-a)*R();
// ---- geometry helpers (all return non-indexed geometry so they can be merged)
function merge(gs){const ps=[],ns=[];let n=0;for(const g0 of gs){const g=g0.index?g0.toNonIndexed():g0;ps.push(g.attributes.position.array);ns.push(g.attributes.normal.array);n+=g.attributes.position.array.length}
  const p=new Float32Array(n),q=new Float32Array(n);let o=0;ps.forEach((a,i)=>{p.set(a,o);q.set(ns[i],o);o+=a.length});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));return g}
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{const m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));return g.clone().applyMatrix4(m)};
const S=(x,y,z,r,sx=1,sy=1,sz=1,d=18)=>at(new THREE.SphereGeometry(r,d,Math.max(8,d*.7|0)),x,y,z,0,0,0,sx,sy,sz);
const tube=(pts,r,seg,rad=8)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p))),seg||pts.length*7,r,rad);
const cyl=(a,b,r1,r2=r1,n=16,open=false)=>{a=V(...a);b=V(...b);const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r2,r1,d.length(),n,1,open);const m=new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1));return g.applyMatrix4(m)};
const box=(x,y,z,w,h,d)=>at(new THREE.BoxGeometry(w,h,d),x,y,z);
function blob(x,y,z,r,amp=.18,f=3,det=4,sx=1,sy=1,sz=1){const g=new THREE.IcosahedronGeometry(r,det),p=g.attributes.position,k=R()*9;for(let i=0;i<p.count;i++){const a=p.getX(i)/r,b=p.getY(i)/r,c=p.getZ(i)/r,s=1+amp*(Math.sin(a*f+k)*Math.cos(b*f+k*2)+.5*Math.sin(c*f*1.7+k*3));p.setXYZ(i,a*r*s*sx,b*r*s*sy,c*r*s*sz)}
  // smooth normals on a non-indexed icosphere
  const map=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const q=key(i),v=map.get(q)||V(0,0,0);v.add(V(n.getX(i),n.getY(i),n.getZ(i)));map.set(q,v)}for(let i=0;i<p.count;i++){const v=map.get(key(i)).clone().normalize();n.setXYZ(i,v.x,v.y,v.z)}
  return at(g,x,y,z)}
const shell=(r1,r2,h,ph0=0,ph=Math.PI*2,n=48)=>{const s=new THREE.Shape();s.absarc(0,0,r2,ph0,ph0+ph,false);s.absarc(0,0,r1,ph0+ph,ph0,true);return at(new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:n}),0,h/2,0,Math.PI/2)};
const torus=(x,y,z,r,t,rx=0,ry=0,rz=0,arc=Math.PI*2)=>at(new THREE.TorusGeometry(r,t,10,40,arc),x,y,z,rx,ry,rz);
const rbc=(x,y,z,r,rx=R()*3,ry=R()*3)=>{const pts=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI,c=Math.cos(t),s=Math.sin(t);pts.push(new THREE.Vector2(Math.max(0,s)*1,c*(.16+.2*s*s)))}return at(new THREE.LatheGeometry(pts.reverse(),20),x,y,z,rx,ry,0,r)};
function wavy(w,d,y,th,amp,n=48,phase=0,fx=7){const top=new THREE.BoxGeometry(w,th,d,n,1,n),p=top.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),up=p.getY(i)>0;p.setY(i,p.getY(i)+(up?amp[1]:amp[0])*(Math.sin(x*fx+phase)*Math.cos(z*fx*.9+phase)))}top.computeVertexNormals();return at(top,0,y,0)}
const spiral=(c,r,h,t,n=60)=>Array.from({length:n},(_,i)=>{const a=i/(n-1)*t*Math.PI*2;return V(c[0]+Math.cos(a)*r,c[1]+h*(i/(n-1)-.5),c[2]+Math.sin(a)*r)});
const many=(n,f)=>merge(Array.from({length:n},(_,i)=>f(i)));
const CELL='cell';
export const SCENES={
skin:{t:'Skin, magnified',size:'Block about 3 mm wide',i:'A block of skin cut open, from the dead outer surface down to fat.',tis:['skin-epidermal-ridge','skin-dermal-papilla'],b(k){
  const w=2.4,d=1.7;
  k('Stratum corneum','Outermost layer: flat, dead cells packed with keratin. It keeps water in and germs out, and is constantly shed and replaced.',wavy(w,d,1.02,.1,[.02,.02]),'#e8c9a8');
  k('Stratum granulosum','Thin layer where skin cells flatten, fill with keratin granules and release waterproofing fats.',wavy(w,d,.94,.05,[.02,.02]),'#d59a7e');
  k('Stratum spinosum','Several rows of living keratinocytes held firmly together by tiny junctions. Immune Langerhans cells patrol here.',wavy(w,d,.83,.16,[.06,.02]),'#cf8069',{into:CELL});
  k('Stratum basale','Bottom row of the epidermis, where stem cells divide to make new skin. A cell takes roughly a month to reach the surface.',wavy(w,d,.71,.07,[.06,.06]),'#a8504a',{into:CELL});
  k('Melanocytes','Cells in the basal layer that make melanin, the pigment that colors skin and shields DNA from ultraviolet light.',many(9,i=>blob(rr(-1.1,1.1),.69,rr(.6,.84),.035,.6,4,2)),'#3a2320',{into:CELL});
  k('Dermis','Strong, stretchy layer of collagen and elastin that contains the vessels, nerves, glands and hair roots.',box(0,.08,-.25,w,1.12,d-.5),'#e7a79a');
  k('Subcutaneous fat','Fat cells (adipocytes) that cushion the body, store energy and hold in heat.',many(90,()=>S(rr(-1.12,1.12),rr(-1.0,-.56),rr(-.72,.72),rr(.09,.14),1,1,1,10)),'#f1cf6a',{into:CELL});
  k('Hair shaft','Visible part of a hair, made of dead cells filled with keratin.',cyl([-.55,-.35,.45],[-.95,1.75,.62],.028,.022),'#3b2418');
  k('Hair follicle','Sleeve of skin that grows the hair. Living cells at its bulb divide to push the hair up.',merge([cyl([-.54,-.38,.45],[-.78,.86,.55],.085,.07,18,true),S(-.54,-.42,.45,.12)]),'#b5533f',{o:.75});
  k('Sebaceous gland','Oil gland opening into the follicle. Its sebum keeps skin and hair supple; a blocked one leads to a spot.',many(7,i=>S(-.42+rr(-.09,.09),.36+rr(-.12,.1),.5+rr(-.06,.08),.085,1,1,1,12)),'#f3dc9a');
  k('Arrector pili muscle','Tiny muscle that pulls the hair upright, causing goosebumps in the cold or when startled.',tube([[-.62,-.05,.47],[-.3,.25,.5],[-.05,.6,.52]],.035),'#8e2f35');
  k('Eccrine sweat gland','Coiled gland that makes sweat to cool the body.',tube(spiral([.35,-.4,.5],.12,.3,5,90),.035,160),'#7fb6c9');
  k('Sweat duct','Tube carrying sweat up to a pore on the surface.',tube([[.46,-.26,.52],[.36,.1,.56],[.42,.4,.56],[.36,.7,.58],[.4,.86,.58],[.36,1.0,.58],[.4,1.09,.58]],.026,60),'#a5d3df');
  k('Arteriole and capillaries','Small vessels bringing blood. They widen to release heat and make the skin flush, and narrow to save heat.',merge([tube([[-1.15,-.42,.64],[-.3,-.5,.66],[.5,-.44,.66],[1.15,-.5,.64]],.04),...[-1,-.25,.12,.7,.98].map(x=>tube([[x,-.46,.65],[x+.03,.1,.66],[x+.02,.56,.66],[x+.09,.6,.66],[x+.12,.1,.66]],.014))]),'#c8272d');
  k('Venule','Small vein taking blood away from the skin.',tube([[-1.15,-.54,.7],[-.2,-.6,.72],[.6,-.54,.72],[1.15,-.6,.7]],.05),'#33539e');
  k('Free nerve endings','Bare nerve tips reaching into the epidermis. They detect pain, itch, heat and cold.',merge([tube([[.78,-.5,.6],[.8,.1,.62],[.76,.5,.64],[.7,.86,.66]],.012),tube([[.8,.1,.62],[.88,.5,.64],[.94,.85,.66]],.01),tube([[.78,.4,.62],[.82,.7,.64],[.83,.88,.64]],.009)]),'#f2d43c');
  k('Meissner corpuscle','Touch sensor near the surface that detects light touch and fluttering, dense in the fingertips.',merge([S(1.02,.52,.6,.06,.8,1.5,.8),tube(spiral([1.02,.52,.6],.06,.16,5,50),.008,80,5)]),'#f0b84a');
  k('Pacinian corpuscle','Onion-like sensor deep in the skin that detects vibration and firm pressure.',merge([.17,.13,.09].map(r=>torus(.88,-.42,.62,r,.014,0,0,.4)).concat([S(.88,-.42,.62,.05,.8,1.5,.8)])),'#f7e2b5');
}},
muscle:{t:'Skeletal muscle, magnified',size:'Fiber about 0.05 mm across',i:'A bundle of muscle fibers, with one fiber opened to show the parts that pull.',b(k){
  const pos=[[-.55,.5],[0,.62],[.55,.45],[-.75,0],[.72,-.08],[-.45,-.52],[.12,-.62]];
  k('Muscle fibers','Each fiber is one long cell with many nuclei. Fibers shorten together to move the body.',merge(pos.map(p=>cyl([-1.5,p[0]*.9,p[1]*.9],[.9,p[0]*.9,p[1]*.9],.27,.27,20))),'#b43a37',{into:CELL});
  k('Perimysium','Connective tissue wrap around a bundle of fibers (a fascicle). It passes the pull on to the tendon.',at(shell(1.0,1.05,1.1,0,Math.PI*1.35),-1.5,0,0,0,0,Math.PI/2),'#eadbc6',{o:.55});
  k('Endomysium','Thin tissue around each fiber, carrying capillaries and nerve endings.',merge(pos.slice(0,4).map(p=>cyl([.6,p[0]*.9,p[1]*.9],[.95,p[0]*.9,p[1]*.9],.285,.285,20,true))),'#f1cbb9',{o:.7});
  k('Sarcolemma','Outer membrane of the muscle fiber. Electrical signals race along it to start a contraction.',cyl([-1.5,0,0],[.35,0,0],.3,.3,24,true),'#d8645a',{o:.55});
  const mf=[];for(let i=0;i<13;i++){const a=i*2.4,r=.055*Math.sqrt(i)*1.25;mf.push([Math.cos(a)*r,Math.sin(a)*r])}
  k('Myofibrils','Rods filling the fiber, made of repeating units called sarcomeres.',merge(mf.map((p,i)=>cyl([-1.5,p[0],p[1]],[1.0+(i==0?.0:rr(0,.25)),p[0],p[1]],.042,.042,10))),'#e88b76');
  k('Z-discs','Boundaries of each sarcomere. When a muscle contracts they move closer together, by about a third.',merge(Array.from({length:11},(_,j)=>mf.map(p=>cyl([-1.4+j*.22,p[0],p[1]],[-1.385+j*.22,p[0],p[1]],.048,.048,10))).flat()),'#5a1720');
  k('Myosin (thick filaments)','Motor protein. Its heads grab actin and swivel, using energy from ATP, to pull the filaments past each other.',merge([0,1,2,3,4].map(i=>cyl([1.45,-.12+i*.06,.05*(i%2)],[2.0,-.12+i*.06,.05*(i%2)],.016,.016,8)).concat(Array.from({length:40},(_,i)=>S(1.47+(i%10)*.055,-.12+(i/8|0)*.06+.02*(i%2?1:-1),.05*((i/8|0)%2),.011,1,1,1,6)))),'#7c1f2b');
  k('Actin (thin filaments)','Thin protein strands that slide inwards between the thick filaments as the muscle shortens. Tropomyosin on them blocks the binding sites until calcium arrives.',merge([0,1,2,3,4,5].flatMap(i=>[cyl([1.28,-.15+i*.06,.02],[1.68,-.15+i*.06,.02],.008,.008,6),cyl([1.78,-.15+i*.06,.02],[2.18,-.15+i*.06,.02],.008,.008,6)])),'#f0b9a0');
  k('Sarcoplasmic reticulum','Net of membranes around the myofibrils that stores calcium. Releasing it triggers contraction.',merge(Array.from({length:5},(_,j)=>torus(.45+j*.09,0,0,.215,.014,0,Math.PI/2))),'#5aa3c4');
  k('Mitochondria','Power units that make ATP. Endurance training increases their number.',many(12,i=>at(new THREE.CapsuleGeometry(.03,.09,4,10),rr(-.1,.8),Math.cos(i*.9)*.245,Math.sin(i*.9)*.245,0,0,Math.PI/2)),'#f08a3c');
  k('Cell nuclei','One fiber has many nuclei, lying just under its membrane.',many(7,i=>S(-1.3+i*.3,.26*Math.cos(i*2),.26*Math.sin(i*2)+.03,.05,1.8,.6,1)),'#4c3a8c',{into:'nucleus'});
  k('Motor end plate','Where a nerve meets the muscle fiber. It releases acetylcholine to order a contraction.',merge([tube([[-1.2,1.3,.9],[-.9,.9,.7],[-.7,.62,.62]],.03),...[0,1,2].map(i=>tube([[-.7,.62,.62],[-.6+i*.05,.6+i*.02,.7-i*.1],[-.45+i*.04,.55+i*.04,.75-i*.14]],.022))]),'#f2d43c',{into:'synapse'});
  k('Capillaries','Fine blood vessels between the fibers bringing oxygen and removing waste.',merge([tube([[-1.5,.28,.34],[-.4,.3,.3],[.3,.24,.38],[.95,.3,.34]],.035),tube([[-1.5,-.3,-.3],[-.3,-.26,-.34],[.9,-.3,-.3]],.035)]),'#c8272d',{into:'blood'});
}},
cardiac:{t:'Heart muscle, magnified',size:'Cells about 0.1 mm long',i:'Branching heart cells joined end to end so that they beat as one.',b(k){
  const row=(y,z,o)=>[0,1,2].map(i=>tube([[-1.6+i*1.1+o,y,z],[-1.05+i*1.1+o,y+.04,z+.03],[-.52+i*1.1+o,y,z]],.17,20,14));
  k('Cardiomyocytes','Heart muscle cells. They contract about 100,000 times a day and mostly cannot be replaced after damage such as a heart attack.',merge([...row(.45,0,0),...row(0,.1,.25),...row(-.45,0,-.1),tube([[-.7,.45,0],[-.45,.25,.05],[-.25,.02,.1]],.12),tube([[.7,.0,.1],[.9,-.2,.05],[1.05,-.44,0]],.12),tube([[.3,.45,0],[.55,.22,.06],[.75,.02,.1]],.11)]),'#b5312f',{into:CELL});
  k('Intercalated discs','Joints between heart cells. They hold cells together and let electrical signals pass straight through.',merge([.45,0,-.45].flatMap((y,r)=>[0,1].map(i=>at(new THREE.CylinderGeometry(.185,.185,.035,18),-.51+i*1.1+[0,.25,-.1][r],y,[0,.1,0][r],0,0,Math.PI/2)))),'#4b1016');
  k('Nuclei','Heart cells usually have one or two central nuclei.',merge([.45,0,-.45].flatMap((y,r)=>[0,1,2].map(i=>S(-1.05+i*1.1+[0,.25,-.1][r],y+.05,[0,.1,0][r]+.15,.06,1.6,1,.7)))),'#4c3a8c',{into:'nucleus'});
  k('Mitochondria','Fill about a third of each heart cell, because the heart never rests.',many(46,i=>at(new THREE.CapsuleGeometry(.022,.05,3,8),rr(-1.5,1.7),[.45,0,-.45][i%3]+rr(-.08,.1),[0,.1,0][i%3]+.16,0,0,Math.PI/2+rr(-.3,.3))),'#f08a3c');
  k('Purkinje fiber','Specialized heart cells that carry the beat signal quickly through the ventricles.',tube([[-1.7,.85,.1],[-.6,.8,.16],[.5,.86,.1],[1.8,.78,.12]],.1),'#e9c46a');
  k('Capillaries','Nearly every heart cell has its own capillary, fed by the coronary arteries.',merge([tube([[-1.7,.22,.3],[-.4,.24,.34],[.6,.2,.32],[1.8,.24,.3]],.045),tube([[-1.7,-.24,.28],[-.3,-.2,.32],[.7,-.25,.3],[1.8,-.2,.28]],.045)]),'#d8343a',{into:'blood'});
}},
bone:{t:'Bone, magnified',size:'Osteon about 0.2 mm wide',i:'Compact bone is built from tall cylinders called osteons, each around its own blood supply.',b(k){
  const c=[[-.62,.2],[.35,.5],[.42,-.45]];
  k('Lamellae','Rings of mineral and collagen. Neighboring rings run in different directions, which makes bone hard to crack.',merge(c.flatMap(([x,z])=>[0,1,2,3].map(i=>at(shell(.12+i*.09,.195+i*.09,1.5-i*.12),x,-i*.06,z)))),'#e9dcc0');
  k('Interstitial bone','Remains of older osteons filling the gaps. Bone is rebuilt throughout life, about 10% a year.',merge([box(-.1,-.15,.02,1.75,1.1,.35),box(-.85,-.2,-.5,.6,1,.45),box(-.2,-.2,.95,.5,1,.2)]),'#cdb98f');
  k('Central (Haversian) canal','Channel through the middle of an osteon carrying blood vessels and nerves.',merge(c.map(([x,z])=>cyl([x,-.74,z],[x,.78,z],.115,.115,20,true))),'#8a5a44',{o:.6});
  k('Blood vessels','Bone is living tissue with a rich blood supply, which is why it can heal.',merge(c.flatMap(([x,z])=>[cyl([x-.03,-.8,z],[x-.03,1.0,z],.035),]).concat([tube([[-.65,.1,.2],[-.2,.12,.4],[.32,.1,.5]],.03)])),'#c8272d',{into:'blood'});
  k('Nerve fibers','Nerves in bone and its covering are why fractures hurt.',merge(c.map(([x,z])=>cyl([x+.05,-.8,z+.02],[x+.05,.95,z+.02],.016))),'#f2d43c',{into:'nerve'});
  k('Volkmann canal','Cross-channel linking osteons with each other and the surface.',cyl([-.6,.1,.2],[.35,.1,.5],.055,.055,14,true),'#a0705a',{o:.5});
  const oc=[];c.forEach(([x,z])=>{for(let i=0;i<30;i++){const a=R()*6.28,r=[.2,.29,.38][i%3];oc.push([x+Math.cos(a)*r,.76-[0,.12,.24][i%3]*1.0+.0,z+Math.sin(a)*r])}});
  k('Osteocytes','Mature bone cells sealed in tiny spaces. They sense load and tell other cells where to add or remove bone.',merge(oc.map(p=>S(p[0],p[1],p[2],.022,1.6,.7,1,8))),'#5b3f8f',{into:CELL});
  k('Spongy bone and marrow','Inside many bones the center is an open lattice filled with marrow, where blood cells are made.',merge([tube([[.95,-.95,-.75],[1.3,-.6,-.9],[1.6,-.95,-.7]],.07),tube([[1.3,-.6,-.9],[1.35,-.2,-.8],[1.1,.1,-.9]],.07),tube([[1.35,-.2,-.8],[1.65,.05,-.8]],.06),S(1.2,-.75,-.8,.13),S(1.45,-.5,-.75,.12),S(1.22,-.3,-.85,.1)]),'#d8886a',{into:'marrow'});
  k('Canaliculi','Hair-thin tunnels through which bone cells touch and share nutrients.',merge(oc.slice(0,60).flatMap(p=>[0,1,2].map(()=>{const a=R()*6.28;return cyl(p,[p[0]+Math.cos(a)*.07,p[1]+.003,p[2]+Math.sin(a)*.07],.004,.003,4)}))),'#7b6a9c');
  k('Periosteum','Tough outer skin of bone, full of pain nerves and cells that repair breaks.',at(shell(1.28,1.33,1.3,-.5,1.7),-.15,-.1,0),'#e2a08e',{o:.8});
  k('Osteoclast','Large cell with many nuclei that dissolves old bone.',blob(-1.25,-.55,.75,.17,.25,4,4),'#c25e9a',{into:CELL});
  k('Osteoblasts','Cells that lay down new bone.',many(7,i=>box(-1.35+i*.1,-.2+.02*Math.sin(i*2),.85,.08,.12,.09)),'#4f8fc0',{into:CELL});
}},
marrow:{t:'Bone marrow, magnified',size:'Field about 0.2 mm wide',i:'Inside many bones, stem cells make billions of blood cells every day.',b(k){
  k('Trabeculae','Struts of spongy bone. Their pattern follows the lines of stress.',merge([tube([[-1.5,.9,-.3],[-.6,.5,-.2],[0,.75,-.4],[1.4,.4,-.3]],.16),tube([[-1.3,-.8,-.3],[-.4,-.5,-.35],[.4,-.85,-.3],[1.4,-.6,-.2]],.16),tube([[-.6,.5,-.2],[-.7,0,-.3],[-.4,-.5,-.35]],.13),tube([[.9,.5,-.35],[.75,-.1,-.3],[.9,-.7,-.3]],.13)]),'#e9dcc0');
  k('Hematopoietic stem cells','Rare cells that can become any type of blood cell. They are what a bone marrow transplant replaces.',many(4,i=>S([-.2,.3,.1,-.95][i],[.1,.2,-.3,.2][i],[.2,.1,.25,.2][i],.1)),'#8f6ad0',{into:CELL});
  k('Developing red cells','Young red cells that push out their nucleus before entering the blood.',many(26,()=>S(rr(-.5,.65),rr(-.4,.45),rr(-.2,.4),.055,1,1,1,10)),'#cf3d3d',{into:CELL});
  k('Megakaryocyte','Giant cell that sheds platelets in long ribbons.',blob(.3,-.12,.35,.2,.3,4,4),'#e3a6c5',{into:CELL});
  k('Marrow fat cells','Fat cells take up more of the marrow with age, turning it from red to yellow.',many(9,()=>S(rr(-1.3,1.4),rr(-.35,.4),rr(-.1,.15),rr(.14,.2))),'#f1cf6a',{into:CELL});
  k('Sinusoid','Wide, leaky vessel through which new blood cells enter the circulation.',tube([[-1.5,.15,.35],[-.8,-.2,.42],[-.1,-.32,.45],[.8,-.1,.42],[1.5,.2,.35]],.1),'#a42030',{o:.7,into:'blood'});
}},
tendon:{t:'Tendon and ligament, magnified',size:'Fiber bundle about 0.3 mm wide',i:'Rope inside rope: collagen bundled to resist pulling.',b(k){
  const p=[];for(let i=0;i<19;i++){const a=i*2.4,r=.19*Math.sqrt(i);p.push([Math.cos(a)*r,Math.sin(a)*r])}
  k('Collagen fibers','Bundles of type I collagen, wavy at rest like a crimped rope. They straighten as the load comes on.',merge(p.map(([y,z])=>tube(Array.from({length:14},(_,i)=>V(-1.6+i*.24,y+.025*Math.sin(i*1.6),z)),.085,70,8))),'#ece2cf');
  k('Collagen fibrils','Finer threads inside each fiber, made of triple-stranded collagen molecules.',merge(p.slice(0,8).flatMap(([y,z])=>[0,1,2,3,4].map(j=>tube([[1.5,y+.04*Math.cos(j*1.26),z+.04*Math.sin(j*1.26)],[1.85,y+.07*Math.cos(j*1.26),z+.07*Math.sin(j*1.26)],[2.1,y*1.3+.1*Math.cos(j*1.26),z*1.3+.1*Math.sin(j*1.26)]],.014)))),'#d3bf9a');
  k('Tenocytes (fibroblasts)','Slender cells in rows between the fibers that make and repair collagen. They are few, so healing is slow.',many(24,i=>{const q=p[i%19];return S(rr(-1.4,1.3),q[0]+.09,q[1]+.05,.035,3.4,.7,.8,10)}),'#5b3f8f',{into:CELL});
  k('Endotenon','Thin tissue between bundles, carrying vessels and nerves.',at(shell(.9,.94,1.3,0,4.2),-1.5,0,0,0,0,Math.PI/2),'#e8b7a4',{o:.5});
  k('Elastic fibers','Springy fibers that help tissue return to its length. Ligaments have more than tendons.',merge([0,1,2].map(i=>tube([[-1.5,-.6+i*.5,.72],[-.4,-.5+i*.5,.76],[.5,-.62+i*.5,.72],[1.4,-.5+i*.5,.74]],.016))),'#5fa58d');
  k('Capillaries','Sparse blood supply, another reason tendons and ligaments heal slowly.',merge([tube([[-1.5,.75,.4],[0,.8,.42],[1.4,.72,.4]],.03)]),'#c8272d',{into:'blood'});
}},
cartilage:{t:'Cartilage, magnified',size:'Field about 0.3 mm wide',i:'Smooth, springy tissue with almost no blood supply.',b(k){
  k('Matrix','Water-rich gel held in a collagen net. It squashes under load and springs back.',box(0,-.05,-.3,2.8,1.8,.9),'#b9d5e2',{o:.55});
  const c=[];for(let i=0;i<34;i++)c.push([rr(-1.25,1.25),rr(-.85,.75),rr(-.1,.12)]);
  k('Lacunae','Small spaces in which the cartilage cells sit.',merge(c.map(p=>S(...p,.1,1.25,.95,.8,12))),'#e6f1f5',{o:.5});
  k('Chondrocytes','The only cells in cartilage. They maintain the matrix but divide very slowly, so worn cartilage hardly regrows.',merge(c.map(p=>S(p[0],p[1],p[2]+.03,.06,1.2,.9,.8,10))),'#5676b8',{into:CELL});
  k('Collagen fibers','Type II collagen (type I in discs and menisci) that gives cartilage its strength.',many(26,()=>{const x=rr(-1.3,1.1),y=rr(-.85,.75);return tube([[x,y,.17],[x+.15,y+rr(-.15,.15),.18],[x+.32,y+rr(-.2,.2),.17]],.008,10,5)}),'#f2ead8');
  k('Surface or perichondrium','Smooth gliding layer at joints, or a covering with vessels elsewhere.',box(0,.9,-.28,2.8,.1,.95),'#e2b7a8');
}},
artery:{t:'Artery wall, magnified',size:'Vessel a few mm across',i:'Three coats around a stream of blood.',b(k){vessel(k,true)}},
vein:{t:'Vein wall, magnified',size:'Vessel a few mm across',i:'The same three coats as an artery, but thinner, with valves to stop blood falling back.',b(k){vessel(k,false)}},
blood:{t:'Blood, magnified',size:'Red cell 0.008 mm wide',i:'A drop of blood. One microliter holds around five million red cells.',b(k){
  k('Red blood cells','Flexible discs packed with hemoglobin, which carries oxygen. They have no nucleus and last about 120 days.',many(26,()=>rbc(rr(-1.5,1.5),rr(-.9,.9),rr(-.6,.4),.2)),'#c8272d',{into:'heme'});
  const wbc=(x,y,z,r)=>blob(x,y,z,r,.05,6,4);
  k('Neutrophil','Most common white cell and first to reach an infection. Pus is largely dead neutrophils.',wbc(-.95,.45,.75,.27),'#e9d8ea',{o:.55,into:CELL});
  k('Neutrophil nucleus','Segmented into several lobes.',merge([S(-1.04,.5,.75,.08),S(-.93,.56,.78,.08),S(-.84,.44,.76,.08),S(-.96,.36,.78,.07)]),'#5b3a94',{into:'nucleus'});
  k('Lymphocyte','B cells make antibodies; T cells kill infected cells and direct the immune response.',wbc(.05,-.55,.8,.22),'#cfdcf0',{o:.5,into:CELL});
  k('Lymphocyte nucleus','Large, round and almost filling the cell.',S(.05,-.55,.8,.165),'#3f3d92',{into:'nucleus'});
  k('Monocyte','Largest white cell. It leaves the blood to become a macrophage that eats germs and debris.',wbc(.95,.45,.72,.31),'#d9d5e6',{o:.55,into:CELL});
  k('Monocyte nucleus','Kidney-shaped.',torus(.95,.45,.74,.12,.075,0,0,-.4,3.6),'#66509e',{into:'nucleus'});
  k('Eosinophil','White cell active in allergies and against parasites, filled with orange-staining granules.',merge([wbc(1.15,-.55,.75,.22),many(34,()=>{const a=R()*6.3,b=Math.acos(rr(-1,1));return S(1.15+.2*Math.sin(b)*Math.cos(a),-.55+.2*Math.cos(b),.75+.2*Math.sin(b)*Math.sin(a),.03,1,1,1,6)})]),'#e8834a',{into:CELL});
  k('Basophil','Rarest white cell. It releases histamine in allergic reactions.',merge([wbc(-.6,-.6,.85,.2),many(26,()=>{const a=R()*6.3,b=Math.acos(rr(-1,1));return S(-.6+.18*Math.sin(b)*Math.cos(a),-.6+.18*Math.cos(b),.85+.18*Math.sin(b)*Math.sin(a),.036,1,1,1,6)})]),'#4a4796',{into:CELL});
  k('Platelets','Cell fragments that stick together to plug a wound and start clotting.',many(16,()=>blob(rr(-1.5,1.5),rr(-.9,.9),rr(.6,.95),.05,.35,5,2,1,.5,1)),'#f0cf7d');
}},
heme:{t:'Hemoglobin',size:'About 0.000006 mm across',i:'The oxygen carrier. Each red blood cell contains roughly 270 million of these. Chain shapes are simplified.',b(k){
  const g=(sx,sy,s)=>{seed=s;const p=[];for(let i=0;i<34;i++){const a=i*.75,q=Math.acos(1-2*(i+.5)/34);p.push(V(sx*.52+.4*Math.sin(q)*Math.cos(a*2.4),sy*.46+.36*Math.cos(q),.38*Math.sin(q)*Math.sin(a*2.4)))}return tube(p,.075,260,8)};
  k('Alpha chains','Two of the four protein chains.',merge([g(-1,1,3),g(1,-1,5)]),'#c8414b');
  k('Beta chains','The other two chains. A single changed building block here causes sickle cell disease.',merge([g(1,1,9),g(-1,-1,11)]),'#4273b8');
  k('Heme groups','Flat rings, one in each chain, that hold the iron.',merge([[-1,1],[1,1],[-1,-1],[1,-1]].map(([x,y])=>at(new THREE.CylinderGeometry(.13,.13,.03,24),x*.52,y*.46,.44,1.2,0,x*.3))),'#3f8f5d');
  k('Iron atoms','Oxygen binds here. This iron is what makes blood red.',merge([[-1,1],[1,1],[-1,-1],[1,-1]].map(([x,y])=>S(x*.52,y*.46,.47,.055))),'#f08a3c');
}},
nerve:{t:'Peripheral nerve, magnified',size:'Nerve about 1 mm across',i:'A cable of nerve fibers, with one fiber stripped back.',b(k){
  k('Epineurium','Tough outer covering of the nerve.',at(shell(1.0,1.08,1.7,.4,4.7),-1.0,0,0,0,0,Math.PI/2),'#e3cfae');
  const f=[[.42,.3],[-.42,.32],[0,-.45]];
  k('Perineurium','Sleeve around each bundle (fascicle) that protects the fibers and controls what gets in.',merge(f.map(([y,z])=>at(shell(.35,.385,2.1,.3,4.9),-.85,y,z,0,0,Math.PI/2))),'#d99f6c');
  const ax=f.flatMap(([y,z])=>Array.from({length:10},(_,i)=>{const a=i*2.4,r=.095*Math.sqrt(i);return[y+Math.cos(a)*r,z+Math.sin(a)*r]}));
  k('Myelin sheaths','Fatty insulation that lets signals jump along at up to about 100 meters a second. Losing it slows or blocks signals.',merge(ax.flatMap(([y,z],i)=>[0,1,2].map(j=>cyl([-1.9+j*1.0,y,z],[-1.0+j*1.0+(i%4)*.04,y,z],.045,.045,10)))),'#f7ecc0');
  k('Axons','Long threads of nerve cells that carry the electrical signal. One from the lower back to the foot can be a meter long.',merge(ax.map(([y,z],i)=>cyl([-1.92,y,z],[1.15+(i%5)*.12,y,z],.02,.02,8))),'#f0a92b',{into:'neuron'});
  k('Nodes of Ranvier','Gaps in the myelin where the signal is boosted.',merge(ax.flatMap(([y,z])=>[0,1].map(j=>cyl([-.99+j,y,z],[-.91+j,y,z],.026,.026,8)))),'#d14b2f');
  k('Schwann cell nuclei','Schwann cells wrap around the axon to make its myelin and help damaged nerves regrow.',merge(ax.filter((_,i)=>i%2).map(([y,z],i)=>S(-.5+(i%3),y+.05,z,.03,2,.7,1,8))),'#5b3f8f',{into:CELL});
  k('Small blood vessels','Feed the nerve. Prolonged pressure on them causes pins and needles.',merge([tube([[-1.8,.05,.75],[-.4,.02,.8],[.7,.1,.74]],.035),tube([[-1.8,0,-.05],[0,.03,0],[1.1,0,-.04]],.03)]),'#c8272d',{into:'blood'});
}},
neuron:{t:'Nerve cell and its helpers',size:'Cell body about 0.02 mm across',i:'The brain holds around 86 billion neurons and a similar number of support cells.',b(k){
  k('Cell body (soma)','Control center of the neuron, containing the nucleus.',blob(-.9,.1,0,.3,.14,3,5),'#d98b5f',{o:.6,into:CELL});
  k('Nucleus','Holds the DNA.',S(-.9,.1,.05,.12),'#5b3a94',{into:'nucleus'});
  const den=[];const br=(p,d,r,n)=>{const q=[p[0]+d[0],p[1]+d[1],p[2]+d[2]];den.push(tube([p,[p[0]+d[0]*.5+rr(-.04,.04),p[1]+d[1]*.5+rr(-.04,.04),p[2]+d[2]*.5],q],r,10,6));if(n)for(const s of[-.55,.55]){const a=Math.atan2(d[1],d[0])+s*rr(.6,1.1),l=Math.hypot(d[0],d[1])*.75;br(q,[Math.cos(a)*l,Math.sin(a)*l,d[2]*.5+rr(-.12,.12)],r*.62,n-1)}};
  for(const a of[1.3,2.2,3.1,4.0,4.9])br([-.9+Math.cos(a)*.24,.1+Math.sin(a)*.24,0],[Math.cos(a)*.36,Math.sin(a)*.36,rr(-.12,.12)],.055,3);
  k('Dendrites','Branches that receive signals from thousands of other neurons.',merge(den),'#e2a377');
  k('Axon','Single output fiber that carries the signal away.',tube([[-.65,.08,0],[-.3,.02,0],[.6,-.05,.05],[1.4,.1,0]],.035,60),'#f0a92b');
  k('Myelin','Insulating wraps made by oligodendrocytes in the brain and spinal cord.',merge([[-.35,.0],[.05,.0],[.45,-.04],[.85,.0]].map(([x,y])=>cyl([x,y,.02],[x+.32,y+.0,.03],.075,.075,14))),'#f7ecc0');
  k('Axon terminals','Endings that pass the signal to the next cell across a synapse.',merge([[.35,.25],[.42,0],[.32,-.25]].map(([dx,dy])=>merge([tube([[1.4,.1,0],[1.4+dx*.5,.1+dy*.5,0],[1.4+dx,.1+dy,0]],.022),S(1.42+dx,.1+dy,0,.06)]))),'#e0603f',{into:'synapse'});
  k('Astrocyte','Star-shaped helper that feeds neurons, tidies up chemicals and helps form the barrier around brain vessels.',merge([blob(.25,.85,-.1,.12,.2,3,3),...Array.from({length:9},(_,i)=>{const a=i*.7;return tube([[.25,.85,-.1],[.25+Math.cos(a)*.22,.85+Math.sin(a)*.2,-.1],[.25+Math.cos(a+.2)*.42,.85+Math.sin(a+.2)*.36,rr(-.2,.1)]],.02,10,5)})]),'#4fa59a',{into:CELL});
  k('Oligodendrocyte','Makes myelin for several axons at once.',merge([S(.45,-.55,.05,.11),...[-.2,.2,.6,1].map(x=>tube([[.45,-.5,.05],[(.45+x)/2,-.3,.05],[x,-.08,.04]],.016,10,5))]),'#6b8fd0',{into:CELL});
  k('Microglia','Resident immune cell that clears damage.',merge([S(-.15,-.7,.1,.07,1.5,1,1),...Array.from({length:6},(_,i)=>tube([[-.15,-.7,.1],[-.15+Math.cos(i)*.15,-.7+Math.sin(i)*.13,.1],[-.15+Math.cos(i+.5)*.24,-.7+Math.sin(i+.5)*.22,.1]],.013,8,5))]),'#a44fa0',{into:CELL});
  k('Capillary','The brain uses about a fifth of the body\'s oxygen. Vessel walls here are extra tight: the blood–brain barrier.',tube([[-.2,1.3,-.2],[.5,1.15,-.2],[1.1,.95,-.25],[1.7,1.0,-.2]],.075),'#c8272d',{into:'blood'});
}},
synapse:{t:'Synapse',size:'Gap about 0.00002 mm wide',i:'Where one nerve cell talks to the next using chemicals.',b(k){
  k('Presynaptic terminal','End of the signalling neuron.',merge([S(0,.55,0,.62,1.15,.75,1,32),cyl([0,.9,0],[0,1.6,0],.2,.16)]),'#e39a68',{o:.35});
  k('Synaptic vesicles','Bubbles filled with neurotransmitter, such as glutamate, dopamine or serotonin.',many(34,()=>{const a=R()*6.3,r=.42*Math.sqrt(R());return S(Math.cos(a)*r*1.1,rr(.2,.7),Math.sin(a)*r,.052,1,1,1,12)}),'#f3cf59');
  k('Mitochondrion','Supplies energy for signalling.',at(new THREE.CapsuleGeometry(.1,.26,6,16),.18,.86,.1,0,0,1.1),'#f0803c');
  k('Neurotransmitter','Released into the gap when a signal arrives. Many medicines act on this step.',many(70,()=>S(rr(-.5,.5),rr(-.06,.06),rr(-.45,.45),.014,1,1,1,6)),'#ffe58a');
  k('Receptors','Proteins that catch the neurotransmitter and pass the signal on.',many(18,i=>merge([cyl([-.5+(i%6)*.2,-.2,-.32+(i/6|0)*.32],[-.5+(i%6)*.2,-.08,-.32+(i/6|0)*.32],.035,.045,8)])),'#3f8fc0');
  k('Postsynaptic cell','Receiving side. If enough signals arrive, it fires its own.',box(0,-.42,0,1.7,.42,1.3),'#c9836c',{o:.6});
  k('Reuptake pumps','Take the chemical back up to switch the signal off. SSRI antidepressants block the serotonin version.',merge([-.62,.62].map(x=>cyl([x,.28,.1],[x*1.08,.44,.1],.05,.05,10))),'#6a55b0');
  k('Astrocyte ending','Wraps the synapse and mops up spilled chemicals.',merge([blob(-1.05,.2,0,.22,.2,3,3,.6,1.8,1.3),blob(1.05,.2,0,.22,.2,3,3,.6,1.8,1.3)]),'#4fa59a',{o:.7});
}},
alveolus:{t:'Air sacs of the lung, magnified',size:'Each sac about 0.2 mm across',i:'Around 480 million of these sacs swap oxygen for carbon dioxide.',tis:['lung-pulmonary-alveolus','lung-bronchial-submucosal-gland'],b(k){
  const c=[];for(let i=0;i<16;i++){const q=Math.acos(1-2*(i+.5)/16),a=i*2.4;c.push([.62*Math.sin(q)*Math.cos(a),-.25+.6*Math.cos(q),.55*Math.sin(q)*Math.sin(a)])}
  k('Bronchiole','Smallest airway, wrapped in muscle. In asthma this muscle tightens.',tube([[0,1.5,0],[.02,1.0,0],[0,.45,0]],.14,20,18),'#e2a6a0');
  k('Smooth muscle bands','Widen or narrow the small airways.',merge([0,1,2,3,4].map(i=>torus(.01,.75+i*.16,0,.155,.025,Math.PI/2+.15))),'#a8323a');
  k('Alveoli','Balloon-like sacs with walls one cell thick, formed mainly by flat type I cells.',merge(c.map(p=>S(...p,.27,1,1,1,22))),'#f0b9b4',{o:.62,into:CELL});
  k('Type II cells','Make surfactant, which stops the sacs sticking shut. Very premature babies may lack it.',merge(c.slice(0,14).map(p=>{const n=V(p[0],p[1]+.25,p[2]).normalize();return S(p[0]+n.x*.25,p[1]+n.y*.25,p[2]+n.z*.25,.045,1,1,1,10)})),'#7a5bb8',{into:CELL});
  k('Capillary network','Mesh of vessels where red cells pass in single file to pick up oxygen.',merge(c.flatMap(p=>[0,1].map(j=>torus(p[0],p[1],p[2],.274,.014,j*1.3+p[0],p[2]*2+j,0)))),'#c8272d',{into:'blood'});
  k('Alveolar macrophages','Dust cells that swallow germs and particles.',many(6,i=>blob(c[i*2][0]*1.2,c[i*2][1]*1.1-.02,c[i*2][2]*1.35+.12,.06,.3,4,3)),'#d6a33f',{into:CELL});
  k('Pulmonary arteriole','Brings blood low in oxygen.',tube([[-.35,1.5,.1],[-.3,.9,.15],[-.45,.35,.3],[-.6,.1,.4]],.06),'#33539e');
  k('Pulmonary venule','Takes oxygen-rich blood back to the heart.',tube([[.38,1.5,.1],[.34,.9,.15],[.5,.35,.3],[.62,.1,.38]],.06),'#d8343a');
  k('Elastic fibers','Spring the lung back when you breathe out.',merge([0,1,2,3].map(i=>tube([[-.7+i*.4,.2,.62],[-.6+i*.42,-.2,.72],[-.65+i*.4,-.7,.55]],.012))),'#5fa58d');
}},
nephron:{t:'Nephron, the kidney filter',size:'Filter ball about 0.2 mm across',i:'Each kidney has about a million. Together they filter around 180 liters of fluid a day and return nearly all of it.',tis:['kidney-nephron','kidney-renal-corpuscle','kidney-cortical-collecting-duct','kidney-outer-medullary-collecting-duct','kidney-inner-medullary-collecting-duct','kidney-thick-ascending-loop-of-henle','kidney-descending-thin-loop-of-henle','kidney-ascending-thin-loop-of-henle'],b(k){
  k('Glomerulus','Knot of capillaries where blood is filtered under pressure.',merge(Array.from({length:7},(_,i)=>{const a=i*.9;return tube(Array.from({length:12},(_,j)=>{const t=j/11*6.28;return V(-1+.19*Math.cos(t+a)*Math.cos(a)*1.05,.72+.2*Math.sin(t*1.0+a),.2*Math.sin(t*2+a)*.9)}),.032,60,7)})),'#c8272d',{into:'blood'});
  k('Bowman capsule','Cup that catches the filtered fluid.',S(-1,.72,0,.34,1,1,1,30),'#ecc98f',{o:.38});
  k('Podocytes','Cells with interlocking feet that form the final sieve. Damage lets protein leak into urine.',many(11,i=>{const q=Math.acos(1-2*(i+.5)/11),a=i*2.4;return S(-1+.245*Math.sin(q)*Math.cos(a),.72+.245*Math.cos(q),.245*Math.sin(q)*Math.sin(a),.042,1,1,1,10)}),'#6a55b0',{into:CELL});
  k('Afferent arteriole','Brings blood in. Specialized cells beside it release renin, which raises blood pressure.',tube([[-1.7,1.25,0],[-1.4,1.15,.02],[-1.15,.95,.02]],.055),'#d8343a');
  k('Efferent arteriole','Takes blood out and on to the tubes.',tube([[-1.05,1.0,0],[-.9,1.3,0],[-.5,1.35,-.08],[-.2,1.0,-.15]],.042),'#a42030');
  k('Proximal tubule','Takes back most of the water, salt and all the sugar.',tube([[-.7,.62,0],[-.5,.85,.1],[-.3,.6,.16],[-.45,.35,.1],[-.15,.3,.05],[-.05,.65,.1],[.08,.3,.05],[.05,0,0]],.07,90,12),'#d99a5b',{into:CELL});
  k('Loop of Henle','Hairpin dipping into the medulla. It builds up salt so that urine can be concentrated.',tube([[.05,0,0],[.05,-.6,0],[.06,-1.15,0],[.16,-1.3,0],[.27,-1.15,0],[.28,-.5,0],[.28,.1,0]],.045,80,10),'#e6c15a');
  k('Distal tubule','Fine-tunes salt, potassium and acid under hormone control.',tube([[.28,.1,0],[.3,.5,.05],[.5,.72,.1],[.62,.45,.12],[.8,.6,.06],[1.0,.72,0]],.06,70,12),'#c27f94');
  k('Collecting duct','Adjusts the final amount of water. The hormone vasopressin makes it save water.',tube([[1.05,1.2,0],[1.05,.4,0],[1.05,-.6,0],[1.05,-1.6,0]],.1,40,16),'#8fb7a8');
  k('Peritubular capillaries','Wrap the tubes to take back what the body keeps.',merge([tube([[-.2,1.0,-.15],[-.2,.5,.25],[.15,.2,.18],[-.05,-.3,.12],[.16,-.8,.1],[.0,-1.2,.1],[.36,-1.2,.1],[.2,-.6,.12],[.4,0,.12],[.55,.5,.2],[.7,.2,.15]],.022,140),]),'#e0555a',{into:'blood'});
}},
villus:{t:'Gut lining, magnified',size:'Villus about 1 mm tall',i:'Finger-like folds that absorb food. In the large intestine there are only crypts, no villi.',tis:['small-intestine-villus','large-intestine-crypt-lieberkuhn'],b(k){
  const vx=[-.8,0,.8];const cap=(x,r,h)=>at(new THREE.CapsuleGeometry(r,h,10,28),x,.45,0);
  k('Enterocytes','Absorbing cells covered in microvilli (the brush border), which hugely increase the surface.',merge([cap(-.8,.27,.85),cap(.8,.27,.85),at(new THREE.CapsuleGeometry(.27,.85,10,28,),0,.45,0).applyMatrix4(new THREE.Matrix4())]),'#e79c8a',{o:.5,into:CELL});
  k('Goblet cells','Make mucus that protects the lining and helps food slide.',merge(vx.flatMap(x=>Array.from({length:9},(_,i)=>{const a=i*2.4;return S(x+.265*Math.cos(a),.05+i*.1,.265*Math.sin(a),.042,1,1.4,1,10)}))),'#7cc4d6',{into:CELL});
  k('Lacteal','Lymph vessel in the core that takes up fats.',merge(vx.map(x=>at(new THREE.CapsuleGeometry(.05,.85,6,12),x,.38,0))),'#cfe39a');
  k('Villus capillaries','Take sugars and amino acids to the liver.',merge(vx.flatMap(x=>[0,1,2].map(j=>{const a=j*2.1,c=Math.cos(a)*.16,s=Math.sin(a)*.16;return tube([[x+c,-.2,s],[x+c,.6,s],[x+c*.3,1.02,s*.3],[x-c,.6,-s],[x-c,-.2,-s]],.018)}))),'#c8272d',{into:'blood'});
  k('Crypts','Pockets between villi where new lining cells are born.',merge([-1.2,-.4,.4,1.2].map(x=>merge([cyl([x,-.05,0],[x,-.42,0],.12,.12,20,true),S(x,-.42,0,.12)]))),'#d16f6a',{o:.7});
  k('Stem cells','Divide constantly, renewing the gut lining every few days.',merge([-1.2,-.4,.4,1.2].flatMap(x=>[0,1,2].map(i=>S(x+.1*Math.cos(i*2.1),-.42,.1*Math.sin(i*2.1)+.02,.035,1,1,1,8)))),'#8f6ad0',{into:CELL});
  k('Paneth cells','At the base of small intestine crypts, they release germ-killing proteins.',merge([-1.2,-.4,.4,1.2].flatMap(x=>[0,1,2].map(i=>S(x+.07*Math.cos(i*2.1+1),-.5,.07*Math.sin(i*2.1+1)+.03,.035,1,1,1,8)))),'#e8834a',{into:CELL});
  k('Muscularis mucosae','Thin muscle layer that gently moves the folds.',box(0,-.62,0,2.9,.06,.9),'#a8323a');
  k('Submucosa','Tissue with larger vessels and nerves.',box(0,-.77,0,2.9,.24,.9),'#efc9b4');
  k('Circular muscle','Squeezes the gut to push food along (peristalsis). Strong spasms feel like cramps.',merge(Array.from({length:12},(_,i)=>cyl([-1.32+i*.24,-1.0,-.45],[-1.32+i*.24,-1.0,.45],.105))),'#b8443f');
  k('Enteric nerves','The gut\'s own nervous system, with more than 100 million neurons.',merge([tube([[-1.4,-1.14,.3],[-.4,-1.15,.36],[.5,-1.14,.3],[1.4,-1.15,.36]],.022),many(9,i=>S(-1.2+i*.3,-1.14,.34,.045,1,1,1,8))]),'#f2d43c',{into:'neuron'});
  k('Longitudinal muscle','Outer layer that shortens the gut as it moves.',box(0,-1.26,0,2.9,.16,.9),'#c65b53');
  k('Serosa','Smooth outer covering that lets the gut loops slide.',box(0,-1.37,0,2.9,.04,.9),'#f3ded2');
}},
stomach:{t:'Stomach lining, magnified',size:'Gland about 1 mm deep',i:'Pits in the lining lead to glands that make acid and enzymes.',b(k){
  k('Mucus layer','Thick alkaline gel that protects the stomach from its own acid.',wavy(2.8,1,.98,.12,[.02,.03]),'#dfe9c8',{o:.45});
  k('Surface mucous cells','Make the protective mucus. Pain relievers such as ibuprofen can weaken this defense.',box(0,.82,-.05,2.8,.16,.9),'#eab09c',{into:CELL});
  const gx=[-1.0,-.35,.35,1.0];
  k('Gastric glands','Tubes that release gastric juice into the pits.',merge(gx.map(x=>merge([cyl([x,.8,.1],[x,-.75,.1],.18,.18,22,true),S(x,-.75,.1,.18)]))),'#e2978a',{o:.35});
  k('Parietal cells','Make hydrochloric acid, and intrinsic factor needed to absorb vitamin B12.',merge(gx.flatMap(x=>Array.from({length:7},(_,i)=>S(x+.14*Math.cos(i*2.4),.4-i*.1,.1+.14*Math.sin(i*2.4),.06)))),'#e35d6a',{into:CELL});
  k('Chief cells','Make pepsinogen, which acid turns into the protein-digesting enzyme pepsin.',merge(gx.flatMap(x=>Array.from({length:8},(_,i)=>S(x+.13*Math.cos(i*2.4),-.35-i*.05,.1+.13*Math.sin(i*2.4),.055)))),'#6d63b5',{into:CELL});
  k('G cells','Release gastrin, the hormone that switches acid on.',merge(gx.map(x=>S(x+.15,-.62,.18,.05))),'#4fa59a',{into:CELL});
  k('Lamina propria','Supporting tissue around the glands.',box(0,-.05,-.28,2.8,1.6,.3),'#f2cdbd');
  k('Three muscle layers','Oblique, circular and longitudinal muscle that churns food.',merge([0,1,2].map(i=>box(0,-1.05-i*.13,-.05,2.8,.11,.95))),'#b8443f');
}},
liver:{t:'Liver lobule, magnified',size:'About 1 mm across',i:'Six-sided units in which blood flows inwards past plates of liver cells.',tis:['liver-liver-lobule'],b(k){
  const hx=i=>[Math.cos(i*Math.PI/3)*1.2,Math.sin(i*Math.PI/3)*1.2];
  const pl=[];for(let i=0;i<30;i++){const a=i/30*6.283;for(let j=0;j<8;j++){const r=.24+j*.105,lim=1.2*Math.cos(Math.PI/6)/Math.cos(((a%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6);if(r<lim-.08&&(i%2==0||j>2))pl.push(at(new THREE.DodecahedronGeometry(.056),Math.cos(a)*r,0,Math.sin(a)*r,R(),R(),R()),at(new THREE.DodecahedronGeometry(.056),Math.cos(a)*r,-.12,Math.sin(a)*r,R(),R(),R()))}}
  k('Hepatocytes','Liver cells in plates. They process nutrients, clear toxins and medicines, make bile and blood proteins, and can regrow.',merge(pl),'#a5523f',{into:CELL});
  k('Central vein','Collects blood after it has passed the liver cells.',cyl([0,-.35,0],[0,.35,0],.13,.13,24,true),'#33539e',{side:1});
  k('Sinusoids','Leaky channels between the plates where blood meets liver cells.',merge(Array.from({length:15},(_,i)=>{const a=(i*2+1)/30*6.283;return tube([[Math.cos(a)*.14,.03,Math.sin(a)*.14],[Math.cos(a)*.55,.05,Math.sin(a)*.55],[Math.cos(a)*1.0,.03,Math.sin(a)*1.0]],.025)})),'#8b3b7d',{into:'blood'});
  const pt=(o,r)=>merge([0,1,2,3,4,5].map(i=>{const[x,z]=hx(i);return cyl([x+o*Math.cos(i*1.05+1.6),-.4,z+o*Math.sin(i*1.05+1.6)],[x+o*Math.cos(i*1.05+1.6),.35,z+o*Math.sin(i*1.05+1.6)],r)}));
  k('Portal vein branches','Bring nutrient-rich blood from the gut, about three quarters of the liver\'s supply.',pt(0,.085),'#4a6cc0');
  k('Hepatic artery branches','Bring oxygen-rich blood.',pt(.13,.035),'#d8343a');
  k('Bile ducts','Carry bile out toward the gallbladder and gut.',pt(-.13,.042),'#4f9a53');
  k('Bile canaliculi','Tiny channels between liver cells where bile starts its journey outward.',merge(Array.from({length:15},(_,i)=>{const a=(i*2)/30*6.283;return tube([[Math.cos(a)*.3,.07,Math.sin(a)*.3],[Math.cos(a)*1.05,.07,Math.sin(a)*1.05]],.01,8,5)})),'#8fc957');
  k('Kupffer cells','Resident macrophages that remove germs and old red cells from the blood.',many(12,i=>{const a=(i*2+1)/30*6.283*1.25;const r=rr(.4,.95);return blob(Math.cos(a)*r,.09,Math.sin(a)*r,.035,.4,4,2)}),'#e9b23c',{into:CELL});
}},
gland:{t:'Gland tissue, magnified',size:'Cluster about 0.1 mm across',i:'A general gland: clusters of secreting cells drain into ducts, with hormone cells beside them, as in the pancreas.',tis:['pancreas-pancreatic-acinus','pancreas-islets-langerhans','pancreas-intercalated-duct'],b(k){
  const c=[[-1,.45],[-.95,-.35],[-.3,.85],[-.25,-.8]],cells=[],nu=[],gr=[];
  c.forEach(([x,y])=>{for(let i=0;i<13;i++){const q=Math.acos(1-2*(i+.5)/13),a=i*2.4,d=[Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a)];cells.push(S(x+d[0]*.2,y+d[1]*.2,d[2]*.2,.125,1,1,1,12));nu.push(S(x+d[0]*.29,y+d[1]*.29,d[2]*.29,.045,1,1,1,8))}});
  k('Secretory cells','Make and release the gland\'s product: enzymes, saliva, milk, tears or oil, depending on the gland.',merge(cells),'#dc8f86',{o:.75,into:CELL});
  k('Cell nuclei','Sit at the outer end of the cells, away from the duct.',merge(nu),'#5b3a94',{into:'nucleus'});
  k('Ducts','Carry the product away. A blocked duct makes a gland swell and hurt.',merge([tube([[-1,.45,0],[-.55,.2,0],[-.1,.05,0]],.05),tube([[-.95,-.35,0],[-.5,-.1,0],[-.1,.05,0]],.05),tube([[-.3,.85,0],[-.2,.4,0],[-.1,.05,0]],.05),tube([[-.25,-.8,0],[-.18,-.3,0],[-.1,.05,0]],.05),tube([[-.1,.05,0],[.1,.02,.3],[.4,.1,.75]],.085)]),'#e9d08c');
  k('Myoepithelial cells','Squeeze the cluster to push the product out, for example during breastfeeding.',merge(c.map(([x,y])=>merge([torus(x,y,0,.33,.013,.4,.3),torus(x,y,0,.33,.013,1.3,.9)]))),'#a8323a');
  const isl=n=>many(n,()=>{const a=R()*6.3,q=Math.acos(rr(-1,1)),r=.42*Math.cbrt(R());return S(.85+r*Math.sin(q)*Math.cos(a),.1+r*Math.cos(q),r*Math.sin(q)*Math.sin(a)-.05,.075,1,1,1,10)});
  k('Beta cells (in the pancreas)','Make insulin, which lowers blood sugar. They are destroyed in type 1 diabetes.',isl(48),'#5a9bd4',{into:CELL});
  k('Alpha cells (in the pancreas)','Make glucagon, which raises blood sugar.',isl(16),'#d2609a',{into:CELL});
  k('Delta cells (in the pancreas)','Make somatostatin, which keeps the other hormones in check.',isl(7),'#69b56f',{into:CELL});
  k('Capillaries','Deliver raw materials and carry hormones away.',merge([tube([[.35,.75,.2],[.7,.55,.4],[1.1,.4,.38],[1.4,.0,.3],[1.0,-.4,.3],[.6,-.2,.4]],.035),tube([[-1.5,.05,.2],[-.8,.05,.32],[-.4,.3,.3]],.035)]),'#c8272d',{into:'blood'});
}},
thyroid:{t:'Hormone gland tissue, magnified',size:'Follicle about 0.2 mm across',i:'Thyroid follicles store hormone in a gel. Other hormone glands also release straight into the blood, without ducts.',b(k){
  const c=[[-.7,.3,0,.46],[.3,.55,-.05,.38],[.75,-.25,0,.44],[-.2,-.55,.02,.42],[-1.1,-.5,-.05,.3]];
  k('Colloid','Gel that stores thyroid hormone, enough for weeks.',merge(c.map(([x,y,z,r])=>S(x,y,z,r*.78,1,1,1,28))),'#e8b04f');
  k('Follicular cells','Take up iodine and make the hormones T3 and T4, which set the body\'s pace.',merge(c.flatMap(([x,y,z,r])=>Array.from({length:70},(_,i)=>{const q=Math.acos(1-2*(i+.5)/70),a=i*2.4;const d=[Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a)];return d[2]>.45?null:S(x+d[0]*r*.88,y+d[1]*r*.88,z+d[2]*r*.88,r*.13,1,1,1,8)}).filter(Boolean))),'#cf7c86',{into:CELL});
  k('Parafollicular (C) cells','Make calcitonin, which helps lower blood calcium.',many(8,i=>S([.0,-.3,.35,.05,-.65,.9,-.9,.3][i],[.1,.0,.1,-.1,-.25,.3,-.1,-.75][i],.15,.07)),'#6a55b0',{into:CELL});
  k('Capillaries','Carry the hormones to the whole body.',merge([tube([[-1.4,0,.25],[-.5,-.12,.3],[.1,.08,.28],[.7,.25,.3],[1.4,.3,.2]],.04),tube([[-.5,-1,.2],[.2,-.4,.32],[.28,.1,.28]],.035)]),'#c8272d',{into:'blood'});
}},
retina:{t:'Retina, magnified',size:'About 0.3 mm thick',i:'The light-sensing layer at the back of the eye. Light enters from the top here and passes through to the rods and cones.',b(k){
  const row=(n,y,r,j=.05)=>Array.from({length:n},(_,i)=>[-1.35+i*2.7/(n-1)+rr(-j,j),y+rr(-.03,.03),rr(-.3,.3),r]);
  const G=row(9,.85,.1),B=row(16,.25,.07),P=row(26,-.3,.05,.02);
  k('Nerve fiber layer','Axons heading for the optic nerve. They cross the surface and leave at the blind spot.',merge([0,1,2,3,4].map(i=>tube([[-1.5,1.05,-.35+i*.17],[0,1.07,-.33+i*.17],[1.5,1.05,-.35+i*.17]],.022))),'#f2d43c',{into:'nerve'});
  k('Ganglion cells','Send the finished signal to the brain. Glaucoma damages these cells.',merge(G.map(p=>S(...p))),'#e39a4a',{into:'neuron'});
  k('Bipolar cells','Pass signals from rods and cones to ganglion cells.',merge(B.flatMap(p=>[S(...p),cyl([p[0],p[1]+.05,p[2]],[p[0],.72,p[2]],.012,.012,5),cyl([p[0],p[1]-.05,p[2]],[p[0],-.18,p[2]],.012,.012,5)])),'#4fa59a',{into:'neuron'});
  k('Horizontal and amacrine cells','Side connections that sharpen contrast and detect movement.',merge([tube([[-1.4,.0,.3],[0,-.04,.32],[1.4,0,.3]],.02),many(6,i=>S(-1.2+i*.48,.0,.31,.05,1.6,.8,1)),many(5,i=>S(-1.0+i*.5,.5,.28,.055,1.5,.8,1))]),'#7a5bb8',{into:'neuron'});
  k('Rods','About 120 million per eye. They work in dim light but do not see color.',merge(P.filter((_,i)=>i%5!=2).flatMap(p=>[S(...p,1,1,1,8),cyl([p[0],-.35,p[2]],[p[0],-1.02,p[2]],.034,.034,8)])),'#8d8fb8',{into:CELL});
  k('Cones','About 6 million per eye, packed in the fovea. Three types sense color and fine detail.',merge(P.filter((_,i)=>i%5==2).flatMap(p=>[S(p[0],p[1],p[2],.06,1,1,1,8),cyl([p[0],-.35,p[2]],[p[0],-.85,p[2]],.07,.015,10)])),'#e2574c',{into:CELL});
  k('Müller cells','Tall support cells spanning the retina.',merge([-.9,.2,1.0].map(x=>tube([[x,1.0,-.2],[x+.03,.4,-.2],[x,-.38,-.2]],.03))),'#b9d08b',{into:CELL});
  k('Pigment epithelium','Nourishes the rods and cones and absorbs stray light. It is affected in macular degeneration.',merge(Array.from({length:60},(_,i)=>box(-1.35+(i%15)*.193,-1.12,-.3+(i/15|0)*.2,.18,.12,.185))),'#4a3329',{into:CELL});
  k('Choroid vessels','Rich blood supply behind the retina.',merge([0,1,2].map(i=>tube([[-1.5,-1.3,-.25+i*.25],[-.3,-1.34,-.2+i*.25],[.6,-1.28,-.28+i*.25],[1.5,-1.32,-.22+i*.25]],.065))),'#c8272d',{into:'blood'});
}},
corti:{t:'Hearing organ, magnified',size:'About 0.1 mm wide',i:'The organ of Corti runs the length of the cochlea and turns vibration into nerve signals.',b(k){
  k('Basilar membrane','Vibrates with sound. High notes shake it near the base of the cochlea, low notes near the tip.',box(0,-.75,0,2.8,.08,1),'#e6c79c');
  const z=[-.36,-.12,.12,.36];
  k('Inner hair cells','The true sound sensors, about 3,500 in each ear. Loud noise can destroy them, and they do not grow back.',merge(z.map(q=>S(-.75,.0,q,.13,1,2.1,1))),'#d9674f',{into:CELL});
  k('Outer hair cells','Three rows that amplify quiet sounds by moving in time with them.',merge(z.flatMap(q=>[.1,.42,.74].map(x=>cyl([x,-.38,q],[x+.03,.25,q],.085,.085,14)))),'#e8a24b',{into:CELL});
  k('Stereocilia','Tiny hairs that bend and trigger the nerve signal.',merge(z.flatMap(q=>[-.75,.13,.45,.77].flatMap(x=>[0,1,2].map(j=>cyl([x-.04+j*.04,.25,q],[x-.02+j*.04,.38+j*.02,q],.01,.01,5))))),'#fff0c9');
  k('Tectorial membrane','Gel flap resting on the hairs.',at(new THREE.CapsuleGeometry(.11,1.9,8,18),0,.52,0,0,0,Math.PI/2+.03,1,1,4.2),'#a9cfd8',{o:.65});
  k('Supporting cells','Hold the hair cells upright.',merge([-1.0,-.45,-.2,.1,.42,.74,1.0].flatMap(x=>z.map(q=>cyl([x,-.71,q],[x,-.4,q],.1,.08,10)))),'#b7a5d0',{into:CELL});
  k('Pillar cells','Form the tunnel between inner and outer hair cells.',merge(z.flatMap(q=>[cyl([-.5,-.7,q],[-.25,.18,q],.03),cyl([0,-.7,q],[-.22,.18,q],.03)])),'#7fa86f');
  k('Cochlear nerve fibers','Carry the sound signal to the brain.',merge(z.map(q=>tube([[-.75,-.27,q],[-.95,-.5,q],[-1.4,-1.0,q*.5]],.022))),'#f2d43c',{into:'nerve'});
}},
lymphnode:{t:'Lymph node',size:'Usually under 1 cm',i:'A real 3D reference model from the NIH Human Reference Atlas. Nodes filter lymph and swell when fighting infection.',file:'m/micro_lymphnode.json',tis:['spleen-white-pulp','spleen-red-pulp','thymus-thymus-lobule'],desc:{
  Yao_afferent_lymphatic_vessel:['Afferent lymph vessels','Bring lymph into the node.','#9fcf86',.95],Yao_capsule_of_lymph_node:['Capsule','Fibrous outer shell. Stretching it during an infection makes a node tender.','#e7d3b8',.22],Yao_follicles:['Follicles','Round clusters where B cells multiply and learn to make better antibodies.','#6a8fd8',1,CELL],Yao_efferent_lymph_node:['Efferent lymph vessel','Carries filtered lymph and immune cells out.','#5fa45c',.95],Yao_medulla_of_lymph_node:['Medulla','Inner region with antibody-making plasma cells and macrophages.','#c98fb8',.9,CELL],Yao_paracortex:['Paracortex','Zone where T cells meet cells carrying samples of germs.','#e6a457',.5,CELL],Yao_blood_vasculature:['Blood vessels','Lymphocytes enter the node from the blood through special venules here.','#c8272d',1,'blood']}},
lymphoid:{alias:'lymphnode'},
testis:{t:'Testis tubule, magnified',size:'Tubule about 0.2 mm across',i:'Sperm are made in coiled tubes, moving from the wall toward the center over about 74 days.',b(k){
  const ring=(n,r,s,sq=1,j=0)=>merge([-.35,0,.35].flatMap((y,q)=>Array.from({length:n},(_,i)=>{const a=(i+.5*q)/n*6.283+j;return S(Math.cos(a)*r,y,Math.sin(a)*r,s,1,sq,1,10)})));
  k('Basement membrane and myoid cells','Outer wall that gently squeezes the tube.',shell(1.12,1.18,1.0),'#e6c79c',{o:.6});
  k('Spermatogonia','Stem cells against the wall that divide to start new sperm.',ring(26,1.02,.075),'#5a6fc0',{into:CELL});
  k('Spermatocytes','Cells undergoing meiosis, which halves the number of chromosomes.',ring(20,.82,.095),'#8f6ad0',{into:CELL});
  k('Spermatids','Young sperm changing shape.',ring(20,.6,.055),'#d07ab0',{into:CELL});
  k('Sperm','Released into the center of the tube. They mature in the epididymis.',many(20,i=>{const a=i*2.4,r=rr(.15,.4),y=rr(-.45,.5);return merge([S(Math.cos(a)*r,y,Math.sin(a)*r,.032,1.5,.8,1,8),tube([[Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a)*r*.7,y+.08,Math.sin(a)*r*.7+.06],[Math.cos(a)*r*.3,y-.02,Math.sin(a)*r*.3+.12]],.007,12,5)])}),'#f2efe6');
  k('Sertoli cells','Tall nurse cells that feed developing sperm.',merge(Array.from({length:9},(_,i)=>{const a=i/9*6.283;return cyl([Math.cos(a)*1.05,.1,Math.sin(a)*1.05],[Math.cos(a)*.55,.1,Math.sin(a)*.55],.09,.04,10)})),'#7fb58a',{into:CELL});
  k('Leydig cells','Between the tubes, they make testosterone.',merge(Array.from({length:12},(_,i)=>{const a=i*.35;return blob(Math.cos(a)*1.38,rr(-.3,.3),Math.sin(a)*1.38,.09,.15,3,3)})),'#e9a04a',{into:CELL});
  k('Capillary','Brings hormones that control sperm production.',tube([[1.5,-.5,.4],[1.42,0,.75],[1.5,.55,.6]],.05),'#c8272d',{into:'blood'});
}},
ovary:{t:'Ovarian follicle, magnified',size:'Up to about 2 cm when ripe',i:'A fluid-filled follicle nurturing an egg before ovulation, cut open.',b(k){
  const half=(r)=>at(new THREE.SphereGeometry(r,48,32,0,Math.PI),0,0,0,0,Math.PI,0);
  k('Theca','Outer layers that make the starting material for estrogen.',half(1.15),'#c86a5a',{side:1});
  k('Granulosa cells','Line the follicle, feed the egg and make estrogen.',merge(Array.from({length:230},(_,i)=>{const q=Math.acos(1-2*(i+.5)/230),a=i*2.4,d=[Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a)];return d[2]>.1?null:S(d[0]*1.03,d[1]*1.03,d[2]*1.03,.07,1,1,1,8)}).filter(Boolean)),'#e9b0a6',{into:CELL});
  k('Antrum','Fluid space that swells until the follicle bursts at ovulation.',half(.94),'#a9cfd8',{o:.35,side:1});
  k('Cumulus and corona radiata','Cells surrounding the egg that leave the ovary with it.',many(60,()=>{const a=R()*6.3,q=Math.acos(rr(-1,1));return S(-.5+.37*Math.sin(q)*Math.cos(a),-.35+.37*Math.cos(q),-.25+.37*Math.sin(q)*Math.sin(a),.06,1,1,1,8)}),'#e2958a',{o:.55,into:CELL});
  k('Zona pellucida','Clear coat around the egg. It lets one sperm through, then hardens.',S(-.5,-.35,-.25,.29,1,1,1,28),'#f4e9f0',{o:.35});
  k('Egg cell (oocyte)','One of the largest human cells, about 0.1 mm wide and just visible to the eye.',S(-.5,-.35,-.25,.23,1,1,1,28),'#f0c04f',{o:.75,into:CELL});
  k('Egg nucleus','Carries half of the genetic instructions for a baby.',S(-.46,-.3,-.18,.08),'#5b3a94',{into:'nucleus'});
}},
uterus:{t:'Lining of the uterus, magnified',size:'Lining 1–15 mm thick',i:'The lining thickens each month and is shed as a period.',b(k){
  k('Surface epithelium','Single layer of cells where an embryo can implant.',wavy(2.7,1,1.0,.08,[.03,.03]),'#efb3ac',{into:CELL});
  k('Functional layer','Grows under estrogen and progesterone and is shed during menstruation.',box(0,.42,-.25,2.7,1.05,.5),'#e58f8d');
  k('Basal layer','Stays behind and regrows the lining.',box(0,-.25,-.1,2.7,.28,.8),'#c9595f');
  k('Uterine glands','Release nutrients that support early pregnancy.',merge([-1,-.35,.3,.95].map(x=>tube([[x,1.0,.1],[x+.06,.6,.12],[x-.05,.3,.12],[x+.06,0,.12],[x,-.28,.12]],.07,50,14))),'#f6d3b0');
  k('Spiral arteries','Coiled arteries that tighten to start a period.',merge([-.68,.62].map(x=>tube(spiral([x,.25,.14],.055,1.1,7,110),.022,200,7))),'#c8272d',{into:'blood'});
  k('Myometrium','Thick smooth muscle. Its contractions cause period cramps and push during labor.',merge(Array.from({length:22},(_,i)=>cyl([-1.35,-.5-(i/6|0)*.17,-.4+(i%6)*.16],[1.35,-.5-(i/6|0)*.17,-.4+(i%6)*.16],.08,.08,10))),'#a8323a');
}},
bladder:{t:'Bladder wall, magnified',size:'Wall 3–5 mm thick',i:'A stretchy, waterproof lining over strong muscle.',b(k){
  k('Umbrella cells','Dome-shaped surface cells that keep urine from seeping back.',merge(Array.from({length:18},(_,i)=>S(-1.15+(i%6)*.46,.72,-.32+(i/6|0)*.32,.25,1,.45,.72))),'#f2c49a',{into:CELL});
  k('Intermediate and basal cells','Slide over each other as the bladder fills, so the lining thins without tearing.',merge(Array.from({length:120},(_,i)=>S(-1.3+(i%20)*.137,.5-((i/20|0)%3)*.12,(i/60|0)?.36:.1,.075,1,1,1,8))),'#dd8f7a',{into:CELL});
  k('Lamina propria','Tissue with vessels and the nerves that signal fullness.',box(0,-.02,0,2.8,.35,.95),'#f0cdbb');
  k('Stretch-sensing nerves','Tell the brain the bladder is filling. Infection irritates them, giving a constant urge to go.',tube([[-1.4,.05,.5],[-.4,.12,.51],[.5,.02,.5],[1.4,.1,.5]],.025),'#f2d43c',{into:'nerve'});
  k('Blood vessels','Supply the wall.',tube([[-1.4,-.08,.5],[0,-.03,.52],[1.4,-.1,.5]],.035),'#c8272d',{into:'blood'});
  k('Detrusor muscle','Relaxes to store urine and squeezes to empty the bladder.',merge(Array.from({length:18},(_,i)=>i%2?cyl([-1.4,-.32-(i/6|0)*.2,-.35+(i%6)*.15],[1.4,-.32-(i/6|0)*.2,-.35+(i%6)*.15],.08,.08,10):tube([[-1.4,-.42-(i/6|0)*.18,-.35+(i%6)*.15],[0,-.32-(i/6|0)*.18,-.3+(i%6)*.15],[1.4,-.42-(i/6|0)*.18,-.35+(i%6)*.15]],.08))),'#b8443f');
}},
prostate:{t:'Prostate gland tissue',size:'Gland about 0.3 mm across',i:'Glands that make part of the fluid in semen, set in smooth muscle.',tis:['prostate-prostate-glandular-acinus'],b(k){
  const c=[[-.6,.35,.42],[.4,.5,.36],[.1,-.45,.45],[-.95,-.55,.28],[1.05,-.2,.32]];
  k('Luminal cells','Make prostatic fluid and the protein PSA measured in blood tests.',merge(c.flatMap(([x,y,r])=>Array.from({length:60},(_,i)=>{const q=Math.acos(1-2*(i+.5)/60),a=i*2.4,d=[Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a)];return d[2]>.35?null:S(x+d[0]*r*.8,y+d[1]*r*.8,d[2]*r*.8,r*.15,1,1,1,8)}).filter(Boolean))),'#d98b9a',{into:CELL});
  k('Basal cells','Outer layer of the gland. Its loss is a clue to cancer under the microscope.',merge(c.flatMap(([x,y,r])=>Array.from({length:60},(_,i)=>{const q=Math.acos(1-2*(i+.5)/60),a=i*2.4,d=[Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a)];return d[2]>.3?null:S(x+d[0]*r,y+d[1]*r,d[2]*r,r*.08,1,1,1,8)}).filter(Boolean))),'#6a55b0',{into:CELL});
  k('Prostatic fluid','Slightly acidic fluid that helps sperm move.',merge(c.map(([x,y,r])=>S(x,y,0,r*.62,1,1,1,22))),'#e7dfa6',{o:.5});
  k('Smooth muscle stroma','Tightens at ejaculation. Medicines called alpha blockers relax it to ease urine flow.',box(0,-.02,-.5,2.9,1.9,.3),'#c0645c');
}},
cell:{t:'Human cell',size:'About 0.02 mm across',i:'A general cell, cut open. The body has roughly 30 trillion human cells of some 200 or more types.',b(k){
  const cut=(r,sy=.86)=>at(new THREE.SphereGeometry(r,64,40,Math.PI,Math.PI*1.5),0,0,0,0,0,0,1,sy,1);
  k('Cell membrane','Oily double layer studded with proteins that controls what enters and leaves.',cut(1.3),'#e9a58f',{side:1,o:.95});
  k('Cytoplasm','Watery gel filling the cell, where much of its chemistry happens.',cut(1.24),'#f4d3c0',{side:1,o:.35});
  k('Nuclear envelope','Double membrane around the nucleus, with pores that control traffic.',at(new THREE.SphereGeometry(.5,48,32,Math.PI,Math.PI*1.5),0,0,0,0,0,0),'#7a5bb8',{side:1,into:'nucleus'});
  k('Chromatin','DNA wrapped around proteins. Each cell packs in about 2 meters of it.',tube(Array.from({length:60},()=>{const a=R()*6.3,q=Math.acos(rr(-1,1)),r=.42*Math.cbrt(R());return V(r*Math.sin(q)*Math.cos(a),r*Math.cos(q),r*Math.sin(q)*Math.sin(a))}),.018,500,6),'#4a3a9a',{into:'nucleus'});
  k('Nucleolus','Where ribosomes are made.',S(.08,.06,.1,.14),'#e06a8c');
  k('Rough endoplasmic reticulum','Folded sheets dotted with ribosomes, where proteins for export are made.',merge([.6,.69,.78].flatMap((r,i)=>[at(new THREE.SphereGeometry(r,40,16,Math.PI*.94,Math.PI*.8,Math.PI*.3,Math.PI*.42),0,0,0),many(50,()=>{const a=Math.PI*.94+R()*Math.PI*.8,q=Math.PI*.3+R()*Math.PI*.42;return S(-r*1.02*Math.cos(a)*Math.sin(q),r*1.02*Math.cos(q),r*1.02*Math.sin(a)*Math.sin(q),.014,1,1,1,5)})])),'#4f8fc0',{side:1});
  k('Smooth endoplasmic reticulum','Tubes that make fats and break down drugs.',merge(Array.from({length:7},(_,i)=>tube(Array.from({length:7},(_,j)=>V(.35+.1*j+.05*Math.sin(i+j*2),-.72+.07*i+.05*Math.cos(j*2+i),.25+.07*Math.sin(j+i*2))),.024,40,7))),'#7fc0d0');
  k('Golgi apparatus','Stack that finishes, sorts and ships proteins.',merge([0,1,2,3,4].map(i=>at(new THREE.TorusGeometry(.42-i*.02,.028,8,40,1.5),.62-i*.075,.62-i*.045,.3,.2,-.5,.2,1,1,3.2))),'#f0a83c');
  const mt=[[.95,-.1,.15],[.3,-.92,.2],[-.25,-.85,.45],[.75,.25,.55],[-.2,.9,.35],[.1,.72,.62]];
  k('Mitochondria','Turn food and oxygen into ATP, the cell\'s fuel. They carry their own DNA, passed on by the mother.',merge(mt.map((p,i)=>at(new THREE.CapsuleGeometry(.075,.2,8,16),...p,i,i*2,i*1.3))),'#e8683a',{into:'mito'});
  k('Lysosomes','Recycling centers filled with digestive enzymes.',many(8,i=>S([.7,.95,.2,-.35,.55,.85,-.05,.45][i],[-.45,.3,-.68,.75,.85,-.35,-1.0,-.25][i],[.45,.35,.6,.5,.25,-.1,.15,.75][i],.06)),'#5fae62');
  k('Peroxisomes','Break down fatty acids and neutralize harmful molecules.',many(6,i=>S([1.05,.6,-.1,.35,.9,.15][i],[.1,-.65,-.7,.55,.5,.98][i],[.35,.35,.75,.75,.1,.1][i],.04)),'#c9d35a');
  k('Centrosome','Organizes the cell skeleton and helps pull chromosomes apart when the cell divides.',merge([cyl([.52,.3,.42],[.62,.38,.42],.03),cyl([.6,.27,.42],[.6,.27,.54],.03)]),'#d64f9a');
  k('Cytoskeleton','Protein tracks and cables that give shape, move the cell and carry cargo.',many(22,i=>{const a=R()*6.3,q=Math.acos(rr(-1,1)),d=[Math.sin(q)*Math.cos(a),Math.cos(q)*.86,Math.sin(q)*Math.sin(a)];return tube([[.6*d[0],.6*d[1],.6*d[2]],[.9*d[0]+.05,.9*d[1],.9*d[2]],[1.2*d[0],1.2*d[1],1.2*d[2]]],.007,8,4)}),'#cfe0d8');
  k('Free ribosomes','Tiny machines that build proteins from genetic instructions.',many(110,()=>{const a=R()*6.3,q=Math.acos(rr(-1,1)),r=rr(.65,1.18);return S(r*Math.sin(q)*Math.cos(a),r*Math.cos(q)*.86,r*Math.sin(q)*Math.sin(a),.012,1,1,1,5)}),'#3b4a7a');
}},
mito:{t:'Mitochondrion',size:'About 0.002 mm long',i:'The power plant of the cell, cut lengthwise.',b(k){
  const cap=(r,h)=>at(new THREE.CapsuleGeometry(r,h,16,48),0,0,0,0,0,Math.PI/2),hf=g=>{const p=g.toNonIndexed(),a=p.attributes.position,n=p.attributes.normal,o=[],m=[];for(let i=0;i<a.count;i+=3){if((a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3<.12)for(let j=0;j<3;j++){o.push(a.getX(i+j),a.getY(i+j),a.getZ(i+j));m.push(n.getX(i+j),n.getY(i+j),n.getZ(i+j))}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(o,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(m,3));return q};
  k('Outer membrane','Smooth outer skin.',hf(cap(.72,1.5)),'#e8683a',{side:1});
  k('Inner membrane','Carries the energy-making proteins.',hf(cap(.64,1.46)),'#f3a35c',{side:1});
  k('Cristae','Folds of the inner membrane that make room for more energy production.',merge(Array.from({length:11},(_,i)=>at(new THREE.CapsuleGeometry(.05,.62,6,14),-1.0+i*.2,(i%2?.16:-.16),-.05,0,0,rr(-.12,.12),1,1,7))),'#d9532f');
  k('ATP synthase','Rotating protein that makes ATP. You recycle roughly your own body weight in ATP each day.',many(44,i=>S(-1.0+(i/4|0)*.2+.065*(i%2?1:-1),rr(-.35,.35),.32,.024,1,1,1,8)),'#ffe08a');
  k('Mitochondrial DNA','Small rings of DNA, separate from the nucleus.',merge([torus(-.7,.1,.4,.08,.012,.3),torus(.55,-.15,.42,.08,.012,-.3)]),'#4a3a9a',{into:'dna'});
}},
nucleus:{t:'Nucleus and chromosome',size:'Nucleus about 0.006 mm across',i:'Most human cells hold 46 chromosomes. Here one is unraveled down to its DNA.',b(k){
  k('Nuclear envelope','Double membrane separating DNA from the rest of the cell.',at(new THREE.SphereGeometry(1.05,48,32,0,Math.PI),-.75,0,-.35,0,Math.PI,0),'#8f76c9',{side:1});
  k('Nuclear pores','Gateways for RNA and proteins.',merge(Array.from({length:70},(_,i)=>{const q=Math.acos(1-2*(i+.5)/70),a=i*2.4,d=V(Math.sin(q)*Math.cos(a),Math.cos(q),Math.sin(q)*Math.sin(a));if(d.z>-.03)return null;const g=new THREE.TorusGeometry(.045,.014,6,14);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,0,1),d));return at(g,-.75+d.x*1.04,d.y*1.04,-.35+d.z*1.04)}).filter(Boolean)),'#f0c04f');
  k('Nucleolus','Makes the parts of ribosomes.',S(-1.15,-.25,-.55,.22),'#e06a8c');
  const arm=(sx,sy)=>at(new THREE.CapsuleGeometry(.12,.55,10,22),-.5+sx*.17,sy*.42,.15,0,0,-sx*sy*.28);
  k('Chromatids','Two identical copies of the DNA, made before a cell divides.',merge([arm(-1,1),arm(-1,-1),arm(1,1),arm(1,-1)]),'#4f63c4');
  k('Centromere','Pinch point where the copies are joined and pulled apart.',S(-.5,0,.15,.13,1.25,.8,1),'#e8683a');
  k('Telomeres','Protective caps at the tips. They shorten as cells age.',merge([[-1,1],[-1,-1],[1,1],[1,-1]].map(([x,y])=>S(-.5+x*.27,y*.78,.15,.115,1,.7,1))),'#66bb8a');
  const path=t=>V(-.2+1.9*t,-.55+.9*t+.28*Math.sin(t*9),.15+.2*Math.cos(t*9));
  k('Histones','Spools that DNA winds around. Chemical tags on them help switch genes on and off.',many(11,i=>{const p=path(.12+i*.075);return at(new THREE.CylinderGeometry(.075,.075,.075,16),p.x,p.y,p.z,.4+i*.6,0,.6)}),'#e9a04a');
  k('DNA thread','Wraps nearly twice around each spool, like beads on a string.',tube(Array.from({length:220},(_,i)=>{const t=i/219,c=path(t),a=t*2*Math.PI*24;const f=t<.08||t>.92?.02:.1;return V(c.x+f*.6*Math.cos(a),c.y+f*Math.sin(a),c.z+f*.8*Math.cos(a+.8))}),.016,900,6),'#4a3a9a',{into:'dna'});
}},
dna:{t:'DNA double helix',size:'0.000002 mm wide',i:'The instructions for the body, about 3 billion letter pairs long. Below this level is chemistry: atoms of carbon, hydrogen, oxygen, nitrogen and phosphorus.',b(k){
  // B-DNA: right-handed, about 10.5 pairs per turn, strands offset to leave a wide and a narrow groove
  const n=32,rise=.1,tw=2*Math.PI/10.5,off=2.6,rad=.48,p=(i,s)=>{const a=-i*tw+(s?off:0);return V(Math.cos(a)*rad,(i-(n-1)/2)*rise,Math.sin(a)*rad)};
  const seq='ATGCGTACCTGAAGTCCATGCGATTACGGCTA';
  k('Sugar–phosphate backbone, strand 1','One side of the twisted ladder. The two strands run in opposite directions.',tube(Array.from({length:n},(_,i)=>p(i,0)),.05,260,10),'#d1564b');
  k('Sugar–phosphate backbone, strand 2','The other side of the ladder.',tube(Array.from({length:n},(_,i)=>p(i,1)),.05,260,10),'#4b78c8');
  const half={A:[],T:[],G:[],C:[]},hb=[],pr={A:'T',T:'A',G:'C',C:'G'};
  for(let i=0;i<n;i++){const a=p(i,0),b=p(i,1),d=b.clone().sub(a),q=seq[i],big=q=='A'||q=='G',m=big?.57:.43,A=a.clone().addScaledVector(d,m-.03),B=a.clone().addScaledVector(d,m+.03);half[q].push(cyl(a.toArray(),A.toArray(),.036,.036,10));half[pr[q]].push(cyl(B.toArray(),b.toArray(),.036,.036,10));for(let j=0;j<(q=='G'||q=='C'?3:2);j++)hb.push(at(new THREE.SphereGeometry(.011,6,5),a.x+d.x*m,a.y+(j-1)*.024,a.z+d.z*m))}
  k('Adenine (A)','One of the four letters. Always pairs with thymine.',merge(half.A),'#e9b13c');k('Thymine (T)','Pairs with adenine.',merge(half.T),'#5fb389');k('Guanine (G)','Pairs with cytosine.',merge(half.G),'#9c6fd0');k('Cytosine (C)','Pairs with guanine.',merge(half.C),'#e58bb0');
  k('Hydrogen bonds','Weak links between the letters, two for A–T and three for G–C, so the ladder can unzip for copying.',merge(hb),'#ffffff');
}}
};
function vessel(k,art){const m=art?.3:.12,a0=.5,a=4.3,cut=(r1,r2,h)=>at(shell(r1,r2,h,a0,a),0,0,0,0,0,Math.PI/2);let r=.55;
  k('Endothelium','Single layer of cells lining every blood vessel. It keeps blood flowing smoothly; damage here starts artery disease.',at(shell(r-.025,r,2.7,a0,a),0,0,0,0,0,Math.PI/2),'#f2b8a8',{into:CELL});
  k('Endothelial cell nuclei','Flat nuclei bulging slightly into the vessel.',many(26,()=>{const t=a0+.2+R()*(a-.4),x=rr(-1.25,1.25);return S(x,-Math.cos(t+Math.PI/2+Math.PI/2)*0+(r-.03)*Math.cos(t),(r-.03)*Math.sin(t)*-1,.04,1.6,.7,.9,8)}),'#5b3a94',{into:'nucleus'});
  if(art)k('Internal elastic lamina','Springy sheet that lets the artery stretch with each heartbeat.',cut(r,r+.04,2.55),'#7fc0a0');
  k('Tunica media (smooth muscle)',art?'Thick muscle coat that narrows or widens the artery to control blood pressure.':'Muscle coat, much thinner than in an artery.',merge(Array.from({length:art?3:1},(_,j)=>merge(Array.from({length:17},(_,i)=>torus(-1.12+i*.14,0,0,r+.09+j*.1,.052,0,Math.PI/2,0,a))))).applyMatrix4(new THREE.Matrix4().makeRotationX(art?0:0)),'#b8443f',{into:CELL});
  if(art)k('External elastic lamina','Outer springy sheet of a larger artery.',cut(r+m+.06,r+m+.09,2.2),'#6fb091');
  k('Tunica adventitia','Outer coat of collagen that anchors the vessel and stops it over-stretching.',cut(r+m+.1,r+m+.24,2.0),'#ead9bf');
  k('Vasa vasorum','Tiny vessels that feed the wall of the larger one.',merge([0,1,2].map(i=>{const t=1.4+i*1.1,R2=r+m+.25;return tube([[-.95,R2*Math.cos(t),-R2*Math.sin(t)],[0,R2*Math.cos(t+.12),-R2*Math.sin(t+.12)],[.95,R2*Math.cos(t),-R2*Math.sin(t)]],.022)})),'#d8343a');
  k('Red blood cells','Carry oxygen.',many(38,()=>{const q=R()*6.3,s=.38*Math.sqrt(R());return rbc(rr(-1.5,1.7),Math.cos(q)*s,Math.sin(q)*s,.095)}),art?'#d3222a':'#8e2338',{into:'blood'});
  k('White blood cell','Patrols the blood for infection and can squeeze out through the wall.',blob(.7,.12,.2,.13,.08,6,4),'#eee6f2',{into:'blood'});
  k('Platelets','Plug leaks and start clotting.',many(12,()=>blob(rr(-1.4,1.5),rr(-.3,.3),rr(-.3,.3),.028,.3,4,2)),'#f0cf7d',{into:'blood'});
  if(!art)k('Valve','Paired flaps that open toward the heart and shut to stop backflow. Failing valves lead to varicose veins.',merge([1,-1].map(s=>{const g=new THREE.SphereGeometry(.5,28,14,0,Math.PI,0,Math.PI/2);return at(g,-.35,s*.26,0,0,0,-Math.PI/2+s*.25,.9,1.1,.85)})),'#f7dccb',{side:1,o:.9});
}
export const MAP=(p)=>{const [,n,,l,k,g]=p,s=(n+' '+g).toLowerCase();
  if(l=='skin')return'skin'; if(l=='muscle')return'muscle'; if(l=='heart')return /valve|leaflet/.test(s)?'tendon':'cardiac';
  if(l=='bone')return k=='cart'?'cartilage':'bone'; if(l=='fascia'||l=='attach')return'tendon'; if(l=='joint')return k=='disc'?'cartilage':'tendon';
  if(l=='artery')return'artery'; if(l=='vein')return'vein'; if(l=='nerve')return'nerve'; if(l=='brain')return k=='csf'||k=='dura'?'cell':'neuron';
  if(l=='lymph')return'lymphnode'; if(l=='resp')return k=='airway'?'alveolus':'alveolus'; if(l=='endo')return'thyroid';
  if(l=='sense')return k=='ear'?(/cochlea/.test(s)?'corti':'cell'):/eye|retina|macula|fovea|disc|choroid|sclera/.test(s)?'retina':'gland';
  if(l=='urin')return /kidney|renal|calyx/.test(s)?'nephron':'bladder';
  if(l=='digest'){if(k=='liver')return'liver';if(/stomach/.test(s))return'stomach';if(k=='gland')return'gland';if(k=='gut')return /oesoph/.test(s)?'bladder':'villus';return k=='mouth'?'cell':k=='omentum'?'cell':'villus'}
  if(l=='repro'){if(/prostat|seminal colli/.test(s)&&!/duct/.test(n))return'prostate';if(/testis|epidid/.test(s))return'testis';if(/^ovary/.test(n.toLowerCase()))return'ovary';if(/uter|cervi|fundus|cornua|fimbri/.test(s)&&!/ligament|meso|pouch/.test(s))return'uterus';if(/lobes|lactif|breast|areol|nipple/.test(s))return'gland';return'cell'}
  return'cell'};
export function buildScene(key){let s=SCENES[key];if(s.alias)s=SCENES[key=s.alias];seed=7;const items=[],root=new THREE.Group();
  const k=(n,d,geo,col,o={})=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.55,metalness:0,transparent:!!o.o,opacity:o.o||1,depthWrite:!o.o||o.o>.8,side:o.side?THREE.DoubleSide:THREE.FrontSide}));m.userData={i:items.length};if(o.o)m.renderOrder=2;geo.computeBoundingBox();items.push({n,d,mesh:m,into:o.into,col,base:o.o||1});root.add(m)};
  if(s.b)s.b(k);return{key,s,root,items,k}}
