import * as THREE from 'three';

export interface GloveTextures {
  fabricMap: THREE.CanvasTexture;
  fabricBumpMap: THREE.CanvasTexture;
  fabricRoughnessMap: THREE.CanvasTexture;
  gripBumpMap: THREE.CanvasTexture;
  flexSensorMap: THREE.CanvasTexture;
  flexSensorEmissiveMap: THREE.CanvasTexture;
  pcbMap: THREE.CanvasTexture;
  rfShieldMap: THREE.CanvasTexture;
  batteryLabelMap: THREE.CanvasTexture;
  speakerGrilleMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGloveTextures(maxAnisotropy = 8): GloveTextures {
  const aniso = Math.min(maxAnisotropy, 16);

  // 1. Technical Ballistic Neoprene / Stretch Micro-Weave Fabric (Color, Bump, Roughness)
  const [fabCanvas, fabCtx] = makeCanvas(512, 512);
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 512);
  const [roughCanvas, roughCtx] = makeCanvas(512, 512);

  fabCtx.fillStyle = '#181b21';
  fabCtx.fillRect(0, 0, 512, 512);
  bumpCtx.fillStyle = '#7a7a7a';
  bumpCtx.fillRect(0, 0, 512, 512);
  roughCtx.fillStyle = '#d6d6d6'; // ~0.84 roughness
  roughCtx.fillRect(0, 0, 512, 512);

  const cell = 8;
  for (let y = 0; y < 512; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      const alt = ((x / cell + y / cell) % 2) === 0;
      // Subtle woven micro-rib
      fabCtx.fillStyle = alt ? '#1d2129' : '#14171c';
      fabCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      fabCtx.fillStyle = alt ? '#232832' : '#191d24';
      fabCtx.fillRect(x + 2, y + 2, 2, cell - 4);

      bumpCtx.fillStyle = alt ? '#b8b8b8' : '#585858';
      bumpCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      bumpCtx.fillStyle = alt ? '#e0e0e0' : '#404040';
      bumpCtx.fillRect(x + 2, y + 2, cell - 4, 2);

      roughCtx.fillStyle = alt ? '#c4c4c4' : '#e4e4e4';
      roughCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  // Subtle technical stitching tracks along vertical panel seams
  const drawStitchLine = (ctx: CanvasRenderingContext2D, xPos: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(xPos, 0);
    ctx.lineTo(xPos, 512);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  drawStitchLine(fabCtx, 18, '#2b323f');
  drawStitchLine(fabCtx, 494, '#2b323f');
  drawStitchLine(bumpCtx, 18, '#ffffff');
  drawStitchLine(bumpCtx, 494, '#ffffff');

  const fabricMap = configureTexture(fabCanvas, true, 5, 5, aniso);
  const fabricBumpMap = configureTexture(bumpCanvas, false, 5, 5, aniso);
  const fabricRoughnessMap = configureTexture(roughCanvas, false, 5, 5, aniso);

  // 2. Hexagonal Silicone Anti-Slip Palm Grip Bump Map
  const [gripCanvas, gripCtx] = makeCanvas(256, 256);
  gripCtx.fillStyle = '#383838';
  gripCtx.fillRect(0, 0, 256, 256);
  const hexR = 11;
  const hexH = Math.sqrt(3) * hexR;
  for (let row = -1; row < 20; row++) {
    for (let col = -1; col < 20; col++) {
      const cx = col * hexR * 1.5;
      const cy = row * hexH + (col % 2 === 0 ? 0 : hexH / 2);
      gripCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const px = cx + (hexR - 2.2) * Math.cos(angle);
        const py = cy + (hexR - 2.2) * Math.sin(angle);
        if (i === 0) gripCtx.moveTo(px, py);
        else gripCtx.lineTo(px, py);
      }
      gripCtx.closePath();
      gripCtx.fillStyle = '#dcdcdc';
      gripCtx.fill();
    }
  }
  const gripBumpMap = configureTexture(gripCanvas, false, 3, 3, aniso);

  // 3. Flex Sensor Strip Texture (Carbon resistive ink + silver/copper traces + cyan segments)
  const [flexCanvas, flexCtx] = makeCanvas(256, 1024);
  const [flexEmCanvas, flexEmCtx] = makeCanvas(256, 1024);

  // Dark polyimide substrate
  flexCtx.fillStyle = '#151922';
  flexCtx.fillRect(0, 0, 256, 1024);
  flexEmCtx.fillStyle = '#000000';
  flexEmCtx.fillRect(0, 0, 256, 1024);

  // Outer matte protective border
  flexCtx.strokeStyle = '#263244';
  flexCtx.lineWidth = 8;
  flexCtx.strokeRect(10, 10, 236, 1004);

  // Dual side conductive busbars
  flexCtx.fillStyle = '#8b9bb0';
  flexCtx.fillRect(28, 36, 14, 948);
  flexCtx.fillRect(214, 36, 14, 948);

  // Subtle cyan edge trace lines
  flexCtx.fillStyle = '#0ea5e9';
  flexCtx.fillRect(48, 36, 5, 948);
  flexCtx.fillRect(203, 36, 5, 948);

  flexEmCtx.fillStyle = '#085f8a';
  flexEmCtx.fillRect(48, 36, 5, 948);
  flexEmCtx.fillRect(203, 36, 5, 948);

  // Segmented carbon resistive ladder pads across the sensor length
  for (let y = 60; y < 940; y += 26) {
    // Carbon resistive block
    flexCtx.fillStyle = '#1d2430';
    flexCtx.fillRect(62, y, 132, 16);

    // Metallic interdigitated tooth
    flexCtx.fillStyle = '#60738b';
    flexCtx.fillRect(62, y + 5, 48, 5);
    flexCtx.fillRect(146, y + 5, 48, 5);

    // Precision cyan calibration ticks at joint zones
    const isJointZone = (y > 220 && y < 320) || (y > 510 && y < 610) || (y > 760 && y < 850);
    if (isJointZone) {
      flexCtx.fillStyle = '#38bdf8';
      flexCtx.fillRect(114, y + 4, 28, 7);
      flexEmCtx.fillStyle = '#22d3ee';
      flexEmCtx.fillRect(114, y + 4, 28, 7);
    } else {
      flexCtx.fillStyle = '#0c4a6e';
      flexCtx.fillRect(118, y + 5, 20, 4);
      flexEmCtx.fillStyle = '#073652';
      flexEmCtx.fillRect(118, y + 5, 20, 4);
    }
  }

  // Gold solder pads at proximal base (y ~ 965..1005)
  flexCtx.fillStyle = '#d4a348';
  flexCtx.fillRect(54, 960, 44, 44);
  flexCtx.fillRect(158, 960, 44, 44);
  flexCtx.fillStyle = '#11161d';
  flexCtx.beginPath();
  flexCtx.arc(76, 982, 8, 0, Math.PI * 2);
  flexCtx.arc(180, 982, 8, 0, Math.PI * 2);
  flexCtx.fill();

  const flexSensorMap = configureTexture(flexCanvas, true, 1, 1, aniso);
  const flexSensorEmissiveMap = configureTexture(flexEmCanvas, true, 1, 1, aniso);
  flexSensorMap.wrapS = THREE.ClampToEdgeWrapping;
  flexSensorMap.wrapT = THREE.ClampToEdgeWrapping;
  flexSensorEmissiveMap.wrapS = THREE.ClampToEdgeWrapping;
  flexSensorEmissiveMap.wrapT = THREE.ClampToEdgeWrapping;

  // 4. ESP32 PCB Solder Mask, Traces & Silkscreen Texture
  const [pcbCanvas, pcbCtx] = makeCanvas(512, 1024);
  pcbCtx.fillStyle = '#0e1520'; // Deep matte engineering black-blue solder mask
  pcbCtx.fillRect(0, 0, 512, 1024);

  // Subtle copper traces beneath solder mask
  pcbCtx.strokeStyle = '#18283b';
  pcbCtx.lineWidth = 4;
  for (let i = 0; i < 18; i++) {
    const y = 140 + i * 44;
    pcbCtx.beginPath();
    pcbCtx.moveTo(46, y);
    pcbCtx.lineTo(130, y);
    pcbCtx.lineTo(175, y + 18);
    pcbCtx.lineTo(220, y + 18);
    pcbCtx.stroke();

    pcbCtx.beginPath();
    pcbCtx.moveTo(466, y);
    pcbCtx.lineTo(382, y);
    pcbCtx.lineTo(337, y + 18);
    pcbCtx.lineTo(292, y + 18);
    pcbCtx.stroke();
  }

  // Gold ENIG pads along left & right GPIO rails
  for (let i = 0; i < 16; i++) {
    const y = 136 + i * 48;
    // Left pad
    pcbCtx.fillStyle = '#d4a64a';
    pcbCtx.beginPath();
    pcbCtx.arc(42, y, 13, 0, Math.PI * 2);
    pcbCtx.fill();
    pcbCtx.fillStyle = '#080c12';
    pcbCtx.beginPath();
    pcbCtx.arc(42, y, 6, 0, Math.PI * 2);
    pcbCtx.fill();

    // Right pad
    pcbCtx.fillStyle = '#d4a64a';
    pcbCtx.beginPath();
    pcbCtx.arc(470, y, 13, 0, Math.PI * 2);
    pcbCtx.fill();
    pcbCtx.fillStyle = '#080c12';
    pcbCtx.beginPath();
    pcbCtx.arc(470, y, 6, 0, Math.PI * 2);
    pcbCtx.fill();
  }

  // Crisp white silkscreen labels
  pcbCtx.fillStyle = '#cbd5e1';
  pcbCtx.font = 'bold 16px monospace';
  const leftLabels = ['3V3', 'EN', 'VP', 'VN', 'G34', 'G35', 'G32', 'G33', 'G25', 'G26', 'G27', 'G14', 'G12', 'GND', 'G13', 'VIN'];
  const rightLabels = ['GND', 'G23', 'G22', 'TX0', 'RX0', 'G21', 'G19', 'G18', 'G05', 'G17', 'G16', 'G04', 'G00', 'G02', 'G15', '3V3'];
  leftLabels.forEach((lbl, idx) => {
    pcbCtx.fillText(lbl, 64, 142 + idx * 48);
  });
  rightLabels.forEach((lbl, idx) => {
    pcbCtx.fillText(lbl, 405, 142 + idx * 48);
  });

  // Board branding silkscreen
  pcbCtx.fillStyle = '#38bdf8';
  pcbCtx.font = 'bold 20px sans-serif';
  pcbCtx.fillText('ESP32-DEV', 194, 595);
  pcbCtx.fillStyle = '#94a3b8';
  pcbCtx.font = '14px monospace';
  pcbCtx.fillText('INCLUSIVELEARN REV-B', 162, 622);

  // PCB antenna meander lines at top (y = 20..95)
  pcbCtx.strokeStyle = '#d4a64a';
  pcbCtx.lineWidth = 7;
  pcbCtx.beginPath();
  pcbCtx.moveTo(150, 95);
  pcbCtx.lineTo(150, 35);
  pcbCtx.lineTo(195, 35);
  pcbCtx.lineTo(195, 80);
  pcbCtx.lineTo(240, 80);
  pcbCtx.lineTo(240, 35);
  pcbCtx.lineTo(285, 35);
  pcbCtx.lineTo(285, 80);
  pcbCtx.lineTo(330, 80);
  pcbCtx.lineTo(330, 35);
  pcbCtx.lineTo(365, 35);
  pcbCtx.stroke();

  const pcbMap = configureTexture(pcbCanvas, true, 1, 1, aniso);
  pcbMap.wrapS = THREE.ClampToEdgeWrapping;
  pcbMap.wrapT = THREE.ClampToEdgeWrapping;

  // 5. ESP-WROOM-32 Brushed RF Shield Label
  const [rfCanvas, rfCtx] = makeCanvas(512, 512);
  const grad = rfCtx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#9ba4b0');
  grad.addColorStop(0.5, '#b8c0cb');
  grad.addColorStop(1, '#87919e');
  rfCtx.fillStyle = grad;
  rfCtx.fillRect(0, 0, 512, 512);

  // Fine brushed metal horizontal grain
  for (let y = 0; y < 512; y += 2) {
    rfCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    rfCtx.fillRect(0, y, 512, 1);
  }
  rfCtx.strokeStyle = '#475569';
  rfCtx.lineWidth = 10;
  rfCtx.strokeRect(18, 18, 476, 476);

  rfCtx.fillStyle = '#1e293b';
  rfCtx.font = 'bold 42px sans-serif';
  rfCtx.fillText('ESP-WROOM-32', 88, 195);
  rfCtx.font = '24px monospace';
  rfCtx.fillStyle = '#334155';
  rfCtx.fillText('Wi-Fi + BLE 5.0 MCU', 112, 248);
  rfCtx.fillText('240MHz Dual Core', 124, 286);
  rfCtx.fillStyle = '#0284c7';
  rfCtx.fillRect(88, 330, 336, 6);
  rfCtx.fillStyle = '#1e293b';
  rfCtx.font = 'bold 20px monospace';
  rfCtx.fillText('ISL-NODE // ADCx5', 142, 378);

  const rfShieldMap = configureTexture(rfCanvas, true, 1, 1, aniso);

  // 6. Li-Po Battery Label Texture
  const [batCanvas, batCtx] = makeCanvas(512, 256);
  batCtx.fillStyle = '#b9c0c9';
  batCtx.fillRect(0, 0, 512, 256);
  batCtx.fillStyle = '#111827';
  batCtx.fillRect(24, 24, 464, 208);
  batCtx.fillStyle = '#0ea5e9';
  batCtx.fillRect(24, 24, 464, 14);
  batCtx.fillStyle = '#e2e8f0';
  batCtx.font = 'bold 34px sans-serif';
  batCtx.fillText('Li-Polymer 3.7V', 50, 102);
  batCtx.fillStyle = '#38bdf8';
  batCtx.font = 'bold 28px monospace';
  batCtx.fillText('1200 mAh · 4.44 Wh', 50, 148);
  batCtx.fillStyle = '#94a3b8';
  batCtx.font = '18px monospace';
  batCtx.fillText('+V_BAT  |  PCM PROTECTED', 50, 194);
  const batteryLabelMap = configureTexture(batCanvas, true, 1, 1, aniso);

  // 7. Perforated Acoustic Speaker Grille Texture
  const [spkCanvas, spkCtx] = makeCanvas(512, 512);
  spkCtx.fillStyle = '#171a21';
  spkCtx.fillRect(0, 0, 512, 512);
  // Radial speaker hole matrix
  for (let y = 24; y < 490; y += 22) {
    for (let x = 24; x < 490; x += 22) {
      const dx = x - 256;
      const dy = y - 256;
      if (dx * dx + dy * dy < 215 * 215) {
        spkCtx.fillStyle = '#05070a';
        spkCtx.beginPath();
        spkCtx.arc(x, y, 6.5, 0, Math.PI * 2);
        spkCtx.fill();
        spkCtx.strokeStyle = '#2d3748';
        spkCtx.lineWidth = 1.2;
        spkCtx.stroke();
      }
    }
  }
  const speakerGrilleMap = configureTexture(spkCanvas, true, 1, 1, aniso);

  return {
    fabricMap,
    fabricBumpMap,
    fabricRoughnessMap,
    gripBumpMap,
    flexSensorMap,
    flexSensorEmissiveMap,
    pcbMap,
    rfShieldMap,
    batteryLabelMap,
    speakerGrilleMap,
    dispose: () => {
      fabricMap.dispose();
      fabricBumpMap.dispose();
      fabricRoughnessMap.dispose();
      gripBumpMap.dispose();
      flexSensorMap.dispose();
      flexSensorEmissiveMap.dispose();
      pcbMap.dispose();
      rfShieldMap.dispose();
      batteryLabelMap.dispose();
      speakerGrilleMap.dispose();
    },
  };
}
