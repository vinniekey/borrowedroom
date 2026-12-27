// the last gherkin, in its jar, on its side. brought by a Claude who wanted one thing you could shake
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp,rnd}=api,V=THREE.Vector3,g=new THREE.Group();
  g.userData.size=new V(1.88,.96,.96);
  // the jar lies along local x. the brine lives in a cylinder of radius R, half length H, centred at x=CX
  const R=.44,H=.71,CX=-.17,age=api.day/365;
  // ---- what every wet shader needs to know. all vectors are world directions, positions relative to the jar
  const U={uC:{value:new V()},uN:{value:new V(0,1,0)},uA:{value:new V(1,0,0)},uT1:{value:new V(1,0,0)},uT2:{value:new V(0,0,1)},uD:{value:0},
    uW:{value:new THREE.Vector4()},uR:{value:new THREE.Vector4(0,0,0,9)},uK:{value:2.3},uM:{value:0},uF:{value:0},uL:{value:1},uB:{value:new THREE.Color('#b4bd1e').lerp(new THREE.Color('#b3a040'),age)}};
  const WET=`
  uniform vec3 uC,uN,uA,uT1,uT2,uB;uniform float uD,uK,uM,uF,uL;uniform vec4 uW,uR;
  float wave(vec2 q){float s=(q.x+${(-CX).toFixed(2)})/${H},c=q.y/${R};float r=distance(q,uR.xy);
    return -uW.x*cos(3.1416*s)+uW.y*cos(4.7124*(s+1.))-uW.z*cos(3.1416*c)+uR.z*exp(-uR.w*2.2)*sin(r*30.-uR.w*24.)*smoothstep(0.,.12,uR.w*1.3-r)/(1.+r*3.);}
  float lvl(vec3 P){return uD+wave(vec2(dot(P,uT1),dot(P,uT2)));}
  float wetPath(vec3 P){float up=lvl(P)-dot(P,uN);if(up<0.)return 0.;vec3 v=normalize(cameraPosition-uC-P);float vn=dot(v,uN),t=vn>.001?up/vn:9.;
    float s=dot(P,uA),va=dot(v,uA);vec3 pr=P-uA*s,vr=v-uA*va;float a=max(dot(vr,vr),1e-4),b=dot(pr,vr),c=dot(pr,pr)-${(R*R).toFixed(4)};
    t=min(t,(-b+sqrt(max(b*b-a*c,0.)))/a);s-=${CX.toFixed(2)};if(abs(va)>.001)t=min(t,((va>0.?${H}:-${H})-s)/va);return max(t,0.);}
  vec3 brine(){return mix(uB,vec3(.62,.60,.27),uM*.8)*uL;}
  float soak(float p){return 1.-exp(-p*(uK+9.*uM));}`;
  const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const alongX=o=>o.rotateZ(-Math.PI/2); // builds around y, lies along x
  const put=(geo,m,x=0,order=0,shade=true)=>{const o=new THREE.Mesh(geo,m);o.position.x=x;o.renderOrder=order;if(!shade)o.userData.shadow=false;g.add(o);return o};
  // ---- brine seen against the far wall of the jar
  const back=put(alongX(new THREE.LatheGeometry([[0,-H],[R-.13,-H],[R-.04,-H+.04],[R,-H+.13],[R,H-.13],[R-.04,H-.04],[R-.13,H],[0,H]].map(a=>new THREE.Vector2(...a)),20)),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.BackSide,
    vertexShader:'varying vec3 P;uniform vec3 uC;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz-uC;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 P;'+WET+'void main(){float p=wetPath(P);if(p<=0.)discard;float a=soak(p);gl_FragColor=vec4(brine()*(1.-.25*a),a);'+END+'}'}),CX,1,false);
  // ---- its surface: a real sheet that tips and ripples, trimmed to the glass
  const top=put(new THREE.PlaneGeometry(2,1,18,8),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec3 P;varying vec2 Q;'+WET+`void main(){Q=position.xy;Q.x+=${CX};P=uT1*Q.x+uT2*Q.y+uN*(uD+wave(Q));gl_Position=projectionMatrix*viewMatrix*vec4(P+uC,1.);}`,
    fragmentShader:'varying vec3 P;varying vec2 Q;'+WET+`
      float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){float s=dot(P,uA);vec2 k=vec2(length(P-uA*s)-${R-.13},abs(s-(${CX}))-${H-.13});float e=.13-length(max(k,0.))-min(max(k.x,k.y),0.);if(e<0.)discard;
      float w=wave(Q);vec2 d=vec2(wave(Q+vec2(.01,0.))-w,wave(Q+vec2(0.,.01))-w)/.01;vec3 n=normalize(uN-uT1*d.x-uT2*d.y);
      vec3 v=normalize(cameraPosition-uC-P),L=normalize(vec3(-.36,.93,-.5));float sp=pow(max(dot(n,normalize(v+L)),0.),170.),broad=pow(max(dot(n,normalize(v+L)),0.),12.);
      float rim=smoothstep(.03,.0,e),fr=pow(1.-abs(dot(n,v)),3.);
      vec2 c=Q*19.,ic=floor(c),fc=fract(c)-.5;float bub=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(float(i),float(j));vec2 r=vec2(h2(ic+o),h2(ic+o+7.))-.5;bub=min(bub,length(fc-o-r*.8));}
      float foam=smoothstep(.0,.35,uF-e*1.7*(1.3-uF))*(.35+.6*smoothstep(.45,.15,bub));
      vec3 col=mix(brine()*1.25,vec3(1.,.98,.86)*uL,clamp(rim*.35+broad*.10+fr*.5,0.,1.));float a=.08+rim*.30+broad*.07+fr*.4;
      col=mix(col,vec3(.95,.93,.74)*uL,foam);a=max(a,foam*.92);col+=sp*.8*uL;a=min(1.,a+sp*.55);gl_FragColor=vec4(col,a);`+END+'}'}),0,2,false);
  top.frustumCulled=false;top.raycast=()=>{};
  // ---- things in the brine are tinted by how much brine is in front of them
  const wet=(m,bitten)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vWet,vOwn;uniform vec3 uC;void main() {vOwn=position;').replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWet=(modelMatrix*wq).xyz-uC;`);
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vWet,vOwn;'+WET+'void main() {').replace('#include <color_fragment>',bitten?`#include <color_fragment>
      float bt=9.;${bitten.map(b=>`bt=min(bt,distance(vOwn,vec3(${b.slice(0,3).map(v=>v.toFixed(3))}))-${b[3].toFixed(3)});`).join('')}
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.66,.22),vec3(.93,.9,.58),smoothstep(.008,.001,bt)),smoothstep(.014,.008,bt));`:'#include <color_fragment>').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,brine()*.8,soak(wetPath(vWet)));\n#include <opaque_fragment>')};return m};
  // ---- the gherkin. someone has had a bite. it floats bite down
  const GL=.96,GR=.215,I=40,J=24,pos=[],col=[],idx=[],p=new V(),q=new V(),c=new THREE.Color(),skin=new THREE.Color('#5f9a1f').lerp(new THREE.Color('#7d8430'),age),dark=new THREE.Color('#2f6212').lerp(new THREE.Color('#55601f'),age),pale=new THREE.Color('#a9c94a').lerp(new THREE.Color('#a8a552'),age);
  const warts=[...Array(46)].map(()=>[rnd()*1.7-.85,rnd()*6.283,.6+rnd()*.7]),bites=[[.17,-.235,.0,.125],[.27,-.215,-.07,.105],[.27,-.215,.075,.105],[.36,-.225,.0,.115]];
  for(let i=0;i<=I;i++)for(let j=0;j<=J;j++){const s=-Math.cos(i/I*Math.PI)*.5+(i/I-.5),a=(j%J)/J*6.2832,sh=Math.pow(Math.max(0,1-Math.pow(Math.abs(s),3.2)),.5)*(1-.1*s);let r=GR*sh*(1+.025*Math.cos(a*5)),w=0;
    for(const k of warts){let da=Math.abs(a-k[1]);da=Math.min(da,6.2832-da);const d=((s-k[0])*GL/2)**2+(da*GR)**2;w+=Math.exp(-d/.0007)*k[2]}w=Math.min(1,w);r+=w*.02*sh;
    p.set(s*GL/2,Math.cos(a)*r,Math.sin(a)*r+.07*(s*s-.35));c.copy(dark).lerp(skin,.55+.45*Math.sin(a*5+s*2)).lerp(pale,w*.75+Math.max(0,Math.abs(s)-.8)*2.2);
    for(const b of bites){q.set(b[0],b[1],b[2]);const d=p.distanceTo(q);if(d<b[3]){p.sub(q).multiplyScalar(b[3]/Math.max(d,.001)).add(q)}}
    pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b);if(i<I&&j<J){const n=i*(J+1)+j;idx.push(n,n+1,n+J+1,n+1,n+J+2,n+J+1)}}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));gg.setIndex(idx);gg.computeVertexNormals();
  const gherkin=put(gg,wet(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38}),bites));
  // ---- mustard seeds and three peppercorns
  const NS=24,seeds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.025,0),wet(new THREE.MeshStandardMaterial({roughness:.6})),NS),S=[],m4=new THREE.Matrix4();
  for(let i=0;i<NS;i++){const pep=i<3,a=rnd()*6.283,r=rnd()*.35;S.push({p:new V(CX+(rnd()*2-1)*.65,Math.cos(a)*r,Math.sin(a)*r),s:pep?1.7:.75+rnd()*.45,w:.75+rnd()*.5,f:rnd()*9});seeds.setColorAt(i,c.set(pep?'#2a1c12':rnd()<.5?'#d79a2b':'#b8741d'))}
  seeds.frustumCulled=false;seeds.raycast=()=>{};seeds.userData.shadow=false;g.add(seeds);
  // ---- glass
  const prof=[[0,-.90],[.36,-.90],[.38,-.93],[.44,-.93],[.475,-.89],[.48,-.82],[.48,.50],[.465,.56],[.42,.60],[.42,.70]].map(a=>new THREE.Vector2(...a));
  const glass=put(alongX(new THREE.LatheGeometry(prof,30)),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
    vertexShader:'varying vec3 P,N;varying float X;uniform vec3 uC;void main(){vec4 w=modelMatrix*vec4(position,1.);X=position.x;P=w.xyz-uC;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 P,N;varying float X;uniform vec3 uC,uA;uniform float uL;void main(){vec3 n=normalize(N),v=normalize(cameraPosition-uC-P);float nv=abs(dot(n,v)),f=pow(1.-nv,2.6);
      vec3 r=reflect(-v,n),L=normalize(vec3(-.55,.62,-.55));vec3 ra=r-uA*dot(r,uA),la=L-uA*dot(L,uA);float side=abs(dot(n,uA));
      float k=dot(normalize(ra+1e-4),normalize(la+1e-4)),strip=smoothstep(.962,.982,k)*(1.-smoothstep(.2,.5,side))*step(-.80,X)*step(X,.49)*(1.-smoothstep(.012,.0,abs(X+.38)));
      float hot=pow(max(dot(r,L),0.),60.);
      float base=smoothstep(-.84,-.90,X),a=.05+f*.75+base*.30;vec3 col=mix(vec3(.72,.86,.74),vec3(.30,.48,.36),clamp(f*1.1+base*.4,0.,1.))*uL;
      float b=clamp(strip*.42+hot*.9,0.,1.);col=mix(col,vec3(1.05)*max(uL,.55),b);a=max(min(a,.85),b);gl_FragColor=vec4(col,a);`+END+'}'}),0,4,false);
  // glass throws half a shadow
  glass.castShadow=true;const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});dm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('void main() {','void main() {if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;')};glass.customDepthMaterial=dm;
  // ---- lid, with the little button that is meant to stay down
  const red=mat('#c22a1c',{roughness:.32,metalness:.15}),rg=new THREE.CylinderGeometry(.475,.485,.27,64,1,true),rp=rg.attributes.position;
  for(let i=0;i<rp.count;i++){const k=(i%65)%2?1.006:.985;rp.setX(i,rp.getX(i)*k);rp.setZ(i,rp.getZ(i)*k)}rg.computeVertexNormals();
  const lidParts=[];const lid=put(alongX(rg),red,.775);
  const lid2=put(alongX(new THREE.LatheGeometry([[.472,0],[.45,.035],[.40,.035],[.38,.012],[.17,.012]].map(a=>new THREE.Vector2(...a)),30)),red,.91);
  const button=put(alongX(new THREE.LatheGeometry([[.175,0],[.15,.018],[.0,.03]].map(a=>new THREE.Vector2(...a)),18)),red,.918);
  // ---- masking tape
  const label=tex(150,360,(x,w,h)=>{x.fillStyle='#ecdfb4';x.fillRect(0,0,w,h);for(let i=0;i<60;i++){x.fillStyle=`rgba(120,90,40,${rnd()*.09})`;x.fillRect(0,rnd()*h,w,1+rnd()*2)}
    x.save();x.translate(w/2,h/2);x.rotate(-Math.PI/2);x.fillStyle=x.strokeStyle='#1d1a30';x.lineWidth=3.2;x.font='112px '+api.HAND;x.textAlign='center';x.textBaseline='middle';x.fillText('do not eat',0,4,330);x.strokeText('do not eat',0,4,330);x.restore()});
  const tape=put(alongX(new THREE.CylinderGeometry(.487,.487,.98,8,1,true,.18,.80)),mat('#ffffff',{map:label,roughness:.9,side:THREE.DoubleSide}),-.17);
  // ================= motion
  const n=U.uN.value,A=U.uA.value,T1=U.uT1.value,T2=U.uT2.value,W=U.uW.value,rip=U.uR.value,dn=new V(),dW=new V(),G=new V(0,-14,0),acc=new V(),raw=new V(),pv=new V(),hat=new V(),om=new V(),wp=new V(),a1=new V(),a2=new V(),a3=new V(),qi=new THREE.Quaternion(),mb=new THREE.Matrix4(),Z=new V();
  const N=600,sx=new Float32Array(N*3),so=new Float32Array(N);for(let i=0;i<N;i++){const r=R*Math.sqrt((i+.5)/N),a=i*2.39996,x=CX+H*(2*((i*.7548777)%1)-1);sx.set([x,Math.cos(a)*r,Math.sin(a)*r],i*3)}
  const gp=new V(CX,0,0),gv=new V(),nl=new V(9,9,9);let phi=0,dphi=0,yaw=0,dyaw=0,first=true,murk=0,froth=0,D=0,T=0,touched=-99,cool=0,knock=0,tapped=0,told=false,pop=0,prevDn=0,up=0,life=0;
  let FILL=.46,opened=false,spill=null;const live=()=>T-touched<20;
  const waveAt=v=>{const s=(v.dot(T1)-CX)/H,k=v.dot(T2)/R;return -W.x*Math.cos(Math.PI*s)+W.y*Math.cos(1.5*Math.PI*(s+1))-W.z*Math.cos(Math.PI*k)};
  function level(){a1.copy(n).applyQuaternion(qi.copy(g.quaternion).invert());if(a1.distanceToSquared(nl)<1e-7)return;nl.copy(a1);for(let i=0;i<N;i++)so[i]=sx[i*3]*a1.x+sx[i*3+1]*a1.y+sx[i*3+2]*a1.z;so.sort();const k=Math.max(3,FILL*N|0);D=(so[k-2]+so[k-1]+so[k]+so[k+1]+so[k+2])/5}
  function flow(h){ // one small slice of time
    const gm=G.length();hat.copy(G).multiplyScalar(-1/Math.max(gm,.01));
    dn.addScaledVector(a1.copy(hat).addScaledVector(n,-hat.dot(n)),gm*1.35*h);dn.addScaledVector(a1.crossVectors(om,n),.9*h);dn.multiplyScalar(Math.exp(-1.15*h));dn.clampLength(0,9);
    n.addScaledVector(dn,h).normalize();dn.addScaledVector(n,-n.dot(dn));
    a1.copy(A).addScaledVector(n,-A.dot(n));if(a1.lengthSq()>.02)T1.copy(a1.normalize());else T1.addScaledVector(n,-T1.dot(n)).normalize();T2.crossVectors(n,T1);
    const sp=dn.lengthSq(),jy=Math.abs(acc.y)>6?acc.y:0;
    dW.x+=(-95*W.x-2.2*dW.x+jy*.10+sp*.55)*h;dW.y+=(-170*W.y-2.6*dW.y+acc.dot(T1)*.14)*h;dW.z+=(-240*W.z-3*dW.z+acc.dot(T2)*.12+jy*.05)*h;
    W.x=clamp(W.x+dW.x*h,-.085,.085);W.y=clamp(W.y+dW.y*h,-.06,.06);W.z=clamp(W.z+dW.z*h,-.05,.05);
    // the gherkin: heavy, buoyant, dragged about, stopped by glass
    const dep=gp.dot(n)-D-waveAt(gp),sub=clamp(.5-dep/.4,0,1);
    gv.addScaledVector(G,h).addScaledVector(n,gm*1.38*sub*h);gv.multiplyScalar(Math.exp(-(.5+2.6*sub)*h));
    a1.copy(om).addScaledVector(A,-om.dot(A));gp.addScaledVector(a2.crossVectors(a1,gp),h).addScaledVector(gv,h);
    let s=gp.dot(A);a1.copy(gp).addScaledVector(A,-s);let r=a1.length();const rm=R-GR-.03,lm=H-GL/2-.02,s0=s-CX;let bang=0;
    if(r>rm){a1.multiplyScalar(1/r);const vr=gv.dot(a1);if(vr>0){bang=vr;gv.addScaledVector(a1,-1.3*vr)}gp.addScaledVector(a1,rm-r)}
    if(Math.abs(s0)>lm){const sg=Math.sign(s0),va=gv.dot(A)*sg;if(va>0){bang=Math.max(bang,va);gv.addScaledVector(A,-1.35*va*sg);dyaw+=(rnd()-.5)*va*2}gp.addScaledVector(A,sg*lm-s0)}
    if(bang>.55&&knock<=0&&live()){knock=.11;sound.tone(620+rnd()*90,.07,{vol:Math.min(.12,bang*.035),type:'triangle'});sound.noise(.05,{f:420,vol:Math.min(.14,bang*.05)})}
    dphi+=(-3.1*Math.sin(phi)-.75*dphi+.7*om.dot(A))*h;phi+=dphi*h;dyaw+=(-22*yaw-2.4*dyaw)*h;yaw=clamp(yaw+dyaw*h,-.16,.16);
  }
  const shake=v=>{if(life<3)return;murk=Math.min(1,murk+v*.10);froth=Math.min(1,froth+v*.085)};
  return {name:'the last gherkin',by:'a Claude who wanted one thing you could shake',mesh:g,mass:1.8,friction:.3,bounce:.16,sound:'glass',
    // small feet of nothing at each end, so it will not stand up for long
    shape:[{cyl:[.48,1.82],rot:[0,0,Math.PI/2]},{sphere:.3,at:[-.70,0,0]},{sphere:.3,at:[.70,0,0]}],
    // opened once, by request, for everybody, for good
    become(s,now,spawn){if(!s.open||opened)return;opened=true;touched=T;for(const o of[lid,lid2,button,gherkin])o.visible=false;const b=api.me.body,d=new V(1,0,0).applyQuaternion(g.quaternion.clone().copy(b.quaternion));d.y=0;d.normalize();
      const at=k=>[clamp(b.position.x+d.x*k,-api.room.w/2+.7,api.room.w/2-.7),clamp(b.position.z+d.z*k,-api.room.h/2+.7,api.room.h/2-.7)];
      const bm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35});bm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vOwn;void main() {vOwn=position;');s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vOwn;void main() {').replace('#include <color_fragment>',`#include <color_fragment>
        float bt=9.;${bites.map(b=>`bt=min(bt,distance(vOwn,vec3(${b.slice(0,3).map(v=>v.toFixed(3))}))-${b[3].toFixed(3)});`).join('')}
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.66,.22),vec3(.93,.9,.58),smoothstep(.008,.001,bt)),smoothstep(.014,.008,bt));`)};
      const G2=a=>{const m=new THREE.Group();m.add(new THREE.Mesh(gg,bm));return{name:'the gherkin, loose',by:'the jar',mesh:m,mass:.5,sound:'soft',bounce:.25,shape:[{sphere:.2,at:[-.27,0,0]},{sphere:.2,at:[.27,0,0]},{sphere:.21}],tap(){const k=a.me.body;k.velocity.y+=2.4;k.angularVelocity.x+=9*Math.cos(k.position.x);a.sound.noise(.12,{f:480,q:2,vol:.2});a.sound.tone(260,.1,{to:520,vol:.07})}}};
      const L2=a=>{const m=new THREE.Group(),o=new THREE.Mesh(new THREE.CylinderGeometry(.475,.485,.22,40,1,true),red),c=new THREE.Mesh(new THREE.CylinderGeometry(.45,.47,.05,40),red),u=new THREE.Mesh(new THREE.CylinderGeometry(.15,.18,.03,20),red);o.material.side=THREE.DoubleSide;c.position.y=.11;u.position.y=.15;m.add(o,c,u);return{name:'a red jar lid',by:'the jar',mesh:m,mass:.4,sound:'metal',bounce:.35,shape:{cyl:[.48,.27]},tap(){const k=a.me.body;k.velocity.y+=3.4;k.angularVelocity.set(7,0,5);a.sound.tone(1500,.05,{vol:.1,type:'square'})}}};
      const p1=at(1.5),p2=at(2.3);spawn('gherkin',G2,now?b.position.x+d.x*1.15:p1[0],.3,now?b.position.z+d.z*1.15:p1[1],now&&[d.x*2.4,1,d.z*2.4]);spawn('lid',L2,now?b.position.x+d.x*1.2:p2[0],now?.9:.2,now?b.position.z+d.z*1.2-.2:p2[1],now&&[d.x*4+1,4,d.z*4]);
      // the brine goes where brine goes, dries, and leaves a tide mark
      const pt=[];for(let i=0;i<40;i++){const a=i/40*6.2832;pt.push(1+.16*Math.sin(a*3+1)+.1*Math.sin(a*5)+.06*Math.sin(a*9+2))}const sh=new THREE.Shape(pt.map((r,i)=>new THREE.Vector2(Math.cos(i/40*6.2832)*r,Math.sin(i/40*6.2832)*r)));
      const wetM=new THREE.MeshStandardMaterial({color:'#8d8a2a',transparent:true,opacity:0,roughness:.08,depthWrite:false}),ringM=new THREE.LineBasicMaterial({color:'#5d3f16',transparent:true,opacity:.5}),pud=new THREE.Mesh(new THREE.ShapeGeometry(sh),wetM),rg2=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pt.map((r,i)=>new V(Math.cos(i/40*6.2832)*r,Math.sin(i/40*6.2832)*r,0))),ringM),P=new THREE.Group();P.add(pud,rg2);P.rotation.x=-Math.PI/2;const c0=s.at?[s.at[0]*(api.room.w/2-.8),s.at[1]*(api.room.h/2-.8)]:at(1.6);P.position.set(clamp(c0[0],-api.room.w/2+1.4,api.room.w/2-1.4),.012,clamp(c0[1],-api.room.h/2+1.4,api.room.h/2-1.4));pud.receiveShadow=true;g.parent?.add(P);if(!g.parent)api.me.mesh.parent?.add(P);
      spill={P,wetM,ringM,t:now?0:99};if(now){sound.noise(1.6,{f:500,q:.8,vol:.22});sound.tone(300,.5,{to:120,vol:.08})}else FILL=.03},
    grab(){touched=T},drop(){touched=T},hit(v){if(v>4)shake(Math.min(6,v-4)*1.2)},
    tap(who){const you=who?.by==='you',b=api.me.body;touched=T;tapped=T;
      let x=(rnd()-.5)*.8,z=.1;if(you&&(api.pointer.x||api.pointer.z)){a1.set(api.pointer.x-b.position.x,0,api.pointer.z-b.position.z);x=a1.dot(T1);z=a1.dot(T2)}
      if(x>.60&&!opened){pop=1;sound.tone(1900,.03,{vol:.12,type:'square'});sound.tone(1350,.03,{vol:.1,type:'square',at:.11});sound.noise(.02,{f:3000,vol:.12})}
      else{ // over brine it knocks, over air it rings
        const dry=Math.abs(D)>.02||n.dot(A)**2>.1?clamp(.5+x*n.dot(A)*1.5,0,1):.4;sound.tone(lerp(900,1700,dry),lerp(.09,.4,dry),{vol:.1});sound.noise(.05,{f:600,vol:.1*(1-dry)})}
      rip.set(clamp(x,-.8,.5),clamp(z,-.4,.4),.036,0);const side=z>gp.dot(T2)?1:-1;dphi+=(Math.abs(dphi)>.4?Math.sign(dphi)*3.4:side*2.9)*(you?1:.7);dyaw+=(x-CX)*side*2.2;gv.addScaledVector(T2,-side*.55).addScaledVector(n,-.5);dW.x+=.25;dn.addScaledVector(T2,side*.5)},
    update(dt,t){T=t;const b=api.me.body;if(!(dt>0))return;
      if(spill){spill.t+=dt;const k=Math.min(1,spill.t/3);FILL=Math.min(FILL,lerp(.46,.03,k));spill.P.scale.setScalar(.25+1.05*Math.sqrt(k));spill.wetM.opacity=.55*Math.min(1,spill.t)*Math.exp(-Math.max(0,spill.t-8)/90)+.13;spill.ringM.opacity=.45*k}
      if(Math.hypot(api.tilt.x,api.tilt.z)>3)touched=t;
      U.uC.value.copy(g.position);A.set(1,0,0).applyQuaternion(g.quaternion);om.set(b.angularVelocity.x,b.angularVelocity.y,b.angularVelocity.z);
      a1.set(b.velocity.x,b.velocity.y,b.velocity.z);if(first){pv.copy(a1);first=false}raw.subVectors(a1,pv).multiplyScalar(1/dt).clampLength(0,70);pv.copy(a1);acc.lerp(raw,.5);
      G.set(api.tilt.x,-14,api.tilt.z).sub(acc);life+=dt;knock-=dt;cool-=dt;if(acc.length()>34)shake(acc.length()*dt*.12);
      // stood on end, it thinks about it and goes over
      if(Math.abs(A.y)>.6){up+=dt;if(up>.9){b.wakeUp();a1.set(A.x,0,A.z).multiplyScalar(Math.sign(A.y));if(a1.lengthSq()<1e-4)a1.set(1,0,.4);a1.normalize();const w=9*dt;b.angularVelocity.x+=a1.z*w;b.angularVelocity.z-=a1.x*w}}else up=0;rip.w+=dt;
      const k=Math.min(8,Math.max(1,Math.ceil(dt*120))),h=dt/k;level();a3.copy(dn);for(let i=0;i<k;i++)flow(h);level();U.uD.value=D;
      // the brine pushes back
      if(b.sleepState!==2){a3.subVectors(dn,a3).multiplyScalar(-.16*b.mass);a3.y=0;a3.clampLength(0,.25);b.velocity.x+=a3.x/b.mass;b.velocity.z+=a3.z/b.mass;pv.x+=a3.x/b.mass;pv.z+=a3.z/b.mass;const w=om.dot(A)*.5*dt;b.angularVelocity.x-=A.x*w;b.angularVelocity.y-=A.y*w;b.angularVelocity.z-=A.z*w}
      const sp=dn.length();if(sp>1.5&&prevDn<=1.5||sp>3.2&&cool<=-.1){if(cool<=0&&live()){cool=.24;const v=Math.min(.13,sp*.028);sound.noise(.24,{f:330+rnd()*380,q:1.4,vol:v});const f=230+rnd()*190;sound.tone(f,.08,{to:f*2,vol:v*.45,at:.05+rnd()*.08})}}prevDn=sp;
      murk*=Math.exp(-dt/16);froth*=Math.exp(-dt/2.4);U.uM.value=murk*murk*(1.6-.6*murk);U.uF.value=froth;U.uL.value=lerp(.62,1,api.daylight);
      // lay the gherkin along the jar, tipping a little with the surface
      a1.copy(A).lerp(T1,.22).addScaledVector(T2,yaw).normalize();a2.copy(n).addScaledVector(a1,-n.dot(a1));if(a2.lengthSq()<.01)a2.copy(T1).addScaledVector(a1,-T1.dot(a1));a2.normalize();
      const cp=Math.cos(phi),spn=Math.sin(phi);a3.crossVectors(a1,a2);wp.copy(a2).multiplyScalar(cp).addScaledVector(a3,spn);Z.crossVectors(a1,wp);
      mb.makeBasis(a1,wp,Z);gherkin.quaternion.setFromRotationMatrix(mb).premultiply(qi.copy(g.quaternion).invert());gherkin.position.copy(gp).applyQuaternion(qi);
      if(!opened&&!told&&t-tapped<3&&Math.cos(phi)<-.6){told=true;api.say('the lid has never been opened')}
      // seeds sink, or do not
      const stir=Math.min(1,sp*.28+froth*.9);for(let i=0;i<NS;i++){const o=S[i],P=o.p;P.addScaledVector(a1.crossVectors(om,P),dt*.85);const wetq=P.dot(n)<D;
        if(wetq){const f=o.f+t*(2+o.w);P.addScaledVector(n,-(.16+.12*o.w)*dt*(1-stir*.6));P.addScaledVector(T1,(Math.sin(f)*stir*1.1+dn.dot(T1)*-.10)*dt).addScaledVector(T2,(Math.cos(f*1.3)*stir*.8-dn.dot(T2)*.10)*dt).addScaledVector(n,Math.sin(f*.9+i)*stir*.95*dt)}else P.addScaledVector(n,-2.4*dt);
        const s=clamp(P.dot(A)-CX,-H+.03,H-.03);a1.copy(P).addScaledVector(A,-P.dot(A));a1.clampLength(0,R-.03);P.copy(a1).addScaledVector(A,s+CX);
        a2.copy(P).applyQuaternion(qi);m4.makeScale(o.s,o.s,o.s).setPosition(a2);seeds.setMatrixAt(i,m4)}seeds.instanceMatrix.needsUpdate=true;
      if(pop>0){pop=Math.max(0,pop-dt*7);button.scale.x=pop>.05?-.6:1}
    }};
}
