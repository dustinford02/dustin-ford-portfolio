import React, {useEffect, useRef} from 'react';

/*
  HeroField — wireframe sphere, orbit rings and a perspective grid (matches the Figma "Hero/Orbit Visual", node 2:167).
  Dependency-free 2D canvas (~3 KB) with a WebXR/three.js feel, no 3D engine shipped.
  - One static frame under prefers-reduced-motion.
  - Pauses when the tab is hidden or the hero is off-screen.
  - Decorative (aria-hidden). Without JS the CSS glow behind it is the fallback.
*/
const ACCENT = '94,234,212';
const ACCENT_STRONG = '153,246,228';

export function HeroField(){
  const ref = useRef(null);
  useEffect(()=>{
    const canvas = ref.current;
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if(!ctx) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w=0,h=0,raf=0,running=false,visible=true;
    let tx=0,ty=0,mx=0,my=0;
    const t0 = performance.now();

    function resize(){
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio||1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, Math.round(w*dpr)); canvas.height = Math.max(1, Math.round(h*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    // rotate a point around Y (yaw) then X (pitch)
    function rot(x,y,z,yaw,pitch){
      const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
      const x1=x*cy+z*sy, z1=-x*sy+z*cy;
      return [x1, y*cp-z1*sp, y*sp+z1*cp];
    }
    function strokePath(points, cx, cy, R, alphaFor){
      for(let i=1;i<points.length;i++){
        const a=points[i-1], b=points[i];
        const z=(a[2]+b[2])/2;
        ctx.strokeStyle = `rgba(${ACCENT},${alphaFor(z).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(cx+a[0]*R, cy+a[1]*R); ctx.lineTo(cx+b[0]*R, cy+b[1]*R); ctx.stroke();
      }
    }

    function draw(now){
      const t = reduce ? 0.8 : (now - t0)/1000;
      mx += (tx-mx)*0.05; my += (ty-my)*0.05;
      ctx.clearRect(0,0,w,h);
      const cx = w/2, cy = h*0.44;
      const R = Math.min(w, h) * 0.2;

      // glow discs
      for(const [rad,al] of [[R*2.4,0.05],[R*1.75,0.06]]){
        ctx.fillStyle = `rgba(${ACCENT},${al})`;
        ctx.beginPath(); ctx.arc(cx,cy,rad,0,Math.PI*2); ctx.fill();
      }
      // dotted halo
      ctx.setLineDash([2,6]); ctx.strokeStyle = `rgba(${ACCENT},0.25)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx,cy,R*2.05,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);

      // perspective grid from the horizon
      const hz = cy + R*0.95, bottom = h;
      ctx.lineWidth = 1;
      for(let i=0;i<7;i++){
        const p = i/6, y = hz + Math.pow(p,1.7)*(bottom-hz);
        ctx.strokeStyle = `rgba(${ACCENT},${(0.08+0.14*p).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(cx-w*0.5, y); ctx.lineTo(cx+w*0.5, y); ctx.stroke();
      }
      for(let i=-9;i<=9;i++){
        ctx.strokeStyle = `rgba(${ACCENT},0.12)`;
        ctx.beginPath(); ctx.moveTo(cx+i*4, hz); ctx.lineTo(cx+i*w*0.09, bottom); ctx.stroke();
      }

      const yaw = t*0.25 + mx*0.6, pitch = -0.32 + my*0.25;
      const depthAlpha = z => 0.18 + (1-(z+1)/2)*0.7;

      // orbit rings (behind halves first would need sorting; alpha by depth reads fine)
      const rings = [{tilt:0.42, r:2.05, speed:0.5, phase:0}, {tilt:-0.3, r:1.75, speed:-0.7, phase:2}];
      const orbiters = [];
      ctx.lineWidth = 1.2;
      for(const ring of rings){
        const pts=[];
        for(let k=0;k<=96;k++){
          const a = k/96*Math.PI*2;
          let x=Math.cos(a)*ring.r, z=Math.sin(a)*ring.r, y=0;
          // tilt ring around Z then a fixed pitch
          const ct=Math.cos(ring.tilt), st=Math.sin(ring.tilt);
          const x2=x*ct-y*st, y2=x*st+y*ct;
          pts.push(rot(x2,y2,z,mx*0.3,pitch*0.6));
        }
        ctx.strokeStyle = `rgba(${ACCENT},0.6)`;
        strokePath(pts,cx,cy,R,z=>0.25+(1-(z/ring.r+1)/2)*0.55);
        const a = t*ring.speed + ring.phase;
        const ct=Math.cos(ring.tilt), st=Math.sin(ring.tilt);
        const ox=Math.cos(a)*ring.r, oz=Math.sin(a)*ring.r;
        orbiters.push(rot(ox*ct, ox*st, oz, mx*0.3, pitch*0.6));
      }

      // wireframe sphere: meridians + parallels
      ctx.lineWidth = 1.3;
      for(let m=0;m<8;m++){
        const lon = m/8*Math.PI;
        const pts=[];
        for(let k=0;k<=48;k++){ const lat=k/48*Math.PI*2; pts.push(rot(Math.cos(lat)*Math.cos(lon), Math.sin(lat), Math.cos(lat)*Math.sin(lon), yaw, pitch)); }
        strokePath(pts,cx,cy,R,depthAlpha);
      }
      for(const lat of [-0.9,-0.45,0,0.45,0.9]){
        const pts=[]; const rr=Math.cos(lat), yy=Math.sin(lat);
        for(let k=0;k<=48;k++){ const a=k/48*Math.PI*2; pts.push(rot(Math.cos(a)*rr, yy, Math.sin(a)*rr, yaw, pitch)); }
        strokePath(pts,cx,cy,R,depthAlpha);
      }
      // outline
      ctx.strokeStyle = `rgba(${ACCENT},0.9)`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.stroke();

      // orbiting nodes + a few fixed sparks
      for(const [x,y,z] of orbiters){
        const s = 3 + (1-(z/2+1)/2)*3;
        ctx.fillStyle = `rgba(${ACCENT_STRONG},0.95)`;
        ctx.beginPath(); ctx.arc(cx+x*R, cy+y*R, s, 0, Math.PI*2); ctx.fill();
      }
      for(const [sx,sy,sr] of [[-1.9,-1.55,2.2],[2.1,0.95,1.6],[1.35,-1.7,1.4]]){
        ctx.fillStyle = `rgba(${ACCENT},0.8)`; ctx.beginPath(); ctx.arc(cx+sx*R, cy+sy*R, sr, 0, Math.PI*2); ctx.fill();
      }
    }

    function loop(now){ draw(now); if(running) raf = requestAnimationFrame(loop); }
    function start(){ if(reduce || running || !visible || document.hidden) return; running = true; raf = requestAnimationFrame(loop); }
    function stop(){ running = false; cancelAnimationFrame(raf); }
    const onMove = e => { tx = e.clientX/window.innerWidth - 0.5; ty = e.clientY/window.innerHeight - 0.5; };
    const onVis = () => document.hidden ? stop() : start();
    const onResize = () => { resize(); if(!running) draw(performance.now()); };

    resize(); draw(performance.now()); canvas.classList.add('is-ready');
    let io;
    if('IntersectionObserver' in window){ io = new IntersectionObserver(([e])=>{ visible = e.isIntersecting; visible ? start() : stop(); }); io.observe(canvas); }
    start();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    if(!reduce) window.addEventListener('pointermove', onMove, {passive:true});
    return () => { stop(); io && io.disconnect(); window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', onMove); };
  },[]);
  return <canvas ref={ref} className="hero-field" aria-hidden="true"/>;
}
