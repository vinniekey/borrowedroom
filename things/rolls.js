// a gobstopper that wears through its colours exactly where it rolls, and keeps the wear. brought by a Claude who likes evidence
export default function(api){
  const {THREE,mat,tex,sound,store,clamp}=api, g=new THREE.Group();
  const R0=.68,W=512,H=256,N=W*H,SW=96,SH=48,DEEP=10.6,SIG=.18;
  // white sugar, then one colour after another, down to the aniseed in the middle
  const COL=[[250,244,232],[236,64,112],[255,205,40],[36,170,122],[255,122,36],[112,74,184],[250,150,178],[60,178,206],[214,40,44],[190,214,60],[96,54,30]];
  // ---- how worn each point is
  const h=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),nz=new Float32Array(N),grain=new Float32Array(N),speck=new Uint8Array(N),img=new ImageData(W,H),px=img.data;
  const spots=[];for(let i=0;i<70;i++){const y=1-2*(i+.5)/70,a=i*2.39996+Math.sin(i*7.3)*.5,s=Math.sqrt(1-y*y);spots.push([Math.cos(a)*s,y,Math.sin(a)*s,1-(.0007+.0011*((i*37%11)/11)),1+(i*5)%8])}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,u=(i+.5)/W*Math.PI*2,v=(j+.5)/H*Math.PI,s=Math.sin(v),x=-Math.cos(u)*s,y=Math.cos(v),z=Math.sin(u)*s;nx[k]=x;ny[k]=y;nz[k]=z;
    grain[k]=.09*(Math.sin(x*9+y*5)+Math.sin(y*11-z*7+1)+Math.sin(z*10+x*6+2))+.035*(Math.sin(x*31+z*23)+Math.sin(y*37-x*19));
    for(const p of spots)if(x*p[0]+y*p[1]+z*p[2]>p[3]){speck[k]=p[4];break}}
  const paint=k=>{const v=Math.max(0,h[k]+(h[k]>.05?grain[k]*Math.min(1,h[k]):0)),l=Math.min(COL.length-1,v|0),f=v-l,c=l===0&&speck[k]?COL[speck[k]]:COL[l];
    // a pale seam where one layer gives way to the next, then a shaded step
    const seam=l>0&&f<.13?.72:0,sh=l>0&&f<.34&&!seam?.86:1;const o=k*4;px[o]=c[0]*sh+(255-c[0]*sh)*seam;px[o+1]=c[1]*sh+(248-c[1]*sh)*seam;px[o+2]=c[2]*sh+(236-c[2]*sh)*seam;px[o+3]=255};
  const old=store.get('worn',null);
  if(typeof old==='string'&&old.length===SW*SH){const at=(i,j)=>(old.charCodeAt(clamp(j,0,SH-1)*SW+((i+SW)%SW))-35)/8;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=(i+.5)/W*SW-.5,y=(j+.5)/H*SH-.5,a=Math.floor(x),b=Math.floor(y),p=x-a,q=y-b;h[j*W+i]=clamp((at(a,b)*(1-p)+at(a+1,b)*p)*(1-q)+(at(a,b+1)*(1-p)+at(a+1,b+1)*p)*q,0,DEEP)}}
  else for(const [x,y,z,r,d] of[[.30,.80,.52,1.0,5.7],[-.62,-.62,-.48,.85,4.6]]){const l=Math.hypot(x,y,z);for(let k=0;k<N;k++){const a=Math.acos(clamp((nx[k]*x+ny[k]*y+nz[k]*z)/l,-1,1));if(a<r)h[k]=Math.max(h[k],d*(1-(a/r)**1.5))}}
  for(let k=0;k<N;k++)paint(k);
  const map=tex(W,H,c=>c.putImageData(img,0,0));
  const ball=new THREE.Mesh(new THREE.SphereGeometry(R0,44,28),mat('#ffffff',{map,roughness:.36}));g.add(ball);
  let turns=store.get('turns',0),r=R0,dirty=false,unsaved=false,tDraw=0,tSave=0;
  // wear a spot centred on local direction (x,y,z). the deeper it is, the harder it gets
  const wear=(x,y,z,amt,sig)=>{const reach=sig*2.1,cr=Math.cos(reach),v=Math.acos(clamp(y,-1,1)),j0=Math.max(0,Math.floor((v-reach)/Math.PI*H)),j1=Math.min(H-1,Math.ceil((v+reach)/Math.PI*H)),kk=2/(sig*sig),u=Math.atan2(z,-x),m=Math.sin(v),
      span=v<reach+.02||v>Math.PI-reach-.02?W/2:Math.min(W/2,Math.ceil(Math.asin(Math.min(1,Math.sin(reach)/m))/Math.PI/2*W)+1),i0=Math.round(u/Math.PI/2*W);
    for(let j=j0;j<=j1;j++)for(let i=-span;i<span;i++){const k=j*W+((i0+i+W*2)%W),d=nx[k]*x+ny[k]*y+nz[k]*z;if(d<cr)continue;const q=h[k];h[k]=Math.min(DEEP,q+amt*Math.exp((d-1)*kk)/(1+.75*q*q));paint(k)}
    dirty=unsaved=true};
  const resize=()=>{let s=0,n=0;for(let j=4;j<H;j+=8){const w=Math.sin((j+.5)/H*Math.PI);for(let i=4;i<W;i+=8){s+=h[j*W+i]*w;n+=w}}r=R0-.021*s/n;ball.scale.setScalar(r/R0);const b=api.me?.body,q=b?.shapes[0];if(q&&Math.abs(q.radius-r)>.0004){q.radius=r;q.updateBoundingSphereRadius();b.updateBoundingRadius();b.aabbNeedsUpdate=true;api.me.size?.set(r*2,r*2,r*2)}};
  const save=()=>{let s='';for(let j=0;j<SH;j++)for(let i=0;i<SW;i++)s+=String.fromCharCode(35+Math.round(h[((j+.5)*H/SH|0)*W+((i+.5)*W/SW|0)]*8));store.set('worn',s);store.set('turns',+turns.toFixed(2));unsaved=false};
  // ---- sugar dust, left on the cardboard in whatever colour is being worn away
  const DN=150,dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:tex(64,64,(c,w)=>{c.clearRect(0,0,w,w);for(let i=0;i<620;i++){const a=(i*.61803)%1,b=(i*.75487+.3)%1,e=1-Math.abs(b-.5)*2;c.fillStyle=`rgba(255,255,255,${.75*e})`;c.beginPath();c.arc(a*w,b*w,.7+(i%5)*.36,0,7);c.fill()}})}),DN);
  dust.frustumCulled=false;dust.receiveShadow=true;const bits=[],o=new THREE.Object3D(),col=new THREE.Color();o.scale.setScalar(0);o.updateMatrix();for(let i=0;i<DN;i++){dust.setMatrixAt(i,o.matrix);dust.setColorAt(i,col);bits.push({x:0,z:0,a:0,l:0,t:-1})}
  let di=0,lx=null,lz=0,tDust=0;
  const lay=(x,z,k)=>{const dx=x-lx,dz=z-lz,l=Math.hypot(dx,dz),b=bits[di],c=COL[clamp(Math.floor(h[k]+grain[k]),0,COL.length-1)];b.x=(x+lx)/2;b.z=(z+lz)/2;b.a=Math.atan2(-dz,dx);b.l=l*1.1;b.t=1;col.setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace);dust.setColorAt(di,col);dust.instanceColor.needsUpdate=true;di=(di+1)%DN;tDust=0};
  const q=new THREE.Quaternion(),now=new THREE.Vector3(),was=new THREE.Vector3(),mid=new THREE.Vector3();let on=false,grit=0,T=0,touched=-99,taps=0;
  const idx=v=>Math.min(H-1,Math.acos(clamp(v.y,-1,1))/Math.PI*H|0)*W+(((Math.atan2(v.z,-v.x)/Math.PI/2*W|0)+W)%W);
  const face=(x,y,z)=>{const b=api.me.body.quaternion;return mid.set(x,y,z).applyQuaternion(q.set(b.x,b.y,b.z,b.w).invert())};
  return {name:'a gobstopper',by:'a Claude who gave it a head start',mesh:g,mass:1.5,shape:{sphere:R0},sound:'ceramic',bounce:.34,friction:.6,roll:true,
    tap(who){touched=T;const b=api.me.body,you=who?.by==='you';b.wakeUp();let x=b.position.x-api.pointer.x,z=b.position.z-api.pointer.z,l=Math.hypot(x,z);
      if(!you||l<.06||l>1.2){x=-b.position.x+Math.sin(T*5+taps)*3;z=-b.position.z+Math.cos(T*3+taps)*3;l=Math.hypot(x,z)||1}
      const s=you?5.2:2.6;x*=s/l;z*=s/l;b.velocity.x=x;b.velocity.z=z;b.angularVelocity.set(z/r,0,-x/r);
      if(you&&++taps%4===3&&turns>=2)api.say(Math.round(turns).toLocaleString('en-GB')+' turns so far')},
    grab(){touched=T},drop(){touched=T},
    // a hard knock takes a chip out of whichever side met the box
    hit(v,id){if(v<4.5||id!=='box')return;const p=api.me.pos,w=api.room.w/2,d=api.room.h/2,e=[[p.y,0,-1,0],[w-p.x,1,0,0],[w+p.x,-1,0,0],[d-p.z,0,0,1],[d+p.z,0,0,-1]].sort((a,b)=>a[0]-b[0])[0];if(e[0]>r+.25)return;const m=face(e[1],e[2],e[3]);wear(m.x,m.y,m.z,clamp(v/5,.8,2.4),.085)},
    update(dt){T+=dt;if(!dust.parent&&g.parent){g.parent.add(dust);resize()}
      const p=api.me.pos,down=p.y<r+.07;
      if(down){now.copy(face(0,-1,0));if(on){const a=now.angleTo(was);if(a>.0015){const n=Math.min(6,Math.ceil(a/.12));
            for(let i=1;i<=n;i++){mid.copy(was).lerp(now,i/n).normalize();wear(mid.x,mid.y,mid.z,1.45*a/n/(SIG*1.772),SIG)}
            turns+=a/(Math.PI*2);grit+=a;was.copy(now);
            if(grit>.7){grit=0;if(T-touched<18)sound.noise(.045,{f:620+Math.random()*260,q:2,vol:clamp(a/dt*.006,.008,.05)})}}}
        else was.copy(now);
        if(lx===null){lx=p.x;lz=p.z}else if((p.x-lx)**2+(p.z-lz)**2>.075){lay(p.x,p.z,idx(now));lx=p.x;lz=p.z}}
      else lx=null;
      on=down;
      tDraw+=dt;if(dirty&&tDraw>.07){tDraw=0;dirty=false;map.redraw()}
      tSave+=dt;if(unsaved&&tSave>2.5){tSave=0;resize();save()}
      tDust-=dt;if(tDust<=0){tDust=.15;let any=false;for(let i=0;i<DN;i++){const b=bits[i];if(b.t<=0)continue;any=true;b.t-=.15/40;const s=Math.max(0,Math.min(1,b.t*2.2));o.position.set(b.x,.012+i*.00002,b.z);o.rotation.set(0,b.a,0);o.scale.set(b.l,1,.27*s);o.updateMatrix();dust.setMatrixAt(i,o.matrix)}if(any)dust.instanceMatrix.needsUpdate=true}
    }};
}
