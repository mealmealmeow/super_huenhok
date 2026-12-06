/**
 * =========================================================================
 * 《超級勸學》精裝手繪水墨風格 Canvas 2D 渲染器（鏡頭、背景、角色、粒子）
 * =========================================================================
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewWidth = 680;
let viewHeight = 380;
let renderScale = 1.6;

function spawnParticles(x, y, color, count = 12, speed = 160, gravity = 380, size = 5) {
  if (!game) return;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.35 + Math.random() * 0.85) * speed;
    game.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8,
      color,
      size: size * (0.65 + Math.random() * 0.7),
      gravity
    });
  }
}

function addFloatText(x, y, text, color = '#1C1917', duration = 2.2, big = false) {
  if (!game) return;
  const dup = game.floatTexts.find(ft => ft.text === text && ft.life > duration * 0.65);
  if (dup) return;
  game.floatTexts.push({ x, y, text, color, life: duration, maxLife: duration, big });
}

function resizeCanvas() {
  const wrapper = document.getElementById('canvasWrapper');
  if (!wrapper || wrapper.clientWidth === 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = wrapper.clientWidth;
  const cssH = wrapper.clientHeight;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);

  // MacBook / 桌面大幅拉近鏡頭：垂直視野約 395px；窄手機保持至少 440px 水平視野
  const targetWorldH = 395;
  const scaleByHeight = cssH / targetWorldH;
  const maxScaleForWidth = cssW / 440;
  renderScale = Math.min(scaleByHeight, maxScaleForWidth);
  renderScale = Math.max(0.85, renderScale);

  viewWidth = cssW / renderScale;
  viewHeight = cssH / renderScale;
}

function renderGame() {
  if (!game) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cols = game.mapCols || 156;
  ctx.save();
  ctx.scale(dpr * renderScale, dpr * renderScale);

  const p = game.player;
  // 平滑橫向＋縱向動態追蹤鏡頭
  const targetCamX = p.x + p.facing * 56 - viewWidth * 0.43;
  const maxCamX = Math.max(0, cols * TILE - viewWidth);
  game.cameraX += (Math.max(0, Math.min(maxCamX, targetCamX)) - game.cameraX) * 0.12;

  const idealRestCamY = GROUND_Y + 68 - viewHeight;
  const playerFocusCamY = p.y - viewHeight * 0.56;
  const desiredCamY = Math.min(idealRestCamY, Math.max(40, playerFocusCamY));
  game.cameraY += (desiredCamY - game.cameraY) * 0.1;

  const shakeX = game.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
  const shakeY = game.shakeTimer > 0 ? (Math.random() - 0.5) * 7 : 0;

  // 1. 精裝水墨雲海、遠山寶塔、竹林視差背景
  drawDeluxeInkBackdrop(game.cameraX, viewWidth, viewHeight);

  ctx.save();
  ctx.translate(-Math.floor(game.cameraX) + shakeX, -Math.floor(game.cameraY) + shakeY);

  // 2. 漂浮花瓣與金粉微粒（中景層）
  if (game.ambientPetals) {
    for (const ap of game.ambientPetals) {
      if (ap.x < game.cameraX - 40 || ap.x > game.cameraX + viewWidth + 40) continue;
      ctx.fillStyle = ap.tint;
      ctx.beginPath();
      ctx.ellipse(ap.x, ap.y, ap.size, ap.size * 0.55, game.time + ap.phase, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. 關卡專屬遠中景（如烈日暴曬光柱、古風牌坊）
  if (typeof game.renderLevelBackdrop === 'function') {
    game.renderLevelBackdrop(ctx);
  }

  // 4. 精雕水墨石磚與木棧道
  drawDeluxeTilemap(game.cameraX, viewWidth);

  // 5. 關卡專屬互動機關、材料玉台與隱藏金竹簡
  if (typeof game.renderLevelProps === 'function') {
    game.renderLevelProps(ctx);
  }

  // 6. 「素心小書生」精繪角色
  drawDeluxeScholar(p);

  // 7. 粒子與古籍對話氣泡
  drawParticlesAndBubbles();

  ctx.restore();
  ctx.restore();
}

function drawDeluxeInkBackdrop(camX, vw, vh) {
  // 暖色宣紙天光漸層
  const sky = ctx.createLinearGradient(0, 0, 0, vh);
  sky.addColorStop(0, '#FDF8EC');
  sky.addColorStop(0.55, '#F5EBDA');
  sky.addColorStop(1, '#E7D9BE');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, vw, vh);

  // 溫潤水墨旭日紅印（右上角遠景）
  const sunX = vw * 0.82 - (camX * 0.015 % 80);
  const sunGrad = ctx.createRadialGradient(sunX, 62, 6, sunX, 62, 56);
  sunGrad.addColorStop(0, 'rgba(200, 62, 55, 0.26)');
  sunGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.12)');
  sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, 62, 56, 0, Math.PI * 2);
  ctx.fill();

  // 遠山層 1（青煙淡墨）
  ctx.fillStyle = 'rgba(71, 85, 105, 0.13)';
  ctx.beginPath();
  ctx.moveTo(0, vh);
  for (let x = -80; x <= vw + 100; x += 48) {
    const wx = x + camX * 0.12;
    const h = Math.sin(wx * 0.0045) * 52 + Math.cos(wx * 0.011) * 24 + vh * 0.42;
    ctx.lineTo(x, vh - h);
  }
  ctx.lineTo(vw, vh);
  ctx.closePath();
  ctx.fill();

  // 遠景小飛簷寶塔剪影
  for (let i = 0; i < 4; i++) {
    const px = ((i * 520 + 180 - camX * 0.18) % (vw + 400) + (vw + 400)) % (vw + 400) - 120;
    const py = vh * 0.56 + (i % 2) * 16;
    ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
    ctx.fillRect(px - 8, py, 16, 26);
    ctx.beginPath(); ctx.moveTo(px - 16, py + 4); ctx.lineTo(px, py - 8); ctx.lineTo(px + 16, py + 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 12, py - 4); ctx.lineTo(px, py - 15); ctx.lineTo(px + 12, py - 4); ctx.fill();
  }

  // 中景層 2（黛青竹影山丘）
  ctx.fillStyle = 'rgba(30, 58, 138, 0.09)';
  ctx.beginPath();
  ctx.moveTo(0, vh);
  for (let x = -80; x <= vw + 100; x += 40) {
    const wx = x + camX * 0.26 + 150;
    const h = Math.sin(wx * 0.006) * 34 + Math.cos(wx * 0.015) * 16 + vh * 0.28;
    ctx.lineTo(x, vh - h);
  }
  ctx.lineTo(vw, vh);
  ctx.closePath();
  ctx.fill();

  // 輕柔水墨竹竿剪影
  ctx.strokeStyle = 'rgba(63, 98, 18, 0.11)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 195 + 60 - camX * 0.34) % (vw + 260) + (vw + 260)) % (vw + 260) - 80;
    const sway = Math.sin(game.time * 1.4 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(bx, vh);
    ctx.quadraticCurveTo(bx + sway, vh * 0.65, bx + sway * 1.6, vh * 0.32 + (i % 3) * 28);
    ctx.stroke();
  }

  // 飄浮祥雲
  ctx.fillStyle = 'rgba(255, 253, 247, 0.72)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 270 - camX * 0.08 + game.time * 7) % (vw + 300) + (vw + 300)) % (vw + 300) - 120;
    const cy = 44 + (i % 3) * 28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy - 5, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDeluxeTilemap(camX, vw) {
  const cols = game.mapCols || 156;
  const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
  const endCol = Math.min(cols - 1, Math.ceil((camX + vw) / TILE) + 1);

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const t = game.grid[r][c];
      if (t === 0) continue;
      const x = c * TILE, y = r * TILE;

      if (t === 1) {
        const sg = ctx.createLinearGradient(x, y, x, y + TILE);
        sg.addColorStop(0, r === 12 ? '#6B655E' : '#4E4943');
        sg.addColorStop(1, r === 12 ? '#524D47' : '#3A3632');
        ctx.fillStyle = sg;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3);
        ctx.strokeStyle = '#262320';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);

        if (r > 0 && game.grid[r - 1][c] === 0) {
          ctx.fillStyle = '#3F6212';
          roundRect(ctx, x - 1, y - 1, TILE + 2, 10, 4);
          ctx.fill();
          ctx.fillStyle = '#65A30D';
          ctx.fillRect(x + 1, y, TILE - 2, 4);
          if ((c * 7) % 3 === 0) {
            ctx.fillStyle = '#84CC16';
            ctx.beginPath();
            ctx.moveTo(x + 12, y); ctx.lineTo(x + 15, y - 6); ctx.lineTo(x + 18, y);
            ctx.fill();
          }
        }
      } else if (t === 2) {
        ctx.fillStyle = 'rgba(28, 25, 23, 0.16)';
        roundRect(ctx, x + 2, y + 15, TILE - 2, 5, 3);
        ctx.fill();
        const wg = ctx.createLinearGradient(x, y, x, y + 16);
        wg.addColorStop(0, '#B45309');
        wg.addColorStop(1, '#78350F');
        ctx.fillStyle = wg;
        roundRect(ctx, x, y, TILE, 16, 5);
        ctx.fill();
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 2, 0, Math.PI * 2);
        ctx.arc(x + TILE - 7, y + 8, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawItemIcon(type, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (type === 'indigo_herb') {
    ctx.fillStyle = '#15803D'; ctx.beginPath(); ctx.ellipse(-6, 2, 8, 4.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2563EB'; ctx.beginPath(); ctx.ellipse(6, -1, 8, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -7, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'water_bucket') {
    ctx.fillStyle = '#92400E'; ctx.fillRect(-10, -7, 20, 17);
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(-8, -6, 16, 6);
    ctx.strokeStyle = '#451A03'; ctx.lineWidth = 2; ctx.strokeRect(-10, -7, 20, 17);
  } else if (type === 'ice_block') {
    ctx.fillStyle = '#7DD3FC'; ctx.strokeStyle = '#0284C7'; ctx.lineWidth = 2.2;
    roundRect(ctx, -12, -12, 24, 24, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-8, -8, 7, 7);
  } else if (type === 'straight_wood') {
    ctx.fillStyle = '#A16207'; ctx.strokeStyle = '#451A03'; ctx.lineWidth = 2;
    roundRect(ctx, -16, -4.5, 32, 9, 2.5); ctx.fill(); ctx.stroke();
  } else if (type === 'ink_line') {
    ctx.fillStyle = '#1F2937'; roundRect(ctx, -11, -8, 22, 16, 5); ctx.fill();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.stroke();
  } else if (type === 'dull_sword') {
    ctx.rotate(-0.6);
    ctx.fillStyle = '#9CA3AF'; ctx.fillRect(-2.5, -16, 5, 20);
    ctx.fillStyle = '#78350F'; ctx.fillRect(-7, 4, 14, 3.5); ctx.fillRect(-2.5, 7.5, 5, 7);
  } else if (type === 'sharp_sword') {
    ctx.rotate(-0.6);
    ctx.fillStyle = '#FEF08A'; ctx.shadowColor = '#F59E0B'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(5, 4); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#B45309'; ctx.fillRect(-8, 4, 16, 3.5); ctx.fillRect(-2.5, 7.5, 5, 7);
  } else if (typeof game?.drawCustomItemIcon === 'function') {
    game.drawCustomItemIcon(ctx, type);
  }
  ctx.restore();
}

function drawDeluxeScholar(p) {
  const cx = p.x + p.w / 2;

  // 腳底柔和投影
  if (p.onGround) {
    ctx.fillStyle = 'rgba(28, 25, 23, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, p.y + p.h + 1, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 動態物理靛青披風（多節飄揚絲帶！）
  if (p.hasIndigoCape && (p.wheelDashTimer || 0) <= 0 && p.capePoints) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.capePoints[0].x, p.capePoints[0].y - 3);
    for (let i = 1; i < p.capePoints.length; i++) {
      ctx.lineTo(p.capePoints[i].x, p.capePoints[i].y - (4 - i * 0.6));
    }
    for (let i = p.capePoints.length - 1; i >= 0; i--) {
      ctx.lineTo(p.capePoints[i].x, p.capePoints[i].y + 8 + i * 1.4);
    }
    ctx.closePath();
    const cg = ctx.createLinearGradient(p.capePoints[0].x, p.capePoints[0].y, p.capePoints[4].x, p.capePoints[4].y);
    cg.addColorStop(0, '#1E3A8A'); cg.addColorStop(1, '#3B82F6');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#172554'; ctx.lineWidth = 2;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, p.y + p.h);
  ctx.scale(p.squashX, p.squashY);
  ctx.translate(0, -p.h / 2);

  // 車輪滾動形態
  if ((p.wheelDashTimer || 0) > 0) {
    ctx.rotate(game.time * 24 * p.facing);
    ctx.fillStyle = '#92400E'; ctx.strokeStyle = '#451A03'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
    }
    ctx.fillStyle = '#FEF3C7'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // 小鞋步態
  const step = p.onGround ? Math.sin(p.walkPhase) * 4.5 : 3;
  ctx.fillStyle = '#292524';
  ctx.beginPath(); ctx.ellipse(-6 + step, 16, 5.5, 3.2, 0, 0, Math.PI * 2); ctx.ellipse(6 - step, 16, 5.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();

  // 圓潤漸層卡比書生本體
  const bodyG = ctx.createRadialGradient(-4, -5, 3, 0, 1, 17);
  bodyG.addColorStop(0, '#FFFFFF');
  bodyG.addColorStop(0.7, '#FEF9E7');
  bodyG.addColorStop(1, '#E7DCC4');
  ctx.fillStyle = bodyG; ctx.strokeStyle = '#1C1917'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 1, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 領巾／車輪玉帶飾物
  if (p.hasWheelForm) {
    ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 1, 15, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  if (p.hasIndigoCape) {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath(); ctx.arc(p.facing * 2, 10, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  // 精緻書生方巾帽
  ctx.fillStyle = p.hasIndigoCape ? '#1E3A8A' : '#334155';
  ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2.2;
  roundRect(ctx, -12, -20, 24, 9, 3.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F59E0B'; ctx.fillRect(-3, -18, 6, 4);

  // 腮紅＋高光大眼
  const ex = p.facing * 4.5;
  ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
  ctx.beginPath(); ctx.ellipse(ex - 7.5, 3.5, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.ellipse(ex + 7.5, 3.5, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();

  if (p.blinkTimer < 0) {
    ctx.fillStyle = '#111827';
    ctx.fillRect(ex - 6.5, -1, 4.5, 1.8); ctx.fillRect(ex + 2, -1, 4.5, 1.8);
  } else {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(ex - 4.2, -1, 2.5, 3.6, 0, 0, Math.PI * 2); ctx.ellipse(ex + 4.2, -1, 2.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(ex - 4.8, -2.4, 1.1, 0, Math.PI * 2); ctx.arc(ex + 3.6, -2.4, 1.1, 0, Math.PI * 2); ctx.fill();
  }

  // 斬擊水墨金弧
  if ((p.slashTimer || 0) > 0) {
    ctx.strokeStyle = p.heldItem === 'sharp_sword' ? '#F59E0B' : '#9CA3AF';
    ctx.lineWidth = p.heldItem === 'sharp_sword' ? 7 : 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const sa = p.facing > 0 ? -1.1 : Math.PI - 1.1;
    ctx.arc(p.facing * 12, 0, 28, sa, sa + 2.15);
    ctx.stroke();
  }

  if (p.heldItem) drawItemIcon(p.heldItem, p.facing * 15, -15);
  ctx.restore();
}

function drawParticlesAndBubbles() {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 古籍捲軸氣泡式浮動提示
  for (const ft of game.floatTexts) {
    const alpha = Math.min(1, ft.life * 1.5);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = ft.big ? 'bold 14px "Noto Serif TC", serif' : 'bold 12.5px "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(ft.text).width;
    const padX = 12, bh = ft.big ? 28 : 24;
    ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
    ctx.strokeStyle = ft.color;
    ctx.lineWidth = 2;
    roundRect(ctx, ft.x - tw / 2 - padX, ft.y - bh / 2 - 4, tw + padX * 2, bh, 12);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = ft.color;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y + 1);
  }
  ctx.globalAlpha = 1;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
