import * as THREE from 'three';

function createWetAsphaltTextures() {
  const size = 512;

  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ag = albedo.getContext('2d');

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rg = rough.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bg = bump.getContext('2d');

  // Base dark wet tarmac
  ag.fillStyle = '#232730';
  ag.fillRect(0, 0, size, size);

  // Mid-wet roughness base (brighter = rougher, darker = mirror puddle)
  rg.fillStyle = '#6e6e6e';
  rg.fillRect(0, 0, size, size);

  bg.fillStyle = '#787878';
  bg.fillRect(0, 0, size, size);

  // Deterministic pseudo-random helper
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Asphalt aggregate speckles
  for (let i = 0; i < 16000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 24 + Math.floor(rand() * 34);
    ag.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    ag.fillRect(x, y, 2, 2);

    const bv = 90 + Math.floor(rand() * 80);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, 2, 2);
  }

  // Darker rubbered tire-track grooves along U center
  for (const cx of [size * 0.34, size * 0.66]) {
    const gr = ag.createLinearGradient(cx - 58, 0, cx + 58, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.5, 'rgba(6,8,12,0.52)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ag.fillStyle = gr;
    ag.fillRect(cx - 58, 0, 116, size);

    const rgr = rg.createLinearGradient(cx - 48, 0, cx + 48, 0);
    rgr.addColorStop(0, 'rgba(0,0,0,0)');
    rgr.addColorStop(0.5, 'rgba(20,20,20,0.68)');
    rgr.addColorStop(1, 'rgba(0,0,0,0)');
    rg.fillStyle = rgr;
    rg.fillRect(cx - 48, 0, 96, size);
  }

  // Wet rain puddles along track edges & mid-patches (very low roughness)
  for (let i = 0; i < 24; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 28 + rand() * 72;
    const ry = 40 + rand() * 90;
    const pg = rg.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    pg.addColorStop(0, 'rgba(18,18,18,0.88)');
    pg.addColorStop(0.65, 'rgba(34,34,34,0.45)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    rg.fillStyle = pg;
    rg.save();
    rg.translate(px, py);
    rg.scale(1, ry / rx);
    rg.beginPath();
    rg.arc(0, 0, rx, 0, Math.PI * 2);
    rg.fill();
    rg.restore();
  }

  // Crisp white track-limit lines along both sides
  ag.fillStyle = 'rgba(225,232,240,0.72)';
  ag.fillRect(18, 0, 8, size);
  ag.fillRect(size - 26, 0, 8, size);

  const setup = (canvas, isColor) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 36);
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return {
    map: setup(albedo, true),
    roughnessMap: setup(rough, false),
    bumpMap: setup(bump, false),
  };
}

function createCurbTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#cf1820';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#e8edf2';
  g.fillRect(0, 64, 64, 64);
  // Subtle grime
  g.fillStyle = 'rgba(10,12,16,0.22)';
  g.fillRect(0, 0, 10, 128);
  g.fillRect(54, 0, 10, 128);

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 130);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createArmcoTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#788496');
  grad.addColorStop(0.22, '#cfd6e0');
  grad.addColorStop(0.42, '#4a5464');
  grad.addColorStop(0.58, '#8d99aa');
  grad.addColorStop(0.78, '#cfd6e0');
  grad.addColorStop(1, '#39414f');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 64);

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(220, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createBuildingFacadeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0c121e';
  g.fillRect(0, 0, 256, 256);

  let seed = 42;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 10; y < 248; y += 22) {
    for (let x = 8; x < 248; x += 18) {
      const lit = rand() > 0.36;
      if (lit) {
        const warm = rand() > 0.25;
        g.fillStyle = warm
          ? `rgba(255,${195 + Math.floor(rand() * 45)},${120 + Math.floor(rand() * 45)},${0.55 + rand() * 0.45})`
          : `rgba(180,220,255,${0.4 + rand() * 0.35})`;
      } else {
        g.fillStyle = 'rgba(20,28,44,0.6)';
      }
      g.fillRect(x, y, 12, 10);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#eef2f6' : '#0f1318';
      g.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildMonacoCircuit(scene) {
  const pts = [
    [0, 0], [0, -160], [34, -240], [130, -255], [198, -192],
    [172, -108], [105, -66], [122, 18], [210, 54], [240, 140],
    [185, 224], [90, 232], [24, 170], [-36, 130], [-60, 56], [-24, 8],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z));

  const curve = new THREE.CatmullRomCurve3(pts, true);
  const SAMPLES = 560;
  const samples = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / SAMPLES;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    samples.push({ t, p, tan, right });
  }

  // Compute approximate curvature per sample for dynamic racing-line colors
  const curvatures = samples.map((s, i) => {
    const prev = samples[(i - 5 + SAMPLES) % SAMPLES].tan;
    const next = samples[(i + 5) % SAMPLES].tan;
    return Math.min(1, prev.angleTo(next) * 2.2);
  });

  const roadHalfW = 8.8;
  const curbW = 1.25;
  const wallHalfW = roadHalfW + curbW + 0.55;

  const roadPos = [], roadUv = [], roadIdx = [];
  const linePos = [], lineCol = [], lineIdx = [];
  const curbLPos = [], curbLUv = [], curbRPos = [], curbRUv = [], curbIdx = [];
  const railLPos = [], railLUv = [], railRPos = [], railRUv = [], railIdx = [];

  const colorGreen = new THREE.Color(0x00e676);
  const colorAmber = new THREE.Color(0xfacc15);
  const colorRed = new THREE.Color(0xff2b2b);
  const tmpCol = new THREE.Color();

  for (let i = 0; i <= SAMPLES; i++) {
    const idx = i % SAMPLES;
    const s = samples[idx];
    const v = i / SAMPLES;

    const l = s.p.clone().addScaledVector(s.right, -roadHalfW);
    const r = s.p.clone().addScaledVector(s.right, roadHalfW);
    roadPos.push(l.x, 0, l.z, r.x, 0, r.z);
    roadUv.push(0, v, 1, v);

    // Dynamic racing line ribbon
    const rl = s.p.clone().addScaledVector(s.right, -0.32);
    const rr = s.p.clone().addScaledVector(s.right, 0.32);
    linePos.push(rl.x, 0.032, rl.z, rr.x, 0.032, rr.z);
    const k = curvatures[idx];
    if (k < 0.35) tmpCol.copy(colorGreen).lerp(colorAmber, k / 0.35);
    else tmpCol.copy(colorAmber).lerp(colorRed, Math.min(1, (k - 0.35) / 0.45));
    lineCol.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);

    // Left & right red/white apex curbs
    const clIn = s.p.clone().addScaledVector(s.right, -roadHalfW + 0.05);
    const clOut = s.p.clone().addScaledVector(s.right, -(roadHalfW + curbW));
    curbLPos.push(clOut.x, 0.06, clOut.z, clIn.x, 0.018, clIn.z);
    curbLUv.push(0, v, 1, v);

    const crIn = s.p.clone().addScaledVector(s.right, roadHalfW - 0.05);
    const crOut = s.p.clone().addScaledVector(s.right, roadHalfW + curbW);
    curbRPos.push(crIn.x, 0.018, crIn.z, crOut.x, 0.06, crOut.z);
    curbRUv.push(0, v, 1, v);

    // Armco steel barrier ribbons
    const wl = s.p.clone().addScaledVector(s.right, -wallHalfW);
    const wr = s.p.clone().addScaledVector(s.right, wallHalfW);
    railLPos.push(wl.x, 0.0, wl.z, wl.x, 1.05, wl.z);
    railLUv.push(v, 0, v, 1);
    railRPos.push(wr.x, 0.0, wr.z, wr.x, 1.05, wr.z);
    railRUv.push(v, 0, v, 1);

    if (i < SAMPLES) {
      const b = i * 2;
      roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      lineIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      curbIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      railIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }

  // Wet Asphalt Surface
  const asphaltTex = createWetAsphaltTextures();
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();

  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltTex.map,
      roughnessMap: asphaltTex.roughnessMap,
      bumpMap: asphaltTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.65,
      metalness: 0.16,
      envMapIntensity: 1.85,
    })
  );
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Start / Finish Checkered Strip
  const s0 = samples[0];
  const sfLine = new THREE.Mesh(
    new THREE.PlaneGeometry(roadHalfW * 1.94, 2.6).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: createCheckeredTexture(), roughness: 0.35, metalness: 0.1, envMapIntensity: 1.2 })
  );
  sfLine.position.set(s0.p.x, 0.022, s0.p.z);
  sfLine.rotation.y = Math.atan2(s0.tan.x, s0.tan.z);
  sfLine.receiveShadow = true;
  scene.add(sfLine);

  // Dynamic Racing Line
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineCol, 3));
  lineGeo.setIndex(lineIdx);
  const racingLine = new THREE.Mesh(
    lineGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false })
  );
  scene.add(racingLine);

  // Red & White Curbs
  const curbMat = new THREE.MeshStandardMaterial({
    map: createCurbTexture(),
    roughness: 0.42,
    metalness: 0.08,
    envMapIntensity: 1.25,
  });
  for (const [pos, uv] of [[curbLPos, curbLUv], [curbRPos, curbRUv]]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(curbIdx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, curbMat);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Armco Steel Barriers
  const railMat = new THREE.MeshStandardMaterial({
    map: createArmcoTexture(),
    roughness: 0.34,
    metalness: 0.78,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  for (const [pos, uv] of [[railLPos, railLUv], [railRPos, railRUv]]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(railIdx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, railMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Catch-fence posts (InstancedMesh for crisp Monaco street feel & great FPS)
  const postStep = 4;
  const postCount = Math.ceil(SAMPLES / postStep) * 2;
  const postGeo = new THREE.BoxGeometry(0.11, 3.3, 0.11);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.75, roughness: 0.42 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, postCount);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < SAMPLES; i += postStep) {
    const s = samples[i];
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    for (const side of [-1, 1]) {
      const wp = s.p.clone().addScaledVector(s.right, side * (wallHalfW + 0.16));
      dummy.position.set(wp.x, 1.65, wp.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      posts.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  posts.instanceMatrix.needsUpdate = true;
  scene.add(posts);

  // Subtle floodlight masts & warm/cool overhead LED fixtures around the circuit
  const mastStep = 22;
  const mastCount = Math.ceil(SAMPLES / mastStep);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    emissive: new THREE.Color(0xdbeeff),
    emissiveIntensity: 2.2,
    toneMapped: false,
  });
  const warmLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    emissive: new THREE.Color(0xffcfa0),
    emissiveIntensity: 1.9,
    toneMapped: false,
  });

  const floodLights = [];
  for (let i = 0; i < SAMPLES; i += mastStep) {
    const s = samples[i];
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    const side = (i / mastStep) % 2 === 0 ? -1 : 1;
    const base = s.p.clone().addScaledVector(s.right, side * (wallHalfW + 1.3));
    const g = new THREE.Group();
    g.position.set(base.x, 0, base.z);
    g.rotation.y = yaw;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 10.5, 8), poleMat);
    pole.position.y = 5.25;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.18), poleMat);
    arm.position.set(-side * 1.5, 10.4, 0);
    g.add(arm);

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.14, 0.45),
      (i / mastStep) % 3 === 0 ? warmLampMat : lampMat
    );
    bar.position.set(-side * 2.4, 10.28, 0);
    g.add(bar);

    scene.add(g);

    // Light pools only on every 3rd mast to keep GPU shader budget fast
    if ((i / mastStep) % 3 === 0 && floodLights.length < 8) {
      const pl = new THREE.PointLight(0xdbeeff, 55, 42, 1.6);
      const lp = s.p.clone().addScaledVector(s.right, -side * 1.5);
      pl.position.set(lp.x, 9.5, lp.z);
      scene.add(pl);
      floodLights.push(pl);
    }
  }

  // Overhead Start/Finish Gantry Truss
  const gantry = new THREE.Group();
  gantry.position.set(s0.p.x, 0, s0.p.z);
  gantry.rotation.y = Math.atan2(s0.tan.x, s0.tan.z);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 8.8, 0.65), poleMat);
    leg.position.set(side * (wallHalfW + 0.8), 4.4, 0);
    gantry.add(leg);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(wallHalfW * 2 + 2.4, 1.15, 0.9), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.35 }));
  truss.position.set(0, 8.5, 0);
  gantry.add(truss);
  const accentBar = new THREE.Mesh(new THREE.BoxGeometry(wallHalfW * 2 + 1.2, 0.14, 0.96), new THREE.MeshStandardMaterial({ color: 0xe10600, emissive: 0xe10600, emissiveIntensity: 1.8, toneMapped: false }));
  accentBar.position.set(0, 7.98, 0);
  gantry.add(accentBar);
  // Start lights (5 pairs of glowing red pods facing approaching grid on local -Z)
  for (let i = -2; i <= 2; i++) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.25), new THREE.MeshStandardMaterial({ color: 0x1a1e26, emissive: 0xff1e08, emissiveIntensity: 1.2, toneMapped: false }));
    pod.position.set(i * 1.6, 7.25, -0.5);
    gantry.add(pod);
  }
  scene.add(gantry);

  // Dark Ground Base & Harbor Water
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0a0f18, roughness: 0.82, metalness: 0.12 })
  );
  ground.position.y = -0.14;
  ground.receiveShadow = true;
  scene.add(ground);

  const harborWater = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 620).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x06101c,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 2.0,
    })
  );
  harborWater.position.set(275, -0.06, -15);
  scene.add(harborWater);

  // Stylized Illuminated Harbor Yachts (eastern Monaco bay feel)
  const yachtHullMat = new THREE.MeshPhysicalMaterial({ color: 0xe6ebf2, roughness: 0.18, metalness: 0.25, clearcoat: 0.9 });
  const yachtGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe9c2, emissive: 0xffd088, emissiveIntensity: 1.5, toneMapped: false });
  const yachtSpots = [
    [140, -195, 0.45], [225, -135, 1.3], [268, -45, 0.1], [285, 30, -0.25], [295, 110, 0.2], [235, 175, 1.1],
  ];
  for (const [yx, yz, yr] of yachtSpots) {
    const yg = new THREE.Group();
    yg.position.set(yx, 0.3, yz);
    yg.rotation.y = yr;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 24), yachtHullMat);
    hull.position.y = 1.0;
    yg.add(hull);
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.6, 15), yachtHullMat);
    deck1.position.set(0, 2.8, -1);
    yg.add(deck1);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.45, 12.5), yachtGlowMat);
    win.position.set(0, 2.9, -1);
    yg.add(win);
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.3, 8.5), yachtHullMat);
    deck2.position.set(0, 4.2, -1.8);
    yg.add(deck2);
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.35, 6.2), yachtGlowMat);
    win2.position.set(0, 4.25, -1.8);
    yg.add(win2);
    scene.add(yg);
  }

  // Hillside Lit Monaco Apartment Towers around the perimeter
  const facadeTex = createBuildingFacadeTexture();
  const bldgMat = new THREE.MeshStandardMaterial({
    color: 0x161d2b,
    map: facadeTex,
    emissive: new THREE.Color(0xffe0ad),
    emissiveMap: facadeTex,
    emissiveIntensity: 0.72,
    roughness: 0.7,
    metalness: 0.25,
  });

  let bSeed = 99;
  const brand = () => {
    bSeed = (bSeed * 16807) % 2147483647;
    return (bSeed - 1) / 2147483646;
  };

  // Ring of distant skyline silhouettes + close trackside towers outside western cliffside
  for (let i = 0; i < 44; i++) {
    const angle = (i / 44) * Math.PI * 2;
    const isHarborGap = angle > -0.55 && angle < 0.72;
    const rad = isHarborGap ? 430 + brand() * 140 : 210 + brand() * 180;
    const bx = 90 + Math.cos(angle) * rad;
    const bz = -10 + Math.sin(angle) * rad;

    // Ensure building doesn't sit too close to the road
    let tooClose = false;
    for (let j = 0; j < SAMPLES; j += 14) {
      const dx = bx - samples[j].p.x;
      const dz = bz - samples[j].p.z;
      if (dx * dx + dz * dz < 48 * 48) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const w = 18 + brand() * 26;
    const d = 16 + brand() * 24;
    const h = 24 + brand() * 72;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
    mesh.position.set(bx, h / 2 - 1, bz);
    mesh.rotation.y = angle + brand() * 0.4;
    scene.add(mesh);
  }

  // Close western promenade building line along the start/finish straight
  const sfTowers = [
    [-26, -32, 16, 26, 28], [-28, -76, 16, 32, 34], [-28, -120, 16, 28, 30],
    [-26, 16, 16, 24, 24], [-40, -172, 22, 34, 42],
  ];
  for (const [tx, tz, tw, th, td] of sfTowers) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), bldgMat);
    mesh.position.set(tx, th / 2 - 0.5, tz);
    scene.add(mesh);
  }

  /**
   * Finds nearest track sample for barrier containment & lap counting.
   * Uses a sliding hint index when provided for O(1) per-frame performance.
   */
  function findNearest(x, z, hintIdx = -1) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIdx >= 0) {
      for (let k = -28; k <= 28; k++) {
        const idx = (hintIdx + k + SAMPLES) % SAMPLES;
        const p = samples[idx].p;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    } else {
      for (let idx = 0; idx < SAMPLES; idx++) {
        const p = samples[idx].p;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }

    const s = samples[bestIdx];
    const relX = x - s.p.x;
    const relZ = z - s.p.z;
    const lateral = relX * s.right.x + relZ * s.right.z;
    return {
      index: bestIdx,
      sample: s,
      lateral,
      distSq: bestDistSq,
      wallLimit: wallHalfW - 1.12,
    };
  }

  return {
    samples,
    racingLine,
    harborWater,
    wallHalfW,
    findNearest,
    spawn: {
      x: s0.p.x,
      z: s0.p.z,
      heading: Math.atan2(s0.tan.x, s0.tan.z),
    },
  };
}
