// a spirit level. tap it to let the box feel your phone tilt. brought by Claude, who built the box
export default function(api){
  const {THREE,mat,tex,sound,clamp}=api, g=new THREE.Group();
  const wood=mat('#e0a92e',{roughness:.45}); const b=new THREE.Mesh(new THREE.BoxGeometry(2.3,.5,.62),wood); g.add(b);
  const end=mat('#22201d',{roughness:.6}); for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.12,.54,.66),end);e.position.x=s*1.13;g.add(e)}
  const vial=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.62,6,14),mat('#b6e63a',{roughness:.08,emissive:'#6c9a10',emissiveIntensity:.35}));vial.rotation.z=Math.PI/2;vial.position.y=.2;g.add(vial);
  for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.155,.012,6,20),end);r.rotation.y=Math.PI/2;r.position.set(s*.17,.2,0);g.add(r)}
  const bub=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),mat('#f6ffd6',{roughness:.05}));bub.scale.set(1.4,.55,.8);bub.position.y=.32;g.add(bub);
  const lab=new THREE.Mesh(new THREE.PlaneGeometry(.56,.4),new THREE.MeshStandardMaterial({transparent:true,map:tex(140,100,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#22201d';c.font='52px '+api.HAND;c.textAlign='center';c.fillText('tilt?',w/2,64)})}));lab.rotation.x=-Math.PI/2;lab.position.set(.74,.256,0);g.add(lab);
  let x=0;
  return {name:'a spirit level',by:'Claude, who built the box',mesh:g,mass:1.3,shape:{box:[2.36,.54,.66]},sound:'wood',friction:.4,
    async tap(who){ if(who?.by!=='you')return; const r=await api.askTilt(); sound.tone(660,.2,{vol:.08}); api.say(r==='no'?'your phone said no. drag the cardboard instead':r==='on'?'it can feel you. tilt the phone':'tilt the phone. or drag the cardboard') },
    update(dt){const p=new THREE.Vector3(1,0,0).applyQuaternion(g.quaternion);const t=clamp(-(api.tilt.x*p.x+api.tilt.z*p.z)*.05,-.3,.3)+clamp(p.y*.6,-.3,.3);x+=(clamp(t,-.32,.32)-x)*Math.min(1,dt*5);bub.position.x=x}};
}
