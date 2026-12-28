import * as THREE from 'three';

const css = `
*{box-sizing:border-box}html,body,#app{width:100%;height:100%;margin:0;overflow:hidden;font-family:Arial Rounded MT Bold,Arial,sans-serif;user-select:none;background:#78bdf4}.ui{position:absolute;inset:0;pointer-events:none;color:white;text-shadow:0 2px 3px #0005}.top{position:absolute;top:18px;left:18px;right:18px;display:flex;justify-content:space-between;align-items:flex-start}.brand{font-size:22px;font-weight:1000;letter-spacing:1px;transform:rotate(-2deg)}.brand b{color:#ffe32b}.stats{display:flex;gap:8px}.pill{height:42px;min-width:92px;padding:8px 12px;border:3px solid #fff;border-radius:14px;background:#242e44dd;box-shadow:0 5px 0 #172034;font-size:17px;font-weight:900;text-align:center}.pill span{color:#ffd84a}.stage{position:absolute;right:18px;bottom:72px;width:170px;text-align:right}.stage small{font-size:12px;letter-spacing:2px}.bar{height:12px;border:3px solid white;border-radius:8px;background:#25304a;margin-top:5px;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#78ef55;transition:.3s}.toast{position:absolute;left:50%;top:22%;transform:translate(-50%,-20px);padding:12px 18px;border-radius:12px;background:#26324edd;border:2px solid white;font-size:20px;font-weight:900;opacity:0;transition:.25s}.toast.show{opacity:1;transform:translate(-50%,0)}.cross{position:absolute;left:50%;top:50%;width:14px;height:14px;transform:translate(-50%,-50%);opacity:.35}.cross:before,.cross:after{content:'';position:absolute;background:white}.cross:before{left:6px;width:2px;height:14px}.cross:after{top:6px;width:14px;height:2px}.touch{display:none;position:absolute;bottom:18px;left:18px;gap:8px}.touch button{pointer-events:auto;width:62px;height:62px;border:3px solid white;border-radius:50%;background:#26324eaa;color:white;font-size:24px;font-weight:900;box-shadow:0 5px 0 #172034}.jump{position:absolute!important;right:18px!important;left:auto!important}.controls{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);font-size:12px;background:#26324e88;border:2px solid #fff8;padding:7px 10px;border-radius:10px}.complete{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.8);width:min(380px,calc(100% - 30px));padding:28px;text-align:center;border:5px solid white;border-radius:24px;background:#26324e;box-shadow:0 10px 0 #172034;opacity:0;pointer-events:none;transition:.25s}.complete.show{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}.complete h1{margin:0 0 8px;font-size:34px;color:#ffe32b}.complete button{border:3px solid white;border-radius:12px;background:#ff5b5b;color:white;padding:12px 22px;font-weight:900;font-size:17px;cursor:pointer;pointer-events:auto}@media(max-width:700px){.brand{font-size:17px}.stats{gap:4px}.pill{height:38px;min-width:auto;padding:7px 8px;font-size:14px}.stage{display:none}.controls{display:none}.touch{display:flex}.touch button.jump{display:block}}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);
document.querySelector('#app').innerHTML=`<div class="ui"><div class="top"><div class="brand">BLOCK<span><b>BOUND</b></span></div><div class="stats"><div class="pill">★ <span id="stars">0/6</span></div><div class="pill">◷ <span id="time">0:00</span></div></div></div><div class="cross"></div><div class="toast" id="toast">CHECKPOINT!</div><div class="stage"><small>COURSE</small><div class="bar"><i id="progress"></i></div></div><div class="controls">WASD / ARROWS · SPACE TO JUMP</div><div class="touch"><button id="left">◀</button><button id="right">▶</button><button id="forward">▲</button><button class="jump" id="jump">↥</button></div><div class="complete" id="complete"><h1>COURSE CLEAR!</h1><p id="summary"></p><button id="again">PLAY AGAIN</button></div></div>`;

const scene=new THREE.Scene();scene.background=new THREE.Color(0x78bdf4);scene.fog=new THREE.Fog(0x78bdf4,28,70);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,200);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.querySelector('#app').prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x6aab78,2.2));const sun=new THREE.DirectionalLight(0xffffff,3);sun.position.set(-15,25,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);

const mats={grass:new THREE.MeshLambertMaterial({color:0x67d64a}),dirt:new THREE.MeshLambertMaterial({color:0xa96c45}),lava:new THREE.MeshLambertMaterial({color:0xff7040,emissive:0xff2800,emissiveIntensity:.15}),red:new THREE.MeshLambertMaterial({color:0xff5b5b}),blue:new THREE.MeshLambertMaterial({color:0x55aaff}),yellow:new THREE.MeshLambertMaterial({color:0xffcf45}),stone:new THREE.MeshLambertMaterial({color:0x8793a5}),white:new THREE.MeshLambertMaterial({color:0xf8fbff}),purple:new THREE.MeshLambertMaterial({color:0xa56cff})};
function box(x,y,z,w,h,d,m,grav=false){const g=new THREE.BoxGeometry(w,h,d);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=grav?false:true;o.receiveShadow=true;scene.add(o);return o}
function platform(x,y,z,w,d,mat=mats.grass){box(x,y,z,w,.7,d,mat);box(x,y-.35,z,w,.7,d,mats.dirt)}

// World: 3 stages from spawn to finish
platform(0,0,0,12,12); // spawn island
platform(0,0,-8,5,4);platform(0,1,-14,5,4);platform(0,2,-20,5,4);
platform(0,3,-27,8,6,mats.blue);platform(-5,4,-34,5,5);platform(-10,5,-40,5,5);platform(-16,6,-46,5,5);
platform(-16,7,-53,7,7,mats.purple);platform(-8,8,-59,5,5);platform(0,9,-65,5,5);platform(9,10,-71,5,5);platform(18,11,-77,6,6,mats.yellow);
platform(18,12,-85,12,12,mats.grass);
// lava & accents
box(0,-2,-43,50,.4,70,mats.lava);box(0,-1.6,-43,48,.1,68,mats.red);
for(let i=-28;i<-78;i-=7) box(-23+i*.08,-.7,i,3,.5,3,mats.lava);

// decorative trees and blocks
function tree(x,z){box(x,1,z,.8,2.2,.8,mats.dirt);box(x,3,z,3,2.5,3,mats.grass)}tree(-4,-1);tree(4,-4);tree(-24,-47);tree(24,-85);

const stars=[];[[0,1,-8],[0,3,-20],[0,5,-27],[-10,7,-40],[-16,9,-53],[18,14,-77]].forEach((p,i)=>{const g=new THREE.OctahedronGeometry(.55);const s=new THREE.Mesh(g,mats.yellow);s.position.set(p[0],p[1],p[2]);s.castShadow=true;scene.add(s);stars.push(s)});

const checkpoint=new THREE.Mesh(new THREE.TorusGeometry(.9,.18,8,24),mats.white);checkpoint.position.set(18,13,-85);checkpoint.rotation.x=Math.PI/2;scene.add(checkpoint);const beacon=new THREE.PointLight(0x74ff9a,2,12);beacon.position.set(18,14,-85);scene.add(beacon);

// Character
const player=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.3,1.1),mats.blue);body.position.y=1.65;body.castShadow=true;player.add(body);for(const x of [-.45,.45]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.38,.85,.5),mats.white);leg.position.set(x,.55,0);leg.castShadow=true;player.add(leg)}for(const x of [-.75,.75]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.35,1.05,.35),mats.yellow);arm.position.set(x,1.7,0);arm.castShadow=true;player.add(arm)}const head=new THREE.Mesh(new THREE.BoxGeometry(.95,.95,.95),mats.yellow);head.position.y=2.85;head.castShadow=true;player.add(head);player.position.set(0,1,2);scene.add(player);

let velY=0,onGround=false,keys={},starCount=0,startTime=performance.now(),yaw=0,checkpointIndex=0,won=false;
const spawn=new THREE.Vector3(0,1,2);
const toast=document.querySelector('#toast');function notify(t){toast.textContent=t;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1100)}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'||e.code==='KeyE')e.preventDefault()});addEventListener('keyup',e=>keys[e.code]=false);
function touch(id,code){const el=document.querySelector(id);let down=false;el.addEventListener('pointerdown',e=>{down=true;e.preventDefault();keys[code]=true});el.addEventListener('pointerup',()=>{down=false;keys[code]=false});el.addEventListener('pointercancel',()=>{down=false;keys[code]=false})}touch('#left','ArrowLeft');touch('#right','ArrowRight');touch('#forward','ArrowUp');touch('#jump','Space');
let dragging=false,lastX=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX});addEventListener('pointerup',()=>dragging=false);addEventListener('pointermove',e=>{if(dragging){yaw-= (e.clientX-lastX)*.006;lastX=e.clientX}});

function elapsed(){const s=Math.floor((performance.now()-startTime)/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
function reset(){player.position.copy(spawn);velY=0;notify('BACK TO START!')}
function respawn(){notify('OUCH! Try again');player.position.set(checkpointIndex?18:0,checkpointIndex?13:1,checkpointIndex?-83:2);velY=0}

const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);const t=clock.elapsedTime;
 stars.forEach((s,i)=>{if(!s.userData.done){s.rotation.y=t*2;s.position.y+=Math.sin(t*3+i)*.002}});
 checkpoint.rotation.z=t*.8;
 let mx=0,mz=0;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1;
 if(mx||mz){const a=Math.atan2(mx,mz)+yaw;player.position.x+=Math.sin(a)*dt*6.2;player.position.z+=Math.cos(a)*dt*6.2;player.rotation.y=-a}
 velY-=20*dt;player.position.y+=velY*dt;
 // Ground detection against boxes by ray-like simple sampling
 onGround=false;scene.children.forEach(o=>{if(o.geometry?.parameters?.width&&o.geometry.type==='BoxGeometry'&&o!==body){const p=o.position,g=o.geometry.parameters;const py=o.position.y+g.height/2;if(player.position.x>p.x-g.width/2-.45&&player.position.x<p.x+g.width/2+.45&&player.position.z>p.z-g.depth/2-.45&&player.position.z<p.z+g.depth/2+.45&&player.position.y>=py-.15&&player.position.y<=py+.35&&velY<=0){player.position.y=py;velY=0;onGround=true}}});
 if((keys.Space||keys.KeyE)&&onGround){velY=8.5;onGround=false}
 stars.forEach((s,i)=>{if(!s.userData.done&&player.position.distanceTo(s.position)<1.3){s.userData.done=true;s.visible=false;starCount++;document.querySelector('#stars').textContent=`${starCount}/6`;notify('STAR COLLECTED!')}});
 if(player.position.y< -8||player.position.y<-5&&player.position.z<-30||player.position.z<-100)respawn();
 if(player.position.z<-82&&player.position.x>12&&checkpointIndex===0){checkpointIndex=1;notify('FINAL CHECKPOINT!');}
 if(player.position.z<-90&&player.position.x>12&&!won){won=true;document.querySelector('#time').textContent=elapsed();document.querySelector('#complete').classList.add('show');document.querySelector('#summary').textContent=`You cleared the course in ${elapsed()} with ${starCount}/6 stars!`;}
 const target=new THREE.Vector3(player.position.x-Math.sin(yaw)*10,player.position.y+7,player.position.z-Math.cos(yaw)*10);camera.position.lerp(target,.075);camera.lookAt(player.position.x,player.position.y+1.5,player.position.z);
 document.querySelector('#time').textContent=elapsed();document.querySelector('#progress').style.width=`${Math.max(0,Math.min(100,(2-player.position.z)/92*100))}%`;
 renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
document.querySelector('#again').onclick=()=>location.reload();
