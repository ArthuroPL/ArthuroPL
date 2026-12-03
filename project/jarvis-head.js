(function () {
  if (customElements.get('jarvis-head')) return;
  const THREE_URL = 'https://unpkg.com/three@0.184.0/build/three.module.js';
  const HEAD_URL = 'assets/head.json';

  const DISP = `
    uniform float uTime,uJaw,uPulse,uThink,uGlitch,uMouth;
    float jTw(float y){ return uThink*0.3*sin(y*3.0+uTime*2.2); }
    vec3 jdisp(vec3 p){
      float y=p.y; float h=fract(sin(floor(y*30.0)*12.9898)*43758.5453);
      float tw=jTw(y); float c=cos(tw), s=sin(tw); p.xz=mat2(c,-s,s,c)*p.xz;
      p.xz*=1.0+uPulse*0.025*sin(y*14.0-uTime*7.0);
      float jm=smoothstep(uMouth+0.01,uMouth-0.05,y)*smoothstep(0.0,0.3,p.z)*(1.0-smoothstep(uMouth-0.3,uMouth-0.45,y));
      p.y-=uJaw*0.075*jm; p.z-=uJaw*0.02*jm;
      float band=step(0.62,fract(sin(floor(y*18.0)*43.1+floor(uTime*9.0))*912.3));
      p.x+=uGlitch*band*(h-0.5)*0.5;
      p+=normalize(vec3(p.x,0.0,p.z)+vec3(1e-4))*uGlitch*h*h*0.28*(0.5+0.5*sin(uTime*3.0+h*20.0));
      return p;
    }`;

  const SL_VERT = DISP + `
    varying float vY,vDepth; varying vec3 vN;
    void main(){
      vec3 p=jdisp(position); float tw=jTw(position.y); float c=cos(tw), s=sin(tw);
      vec3 n=normal; n.xz=mat2(c,-s,s,c)*n.xz;
      vN=normalize(normalMatrix*n); vY=position.y;
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      vDepth=clamp((-mv.z-6.6)/1.6,0.0,1.0);
      gl_Position=projectionMatrix*mv;
    }`;
  const SL_FRAG = `
    uniform vec3 uColA,uColB; uniform float uAlpha,uScanPos,uTime,uGlitch,uFreq,uOcc;
    varying float vY,vDepth; varying vec3 vN;
    void main(){
      if(uOcc>0.5){ gl_FragColor=vec4(0.0); return; }
      float t=vY*uFreq, f=fract(t), w=fwidth(t);
      float line=1.0-smoothstep(0.0,w*1.4,min(f,1.0-f));
      float key=0.03+2.3*pow(max(dot(vN,normalize(vec3(-0.6,0.45,0.65))),0.0),2.6);
      float fill=pow(max(dot(vN,normalize(vec3(0.85,-0.1,0.4))),0.0),2.0);
      float rim=pow(1.0-abs(vN.z),2.4);
      float scan=exp(-pow((vY-uScanPos)*9.0,2.0));
      vec3 col=uColA*key + uColB*(1.4*fill+0.6*rim) + uColA*scan*(0.6+key);
      float a=uAlpha*mix(1.0,0.35,vDepth)*(line + 0.05 + scan*0.25);
      a*=smoothstep(-1.0,-0.75,vY);
      a*=1.0-uGlitch*0.6*step(0.85,fract(sin(vY*91.0+floor(uTime*20.0))*437.0));
      gl_FragColor=vec4(col,a);
    }`;
  const ED_VERT = DISP + `
    varying float vY;
    void main(){ vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(jdisp(position),1.0); }`;
  const ED_FRAG = `
    uniform vec3 uColA; uniform float uAlpha,uScanPos;
    varying float vY;
    void main(){ float scan=exp(-pow((vY-uScanPos)*10.0,2.0)); gl_FragColor=vec4(uColA,(uAlpha+scan*0.8)*smoothstep(-1.0,-0.8,vY)); }`;

  function dec(b64, T) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new T(u.buffer);
  }
  function cluster(pos, idx, cell) {
    const map = new Map(), acc = [], remap = new Int32Array(pos.length / 3);
    for (let i = 0; i < pos.length / 3; i++) {
      const k = Math.floor(pos[i * 3] / cell) + ',' + Math.floor(pos[i * 3 + 1] / cell) + ',' + Math.floor(pos[i * 3 + 2] / cell);
      let id = map.get(k);
      if (id === undefined) { id = acc.length; map.set(k, id); acc.push([0, 0, 0, 0]); }
      const a = acc[id]; a[0] += pos[i * 3]; a[1] += pos[i * 3 + 1]; a[2] += pos[i * 3 + 2]; a[3]++;
      remap[i] = id;
    }
    const out = [];
    for (let t = 0; t < idx.length; t += 3) {
      const a = remap[idx[t]], b = remap[idx[t + 1]], c = remap[idx[t + 2]];
      if (a === b || b === c || a === c) continue;
      [a, b, c].forEach(v => { const q = acc[v]; out.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); });
    }
    return new Float32Array(out);
  }

  class JarvisHead extends HTMLElement {
    static get observedAttributes() { return ['state', 'color-a', 'color-b']; }
    constructor() {
      super();
      const w = window.__jarvisHead || {};
      this.st = { state: w.state || 'idle', a: w.a || '#62e3ff', b: w.b || '#2f6bff', style: w.style || 'sculpt', density: w.density || 'mid', intensity: w.intensity ?? 1, sway: w.sway ?? true };
      this.mx = 0; this.my = 0;
    }
    attributeChangedCallback(n, o, v) {
      if (!v) return;
      if (n === 'state') this.st.state = v;
      if (n === 'color-a') this.st.a = v;
      if (n === 'color-b') this.st.b = v;
    }
    connectedCallback() {
      Object.assign(this.style, { display: 'block', position: 'absolute', inset: '0' });
      this._ev = e => { const d = e.detail || {}; Object.keys(d).forEach(k => { if (d[k] !== undefined && d[k] !== null) this.st[k] = d[k]; }); if (this.ensure) this.ensure(); };
      this._mv = e => { const r = this.getBoundingClientRect(); this.mx = ((e.clientX - r.left) / r.width - 0.5) * 2; this.my = ((e.clientY - r.top) / r.height - 0.5) * 2; };
      window.addEventListener('jarvis-head', this._ev);
      window.addEventListener('pointermove', this._mv);
      this._alive = true;
      Promise.all([import(THREE_URL), fetch(HEAD_URL).then(r => r.json())])
        .then(([T, H]) => { if (this._alive) this.init(T, H); })
        .catch(e => console.error('jarvis-head', e));
    }
    disconnectedCallback() {
      this._alive = false;
      cancelAnimationFrame(this._raf);
      window.removeEventListener('jarvis-head', this._ev);
      window.removeEventListener('pointermove', this._mv);
      if (this._ro) this._ro.disconnect();
      if (this.renderer) { this.renderer.dispose(); this.renderer.domElement.remove(); }
    }
    init(T, H) {
      const renderer = this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
      this.appendChild(renderer.domElement);
      const scene = new T.Scene();
      const cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
      const resize = () => {
        const w = this.clientWidth || 1, h = this.clientHeight || 1;
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        const dist = w / h < 1.1 ? 7.6 / (w / h / 1.1) : 7.6;
        cam.position.set(0, -0.1, dist); cam.lookAt(0, -0.35, 0);
        cam.updateProjectionMatrix();
      };
      this._ro = new ResizeObserver(resize); this._ro.observe(this); resize();

      const colA = new T.Color(this.st.a), colB = new T.Color(this.st.b);
      const U = {
        uTime: { value: 0 }, uJaw: { value: 0 }, uPulse: { value: 0 }, uThink: { value: 0 }, uGlitch: { value: 0 }, uMouth: { value: 0.105 },
        uColA: { value: colA }, uColB: { value: colB }, uScanPos: { value: 1 }, uFreq: { value: 46 },
      };

      const pos = dec(H.pos, Float32Array), nor = dec(H.nor, Float32Array), idx = dec(H.idx, Uint16Array);
      const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2], ax = Math.abs(x);
        const wy = Math.exp(-(((y - 0.06) / 0.2) ** 2));
        const wx = ss(0.12, 0.38, ax) * (1 - ss(0.62, 0.8, ax));
        const wz = ss(-0.35, 0.15, z);
        const k = 0.13 * wy * wx * wz;
        pos[i] = x * (1 - k);
        pos[i + 2] = z - 0.04 * wy * wx * wz * ss(0.0, 0.3, z);
      }
      const head = this.head = new T.Group(); head.name = 'head'; scene.add(head);
      const model = new T.Group(); model.name = 'model'; model.scale.setScalar(1.45); model.position.y = -0.33; head.add(model);

      // slices style — real scanned mesh with horizontal contour lines
      const smooth = new T.BufferGeometry();
      smooth.setAttribute('position', new T.BufferAttribute(pos, 3));
      smooth.setAttribute('normal', new T.BufferAttribute(nor, 3));
      smooth.setIndex(new T.BufferAttribute(idx, 1));
      const slGroup = this.slGroup = new T.Group(); slGroup.name = 'contours'; model.add(slGroup);
      const occMat = new T.ShaderMaterial({ uniforms: { ...U, uAlpha: { value: 0 }, uOcc: { value: 1 } }, vertexShader: SL_VERT, fragmentShader: SL_FRAG, colorWrite: false });
      const occ = new T.Mesh(smooth, occMat); occ.renderOrder = -1; occ.scale.setScalar(0.992); slGroup.add(occ);
      this.slMat = new T.ShaderMaterial({ uniforms: { ...U, uAlpha: { value: 0.95 }, uOcc: { value: 0 } }, vertexShader: SL_VERT, fragmentShader: SL_FRAG, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      const sl = new T.Mesh(smooth, this.slMat); sl.name = 'contour-lines'; slGroup.add(sl);

      // sculpt style — planar (faceted) bust
      const scGroup = this.scGroup = new T.Group(); scGroup.name = 'sculpture'; model.add(scGroup);
      this.plaster = new T.MeshStandardMaterial({ name: 'plaster', color: 0xe8ecef, roughness: 0.5, metalness: 0.02, flatShading: true, emissive: 0x000000 });
      this.plaster.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uTime: U.uTime, uJaw: U.uJaw, uPulse: U.uPulse, uThink: U.uThink, uGlitch: U.uGlitch, uMouth: U.uMouth, uScanPos: U.uScanPos, uColA: U.uColA });
        sh.vertexShader = DISP + '\nvarying float vObjY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = jdisp(transformed); vObjY = position.y;');
        sh.fragmentShader = 'varying float vObjY; uniform float uScanPos; uniform vec3 uColA;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uColA * exp(-pow((vObjY-uScanPos)*16.0,2.0)) * 0.9;');
      };
      this.edgeMat = new T.ShaderMaterial({ uniforms: { ...U, uAlpha: { value: 0.16 } }, vertexShader: ED_VERT, fragmentShader: ED_FRAG, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      this.bustMesh = null; this.edges = null;
      const DENS = { low: 0.06, mid: 0.036, high: 0.024 };
      this._d = null;
      this.ensure = () => {
        const cell = DENS[this.st.density] || DENS.mid;
        if (cell === this._d) return; this._d = cell;
        if (this.bustMesh) { scGroup.remove(this.bustMesh, this.edges); this.bustMesh.geometry.dispose(); this.edges.geometry.dispose(); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(cluster(pos, idx, cell), 3)); g.computeVertexNormals();
        this.bustMesh = new T.Mesh(g, this.plaster); this.bustMesh.name = 'bust';
        this.edges = new T.LineSegments(new T.EdgesGeometry(g, 22), this.edgeMat); this.edges.name = 'planes';
        scGroup.add(this.bustMesh, this.edges);
        U.uFreq.value = { low: 30, mid: 46, high: 70 }[this.st.density] || 46;
      };
      this.ensure();

      scene.add(new T.HemisphereLight(0x9aa8b8, 0x05070a, 0.5));
      const key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(-2.5, 3.5, 4); scene.add(key);
      const rimA = new T.DirectionalLight(this.st.a, 4); rimA.position.set(4, 1.5, -2); scene.add(rimA);
      const rimB = new T.DirectionalLight(this.st.b, 3.2); rimB.position.set(-4, -0.3, -2); scene.add(rimB);
      const fill = new T.DirectionalLight(this.st.b, 0.7); fill.position.set(3, -1, 3); scene.add(fill);

      // projector base
      const base = new T.Group(); base.name = 'projector'; base.position.y = -1.78; scene.add(base);
      this.baseMats = [];
      const ringMat = o => { const m = new T.MeshBasicMaterial({ color: this.st.a, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); this.baseMats.push([m, o]); return m; };
      [[0.55, 0.565, 0.7], [0.95, 0.958, 0.35], [1.28, 1.29, 0.5], [1.7, 1.705, 0.18]].forEach(([a, b, o]) => {
        const m = new T.Mesh(new T.RingGeometry(a, b, 128), ringMat(o)); m.rotation.x = -Math.PI / 2; base.add(m);
      });
      const tp = [];
      for (let i = 0; i < 144; i++) { const a = (i / 144) * Math.PI * 2, l = i % 12 === 0 ? 1.5 : 1.42; tp.push(Math.cos(a) * 1.36, 0, Math.sin(a) * 1.36, Math.cos(a) * l, 0, Math.sin(a) * l); }
      const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(tp, 3));
      const tickMat = new T.LineBasicMaterial({ color: this.st.a, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false });
      this.baseMats.push([tickMat, 0.45]);
      const ticks = new T.LineSegments(tg, tickMat); base.add(ticks);
      const arc = new T.Mesh(new T.RingGeometry(1.1, 1.125, 64, 1, 0, Math.PI * 0.6), ringMat(0.8)); arc.rotation.x = -Math.PI / 2; base.add(arc);
      const coneMat = new T.ShaderMaterial({
        uniforms: { uCol: { value: colB }, uK: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 uCol; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor=vec4(uCol, pow(1.0-vUv.y,2.0)*0.12*uK); }',
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      });
      const cone = new T.Mesh(new T.CylinderGeometry(1.25, 0.56, 1.5, 64, 1, true), coneMat); cone.name = 'beam'; cone.position.y = 0.75; base.add(cone);

      const DN = 600, dp = new Float32Array(DN * 3), dh = new Float32Array(DN);
      for (let i = 0; i < DN; i++) { const a = Math.random() * 6.283, r = 0.4 + Math.random() * 2.6; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = -1.9 + Math.random() * 3.4; dp[i * 3 + 2] = Math.sin(a) * r - 0.5; dh[i] = Math.random(); }
      const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('aH', new T.BufferAttribute(dh, 1));
      const dustMat = new T.ShaderMaterial({
        uniforms: { uCol: { value: colA }, uTime: U.uTime },
        vertexShader: 'attribute float aH; varying float vH; void main(){ vH=aH; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=(1.0+vH*2.0)*(7.0/-mv.z);}',
        fragmentShader: 'uniform vec3 uCol; uniform float uTime; varying float vH; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(uCol,(1.0-d*2.0)*0.35*(0.5+0.5*sin(uTime*1.5+vH*50.0))); }',
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      });
      scene.add(new T.Points(dg, dustMat));

      const tA = new T.Color(), tB = new T.Color();
      const cur = { jaw: 0, pulse: 0, think: 0, glitch: 0, speed: 0.45, yaw: 0, pitch: 0 };
      let scan = 0, last = performance.now(), t = 0;
      const frame = now => {
        const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
        const s = this.st.state, k = 1 - Math.exp(-dt * 4), kf = 1 - Math.exp(-dt * 18), I = this.st.intensity;
        const tgt = {
          jaw: s === 'speaking' ? Math.min(1, 0.1 + 0.95 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.7 + 1))) : 0,
          pulse: s === 'listening' ? 1 : 0, think: s === 'thinking' ? 1 : 0, glitch: s === 'error' ? 1 : 0,
          speed: s === 'thinking' ? 1.6 : s === 'listening' ? 0.7 : s === 'error' ? 2.2 : 0.4,
        };
        cur.jaw += (tgt.jaw - cur.jaw) * kf;
        ['pulse', 'think', 'glitch', 'speed'].forEach(n => cur[n] += (tgt[n] - cur[n]) * k);
        scan += dt * cur.speed;
        tA.set(this.st.a); tB.set(this.st.b); colA.lerp(tA, Math.min(1, k * 1.5)); colB.lerp(tB, Math.min(1, k * 1.5));
        U.uTime.value = t; U.uJaw.value = cur.jaw; U.uPulse.value = cur.pulse; U.uThink.value = cur.think; U.uGlitch.value = cur.glitch;
        U.uScanPos.value = 1.15 - (scan % 2.5);
        const sc = this.st.style === 'sculpt';
        this.scGroup.visible = sc; this.slGroup.visible = !sc;
        this.slMat.uniforms.uAlpha.value = 0.95 * I;
        this.edgeMat.uniforms.uAlpha.value = 0.14 * I;
        key.intensity = 2.6 * I * (s === 'error' ? 0.35 + Math.random() * 0.5 : 1);
        rimA.color.copy(colA); rimB.color.copy(colB); fill.color.copy(colB);
        rimA.intensity = 4 * I * (1 + cur.pulse * 0.5 * Math.sin(t * 7));
        this.plaster.emissive.copy(colA).multiplyScalar(0.02 + cur.glitch * 0.12 + cur.think * 0.04);
        this.baseMats.forEach(([m, o]) => { m.color.copy(colA); m.opacity = o * (s === 'error' ? 0.5 + 0.5 * Math.random() : 1) * (1 + cur.pulse * 0.4 * Math.sin(t * 7)); });
        coneMat.uniforms.uK.value = sc ? 0.6 : 1;
        ticks.rotation.y = t * 0.12 + cur.think * t * 0.4; arc.rotation.z = -t * (0.5 + cur.think * 2.5);
        const sway = this.st.sway ? Math.sin(t * 0.22) * 0.3 : 0;
        cur.yaw += (this.mx * 0.5 + sway - cur.yaw) * k * 0.8;
        cur.pitch += (this.my * 0.2 - cur.pitch) * k * 0.8;
        head.rotation.y = Math.max(-0.75, Math.min(0.75, cur.yaw)); head.rotation.x = cur.pitch;
        head.position.y = Math.sin(t * 0.9) * 0.02;
        for (let i = 0; i < DN; i++) { dp[i * 3 + 1] += dt * (0.05 + (i % 7) * 0.012) * (1 + cur.think * 3); if (dp[i * 3 + 1] > 1.6) dp[i * 3 + 1] = -1.9; }
        dg.attributes.position.needsUpdate = true;
        renderer.render(scene, cam);
      };
      const loop = now => {
        this._raf = requestAnimationFrame(loop);
        try { frame(now); } catch (e) { if (!this._err) { this._err = 1; console.error('jarvis-head frame', e); } }
      };
      this._raf = requestAnimationFrame(loop);
    }
  }
  customElements.define('jarvis-head', JarvisHead);
})();
