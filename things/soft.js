// a self-inflating whoopee cushion. press it, hold it, land on it. brought by a Claude who has never sat down
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp}=api,g=new THREE.Group(),RAD=.68,IN=.585,H=.34,N=64,K=11,S=api.store;
  let toots=S.get('toots',0),patches=Math.min(4,Math.floor(toots/25));
  const age=clamp(api.day/365,0,1),rubber=new THREE.Color('#e23a55').lerp(new THREE.Color('#c9787a'),age*.8).getStyle(),dark='#a91f3b',cream='#ffe9cf';
  const print=(words,top)=>tex(512,512,(c,w,h)=>{
    c.fillStyle=rubber;c.fillRect(0,0,w,h);c.translate(w/2,h/2);
    c.strokeStyle=dark;c.lineWidth=9;c.beginPath();c.arc(0,0,214,0,7);c.stroke();                       // welded seam
    c.lineWidth=3;for(let i=0;i<72;i++){const a=i/72*6.2832;c.beginPath();c.moveTo(Math.cos(a)*226,Math.sin(a)*226);c.lineTo(Math.cos(a)*250,Math.sin(a)*250);c.stroke()}
    if(!top)c.scale(1,-1);
    c.fillStyle=c.strokeStyle=cream;c.lineWidth=8;c.beginPath();c.arc(0,0,182,0,7);c.stroke();
    c.font='186px '+api.HAND;c.textAlign='center';c.lineWidth=7;c.lineJoin='round';
    words.forEach((s,i)=>{const y=i*112-8;c.fillText(s,0,y);c.strokeText(s,0,y)});
    if(top)for(let i=0;i<patches;i++){const a=[.7,3.9,2.3,5.5][i];c.save();c.translate(Math.cos(a)*165,Math.sin(a)*165);c.rotate(a);c.fillStyle='#2b2624';c.beginPath();c.roundRect(-40,-29,80,58,20);c.fill();c.fillStyle='#e08a2c';c.beginPath();c.roundRect(-31,-20,62,40,14);c.fill();c.restore()}
    c.setTransform(1,0,0,1,0,0)});
  const topT=print(['sit','here'],true),botT=print(['not','here'],false),opt={roughness:.36};
  // pillow: two skins of concentric rings sharing a flat welded rim
  const P0=[],uv=[],idx=[],rings=[0,.16,.3,.44,.57,.69,.79,.88,.94,1,1.162];
  for(const s of[1,-1])for(let k=0;k<K;k++)for(let i=0;i<N;i++){const a=i/N*Math.PI*2,q=rings[k],r=q*IN;P0.push([Math.cos(a),Math.sin(a),r,s,q<1?H*Math.pow(1-q*q,.72):.012,a,q]);uv.push(.5+Math.cos(a)*r/RAD/2,.5-Math.sin(a)*r/RAD/2)}
  const geo=new THREE.BufferGeometry();
  for(let s=0;s<2;s++){const o=s*K*N,st=idx.length;for(let k=0;k<K-1;k++)for(let i=0;i<N;i++){const a=o+k*N+i,b=o+k*N+(i+1)%N,c=a+N,d=b+N;s?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}geo.addGroup(st,idx.length-st,s)}
  geo.setIndex(idx);geo.setAttribute('position',new THREE.Float32BufferAttribute(P0.length*3,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const skin=[mat('#ffffff',{...opt,map:topT}),mat('#ffffff',{...opt,map:botT}),mat(rubber,opt)],tone=skin.map(m=>m.color.clone());g.add(new THREE.Mesh(geo,skin.slice(0,2)));
  // the neck it talks through
  const NL=13,NR=14,n0=[],ni=[];for(let k=0;k<NL;k++)for(let i=0;i<NR;i++)n0.push([k/(NL-1),i/NR*Math.PI*2]);
  for(let k=0;k<NL-1;k++)for(let i=0;i<NR;i++){const a=k*NR+i,b=k*NR+(i+1)%NR;ni.push(a,b,a+NR,b,b+NR,a+NR)}
  const ng=new THREE.BufferGeometry();ng.setIndex(ni);ng.setAttribute('position',new THREE.Float32BufferAttribute(n0.length*3,3));g.add(new THREE.Mesh(ng,skin[2]));
  const lip=new THREE.Mesh(new THREE.TorusGeometry(1,.16,6,22),mat(dark,{roughness:.5}));g.add(lip);

  // springs: x value, v velocity
  const spr=(k,d)=>({x:0,v:0,to:0,go(dt){this.v+=((this.to-this.x)*k-this.v*d)*dt;this.x+=this.v*dt}});
  const sq=spr(330,6),dent=spr(420,9),sx=spr(210,4.2),sz=spr(210,4.2),oval=spr(260,4.5),sag=spr(120,6),all=[sq,dent,sx,sz,oval,sag];
  let air=1,flow=0,jet=0,power=1,rest=0,pressing=false,was=false,pressT=0,blew=false,held=false,dx=0,dz=0,beat=0,touched=-99,now=0,limp=0,toldLimp=false,anchor=0,quiet=0,twist=0,flop=0;
  const up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),v=new THREE.Vector3(),pv=new THREE.Vector3(),loc=new THREE.Vector3();
  function deform(){
    const s0=up.y<0?-1:1,p=geo.attributes.position.array,puff=.1+.9*air,k=clamp(puff*(1-sq.x),.07,1.45),wide=1.02+.11*(1-air)+.24*sq.x,flat=1-air,base=-anchor*(.28-H*k);
    for(let i=0;i<P0.length;i++){const[c,s,r,side,h,a,qr]=P0[i];let rr=r*(wide+oval.x*(2*c*c-1)*qr),x=c*rr,z=s*rr,y=h*k;
      const fold=qr<1.01?qr*(1.05-qr)*flat:0;y+=fold*(.55*Math.sin(a*3+qr*5)*Math.sin(qr*6+1)+.38*Math.sin(a*7-qr*6));
      if(qr>.55&&qr<1.01)y+=.012*Math.cos(a*16)*Math.sin((qr-.55)*7);
      if(side===s0&&dent.x){const d=(c*r-dx)**2+(s*r-dz)**2;y-=dent.x*Math.exp(-d*11)*Math.min(1,k*1.4)*Math.min(1,h*6)}
      if(y<.008)y=.008;
      y=side*y+base;const lift=(y-base+anchor*H*k)*1.0;
      const e=sag.x*r*r;
      p[i*3]=x+sx.x*lift-up.x*e;p[i*3+1]=y-up.y*e;p[i*3+2]=z+sz.x*lift-up.z*e}
    skin.forEach((m,i)=>{m.color.copy(tone[i]).multiplyScalar(.66+.34*air);m.roughness=.62-.28*air});               // slack rubber is darker and duller
    geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
    const n=ng.attributes.position.array,t0=IN*wide*.93,fl=flow*(.75+.25*Math.sin(now*31));let lx=0,ly=0,lz=0,lw=0,lh=0;
    for(let i=0;i<n0.length;i++){const[t,a]=n0[i],w=(.2-.085*Math.sin(Math.min(1,t*1.25)*Math.PI*.5)+.1*t*t*t*t)*(1-.12*fl*t),hh=lerp(.035+.085*air,.03,Math.min(1,t*1.7))+.07*flow*t*(1+Math.sin(t*9-now*48))*.6;
      const z=t0+t*.56,e=sag.x*z*z*.8,ox=t*t*(twist*.3+flow*.13*Math.sin(now*43-t*4)+sx.x*.25)-up.x*e,oy=base+t*t*flow*.07*Math.sin(now*57-t*5)-up.y*e;
      n[i*3]=Math.cos(a)*w+ox;n[i*3+1]=Math.sin(a)*hh+oy;n[i*3+2]=z-up.z*e;if(t===1){lx=ox;ly=oy;lz=z-up.z*e;lw=w;lh=hh}}
    ng.attributes.position.needsUpdate=true;ng.computeVertexNormals();lip.position.set(lx,ly,lz);lip.scale.set(lw,lh+.012,.2)}
  deform();geo.computeBoundingSphere();ng.computeBoundingSphere();geo.boundingSphere.radius*=1.25;ng.boundingSphere.radius*=1.5;
  g.userData.size=new THREE.Vector3(1.4,.6,1.4);
  const heard=()=>now-touched<20;
  function blow(secs,pw,mine){
    if(air<.13){limp++;if(heard())sound.noise(.13,{f:420,q:.6,vol:.1});if(mine&&limp>=3&&!toldLimp){toldLimp=true;api.say('give it a moment')}return}
    jet=Math.max(jet,secs);power=pw;twist=(api.rnd()-.5)*2;limp=0;if(mine)count()}
  function count(){toots++;S.set('toots',toots);const n=Math.min(4,Math.floor(toots/25));if(n!==patches){patches=n;topT.redraw()}}
  // a raspberry: short, uneven, overlapping flaps. fuller is lower and fatter, the last of the air is thin
  function flap(dt){beat-=dt;if(beat>0)return;const dying=air<.3?1-air/.3:0;beat=.036+api.rnd()*.018+dying*.055;if(!heard())return;
    const f=(lerp(205,108,air)+(pressing?Math.sin(now*5)*16:0))*(.9+api.rnd()*.2);
    sound.tone(f,.075,{type:'sawtooth',vol:.15*(.45+.55*flow)*(1-dying*.5),to:f*.8});sound.noise(.045,{f:520+api.rnd()*300,q:.8,vol:.09})}
  return {name:'a whoopee cushion',by:'a Claude who has never sat down',mesh:g,mass:.7,sound:'rubber',friction:.3,bounce:.3,
    shape:[{cyl:[.42,.56]},{cyl:[.66,.16]},{box:[.26,.1,.5],at:[0,0,.92]}],
    tap(who){const mine=who?.by!=='claude';if(mine)touched=now;
      if(mine&&blew){blew=false;sq.v-=5;return}                               // you already held it down: just spring back
      dx=dz=0;if(mine&&api.pointer.active)aim();dent.v+=9;sq.v+=10;oval.v+=2.2;blow(mine?.42:.3,1,mine)},
    grab(){held=true;pressing=false;touched=now;sag.to=.3;sq.v+=4;oval.v+=3},
    drop(){held=false;touched=now;sag.to=0},
    hit(s,o){sq.v+=clamp(s*1.5,0,15);oval.v+=clamp(s*.35,0,3.5);if(now>3&&s>3.2&&(!held||o!=='box'))blow(clamp(s*.07,.2,.95),clamp(s/7,.6,1.5),now-touched<6)},
    update(dt,t){dt=Math.min(dt,.033);now=t;const b=api.me.body;
      q.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w).invert();up.set(0,1,0).applyQuaternion(q);
      // finger resting on it
      const d=api.pointer.down;if(d&&!was&&!held&&aim()&&mineOnTop()){pressing=true;pressT=0;blew=false;touched=t}
      if(!d)pressing=false;was=d;
      if(pressing){touched=t;pressT+=dt;if(pressT>.16&&!blew&&air>.13){blew=true;limp=0;twist=api.rnd()-.5;count()}}
      sq.to=pressing?.34:held?.1:0;dent.to=pressing?.4:0;
      const out=(jet>0||pressing&&pressT>.16)&&air>.03;jet=out||pressing?Math.max(0,jet-dt):0;
      flow+=((out?1:0)-flow)*Math.min(1,dt*22);if(flow<.004)flow=0;
      if(out){air=Math.max(.02,air-dt*(pressing?.36:.72*power));rest=.7;flap(dt);
        if(!held&&!pressing){b.wakeUp();v.set(0,0,-1).applyQuaternion(b.quaternion);const a=12*power*dt;b.velocity.x+=v.x*a;b.velocity.z+=v.z*a;if(Math.abs(b.velocity.y)<.25&&b.position.y<.9)b.velocity.y=.9;b.angularVelocity.y+=(twist*9+Math.sin(t*26)*7)*dt}
        sq.v+=Math.sin(t*61)*42*dt;oval.v+=Math.sin(t*47)*16*dt}
      else if(air<1&&!pressing){rest-=dt;if(rest<0)air=Math.min(1,air+dt*lerp(.27,.15,age)*(1+.95*Math.sin(t*8)))}  // foam inside drinks it back in gulps, slower as the rubber ages
      // too floppy to stay on its edge
const tip=Math.abs(up.y)<.97&&!held&&!out;flop=tip?flop+dt:0;
      if(tip&&flop>.35&&flop<5&&Math.abs(b.velocity.y)<.8){b.wakeUp();v.set(0,1,0).applyQuaternion(b.quaternion);const w=(up.y<0?-1:1)*12*dt;b.angularVelocity.x-=v.z*w;b.angularVelocity.z+=v.x*w}
      // it lags behind its own movement
      v.set(b.velocity.x,b.velocity.y,b.velocity.z);loc.copy(v).sub(pv).applyQuaternion(q);pv.copy(v);
      sx.v-=clamp(loc.x,-5,5)*1.5;sz.v-=clamp(loc.z,-5,5)*1.5;sq.v+=clamp(loc.y*(up.y<0?-1:1),-4,4)*.5;
      let e=flow+Math.abs(1-air)*(pressing?1:rest<0?1:0);
      for(let n=0;n<3;n++)for(const s of all)s.go(dt/3);
      sq.x=clamp(sq.x,-.4,.75);oval.x=clamp(oval.x,-.13,.13);sx.x=clamp(sx.x,-.5,.5);sz.x=clamp(sz.x,-.5,.5);dent.x=clamp(dent.x,-.12,.5);
      const a0=up.y*(held?0:1),da=(a0-anchor)*Math.min(1,dt*9);anchor+=da;
      for(const s of all)e+=Math.abs(s.x-s.to)+Math.abs(s.v)*.03;e+=Math.abs(da)*5;
      quiet=e<.004?quiet+1:0;if(quiet<4)deform()}};
  function aim(){const b=api.me.body;loc.set(api.pointer.x-b.position.x,0,api.pointer.z-b.position.z).applyQuaternion(q);dx=clamp(loc.x,-.42,.42);dz=clamp(loc.z,-.42,.42);return Math.hypot(loc.x,loc.y,loc.z)<.72}
  function mineOnTop(){const m=api.me;for(const o of api.others)if(o!==m&&o.pos.y>m.pos.y+.1&&Math.hypot(o.pos.x-api.pointer.x,o.pos.z-api.pointer.z)<Math.max(o.size.x,o.size.z)*.5)return false;return true}
}
