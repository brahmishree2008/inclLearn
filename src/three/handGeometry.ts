import * as THREE from 'three';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gaussian(x: number, mu: number, sigma: number): number {
  const d = (x - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

/**
 * Generates an anatomically sculpted right-hand palm + wrist/forearm gauntlet shell.
 * Y spans from -1.22 (forearm cuff base) through 0.0 (wrist) to +1.03 (knuckle ridge).
 * +Z = dorsal (back of hand), -Z = palmar (palm), -X = radial (thumb), +X = ulnar (pinky).
 */
export function createSculptedPalmGeometry(): THREE.BufferGeometry {
  const radialSegs = 56;
  const heightSegs = 52;
  const yMin = -1.22;
  const yMax = 1.03;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = yMin + (yMax - yMin) * v;

    // Base lateral radius (rx) and dorsal-palmar radius (rz)
    let rx = 0.32;
    let rz = 0.20;
    let centerX = 0.0;
    let centerZ = 0.0;

    if (y < 0) {
      // Forearm & wrist gauntlet (-1.22 to 0.0)
      const tForearm = -y / 1.22; // 0 at wrist, 1 at cuff bottom
      rx = 0.315 + 0.085 * smoothstep(0.05, 0.92, tForearm);
      rz = 0.195 + 0.068 * smoothstep(0.05, 0.92, tForearm);
      // Slight cuff rim roll at very bottom
      const rim = gaussian(y, -1.19, 0.03) * 0.012;
      rx += rim;
      rz += rim;
    } else {
      // Palm & metacarpal body (0.0 to 1.03)
      const tPalm = y / 1.03;
      rx = 0.315 + 0.145 * smoothstep(0.0, 0.82, tPalm);
      // Radial flare near thumb base (y ~ 0.15..0.55)
      rx += 0.055 * gaussian(y, 0.34, 0.20);
      rz = 0.195 - 0.025 * smoothstep(0.25, 0.95, tPalm);

      // Slight radial offset near base, centering toward middle knuckle
      centerX = -0.02 * gaussian(y, 0.35, 0.25) + 0.012 * smoothstep(0.5, 1.0, tPalm);
      // Transverse arch lift on dorsal side near knuckles
      centerZ = 0.015 * gaussian(y, 0.65, 0.30);

      // Round off top metacarpal arch smoothly near yMax
      if (tPalm > 0.86) {
        const capT = (tPalm - 0.86) / 0.14;
        const capScale = Math.sqrt(Math.max(0.001, 1 - capT * capT * 0.94));
        rx *= capScale;
        rz *= capScale;
      }
    }

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta); // +1 = +X (pinky), -1 = -X (thumb)
      const sinT = Math.sin(theta); // +1 = +Z (dorsal), -1 = -Z (palmar)

      // Squircle-like natural anatomical flattening (wider flat back & palm, rounded sides)
      const boxBlend = 0.14;
      const pxDir = Math.sign(cosT) * Math.pow(Math.abs(cosT), 1 - boxBlend);
      const pzDir = Math.sign(sinT) * Math.pow(Math.abs(sinT), 1 - boxBlend);

      let x = centerX + rx * pxDir;
      let z = centerZ + rz * pzDir;

      if (y > 0) {
        // 1. Thumb thenar muscle eminence (-X, -Z)
        const thenar =
          gaussian(y, 0.34, 0.21) *
          Math.max(0, -cosT) *
          Math.max(0, -sinT);
        z -= 0.068 * thenar;
        x -= 0.032 * thenar;

        // 2. Pinky hypothenar muscle pad (+X, -Z)
        const hypothenar =
          gaussian(y, 0.38, 0.24) *
          Math.max(0, cosT) *
          Math.max(0, -sinT);
        z -= 0.042 * hypothenar;

        // 3. Central palm hollow concavity (-Z, center)
        const palmCup =
          gaussian(y, 0.56, 0.19) *
          gaussian(cosT, 0.0, 0.42) *
          Math.max(0, -sinT);
        z += 0.036 * palmCup;

        // 4. Distal palmar metacarpal cushion (-Z, y ~ 0.85)
        const distPad =
          gaussian(y, 0.84, 0.10) *
          (1 - 0.3 * Math.abs(cosT)) *
          Math.max(0, -sinT);
        z -= 0.024 * distPad;

        // 5. Four dorsal MCP knuckle prominences (+Z, y ~ 0.90)
        if (sinT > 0.2) {
          const knuckleMask = gaussian(y, 0.90, 0.085) * Math.pow(sinT, 1.5);
          const kIndex = gaussian(cosT, -0.68, 0.16);
          const kMiddle = gaussian(cosT, -0.22, 0.16);
          const kRing = gaussian(cosT, 0.26, 0.16);
          const kPinky = gaussian(cosT, 0.72, 0.15);
          z += 0.022 * knuckleMask * (kIndex + 1.15 * kMiddle + 0.95 * kRing + 0.75 * kPinky);
        }

        // 6. Subtle metacarpal arch slope (higher on index/middle, lower on pinky)
        const ulnarSlope = smoothstep(0.1, 0.9, y / 1.03) * Math.max(0, cosT - 0.35);
        z -= 0.025 * ulnarSlope * Math.abs(sinT);
      }

      // Subtle anatomical ulnar styloid bone bump on +X/+Z wrist (y ~ 0.02)
      if (cosT > 0.4 && sinT > 0.0) {
        const ulnarBump = gaussian(y, 0.03, 0.09) * Math.pow(cosT, 2) * 0.018;
        x += ulnarBump;
      }

      positions.push(x, y, z);
      uvs.push(u * 1.4, v * 1.6);
    }
  }

  // Add inner cuff rim + bottom seal ring so cuff opening looks solid and tailored
  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Close top pole cleanly
  const topCenterIdx = positions.length / 3;
  positions.push(0.0, yMax, 0.0);
  uvs.push(0.5, 1.6);
  const topRingStart = heightSegs * stride;
  for (let ix = 0; ix < radialSegs; ix++) {
    indices.push(topRingStart + ix, topRingStart + ix + 1, topCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a sculpted finger phalanx segment along +Y from 0 to `length`.
 * Includes natural joint flare, mid-shaft taper, palmar pad fullness, and rounded fingertip if `isDistal`.
 */
export function createPhalanxGeometry(
  length: number,
  rProximal: number,
  rDistal: number,
  isDistal = false,
): THREE.BufferGeometry {
  const radialSegs = 28;
  const lengthSegs = isDistal ? 20 : 14;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= lengthSegs; iy++) {
    const v = iy / lengthSegs;
    const y = v * length;

    // Linear taper + slight anatomical hourglass mid-waist + joint knuckle fullness
    let r = rProximal + (rDistal - rProximal) * v;
    // Slight mid-shaft slimming
    r *= 1.0 - 0.065 * Math.sin(v * Math.PI);
    // Subtle proximal joint capsule bulge
    r += 0.005 * gaussian(v, 0.08, 0.09);

    if (isDistal && v > 0.58) {
      // Smooth rounded fingertip dome
      const domeT = (v - 0.58) / 0.42;
      const domeScale = Math.sqrt(Math.max(0.0001, 1 - domeT * domeT * 0.96));
      r *= domeScale;
    }

    const rx = r * 1.06; // fingers slightly wider laterally than dorso-palmar
    const rz = r * 0.94;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = rx * cosT;
      let z = rz * sinT;

      // Subtle palmar pad cushion (-Z) on middle of phalanx & fingertip pulp
      if (sinT < 0) {
        const pad = isDistal
          ? gaussian(v, 0.52, 0.24) * 0.014
          : gaussian(v, 0.50, 0.25) * 0.008;
        z += sinT * pad;
      }

      // Subtle fingernail plate flattening on distal dorsal side (+Z)
      if (isDistal && sinT > 0.35 && v > 0.42 && v < 0.88) {
        z -= 0.005 * Math.pow(sinT, 2) * gaussian(v, 0.65, 0.18);
      }

      positions.push(x, y, z);
      uvs.push(u, v * 0.65);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < lengthSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Cap proximal & distal ends so there are never open shells
  const botCenter = positions.length / 3;
  positions.push(0, 0, 0);
  uvs.push(0.5, 0);
  for (let ix = 0; ix < radialSegs; ix++) {
    indices.push(ix + 1, ix, botCenter);
  }

  const topCenter = positions.length / 3;
  positions.push(0, length, 0);
  uvs.push(0.5, 0.65);
  const topRing = lengthSegs * stride;
  for (let ix = 0; ix < radialSegs; ix++) {
    indices.push(topRing + ix, topRing + ix + 1, topCenter);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an indexed ribbon geometry (box-section thin strip) for a flex sensor.
 * Vertices are updated smoothly in-place every frame as finger joints articulate.
 */
export function createFlexRibbonGeometry(segments = 36): THREE.BufferGeometry {
  // Cross-section: 4 vertices per ring (top-left, top-right, bottom-right, bottom-left)
  // Plus top UV mapping so the flex sensor texture sits cleanly on the top dorsal face!
  const rings = segments + 1;
  const vertsPerRing = 4;
  const totalVerts = rings * vertsPerRing;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  for (let i = 0; i < rings; i++) {
    const v = 1 - i / segments; // v=1 at base (solder pads at bottom of texture), v=0 at tip
    // 0: top-left, 1: top-right, 2: bottom-right, 3: bottom-left
    const baseUv = i * vertsPerRing * 2;
    uvs[baseUv + 0] = 0.0;
    uvs[baseUv + 1] = v;
    uvs[baseUv + 2] = 1.0;
    uvs[baseUv + 3] = v;
    uvs[baseUv + 4] = 1.0;
    uvs[baseUv + 5] = v;
    uvs[baseUv + 6] = 0.0;
    uvs[baseUv + 7] = v;
  }

  for (let i = 0; i < segments; i++) {
    const r0 = i * vertsPerRing;
    const r1 = (i + 1) * vertsPerRing;
    // Top face (0-1)
    indices.push(r0 + 0, r0 + 1, r1 + 1, r0 + 0, r1 + 1, r1 + 0);
    // Right side (1-2)
    indices.push(r0 + 1, r0 + 2, r1 + 2, r0 + 1, r1 + 2, r1 + 1);
    // Bottom face (2-3)
    indices.push(r0 + 2, r0 + 3, r1 + 3, r0 + 2, r1 + 3, r1 + 2);
    // Left side (3-0)
    indices.push(r0 + 3, r0 + 0, r1 + 0, r0 + 3, r1 + 0, r1 + 3);
  }

  // Start & end caps
  indices.push(0, 3, 2, 0, 2, 1);
  const last = segments * vertsPerRing;
  indices.push(last + 0, last + 1, last + 2, last + 0, last + 2, last + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}
