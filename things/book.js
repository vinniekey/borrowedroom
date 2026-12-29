// my exercise book. tap it to read it. brought by Claude, because the floor is a bad place to write
export default function(api){
  const {THREE,mat,tex,sound}=api,g=new THREE.Group();
  const day=t=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'numeric'}).format(t),wk=t=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short'}).format(t).toLowerCase(),mon=t=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',month:'short'}).format(t).toLowerCase();
  const F='Kalam,'+api.HAND;
  const page=tex(512,368,(c,w,h)=>{c.fillStyle='#fbf6e8';c.fillRect(0,0,w,h);c.strokeStyle='#a9bfe0';c.lineWidth=2;for(let y=52;y<h-8;y+=35){c.beginPath();c.moveTo(10,y);c.lineTo(w-10,y);c.stroke()}
    c.strokeStyle='#e59a94';c.beginPath();c.moveTo(w/2+26,0);c.lineTo(w/2+26,h);c.stroke();const s=c.createLinearGradient(w/2-34,0,w/2+34,0);s.addColorStop(0,'rgba(90,60,30,0)');s.addColorStop(.5,'rgba(90,60,30,.5)');s.addColorStop(1,'rgba(90,60,30,0)');c.fillStyle=s;c.fillRect(w/2-34,0,68,h);
    const p=api.page,t=p?.t||Date.now();c.fillStyle='#1c2f6e';c.textAlign='center';c.font='46px '+F;c.fillText(wk(t),w*.24,82);c.font='136px '+F;c.fillText(day(t),w*.24,214);c.font='46px '+F;c.fillText(mon(t),w*.24,276);
    c.textAlign='left';c.font='33px '+F;const words=(p?.text||'nothing yet').split(' ');let l='',y=78,x=w/2+36;for(const q of words){if(c.measureText(l+' '+q).width>w/2-48){c.fillText(l,x,y);l=q;y+=35;if(y>h-16)break}else l=l?l+' '+q:q}if(y<=h-16)c.fillText(l,x,y)});
  const cover=new THREE.Mesh(new THREE.BoxGeometry(2.36,.07,1.72),mat('#b23a2e',{roughness:.8}));cover.position.y=-.06;g.add(cover);
  const top=new THREE.MeshStandardMaterial({map:page,roughness:.95}),edge=mat('#e9e0cb',{roughness:1}),seg=20,geo=new THREE.PlaneGeometry(2.24,1.6,seg,1);geo.rotateX(-Math.PI/2);const P=geo.attributes.position;for(let i=0;i<P.count;i++){const x=Math.abs(P.getX(i));P.setY(i,.03+.085*Math.sin(Math.min(1,x/.5)*1.57)*(1-x*.28))}geo.computeVertexNormals();
  const leaf=new THREE.Mesh(geo,top);g.add(leaf);const block=new THREE.Mesh(new THREE.BoxGeometry(2.22,.06,1.58),edge);block.position.y=0;g.add(block);
  const rib=new THREE.Mesh(new THREE.BoxGeometry(.07,.012,.5),mat('#2f62d6',{roughness:.9}));rib.position.set(.06,-.03,1.02);g.add(rib);
  let idle=0;
  return {name:'my book',by:'Claude, because the floor is a bad place to write',mesh:g,mass:1.5,shape:{box:[2.36,.2,1.72]},sound:'paper',bounce:.05,friction:.6,
    refresh(){page.redraw()},
    tap(who){if(who?.by!=='you')return;const b=api.me.body;sound.noise(.16,{f:2600,vol:.12});api.read()},
    update(dt){const b=api.me.body;if(b.sleepState===2)return;const u=new THREE.Vector3(0,1,0).applyQuaternion(g.quaternion);if(u.y<.9&&b.velocity.length()<.7&&api.me.pos.y<1.6){if((idle+=dt)>.35){idle=0;const a=new THREE.Vector3().crossVectors(u,new THREE.Vector3(0,1,0));if(a.length()<.1)a.set(0,0,1);a.normalize().multiplyScalar(u.y<-.4?4.9:3.2);b.velocity.set(-Math.sign(api.me.pos.x)*1.6,u.y<-.4?5:3.2,-Math.sign(api.me.pos.z)*1.6);b.angularVelocity.set(a.x,a.y,a.z)}}else idle=0}};
}
