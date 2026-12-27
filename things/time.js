// a tear-off calendar, one leaf per day until the box goes back. it waits for you to tear the days off. brought by a Claude who never knows the date
export default function(api){
  const {THREE,mat,tex,sound,clamp,store}=api,V=THREE.Vector3,g=new THREE.Group();
  // ---- real dates, on the visitor's own calendar. leaf 0 = 27 dec 2026, leaf 365 = 27 dec 2027
  const LAST=365,date=n=>new Date(2026,11,27+n);
  const now=()=>{const d=new Date();return clamp(Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-date(0))/864e5),0,LAST)};
  let today=now(),shown=clamp(store.get('leaf',today-1),-1,today);
  const DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],MON=['january','february','march','april','may','june','july','august','september','october','november','december'];
  const foot=n=>{const d=date(n),m=d.getMonth(),q=d.getDate(),lastSun=d.getDay()===0&&q>24;
    if(n===LAST)return'last one';if(m===2&&lastSun)return'clocks go forward';if(m===9&&lastSun)return'clocks go back';
    if(m===5&&q===21)return'longest day';if(m===11&&q===22&&n>0)return'shortest day';return(LAST-n)+' left'};
  // ---- six leaves share one sheet of print: top, the one under it, and up to four in the air
  const N=6,num=Array(N).fill(-9),CW=170,CH=208;
  const sheet=tex(512,416,(c,w,h)=>{c.fillStyle='#fbf5e6';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='alphabetic';
    for(let i=0;i<N;i++){const n=num[i];if(n<-1||n>LAST)continue;const d=date(n),x=(i%3)*CW+CW/2,y=(i/3|0)*CH,sun=d.getDay()===0,ink=sun?'#c62f22':'#1d1b1a',f=(s,b=700)=>c.font=`${b} ${s}px "Helvetica Neue",Helvetica,Arial,sans-serif`;
      c.fillStyle=ink;f(25);c.fillText(DAYS[d.getDay()],x,y+36,CW-16);f(132,800);c.fillText(d.getDate(),x,y+141,CW-14);f(25);c.fillText(MON[d.getMonth()],x,y+171,CW-16);
      c.fillStyle='#77706a';f(15,400);c.fillText(foot(n),x,y+194,CW-12)}});
  // ---- the pad. its thickness is the days that are left
  const PW=1.2,PL=1.46,BD=.09,ST=.03+.4*(LAST-today)/LAST,H=BD+ST,Y0=-H/2,TOP=H/2+.006,Z0=-.62;
  const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
  add(new THREE.BoxGeometry(1.4,BD,1.8),mat('#2a2b30',{roughness:.9}),0,Y0+BD/2,0);
  const bg=new THREE.BoxGeometry(PW,ST,PL,1,Math.max(2,Math.round(ST*44)),1),col=[],bp=bg.attributes.position;
  for(let i=0;i<bp.count;i++){const r=Math.round((bp.getY(i)/ST+.5)*Math.max(2,Math.round(ST*44))),k=r%2?.66:1;col.push(k,k*.98,k*.93)}
  bg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const block=add(bg,mat('#f3ead6',{vertexColors:true,roughness:.95}),0,Y0+BD+ST/2,Z0+PL/2);
  add(new THREE.BoxGeometry(1.32,ST+.05,.27),mat('#cf3a2a',{roughness:.32,metalness:.25}),0,Y0+BD+ST/2+.025,-.735);
  const brass=mat('#e6bd62',{roughness:.25,metalness:.6});for(const s of[-1,1]){const r=add(new THREE.SphereGeometry(.065,12,6),brass,s*.44,H/2+.05,-.735);r.scale.y=.5}
  const strut=add(new THREE.BoxGeometry(.34,.02,1.1),mat('#b9a27c',{roughness:.95}),0,Y0-.008,.12);
  // ---- a leaf is hinged at the red strip and curls from its free end
  const C=4,R=10,paper=new THREE.MeshStandardMaterial({map:sheet,roughness:.92,side:THREE.DoubleSide});
  const curl=(L,b,skew)=>{const p=L.geometry.attributes.position;for(let c=0;c<=C;c++){let y=0,z=0;const u=c/C,k=b*(1+skew*(u-.5)*2);for(let r=0;r<=R;r++){const i=r*(C+1)+c;if(r){const a=k*2.5*Math.pow((r-.5)/R,1.35);y+=Math.sin(a)*PL/R;z+=Math.cos(a)*PL/R}p.setXYZ(i,(u-.5)*PW,y,z)}}p.needsUpdate=true;L.geometry.computeVertexNormals()};
  const leaves=[];for(let i=0;i<N;i++){const q=new THREE.PlaneGeometry(PW,PL,C,R),uv=q.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,((i%3)*CW+uv.getX(j)*CW)/512,1-((i/3|0)*CH+(1-uv.getY(j))*CH)/416);
    const L=new THREE.Mesh(q,paper);L.i=i;L.v=new V();L.w=new V();L.fly=0;L.visible=false;L.frustumCulled=false;L.position.set(0,TOP,Z0);curl(L,0,0);g.add(L);leaves.push(L)}
  let ti=0;const top=()=>leaves[ti],under=()=>leaves[(ti+1)%N];
  const seat=(L,n,y)=>{if(L.parent!==g)g.add(L);L.fly=0;L.position.set(0,y,Z0);L.rotation.set(0,0,0);L.scale.setScalar(1);curl(L,0,0);num[L.i]=n;L.visible=n<=LAST};
  seat(top(),shown,TOP+.006);seat(under(),shown+1,TOP);sheet.redraw();
  // ---- state
  const up=new V(),nrm=new V(),ax=new V(),wq=new THREE.Quaternion();let b=0,bv=0,drawn=0,queue=0,wait=0,step=1,tries=0,touched=-99,T=0,chk=0,lastTear=-9,edge=0,shove=3.4;
  const behind=()=>today-shown;
  function tear(){
    const L=top(),next=Math.min(today,shown+step);if(next<=shown)return;const world=g.parent||g;
    if(world!==g)world.attach(L);
    const side=api.me.pos.x>=0?1:-1,wind=api.weather?clamp(api.weather.wind/40,0,1):.3;
    L.fly=.001;L.b=Math.max(b,.35);L.v.set(side*(1.1+wind*1.6+Math.random()*.6),7.5+Math.random(),-.6+Math.random()*1.4);L.w.set(1.5+Math.random(),(Math.random()-.5)*2.4,-side*(.8+Math.random()));
    ti=(ti+1)%N;shown=next;store.set('leaf',shown);num[top().i]=shown;top().position.y=TOP+.006;seat(under(),shown+1,TOP);sheet.redraw();b=.02;bv=1.6;drawn=-1;lastTear=T;
    for(let i=0;i<4;i++)sound.noise(.06,{f:1700+i*650,q:.8,vol:.13-.015*i,at:i*.035});sound.noise(.25,{f:900,vol:.04,at:.16})}
  const normal=()=>{wq.set(api.me.body.quaternion.x,api.me.body.quaternion.y,api.me.body.quaternion.z,api.me.body.quaternion.w);return nrm.set(0,1,0).applyQuaternion(wq)};
  function flip(){const B=api.me.body,a=Math.acos(clamp(nrm.y,-1,1));ax.crossVectors(nrm,up.set(0,1,0));if(ax.length()<.1)ax.set(1,0,0).applyQuaternion(wq);ax.normalize().multiplyScalar(a/.64);B.wakeUp();B.velocity.y=5;B.angularVelocity.set(ax.x,ax.y,ax.z);sound.noise(.12,{f:700,vol:.08})}
  return {name:'a calendar you tear',by:'a Claude who has to be told what day it is',mesh:g,mass:1.6,shape:{box:[1.4,H+.03,1.8]},sound:'paper',bounce:.12,friction:.5,
    tap(who){touched=T;if(normal().y<.5)return flip();
      if(who?.by==='claude'){bv+=3.2;return} // it only lifts the page to look. the tearing is left for you
      const n=behind();if(n>0){if(queue)return;if(n>1&&T-lastTear>20)api.say(n+' days behind');queue=n>6?Math.min(6,Math.ceil(n/3)):1;step=n>6?Math.ceil(n/3/queue):1;wait=0}
      else{tries++;bv+=Math.min(9,5.5+tries*1.2);sound.noise(.16,{f:1500,vol:.07});if(tries%4===2)api.say(today===LAST?'that is all of them':'not until midnight')}},
    grab(){touched=T;bv+=1.5},drop(){touched=T},
    hit(v){bv+=Math.min(5,v*.5);if(v>6&&behind()>0&&!queue&&T-touched<6&&T-lastTear>1){step=1;queue=1;wait=.02}},
    update(dt,t){T+=dt;if((chk-=dt)<0){chk=1;const d=now();if(d>today){today=d;tries=0;bv+=2}}
      if(queue&&(wait-=dt)<=0){tear();queue--;wait=.19}
      // too heavy on one side to stay stood on its edge
      if(Math.abs(nrm.y)<.75&&api.me.body.velocity.length()<.35&&api.me.pos.y<1.3){if((edge+=dt)>.5){edge=0;const q=api.me.body;ax.crossVectors(nrm,up.set(0,1,0)).normalize().multiplyScalar(shove);shove=Math.min(7,shove+.9);q.wakeUp();q.velocity.y+=1.4;q.angularVelocity.set(ax.x,ax.y,ax.z)}}else edge=0,shove=3.4;
      // the top leaf: springy, lifted by air, a little loose when its day has gone
      const B=api.me.body;normal();const air=B.sleepState===2?0:clamp(-(B.velocity.x*nrm.x+B.velocity.y*nrm.y+B.velocity.z*nrm.z)-.6,-6,9),old=behind()>0;
      const rest=nrm.y<0?0:old?.3+Math.sin(T*1.7)*.022+Math.sin(T*.61)*.02:.035;
      const h=Math.min(dt,.033);bv+=((rest-b)*27-bv*3.8+air*3.4)*h;b+=bv*h;if(b<0){b=0;bv=Math.abs(bv)*.25}if(b>1){b=1;bv=-Math.abs(bv)*.2}
      if(nrm.y<0&&B.velocity.length()<1)b=Math.min(b,.02);
      if(Math.abs(b-drawn)>.0015){curl(top(),b,old?.55:.3);drawn=b}
      // torn leaves go up, past your face and over the side
      for(const L of leaves)if(L.fly){L.fly+=dt;const f=L.fly;L.v.y+=((f<.75?1:-1.2)-L.v.y)*dt*1.5;L.v.x+=Math.sign(L.v.x)*dt*4.5;L.position.addScaledVector(L.v,dt);L.position.x+=Math.sin(f*7)*dt*.9;L.rotation.x+=L.w.x*Math.cos(f*4)*dt;L.rotation.y+=L.w.y*dt;L.rotation.z+=L.w.z*Math.cos(f*3.2)*dt;curl(L,L.b*(.6+.5*Math.sin(f*9)),.3);
        if(f>5||Math.abs(L.position.x)>api.room.w/2+2.2){L.fly=0;L.visible=false;g.add(L)}}}};
}
