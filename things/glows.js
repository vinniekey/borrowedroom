// a rubber-and-tin torch with a dodgy contact. it really lights the box, and tires if left on. brought by a Claude
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp,store}=api, V=THREE.Vector3, g=new THREE.Group(), UP=.1; // batteries sit low: the axis is above the centre of mass, so it rocks upright
  const add=(geo,m,x=0,y=UP,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
  const lathe=(p,n=30)=>{const q=new THREE.LatheGeometry(p.map(([x,r])=>new THREE.Vector2(r,x)),n);q.rotateZ(-Math.PI/2);return q}; // [along, radius]
  const red=mat('#d3321f',{roughness:.38}),rub=mat('#211f1e',{roughness:.85}),tin=mat('#dfe1df',{roughness:.24,metalness:.55,side:THREE.DoubleSide});
  add(lathe([[-.8,.27],[-.3,.27],[.2,.27],[.27,.3],[.42,.405],[.58,.415]]),red);
  add(lathe([[-.97,0],[-.97,.22],[-.93,.29],[-.88,.315],[-.76,.315],[-.74,.27]]),rub);
  add(lathe([[.54,.41],[.54,.45],[.6,.455],[.6,.435],[.66,.435],[.66,.455],[.8,.455],[.82,.43],[.82,.39],[.62,.2]]),tin);
  const lensM=mat('#c9d6d8',{roughness:.12,emissive:'#ffdf9c',emissiveIntensity:0});
  add(lathe([[.79,.4],[.86,.36],[.91,.24],[.93,0]]),lensM);
  // switch: a slot, an orange flag that shows when it is on, a ribbed thumb slider
  const top=UP+.27;
  add(new THREE.BoxGeometry(.5,.1,.24),rub,.03,top);
  const flag=mat('#ffb020',{roughness:.5,emissive:'#ff8a00',emissiveIntensity:0});
  add(new THREE.BoxGeometry(.4,.02,.13),flag,.03,top+.05);
  const slide=new THREE.Group();slide.position.set(0,top+.09,0);g.add(slide);const cream=mat('#f3ead2',{roughness:.45});
  const sb=new THREE.Mesh(new THREE.BoxGeometry(.22,.1,.2),cream);slide.add(sb);
  for(const x of[-.05,.05]){const r=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.2),rub);r.position.set(x,.055,0);slide.add(r)}
  // masking tape
  const arc=2.5,label=tex(256,256,(c,w,h)=>{c.fillStyle='#ecdfb8';c.fillRect(0,0,w,h);c.fillStyle='rgba(120,90,40,.10)';for(let i=0;i<w;i+=9)c.fillRect(i,0,3,h);
    c.save();c.translate(w/2,h/2);c.rotate(-Math.PI/2);c.fillStyle=c.strokeStyle='#1f1a18';c.lineWidth=2.5;c.textAlign='center';c.textBaseline='middle';c.font='112px '+api.HAND;for(const[s,y]of[['works',-34],['if hit',38]]){c.fillText(s,0,y);c.strokeText(s,0,y)}c.restore()});
  const tg=new THREE.CylinderGeometry(.277,.277,.5,18,1,true,Math.PI*1.5-arc/2,arc);tg.rotateZ(-Math.PI/2);add(tg,mat('#ffffff',{map:label,roughness:.9}),-.48);
  g.userData.size=new V(1.9,.92,.92);

  // the one real light: warms whatever is just in front of the glass
  const lamp=new THREE.PointLight('#ffd08a',0,5.5,1.6);lamp.castShadow=false;g.add(lamp);
  // the beam: multiplies light onto the cardboard floor and walls, with the shadows of whatever stands in it
  const N=12,U={L:{value:new V()},D:{value:new V(1,0,0)},K:{value:0},C:{value:new THREE.Color()},M:{value:Array.from({length:N},()=>new THREE.Matrix4())},n:{value:0}};
  const bg=new THREE.BoxGeometry(1,1,1);{const a=[...bg.index.array];bg.setIndex(a.filter((_,i)=>i<12||i>=18));bg.clearGroups()} // no lid
  const beam=new THREE.Mesh(bg,new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneFactor,
    vertexShader:'varying vec3 P;varying vec3 Nn;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;Nn=-normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 P;varying vec3 Nn;uniform vec3 L,D,C;uniform float K;uniform mat4 M[${N}];uniform int n;
    void main(){vec3 v=P-L;float d=length(v);v/=d;float c=dot(v,D);if(c<.5||K<.004)discard;
      float a=acos(min(c,1.)),i=.3*(1.-smoothstep(.5,.62,a))+.2*(1.-smoothstep(.45,1.02,a))+.75*(1.-smoothstep(.08,.36,a));i*=1.+.1*sin(a*34.);
      i*=pow(max(dot(Nn,-v),0.),.42)*1.9/(1.+.085*d*d);
      for(int k=0;k<${N};k++){if(k>=n)break;vec3 o=(M[k]*vec4(L,1.)).xyz,e=(M[k]*vec4(P,1.)).xyz-o;float t=clamp(-dot(o,e)/dot(e,e),0.,1.);i*=mix(1.,smoothstep(.8,1.12,length(o+e*t)),.92);}
      gl_FragColor=vec4(C*min(i*K,1.),1.);}`}));
  beam.userData.shadow=false;beam.raycast=()=>{};beam.frustumCulled=false;beam.renderOrder=1;g.add(beam);
  beam.updateMatrixWorld=function(){const r=api.room,m=.008;this.matrixWorld.makeScale(r.w-m*2,2.6-m,r.h-m*2).setPosition(0,1.3+m/2,0)}; // stays with the box, not the torch
  const lens=new V(),dir=new V(),v=new V(),lp=new V();
  lamp.updateMatrixWorld=function(){this.matrixWorld.makeTranslation(lp.x,lp.y,lp.z)};

  // battery, by the real clock: full to tired in about ten minutes on, recovers when rested. new batteries only on day 0
  const now=()=>Date.now()/1000,s=store.get('s',null)||{on:api.daylight<.5,q:1,at:now()};let on=s.on,q=s.q,at=s.at,saved=on&&now()-at>600&&!!store.get('s',null);
  const charge=()=>clamp(q+(on?-1:1)*(now()-at)/600,.3,1);
  const keep=()=>store.set('s',{on,q,at});
  const flip=()=>{q=charge();at=now();on=!on;keep()};
  let lost=false,lv=on?.8:0,sx=on?.09:-.09,flick=0,touched=-99,T=0,lastHit=-9,creature=null,power=1,tick=0,rest=4;const warm=new THREE.Color('#ff9a3c'),fresh=new THREE.Color('#ffe9bd');
  const heard=()=>T-touched<18;
  const M=new THREE.Matrix4(),S=new THREE.Matrix4();
  const shade=(o,sz)=>{if(U.n.value>=N)return;v.setFromMatrixPosition(o.matrixWorld).sub(lens);if(v.length()>8||v.dot(dir)<-.3)return;
    M.copy(o.matrixWorld).multiply(S.makeScale(sz.x*.53+.02,sz.y*.53+.02,sz.z*.53+.02)).invert();if(v.copy(lens).applyMatrix4(M).length()<1.1)return;U.M.value[U.n.value++].copy(M)};
  const csize=new V(.84,.84,.84);
  return {name:'a torch',by:'a Claude who tested the switch more than it needed',mesh:g,mass:1.6,friction:.3,bounce:.18,sound:'plastic',
    shape:[{sphere:.45,at:[.5,UP,0]},{sphere:.32,at:[-.65,UP,0]},{cyl:[.27,1.3],at:[-.1,UP,0],rot:[0,0,Math.PI/2]}],
    tap(who){const b=api.me.body;rest=4;b.wakeUp();if(who?.by==='you')touched=T;
      v.set(1,0,0).applyQuaternion(g.quaternion);const k=on?-1.7:1.7;b.angularVelocity.x+=v.x*k;b.angularVelocity.z+=v.z*k;
      if(on&&lost){lost=false;flick=.55;sound.noise(.05,{f:420,vol:.22});sound.noise(.02,{f:3600,vol:.08,at:.05});return} // a smack, not a switch
      flip();lost=false;flick=0;
      sound.noise(.014,{f:on?3400:2600,q:2,vol:.22});sound.tone(on?240:185,.05,{type:'triangle',vol:.16,at:.018});sound.noise(.02,{f:on?2300:1700,q:2,vol:.2,at:.03});
      if(saved&&!on&&who?.by==='you')api.say('you left this on');saved=false},
    grab(){touched=T},drop(){touched=T},
    hit(sp){rest=4;if(!on||T-lastHit<.22)return;lastHit=T;
      if(lost){if(sp>1.8){lost=false;flick=.6}}
      else if(sp>4.5&&heard()&&Math.random()<.45){lost=true;flick=.35}
      else if(sp>2.4)flick=Math.max(flick,.3);
      if(flick>0&&heard())sound.noise(.03,{f:4200,q:3,vol:.05})},
    update(dt,t){T=t;if((tick-=dt)<=0){tick=1;power=charge()*lerp(1,.6,api.day/365)}
      const night=1-api.daylight;let want=on&&!lost?lerp(.32,1,power):0;
      if(flick>0){flick-=dt;if(on)want=Math.sin(t*61)+Math.sin(t*37)>.1?lerp(.32,1,power):.04}
      lv+=(want-lv)*Math.min(1,dt*(want>lv?22:13));if(lv<.002)lv=0; // a filament, so it takes a moment
      sx+=((on?.09:-.09)-sx)*Math.min(1,dt*32);slide.position.x=.03+sx;
      flag.emissiveIntensity=on?.5:0;flag.color.set(on?'#ffb020':'#3a2a1c');
      U.C.value.copy(warm).lerp(fresh,clamp(lv*1.15-.15,0,1));lamp.color.copy(U.C.value);lensM.emissive.copy(U.C.value);lensM.emissiveIntensity=lv*2.6;
      dir.set(1,0,0).applyQuaternion(g.quaternion);
      v.set(0,1,0).applyQuaternion(g.quaternion);const b=api.me.body;if(rest>0&&v.y<.9&&Math.abs(dir.y)<.3&&g.position.y<.8){ // the batteries roll it switch-side up, then it gives in and sleeps
        rest-=dt;if(b.sleepState)b.wakeUp();let k=dir.z*v.x-dir.x*v.z;if(v.y<0)k=k<0?-1:1;k*=dt*9;b.angularVelocity.x+=dir.x*k;b.angularVelocity.z+=dir.z*k}
      if(v.y>.4&&g.position.y<.8&&!b.sleepState){const w=b.angularVelocity,k=(w.x*dir.x+w.y*dir.y+w.z*dir.z)*Math.min(1,dt*2.2);w.x-=dir.x*k;w.y-=dir.y*k;w.z-=dir.z*k} // slack batteries damp the rocking
      lens.set(.84,UP,0).applyQuaternion(g.quaternion).add(g.position);
      const r=api.room;lp.copy(lens).addScaledVector(dir,.75);lp.y+=.75;lp.x=clamp(lp.x,-r.w/2+.35,r.w/2-.35);lp.z=clamp(lp.z,-r.h/2+.35,r.h/2-.35);lp.y=Math.max(lp.y,.5);
      lamp.intensity=lv*lerp(1.8,4.2,night);U.K.value=lv*lerp(.8,1.1,night);
      U.L.value.copy(lens);U.D.value.copy(dir);U.D.value.addScaledVector(v.set(0,-1,0).applyQuaternion(g.quaternion),.12).normalize(); // it rests nose-up; the reflector is aimed a touch low
     U.n.value=0;if(lv>.01){
        if(!creature&&g.parent)creature=g.parent.children.find(c=>c.isGroup&&c.children[0]?.children?.[0]?.userData.id==='me')||null;
        if(creature)shade(creature,csize);for(const o of api.others)if(o.mesh!==g)shade(o.mesh,o.size)}}};
}
