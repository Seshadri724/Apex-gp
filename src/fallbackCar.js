import * as THREE from 'three';

function createCarbonTextures() {
  const size = 128;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ag = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bg = bumpCanvas.getContext('2d');

  ag.fillStyle = '#15181e';
  ag.fillRect(0, 0, size, size);
  bg.fillStyle = '#505050';
  bg.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x / cell) + (y / cell)) % 2 === 0;
      ag.fillStyle = diag ? '#1e222a' : '#101318';
      ag.fillRect(x, y, cell, cell);
      ag.fillStyle = diag ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
      ag.fillRect(x, y, cell, cell / 2);

      bg.fillStyle = diag ? '#9a9a9a' : '#404040';
      bg.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);

  return { map, bumpMap };
}

function createTireSidewallTexture(stripeColor = '#e10600') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  g.fillStyle = '#141518';
  g.fillRect(0, 0, size, size);

  // Subtle rubber radial sheen
  const rg = g.createRadialGradient(cx, cy, 40, cx, cy, 126);
  rg.addColorStop(0, '#0f1013');
  rg.addColorStop(0.55, '#191b1f');
  rg.addColorStop(0.88, '#131417');
  rg.addColorStop(1, '#0c0d0f');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(cx, cy, 126, 0, Math.PI * 2);
  g.fill();

  // Compound ring segments (Pirelli-style soft red ring)
  g.strokeStyle = stripeColor;
  g.lineWidth = 5;
  for (let i = 0; i < 2; i++) {
    const start = i * Math.PI + 0.35;
    g.beginPath();
    g.arc(cx, cy, 94, start, start + Math.PI - 0.7);
    g.stroke();
  }

  // Faint arc stencil marks
  g.strokeStyle = 'rgba(240,240,240,0.45)';
  g.lineWidth = 2;
  g.setLineDash([4, 8]);
  g.beginPath();
  g.arc(cx, cy, 108, 0, Math.PI * 2);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRainLightTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#180000';
  g.fillRect(0, 0, 64, 64);

  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 4; col++) {
      g.fillStyle = '#ff3018';
      g.beginPath();
      g.arc(11 + col * 14, 9 + r * 11.5, 4.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffaa88';
      g.beginPath();
      g.arc(11 + col * 14, 9 + r * 11.5, 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteeringWheelTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#090b0f';
  g.fillRect(0, 0, 128, 64);

  g.fillStyle = '#142030';
  g.fillRect(36, 10, 56, 32);
  g.fillStyle = '#00e676';
  g.fillRect(42, 16, 44, 6);
  g.fillStyle = '#38bdf8';
  g.font = 'bold 14px sans-serif';
  g.textAlign = 'center';
  g.fillText('F1', 64, 38);

  const colors = ['#ff2b2b', '#facc15', '#00e676', '#38bdf8', '#f97316', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = colors[i];
    g.beginPath();
    g.arc(16 + (i % 2) * 10, 18 + Math.floor(i / 2) * 14, 3.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(102 + (i % 2) * 10, 18 + Math.floor(i / 2) * 14, 3.2, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWheel(name, radius, width, tireMat, sidewallMat, rimMat, brakeMat, caliperMat, isFront) {
  const steerPivot = new THREE.Group();
  steerPivot.name = `pivot_${name}`;

  const spinGroup = new THREE.Group();
  spinGroup.name = name;

  // Tire tread (rotated so axis lies along X)
  const treadGeo = new THREE.CylinderGeometry(radius, radius, width, 36, 1, false);
  treadGeo.rotateZ(Math.PI / 2);
  const tread = new THREE.Mesh(treadGeo, tireMat);
  tread.castShadow = true;
  tread.receiveShadow = true;
  spinGroup.add(tread);

  // Sidewall discs with Pirelli-style red compound rings
  const swGeo = new THREE.CircleGeometry(radius * 0.96, 36);
  const swOuter = new THREE.Mesh(swGeo, sidewallMat);
  const sideSign = name.endsWith('l') ? 1 : -1;
  swOuter.position.x = sideSign * (width / 2 + 0.004);
  swOuter.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  spinGroup.add(swOuter);

  const swInner = new THREE.Mesh(swGeo, sidewallMat);
  swInner.position.x = -sideSign * (width / 2 + 0.004);
  swInner.rotation.y = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
  spinGroup.add(swInner);

  // Wheel cover rim lip (recessed slightly so glowing brake ring shines through)
  const rimOuter = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.42, radius * 0.62, 32),
    rimMat
  );
  rimOuter.position.x = sideSign * (width / 2 + 0.007);
  rimOuter.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  spinGroup.add(rimOuter);

  // Aero wheel cover center disc
  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.43, radius * 0.43, 0.02, 24).rotateZ(Math.PI / 2),
    rimMat
  );
  hubCap.position.x = sideSign * (width / 2 - 0.015);
  spinGroup.add(hubCap);

  // Glowing inner carbon-ceramic brake ring visible from rear/side angles
  const brakeDisc = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.56, 0.028, 12, 32).rotateY(Math.PI / 2),
    brakeMat
  );
  brakeDisc.position.x = sideSign * (width / 2 - 0.045);
  spinGroup.add(brakeDisc);

  // Center lock nut
  const nut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.04, 12).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: sideSign > 0 ? 0xff2b2b : 0x38bdf8, metalness: 0.9, roughness: 0.2 })
  );
  nut.position.x = sideSign * (width / 2 + 0.012);
  spinGroup.add(nut);

  steerPivot.add(spinGroup);

  // Non-spinning brake duct / caliper housing
  const duct = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, radius * 0.72, radius * 0.65),
    caliperMat
  );
  duct.position.x = -sideSign * (width / 2 + 0.055);
  duct.castShadow = true;
  steerPivot.add(duct);

  if (isFront) {
    // Front wheel eyebrow deflector / aero wake vane
    const vaneGeo = new THREE.CylinderGeometry(radius * 1.07, radius * 1.07, 0.09, 20, 1, true, Math.PI * 0.12, Math.PI * 0.42);
    vaneGeo.rotateZ(Math.PI / 2);
    const vane = new THREE.Mesh(vaneGeo, caliperMat);
    vane.position.x = -sideSign * (width * 0.52);
    steerPivot.add(vane);
  }

  return { steerPivot, spinGroup };
}

function addSuspensionArm(parent, p1, p2, mat, radius = 0.018) {
  const start = new THREE.Vector3(...p1);
  const end = new THREE.Vector3(...p2);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
}

/**
 * Builds a detailed procedural Formula 1 car (2026-inspired proportions, +Z forward).
 * Exposes rig handles matching the GLTF auto-hook contract (wheels, steer pivots, DRS flap, brake glow, rain light).
 */
export function createFallbackF1Car() {
  const root = new THREE.Group();
  root.name = 'fallback_f1_car';

  const carbonTex = createCarbonTextures();
  const sidewallTex = createTireSidewallTexture('#e10600');
  const rainTex = createRainLightTexture();
  const wheelScreenTex = createSteeringWheelTexture();

  // Signature Scuderia-inspired metallic crimson clearcoat + dark raw carbon weave
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xc90710,
    metalness: 0.58,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.65,
  });

  const accentBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x16191f,
    metalness: 0.35,
    roughness: 0.28,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    map: carbonTex.map,
    bumpMap: carbonTex.bumpMap,
    bumpScale: 0.008,
    envMapIntensity: 1.35,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    map: carbonTex.map,
    bumpMap: carbonTex.bumpMap,
    bumpScale: 0.012,
    metalness: 0.42,
    roughness: 0.34,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8d95a0,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x6b5c4d,
    metalness: 0.88,
    roughness: 0.3,
    emissive: 0x3a1404,
    emissiveIntensity: 0.4,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 0.55,
    metalness: 0.08,
    envMapIntensity: 0.9,
  });

  const sidewallMat = new THREE.MeshStandardMaterial({
    map: sidewallTex,
    roughness: 0.58,
    metalness: 0.06,
    envMapIntensity: 0.85,
  });

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a1d24,
    metalness: 0.75,
    roughness: 0.22,
    clearcoat: 0.6,
    envMapIntensity: 1.4,
  });

  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x3a1c12,
    emissive: new THREE.Color(0xff5a0a),
    emissiveIntensity: 0.65,
    roughness: 0.4,
    metalness: 0.5,
    toneMapped: false,
  });

  const rainLightMat = new THREE.MeshStandardMaterial({
    color: 0xff2200,
    map: rainTex,
    emissive: new THREE.Color(0xff1e08),
    emissiveMap: rainTex,
    emissiveIntensity: 2.6,
    roughness: 0.2,
    toneMapped: false,
  });

  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xff2a14,
    emissive: new THREE.Color(0xff1e08),
    emissiveIntensity: 2.4,
    roughness: 0.2,
    toneMapped: false,
  });

  const whiteAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.2,
    roughness: 0.16,
    clearcoat: 0.95,
  });

  // --- FLOOR & VENTURI DIFFUSER ---
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.42, -1.95);
  floorShape.lineTo(0.42, -1.95);
  floorShape.lineTo(0.92, -0.55);
  floorShape.lineTo(0.92, 0.82);
  floorShape.lineTo(0.55, 1.32);
  floorShape.lineTo(-0.55, 1.32);
  floorShape.lineTo(-0.92, 0.82);
  floorShape.lineTo(-0.92, -0.55);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, carbonMat);
  floor.position.y = 0.07;
  floor.castShadow = true;
  floor.receiveShadow = true;
  root.add(floor);

  // Rear diffuser tunnels + central titanium skid block glow spot
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.55), carbonMat);
  diffuser.position.set(0, 0.22, -2.14);
  diffuser.rotation.x = 0.24;
  root.add(diffuser);
  for (let i = -3; i <= 3; i++) {
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.52), carbonMat);
    strake.position.set(i * 0.13, 0.22, -2.16);
    strake.rotation.x = 0.24;
    root.add(strake);
  }

  // --- MONOCOQUE & NOSE CONE ---
  const chassisSide = new THREE.Shape();
  chassisSide.moveTo(2.42, 0.22);
  chassisSide.quadraticCurveTo(1.75, 0.34, 1.05, 0.58);
  chassisSide.lineTo(0.32, 0.64);
  chassisSide.lineTo(-0.35, 0.64);
  chassisSide.lineTo(-0.55, 0.98);
  chassisSide.quadraticCurveTo(-1.35, 0.96, -2.02, 0.60);
  chassisSide.lineTo(-2.12, 0.26);
  chassisSide.lineTo(-1.15, 0.16);
  chassisSide.lineTo(0.95, 0.16);
  chassisSide.lineTo(2.42, 0.18);
  chassisSide.closePath();

  const monoGeo = new THREE.ExtrudeGeometry(chassisSide, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  monoGeo.rotateY(-Math.PI / 2);
  monoGeo.translate(0.22, 0, 0);
  const monocoque = new THREE.Mesh(monoGeo, paintMat);
  monocoque.castShadow = true;
  monocoque.receiveShadow = true;
  root.add(monocoque);

  // White racing stripe accent along top nose spine
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.25), whiteAccentMat);
  noseStripe.position.set(0, 0.49, 1.56);
  noseStripe.rotation.x = 0.26;
  root.add(noseStripe);

  // Tapered front nose tip
  const noseTip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.85, 16).rotateX(Math.PI / 2), paintMat);
  noseTip.position.set(0, 0.26, 2.28);
  noseTip.scale.set(1.25, 0.52, 1);
  noseTip.castShadow = true;
  root.add(noseTip);

  // Pitot tube antenna on nose
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6), metalMat);
  pitot.position.set(0, 0.65, 1.05);
  root.add(pitot);

  // --- SCULPTED SIDEPODS (L & R) ---
  for (const s of [-1, 1]) {
    const podGeo = new THREE.CapsuleGeometry(0.26, 1.55, 8, 16);
    podGeo.rotateX(Math.PI / 2);
    const pod = new THREE.Mesh(podGeo, paintMat);
    pod.position.set(s * 0.56, 0.39, -0.28);
    pod.scale.set(1.28, 0.68, 1.0);
    pod.rotation.y = s * -0.07;
    pod.castShadow = true;
    pod.receiveShadow = true;
    root.add(pod);

    // Sidepod dark radiator intake mouth
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.18), accentBlackMat);
    intake.position.set(s * 0.56, 0.45, 0.52);
    intake.rotation.y = s * -0.1;
    root.add(intake);

    // Cooling gill louvers on upper shoulder
    for (let g = 0; g < 6; g++) {
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), accentBlackMat);
      gill.position.set(s * 0.48, 0.56 - g * 0.014, -0.58 - g * 0.11);
      gill.rotation.y = s * 0.25;
      root.add(gill);
    }

    // Rear engine cover coke-bottle taper
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.72), carbonMat);
    tail.position.set(s * 0.24, 0.40, -1.42);
    tail.rotation.y = s * 0.28;
    root.add(tail);

    // Floor edge winglet strip
    const floorEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 1.48), whiteAccentMat);
    floorEdge.position.set(s * 0.90, 0.11, 0.08);
    root.add(floorEdge);

    // Wing mirrors on sleek stalks
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.035), carbonMat);
    stalk.position.set(s * 0.44, 0.65, 0.46);
    stalk.rotation.z = s * 0.18;
    root.add(stalk);

    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.075, 0.09), paintMat);
    mirrorHousing.position.set(s * 0.56, 0.69, 0.47);
    mirrorHousing.castShadow = true;
    root.add(mirrorHousing);

    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.052),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 1.0, roughness: 0.04 })
    );
    mirrorGlass.position.set(s * 0.56, 0.69, 0.424);
    mirrorGlass.rotation.y = Math.PI;
    root.add(mirrorGlass);
  }

  // --- AIRBOX, SHARK FIN & T-CAM ---
  const airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.28, 12).rotateX(Math.PI / 2), paintMat);
  airbox.position.set(0, 0.88, -0.34);
  airbox.scale.set(0.85, 1.15, 1.0);
  airbox.castShadow = true;
  root.add(airbox);

  const airboxHole = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), new THREE.MeshBasicMaterial({ color: 0x050608 }));
  airboxHole.position.set(0, 0.90, -0.195);
  root.add(airboxHole);

  const finShape = new THREE.Shape();
  finShape.moveTo(-0.42, 0.94);
  finShape.lineTo(-1.72, 0.86);
  finShape.lineTo(-1.82, 0.56);
  finShape.lineTo(-0.42, 0.62);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.024, bevelEnabled: false });
  finGeo.rotateY(-Math.PI / 2);
  finGeo.translate(0.012, 0, 0);
  const sharkFin = new THREE.Mesh(finGeo, carbonMat);
  sharkFin.castShadow = true;
  root.add(sharkFin);

  // Overhead T-cam pod (black/yellow broadcast camera style)
  const tCamPost = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.12), carbonMat);
  tCamPost.position.set(0, 1.08, -0.32);
  root.add(tCamPost);
  const tCamBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.038, 0.075), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.25 }));
  tCamBar.position.set(0, 1.15, -0.32);
  root.add(tCamBar);

  // --- COCKPIT, DRIVER HELMET, STEERING WHEEL & HALO ---
  const cockpitWell = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.90), new THREE.MeshBasicMaterial({ color: 0x080a0e }));
  cockpitWell.position.set(0, 0.56, 0.06);
  root.add(cockpitWell);

  // Driver helmet
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 20, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.03 })
  );
  helmet.position.set(0, 0.72, -0.05);
  helmet.scale.set(0.95, 1.02, 1.12);
  helmet.castShadow = true;
  root.add(helmet);

  // Helmet metallic visor facing +Z
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 16, 12, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.33, Math.PI * 0.24),
    new THREE.MeshPhysicalMaterial({ color: 0x111827, metalness: 0.96, roughness: 0.04, clearcoat: 1.0, envMapIntensity: 2.0 })
  );
  visor.position.set(0, 0.72, -0.045);
  root.add(visor);

  // Steering wheel visible from T-cam
  const wheelMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.13, 0.028),
    [carbonMat, carbonMat, carbonMat, carbonMat, carbonMat, new THREE.MeshBasicMaterial({ map: wheelScreenTex })]
  );
  wheelMesh.position.set(0, 0.62, 0.38);
  wheelMesh.rotation.x = -0.35;
  root.add(wheelMesh);

  // Carbon Halo protection arch
  const haloCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.62, -0.25),
    new THREE.Vector3(-0.31, 0.74, 0.12),
    new THREE.Vector3(-0.18, 0.76, 0.44),
    new THREE.Vector3(0.0, 0.74, 0.52),
    new THREE.Vector3(0.18, 0.76, 0.44),
    new THREE.Vector3(0.31, 0.74, 0.12),
    new THREE.Vector3(0.27, 0.62, -0.25),
  ]);
  const halo = new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 32, 0.029, 10, false), carbonMat);
  halo.castShadow = true;
  root.add(halo);

  const haloPillar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.085), carbonMat);
  haloPillar.position.set(0, 0.64, 0.58);
  haloPillar.rotation.x = 0.48;
  root.add(haloPillar);

  // --- FRONT WING (Multi-element + curved endplates) ---
  const fwMain = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.04, 0.36), carbonMat);
  fwMain.position.set(0, 0.11, 2.52);
  fwMain.castShadow = true;
  root.add(fwMain);

  const fwFlap1 = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.028, 0.20), paintMat);
  fwFlap1.position.set(0, 0.17, 2.40);
  fwFlap1.rotation.x = 0.22;
  fwFlap1.castShadow = true;
  root.add(fwFlap1);

  const fwFlap2 = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.025, 0.14), whiteAccentMat);
  fwFlap2.position.set(0, 0.225, 2.31);
  fwFlap2.rotation.x = 0.36;
  root.add(fwFlap2);

  for (const s of [-1, 1]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.52), paintMat);
    endplate.position.set(s * 0.99, 0.22, 2.44);
    endplate.rotation.z = s * -0.14;
    endplate.castShadow = true;
    root.add(endplate);
  }

  // --- REAR WING + DRS FLAP + VERTICAL LED STRIPS ---
  const rwPylonL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.30), carbonMat);
  rwPylonL.position.set(0.08, 0.60, -2.18);
  root.add(rwPylonL);
  const rwPylonR = rwPylonL.clone();
  rwPylonR.position.x = -0.08;
  root.add(rwPylonR);

  // Beam wing
  const beamWing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.22), carbonMat);
  beamWing.position.set(0, 0.42, -2.26);
  beamWing.rotation.x = -0.25;
  root.add(beamWing);

  // Lower main plane
  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.04, 0.28), carbonMat);
  rwMain.position.set(0, 0.82, -2.26);
  rwMain.rotation.x = 0.22;
  rwMain.castShadow = true;
  root.add(rwMain);

  // DRS upper flap pivot group (rotates flatter when DRS opens)
  const drsPivot = new THREE.Group();
  drsPivot.name = 'drs_flap';
  drsPivot.position.set(0, 0.99, -2.38);
  const drsMesh = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, 0.24), paintMat);
  drsMesh.position.set(0, -0.03, 0.11);
  drsMesh.rotation.x = 0.45;
  drsMesh.castShadow = true;
  drsPivot.add(drsMesh);
  root.add(drsPivot);

  for (const s of [-1, 1]) {
    const rwEnd = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.56, 0.52), carbonMat);
    rwEnd.position.set(s * 0.53, 0.72, -2.24);
    rwEnd.castShadow = true;
    root.add(rwEnd);

    // Vertical red rear wing endplate LED lights (iconic in night wet races!)
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.022), ledStripMat);
    led.position.set(s * 0.53, 0.68, -2.505);
    root.add(led);
  }

  // Central exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.34, 16).rotateX(Math.PI / 2), exhaustMat);
  exhaust.position.set(0, 0.44, -2.06);
  root.add(exhaust);

  // Rear rain light housing + glowing matrix LEDs
  const rainHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.10), carbonMat);
  rainHousing.position.set(0, 0.29, -2.42);
  root.add(rainHousing);

  const rainLight = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.15), rainLightMat);
  rainLight.position.set(0, 0.29, -2.472);
  rainLight.rotation.y = Math.PI;
  root.add(rainLight);

  // Local red glow bounce light behind the rain light (lights wet tarmac behind the car!)
  const rainGlow = new THREE.PointLight(0xff1e08, 3.2, 7.5, 2.0);
  rainGlow.position.set(0, 0.32, -2.72);
  root.add(rainGlow);

  // --- SUSPENSION WISHBONES ---
  for (const s of [-1, 1]) {
    // Front double wishbone + pushrod
    addSuspensionArm(root, [s * 0.20, 0.46, 1.56], [s * 0.72, 0.49, 1.76], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.44, 1.98], [s * 0.72, 0.49, 1.76], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.22, 1.58], [s * 0.72, 0.24, 1.76], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.22, 1.96], [s * 0.72, 0.24, 1.76], carbonMat);
    addSuspensionArm(root, [s * 0.22, 0.48, 1.66], [s * 0.72, 0.28, 1.76], carbonMat, 0.015);
    // Rear wishbones
    addSuspensionArm(root, [s * 0.20, 0.46, -1.46], [s * 0.68, 0.49, -1.68], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.44, -1.88], [s * 0.68, 0.49, -1.68], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.20, -1.52], [s * 0.68, 0.23, -1.68], carbonMat);
    addSuspensionArm(root, [s * 0.20, 0.20, -1.84], [s * 0.68, 0.23, -1.68], carbonMat);
  }

  // --- WHEELS ---
  const fl = createWheel('wheel_fl', 0.36, 0.34, tireMat, sidewallMat, rimMat, brakeMat, carbonMat, true);
  fl.steerPivot.position.set(0.86, 0.36, 1.76);
  root.add(fl.steerPivot);

  const fr = createWheel('wheel_fr', 0.36, 0.34, tireMat, sidewallMat, rimMat, brakeMat, carbonMat, true);
  fr.steerPivot.position.set(-0.86, 0.36, 1.76);
  root.add(fr.steerPivot);

  const rl = createWheel('wheel_rl', 0.37, 0.43, tireMat, sidewallMat, rimMat, brakeMat, carbonMat, false);
  rl.steerPivot.position.set(0.84, 0.37, -1.68);
  root.add(rl.steerPivot);

  const rr = createWheel('wheel_rr', 0.37, 0.43, tireMat, sidewallMat, rimMat, brakeMat, carbonMat, false);
  rr.steerPivot.position.set(-0.84, 0.37, -1.68);
  root.add(rr.steerPivot);

  // Subtle underglow / contact AO shadow card beneath car
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 256;
  const aog = aoCanvas.getContext('2d');
  const grad = aog.createRadialGradient(64, 128, 12, 64, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0.92)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  aog.fillStyle = grad;
  aog.fillRect(0, 0, 128, 256);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 5.8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  contactAO.position.set(0, 0.015, 0.05);
  root.add(contactAO);

  return {
    root,
    rig: {
      wheels: [fl.spinGroup, fr.spinGroup, rl.spinGroup, rr.spinGroup],
      steerPivots: [fl.steerPivot, fr.steerPivot],
      drsFlap: drsPivot,
      brakeMaterials: [brakeMat],
      rainLightMat,
      ledStripMat,
      rainGlow,
      wheelRadius: 0.365,
      isCustomGLTF: false,
    },
  };
}
