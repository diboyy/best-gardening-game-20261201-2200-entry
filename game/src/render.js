// Sunpatch Allotment — the renderer: every pixel the game shows, drawn on one
// canvas. Beds are the hero; the header, season calendar, seed shop, harvest
// basket and tool bar frame them. Crops are drawn by hand per crop and stage so
// each plant is recognisable from sprout to ripe.

import {
  BEDS, CALENDAR, CAN_CAPACITY, CROP_ORDER, CROPS, FESTIVAL_DAY, HEADER, PALETTE,
  SEASON_DAYS, SEASON_NAME, SEASON_STAR_BONUS, SEASON_STAR_LATE_DAY,
  SIDEBAR, TOOLBAR, TOOL_ORDER, TOOLS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { endDayRect, plotRect, seedBuyRect, seedCardRect, toolButtonRect } from './input.js';
import { cropValue } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, weight, align) {
    ctx.fillStyle = color;
    ctx.font = `${weight || 'normal'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawCalendar(state) {
    ctx.fillStyle = PALETTE.header;
    ctx.fillRect(CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h);
    ctx.fillStyle = PALETTE.headerLine;
    ctx.fillRect(0, CALENDAR.y + CALENDAR.h - 1, CALENDAR.w, 1);
    text(`☀️ ${SEASON_NAME} — Season calendar`, 16, CALENDAR.y + 20, 15, PALETTE.ink, 'bold');
    const cellW = 34;
    const cellH = 26;
    const startX = 300;
    for (let d = 1; d <= SEASON_DAYS; d += 1) {
      const x = startX + (d - 1) * (cellW + 4);
      const y = CALENDAR.y + 7;
      const isToday = d === state.day;
      const isPast = d < state.day;
      const isFestival = d === FESTIVAL_DAY;
      ctx.fillStyle = isToday ? PALETTE.gold : isFestival ? '#ffe9a8' : '#ffffff';
      ctx.strokeStyle = isToday ? PALETTE.accentDark : PALETTE.cardLine;
      ctx.lineWidth = isToday ? 2 : 1;
      roundRect(x, y, cellW, cellH, 5);
      ctx.fill();
      ctx.stroke();
      text(isFestival ? '🎉' : String(d), x + cellW / 2, y + cellH / 2 + (isFestival ? 0 : 1), isFestival ? 15 : 13, PALETTE.ink, isToday ? 'bold' : 'normal', 'center');
      if (isPast) {
        ctx.strokeStyle = '#2f8f3a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 9, y + 13);
        ctx.lineTo(x + 15, y + 19);
        ctx.lineTo(x + 25, y + 7);
        ctx.stroke();
      }
    }
    const left = SEASON_DAYS - state.day;
    text(
      state.screen === 'over' ? 'Season complete!' : left === 0 ? '🎉 Festival day — harvests +25%!' : `${left} day${left === 1 ? '' : 's'} left · 🎃 Moon Pumpkin +${SEASON_STAR_BONUS} from day ${SEASON_STAR_LATE_DAY}`,
      startX + SEASON_DAYS * (cellW + 4) + 8, CALENDAR.y + 20, 14, PALETTE.inkSoft, 'bold',
    );
  }

  function drawHeader(state) {
    ctx.fillStyle = PALETTE.header;
    ctx.fillRect(HEADER.x, HEADER.y, HEADER.w, HEADER.h);
    ctx.fillStyle = PALETTE.headerLine;
    ctx.fillRect(0, HEADER.y + HEADER.h - 1, HEADER.w, 1);
    text('🌻 Sunpatch Allotment', 16, HEADER.y + 28, 26, PALETTE.ink, 'bold');
    text(`🪙 ${state.coins} coins`, 430, HEADER.y + 28, 20, PALETTE.ink, 'bold');
    text(`💧 Can ${state.can}/${CAN_CAPACITY}`, 620, HEADER.y + 28, 20, state.can === 0 ? PALETTE.danger : PALETTE.water, 'bold');
    text(`🧺 ${state.totalHarvested} picked`, 780, HEADER.y + 28, 20, PALETTE.ink, 'bold');
    text(`Day ${Math.min(state.day, SEASON_DAYS)} / ${SEASON_DAYS} · ${SEASON_NAME}`, 1000, HEADER.y + 28, 20, PALETTE.ink, 'bold', 'left');
  }

  function drawSeedShop(state) {
    text('🌱 Seed Shop', SIDEBAR.x + 12, SIDEBAR.y + 16, 18, PALETTE.ink, 'bold');
    text('Click a card to pick it · BUY for more', SIDEBAR.x + 12, SIDEBAR.y + 38, 11, PALETTE.inkSoft);
    for (let s = 0; s < CROP_ORDER.length; s += 1) {
      const crop = CROPS[CROP_ORDER[s]];
      const r = seedCardRect(s);
      const selected = state.selectedSeed === crop.id && state.tool === 'plant';
      ctx.fillStyle = selected ? '#ffedd6' : PALETTE.card;
      ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.cardLine;
      ctx.lineWidth = selected ? 2 : 1;
      roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.stroke();
      text(crop.emoji, r.x + 10, r.y + 22, 24, PALETTE.ink, 'normal', 'left');
      text(crop.name, r.x + 44, r.y + 16, 14, PALETTE.ink, 'bold');
      text(crop.blurb, r.x + 44, r.y + 34, 11, PALETTE.inkSoft);
      text(`x${state.seeds[crop.id]}`, r.x + 44, r.y + 50, 12, PALETTE.ink, 'bold');
      const buy = seedBuyRect(s);
      ctx.fillStyle = state.coins >= crop.cost ? PALETTE.accent : '#b9b09a';
      roundRect(buy.x, buy.y, buy.w, buy.h, 4);
      ctx.fill();
      text(`BUY ${crop.cost}🪙`, buy.x + buy.w / 2, buy.y + buy.h / 2, 11, '#ffffff', 'bold', 'center');
      text(`[${s + 1}]`, r.x + r.w - 14, r.y + 12, 11, PALETTE.inkSoft, 'normal', 'right');
    }
  }

  function drawHarvestBasket(state) {
    const shortName = { radish: 'Radish', lettuce: 'Lettuce', carrot: 'Carrot', tomato: 'Tomato', pumpkin: 'Pumpkin' };
    const lastCard = seedCardRect(CROP_ORDER.length - 1);
    const y0 = lastCard.y + lastCard.h + 16;
    text('🧺 Harvest Basket', SIDEBAR.x + 12, y0, 18, PALETTE.ink, 'bold');
    let y = y0 + 24;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      text(`${crop.ripeEmoji} ${shortName[id]}`, SIDEBAR.x + 12, y, 14, PALETTE.ink);
      text(`x${state.harvest[id]} · ${cropValue(id, state.day)}🪙`, SIDEBAR.x + SIDEBAR.w - 12, y, 13, PALETTE.inkSoft, 'normal', 'right');
      y += 20;
    }
    text(`Season earnings: ${state.totalEarned}🪙`, SIDEBAR.x + 12, y + 8, 14, PALETTE.accentDark, 'bold');
  }

  function drawCrop(plot, cx, cy, size) {
    const crop = CROPS[plot.crop];
    const stage = plot.growth >= crop.days ? 3 : plot.growth === 0 ? 0 : plot.growth <= Math.ceil(crop.days / 2) ? 1 : 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (stage === 0) {
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath(); ctx.arc(-6, 4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, 6, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(-4, -10); ctx.moveTo(0, -2); ctx.lineTo(4, -10); ctx.stroke();
    } else if (stage === 1) {
      drawLeaves(crop.leaf, size * 0.5);
    } else if (stage === 2) {
      drawLeaves(crop.leaf, size * 0.75);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.arc(0, 2, size * 0.16, 0, Math.PI * 2); ctx.fill();
    } else {
      drawRipe(crop, size);
    }
    ctx.restore();
  }

  function drawLeaves(color, s) {
    ctx.fillStyle = color;
    for (const dx of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.ellipse(dx * s * 0.28, -s * 0.3, s * 0.2, s * 0.42, dx * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#2c6b34';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -s * 0.4); ctx.stroke();
  }

  function drawRipe(crop, size) {
    const s = size;
    if (crop.id === 'radish') {
      drawLeaves(crop.leaf, s * 0.6);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.arc(0, 6, s * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(-s * 0.12, -2, s * 0.08, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.ripe;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, 2 - i * s * 0.14, s * (0.42 - i * 0.08), s * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.3, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'carrot') {
      drawLeaves(crop.leaf, s * 0.7);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, 0); ctx.lineTo(s * 0.26, 0); ctx.lineTo(0, s * 0.55); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c25e0a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.18); ctx.lineTo(s * 0.12, s * 0.18); ctx.moveTo(-s * 0.08, s * 0.34); ctx.lineTo(s * 0.08, s * 0.34); ctx.stroke();
    } else if (crop.id === 'tomato') {
      drawLeaves(crop.leaf, s * 0.8);
      ctx.fillStyle = crop.ripe;
      for (const [dx, dy] of [[-s * 0.28, -2], [s * 0.26, 2], [0, -s * 0.28]]) {
        ctx.beginPath(); ctx.arc(dx, dy, s * 0.22, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(-s * 0.34, -8, s * 0.06, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.3, s * 0.14, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(0, 4, s * 0.48, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c96a05';
      ctx.lineWidth = 2;
      for (const dx of [-s * 0.2, 0, s * 0.2]) {
        ctx.beginPath(); ctx.ellipse(dx, 4, s * 0.1, s * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#2f7a2e';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -s * 0.34); ctx.quadraticCurveTo(s * 0.1, -s * 0.55, s * 0.22, -s * 0.5); ctx.stroke();
    }
  }

  function drawPlot(state, index) {
    const plot = state.plots[index];
    const r = plotRect(index);
    const wet = plot.moisture > 0;
    ctx.fillStyle = '#8a5a30';
    roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
    roundRect(r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 6;
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      if (plot.growth >= crop.days) {
        ctx.save();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.shadowColor = PALETTE.gold;
        ctx.shadowBlur = 12;
        roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
        ctx.stroke();
        ctx.restore();
      }
      drawCrop(plot, cx, cy, 40);
      if (plot.growth < crop.days) {
        text(`${plot.growth}/${crop.days}`, r.x + r.w - 8, r.y + 14, 11, '#ffffff', 'bold', 'right');
      } else {
        text('READY!', cx, r.y + 16, 13, '#fff3c4', 'bold', 'center');
      }
    }
    if (plot.weed) {
      ctx.fillStyle = '#1f5c26';
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx - 8, r.y + r.h - 14);
        ctx.lineTo(cx + dx, r.y + r.h - 44);
        ctx.lineTo(cx + dx + 8, r.y + r.h - 14);
        ctx.closePath();
        ctx.fill();
      }
      text('🌿 weed', cx, r.y + r.h - 8, 11, '#e8f5d0', 'bold', 'center');
    }
    if (plot.pest) {
      ctx.fillStyle = '#7b2fbe';
      for (const [dx, dy] of [[-12, -8], [8, -14], [2, 4]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2); ctx.fill();
      }
      text('🐛 aphids!', cx, r.y + r.h - 8, 11, '#f3e5ff', 'bold', 'center');
    }
    if (plot.moisture > 0) {
      for (let i = 0; i < plot.moisture; i += 1) {
        text('💧', r.x + 12 + i * 16, r.y + 14, 11, PALETTE.water, 'normal', 'left');
      }
    }
  }

  function drawBeds(state) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(BEDS.x - 12, BEDS.y - 8, BEDS.w + 24, BEDS.h + 16);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = BEDS.x + ((i * 97) % (BEDS.w + 20)) - 10;
      const gy = BEDS.y + ((i * 53) % (BEDS.h + 12)) - 4;
      ctx.beginPath(); ctx.arc(gx, gy, 2, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state, i);
  }

  function drawToolbar(state) {
    ctx.fillStyle = PALETTE.header;
    ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h);
    ctx.fillStyle = PALETTE.headerLine;
    ctx.fillRect(0, TOOLBAR.y, TOOLBAR.w, 1);
    for (let s = 0; s < TOOL_ORDER.length; s += 1) {
      const tool = TOOLS[TOOL_ORDER[s]];
      const r = toolButtonRect(s);
      const selected = state.tool === tool.id;
      ctx.fillStyle = selected ? PALETTE.accent : '#ffffff';
      ctx.strokeStyle = selected ? PALETTE.accentDark : PALETTE.cardLine;
      ctx.lineWidth = selected ? 2 : 1;
      roundRect(r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      ctx.stroke();
      text(`${tool.emoji} ${tool.name}`, r.x + r.w / 2, r.y + r.h / 2, 15, selected ? '#ffffff' : PALETTE.ink, 'bold', 'center');
      text(`[${tool.key}]`, r.x + r.w - 8, r.y + 10, 10, selected ? '#ffe9d6' : PALETTE.inkSoft, 'normal', 'right');
    }
    const end = endDayRect();
    ctx.fillStyle = state.screen === 'play' ? PALETTE.gold : '#b9b09a';
    ctx.strokeStyle = '#c78d00';
    ctx.lineWidth = 2;
    roundRect(end.x, end.y, end.w, end.h, 9);
    ctx.fill();
    ctx.stroke();
    text('🌙 End Day', end.x + end.w / 2, end.y + end.h / 2, 16, '#4a3200', 'bold', 'center');
    let shown = state.message || '';
    ctx.font = '13px "Trebuchet MS", "Segoe UI", sans-serif';
    while (shown.length > 4 && ctx.measureText(shown).width > 380) {
      shown = `${shown.slice(0, -2)}…`;
    }
    text(shown, 700, TOOLBAR.y + 30, 13, PALETTE.ink, 'normal', 'left');
  }

  function drawToolInHand(state) {
    if (state.screen !== 'play') return;
    const { x, y } = state.cursor;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (state.tool === 'water') {
      // A real watering can, drawn by hand: body, spout, handle, falling drops.
      ctx.save();
      ctx.translate(x + 12, y - 16);
      ctx.fillStyle = '#4a7fa5';
      ctx.strokeStyle = '#35617e';
      ctx.lineWidth = 2;
      roundRect(-16, -8, 32, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -2);
      ctx.lineTo(30, -12);
      ctx.lineTo(34, -8);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-16, -8);
      ctx.quadraticCurveTo(-26, -14, -22, 2);
      ctx.quadraticCurveTo(-20, 8, -14, 6);
      ctx.stroke();
      ctx.fillStyle = PALETTE.water;
      for (const [dx, dy] of [[36, -4], [42, 2], [38, 10]]) {
        ctx.beginPath();
        ctx.moveTo(dx, dy - 4);
        ctx.quadraticCurveTo(dx + 4, dy + 2, dx, dy + 5);
        ctx.quadraticCurveTo(dx - 4, dy + 2, dx, dy - 4);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('watering can in hand', x + 10, y + 30);
    } else if (state.tool === 'plant') {
      ctx.font = '30px "Trebuchet MS", sans-serif';
      ctx.fillText(CROPS[state.selectedSeed].emoji, x + 8, y - 14);
    } else if (state.tool === 'harvest') {
      ctx.font = '30px "Trebuchet MS", sans-serif';
      ctx.fillText('🧺', x + 8, y - 14);
    } else {
      ctx.font = '30px "Trebuchet MS", sans-serif';
      ctx.fillText('🌿', x + 8, y - 14);
    }
    ctx.restore();
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(30, 45, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fff8e7';
    roundRect(290, 150, 700, 400, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    roundRect(290, 150, 700, 400, 18);
    ctx.stroke();
    text('🌻 Sunpatch Allotment', 640, 210, 40, PALETTE.ink, 'bold', 'center');
    text('A tiny garden, one spring, fourteen days.', 640, 256, 18, PALETTE.inkSoft, 'normal', 'center');
    text('🌱 Plant seeds   💧 Water the soil   🧺 Pick what ripens', 640, 306, 17, PALETTE.ink, 'bold', 'center');
    text('Soil stays wet between days — water today, grow tomorrow.', 640, 340, 15, PALETTE.ink, 'normal', 'center');
    text('Pull weeds, shoo aphids, and save your Moon Pumpkins', 640, 366, 15, PALETTE.ink, 'normal', 'center');
    text('for the Festival on day 14 — harvests pay +25%!', 640, 392, 15, PALETTE.ink, 'normal', 'center');
    text('Keys: 1–5 seeds · W water · H harvest · X weed · Space end day', 640, 436, 14, PALETTE.inkSoft, 'normal', 'center');
    text('▶ Click or press Space to start', 640, 496, 20, PALETTE.accentDark, 'bold', 'center');
  }

  function drawSeasonOver(state) {
    ctx.fillStyle = 'rgba(30, 45, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fff8e7';
    roundRect(340, 120, 600, 470, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    roundRect(340, 120, 600, 470, 18);
    ctx.stroke();
    text('🎉 Season Complete!', 640, 170, 34, PALETTE.ink, 'bold', 'center');
    text(`${SEASON_NAME} at Sunpatch Allotment`, 640, 208, 17, PALETTE.inkSoft, 'normal', 'center');
    text(`🧺 ${state.totalHarvested} crops picked`, 640, 258, 20, PALETTE.ink, 'bold', 'center');
    text(`🪙 ${state.totalEarned} coins earned`, 640, 292, 20, PALETTE.ink, 'bold', 'center');
    let y = 336;
    let best = null;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      text(`${crop.ripeEmoji} ${crop.name}: ${state.harvest[id]}`, 640, y, 16, PALETTE.ink, 'normal', 'center');
      if (best === null || state.harvest[id] > state.harvest[best]) best = id;
      y += 26;
    }
    if (best !== null && state.harvest[best] > 0) {
      text(`Star crop: ${CROPS[best].name} ×${state.harvest[best]}`, 640, y + 6, 16, PALETTE.accentDark, 'bold', 'center');
    }
    text('▶ Click or press R to plant a new season', 640, 548, 18, PALETTE.accentDark, 'bold', 'center');
  }

  function draw(state) {
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawHeader(state);
    drawCalendar(state);
    ctx.fillStyle = PALETTE.card;
    ctx.fillRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h);
    drawSeedShop(state);
    drawHarvestBasket(state);
    drawBeds(state);
    drawToolbar(state);
    drawToolInHand(state);
    if (state.screen === 'title') drawTitle(state);
    else if (state.screen === 'over') drawSeasonOver(state);
  }

  return { draw };
}
