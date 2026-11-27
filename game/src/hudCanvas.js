// Hi-DPI 2D aviation HUD: airspeed/altitude tapes, heading compass, lit instrument pod, coastal radar & ATC strip.
import * as THREE from 'three';
import { RUNWAYS, sampleTerrainHeight } from './terrainWorld.js';
import { computeMasterWarnings } from './systems.js';
import { formatClock } from './missions.js';

let radarTerrainCanvas = null;

function buildRadarTerrainCache() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const worldSpan = 3600;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const wx = ((px / size) - 0.5) * worldSpan;
      const wz = ((py / size) - 0.5) * worldSpan;
      const h = sampleTerrainHeight(wx, wz);
      const idx = (py * size + px) * 4;
      if (h < 0) {
        img.data[idx] = 10;
        img.data[idx + 1] = 28;
        img.data[idx + 2] = 40;
      } else if (h < 90) {
        img.data[idx] = 28 + Math.round(h * 0.45);
        img.data[idx + 1] = 74 + Math.round(h * 0.42);
        img.data[idx + 2] = 56 + Math.round(h * 0.25);
      } else {
        const s = Math.min(255, 85 + Math.round((h - 90) * 0.65));
        img.data[idx] = s;
        img.data[idx + 1] = Math.min(255, s + 8);
        img.data[idx + 2] = Math.min(255, s + 14);
      }
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function renderAviationHud(ctx, width, height, state, missionRuntime, camera, cameraMode, showOverlay) {
  ctx.clearRect(0, 0, width, height);
  if (showOverlay) return;

  if (!radarTerrainCanvas) {
    radarTerrainCanvas = buildRadarTerrainCache();
  }

  const isCockpit = cameraMode === 'cockpit';

  // 1. 3D-projected waypoint bracket for next ring / drop zone / runway
  drawWorldWaypoints(ctx, width, height, state, missionRuntime, camera);

  // 2. Top-left compact Mission / Sortie header card
  drawMissionHeaderCard(ctx, state, missionRuntime);

  // 3. Top-center Heading Compass Tape
  drawHeadingCompassTape(ctx, width, state, missionRuntime);

  // 4. Left Airspeed & Right Altitude / VSI Tapes (framed inside panoramic glass in cockpit mode!)
  drawSpeedAltitudeTapes(ctx, width, height, state, isCockpit);

  // 5. Bottom-left Lit Instrument Pod + Bottom-right Coastal Terrain Radar (Chase view only)
  if (!isCockpit) {
    drawInstrumentPodAndRadar(ctx, width, height, state, missionRuntime);
  }

  // 6. Active Master Warning Pill (if any critical alert)
  const warnings = computeMasterWarnings(state);
  if (warnings.length > 0 && !isCockpit) {
    const w0 = warnings[0];
    const bw = 186;
    const bx = width / 2 - bw / 2;
    const by = 88;
    ctx.fillStyle = w0.level === 'crit' ? 'rgba(196, 46, 36, 0.88)' : 'rgba(208, 134, 34, 0.86)';
    ctx.fillRect(bx, by, bw, 26);
    ctx.strokeStyle = '#fff0d6';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`▲ ${w0.code} CAUTION ▲`, width / 2, by + 17);
  }

  // 7. ATC Radio Strip (anchored cleanly at bottom in every view — never blocks cockpit sky/windscreen!)
  if (missionRuntime && missionRuntime.radioText) {
    const rw = Math.min(590, width - 540);
    const rx = width / 2 - rw / 2;
    const ry = isCockpit ? height - 34 : height - 42;
    ctx.fillStyle = 'rgba(11, 18, 25, 0.82)';
    ctx.fillRect(rx, ry, rw, 26);
    ctx.strokeStyle = 'rgba(242, 180, 90, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, ry, rw, 26);
    ctx.fillStyle = '#f2b45a';
    ctx.fillRect(rx, ry, 4, 26);

    ctx.fillStyle = '#f0eadc';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(missionRuntime.radioText, rx + 12, ry + 17, rw - 20);
  }
}

function drawMissionHeaderCard(ctx, state, rt) {
  const x = 18;
  const y = 14;
  const w = 304;
  const h = 84;
  ctx.fillStyle = 'rgba(12, 19, 27, 0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(220, 202, 165, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#f2b45a';
  ctx.fillRect(x, y, w, 2.5);

  ctx.fillStyle = '#f2ece0';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${rt.mission.number} // ${rt.mission.title}`, x + 12, y + 21);

  ctx.fillStyle = '#8fa4b8';
  ctx.font = '10px monospace';
  ctx.fillText('OBJECTIVE', x + 12, y + 39);
  ctx.fillText('TIME', x + 124, y + 39);
  ctx.fillText('SCORE', x + 200, y + 39);

  ctx.fillStyle = '#ffd180';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(rt.objectiveShort, x + 12, y + 56);
  ctx.fillStyle = '#f2ece0';
  ctx.fillText(formatClock(rt.elapsedSec), x + 124, y + 56);
  ctx.fillText(rt.score.toLocaleString(), x + 200, y + 56);

  if (rt.nextWaypoint) {
    const distM = Math.round(
      Math.hypot(state.position.x - rt.nextWaypoint.x, state.position.z - rt.nextWaypoint.z)
    );
    const wDir = String(rt.weather.windDirDeg).padStart(3, '0');
    ctx.fillStyle = '#8ce5c3';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`▸ ${rt.nextWaypoint.label} · ${distM}M`, x + 12, y + 74);
    ctx.fillStyle = '#d4e2ed';
    ctx.textAlign = 'right';
    ctx.fillText(`WND ${wDir}° ${rt.weather.windKt}KT`, x + w - 10, y + 74);
  }
}

export function drawHeadingCompassTape(ctx, width, state, rt) {
  const cx = width / 2;
  const tapeW = 248;
  const y = 14;

  ctx.fillStyle = 'rgba(12, 19, 27, 0.72)';
  ctx.fillRect(cx - tapeW / 2, y, tapeW, 30);
  ctx.strokeStyle = 'rgba(220, 202, 165, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - tapeW / 2, y, tapeW, 30);

  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - tapeW / 2, y, tapeW, 30);
  ctx.clip();

  const pxPerDeg = 4.2;
  const hdg = state.headingDeg;
  const cardinals = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };

  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  for (let d = -45; d <= 45; d += 5) {
    const tickDeg = Math.round((hdg + d) / 5) * 5;
    const diff = tickDeg - hdg;
    const tx = cx + diff * pxPerDeg;
    const normDeg = ((tickDeg % 360) + 360) % 360;
    const major = normDeg % 15 === 0;

    ctx.strokeStyle = major ? '#e8dfd0' : 'rgba(180, 198, 212, 0.45)';
    ctx.lineWidth = major ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(tx, y + 29);
    ctx.lineTo(tx, y + (major ? 19 : 23));
    ctx.stroke();

    if (normDeg % 30 === 0) {
      ctx.fillStyle = cardinals[normDeg] ? '#f2b45a' : '#dbe3ea';
      ctx.fillText(cardinals[normDeg] || String(normDeg).padStart(3, '0'), tx, y + 15);
    }
  }

  // Waypoint heading bug diamond
  if (rt && rt.nextWaypoint) {
    const dx = rt.nextWaypoint.x - state.position.x;
    const dz = rt.nextWaypoint.z - state.position.z;
    const wpDeg = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
    let rel = wpDeg - hdg;
    if (rel > 180) rel -= 360;
    if (rel < -180) rel += 360;
    const bx = Math.max(cx - tapeW / 2 + 8, Math.min(cx + tapeW / 2 - 8, cx + rel * pxPerDeg));
    ctx.fillStyle = '#ff9d3b';
    ctx.beginPath();
    ctx.moveTo(bx, y + 27);
    ctx.lineTo(bx - 6, y + 20);
    ctx.lineTo(bx, y + 13);
    ctx.lineTo(bx + 6, y + 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Digital heading readout box beneath tape
  ctx.fillStyle = 'rgba(11, 17, 24, 0.9)';
  ctx.fillRect(cx - 52, y + 34, 104, 28);
  ctx.strokeStyle = 'rgba(242, 180, 90, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(cx - 52, y + 34, 104, 28);
  ctx.fillStyle = '#99aebf';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HDG', cx - 42, y + 52);
  ctx.fillStyle = '#fff5e0';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${String(Math.round(hdg)).padStart(3, '0')}°`, cx + 44, y + 54);
}

export function drawSpeedAltitudeTapes(ctx, width, height, state, isCockpit = false) {
  const cy = isCockpit ? height * 0.34 : height * 0.46;
  const tapeH = isCockpit ? 204 : 264;
  const topY = cy - tapeH / 2;
  const edgePad = isCockpit ? 136 : 96;

  // --- LEFT: CRISP AIRSPEED TAPE (KT) WITH FEATHERED CONTRAST BACKING ---
  {
    const lx = edgePad;
    const lBack = ctx.createLinearGradient(lx - 68, 0, lx + 16, 0);
    lBack.addColorStop(0, 'rgba(8, 15, 24, 0.0)');
    lBack.addColorStop(0.35, 'rgba(8, 15, 24, 0.42)');
    lBack.addColorStop(0.88, 'rgba(8, 15, 24, 0.42)');
    lBack.addColorStop(1, 'rgba(8, 15, 24, 0.0)');
    ctx.fillStyle = lBack;
    ctx.fillRect(lx - 68, topY - 24, 84, tapeH + 54);

    ctx.strokeStyle = 'rgba(116, 232, 180, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lx + 6, topY);
    ctx.lineTo(lx + 6, topY + tapeH);
    ctx.stroke();

    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#f2f6fa';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SPD · KT', lx - 14, topY - 10);

    ctx.save();
    ctx.beginPath();
    ctx.rect(lx - 52, topY, 62, tapeH);
    ctx.clip();

    const pxPerKt = 3.2;
    const spd = state.airspeedKt;
    const minK = Math.floor((spd - 45) / 10) * 10;
    const maxK = Math.ceil((spd + 45) / 10) * 10;
    ctx.textAlign = 'right';
    for (let k = Math.max(0, minK); k <= maxK; k += 10) {
      const ty = cy - (k - spd) * pxPerKt;
      const major = k % 20 === 0;
      ctx.strokeStyle = major ? '#ffffff' : 'rgba(220, 234, 245, 0.65)';
      ctx.lineWidth = major ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(lx + 6, ty);
      ctx.lineTo(lx - (major ? 7 : 2), ty);
      ctx.stroke();
      if (major && Math.abs(ty - cy) > 25) {
        ctx.fillStyle = k <= state.airframe.stallKt ? '#ff7259' : '#f4f7fa';
        ctx.font = 'bold 11.5px monospace';
        ctx.fillText(String(k), lx - 11, ty + 4);
      }
    }
    ctx.restore();
    ctx.shadowBlur = 0;

    // Pointer digital readout box
    ctx.fillStyle = 'rgba(10, 16, 23, 0.94)';
    ctx.beginPath();
    ctx.moveTo(lx - 80, cy - 19);
    ctx.lineTo(lx - 8, cy - 19);
    ctx.lineTo(lx + 4, cy);
    ctx.lineTo(lx - 8, cy + 19);
    ctx.lineTo(lx - 80, cy + 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = state.stallWarning ? '#ff4f3d' : '#f2b45a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(spd)), lx - 12, cy + 7);

    // Sub-readout: Throttle & G-Load
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#e2edf5';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`THR ${Math.round(state.throttle * 100)}%   ${state.gLoad.toFixed(1)}G`, lx - 76, topY + tapeH + 22);
    ctx.shadowBlur = 0;
  }

  // --- RIGHT: CRISP ALTITUDE TAPE (FT) + VSI + AGL WITH FEATHERED CONTRAST BACKING ---
  {
    const rx = width - edgePad;
    const rBack = ctx.createLinearGradient(rx - 16, 0, rx + 72, 0);
    rBack.addColorStop(0, 'rgba(8, 15, 24, 0.0)');
    rBack.addColorStop(0.14, 'rgba(8, 15, 24, 0.42)');
    rBack.addColorStop(0.68, 'rgba(8, 15, 24, 0.42)');
    rBack.addColorStop(1, 'rgba(8, 15, 24, 0.0)');
    ctx.fillStyle = rBack;
    ctx.fillRect(rx - 16, topY - 24, 88, tapeH + 70);

    ctx.strokeStyle = 'rgba(116, 232, 180, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rx - 6, topY);
    ctx.lineTo(rx - 6, topY + tapeH);
    ctx.stroke();

    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#f2f6fa';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ALT · FT', rx + 16, topY - 10);

    ctx.save();
    ctx.beginPath();
    ctx.rect(rx - 10, topY, 64, tapeH);
    ctx.clip();

    const pxPerFt = 0.34;
    const alt = state.altitudeFt;
    const minA = Math.floor((alt - 420) / 100) * 100;
    const maxA = Math.ceil((alt + 420) / 100) * 100;
    ctx.textAlign = 'left';
    for (let a = Math.max(0, minA); a <= maxA; a += 100) {
      const ty = cy - (a - alt) * pxPerFt;
      const major = a % 200 === 0;
      ctx.strokeStyle = major ? '#ffffff' : 'rgba(220, 234, 245, 0.65)';
      ctx.lineWidth = major ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(rx - 6, ty);
      ctx.lineTo(rx + (major ? 7 : 2), ty);
      ctx.stroke();
      if (major && Math.abs(ty - cy) > 25) {
        ctx.fillStyle = '#f4f7fa';
        ctx.font = 'bold 11.5px monospace';
        ctx.fillText(String(a), rx + 11, ty + 4);
      }
    }
    ctx.restore();
    ctx.shadowBlur = 0;

    // Pointer digital readout box
    ctx.fillStyle = 'rgba(10, 16, 23, 0.94)';
    ctx.beginPath();
    ctx.moveTo(rx + 80, cy - 19);
    ctx.lineTo(rx + 8, cy - 19);
    ctx.lineTo(rx - 4, cy);
    ctx.lineTo(rx + 8, cy + 19);
    ctx.lineTo(rx + 80, cy + 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2b45a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(Math.round(alt)), rx + 12, cy + 7);

    // Sub-readout: VSI & AGL
    const vsiSign = state.vsiFpm >= 0 ? '+' : '';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#e2edf5';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`VSI ${vsiSign}${Math.round(state.vsiFpm)} FPM`, rx + 76, topY + tapeH + 22);
    ctx.fillStyle = '#9cf5cf';
    ctx.fillText(`AGL ${Math.round(state.aglFt)} FT`, rx + 76, topY + tapeH + 38);
    ctx.shadowBlur = 0;
  }
}

export function drawInstrumentPodAndRadar(ctx, width, height, state, rt) {
  // --- BOTTOM-LEFT: TACTILE LIT INSTRUMENT POD (Attitude + THR/FUEL/HULL/CHT + GEAR/FLAPS) ---
  {
    const px = 18;
    const pw = 312;
    const ph = 132;
    const py = height - ph - 16;

    ctx.fillStyle = 'rgba(12, 19, 27, 0.86)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(220, 202, 165, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#f2b45a';
    ctx.fillRect(px, py, pw, 2.5);

    // Shaded Recessed 3D-Beveled Attitude Gyroscope on left of pod
    const cx = px + 58;
    const cy = py + 68;
    const r = 46;

    // Outer metallic bezel + brass corner screws
    const bezelGrd = ctx.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, r + 7);
    bezelGrd.addColorStop(0, '#5a6672');
    bezelGrd.addColorStop(0.75, '#252d36');
    bezelGrd.addColorStop(1, '#10151b');
    ctx.fillStyle = bezelGrd;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.fillStyle = '#7d6f56';
      ctx.beginPath();
      ctx.arc(cx + sx * 39, cy + sy * 39, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-state.roll);
    const pitchPx = state.pitch * 68;

    const skyGrd = ctx.createLinearGradient(0, -r, 0, pitchPx);
    skyGrd.addColorStop(0, '#174878');
    skyGrd.addColorStop(1, '#589ad0');
    ctx.fillStyle = skyGrd;
    ctx.fillRect(-r * 1.6, -r * 1.8, r * 3.2, r * 1.8 + pitchPx);

    const earthGrd = ctx.createLinearGradient(0, pitchPx, 0, r * 1.6);
    earthGrd.addColorStop(0, '#a66838');
    earthGrd.addColorStop(1, '#442612');
    ctx.fillStyle = earthGrd;
    ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.8);

    // Horizon + pitch ladder ticks
    ctx.strokeStyle = '#fff5df';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r, pitchPx);
    ctx.lineTo(r, pitchPx);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (const deg of [-20, -10, 10, 20]) {
      const ly = pitchPx - (deg * Math.PI / 180) * 68;
      const lw = Math.abs(deg) === 20 ? 14 : 9;
      ctx.beginPath();
      ctx.moveTo(-lw, ly);
      ctx.lineTo(lw, ly);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed inner shadow + diagonal curved glass specular highlight
    const innerShadow = ctx.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
    innerShadow.addColorStop(0, 'rgba(0,0,0,0)');
    innerShadow.addColorStop(1, 'rgba(4,8,12,0.68)');
    ctx.fillStyle = innerShadow;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    const glassSheen = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r * 0.4);
    glassSheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    glassSheen.addColorStop(0.45, 'rgba(255,255,255,0.03)');
    glassSheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glassSheen;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
    ctx.fill();

    // Bank-angle arc ticks & lubber triangle
    ctx.strokeStyle = 'rgba(242, 232, 210, 0.78)';
    ctx.lineWidth = 1.3;
    for (const bDeg of [-45, -30, -15, 0, 15, 30, 45]) {
      const a = -Math.PI / 2 + (bDeg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
      ctx.stroke();
    }
    ctx.fillStyle = '#ff9c33';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 7);
    ctx.lineTo(cx - 4, cy - r + 13);
    ctx.lineTo(cx + 4, cy - r + 13);
    ctx.closePath();
    ctx.fill();

    // Fixed orange aircraft reference wings + center pip
    ctx.strokeStyle = '#ff9c33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx - 6, cy + 5);
    ctx.moveTo(cx + 22, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.stroke();
    ctx.fillStyle = '#ff9c33';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Scale header ticks (0 · 50 · 100) above LED bar gauges for instant analog-digital readability
    ctx.fillStyle = '#7e93a6';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('0', px + 150, py + 15);
    ctx.textAlign = 'center';
    ctx.fillText('50', px + 206, py + 15);
    ctx.textAlign = 'right';
    ctx.fillText('100', px + 262, py + 15);

    // Segmented LED bar gauges (THR / FUEL / HULL / CHT)
    const rows = [
      { k: 'THR', v: state.throttle * 100, c: '#5dc2f2' },
      { k: 'FUEL', v: state.fuelPct, c: state.fuelPct < 24 ? '#ff5c38' : '#4ee09c' },
      { k: 'HULL', v: state.hullPct, c: state.hullPct < 65 ? '#f2b45a' : '#4ee09c' },
      { k: 'CHT', v: state.chtPct, c: state.chtPct > 82 ? '#ff5c38' : '#f2b45a' },
    ];
    rows.forEach((row, idx) => {
      const ry = py + 23 + idx * 19;
      ctx.fillStyle = '#9db0c0';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(row.k, px + 116, ry + 8);

      const segs = 12;
      const lit = Math.round((row.v / 100) * segs);
      for (let s = 0; s < segs; s++) {
        ctx.fillStyle = s < lit ? row.c : '#1f2b37';
        ctx.fillRect(px + 150 + s * 9.5, ry, 7, 10);
      }

      ctx.fillStyle = '#f2ece0';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(row.v)}%`, px + pw - 10, ry + 8);
    });

    // Bottom status pills inside pod: GEAR / FLAPS / BOOST [X]
    const pills = [
      { text: state.gearDown ? 'GEAR DN' : 'GEAR UP', on: state.gearDown, col: '#4ee09c' },
      { text: `FLP ${state.flaps * 15}°`, on: state.flaps > 0, col: '#f2b45a' },
      { text: state.brakes ? 'BRK ON' : 'BOOST [X]', on: state.brakes || state.boostActive, col: state.boostActive ? '#ff7c36' : '#ff6a4d' },
    ];
    pills.forEach((p, idx) => {
      const bx = px + 116 + idx * 63;
      const by = py + 102;
      ctx.fillStyle = p.on ? 'rgba(242, 180, 90, 0.22)' : 'rgba(22, 32, 42, 0.9)';
      ctx.fillRect(bx, by, 59, 20);
      ctx.strokeStyle = p.on ? p.col : '#384858';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 59, 20);
      ctx.fillStyle = p.on ? p.col : '#98aab9';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, bx + 29.5, by + 13);
    });
  }

  // --- BOTTOM-RIGHT: LIVE COASTAL ARCHIPELAGO TERRAIN RADAR ---
  {
    const r = 68;
    const cx = width - r - 20;
    const cy = height - r - 22;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Rotate terrain map heading-up around aircraft
    const worldSpan = 3600;
    const radarRangeM = 1350;
    const scale = r / radarRangeM;
    const imgScale = (worldSpan / 256) * scale;

    ctx.fillStyle = '#081824';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-state.headingDeg * Math.PI) / 180);
    ctx.drawImage(
      radarTerrainCanvas,
      (-worldSpan * 0.5 - state.position.x) * scale,
      (-worldSpan * 0.5 - state.position.z) * scale,
      256 * imgScale,
      256 * imgScale
    );

    // Draw runways on radar
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2.6;
    for (const rwy of RUNWAYS) {
      const rx0 = (rwy.x - state.position.x) * scale;
      const rz0 = (rwy.z - state.position.z) * scale;
      ctx.beginPath();
      ctx.moveTo(rx0, rz0 - rwy.length * 0.5 * scale);
      ctx.lineTo(rx0, rz0 + rwy.length * 0.5 * scale);
      ctx.stroke();
    }

    // Draw active waypoint / rings / drops + dashed route vector on radar
    if (rt && rt.nextWaypoint) {
      const wx = (rt.nextWaypoint.x - state.position.x) * scale;
      const wz = (rt.nextWaypoint.z - state.position.z) * scale;
      ctx.strokeStyle = 'rgba(255, 190, 77, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(wx, wz);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffbe4d';
      ctx.beginPath();
      ctx.arc(wx, wz, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp Tactical Radar Graticule: range rings, crosshairs, compass sweep & north badge
    ctx.strokeStyle = 'rgba(120, 232, 185, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
    ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Forward heading radar cone wedge
    const coneGrd = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    coneGrd.addColorStop(0, 'rgba(110, 245, 186, 0.24)');
    coneGrd.addColorStop(1, 'rgba(110, 245, 186, 0.02)');
    ctx.fillStyle = coneGrd;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI * 0.65, -Math.PI * 0.35);
    ctx.closePath();
    ctx.fill();

    // Own aircraft chevron at center
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx - 5.5, cy + 5);
    ctx.lineTo(cx, cy + 2);
    ctx.lineTo(cx + 5.5, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outer metallic bezel + bright orange N cardinal tag
    ctx.strokeStyle = 'rgba(235, 215, 175, 0.62)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const nAng = -Math.PI / 2 - (state.headingDeg * Math.PI) / 180;
    const nx = cx + Math.cos(nAng) * (r - 2);
    const ny = cy + Math.sin(nAng) * (r - 2);
    ctx.fillStyle = '#e86a2c';
    ctx.fillRect(nx - 7, ny - 7, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', nx, ny + 3.5);

    ctx.fillStyle = '#c8d6e2';
    ctx.font = 'bold 9.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FJORD RADAR // 1.4 KM', cx, height - 7);
  }
}

export function drawWorldWaypoints(ctx, width, height, state, rt, camera) {
  if (!rt || !rt.nextWaypoint) return;
  const wp = rt.nextWaypoint;
  const v = new THREE.Vector3(wp.x, wp.y, wp.z).project(camera);
  if (v.z > 1) return; // behind camera

  const sx = (v.x * 0.5 + 0.5) * width;
  const sy = (-v.y * 0.5 + 0.5) * height;
  if (sx < 60 || sx > width - 60 || sy < 60 || sy > height - 80) return;

  const distM = Math.round(Math.hypot(state.position.x - wp.x, state.position.z - wp.z));
  // Subtle crisp diamond reticle with clean label positioned ABOVE ring perimeter (never blocks runway sightline!)
  ctx.strokeStyle = wp.kind === 'runway' ? '#6dffb3' : '#ffd166';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 8);
  ctx.lineTo(sx + 8, sy);
  ctx.lineTo(sx, sy + 8);
  ctx.lineTo(sx - 8, sy);
  ctx.closePath();
  ctx.stroke();

  if (wp.kind === 'drop' || wp.kind === 'fire') {
    const tag = `${wp.label} · ${distM}M`;
    ctx.font = 'bold 10.5px monospace';
    const tw = ctx.measureText(tag).width + 12;
    const ly = sy - 54;
    ctx.fillStyle = 'rgba(11, 18, 25, 0.72)';
    ctx.fillRect(sx - tw / 2, ly - 13, tw, 17);
    ctx.fillStyle = '#ffd584';
    ctx.textAlign = 'center';
    ctx.fillText(tag, sx, ly);
  }
}
