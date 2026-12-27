// a curling stone. lands like a safe, then crosses the box and stops a hair from someone. brought by a Claude who wanted the heaviest thing to be the gentlest
export default function(api){
  const {THREE,mat,tex,sound,clamp,store}=api, V3=THREE.Vector3, g=new THREE.Group(), R=.8, H=.3, HOVER=.03;
  // ---- granite: one planar texture, seen from above
  const granite=tex(512,512,(c,w)=>{let s=11;const r=()=>(s=s*16807%2147483647)/2147483647,m=w/2;
    c.fillStyle='#8b949b';c.fillRect(0,0,w,w);
    for(let i=0;i<60;i++){c.fillStyle=r()<.5?'rgba(60,70,80,.10)':'rgba(225,232,235,.10)';c.beginPath();c.arc(r()*w,r()*w,20+r()*50,0,7);c.fill()}
    for(let i=0;i<2600;i++){const q=r(),z=1.5+r()*r()*6;c.fillStyle=q<.5?'rgba(38,44,52,.75)':q<.85?'rgba(228,232,232,.75)':'rgba(120,92,88,.7)';c.save();c.translate(r()*w,r()*w);c.rotate(r()*3);c.fillRect(-z/2,-z/3,z,z*.66);c.restore()}
    // frosted striking band round the widest part, polished ring inside it
    c.strokeStyle='rgba(232,236,236,.62)';c.lineWidth=20;c.beginPath();c.arc(m,m,m*.93,0,7);c.stroke();
    c.strokeStyle='rgba(30,36,44,.55)';c.lineWidth=5;c.beginPath();c.arc(m,m,m*.865,0,7);c.stroke()});
  const prof=[[0,-.3],[.42,-.3],[.5,-.29],[.7,-.2],[.785,-.09],[.8,0],[.785,.09],[.72,.19],[.62,.255],[.5,.285],[.3,.3],[0,.3]].map(p=>new THREE.Vector2(...p));
  const geo=new THREE.LatheGeometry(prof,44),P=geo.attributes.position,U=geo.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,.5+P.getX(i)/R/2,.5-P.getZ(i)/R/2);
  g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:granite,roughness:.28,metalness:.05})));
  // ---- handle: a red gooseneck on a steel-rimmed plate
  const red=mat('#d3261c',{roughness:.3}),steel=mat('#d9dcdc',{roughness:.25,metalness:.6});
  const add=(ge,m,x,y,z)=>{const o=new THREE.Mesh(ge,m);o.position.set(x,y,z);g.add(o);return o};
  add(new THREE.CylinderGeometry(.35,.36,.04,32),steel,0,.315,0);add(new THREE.CylinderGeometry(.3,.31,.05,32),red,0,.345,0);
  const path=new THREE.CatmullRomCurve3([[-.17,.35,0],[-.27,.47,0],[-.2,.585,0],[.05,.61,0],[.35,.6,0],[.56,.575,0]].map(p=>new V3(...p)));
  add(new THREE.TubeGeometry(path,26,.1,10),red,0,0,0);
  add(new THREE.SphereGeometry(.1,12,8),red,.56,.575,0);
  add(new THREE.CylinderGeometry(.104,.104,.07,14),mat('#f3efe4',{roughness:.6}),.4,.597,0).rotation.z=Math.PI/2+.06;

  // ---- dents it leaves in the cardboard, kept for this visitor
  const dentTx=tex(256,256,(c,w)=>{const m=w/2;c.clearRect(0,0,w,w);
    let q=c.createRadialGradient(m,m,m*.3,m,m,m*.8);q.addColorStop(0,'rgba(70,40,14,.20)');q.addColorStop(1,'rgba(70,40,14,.42)');c.fillStyle=q;c.beginPath();c.arc(m,m,m*.8,0,7);c.fill();
    const ring=(rad,lw,a,b)=>{const l=c.createLinearGradient(m*.35,m*.25,m*1.65,m*1.75);l.addColorStop(0,a);l.addColorStop(.5,'rgba(90,52,20,.12)');l.addColorStop(1,b);c.strokeStyle=l;c.lineWidth=lw;c.beginPath();c.arc(m,m,m*rad,0,7);c.stroke()};
    ring(.78,14,'rgba(40,20,5,.85)','rgba(255,238,208,.95)');ring(.87,6,'rgba(255,234,200,.45)','rgba(48,25,7,.35)');
    c.lineCap='round';c.lineWidth=4;for(const a of[.5,1.7,2.3,3.9,5.2]){c.strokeStyle='rgba(60,32,10,.45)';c.beginPath();c.moveTo(m+Math.cos(a)*m*.86,m+Math.sin(a)*m*.86);c.lineTo(m+Math.cos(a+.05)*m*.96,m+Math.sin(a+.05)*m*.96);c.stroke()}});
  const dentM=new THREE.MeshStandardMaterial({map:dentTx,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2}),dentG=new THREE.PlaneGeometry(1.45,1.45),pool=[];
  let dents=store.get('dents',[]);if(!Array.isArray(dents))dents=[];
  const placeDents=()=>{const par=g.parent;if(!par)return;for(let i=0;i<4;i++){if(!pool[i]){pool[i]=new THREE.Mesh(dentG,dentM);pool[i].rotation.x=-Math.PI/2;pool[i].receiveShadow=true;par.add(pool[i])}
    const d=dents[i];pool[i].visible=!!d;if(d)pool[i].position.set(d[0]*api.room.w,.006+i*.001,d[1]*api.room.h)}};
  const dent=(x,z)=>{const {w,h}=api.room;if(dents.some(d=>Math.hypot(d[0]*w-x,d[1]*h-z)<.35))return;dents.push([+(x/w).toFixed(4),+(z/h).toFixed(4)]);if(dents.length>4)dents.shift();if(touched>-50)store.set('dents',dents);placeDents()};

  // ---- state
  let T=0,touched=-99,held=false,lag=false,on=false,still=0,over=0,thud=-9,thudS=0,land=-9,roar=0,turn=1,go=null,W=0,seen=[],wallN=0,ready=false,again=false;
  const up=new V3(),q=new THREE.Quaternion();
  const gapTo=o=>{const b=api.me.body,a=o.body.aabb;if(o.body.aabbNeedsUpdate)o.body.updateAABB();const p=b.position,dx=Math.max(a.lowerBound.x-p.x,0,p.x-a.upperBound.x),dz=Math.max(a.lowerBound.z-p.z,0,p.z-a.upperBound.z);return Math.hypot(dx,dz)-R};
  const upright=()=>{const b=api.me.body;q.copy(b.quaternion);up.set(0,1,0).applyQuaternion(q);return up.y};
  // walk the bend in advance: how much room does it leave everyone else?
  const boxGap=(o,x,z)=>{const a=o.body.aabb;return Math.hypot(Math.max(a.lowerBound.x-x,0,x-a.upperBound.x),Math.max(a.lowerBound.z-z,0,z-a.upperBound.z))-R};
  const clear=(o,all,tn)=>{let {x,z}=api.me.pos,min=9;const g0=Math.max(boxGap(o,x,z),.5),s0=all.map(b=>boxGap(b,x,z)),{w,h}=api.room;
    for(let i=0;i<90;i++){const gp=boxGap(o,x,z);if(gp<.05)break;const a=tn*.62*clamp(gp/g0,0,1),dx=o.pos.x-x,dz=o.pos.z-z,d=Math.hypot(dx,dz)||1,c=Math.cos(a),n=Math.sin(a);x+=(dx*c-dz*n)/d*.2;z+=(dx*n+dz*c)/d*.2;
      min=Math.min(min,w/2-Math.abs(x)-R+.03,h/2-Math.abs(z)-R+.03);all.forEach((b,j)=>{if(b!==o)min=Math.min(min,boxGap(b,x,z)-Math.min(0,s0[j]-.06))})}return min};
  const choose=()=>{const all=api.others.filter(o=>o.id!==api.id&&o.pos.y<2.4);
    if(!all.length){const {w,h}=api.room,p=api.me.pos,k=wallN++%4;return{x:[w/2,p.x*.4,-w/2,p.x*.4][k],z:[p.z*.4,h/2,p.z*.4,-h/2][k],wall:k}}
    let c=all.filter(o=>!seen.includes(o.id)&&gapTo(o)>.12);if(!c.length){seen=[];c=all.filter(o=>gapTo(o)>.12)}
    c.sort((a,b)=>gapTo(a)-gapTo(b));let best=null,bs=-9;
    const look=l=>{for(const o of l)for(const tn of[turn,-turn]){const m=Math.min(.03,clear(o,all,tn));if(m>bs+.001){bs=m;best={o,tn,shove:m<-.08}}}};
    look(c);if(bs<-.08&&(again=!again))look(all.filter(o=>gapTo(o)>.12&&!c.includes(o))); // nobody new within reach: revisit, or lean on whoever is in the way
    if(best)turn=best.tn;return best};
  const arrive=o=>{const b=api.me.body;b.velocity.set(0,b.velocity.y,0);b.angularVelocity.set(0,0,0);if(go&&T-touched<20){sound.tone(1180,.07,{vol:.035,type:'triangle'});sound.tone(300,.09,{vol:.04})}
    if(o&&!seen.includes(o.id)){seen.push(o.id);const n=api.others.length-1;if(n>2&&seen.length===n)api.say('that is everyone')}go=null};

  const post=()=>{const b=api.me.body;if(b.sleepState===2){on=false;return}const v=b.velocity,w=b.angularVelocity,dt=1/60,u=upright(),y=b.position.y;
    // bottom-heavy: hangs level from its handle, rolls back on to its base
    if(u<.995||held){let ax=-up.z,az=up.x;if(u<-.98)ax=1;const k=held?60:y<1.3?26+(over=Math.min(over+dt,1.5))*60:5;w.x+=ax*k*dt;w.z+=az*k*dt;const d=held?.86:.97;w.x*=d;w.z*=d;if(held)w.y*=.96}
    if(held){on=false;return}
    if(T-land<.2&&v.y>.3)v.y*=.25; // it does not bounce
    const G=b.world.gravity,lean=Math.hypot(G.x,G.z),sp=Math.hypot(v.x,v.z),low=u>.985&&(over=0,true)&&y<H+HOVER+.07&&y>H-.09&&Math.abs(v.y)<.9;
    if(!low){on=false;return}
    if(!on){if(!go&&lean<.8&&sp<.3)return;on=true;still=0}
    if(go){ // a draw: weight judged so it runs out exactly on arrival, bending as it slows
      go.t+=dt;let x,z,gap;if(go.o){x=go.o.pos.x;z=go.o.pos.z;gap=gapTo(go.o)}else{x=go.x;z=go.z;const {w:rw,h:rh}=api.room;gap=(go.wall%2?rh/2-Math.abs(b.position.z):rw/2-Math.abs(b.position.x))-R}
      const dx=x-b.position.x,dz=z-b.position.z,d=Math.hypot(dx,dz)||1;go.d0??=Math.max(gap,.5);
      if(!go.o&&gap<.03||go.t>14||lean>2.5||go.o&&go.o.pos.y>2.4)arrive(go.t>14||lean>2.5?null:go.o);
      else{const a=turn*.62*clamp(gap/go.d0,0,1),cs=Math.cos(a),sn=Math.sin(a),s=Math.min(go.shove?1.2:2.3,(gap<.02?.24:.14)+Math.sqrt(Math.max(0,gap)*1.15)),tx=(dx*cs-dz*sn)/d*s,tz=(dx*sn+dz*cs)/d*s,k=Math.min(1,dt*(s<sp?9:2.2));
        v.x+=(tx-v.x-G.x*dt)*k;v.z+=(tz-v.z-G.z*dt)*k;W=turn*(.25+.55*s)}
      w.y+=(W-w.y)*.1}
    else if(sp>.01){const f=Math.max(0,1-(.42*dt)/sp-.05*sp*dt),c=clamp(w.y,-1,1)*.3*dt/sp;const x=v.x,z=v.z;v.x=x*f+z*c;v.z=z*f-x*c}
    if(!go&&lean<.8&&sp<.07){if((still+=dt)>.25){on=false;return}}else still=0;
    w.x=-up.z*8;w.z=up.x*8;v.y=(H+HOVER-y)*8-G.y*dt}; // rides a film, like the real thing rides meltwater

  const setup=()=>{ready=true;const b=api.me.body;b.world.addEventListener('postStep',post);
    b.world.addEventListener('preStep',()=>{if(held&&lag){b.velocity.scale(.42,b.velocity);lag=false}}); // trails behind your finger
    b.addEventListener('collide',e=>{const o=e.body;if(!o.collisionResponse)return;const n=e.contact.ni,s=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(Math.abs(n.y)>.7){if(o.mass===0&&s>1.5&&!held){land=T;if(s>5){slam(s);dent(b.position.x,b.position.z)}}return}
      if(go&&on){const t=api.others.find(t=>t.body===o);if(t?(t===go.o||go.t>.8&&!go.shove):go.t>(go.shove?3:.6))arrive(t)}});placeDents()};
  const slam=s=>{if(T-thud<.35&&s<thudS+1.5)return;thud=T;thudS=s;const f=clamp((s-3)/8,0,1),p=api.me.pos;if(T-touched<20){sound.tone(74,.34,{vol:.12+.12*f,to:36});sound.noise(.16,{f:130,vol:.2*f,type:'lowpass'})}
    for(const o of api.others){if(o.id===api.id)continue;const dx=o.pos.x-p.x,dz=o.pos.z-p.z,d=Math.hypot(dx,dz)||1,k=f*(1-d/4.5);if(k>.05)api.push(o.id,dx/d*k*.8,Math.min(3,k*5),dz/d*k*.8)}};

  return {name:'a curling stone',by:'a Claude who wanted the heaviest thing in here to be the most careful',mesh:g,mass:6,sound:'stone',friction:.3,bounce:.08,
    shape:[{cyl:[R,H*2]},{box:[.9,.2,.2],at:[.14,.57,0]}],
    tap(who){const b=api.me.body;touched=T;b.wakeUp();if(b.velocity.y>0)b.velocity.y=0;if(who?.by!=='you'){go=null;return} // a poke from claude just sets it sliding
      turn=-turn;if(go?.o)seen.push(go.o.id);const c=choose();go=c&&{...c,t:0}},
    grab(){touched=T;held=true;go=null},
    drop(){touched=T;held=false},
    hit(s,id){if(id!=='box'&&s>6)slam(s*.7)},
    update(dt,t){T=t;lag=true;if(!ready)setup();if(pool[0]&&dents[0]&&Math.abs(pool[0].position.x-dents[0][0]*api.room.w)>.02)placeDents();
      if(on){const v=api.me.body.velocity,s=Math.hypot(v.x,v.z);if(s>.25&&t-roar>.17&&t-touched<20){roar=t;sound.noise(.3,{f:210+s*30,q:.9,vol:clamp(s*.03,0,.09)})}}}};
}
