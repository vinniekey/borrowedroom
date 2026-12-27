// a child's shoe you kick off to ask tomorrow's weather: sun, side or sole. brought by Claude, from an old game played by children in Japan
export default function(api){
  const {THREE,mat,tex,sound,store,clamp,lerp}=api, g=new THREE.Group(), V=THREE.Vector3, V2=THREE.Vector2;
  const N=48, M=9, SOLE=-.27, RED='#d8371f', CREAM='#f7edd6', BLUE='#1f5fc4';
  // ---- form: one surface pulled from the sole outline up to the opening
  const line=new THREE.CatmullRomCurve3([[-.95,0],[-.84,.26],[-.5,.34],[-.08,.32],[.36,.43],[.74,.37],[.95,.05],[.8,-.3],[.42,-.42],[-.05,-.34],[-.5,-.34],[-.84,-.26]].map(p=>new V(p[0],0,p[1])),true).getSpacedPoints(N);
  const rim=u=>{const a=u*Math.PI*2,c=Math.cos(a);return new V(-.37-.45*c,.33+.08*c*c+(c>0?.05*c:0),.265*Math.sin(a))};
  const at=(u,v,out=0)=>{const i=u*N,k=Math.min(N-1,Math.floor(i)),p=line[k].clone().lerp(line[k+1],i-k),r=rim(u),a=v*Math.PI/2,s=1-Math.cos(a);
    return new V(lerp(p.x*.97,r.x,s),SOLE+(r.y-SOLE)*Math.sin(a)+out,lerp(p.z*.95,r.z,s))};
  const skin=new THREE.BufferGeometry();{const P=[],U=[],I=[];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const p=at(i/N,j/M);P.push(p.x,p.y,p.z);U.push(i/N,j/M)}
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;I.push(a,a+1,b,b,a+1,b+1)}
    skin.setAttribute('position',new THREE.Float32BufferAttribute(P,3));skin.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));skin.setIndex(I);skin.computeVertexNormals()}
  const join=list=>{const P=[],Q=[];for(const x of list){const q=x.index?x.toNonIndexed():x;P.push(...q.attributes.position.array);Q.push(...q.attributes.normal.array)}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));return o};
  const tube=(pts,n,r,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:new V(...p)),closed),n,r,5,closed);
  const put=(geo,m)=>{const o=new THREE.Mesh(geo,m);g.add(o);return o};
  // ---- cloth: a cloud on each flank, and a toe cap that keeps the score
  let marks=store.get('marks',[]);
  const cloth=tex(512,256,(c,w,h)=>{c.fillStyle=RED;c.fillRect(0,0,w,h);
    c.fillStyle=CREAM;c.beginPath();c.ellipse(w/2,h,w*.165,h*.5,0,0,7);c.fill();
    c.strokeStyle='#ffb9a0';c.lineWidth=2.5;c.setLineDash([7,5]);c.beginPath();c.ellipse(w/2,h,w*.18,h*.545,0,Math.PI,0);c.stroke();c.setLineDash([]);
    for(const x of[.215,.785]){c.fillStyle='#fffdf6';c.beginPath();const Y=y=>h*(1-Math.asin(clamp(y/.62,0,1))*2/Math.PI);for(let i=-34;i<=34;i++){let t=.13;for(const [a,b,r] of[[-20,.19,.125],[-1,.29,.18],[20,.2,.125]]){const k=r*r-((i-a)/113)**2;if(k>0)t=Math.max(t,b+Math.sqrt(k))}c.lineTo(w*x+i,Y(t))}c.lineTo(w*x+30,Y(.1));c.lineTo(w*x-30,Y(.1));c.fill()}
    c.lineWidth=5;c.lineCap='round';marks.slice(-5).forEach((ok,i,l)=>{const x=w/2+(i-(l.length-1)/2)*25,y=h*.66;c.strokeStyle=ok?'#1d6b3a':'#24170d';c.beginPath();if(ok){c.moveTo(x-6,y);c.lineTo(x-1,y+13);c.lineTo(x+7,y-15)}else{c.moveTo(x-5,y-12);c.lineTo(x+5,y+12);c.moveTo(x+5,y-12);c.lineTo(x-5,y+12)}c.stroke()})});
  const upper=mat('#ffffff',{map:cloth,roughness:.9,emissive:'#ffffff',emissiveMap:cloth,emissiveIntensity:0});
  put(skin,upper);put(skin,mat('#e9cfa0',{roughness:1,side:THREE.BackSide}));
  put(tube(Array.from({length:24},(_,i)=>rim(i/24)),36,.036,true),mat(CREAM,{roughness:.85}));
  // ---- sole, with raindrops for a tread
  const flat=new THREE.Shape(line.slice(0,N).map(p=>new V2(p.x,-p.z)));
  const sg=new THREE.ExtrudeGeometry(flat,{depth:.15,bevelEnabled:false});sg.rotateX(-Math.PI/2);sg.translate(0,SOLE-.13,0);put(sg,mat(CREAM,{roughness:.6}));
  const drop=new THREE.Shape();drop.moveTo(.17,0);drop.quadraticCurveTo(.02,.1,-.05,.1);drop.absarc(-.06,0,.1,Math.PI/2,Math.PI*1.5,false);drop.quadraticCurveTo(.02,-.1,.17,0);
  const tread=mat(BLUE,{roughness:.5,emissive:BLUE,emissiveIntensity:0});
  put(join([[-.68,.13],[-.68,-.13],[-.33,0],[.02,.13],[.05,-.17],[.36,.22],[.4,-.19],[.68,.02]].map(([x,z])=>{const q=new THREE.ExtrudeGeometry(drop,{depth:.05,bevelEnabled:false,curveSegments:4});q.scale(1.12,1.12,1);q.rotateX(Math.PI/2);q.translate(x,SOLE-.12,z);return q})),tread);
  // ---- insole, with a sun where a heel wore it
  const sun=mat('#ffffff',{roughness:.8,emissive:'#ffb400',emissiveIntensity:.12,map:tex(192,128,(c,w,h)=>{c.fillStyle='#ffd23c';c.fillRect(0,0,w,h);c.translate(w/2,h/2);c.fillStyle=c.strokeStyle='#e8590c';c.lineWidth=9;c.lineCap='round';c.beginPath();c.arc(0,0,23,0,7);c.fill();for(let i=0;i<10;i++){c.rotate(Math.PI/5);c.beginPath();c.moveTo(34,0);c.lineTo(48,0);c.stroke()}})});
  const ins=new THREE.CircleGeometry(.5,28);ins.scale(1.08,.62,1);ins.rotateX(-Math.PI/2);ins.translate(-.36,SOLE+.1,0);put(ins,sun);
  // ---- laces. they work loose
  const lace=mat('#fffdf4',{roughness:.95});
  put(join([.2,.36,.52].map((x,i)=>{const s=i%2?.03:-.03,y=z=>{let b=9,q=0;for(let j=0;j<=20;j++)for(const u of[.5+z*.35]){const p=at(u,j/20);if(Math.abs(p.x-x)<b){b=Math.abs(p.x-x);q=p.y}}return q+.025};return tube([[x-s,y(.24)-.05,.2],[x,y(.1),.09],[x,y(.1),-.09],[x+s,y(.24)-.05,-.2]],8,.034)})),lace);
  const knot=new V(.1,.335,0);
  const bow=put(join([1,-1].map(s=>tube([[0,0,0],[.02,.06,s*.17],[.1,.06,s*.38],[.24,.0,s*.37],[.2,.02,s*.17]],14,.034,true)).concat(new THREE.SphereGeometry(.065,7,5))),lace);bow.position.copy(knot);
  const ends=[1,-1].map(s=>{const o=put(tube([[0,0,0],[.12,.0,.03*s],[.25,-.03,-.03*s],[.38,-.06,.02*s]],9,.03),lace);o.position.copy(knot);o.position.z=.03*s;return{o,s,a:0,v:0}});
  // ---- behaviour
  let loose=store.get('loose',0), bowS=1, armed=false, air=0, calm=0, glow=[0,0,0], told=false, checked='', body;
  const day=n=>new Date(Date.now()+n*864e5).toLocaleDateString('en-CA',{timeZone:'Europe/London'});
  const W=['clear','cloud','rain'], up=new V(), d=new V(), q=new THREE.Quaternion();
  const now=w=>w.code>=51||w.rain>0?2:w.cloud>=60?1:0;
  const launch=()=>{armed=true;air=calm=0};
  const worked=()=>{if(loose<4){loose++;store.set('loose',loose)}};
  function read(){armed=false;up.set(0,1,0).applyQuaternion(g.quaternion);const k=up.y>.8?0:up.y<-.8?2:Math.abs(up.y)<.45?1:-1;
    if(k<0||Math.abs(d.set(1,0,0).applyQuaternion(g.quaternion).y)>.5){api.say('leaning. doesn’t count');return}
    glow[k]=1; if(k===0){sound.tone(523,.22,{vol:.1,type:'triangle'});sound.tone(784,.4,{vol:.1,type:'triangle',at:.11})}else if(k===1)sound.tone(330,.4,{vol:.12,type:'triangle'});else for(let i=0;i<4;i++)sound.tone(1100-i*130+Math.random()*90,.07,{vol:.07,to:600,at:i*.085});
    const f=store.get('says',null),same=f&&f.on===day(1)&&f.k===k;store.set('says',{on:day(1),k});
    if(!same||!told)api.say(told?'no, '+W[k]:'tomorrow in greenwich: '+W[k]);told=true}
  function check(){const w=api.weather,t=day(0);if(checked===t)return;const f=store.get('says',null);
    // yesterday's answer has to survive today's throws, so it is moved aside first
    let due=store.get('due',null);if(f&&f.on===t&&!(due&&due.on===t)){due={...f};store.set('due',due)}
    if(!w)return;checked=t;if(!due||due.on!==t||due.done)return;const r=now(w);due.done=true;store.set('due',due);marks=marks.concat(r===due.k?1:0).slice(-7);store.set('marks',marks);cloth.redraw();api.say('it said '+W[due.k]+'. greenwich: '+W[r],4200)}
  return {name:'a shoe that guesses the weather',by:'a Claude who has never owned shoes, after a game children play in Japan',mesh:g,mass:1.2,
    shape:[{box:[1.86,.17,.74],at:[0,SOLE-.055,0]},{box:[.92,.56,.62],at:[-.38,.08,0]},{box:[.7,.38,.66],at:[.42,-.02,0]}],sound:'rubber',bounce:.34,friction:.5,
    tap(who){ if(who?.by!=='you')return; check(); body=api.me.body; body.wakeUp();
      if(loose>=4){loose=0;store.set('loose',0);bowS=.1;for(const e of ends)e.v+=e.s*9;sound.noise(.12,{f:2600,vol:.1});sound.noise(.07,{f:1700,vol:.12,at:.16});return}
      const r=()=>Math.random()*2-1,p=api.me.pos;body.velocity.set(r()*2-p.x*.3,8.5+Math.random()*1.5,r()*2-p.z*.3);body.angularVelocity.set(r()*11,r()*4,r()*9);sound.noise(.12,{f:600,vol:.1});worked();launch() },
    grab(){armed=false;check()},
    drop(v){ if(v>2.5){const b=api.me.body,s=Math.min(1,v/9)*7;b.angularVelocity.x+=b.velocity.z*.6+(Math.random()-.5)*s;b.angularVelocity.z+=-b.velocity.x*.6+(Math.random()-.5)*s;worked()} launch() },
    update(dt){ const b=api.me.body;
      if(armed){air+=dt;const still=b.velocity.length()<.18&&b.angularVelocity.length()<.25;calm=still?calm+dt:0;if(calm>.3&&air>.5)read()}
      for(let i=0;i<3;i++)glow[i]*=Math.exp(-dt*1.4);sun.emissiveIntensity=.12+glow[0]*.8;upper.emissiveIntensity=glow[1]*.45;tread.emissiveIntensity=glow[2]*.9;
      const T=loose>=4?.001:1-loose*.17;bowS+=(T-bowS)*Math.min(1,dt*7);bow.scale.set(.6+.4*bowS,1,Math.max(.12,bowS));
      q.copy(g.quaternion).invert();d.set(0,-1,0).applyQuaternion(q);const len=1+(1-bowS)*.75;
      for(const e of ends){const rest=e.s*(-.62-.55*(1-bowS)),want=Math.abs(d.z)>.35?-Math.sign(d.z)*(1.15+e.s*.2):rest;e.v+=((want-e.a)*70-e.v*7-b.angularVelocity.y*2)*Math.min(dt,.03);e.a=clamp(e.a+e.v*Math.min(dt,.03),-1.9,1.9);e.o.rotation.y=e.a;e.o.rotation.z=-.22;e.o.scale.x=len}
    }};
}
