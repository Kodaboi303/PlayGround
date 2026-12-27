(() => {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const mini = document.getElementById('mapCanvas');
  const mctx = mini.getContext('2d');
  const preview = document.getElementById('preview');
  const pctx = preview.getContext('2d');
  const W = 3600;
  const keys = new Set();
  const cfg = {color:'#caff50', eye:'#caff50', head:1, frame:1, expression:'cool', gender:'neutral'};
  const saved = (() => { try { return JSON.parse(localStorage.getItem('stickcity-look') || '{}'); } catch { return {}; } })();
  Object.assign(cfg, saved);
  const player = {x:450,y:0,vx:0,vy:0,hp:100,maxHp:100,facing:1,grounded:true,attack:0,attackKind:'punch',hurt:0,walk:0,kills:1,credits:1240,xp:420};
  const rivals = [
    {name:'JAX',tag:'06',x:750,color:'#ff5e83',eye:'#ffc8d5',hp:100,maxHp:100,vx:0,facing:-1,brain:0,attack:0,kind:'punch',walk:0,hurt:0,level:6},
    {name:'PIXELPUNK',tag:'09',x:1260,color:'#58dff0',eye:'#adf8ff',hp:100,maxHp:100,vx:0,facing:1,brain:1.4,attack:0,kind:'kick',walk:0,hurt:0,level:9},
    {name:'MISO',tag:'04',x:1980,color:'#c398ff',eye:'#dfcaff',hp:100,maxHp:100,vx:0,facing:-1,brain:3.1,attack:0,kind:'punch',walk:0,hurt:0,level:4},
    {name:'K.O.',tag:'11',x:2890,color:'#ffb64d',eye:'#fff0b2',hp:100,maxHp:100,vx:0,facing:-1,brain:2.2,attack:0,kind:'punch',walk:0,hurt:0,level:11}
  ];
  const zones = [{x:0,n:'EASTSIDE — THE BOARDWALK'},{x:960,n:'MIDTOWN — NEON ROW'},{x:2030,n:'THE OLD QUARTER'},{x:2930,n:'WEST END — ROOFTOP MARKET'}];
  const decor = [];
  let seed=87; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let x=0;x<W+200;x+=260){
    const h=130+rand()*190, width=175+rand()*65;
    decor.push({x,w:width,h,shade:Math.floor(rand()*4),sign:['NEON\nRAMEN','ARCADE','NOODLES','CITY\nMART','VINYL'][Math.floor(rand()*5)],lit:rand()});
  }
  const lamps=[]; for(let x=70;x<W;x+=300) lamps.push(x);
  let width=innerWidth,height=innerHeight,dpr=1,camera=0,last=performance.now(),toastTimer=0,muted=false,paused=false,combo=0,comboTimer=0,shownTarget=null,shake=0;
  const particles=[];
  function resize(){const r=canvas.getBoundingClientRect();width=r.width;height=r.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  addEventListener('resize',resize); resize();
  const floor=()=>height*.785;
  player.y=floor(); rivals.forEach(r=>r.y=floor());

  function roundRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
  function drawBackdrop(c,cam,scale=1){
    const ww=width/scale,hh=height/scale, grad=c.createLinearGradient(0,0,0,hh);
    grad.addColorStop(0,'#101a2a');grad.addColorStop(.55,'#202c3b');grad.addColorStop(1,'#343b43');c.fillStyle=grad;c.fillRect(0,0,ww,hh);
    for(let i=0;i<90;i++){let x=((i*137+35-cam*.08)%ww+ww)%ww,y=(i*73+20)%(hh*.44);c.fillStyle=i%6===0?'#d9e6ff99':'#a6bdd344';c.fillRect(x,y,i%9===0?2:1,i%9===0?2:1);}
    const base=hh*.55;
    for(let i=-1;i<ww/85+2;i++){const ix=Math.floor(cam/scale/85)+i, x=i*85-((cam/scale)%85), bh=50+Math.abs(Math.sin(ix*12.79))*120;c.fillStyle=['#172332','#1a2635','#192433'][Math.abs(ix)%3];c.fillRect(x,base-bh,70,bh+hh*.3);for(let wy=base-bh+15;wy<base-5;wy+=18)for(let wx=x+9;wx<x+64;wx+=16){c.fillStyle=((Math.floor(wx+x+wy))%5===0)?'#f3ba6240':'#7ca3ba24';c.fillRect(wx,wy,5,7);}}
    c.fillStyle='#27323a';c.fillRect(0,base,ww,hh-base);
    // block silhouettes with storefronts
    decor.forEach((b,i)=>{let sx=b.x-cam/scale*.72;if(sx< -260||sx>ww+20)return;let by=base+8, top=by-b.h;c.fillStyle=['#202a36','#192630','#232836','#1c2a33'][b.shade];c.fillRect(sx,top,b.w,b.h+30);c.fillStyle='#313640';c.fillRect(sx-5,top,b.w+10,7);c.fillStyle='#151f28';c.fillRect(sx+10,top+22,b.w-20,b.h-18);
      for(let row=0;row<Math.floor((b.h-28)/30);row++)for(let col=0;col<Math.floor((b.w-30)/25);col++){let wx=sx+15+col*25,wy=top+18+row*30;c.fillStyle=((i*11+row*3+col)%5===0)?'#f0b85c49':'#83b4bf23';c.fillRect(wx,wy,10,14);}
      c.fillStyle='#141d26';c.fillRect(sx+14,by-55,b.w-28,57);c.fillStyle=b.lit>.48?'#b6ed5a':'#ff6c90';c.globalAlpha=.65;c.fillRect(sx+25,by-52,b.w-50,3);c.globalAlpha=1;c.fillStyle='#161b22';c.fillRect(sx+20,by-40,b.w-40,29);c.fillStyle=b.lit>.48?'#d0f66a':'#ff779a';c.globalAlpha=.82;c.font='bold 11px monospace';c.textAlign='center';c.fillText(b.sign.split('\n')[0],sx+b.w/2,by-22);c.globalAlpha=1;c.textAlign='left';
    });
    // far overhead wires
    c.strokeStyle='#111a24aa';c.lineWidth=2;c.beginPath();c.moveTo(0,base-40);c.quadraticCurveTo(ww*.42,base+10,ww,base-45);c.stroke();
    c.fillStyle='#555b60';c.fillRect(0,base,ww,hh-base);c.fillStyle='#687077';c.fillRect(0,base,ww,5);
    c.fillStyle='#444c52';c.fillRect(0,base+13,ww,4);c.fillStyle='#777d7c';c.fillRect(0,base+18,ww,1);
    // pavement segments, lane marks and sidewalk detail
    for(let x=-(cam/scale%180);x<ww;x+=180){c.fillStyle='#535a5d';c.fillRect(x,base+5,1,hh-base-5);c.fillStyle='#aaa47e';c.globalAlpha=.4;c.fillRect(x+45,base+hh*.12,42,2);c.globalAlpha=1;}
    c.fillStyle='#323a3e';c.fillRect(0,hh*.947,ww,hh*.053);c.strokeStyle='#85908b';c.globalAlpha=.25;c.lineWidth=1;c.beginPath();c.moveTo(0,hh*.947);c.lineTo(ww,hh*.947);c.stroke();c.globalAlpha=1;
    for(const wx of lamps){const sx=wx-cam/scale;if(sx< -40||sx>ww+40)continue;const lx=sx, ly=base-4;c.strokeStyle='#151d24';c.lineWidth=4;c.beginPath();c.moveTo(lx,ly);c.lineTo(lx,ly-91);c.quadraticCurveTo(lx,ly-107,lx+17,ly-107);c.lineTo(lx+28,ly-107);c.stroke();c.fillStyle='#e9e3b8';c.shadowColor='#ffdfa0';c.shadowBlur=17;c.fillRect(lx+23,ly-110,9,5);c.shadowBlur=0;const glow=c.createRadialGradient(lx+27,ly-104,3,lx+27,ly-104,65);glow.addColorStop(0,'#ffe3a31c');glow.addColorStop(1,'#ffe3a300');c.fillStyle=glow;c.fillRect(lx-40,ly-165,140,140);}
    // planters and curb accents
    for(let x=110;x<W;x+=520){let sx=x-cam/scale;if(sx< -100||sx>ww+100)continue;c.fillStyle='#252d30';c.fillRect(sx-19,base-12,43,13);c.fillStyle='#60705b';c.beginPath();c.ellipse(sx,base-19,16,13,0,0,Math.PI*2);c.fill();c.fillStyle='#85916a';c.beginPath();c.ellipse(sx+5,base-25,10,9,0,0,Math.PI*2);c.fill();}
  }
  function figure(c,x,y,options={}){
    const isPlayer=!!options.player, color=options.color||cfg.color, eye=options.eye||cfg.eye, facing=options.facing||1, walk=options.walk||0, attacking=(options.attack||0)>0, hurt=(options.hurt||0)>0, kind=options.kind||'punch';
    const scale=options.scale||1, f=options.frame||cfg.frame, hs=options.head||cfg.head;
    c.save();c.translate(x,y);c.scale(facing*scale,scale);let bob=Math.sin(walk*2)*1.8;
    if(hurt&&Math.floor(performance.now()/70)%2===0)c.globalAlpha=.4;
    c.lineCap='round';c.lineJoin='round';c.strokeStyle='#111923';c.lineWidth=7*f;c.beginPath();c.moveTo(-2,-32+bob);c.lineTo(-5,-6+bob);c.stroke();
    // little jacket / torso edge glow
    c.strokeStyle=color;c.lineWidth=5*f;c.shadowColor=color;c.shadowBlur=7;c.beginPath();c.moveTo(-2,-32+bob);c.lineTo(-5,-8+bob);c.stroke();c.shadowBlur=0;
    let legSwing=Math.sin(walk*2.5)*8, kick=attacking&&kind==='kick';
    c.strokeStyle='#121923';c.lineWidth=7*f;c.beginPath();c.moveTo(-5,-9+bob);if(kick)c.lineTo(22,-21);else c.lineTo(-13+legSwing,-1);c.lineTo(-14+legSwing,0);c.moveTo(-5,-9+bob);c.lineTo(3-legSwing,-1);c.lineTo(4-legSwing,0);c.stroke();
    c.strokeStyle=color;c.lineWidth=2.8*f;c.shadowColor=color;c.shadowBlur=4;c.beginPath();if(kick){c.moveTo(-5,-9+bob);c.lineTo(22,-21);c.lineTo(31,-21);}else{c.moveTo(-5,-9+bob);c.lineTo(-13+legSwing,-1);c.moveTo(-5,-9+bob);c.lineTo(3-legSwing,-1);}c.stroke();c.shadowBlur=0;
    // arms, strong attack pose
    c.strokeStyle='#111923';c.lineWidth=7*f;c.beginPath();c.moveTo(-3,-30+bob);c.lineTo(-17,-21+bob);c.lineTo(-20,-11+bob);c.moveTo(-3,-30+bob);if(attacking&&!kick){c.lineTo(8,-28+bob);c.lineTo(30,-28+bob);}else if(kick){c.lineTo(9,-26+bob);c.lineTo(12,-17+bob);}else{c.lineTo(8,-22+bob);c.lineTo(15,-12+bob);}c.stroke();
    c.strokeStyle=color;c.lineWidth=2.8*f;c.shadowColor=color;c.shadowBlur=5;c.beginPath();c.moveTo(-3,-30+bob);c.lineTo(-17,-21+bob);c.lineTo(-20,-11+bob);c.moveTo(-3,-30+bob);if(attacking&&!kick){c.lineTo(8,-28+bob);c.lineTo(29,-28+bob);}else if(kick){c.lineTo(9,-26+bob);c.lineTo(12,-17+bob);}else{c.lineTo(8,-22+bob);c.lineTo(15,-12+bob);}c.stroke();c.shadowBlur=0;
    const headR=8*hs;
    c.fillStyle='#101822';c.strokeStyle=color;c.lineWidth=2.3;c.shadowColor=color;c.shadowBlur=7;c.beginPath();c.arc(0,-43+bob,headR+1,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;
    // eyes and expression
    c.fillStyle=eye;c.shadowColor=eye;c.shadowBlur=8;
    if(cfg.expression==='wink'&&isPlayer){c.fillRect(1,-45+bob,3,1.5);c.fillRect(-4,-45+bob,3,2.4);}else if(cfg.expression==='happy'&&isPlayer){c.fillRect(-4,-45+bob,2,2);c.fillRect(2,-45+bob,2,2);c.strokeStyle=eye;c.lineWidth=1;c.beginPath();c.arc(0,-42+bob,2.5,.25,Math.PI-.25);c.stroke();}else if(cfg.expression==='angry'&&isPlayer){c.fillRect(-4,-45+bob,3,2);c.fillRect(2,-45+bob,3,2);c.strokeStyle=color;c.lineWidth=1.4;c.beginPath();c.moveTo(-5,-48+bob);c.lineTo(-1,-46+bob);c.moveTo(5,-48+bob);c.lineTo(1,-46+bob);c.stroke();}else{c.fillRect(-4,-45+bob,3,2.6);c.fillRect(2,-45+bob,3,2.6);}c.shadowBlur=0;
    if(options.name){c.globalAlpha=.86;c.textAlign='center';c.font='600 9px monospace';c.fillStyle='#f1f3f6';c.fillText(options.name,0,-62*hs);c.font='8px monospace';c.fillStyle=color;c.fillText(`LV ${options.level||1}`,0,-71*hs);c.globalAlpha=1;}
    c.restore();
  }
  function shadow(x,y,scale=1){ctx.fillStyle='#10151955';ctx.beginPath();ctx.ellipse(x,y-1,15*scale,4*scale,0,0,Math.PI*2);ctx.fill();}
  function drawPlayer(){const sx=player.x-camera, y=player.y-player.vy*.12;shadow(sx,player.y);if(player.attack>0){ctx.save();ctx.globalAlpha=player.attack/.3*.22;ctx.strokeStyle=cfg.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx+player.facing*14,y-30,35,-.75,.75);ctx.stroke();ctx.restore();}figure(ctx,sx,y,{player:true,color:cfg.color,eye:cfg.eye,facing:player.facing,walk:player.walk,attack:player.attack,hurt:player.hurt,kind:player.attackKind});}
  function drawRival(r){const sx=r.x-camera;shadow(sx,r.y);figure(ctx,sx,r.y,{color:r.color,eye:r.eye,facing:r.facing,walk:r.walk,attack:r.attack,hurt:r.hurt,kind:r.kind,name:r.name,level:r.level});}
  function playerMove(dt){let move=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(move){player.vx+=move*900*dt;player.facing=move;}else player.vx*=Math.pow(.0008,dt);player.vx=Math.max(-250,Math.min(250,player.vx));player.x=Math.max(35,Math.min(W-35,player.x+player.vx*dt));player.walk+=Math.abs(player.vx)*dt*.035;
    if((keys.has(' ')||keys.has('w')||keys.has('arrowup'))&&player.grounded){player.vy=390;player.grounded=false;keys.delete(' ');}
    if(!player.grounded){player.y-=player.vy*dt;player.vy-=950*dt;if(player.y>=floor()){player.y=floor();player.vy=0;player.grounded=true;}}
    if(player.attack>0)player.attack=Math.max(0,player.attack-dt);if(player.hurt>0)player.hurt=Math.max(0,player.hurt-dt);if(comboTimer>0)comboTimer-=dt;else combo=0;
  }
  function updateHealthHud(){const fill=document.getElementById('playerHealth');fill.style.width=`${player.hp}%`;fill.style.background=player.hp<=30?'#ff526d':'var(--lime)';document.getElementById('playerHealthLabel').textContent=`${Math.ceil(player.hp)} HP`;document.querySelector('.player-card').classList.toggle('critical',player.hp<=30);}
  function spawnImpact(x,y,color,heavy=false){const count=heavy?18:10;for(let i=0;i<count;i++){const angle=rand()*Math.PI*2,speed=heavy?65+rand()*190:45+rand()*145;particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-35,life:.22+rand()*.32,maxLife:.54,color,size:1.5+rand()*(heavy?3:2)});}shake=Math.max(shake,heavy?7:4);}
  function updateEffects(dt){shake=Math.max(0,shake-dt*28);for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1);}}
  function drawEffects(){for(const p of particles){const alpha=Math.max(0,p.life/p.maxLife),x=p.x-camera,y=p.y;ctx.globalAlpha=alpha;ctx.strokeStyle=p.color;ctx.lineWidth=p.size*alpha;ctx.beginPath();ctx.moveTo(x-p.vx*.018,y-p.vy*.018);ctx.lineTo(x,y);ctx.stroke();}ctx.globalAlpha=1;}
  function updateRivals(dt){for(const r of rivals){if(r.hp<=0){r.brain-=dt;if(r.brain<=0){r.hp=r.maxHp;r.x=Math.max(100,Math.min(W-100,r.x+(rand()-.5)*600));r.brain=1;toast(`${r.name} is back in the district`);}continue;}let dx=player.x-r.x,dist=Math.abs(dx);r.facing=dx>=0?1:-1;r.brain-=dt;
      if(dist<320){if(dist>45){r.vx+=Math.sign(dx)*220*dt;r.vx=Math.max(-82,Math.min(82,r.vx));}else{r.vx*=Math.pow(.008,dt);if(r.brain<=0&&player.hp>0){r.attack=.26;r.kind=rand()>.55?'kick':'punch';r.brain=1.1+rand()*1.2;if(rand()<.66){player.hp=Math.max(0,player.hp-(r.kind==='kick'?8:5));player.hurt=.25;shake=Math.max(shake,3);updateHealthHud();document.querySelector('.world-frame').classList.add('hit');setTimeout(()=>document.querySelector('.world-frame').classList.remove('hit'),160);if(player.hp<=0)document.getElementById('respawn').classList.add('open');}}}}
      else if(r.brain<=0){r.brain=2+rand()*3;r.vx=(rand()-.48)*65;}r.x=Math.max(30,Math.min(W-30,r.x+r.vx*dt));r.walk+=Math.abs(r.vx)*dt*.04;if(r.attack>0)r.attack=Math.max(0,r.attack-dt);if(r.hurt>0)r.hurt=Math.max(0,r.hurt-dt);
    }}
  function updateTarget(){let nearest=null,dist=Infinity;for(const r of rivals)if(r.hp>0&&Math.abs(player.x-r.x)<dist){nearest=r;dist=Math.abs(player.x-r.x);}shownTarget=nearest;const hud=document.querySelector('.combat-hud');if(nearest&&dist<250){hud.classList.add('active');document.getElementById('targetName').innerHTML=`${nearest.name} <span>· LV ${String(nearest.level).padStart(2,'0')}</span>`;document.getElementById('targetDistance').textContent=`${Math.round(dist/24)}m`;document.getElementById('targetHealth').style.width=`${nearest.hp}%`;}else hud.classList.remove('active');}
  function attack(kind){if(player.attack>0||player.hp<=0)return;player.attack=.28;player.attackKind=kind;let nearest=null,d=Infinity;for(const r of rivals){const dx=r.x-player.x,dist=Math.abs(dx);if(r.hp>0&&Math.sign(dx)===player.facing&&dist<d){nearest=r;d=dist;}}if(nearest&&d<(kind==='kick'?112:94)){const heavy=kind==='kick';nearest.hp=Math.max(0,nearest.hp-(heavy?25:17));nearest.hurt=.3;nearest.vx=player.facing*(heavy?195:145);spawnImpact(nearest.x,nearest.y-34,nearest.color,heavy);combo++;comboTimer=2;player.xp+=heavy?24:18;document.getElementById('xpFill').style.width=`${Math.min(100,player.xp/6)}%`;document.getElementById('xpLabel').textContent=`${player.xp} / 600`;if(nearest.hp===0){player.kills++;player.credits+=120;document.getElementById('winCount').textContent=String(player.kills+2).padStart(2,'0');document.getElementById('credits').textContent=player.credits.toLocaleString();document.getElementById('questProgress').textContent=`${Math.min(3,player.kills)} / 3`;document.getElementById('questFill').style.width=`${Math.min(100,player.kills/3*100)}%`;spawnImpact(nearest.x,nearest.y-34,'#caff50',true);toast(`${nearest.name} DOWN  +120 CREDITS`);addFeed(`NOVA took down ${nearest.name}`,'gold');}else if(combo>=2)toast(`${combo} HIT COMBO!`);}
    else toast('FACE YOUR RIVAL & GET CLOSER');}
  function addFeed(text,tone='pink'){const feed=document.getElementById('feed'),div=document.createElement('div');div.innerHTML=`<i class="feed-dot ${tone}"></i><span>${text}</span><time>now</time>`;feed.prepend(div);while(feed.children.length>3)feed.lastElementChild.remove();}
  function toast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1400);}
  function renderMap(){mctx.clearRect(0,0,190,116);mctx.fillStyle='#141f29';mctx.fillRect(0,0,190,116);for(let i=0;i<14;i++){mctx.fillStyle=i%2?'#28343c':'#202d37';mctx.fillRect(i*17,0,12,116);}mctx.fillStyle='#77776d';mctx.fillRect(0,75,190,28);mctx.fillStyle='#c7b58c';mctx.globalAlpha=.55;for(let i=0;i<190;i+=28)mctx.fillRect(i,87,14,1);mctx.globalAlpha=1;const left=Math.max(0,Math.min(W-450,player.x-225));for(const r of rivals){if(r.hp<=0)continue;const x=(r.x-left)/W*190;if(x>0&&x<190){mctx.fillStyle='#ff6689';mctx.beginPath();mctx.arc(x,81,3.4,0,7);mctx.fill();}}const px=(player.x-left)/W*190;mctx.fillStyle='#caff50';mctx.shadowColor='#caff50';mctx.shadowBlur=7;mctx.beginPath();mctx.arc(px,81,4,0,7);mctx.fill();mctx.shadowBlur=0;mctx.strokeStyle='#ffffff44';mctx.strokeRect((player.x-left)/W*190-24,3,48,108);}
  function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);if(shake>0)ctx.translate((rand()-.5)*shake,(rand()-.5)*shake);camera=Math.max(0,Math.min(W-width,player.x-width*.5));drawBackdrop(ctx,camera);const base=floor(); // floor responds to viewport
    player.y=player.grounded?base:player.y;for(const r of rivals)r.y=base;
    const worldObjs=rivals.filter(r=>r.hp>0).sort((a,b)=>a.y-b.y);for(const r of worldObjs)if(r.x<player.x)drawRival(r);drawPlayer();for(const r of worldObjs)if(r.x>=player.x)drawRival(r);drawEffects();
    // player status marker and tiny interaction ping
    if(shownTarget&&Math.abs(shownTarget.x-player.x)<250){const x=shownTarget.x-camera;ctx.fillStyle='#caff50';ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(x,base-85,2,0,7);ctx.fill();ctx.globalAlpha=1;}
    renderMap();let zone=zones[0];for(const z of zones)if(player.x>=z.x)zone=z;document.getElementById('zoneName').textContent=zone.n;
  }
  function loop(now){const dt=Math.min(.035,(now-last)/1000);last=now;if(!paused){playerMove(dt);updateRivals(dt);updateEffects(dt);updateTarget();}draw();requestAnimationFrame(loop);}
  function syncPreview(){pctx.clearRect(0,0,240,300);pctx.save();pctx.translate(120,269);pctx.scale(1.48,1.48);figure(pctx,0,0,{player:true,color:cfg.color,eye:cfg.eye,facing:1,walk:1,frame:cfg.frame,head:cfg.head});pctx.restore();const sw=document.querySelector(`.swatch[data-color="${cfg.color}"]`);document.querySelectorAll('.swatch').forEach(x=>x.classList.toggle('selected',x===sw));document.getElementById('eyeColor').value=cfg.eye;document.getElementById('expression').value=cfg.expression;document.getElementById('headSize').value=Math.round(cfg.head*100);document.getElementById('frameSize').value=String(cfg.frame);document.getElementById('gender').value=cfg.gender;}
  function openCustomize(){paused=true;syncPreview();document.getElementById('customizeModal').classList.add('open');document.getElementById('customizeModal').setAttribute('aria-hidden','false');}
  function closeCustomize(){document.getElementById('customizeModal').classList.remove('open');document.getElementById('customizeModal').setAttribute('aria-hidden','true');paused=false;}
  document.getElementById('customizeOpen').onclick=openCustomize;document.getElementById('customizeCta').onclick=openCustomize;document.getElementById('customizeClose').onclick=closeCustomize;document.getElementById('customizeModal').addEventListener('click',e=>{if(e.target.id==='customizeModal')closeCustomize();});
  document.querySelectorAll('.swatch').forEach(el=>el.addEventListener('click',()=>{cfg.color=el.dataset.color;document.getElementById('colorLabel').textContent=el.getAttribute('aria-label').toUpperCase();syncPreview();}));
  document.getElementById('eyeColor').onchange=e=>{cfg.eye=e.target.value;syncPreview();};document.getElementById('expression').onchange=e=>{cfg.expression=e.target.value;syncPreview();};document.getElementById('headSize').oninput=e=>{cfg.head=Number(e.target.value)/100;document.getElementById('sizeLabel').textContent=cfg.head<.9?'SMALL':cfg.head>1.15?'OVERSIZED':'NORMAL';syncPreview();};document.getElementById('frameSize').onchange=e=>{cfg.frame=Number(e.target.value);syncPreview();};document.getElementById('gender').onchange=e=>{cfg.gender=e.target.value;syncPreview();};
  document.getElementById('saveLook').onclick=()=>{localStorage.setItem('stickcity-look',JSON.stringify(cfg));document.getElementById('previewName').textContent='NOVA';closeCustomize();toast('LOOK SAVED — SEE YOU OUT THERE');};
  document.getElementById('mapToggle').onclick=()=>document.getElementById('minimap').classList.toggle('hidden');document.getElementById('soundToggle').onclick=e=>{muted=!muted;e.currentTarget.style.opacity=muted?'.45':'1';toast(muted?'SOUND OFF':'SOUND ON');};
  document.getElementById('respawnBtn').onclick=()=>{player.hp=100;player.x=Math.max(100,Math.min(W-100,player.x));player.vx=0;player.vy=0;player.hurt=0;updateHealthHud();document.getElementById('respawn').classList.remove('open');toast('BACK ON YOUR FEET');};
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k==='j')attack('punch');if(k==='k')attack('kick');if(k==='escape'){if(document.getElementById('customizeModal').classList.contains('open'))closeCustomize();else paused=!paused;}});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('.mobile-controls [data-key]').forEach(btn=>{const k=btn.dataset.key;const down=e=>{e.preventDefault();keys.add(k);btn.setPointerCapture?.(e.pointerId);if(k==='j')attack('punch');if(k==='k')attack('kick');};const up=e=>{e.preventDefault();keys.delete(k);};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);});
  let clockBase=21*60+48;setInterval(()=>{clockBase=(clockBase+1)%(24*60);document.getElementById('clock').textContent=`${String(Math.floor(clockBase/60)).padStart(2,'0')}:${String(clockBase%60).padStart(2,'0')}`;},60000);
  updateHealthHud();syncPreview();requestAnimationFrame(loop);
})();
