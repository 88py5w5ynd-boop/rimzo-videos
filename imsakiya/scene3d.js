/* مشهد رمضان 3D — three.js محلي (WebGL حقيقي، مش CSS) */
import * as THREE from './three.min.js';

let ctx = null;

export function initScene(canvas, heroEl) {
  if (!canvas) return;
  let gl = false;
  try {
    const c = document.createElement('canvas');
    gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { gl = false; }
  if (!gl) return;
  try {
    ctx = boot(canvas, heroEl);
    document.body.classList.add('gl-ok');
  } catch (e) {
    ctx = null;
    if (window.console) console.warn('3D off:', e && e.message);
  }
}

export function setMoonDay(i, total) { if (ctx) ctx.setDay(i, total); }
export function pulseGlow() { if (ctx) ctx.pulse(); }

function boot(canvas, heroEl) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

  /* ---------- بيئة انعكاس للمعدن ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  (function env() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x081614);
    const add = (w, h, color, k, x, y, z, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      m.material.color.multiplyScalar(k);
      m.position.set(x, y, z); m.rotation.y = ry || 0; s.add(m);
    };
    add(8, 8, 0xffd9a0, 2.6, -4, 3, 2, Math.PI / 2);
    add(6, 6, 0x2f6f8f, 1.4, 4, 2, -2, -Math.PI / 2);
    add(10, 10, 0x0b2a2a, 1.0, 0, 6, 0, 0);
    add(9, 9, 0x14403a, 1.2, 0, -4, 0, 0);
    scene.environment = pmrem.fromScene(s, 0.04).texture;
  })();

  /* ---------- نجوم ---------- */
  const starGeo = new THREE.BufferGeometry();
  const N = 1100;
  const sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 18 + Math.random() * 28;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(THREE.MathUtils.randFloatSpread(2));
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.85 - 3;
    sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff3d8, size: 0.13, sizeAttenuation: true,
    transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- القمر ---------- */
  function moonTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#d2ccbe'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * 1024, y = Math.random() * 512, r = 40 + Math.random() * 110;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(118,116,110,.30)');
      gr.addColorStop(1, 'rgba(118,116,110,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 1024, y = Math.random() * 512, r = 1.5 + Math.random() * 11;
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.fillStyle = 'rgba(86,84,80,' + (0.05 + Math.random() * 0.13) + ')'; g.fill();
      g.beginPath(); g.arc(x - r * 0.28, y - r * 0.28, r * 0.8, 0, 7);
      g.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.07) + ')'; g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const moonTex = moonTexture();
  moonTex.colorSpace = THREE.NoColorSpace;
  const moonUniforms = {
    map: { value: moonTex },
    L: { value: new THREE.Vector3(0.6, 0.15, -0.78) }
  };
  const moonGroup = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1, 72, 54),
    new THREE.ShaderMaterial({
      uniforms: moonUniforms,
      vertexShader: `
        varying vec3 vN; varying vec2 vUv;
        void main(){
          vN = normalize(normalMatrix * normal);
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      transparent: true,
      fragmentShader: `
        uniform sampler2D map; uniform vec3 L;
        varying vec3 vN; varying vec2 vUv;
        void main(){
          vec3 base = texture2D(map, vUv).rgb;
          float d = dot(normalize(vN), normalize(L));
          float lit = smoothstep(-0.06, 0.10, d);
          gl_FragColor = vec4(base * 1.12, lit);
        }`
    })
  );
  moon.rotation.z = 0.0;
  moonGroup.add(moon);

  // هالة القمر
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 256;
  const hg = haloCanvas.getContext('2d');
  const hgr = hg.createRadialGradient(128, 128, 4, 128, 128, 118);
  hgr.addColorStop(0, 'rgba(255,240,210,.5)');
  hgr.addColorStop(0.35, 'rgba(255,225,170,.18)');
  hgr.addColorStop(1, 'rgba(255,225,170,0)');
  hg.fillStyle = hgr; hg.fillRect(0, 0, 256, 256);
  const haloMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(haloCanvas), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(6.2);
  moonGroup.add(halo);
  scene.add(moonGroup);

  /* ---------- الفانوس ---------- */
  const brass = new THREE.MeshStandardMaterial({ color: 0xc4923f, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 });
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x8a6528, metalness: 1, roughness: 0.45, envMapIntensity: 1 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xffe2b6, emissive: 0xffa244, emissiveIntensity: 2.4,
    transparent: true, opacity: 0.62, roughness: 0.22, metalness: 0.0, side: THREE.DoubleSide
  });

  const lantern = new THREE.Group();
  const put = (geo, mat, x, y, z, rx, ry, rz, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    (parent || lantern).add(m);
    return m;
  };

  const R = 0.56, H = 1.34;
  put(new THREE.CylinderGeometry(R, R, H, 6, 1, true), glass, 0, 0, 0, 0, Math.PI / 6, 0);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    put(new THREE.CylinderGeometry(0.026, 0.026, H + 0.02, 6), brass,
      Math.cos(a) * R, 0, Math.sin(a) * R);
  }
  put(new THREE.TorusGeometry(R, 0.032, 8, 6), brass, 0, H / 2, 0, Math.PI / 2, 0, Math.PI / 6);
  put(new THREE.TorusGeometry(R, 0.032, 8, 6), brass, 0, -H / 2, 0, Math.PI / 2, 0, Math.PI / 6);
  put(new THREE.ConeGeometry(0.68, 0.5, 6), brass, 0, H / 2 + 0.27, 0, 0, Math.PI / 6, 0);
  put(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), brassDark, 0, H / 2 + 0.55, 0);
  put(new THREE.SphereGeometry(0.085, 18, 14), brass, 0, H / 2 + 0.65, 0);
  put(new THREE.CylinderGeometry(0.011, 0.011, 2.9, 6), brassDark, 0, H / 2 + 2.05, 0);
  put(new THREE.TorusGeometry(0.07, 0.014, 6, 14), brass, 0, H / 2 + 1.1, 0, Math.PI / 2, 0, 0);
  put(new THREE.CylinderGeometry(0.42, R + 0.02, 0.16, 6), brass, 0, -H / 2 - 0.09, 0, 0, Math.PI / 6, 0);
  put(new THREE.ConeGeometry(0.13, 0.2, 6), brassDark, 0, -H / 2 - 0.26, 0, Math.PI, 0, 0);
  put(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshStandardMaterial({
    color: 0xfff1d0, emissive: 0xffb865, emissiveIntensity: 2.6, roughness: 0.7
  }), 0, -0.16, 0);
  const glowMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, color: 0xffc27a });
  const glow = new THREE.Sprite(glowMat);
  glow.scale.setScalar(1.5);
  lantern.add(glow);
  lantern.position.set(0, 1.55, 0);
  scene.add(lantern);

  const lanternLight = new THREE.PointLight(0xffab5c, 7.5, 16, 2);
  lanternLight.position.set(0, 0.05, 0);
  lantern.add(lanternLight);

  /* ---------- قوس المحراب ---------- */
  const arch = new THREE.Group();
  put(new THREE.TorusGeometry(2.75, 0.05, 8, 96, Math.PI), brassDark, 0, -0.55, 0, 0, 0, 0, arch);
  put(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), brassDark, -2.75, -2.25, 0, 0, 0, 0, arch);
  put(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), brassDark, 2.75, -2.25, 0, 0, 0, 0, arch);
  arch.position.z = -3.6;
  scene.add(arch);

  /* ---------- غبار مضيء ---------- */
  const dustN = 110;
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  const dv = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) {
    dp[i * 3] = (Math.random() - 0.5) * 5.2;
    dp[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
    dp[i * 3 + 2] = (Math.random() - 0.5) * 4.2;
    dv[i] = 0.06 + Math.random() * 0.12;
  }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffcf94, size: 0.045, sizeAttenuation: true, transparent: true,
    opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const dust = new THREE.Points(dg, dustMat);
  scene.add(dust);

  /* ---------- إضاءة ---------- */
  const hemi = new THREE.HemisphereLight(0x1d3b4a, 0x040807, 0.18);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xfff2da, 2.4);
  scene.add(moonLight);
  const rim = new THREE.DirectionalLight(0x2f6f8f, 0.32);
  rim.position.set(-6, 3, -6);
  scene.add(rim);

  /* ---------- طور القمر حسب اليوم ---------- */
  let phaseTarget = 0.1, phaseCur = 0.1;
  const viewDir = new THREE.Vector3(0, 0, -1);
  const lightDir = new THREE.Vector3();
  const upV = new THREE.Vector3(0, 1, 0);
  const perp = new THREE.Vector3();

  function updateMoonLight() {
    camera.updateMatrixWorld();
    viewDir.copy(moonGroup.position).sub(camera.position).normalize();
    const f = THREE.MathUtils.clamp(phaseCur, 0.02, 1);
    const Lz = 2 * f - 1;
    const sxy = Math.sqrt(Math.max(0, 1 - Lz * Lz));
    const tilt = -0.38;
    moonUniforms.L.value.set(sxy * Math.cos(tilt), sxy * Math.sin(tilt), Lz).normalize();

    // ضوء القمر على الفانوس (اتجاه في العالم)
    perp.crossVectors(upV, viewDir).normalize();
    lightDir.copy(viewDir).multiplyScalar(-Lz).add(perp.clone().multiplyScalar(sxy * 0.85)).normalize();
    moonLight.position.copy(lightDir).multiplyScalar(20);
    moonLight.target.position.set(0, 0, 0);
    moonLight.target.updateMatrixWorld();
    haloMat.opacity = 0.22 + 0.55 * Math.min(1, f * 1.8);
  }

  function setDay(i, totalDays) {
    const d = i + 1;
    const half = (totalDays + 1) / 2;
    phaseTarget = Math.max(0.07, 1 - (Math.abs(d - half) / half) * 0.94);
    if (reduce) { phaseCur = phaseTarget; updateMoonLight(); renderer.render(scene, camera); }
  }

  /* ---------- التفاعل ---------- */
  const st = { px: 0, py: 0, tx: 0, ty: 0, spin: 0, vel: 0, drag: false, lx: 0, moved: 0, pulse: 0 };
  let baseX = 0, baseY = 0.85, baseZ = 7.4, scrollP = 0, layoutNarrow = false;

  heroEl.addEventListener('pointermove', (e) => {
    const r = heroEl.getBoundingClientRect();
    st.px = ((e.clientX - r.left) / r.width) * 2 - 1;
    st.py = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (st.drag) {
      const dx = e.clientX - st.lx;
      st.lx = e.clientX;
      st.spin += dx * 0.007;
      st.vel = dx * 0.007;
      st.moved += Math.abs(dx);
    }
  }, { passive: true });

  canvas.addEventListener('pointerdown', (e) => {
    st.drag = true; st.lx = e.clientX; st.moved = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  const endDrag = (e) => {
    if (!st.drag) return;
    st.drag = false;
    if (st.moved < 6) { st.pulse = 1; }
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function onScroll() {
    const h = heroEl.offsetHeight || 1;
    scrollP = Math.min(1, Math.max(0, window.scrollY / h));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- مقاس ---------- */
  function layout() {
    const w = canvas.clientWidth || heroEl.clientWidth || 1;
    const h = canvas.clientHeight || heroEl.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w / h < 1.0;
    layoutNarrow = narrow;
    const tall = h > 620;
    const s = narrow ? 0.74 : (tall ? 1.08 : 0.95);
    lantern.scale.setScalar(s);
    lantern.position.y = narrow ? 2.6 : 1.55;
    baseX = 0;
    baseY = narrow ? 1.2 : 1.15;
    baseZ = narrow ? 9.8 : 8.2;
    camera.position.set(baseX, baseY, baseZ);
    camera.lookAt(narrow ? 0 : 1.8, narrow ? 2.55 : 1.9, 0);
    moonGroup.position.set(narrow ? 1.05 : 3.75, narrow ? 3.7 : 3.55, narrow ? -6.0 : -4.4);
    moonGroup.scale.setScalar(narrow ? 0.66 : 0.95);
    arch.position.set(0, narrow ? 2.2 : 1.3, narrow ? -6.8 : -4.8);
    arch.scale.setScalar(narrow ? 0.58 : 0.85);
    camera.updateProjectionMatrix();
    updateMoonLight();
    if (reduce) renderer.render(scene, camera);
  }
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();

  /* ---------- الرسم ---------- */
  const clock = new THREE.Clock();
  let running = false, raf = 0;

  function frame() {
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    st.tx += (st.px - st.tx) * 0.05;
    st.ty += (st.py - st.ty) * 0.05;

    camera.position.x = baseX + st.tx * 0.75;
    camera.position.y = baseY - st.ty * 0.42 + scrollP * 0.9;
    camera.position.z = baseZ - scrollP * 1.5;
    camera.lookAt(layoutNarrow ? 0 : 1.8, (layoutNarrow ? 2.55 : 1.9) + scrollP * 0.35, 0);

    if (!st.drag) { st.vel *= 0.93; st.spin += st.vel; }
    lantern.rotation.y = st.spin + Math.sin(t * 0.32) * 0.13 + scrollP * 0.9;
    lantern.rotation.z = Math.sin(t * 0.55) * 0.022;
    lantern.position.y = (layoutNarrow ? 2.6 : 1.55) + Math.sin(t * 0.85) * 0.05;

    st.pulse *= 0.93;
    glass.emissiveIntensity = 1.35 + Math.sin(t * 1.7) * 0.16 + st.pulse * 1.8;
    lanternLight.intensity = 7 + Math.sin(t * 1.7) * 1.3 + st.pulse * 14;
    starMat.opacity = 0.7 + Math.sin(t * 0.6) * 0.12;

    stars.rotation.y = t * 0.008;

    // غبار طالع لفوق
    const pos = dust.geometry.attributes.position;
    for (let i = 0; i < dustN; i++) {
      let y = pos.getY(i) + dv[i] * dt;
      if (y > 2.2) y = -2.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    phaseCur += (phaseTarget - phaseCur) * 0.06;
    updateMoonLight();

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  function start() { if (running || reduce) return; running = true; clock.start(); frame(); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if (reduce) {
    renderer.render(scene, camera);
  } else {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? start() : stop()));
    }, { threshold: 0.02 });
    io.observe(heroEl);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else start();
    });
  }

  window.__ims = { setDay, dbg() { return { phaseCur, phaseTarget }; } };

  return {
    setDay,
    pulse() { st.pulse = 1; }
  };
}
