/**
 * LayerStudio 3D - Board Inspector & Vector-Illustrated Step-by-Step Assembly Guide
 * Modales de detalle de láminas por tablero y guía interactiva ilustrada algorítmicamente
 * a partir de los tableros anidados y vectores 2D (sin uso de IA).
 *
 * Copyright (C) 2026 Norberto Martín Afonso
 * Repository: https://github.com/nmarafo/layerstudio3D
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Under Section 7(b) of the GNU Affero General Public License, any redistribution
 * or derivative work must preserve this copyright notice and author attribution
 * to Norberto Martín Afonso in the source code, documentation, and visible
 * application notices.
 */

// =========================================================================
// MOTOR DE ILUSTRACIÓN VECTORIAL AUTOMÁTICA (SVG GEOMÉTRICO SIN IA)
// =========================================================================

function escapeGuideXml(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildClosedPolyPathD(pts, toX, toY) {
  if (!pts || pts.length < 3) return '';
  let d = 'M ' + toX(pts[0].x) + ' ' + toY(pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    d += ' L ' + toX(pts[i].x) + ' ' + toY(pts[i].y);
  }
  return d + ' Z';
}

function buildOpenPolyPathD(pts, toX, toY) {
  if (!pts || pts.length < 2) return '';
  let d = 'M ' + toX(pts[0].x) + ' ' + toY(pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    d += ' L ' + toX(pts[i].x) + ' ' + toY(pts[i].y);
  }
  return d;
}

/**
 * 1. ILUSTRACIÓN VECTORIAL DE UN TABLERO ANIDADO
 * - Si opts.highlightSliceIndex === null: muestra el plano completo del tablero con todas sus islas coloreadas por altura.
 * - Si opts.highlightSliceIndex es un número: atenúa el resto del tablero y resalta con un marco localizador
 *   las islas pertenecientes a esa lámina (#N), indicando su posición (x, y) y si están rotadas 90°.
 */
function generateBoardIllustrationSVG(board, opts) {
  const options = opts || {};
  const highlightSliceIdx = typeof options.highlightSliceIndex === 'number' ? options.highlightSliceIndex : null;
  const isLight = options.theme === 'light';
  const maxH = options.maxHeightPx || 230;

  if (!board) return '';

  const bW = board.width;
  const bH = board.height;
  const margin = board.margin || 0;

  const padLeft = Math.max(18, bW * 0.055);
  const padRight = Math.max(14, bW * 0.04);
  const padTop = Math.max(16, bH * 0.065);
  const padBottom = Math.max(16, bH * 0.065);

  const vbW = bW + padLeft + padRight;
  const vbH = bH + padTop + padBottom;

  const toX = (x) => (padLeft + Number(x)).toFixed(2);
  const toY = (y) => (padTop + (bH - Number(y))).toFixed(2);

  const bgCanvas = isLight ? '#f8fafc' : '#090d16';
  const boardFill = isLight ? '#ffffff' : '#111827';
  const boardStroke = isLight ? '#475569' : '#475569';
  const gridColor = isLight ? '#e2e8f0' : '#1e293b';
  const marginColor = isLight ? '#94a3b8' : '#334155';
  const dimTextColor = isLight ? '#334155' : '#94a3b8';

  const unitFactor = getUnitFactor();
  const dec = state.unit === 'm' ? 3 : 1;
  const u = state.unit;

  const svg = [];
  svg.push(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW.toFixed(2) + ' ' + vbH.toFixed(2) + '" ' +
    'style="width:100%;max-height:' + maxH + 'px;height:auto;display:block;background:' + bgCanvas + ';border-radius:8px;">'
  );

  // Cuadrícula métrica cada 50 mm o 100 mm
  const gridStep = Math.max(bW, bH) > 500 ? 100 : 50;
  svg.push('<g stroke="' + gridColor + '" stroke-width="0.6" vector-effect="non-scaling-stroke">');
  for (let gx = gridStep; gx < bW; gx += gridStep) {
    const xPos = (padLeft + gx).toFixed(2);
    svg.push('<line x1="' + xPos + '" y1="' + padTop.toFixed(2) + '" x2="' + xPos + '" y2="' + (padTop + bH).toFixed(2) + '" />');
  }
  for (let gy = gridStep; gy < bH; gy += gridStep) {
    const yPos = (padTop + (bH - gy)).toFixed(2);
    svg.push('<line x1="' + padLeft.toFixed(2) + '" y1="' + yPos + '" x2="' + (padLeft + bW).toFixed(2) + '" y2="' + yPos + '" />');
  }
  svg.push('</g>');

  // Contorno físico del tablero y margen de seguridad
  svg.push(
    '<rect x="' + padLeft.toFixed(2) + '" y="' + padTop.toFixed(2) + '" width="' + bW.toFixed(2) + '" height="' + bH.toFixed(2) + '" ' +
    'fill="' + boardFill + '" fill-opacity="0.7" stroke="' + boardStroke + '" stroke-width="1.5" vector-effect="non-scaling-stroke" rx="2" />'
  );
  if (margin > 0 && bW > margin * 2 && bH > margin * 2) {
    svg.push(
      '<rect x="' + (padLeft + margin).toFixed(2) + '" y="' + (padTop + margin).toFixed(2) + '" ' +
      'width="' + (bW - margin * 2).toFixed(2) + '" height="' + (bH - margin * 2).toFixed(2) + '" ' +
      'fill="none" stroke="' + marginColor + '" stroke-width="0.8" stroke-dasharray="4,3" vector-effect="non-scaling-stroke" />'
    );
  }

  // Cotas exteriores del tablero
  const headerFontSize = Math.max(8, Math.min(bW, bH) * 0.036).toFixed(1);
  const boardTitle = 'TABLERO #' + (board.boardIndex + 1) + ' (' + (bW / unitFactor).toFixed(dec) + ' × ' + (bH / unitFactor).toFixed(dec) + ' ' + u + ' · Uso ' + board.efficiency.toFixed(1) + '%)';
  svg.push(
    '<text x="' + (padLeft + bW * 0.5).toFixed(2) + '" y="' + (padTop * 0.62).toFixed(2) + '" ' +
    'text-anchor="middle" dominant-baseline="central" font-family="monospace, sans-serif" font-weight="bold" ' +
    'font-size="' + headerFontSize + '" fill="' + dimTextColor + '">' + escapeGuideXml(boardTitle) + '</text>'
  );

  // Origen (0,0) en esquina inferior izquierda
  const smallFont = Math.max(6.5, Math.min(bW, bH) * 0.028).toFixed(1);
  svg.push(
    '<text x="' + padLeft.toFixed(2) + '" y="' + (padTop + bH + padBottom * 0.62).toFixed(2) + '" ' +
    'text-anchor="start" dominant-baseline="central" font-family="monospace, sans-serif" ' +
    'font-size="' + smallFont + '" fill="' + dimTextColor + '">(0,0) ➔ X (' + bW.toFixed(0) + ' mm)</text>'
  );

  const totalSlicesCount = Math.max(1, state.slices.length);
  const rodR = Math.max(0.8, state.rodDiameter * 0.5);
  const targetHighlights = [];
  const isPuzzle = state.constructionMode === 'puzzle3d';

  // Dibujar cada isla colocada en el tablero
  (board.placements || []).forEach((pl) => {
    const isl = pl.island;
    const sIdx = isl.sliceIndex;
    const isTarget = highlightSliceIdx === null || sIdx === highlightSliceIdx;
    const isSpotlight = highlightSliceIdx !== null && sIdx === highlightSliceIdx;

    // Path compuesto (contorno exterior + huecos interiores)
    let compoundD = buildClosedPolyPathD(pl.outerPoints, toX, toY);
    (pl.holes || []).forEach((h) => {
      compoundD += ' ' + buildClosedPolyPathD(h.points, toX, toY);
    });

    // Colores según modo vista general vs modo localizador de paso
    let fillCol, fillOp, strokeOuter, strokeHole, strokeW;
    if (highlightSliceIdx === null) {
      if (isPuzzle && isl.puzzleSeries) {
        fillCol = isl.puzzleSeries === 'C' ? '#10b981' : (isl.puzzleSeries === 'B' ? '#f59e0b' : '#0ea5e9');
      } else {
        const ratio = sIdx / Math.max(1, totalSlicesCount - 1);
        const hue = Math.round(160 + ratio * 55); // De verde esmeralda (#1) a azul cielo/índigo (#N)
        fillCol = 'hsl(' + hue + ', 80%, 48%)';
      }
      fillOp = isLight ? '0.22' : '0.24';
      strokeOuter = isLight ? '#dc2626' : '#f87171';
      strokeHole = isLight ? '#2563eb' : '#60a5fa';
      strokeW = '1.2';
    } else if (isSpotlight) {
      fillCol = '#10b981';
      fillOp = isLight ? '0.35' : '0.42';
      strokeOuter = isLight ? '#059669' : '#34d399';
      strokeHole = isLight ? '#0284c7' : '#38bdf8';
      strokeW = '2.0';
    } else {
      fillCol = isLight ? '#94a3b8' : '#475569';
      fillOp = isLight ? '0.14' : '0.12';
      strokeOuter = isLight ? '#cbd5e1' : '#334155';
      strokeHole = isLight ? '#cbd5e1' : '#334155';
      strokeW = '0.75';
    }

    if (compoundD) {
      svg.push(
        '<path d="' + compoundD + '" fill="' + fillCol + '" fill-opacity="' + fillOp + '" fill-rule="evenodd" ' +
        'stroke="' + strokeOuter + '" stroke-width="' + strokeW + '" vector-effect="non-scaling-stroke" />'
      );
    }

    // Huecos interiores y varillas si es isla activa
    if (isTarget) {
      (pl.holes || []).forEach((h) => {
        const hd = buildClosedPolyPathD(h.points, toX, toY);
        if (hd) {
          svg.push('<path d="' + hd + '" fill="none" stroke="' + strokeHole + '" stroke-width="1.0" vector-effect="non-scaling-stroke" />');
        }
      });

      // Guías de pegado grabadas sobre la isla en el tablero
      if (!isPuzzle && state.includeNextSliceGuide && pl.upperPolys && pl.upperPolys.length > 0) {
        let upD = '';
        pl.upperPolys.forEach((poly) => { upD += buildOpenPolyPathD(poly, toX, toY) + ' '; });
        if (upD.trim()) {
          svg.push(
            '<path d="' + upD.trim() + '" fill="none" stroke="#f97316" stroke-width="0.9" stroke-dasharray="3,2" vector-effect="non-scaling-stroke" />'
          );
        }
      }
      if (!isPuzzle && state.includePrevSliceGuide && pl.lowerPolys && pl.lowerPolys.length > 0) {
        let lowD = '';
        pl.lowerPolys.forEach((poly) => { lowD += buildOpenPolyPathD(poly, toX, toY) + ' '; });
        if (lowD.trim()) {
          svg.push(
            '<path d="' + lowD.trim() + '" fill="none" stroke="#a855f7" stroke-width="0.85" stroke-dasharray="1.5,2" vector-effect="non-scaling-stroke" />'
          );
        }
      }

      // Orificios de varillas guía
      (pl.rods || []).forEach((r) => {
        svg.push(
          '<circle cx="' + toX(r.x) + '" cy="' + toY(r.y) + '" r="' + rodR.toFixed(2) + '" ' +
          'fill="' + boardFill + '" stroke="#06b6d4" stroke-width="1.1" vector-effect="non-scaling-stroke" />'
        );
      });

      // Micro-uniones (holding tabs) si están activas
      if (state.tabsEnabled && typeof computeLoopWithHoldingTabs === 'function') {
        const tabRes = computeLoopWithHoldingTabs(pl.outerPoints, false);
        if (tabRes && tabRes.tabs && tabRes.tabs.length > 0) {
          const tabMarkerR = Math.max(1.2, Math.min(bW, bH) * 0.006).toFixed(2);
          tabRes.tabs.forEach((t) => {
            svg.push(
              '<circle cx="' + toX(t.mid.x) + '" cy="' + toY(t.mid.y) + '" r="' + tabMarkerR + '" ' +
              'fill="#f59e0b" stroke="#0f172a" stroke-width="0.7" vector-effect="non-scaling-stroke" />'
            );
          });
        }
      }
    }

    // Código de la isla (#N, #N-A1 o X1 / Y1)
    const baseCode = (isPuzzle && isl.puzzleCode) ? isl.puzzleCode : ('#' + (sIdx + 1));
    const code = isl.customCode || (isl.totalIslandsInSlice > 1
      ? baseCode + '.' + (isl.islandIdxInSlice + 1)
      : baseCode);
    const labelStr = code + (pl.rotated ? '↻' : '');
    const cx = pl.textLayout ? pl.textLayout.x : (pl.x + pl.w * 0.5);
    const cy = pl.textLayout ? pl.textLayout.y : (pl.y + pl.h * 0.5);

    const lblSize = isSpotlight
      ? Math.max(8, Math.min(bW, bH) * 0.04).toFixed(1)
      : Math.max(6.2, Math.min(pl.w, pl.h, Math.min(bW, bH) * 0.033) * 0.35).toFixed(1);

    const lblColor = isSpotlight
      ? (isLight ? '#065f46' : '#ecfdf5')
      : (isTarget ? (isLight ? '#0f172a' : '#e2e8f0') : (isLight ? '#94a3b8' : '#64748b'));

    svg.push(
      '<text x="' + toX(cx) + '" y="' + toY(cy) + '" text-anchor="middle" dominant-baseline="central" ' +
      'font-family="monospace, sans-serif" font-weight="bold" font-size="' + lblSize + '" fill="' + lblColor + '">' +
      escapeGuideXml(labelStr) + '</text>'
    );

    if (isSpotlight) {
      targetHighlights.push({ pl, code, cx, cy });
    }
  });

  // Si estamos en modo localizador de paso, dibujar recuadro resaltado sobre las piezas buscadas
  targetHighlights.forEach((item) => {
    const pl = item.pl;
    const rx = (padLeft + pl.x).toFixed(2);
    const ry = (padTop + (bH - (pl.y + pl.h))).toFixed(2);
    const rw = pl.w.toFixed(2);
    const rh = pl.h.toFixed(2);

    svg.push(
      '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" ' +
      'fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="4,2" vector-effect="non-scaling-stroke" rx="2" />'
    );
  });

  svg.push('</svg>');
  return svg.join('');
}

/**
 * 2. ILUSTRACIÓN VECTORIAL DE ENCAJE Y ALINEACIÓN 2D (ORIENTACIÓN REAL 0°)
 * - En modo Apilado: muestra la Lámina #N sobre la Lámina #N-1, varillas, holding tabs y guía naranja (#N+1).
 * - En modo Puzzle 3D: muestra la Costilla (X1/Y1) a 0° con sus ranuras de encaje a media madera y los códigos
 *   de las costillas perpendiculares que encajan en cada ranura (↳Y1, ↳Y2, etc.).
 */
function generateStepAlignmentIllustrationSVG(slice, stepIdx, activeSlices, opts) {
  const options = opts || {};
  const isLight = options.theme === 'light';
  const maxH = options.maxHeightPx || 215;

  if (!slice || !slice.loops) return '';

  const isPuzzle = state.constructionMode === 'puzzle3d';
  const docBounds = getModelBounds2D(slice.sliceAxis);
  const cutBounds = getSliceBounds2D(slice);
  const prevSlice = (!isPuzzle && stepIdx > 0) ? activeSlices[stepIdx - 1] : null;
  const nextSlice = (!isPuzzle && stepIdx < activeSlices.length - 1) ? activeSlices[stepIdx + 1] : null;

  const minX = docBounds.minX;
  const minY = docBounds.minY;
  const docW = Math.max(10, docBounds.width);
  const docH = Math.max(10, docBounds.height);

  const padX = Math.max(12, docW * 0.08);
  const padY = Math.max(16, docH * 0.11);
  const vbW = docW + padX * 2;
  const vbH = docH + padY * 2;

  const toX = (x) => (padX + (Number(x) - minX)).toFixed(2);
  const toY = (y) => (padY + (docH - (Number(y) - minY))).toFixed(2);

  const bgCanvas = isLight ? '#f8fafc' : '#090d16';
  const frameStroke = isLight ? '#cbd5e1' : '#1e293b';
  const prevFill = isLight ? '#94a3b8' : '#64748b';
  const prevStroke = isLight ? '#64748b' : '#94a3b8';
  const currFill = isPuzzle
    ? (slice.puzzleSeries === 'C'
        ? (isLight ? '#10b981' : '#34d399')
        : (slice.puzzleSeries === 'B'
            ? (isLight ? '#f59e0b' : '#fbbf24')
            : (isLight ? '#0ea5e9' : '#38bdf8')))
    : (isLight ? '#0ea5e9' : '#38bdf8');
  const currOuterStroke = isLight ? '#dc2626' : '#f87171';
  const currHoleStroke = isLight ? '#2563eb' : '#60a5fa';
  const textColor = isLight ? '#0f172a' : '#f8fafc';
  const subTextColor = isLight ? '#475569' : '#94a3b8';

  const svg = [];
  svg.push(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW.toFixed(2) + ' ' + vbH.toFixed(2) + '" ' +
    'style="width:100%;max-height:' + maxH + 'px;height:auto;display:block;background:' + bgCanvas + ';border-radius:8px;">'
  );

  // Marco de referencia global 2D del modelo
  svg.push(
    '<rect x="' + padX.toFixed(2) + '" y="' + padY.toFixed(2) + '" width="' + docW.toFixed(2) + '" height="' + docH.toFixed(2) + '" ' +
    'fill="none" stroke="' + frameStroke + '" stroke-width="0.9" stroke-dasharray="3,3" vector-effect="non-scaling-stroke" rx="2" />'
  );

  // Ejes centrales de referencia
  const midX = (padX + docW * 0.5).toFixed(2);
  const midY = (padY + docH * 0.5).toFixed(2);
  svg.push(
    '<line x1="' + midX + '" y1="' + padY.toFixed(2) + '" x2="' + midX + '" y2="' + (padY + docH).toFixed(2) + '" stroke="' + frameStroke + '" stroke-width="0.5" vector-effect="non-scaling-stroke" />' +
    '<line x1="' + padX.toFixed(2) + '" y1="' + midY + '" x2="' + (padX + docW).toFixed(2) + '" y2="' + midY + '" stroke="' + frameStroke + '" stroke-width="0.5" vector-effect="non-scaling-stroke" />'
  );

  // 1. Silueta de la capa inferior ya montada (#N-1) debajo para referencia visual de apoyo (solo en modo apilado)
  if (prevSlice && prevSlice.loops && prevSlice.loops.length > 0) {
    let prevD = '';
    prevSlice.loops.forEach((loop) => {
      prevD += buildClosedPolyPathD(loop.points, toX, toY) + ' ';
    });
    if (prevD.trim()) {
      svg.push(
        '<path d="' + prevD.trim() + '" fill="' + prevFill + '" fill-opacity="0.18" fill-rule="evenodd" ' +
        'stroke="' + prevStroke + '" stroke-width="1.0" stroke-dasharray="3,2" vector-effect="non-scaling-stroke" />'
      );
    }
  }

  // 2. Contorno y material sólido de la Lámina/Costilla Actual en orientación real 0°
  let currCompoundD = '';
  const outerLoops = [];
  const holeLoops = [];
  (slice.loops || []).forEach((loop) => {
    const d = buildClosedPolyPathD(loop.points, toX, toY);
    if (!d) return;
    currCompoundD += d + ' ';
    if (loop.isHole) holeLoops.push({ d, points: loop.points });
    else outerLoops.push({ d, points: loop.points });
  });

  if (currCompoundD.trim()) {
    svg.push(
      '<path d="' + currCompoundD.trim() + '" fill="' + currFill + '" fill-opacity="' + (isLight ? '0.24' : '0.28') + '" fill-rule="evenodd" stroke="none" />'
    );
  }
  outerLoops.forEach((ol) => {
    svg.push(
      '<path d="' + ol.d + '" fill="none" stroke="' + currOuterStroke + '" stroke-width="1.6" vector-effect="non-scaling-stroke" />'
    );
  });
  holeLoops.forEach((hl) => {
    svg.push(
      '<path d="' + hl.d + '" fill="none" stroke="' + currHoleStroke + '" stroke-width="1.2" vector-effect="non-scaling-stroke" />'
    );
  });

  // 2b. En modo Puzzle 3D: ejes de inserción y etiquetas de cada ranura de encaje (✓↳Y1 si ya está montada, ↳Y2 si es futura)
  const mountedIdxSet = isPuzzle ? new Set(activeSlices.slice(0, stepIdx).map((s) => s.index)) : null;
  const activeAlignSlots = isPuzzle ? (slice.puzzleSlots || slice.slots || []).filter((sl) => sl && !sl.skippedForAntiShear) : [];
  if (isPuzzle && activeAlignSlots.length > 0) {
    const slotFontSz = Math.max(5.5, Math.min(docW, docH) * 0.038).toFixed(1);
    const mountedSlotCol = isLight ? '#059669' : '#34d399';
    const pendingSlotCol = isLight ? '#d97706' : '#fbbf24';
    activeAlignSlots.forEach((sl) => {
      const mx = typeof sl.mx === 'number' ? sl.mx : sl.x;
      const my = typeof sl.my === 'number' ? sl.my : sl.yEnd;
      const bx = typeof sl.bx === 'number' ? sl.bx : sl.x;
      const by = typeof sl.by === 'number' ? sl.by : sl.yStart;
      const isTargetMounted = mountedIdxSet && typeof sl.targetSliceIndex === 'number' && mountedIdxSet.has(sl.targetSliceIndex);
      const slotCol = isTargetMounted ? mountedSlotCol : pendingSlotCol;
      svg.push(
        '<line x1="' + toX(bx) + '" y1="' + toY(by) + '" x2="' + toX(mx) + '" y2="' + toY(my) + '" ' +
        'stroke="' + slotCol + '" stroke-width="1.2" stroke-dasharray="2.5,1.5" vector-effect="non-scaling-stroke" />'
      );
      const offDist = Math.max(3.0, Math.min(docW, docH) * 0.032) * (sl.openPositive ? 1 : -1);
      const lx = sl.uAxis === 'y' ? (mx + offDist) : mx;
      const ly = sl.uAxis === 'y' ? my : (my + offDist);
      const slotTag = (isTargetMounted ? '✓↳' : '↳') + escapeGuideXml(sl.targetCode);
      svg.push(
        '<text x="' + toX(lx) + '" y="' + toY(ly) + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-family="monospace, sans-serif" font-weight="bold" font-size="' + slotFontSz + '" fill="' + slotCol + '">' +
        slotTag + '</text>'
      );
    });
  }

  // 3. Guías de pegado (Naranja #N+1 y Violeta #N-1) en modo Apilado
  if (!isPuzzle && state.includePrevSliceGuide && prevSlice && typeof getGuidePolylinesForSlice === 'function') {
    const lowPolys = getGuidePolylinesForSlice(slice, prevSlice);
    let lowD = '';
    lowPolys.forEach((poly) => { lowD += buildOpenPolyPathD(poly, toX, toY) + ' '; });
    if (lowD.trim()) {
      svg.push(
        '<path d="' + lowD.trim() + '" fill="none" stroke="#a855f7" stroke-width="1.15" stroke-dasharray="2,2" vector-effect="non-scaling-stroke" />'
      );
    }
  }

  if (!isPuzzle && state.includeNextSliceGuide && nextSlice && typeof getGuidePolylinesForSlice === 'function') {
    const upPolys = getGuidePolylinesForSlice(slice, nextSlice);
    let upD = '';
    upPolys.forEach((poly) => { upD += buildOpenPolyPathD(poly, toX, toY) + ' '; });
    if (upD.trim()) {
      svg.push(
        '<path d="' + upD.trim() + '" fill="none" stroke="#f97316" stroke-width="1.35" stroke-dasharray="4,2" vector-effect="non-scaling-stroke" />'
      );
    }
  }

  // 4. Orificios de varillas de alineación
  const rodHoles = typeof getAlignmentHoles2D === 'function' ? getAlignmentHoles2D(slice) : [];
  const rodR = Math.max(1.0, state.rodDiameter * 0.5);
  rodHoles.forEach((h) => {
    const rx = toX(h.x);
    const ry = toY(h.y);
    svg.push(
      '<circle cx="' + rx + '" cy="' + ry + '" r="' + rodR.toFixed(2) + '" fill="' + bgCanvas + '" stroke="#06b6d4" stroke-width="1.3" vector-effect="non-scaling-stroke" />'
    );
  });

  // 5. Puntos de micro-unión (holding tabs) en el contorno
  if (state.tabsEnabled && typeof computeLoopWithHoldingTabs === 'function') {
    const tabMarkerR = Math.max(1.2, Math.min(docW, docH) * 0.012).toFixed(2);
    (slice.loops || []).forEach((loop) => {
      const tabRes = computeLoopWithHoldingTabs(loop.points, loop.isHole);
      if (tabRes && tabRes.tabs) {
        tabRes.tabs.forEach((t) => {
          svg.push(
            '<circle cx="' + toX(t.mid.x) + '" cy="' + toY(t.mid.y) + '" r="' + tabMarkerR + '" ' +
            'fill="#f59e0b" stroke="#0f172a" stroke-width="0.7" vector-effect="non-scaling-stroke" />'
          );
        });
      }
    });
  }

  // 6. Etiquetas de cada isla en orientación real 0°
  if (typeof extractIslandsFromSlices === 'function') {
    const sliceIslands = extractIslandsFromSlices([slice]);
    const fontSz = Math.max(6.5, Math.min(docW, docH) * 0.048).toFixed(1);
    const baseCode = (isPuzzle && slice.puzzleCode) ? slice.puzzleCode : ('#' + (slice.index + 1));
    sliceIslands.forEach((isl) => {
      const code = isl.totalIslandsInSlice > 1
        ? baseCode + '.' + (isl.islandIdxInSlice + 1)
        : baseCode;
      const tx = isl.textLayout ? isl.textLayout.x : (isl.bounds.minX + isl.bounds.width * 0.5);
      const ty = isl.textLayout ? isl.textLayout.y : (isl.bounds.minY + isl.bounds.height * 0.5);
      svg.push(
        '<text x="' + toX(tx) + '" y="' + toY(ty) + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-family="monospace, sans-serif" font-weight="bold" font-size="' + fontSz + '" fill="' + textColor + '">' +
        escapeGuideXml(code) + '</text>'
      );
    });
  }

  // Cabecera y leyenda de orientación 0°
  const titleSz = Math.max(6.2, Math.min(vbW, vbH) * 0.036).toFixed(1);
  const headLabel = isPuzzle && slice.puzzleCode
    ? ('▲ ORIENTACIÓN 0° (Costilla ' + slice.puzzleCode + ': ' + cutBounds.width.toFixed(1) + '×' + cutBounds.height.toFixed(1) + ' mm)')
    : ('▲ ORIENTACIÓN 0° (Lámina #' + (slice.index + 1) + ': ' + cutBounds.width.toFixed(1) + '×' + cutBounds.height.toFixed(1) + ' mm)');
  svg.push(
    '<text x="' + padX.toFixed(2) + '" y="' + (padY * 0.52).toFixed(2) + '" text-anchor="start" dominant-baseline="central" ' +
    'font-family="monospace, sans-serif" font-weight="bold" font-size="' + titleSz + '" fill="' + subTextColor + '">' +
    escapeGuideXml(headLabel) + '</text>'
  );

  if (isPuzzle) {
    const activeSlotsCount = activeAlignSlots.length;
    const dirSummary = typeof summarizeSliceSlotDirections === 'function'
      ? summarizeSliceSlotDirections(slice, activeAlignSlots)
      : (slice.puzzleSeries === 'A' ? 'ARRIBA (+Z ⊔)' : 'ABAJO (-Z ⊓)');
    let seriesPrefix = 'Serie A (Base)';
    if (slice.puzzleSeries === 'C') {
      seriesPrefix = 'Serie C ⊞ (Planta Z)';
    } else if (slice.puzzleSeries === 'B') {
      seriesPrefix = 'Serie B (Cruce)';
    }
    const slotDirNote = slice.isPuzzleSolidCap
      ? (seriesPrefix + ' · Tapa sólida de cierre (sin ranuras)')
      : (seriesPrefix + (slice.isFloatingAboveFloor ? ' [Autosustentante]' : '') + ' · ' + activeSlotsCount + ' ranura(s): ' + dirSummary);
    svg.push(
      '<text x="' + padX.toFixed(2) + '" y="' + (padY + docH + padY * 0.55).toFixed(2) + '" text-anchor="start" dominant-baseline="central" ' +
      'font-family="monospace, sans-serif" font-size="' + titleSz + '" fill="' + subTextColor + '">' +
      escapeGuideXml(slotDirNote) + '</text>'
    );
  } else if (prevSlice) {
    svg.push(
      '<text x="' + padX.toFixed(2) + '" y="' + (padY + docH + padY * 0.55).toFixed(2) + '" text-anchor="start" dominant-baseline="central" ' +
      'font-family="monospace, sans-serif" font-size="' + titleSz + '" fill="' + subTextColor + '">' +
      '--- Base inferior: #' + (prevSlice.index + 1) + (nextSlice && state.includeNextSliceGuide ? (' | Naranja: Guía #' + (nextSlice.index + 1)) : '') + '</text>'
    );
  }

  svg.push('</svg>');
  return svg.join('');
}

/**
 * 3. ILUSTRACIÓN VECTORIAL DE ALZADO LATERAL (MODO APILADO) O PLANTA DE RETÍCULA ORTOGONAL (MODO PUZZLE 3D)
 */
function generateStepStackElevationSVG(slice, stepIdx, activeSlices, opts) {
  const options = opts || {};
  const isLight = options.theme === 'light';
  const maxH = options.maxHeightPx || 215;

  if (!activeSlices || activeSlices.length === 0) return '';

  // EN MODO PUZZLE 3D: Dibujar Planta de Retícula Ortogonal (Serie A × Serie B + barra Z si hay 3 ejes) con nudos de encaje
  if (state.constructionMode === 'puzzle3d' && typeof getPuzzleAxesConfig === 'function') {
    const cfg = getPuzzleAxesConfig();
    const spanA = Math.max(20, state.dimsMM[cfg.axisA] || 100);
    const spanB = Math.max(20, state.dimsMM[cfg.axisB] || 100);
    const halfA = spanA * 0.5;
    const halfB = spanB * 0.5;

    const slicesCAll = cfg.is3Axes ? activeSlices.filter((s) => s.puzzleSeries === 'C') : [];
    const hasZPanel = Boolean(cfg.is3Axes && slicesCAll.length > 0);
    const zGaugeW = hasZPanel ? Math.max(26, spanA * 0.24) : 0;
    const zGap = hasZPanel ? Math.max(8, spanA * 0.06) : 0;

    const padX = Math.max(18, spanA * 0.14);
    const padRight = Math.max(16, spanA * 0.12);
    const padY = Math.max(18, spanB * 0.16);
    const vbW = padX + spanA + zGap + zGaugeW + padRight;
    const vbH = spanB + padY * 2;

    const toX = (coordA) => (padX + (Number(coordA) + halfA));
    const toY = (coordB) => (padY + (spanB - (Number(coordB) + halfB)));

    const bgCanvas = isLight ? '#f8fafc' : '#090d16';
    const frameCol = isLight ? '#cbd5e1' : '#1e293b';
    const doneCol = '#10b981';
    const currCol = '#f59e0b';
    const pendCol = isLight ? '#94a3b8' : '#334155';
    const textCol = isLight ? '#0f172a' : '#f8fafc';
    const subCol = isLight ? '#475569' : '#94a3b8';

    const svg = [];
    svg.push(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW.toFixed(2) + ' ' + vbH.toFixed(2) + '" ' +
      'style="width:100%;max-height:' + maxH + 'px;height:auto;display:block;background:' + bgCanvas + ';border-radius:8px;">'
    );

    svg.push(
      '<rect x="' + padX.toFixed(2) + '" y="' + padY.toFixed(2) + '" width="' + spanA.toFixed(2) + '" height="' + spanB.toFixed(2) + '" ' +
      'fill="none" stroke="' + frameCol + '" stroke-width="0.9" stroke-dasharray="3,3" vector-effect="non-scaling-stroke" rx="2" />'
    );

    const slotW = Math.max(1.2, state.puzzleMaterialThicknessMM);
    const lblFont = Math.max(6.0, Math.min(vbW, vbH) * 0.04).toFixed(1);
    const miniFont = Math.max(4.8, Math.min(vbW, vbH) * 0.032).toFixed(1);

    const infoA = typeof getPuzzleSlice2DAxes === 'function' ? getPuzzleSlice2DAxes(cfg.axisA, cfg.axisB) : { uAxis: 'x' };
    const infoB = typeof getPuzzleSlice2DAxes === 'function' ? getPuzzleSlice2DAxes(cfg.axisB, cfg.axisA) : { uAxis: 'x' };
    const mountedIdxSet = new Set(activeSlices.slice(0, stepIdx).map((s) => s.index));

    // Dibujar primero las plantas Z (Serie C) montadas o activa como siluetas horizontales reales en el plano A × B
    if (cfg.is3Axes) {
      activeSlices.forEach((s, k) => {
        if (s.puzzleSeries !== 'C' || !s.loops || s.loops.length === 0) return;
        const isDone = k < stepIdx;
        const isCurr = k === stepIdx;
        if (!isDone && !isCurr) return;
        const mapPoly = (pts) => {
          if (!pts || pts.length < 3) return '';
          // En sliceAxis === 'z', pt.x corresponde a X del mundo y pt.y corresponde a Y del mundo
          const mapPt = (pt) => {
            const cA = cfg.axisA === 'x' ? pt.x : pt.y;
            const cB = cfg.axisB === 'y' ? pt.y : pt.x;
            return { x: toX(cA), y: toY(cB) };
          };
          const p0 = mapPt(pts[0]);
          let d = 'M ' + p0.x.toFixed(2) + ' ' + p0.y.toFixed(2);
          for (let i = 1; i < pts.length; i++) {
            const pi = mapPt(pts[i]);
            d += ' L ' + pi.x.toFixed(2) + ' ' + pi.y.toFixed(2);
          }
          return d + ' Z';
        };
        let polyD = '';
        s.loops.forEach((l) => {
          const d = mapPoly(l.points);
          if (d) polyD += d + ' ';
        });
        if (polyD.trim()) {
          if (isCurr) {
            svg.push(
              '<path d="' + polyD.trim() + '" fill="' + currCol + '" fill-opacity="0.24" fill-rule="evenodd" ' +
              'stroke="' + currCol + '" stroke-width="1.6" vector-effect="non-scaling-stroke" />'
            );
          } else {
            svg.push(
              '<path d="' + polyD.trim() + '" fill="' + doneCol + '" fill-opacity="0.07" fill-rule="evenodd" ' +
              'stroke="' + doneCol + '" stroke-width="0.9" stroke-dasharray="3,2" vector-effect="non-scaling-stroke" />'
            );
          }
        }
      });
    }

    // Dibujar costillas verticales/ortogonales A y B de la retícula en su estado real (hecha / actual / pendiente)
    activeSlices.forEach((s, k) => {
      if (s.puzzleSeries === 'C') return;
      const b2d = getSliceBounds2D(s);
      const isDone = k < stepIdx;
      const isCurr = k === stepIdx;

      const col = isCurr ? currCol : (isDone ? doneCol : pendCol);
      const op = isCurr ? '0.95' : (isDone ? '0.68' : '0.32');
      const dash = (!isCurr && !isDone) ? ' stroke-dasharray="2,2"' : '';

      if (s.puzzleSeries === 'A') {
        const cx = toX(s.coord);
        const minBCoord = infoA.uAxis === 'x' ? b2d.minX : b2d.minY;
        const maxBCoord = infoA.uAxis === 'x' ? b2d.maxX : b2d.maxY;
        const y1 = toY(maxBCoord);
        const y2 = toY(minBCoord);
        const hBar = Math.max(1, y2 - y1);
        svg.push(
          '<rect x="' + (cx - slotW * 0.5).toFixed(2) + '" y="' + y1.toFixed(2) + '" width="' + slotW.toFixed(2) + '" height="' + hBar.toFixed(2) + '" ' +
          'fill="' + col + '" fill-opacity="' + op + '" stroke="' + col + '" stroke-width="' + (isCurr ? '1.5' : '0.7') + '"' + dash + ' vector-effect="non-scaling-stroke" />'
        );
      } else if (s.puzzleSeries === 'B') {
        const cy = toY(s.coord);
        const minACoord = infoB.uAxis === 'x' ? b2d.minX : b2d.minY;
        const maxACoord = infoB.uAxis === 'x' ? b2d.maxX : b2d.maxY;
        const x1 = toX(minACoord);
        const x2 = toX(maxACoord);
        const wBar = Math.max(1, x2 - x1);
        svg.push(
          '<rect x="' + x1.toFixed(2) + '" y="' + (cy - slotW * 0.5).toFixed(2) + '" width="' + wBar.toFixed(2) + '" height="' + slotW.toFixed(2) + '" ' +
          'fill="' + col + '" fill-opacity="' + op + '" stroke="' + col + '" stroke-width="' + (isCurr ? '1.5' : '0.7') + '"' + dash + ' vector-effect="non-scaling-stroke" />'
        );
      }
    });

    // Barra lateral de cotas Z cuando el modo 3 Ejes (X × Y × Z) está activo
    if (hasZPanel && cfg.axisC) {
      const zx = padX + spanA + zGap;
      const spanC = Math.max(20, state.dimsMM[cfg.axisC] || 100);
      const halfC = spanC * 0.5;
      const toZY = (coordC) => (padY + (spanB * (1 - (Number(coordC) + halfC) / spanC)));

      svg.push(
        '<rect x="' + zx.toFixed(2) + '" y="' + padY.toFixed(2) + '" width="' + zGaugeW.toFixed(2) + '" height="' + spanB.toFixed(2) + '" ' +
        'fill="none" stroke="' + frameCol + '" stroke-width="0.9" stroke-dasharray="2,2" vector-effect="non-scaling-stroke" rx="2" />'
      );
      svg.push(
        '<text x="' + (zx + zGaugeW * 0.5).toFixed(2) + '" y="' + (padY + 5).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-family="monospace, sans-serif" font-weight="bold" font-size="' + miniFont + '" fill="' + subCol + '">EJE ' + cfg.axisC.toUpperCase() + '</text>'
      );

      slicesCAll.forEach((sc) => {
        const kIdx = activeSlices.findIndex((item) => item.index === sc.index);
        const isDone = kIdx !== -1 && kIdx < stepIdx;
        const isCurr = kIdx === stepIdx;
        const col = isCurr ? currCol : (isDone ? doneCol : pendCol);
        const zy = toZY(sc.coord);
        const dash = (!isCurr && !isDone) ? ' stroke-dasharray="2,1.5"' : '';
        svg.push(
          '<line x1="' + (zx + 2).toFixed(2) + '" y1="' + zy.toFixed(2) + '" x2="' + (zx + zGaugeW * 0.52).toFixed(2) + '" y2="' + zy.toFixed(2) + '" ' +
          'stroke="' + col + '" stroke-width="' + (isCurr ? '2.2' : '1.2') + '"' + dash + ' vector-effect="non-scaling-stroke" />'
        );
        svg.push(
          '<text x="' + (zx + zGaugeW * 0.56).toFixed(2) + '" y="' + zy.toFixed(2) + '" text-anchor="start" dominant-baseline="central" ' +
          'font-family="monospace, sans-serif" font-weight="' + (isCurr ? 'bold' : 'normal') + '" font-size="' + miniFont + '" fill="' + col + '">' +
          escapeGuideXml(sc.puzzleCode || '') + '</text>'
        );
      });
    }

    // Destacar los puntos de cruce (ranuras activas) de la costilla/planta actual:
    // Verde = encaja con pieza ya montada · Ámbar = cruce futuro
    const currentActiveSlots = (slice.puzzleSlots || slice.slots || []).filter((sl) => sl && !sl.skippedForAntiShear);
    if (currentActiveSlots.length > 0) {
      const nodeR = Math.max(1.8, Math.min(spanA, spanB) * 0.024).toFixed(2);
      currentActiveSlots.forEach((sl) => {
        const targetSlice = (typeof sl.targetSliceIndex === 'number' && state.slices) ? state.slices[sl.targetSliceIndex] : null;
        if (!targetSlice) return;
        let nx = null;
        let ny = null;
        if (slice.puzzleSeries === 'A' && targetSlice.puzzleSeries === 'B') {
          nx = toX(slice.coord);
          ny = toY(targetSlice.coord);
        } else if (slice.puzzleSeries === 'B' && targetSlice.puzzleSeries === 'A') {
          nx = toX(targetSlice.coord);
          ny = toY(slice.coord);
        } else if (slice.puzzleSeries === 'C' && targetSlice.puzzleSeries === 'A') {
          nx = toX(targetSlice.coord);
          ny = toY(sl.vMid);
        } else if (slice.puzzleSeries === 'C' && targetSlice.puzzleSeries === 'B') {
          nx = toX(sl.vMid);
          ny = toY(targetSlice.coord);
        } else if (slice.puzzleSeries === 'A' && targetSlice.puzzleSeries === 'C') {
          nx = toX(slice.coord);
          ny = toY(sl.vMid);
        } else if (slice.puzzleSeries === 'B' && targetSlice.puzzleSeries === 'C') {
          nx = toX(sl.vMid);
          ny = toY(slice.coord);
        }
        if (nx === null || ny === null || !Number.isFinite(nx) || !Number.isFinite(ny)) return;
        const isTargetMounted = mountedIdxSet.has(targetSlice.index);
        const nodeCol = isTargetMounted ? '#10b981' : '#fbbf24';
        svg.push(
          '<circle cx="' + nx.toFixed(2) + '" cy="' + ny.toFixed(2) + '" r="' + nodeR + '" ' +
          'fill="' + nodeCol + '" stroke="#0f172a" stroke-width="1.0" vector-effect="non-scaling-stroke" />'
        );
      });
    }

    const axesHeader = cfg.is3Axes
      ? (cfg.axisA.toUpperCase() + ' × ' + cfg.axisB.toUpperCase() + ' × ' + cfg.axisC.toUpperCase())
      : (cfg.axisA.toUpperCase() + ' × ' + cfg.axisB.toUpperCase());
    svg.push(
      '<text x="' + (vbW * 0.5).toFixed(2) + '" y="' + (padY * 0.52).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" ' +
      'font-family="monospace, sans-serif" font-weight="bold" font-size="' + lblFont + '" fill="' + subCol + '">' +
      'RETÍCULA (' + axesHeader + ') — ' + escapeGuideXml(slice.puzzleCode || '') + '</text>'
    );
    svg.push(
      '<text x="' + (vbW * 0.5).toFixed(2) + '" y="' + (padY + spanB + padY * 0.55).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" ' +
      'font-family="monospace, sans-serif" font-size="' + lblFont + '" fill="' + textCol + '">' +
      '● Verde: encaja ahora · ● Ámbar: cruce futuro</text>'
    );

    svg.push('</svg>');
    return svg.join('');
  }

  const docBounds = getModelBounds2D();
  const minX = docBounds.minX;
  const docW = Math.max(10, docBounds.width);
  const totalLayers = activeSlices.length;
  const layerT = Math.max(1, state.thickness);
  const totalH = Math.max(15, totalLayers * layerT);

  const padX = Math.max(16, docW * 0.14);
  const padY = Math.max(14, totalH * 0.12);
  const vbW = docW + padX * 2;
  const vbH = totalH + padY * 2;

  const toX = (x) => (padX + (Number(x) - minX));
  // Altura medida desde la mesa inferior (step = 0 abajo, step = totalLayers - 1 arriba)
  const toYFromZ = (zBottom) => (padY + (totalH - zBottom));

  const bgCanvas = isLight ? '#f8fafc' : '#090d16';
  const baseLineCol = isLight ? '#475569' : '#64748b';
  const doneFill = '#10b981';
  const doneStroke = isLight ? '#059669' : '#047857';
  const currFill = '#f59e0b';
  const currStroke = isLight ? '#d97706' : '#fbbf24';
  const pendingStroke = isLight ? '#94a3b8' : '#334155';
  const textCol = isLight ? '#0f172a' : '#f8fafc';
  const subTextCol = isLight ? '#475569' : '#94a3b8';

  const svg = [];
  svg.push(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW.toFixed(2) + ' ' + vbH.toFixed(2) + '" ' +
    'style="width:100%;max-height:' + maxH + 'px;height:auto;display:block;background:' + bgCanvas + ';border-radius:8px;">'
  );

  // Línea de mesa de apoyo inferior (Base = 0.0 mm)
  const baseY = toYFromZ(0).toFixed(2);
  svg.push(
    '<line x1="' + (padX * 0.4).toFixed(2) + '" y1="' + baseY + '" x2="' + (vbW - padX * 0.4).toFixed(2) + '" y2="' + baseY + '" ' +
    'stroke="' + baseLineCol + '" stroke-width="1.8" vector-effect="non-scaling-stroke" />'
  );

  // Varillas guía verticales si están activas
  if (state.rodCount > 0 && typeof getAlignmentHoles2D === 'function') {
    const refRods = getAlignmentHoles2D(slice);
    const rodW = Math.max(0.8, state.rodDiameter);
    refRods.forEach((r) => {
      const rx = (toX(r.x) - rodW * 0.5).toFixed(2);
      const ry = toYFromZ(totalH + layerT * 0.4).toFixed(2);
      const rh = (totalH + layerT * 0.4).toFixed(2);
      svg.push(
        '<rect x="' + rx + '" y="' + ry + '" width="' + rodW.toFixed(2) + '" height="' + rh + '" ' +
        'fill="#06b6d4" fill-opacity="0.28" stroke="#06b6d4" stroke-width="0.8" vector-effect="non-scaling-stroke" />'
      );
    });
  }

  // Dibujar cada capa de abajo (k=0) hacia arriba (k=totalLayers-1)
  activeSlices.forEach((s, k) => {
    const zTop = (k + 1) * layerT;
    const yTop = toYFromZ(zTop);
    const hRect = Math.max(0.4, layerT);

    // Extraer intervalos horizontales [minX, maxX] de cada contorno exterior de esta lámina
    const outerSpans = [];
    (s.loops || []).forEach((loop) => {
      if (loop.isHole || !loop.points || loop.points.length < 3) return;
      let lMin = Infinity;
      let lMax = -Infinity;
      loop.points.forEach((pt) => {
        if (pt.x < lMin) lMin = pt.x;
        if (pt.x > lMax) lMax = pt.x;
      });
      if (lMax > lMin) outerSpans.push({ minX: lMin, maxX: lMax });
    });

    outerSpans.forEach((sp) => {
      const rx = toX(sp.minX).toFixed(2);
      const rw = Math.max(1, sp.maxX - sp.minX).toFixed(2);
      const ry = yTop.toFixed(2);
      const rh = hRect.toFixed(2);

      if (k < stepIdx) {
        // Capa inferior ya montada
        svg.push(
          '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" ' +
          'fill="' + doneFill + '" fill-opacity="' + (isLight ? '0.55' : '0.62') + '" ' +
          'stroke="' + doneStroke + '" stroke-width="0.8" vector-effect="non-scaling-stroke" />'
        );
      } else if (k === stepIdx) {
        // Capa actual que se está colocando en este paso
        svg.push(
          '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" ' +
          'fill="' + currFill + '" fill-opacity="0.92" ' +
          'stroke="' + currStroke + '" stroke-width="1.6" vector-effect="non-scaling-stroke" />'
        );
      } else {
        // Capas superiores pendientes
        svg.push(
          '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" ' +
          'fill="none" stroke="' + pendingStroke + '" stroke-width="0.65" stroke-dasharray="2,2" vector-effect="non-scaling-stroke" />'
        );
      }
    });
  });

  // Indicador de nivel de la capa actual
  const currZMid = (stepIdx + 0.5) * layerT;
  const currYMid = toYFromZ(currZMid).toFixed(2);
  const accumH = ((stepIdx + 1) * layerT).toFixed(1);
  const lblFont = Math.max(6.2, Math.min(vbW, vbH) * 0.042).toFixed(1);

  svg.push(
    '<line x1="' + (padX * 0.5).toFixed(2) + '" y1="' + currYMid + '" x2="' + (vbW - padX * 0.5).toFixed(2) + '" y2="' + currYMid + '" ' +
    'stroke="#f59e0b" stroke-width="1.0" stroke-dasharray="3,2" vector-effect="non-scaling-stroke" />'
  );
  svg.push(
    '<text x="' + (vbW - padX * 0.25).toFixed(2) + '" y="' + currYMid + '" text-anchor="end" dominant-baseline="central" ' +
    'font-family="monospace, sans-serif" font-weight="bold" font-size="' + lblFont + '" fill="' + (isLight ? '#b45309' : '#fbbf24') + '">' +
    '◀ #' + (slice.index + 1) + ' (' + accumH + ' mm)</text>'
  );

  // Título superior y etiqueta de mesa inferior
  svg.push(
    '<text x="' + (vbW * 0.5).toFixed(2) + '" y="' + (padY * 0.52).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" ' +
    'font-family="monospace, sans-serif" font-weight="bold" font-size="' + lblFont + '" fill="' + subTextCol + '">' +
    'ALZADO APILADO: PASO ' + (stepIdx + 1) + ' / ' + totalLayers + ' (EJE ' + state.axis.toUpperCase() + ')</text>'
  );
  svg.push(
    '<text x="' + (vbW * 0.5).toFixed(2) + '" y="' + (toYFromZ(0) + padY * 0.55).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" ' +
    'font-family="monospace, sans-serif" font-size="' + lblFont + '" fill="' + textCol + '">' +
    '▲ MESA / BASE INFERIOR (Lámina #1)</text>'
  );

  svg.push('</svg>');
  return svg.join('');
}

function toggleGuideIllustrations() {
  state.guideShowIllustrations = !state.guideShowIllustrations;
  const btn = document.getElementById('btnToggleGuideIllustrations');
  if (btn) {
    if (state.guideShowIllustrations) {
      btn.textContent = '📐 Planos Vectoriales: ON';
      btn.className = 'px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold transition';
    } else {
      btn.textContent = '📐 Planos Vectoriales: OFF';
      btn.className = 'px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-semibold transition';
    }
  }
  renderAssemblyGuideModalContent();
}

// =========================================================================
// MODAL DE DETALLE DE CONTENIDO POR TABLERO
// =========================================================================
function openBoardInfoModal(boardIdx) {
  if (!state.nestingEnabled) {
    setNestingEnabled(true);
  }
  const targetIdx = typeof boardIdx === 'number' ? boardIdx : state.activeBoardIndex;
  if (state.nestedBoards.length > 0) {
    state.activeBoardIndex = Math.max(0, Math.min(state.nestedBoards.length - 1, targetIdx));
    const slider = document.getElementById('currentSliceSlider');
    if (slider) slider.value = state.activeBoardIndex;
    update2DInspectorHeader();
    highlightActiveCardInStrip();
    render2DSlice();
  }

  renderBoardInfoModalContent(state.activeBoardIndex);
  const modal = document.getElementById('boardInfoModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeBoardInfoModal() {
  const modal = document.getElementById('boardInfoModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function selectBoardFromModal(bIdx) {
  selectActiveBoard(bIdx);
  renderBoardInfoModalContent(state.activeBoardIndex);
}

function inspectSliceFromBoardModal(sliceIdx, bIdx) {
  state.activeSliceIndex = sliceIdx;
  state.activeBoardIndex = bIdx;
  const slider = document.getElementById('currentSliceSlider');
  if (slider) slider.value = bIdx;
  update2DInspectorHeader();
  update3DSlicesTransforms();
  highlightActiveCardInStrip();
  render2DSlice();
  closeBoardInfoModal();
}

function renderBoardInfoModalContent(bIdx) {
  const tabsBar = document.getElementById('boardInfoTabsBar');
  const metricsGrid = document.getElementById('boardInfoMetricsGrid');
  const listContainer = document.getElementById('boardInfoListContainer');
  const titleEl = document.getElementById('boardInfoModalTitle');
  const subEl = document.getElementById('boardInfoModalSub');

  const f = getUnitFactor();
  const dec = state.unit === 'm' ? 3 : (state.unit === 'cm' ? 1 : 1);
  const u = state.unit;

  if (state.nestedBoards.length === 0) {
    titleEl.textContent = 'Detalle del Tablero — Sin piezas';
    subEl.textContent = 'No hay islas empaquetadas con la configuración actual';
    tabsBar.innerHTML = '';
    metricsGrid.innerHTML = '';
    listContainer.innerHTML =
      '<div class="p-6 text-center text-xs text-rose-400 bg-rose-950/20 border border-rose-500/30 rounded-xl">' +
      (state.unfitIslandsCount > 0
        ? '⚠️ Ninguna pieza cabe en el tamaño de tablero actual (' + state.unfitIslandsCount + ' islas superan las medidas del tablero).'
        : 'No hay lascas seleccionadas para distribuir en el tablero.') +
      '</div>';
    return;
  }

  const board = state.nestedBoards[bIdx] || state.nestedBoards[0];
  titleEl.textContent = 'Detalle de Contenido — Tablero #' + (board.boardIndex + 1) + ' de ' + state.nestedBoards.length;
  subEl.textContent =
    'Dimensiones del tablero: ' + (board.width / f).toFixed(dec) + ' × ' + (board.height / f).toFixed(dec) + ' ' + u +
    ' (Margen: ' + board.margin + ' mm | Separación: ' + state.nestSpacingMM + ' mm)';

  // 1. Pestañas para cambiar entre tableros si hay varios
  tabsBar.innerHTML = '';
  state.nestedBoards.forEach((b, idx) => {
    const btn = document.createElement('button');
    const isCurrent = idx === board.boardIndex;
    btn.className = isCurrent
      ? 'px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs font-bold shrink-0 transition'
      : 'px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium shrink-0 transition';
    btn.textContent = 'Tablero #' + (idx + 1) + ' (' + b.placements.length + ' islas)';
    btn.onclick = () => selectBoardFromModal(idx);
    tabsBar.appendChild(btn);
  });

  // 2. Agrupar las islas de este tablero por número de lámina (lasca)
  const sliceGroupsMap = new Map();
  board.placements.forEach((pl) => {
    const sIdx = pl.island.sliceIndex;
    if (!sliceGroupsMap.has(sIdx)) {
      sliceGroupsMap.set(sIdx, {
        sliceIndex: sIdx,
        coord: state.slices[sIdx] ? state.slices[sIdx].coord : 0,
        totalIslandsInSlice: pl.island.totalIslandsInSlice,
        placements: []
      });
    }
    sliceGroupsMap.get(sIdx).placements.push(pl);
  });

  const isPuzzle = state.constructionMode === 'puzzle3d';
  const sliceGroups = Array.from(sliceGroupsMap.values()).sort((a, b) => a.sliceIndex - b.sliceIndex);
  const uniqueSlicesNums = sliceGroups.map((g) => {
    const sl = state.slices[g.sliceIndex];
    return (isPuzzle && sl && sl.puzzleCode) ? sl.puzzleCode : ('#' + (g.sliceIndex + 1));
  }).join(', ');

  // 3. Resumen de métricas del tablero
  const modeSummaryTitle = isPuzzle ? ('Puzzle 3D (' + state.puzzleAxes.toUpperCase() + ')') : ('Eje ' + state.axis.toUpperCase());
  const modeSummarySub = isPuzzle
    ? ('Espesor: ' + state.puzzleMaterialThicknessMM.toFixed(2) + ' mm (Sin cola)')
    : (state.thickness.toFixed(2) + ' mm / lámina');

  metricsGrid.innerHTML =
    '<div class="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5">' +
      '<span class="text-[10px] text-slate-400 block uppercase font-bold">' + (isPuzzle ? 'Costillas Presentes' : 'Láminas Presentes') + '</span>' +
      '<span class="text-sm font-bold text-sky-300">' + sliceGroups.length + (isPuzzle ? ' costilla(s)' : ' lámina(s)') + '</span>' +
      '<span class="text-[10px] text-slate-400 truncate block" title="' + uniqueSlicesNums + '">' + uniqueSlicesNums + '</span>' +
    '</div>' +
    '<div class="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5">' +
      '<span class="text-[10px] text-slate-400 block uppercase font-bold">Total Islas / Piezas</span>' +
      '<span class="text-sm font-bold text-emerald-300">' + board.placements.length + ' pieza(s)</span>' +
      '<span class="text-[10px] text-slate-400 block">Anidadas en este tablero</span>' +
    '</div>' +
    '<div class="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5">' +
      '<span class="text-[10px] text-slate-400 block uppercase font-bold">Aprovechamiento</span>' +
      '<span class="text-sm font-bold text-amber-300">' + board.efficiency.toFixed(1) + '%</span>' +
      '<span class="text-[10px] text-slate-400 block">Área: ' + (board.usedArea / 100).toFixed(1) + ' cm²</span>' +
    '</div>' +
    '<div class="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5">' +
      '<span class="text-[10px] text-slate-400 block uppercase font-bold">Sistema y Grosor</span>' +
      '<span class="text-sm font-bold text-indigo-300">' + modeSummaryTitle + '</span>' +
      '<span class="text-[10px] text-slate-400 block">' + modeSummarySub + '</span>' +
    '</div>';

  // 4. Construir vista vectorial del tablero + listado detallado por lámina
  listContainer.innerHTML = '';

  const vectorPreviewDiv = document.createElement('div');
  vectorPreviewDiv.className = 'p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5';
  vectorPreviewDiv.innerHTML =
    '<div class="flex items-center justify-between text-[11px]">' +
      '<span class="font-bold text-emerald-400">📐 Mapa Vectorial del Tablero #' + (board.boardIndex + 1) + '</span>' +
      '<span class="text-slate-400">' + (isPuzzle ? ('Escala real 1:1 · Azul: Serie A ⊔ · Ámbar: Serie B ⊓' + (state.puzzleAxes === 'xyz' ? ' · Verde: Serie C ⊞ (Plantas Z)' : '')) : ('Escala real 1:1 · Color gradual de base (#1) a cima (#' + state.slices.length + ')')) + '</span>' +
    '</div>' +
    generateBoardIllustrationSVG(board, { highlightSliceIndex: null, theme: 'dark', maxHeightPx: 220 });
  listContainer.appendChild(vectorPreviewDiv);

  if (state.clippedIslandsCount > 0) {
    const clipInfoDiv = document.createElement('div');
    clipInfoDiv.className = 'p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between';
    clipInfoDiv.innerHTML =
      '<span>✂️ Se han incluido <strong>' + state.clippedIslandsCount + ' isla(s)</strong> mayores que el tablero recortando la parte que sobresalía.</span>';
    listContainer.appendChild(clipInfoDiv);
  }

  if (state.unfitIslandsCount > 0) {
    const warnDiv = document.createElement('div');
    warnDiv.className = 'p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2';
    warnDiv.innerHTML =
      '<span>⚠️ Hay <strong>' + state.unfitIslandsCount + ' isla(s)</strong> cuyas dimensiones superan el tamaño del tablero y no se han incluido.</span>' +
      '<button onclick="setNestClipOversized(true); renderBoardInfoModalContent(state.activeBoardIndex);" class="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold transition">' +
        '✂️ Recortar e incluir' +
      '</button>';
    listContainer.appendChild(warnDiv);
  }

  sliceGroups.forEach((group) => {
    const isCompleteInThisBoard = group.placements.length === group.totalIslandsInSlice;
    const isActiveSlice = group.sliceIndex === state.activeSliceIndex;
    const sliceObj = state.slices[group.sliceIndex];
    const baseSliceCode = (isPuzzle && sliceObj && sliceObj.puzzleCode) ? sliceObj.puzzleCode : ('#' + (group.sliceIndex + 1));
    const sliceAxisName = ((sliceObj && sliceObj.sliceAxis) || state.axis).toUpperCase();

    const card = document.createElement('div');
    card.className =
      'rounded-xl border p-3 transition cursor-pointer ' +
      (isActiveSlice
        ? 'bg-sky-500/15 border-sky-500/60'
        : 'bg-slate-800/50 hover:bg-slate-800 border-slate-700/80');
    card.onclick = () => inspectSliceFromBoardModal(group.sliceIndex, board.boardIndex);

    const statusBadge = isCompleteInThisBoard
      ? '<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">Completa (' + group.placements.length + '/' + group.totalIslandsInSlice + ' islas)</span>'
      : '<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">Parcial en este tablero (' + group.placements.length + ' de ' + group.totalIslandsInSlice + ' islas)</span>';

    let islandsRowsHTML = '';
    group.placements.forEach((pl) => {
      const isl = pl.island;
      const islandBase = (isPuzzle && isl.puzzleCode) ? isl.puzzleCode : ('#' + (isl.sliceIndex + 1));
      const islandCode = isl.customCode || (isl.totalIslandsInSlice > 1
        ? islandBase + '.' + (isl.islandIdxInSlice + 1)
        : islandBase);

      let guideTag = '<span class="text-slate-400">Sin guía</span>';
      if (isPuzzle) {
        const sCount = sliceObj && sliceObj.puzzleSlots ? sliceObj.puzzleSlots.filter((sl) => sl && !sl.skippedForAntiShear).length : 0;
        if (isl.puzzleSeries === 'C') {
          guideTag = '<span class="text-emerald-300 font-semibold">[Serie C ⊞ · ' + sCount + ' ranura(s)]</span>';
        } else if (isl.puzzleSeries === 'B') {
          guideTag = '<span class="text-amber-300 font-semibold">[Serie B ⊓ · ' + sCount + ' ranura(s)]</span>';
        } else {
          guideTag = '<span class="text-sky-300 font-semibold">[Serie A ⊔ · ' + sCount + ' ranura(s)]</span>';
        }
      } else {
        const hasSup = state.includeNextSliceGuide && pl.upperPolys && pl.upperPolys.length > 0;
        const hasInf = state.includePrevSliceGuide && pl.lowerPolys && pl.lowerPolys.length > 0;
        if (hasSup && hasInf) guideTag = '<span class="text-emerald-300 font-semibold">Ambas (Sup+Inf)</span>';
        else if (hasSup) guideTag = '<span class="text-amber-300 font-semibold">Guía Sup (#N+1)</span>';
        else if (hasInf) guideTag = '<span class="text-fuchsia-300 font-semibold">Guía Inf (#N-1)</span>';
      }

      const rotTag = pl.rotated
        ? '<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">Rotada 90°</span>'
        : '<span class="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 text-[10px]">0° Original</span>';

      const clipTag = pl.isClippedToBoard
        ? '<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-semibold" title="Tamaño original antes de recortar: ' + (pl.origWidth / f).toFixed(dec) + ' × ' + (pl.origHeight / f).toFixed(dec) + ' ' + u + '">✂️ Recortada (Orig: ' + (pl.origWidth / f).toFixed(dec) + '×' + (pl.origHeight / f).toFixed(dec) + ')</span>'
        : '';

      islandsRowsHTML +=
        '<div class="flex flex-wrap items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px]">' +
          '<div class="flex items-center gap-2">' +
            '<span class="font-mono font-bold text-emerald-400">' + islandCode + '</span>' +
            '<span class="text-slate-300">Medida: <strong>' + (pl.w / f).toFixed(dec) + ' × ' + (pl.h / f).toFixed(dec) + ' ' + u + '</strong></span>' +
            clipTag +
            (pl.holes.length > 0 ? '<span class="text-sky-400 text-[10px]">(' + pl.holes.length + ' hueco' + (pl.holes.length > 1 ? 's' : '') + ')</span>' : '') +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            guideTag +
            rotTag +
            '<span class="text-[10px] font-mono text-slate-400">Pos: (' + (pl.x / f).toFixed(dec) + ', ' + (pl.y / f).toFixed(dec) + ')</span>' +
          '</div>' +
        '</div>';
    });

    const headerBadgeBg = (isPuzzle && sliceObj && sliceObj.puzzleSeries === 'C')
      ? 'bg-emerald-600'
      : ((isPuzzle && sliceObj && sliceObj.puzzleSeries === 'B') ? 'bg-amber-600' : 'bg-sky-600');
    card.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-2">' +
        '<div class="flex items-center gap-2">' +
          '<span class="text-xs font-bold text-white px-2 py-0.5 rounded ' + headerBadgeBg + '">' + (isPuzzle ? ('Costilla ' + baseSliceCode) : ('Lámina ' + baseSliceCode)) + '</span>' +
          '<span class="text-xs font-mono text-sky-300">' + sliceAxisName + ' = ' + group.coord.toFixed(2) + ' mm</span>' +
        '</div>' +
        '<div class="flex items-center gap-2">' +
          statusBadge +
          '<span class="text-[11px] text-sky-400 hover:underline font-medium">Ver en 3D/2D →</span>' +
        '</div>' +
      '</div>' +
      '<div class="space-y-1">' +
        islandsRowsHTML +
      '</div>';

    listContainer.appendChild(card);
  });
}

// =========================================================================
// GUÍA ILUSTRADA DE CORTE / IMPRESIÓN Y MONTAJE PASO A PASO (DE ABAJO A ARRIBA)
// =========================================================================
function openAssemblyGuideModal() {
  if (!state.nestingEnabled) {
    setNestingEnabled(true);
  } else {
    recomputeBoardNesting();
  }
  syncPuzzleGuideOrderUI();
  renderAssemblyGuideModalContent();
  const modal = document.getElementById('assemblyGuideModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function syncPuzzleGuideOrderUI() {
  const isPuzzle = state.constructionMode === 'puzzle3d';
  const ctrl = document.getElementById('puzzleGuideOrderControl');
  if (ctrl) {
    ctrl.classList.toggle('hidden', !isPuzzle);
    ctrl.classList.toggle('flex', isPuzzle);
  }
  const mode = state.puzzleGuideOrderMode === 'sequential' ? 'sequential' : 'structural';
  const btnStruct = document.getElementById('btnGuideOrder_structural');
  const btnSeq = document.getElementById('btnGuideOrder_sequential');
  if (btnStruct) {
    btnStruct.className = mode === 'structural'
      ? 'px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold transition'
      : 'px-2 py-0.5 rounded-full text-slate-400 hover:text-white font-medium transition';
  }
  if (btnSeq) {
    btnSeq.className = mode === 'sequential'
      ? 'px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold transition'
      : 'px-2 py-0.5 rounded-full text-slate-400 hover:text-white font-medium transition';
  }
}

function setPuzzleGuideOrderMode(mode) {
  state.puzzleGuideOrderMode = mode === 'sequential' ? 'sequential' : 'structural';
  syncPuzzleGuideOrderUI();
  renderAssemblyGuideModalContent();
}

function closeAssemblyGuideModal() {
  const modal = document.getElementById('assemblyGuideModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function switchAssemblyGuideTab(tab) {
  state.assemblyGuideTab = tab;
  ['all', 'cutting', 'assembly'].forEach((k) => {
    const btn = document.getElementById('guideTab_' + k);
    if (!btn) return;
    if (k === tab) {
      btn.className = 'px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500 text-amber-300 text-xs font-bold transition';
    } else {
      btn.className = 'px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium transition';
    }
  });
  renderAssemblyGuideModalContent();
}

function toggleSliceAssembledCheck(sliceIdx, checked) {
  state.assembledSlicesDone[sliceIdx] = Boolean(checked);
  renderAssemblyGuideModalContent();
}

function resetAssemblyChecklist() {
  state.assembledSlicesDone = {};
  renderAssemblyGuideModalContent();
}

function jumpToSliceAndBoardFromGuide(sliceIdx, boardIdx) {
  state.activeSliceIndex = sliceIdx;
  if (typeof boardIdx === 'number' && boardIdx >= 0 && boardIdx < state.nestedBoards.length) {
    state.activeBoardIndex = boardIdx;
    const slider = document.getElementById('currentSliceSlider');
    if (slider) slider.value = boardIdx;
  }
  update2DInspectorHeader();
  update3DSlicesTransforms();
  highlightActiveCardInStrip();
  render2DSlice();
  closeAssemblyGuideModal();
}

// =========================================================================
// MOTOR DE ORDENACIÓN ESTRUCTURAL PARA PUZZLE 3D (OPCIÓN A) Y DIRECCIONES 3D
// =========================================================================

function getActivePuzzleSlotsForGuide(slice, selectedIndexSet) {
  if (!slice) return [];
  const raw = slice.puzzleSlots || slice.slots || [];
  return raw.filter((sl) => sl && !sl.skippedForAntiShear && (!selectedIndexSet || selectedIndexSet.has(sl.targetSliceIndex)));
}

function getPuzzleSlotWorldDirection(sliceAxis, sl) {
  const ax = String(sliceAxis || 'x').toLowerCase();
  const vAxis2D = sl && sl.vAxis ? String(sl.vAxis).toLowerCase() : 'y';
  const openPos = sl ? Boolean(sl.openPositive) : true;

  let worldAxis = 'z';
  if (ax === 'x') {
    worldAxis = vAxis2D === 'y' ? 'z' : 'y';
  } else if (ax === 'y') {
    worldAxis = vAxis2D === 'y' ? 'z' : 'x';
  } else {
    worldAxis = vAxis2D === 'y' ? 'y' : 'x';
  }

  if (worldAxis === 'z') {
    return {
      worldAxis: 'z',
      positive: openPos,
      isVertical: true,
      openLabel: openPos ? 'ARRIBA (+Z ⊔)' : 'ABAJO (-Z ⊓)',
      slideDirLabel: openPos ? 'desde abajo hacia arriba (↑)' : 'de arriba hacia abajo (↓)'
    };
  }
  const AX = worldAxis.toUpperCase();
  return {
    worldAxis: worldAxis,
    positive: openPos,
    isVertical: false,
    openLabel: (openPos ? '+' : '-') + AX,
    slideDirLabel: 'en eje ' + AX + ' (desde ' + (openPos ? '-' : '+') + AX + ' hacia ' + (openPos ? '+' : '-') + AX + ')'
  };
}

function summarizeSliceSlotDirections(slice, activeSlots) {
  if (!activeSlots || activeSlots.length === 0) return 'Sin ranuras activas';
  const ax = slice && slice.sliceAxis ? slice.sliceAxis : 'x';
  const labels = [];
  const seen = new Set();
  activeSlots.forEach((sl) => {
    const dir = getPuzzleSlotWorldDirection(ax, sl);
    if (!seen.has(dir.openLabel)) {
      seen.add(dir.openLabel);
      labels.push(dir.openLabel);
    }
  });
  return labels.join(' y ');
}

function sortPuzzleSlicesCenterOut(list, refCoord) {
  if (!list || list.length <= 1) return (list || []).slice();
  const center = Number.isFinite(refCoord) ? refCoord : 0;
  const rightSide = list
    .filter((s) => Number(s.coord) >= center)
    .sort((a, b) => Math.abs(a.coord - center) - Math.abs(b.coord - center) || (a.coord - b.coord));
  const leftSide = list
    .filter((s) => Number(s.coord) < center)
    .sort((a, b) => Math.abs(a.coord - center) - Math.abs(b.coord - center) || (b.coord - a.coord));
  const out = [];
  const maxLen = Math.max(rightSide.length, leftSide.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < rightSide.length) out.push(rightSide[i]);
    if (i < leftSide.length) out.push(leftSide[i]);
  }
  return out;
}

function orderPuzzleSlicesForAssembly(selectedSlices, mode) {
  const effectiveMode = mode === 'sequential' ? 'sequential' : 'structural';
  const sliceByIndex = new Map();
  const selectedIndexSet = new Set();
  selectedSlices.forEach((s) => {
    sliceByIndex.set(s.index, s);
    selectedIndexSet.add(s.index);
  });

  const activeSlotsByIdx = new Map();
  selectedSlices.forEach((s) => {
    activeSlotsByIdx.set(s.index, getActivePuzzleSlotsForGuide(s, selectedIndexSet));
  });

  const connects = (s1, s2) => {
    if (!s1 || !s2) return false;
    const slots1 = activeSlotsByIdx.get(s1.index) || [];
    for (let i = 0; i < slots1.length; i++) {
      if (slots1[i].targetSliceIndex === s2.index) return true;
    }
    return false;
  };

  const countCrossesWithList = (s, list) => {
    let cnt = 0;
    for (let i = 0; i < list.length; i++) {
      if (connects(s, list[i])) cnt++;
    }
    return cnt;
  };

  const orderedEntries = []; // [{ slice, phaseId, phaseTitle, phaseSubtitle, roleKind }]
  const placedSet = new Set();
  const pushEntry = (slice, phaseId, phaseTitle, phaseSubtitle, roleKind) => {
    if (!slice || placedSet.has(slice.index)) return;
    placedSet.add(slice.index);
    orderedEntries.push({ slice, phaseId, phaseTitle, phaseSubtitle, roleKind });
  };

  const bySeriesAndCoord = (a, b) => {
    const sa = typeof a.seriesIndex === 'number' ? a.seriesIndex : a.index;
    const sb = typeof b.seriesIndex === 'number' ? b.seriesIndex : b.index;
    return sa - sb || (a.coord - b.coord);
  };

  const allA = selectedSlices.filter((s) => s.puzzleSeries === 'A' && !s.isPuzzleSolidCap).sort(bySeriesAndCoord);
  const allB = selectedSlices.filter((s) => s.puzzleSeries === 'B' && !s.isPuzzleSolidCap).sort(bySeriesAndCoord);
  const allC = selectedSlices.filter((s) => s.puzzleSeries === 'C' && !s.isPuzzleSolidCap).sort((a, b) => a.coord - b.coord);
  const solidCaps = selectedSlices.filter((s) => Boolean(s.isPuzzleSolidCap));

  if (effectiveMode === 'sequential') {
    const seqSeries = [
      { list: allA, id: 'seq_a', title: 'Fase 1 · Serie A', sub: 'Costillas primarias en orden secuencial', role: 'seq_a' },
      { list: allB, id: 'seq_b', title: 'Fase 2 · Serie B', sub: 'Costillas transversales en orden secuencial', role: 'seq_b' },
      { list: allC, id: 'seq_c', title: 'Fase 3 · Serie C (Plantas Z)', sub: 'Plantas horizontales del 3.er eje', role: 'seq_c' }
    ];
    seqSeries.forEach((grp) => {
      grp.list.forEach((s) => {
        pushEntry(s, grp.id, grp.title, grp.sub, s.isPuzzleSolidCap ? 'solid_cap' : (s.isFloatingAboveFloor ? 'floating' : grp.role));
      });
    });
    solidCaps.forEach((s) => {
      pushEntry(s, 'caps', 'Fase final · Tapas sólidas', 'Cierre sólido de extremos', 'solid_cap');
    });
    selectedSlices.forEach((s) => {
      if (!placedSet.has(s.index)) {
        pushEntry(s, 'other', 'Piezas adicionales', 'Costillas restantes', 'seq_a');
      }
    });
  } else {
    // MODO ESTRUCTURAL (OPCIÓN A):
    // Fase 1: Núcleo autoestable (cruz central A + B apoyada en mesa)
    // Fase 2: Armazón portante (A y B apoyadas en suelo, del centro hacia los extremos)
    // Fase 3: 3.er Eje / Plantas horizontales Z (de abajo hacia arriba)
    // Fase 4: Costillas autosustentantes flotantes y tapas sólidas
    const groundedA = allA.filter((s) => !s.isFloatingAboveFloor);
    const groundedB = allB.filter((s) => !s.isFloatingAboveFloor);
    const candA = groundedA.length > 0 ? groundedA : allA;
    const candB = groundedB.length > 0 ? groundedB : allB;

    const getCenterCoord = (list) => {
      if (!list || list.length === 0) return 0;
      let minC = Infinity;
      let maxC = -Infinity;
      list.forEach((s) => {
        if (s.coord < minC) minC = s.coord;
        if (s.coord > maxC) maxC = s.coord;
      });
      return (minC + maxC) * 0.5;
    };

    const midA = getCenterCoord(candA);
    const midB = getCenterCoord(candB);
    const spanCenterA = Math.max(10, (candA.length > 1 ? Math.abs(candA[candA.length - 1].coord - candA[0].coord) : 100));
    const spanCenterB = Math.max(10, (candB.length > 1 ? Math.abs(candB[candB.length - 1].coord - candB[0].coord) : 100));

    let coreA = null;
    let coreB = null;

    if (candA.length > 0 && candB.length > 0) {
      let bestScore = -Infinity;
      for (let i = 0; i < candA.length; i++) {
        const a = candA[i];
        const connA = countCrossesWithList(a, candB);
        const slotsA = (activeSlotsByIdx.get(a.index) || []).length;
        const normDistA = Math.abs(a.coord - midA) / spanCenterA;

        for (let j = 0; j < candB.length; j++) {
          const b = candB[j];
          const pairCrosses = connects(a, b) ? 1 : 0;
          const groundedBonus = (!a.isFloatingAboveFloor ? 1 : 0) + (!b.isFloatingAboveFloor ? 1 : 0);
          const connB = countCrossesWithList(b, candA);
          const slotsB = (activeSlotsByIdx.get(b.index) || []).length;
          const normDistB = Math.abs(b.coord - midB) / spanCenterB;
          const centerScore = Math.max(0, 2 - (normDistA + normDistB));
          const score =
            pairCrosses * 10000 +
            groundedBonus * 2000 +
            (connA + connB) * 50 +
            (slotsA + slotsB) * 10 +
            centerScore * 20;

          if (score > bestScore) {
            bestScore = score;
            coreA = a;
            coreB = b;
          }
        }
      }
    } else if (candA.length > 0) {
      coreA = sortPuzzleSlicesCenterOut(candA, midA)[0];
    } else if (candB.length > 0) {
      coreB = sortPuzzleSlicesCenterOut(candB, midB)[0];
    }

    const coreTitle = 'Fase 1 · Núcleo Autoestable';
    const coreSub = 'Cruz central apoyada en la mesa para sostener la pieza en pie desde el Paso 2';
    if (coreA && coreB) {
      if (coreA.isFloatingAboveFloor && !coreB.isFloatingAboveFloor) {
        pushEntry(coreB, 'core', coreTitle, coreSub, 'core_b');
        pushEntry(coreA, 'core', coreTitle, coreSub, 'core_a');
      } else {
        pushEntry(coreA, 'core', coreTitle, coreSub, 'core_a');
        pushEntry(coreB, 'core', coreTitle, coreSub, 'core_b');
      }
    } else if (coreA) {
      pushEntry(coreA, 'core', coreTitle, coreSub, 'core_a');
    } else if (coreB) {
      pushEntry(coreB, 'core', coreTitle, coreSub, 'core_b');
    }

    // Fase 2: Armazón portante (del centro hacia los extremos)
    const scafTitle = 'Fase 2 · Armazón Portante (centro → extremos)';
    const scafSub = 'Completar las costillas verticales apoyadas en la mesa equilibrando el peso hacia los lados';
    const refCoordA = coreA ? coreA.coord : midA;
    const refCoordB = coreB ? coreB.coord : midB;

    const remGroundedA = sortPuzzleSlicesCenterOut(
      groundedA.filter((s) => !placedSet.has(s.index)),
      refCoordA
    );
    const remGroundedA_withCore = coreB ? remGroundedA.filter((s) => connects(s, coreB)) : remGroundedA;
    const remGroundedA_withoutCore = coreB ? remGroundedA.filter((s) => !connects(s, coreB)) : [];

    remGroundedA_withCore.forEach((s) => {
      pushEntry(s, 'scaffold', scafTitle, scafSub, 'scaffold_a');
    });

    const mountedA = orderedEntries.filter((e) => e.slice.puzzleSeries === 'A').map((e) => e.slice);
    const remGroundedB = sortPuzzleSlicesCenterOut(
      groundedB.filter((s) => !placedSet.has(s.index)),
      refCoordB
    );
    const remGroundedB_connected = remGroundedB.filter((s) => countCrossesWithList(s, mountedA) > 0);
    const remGroundedB_rest = remGroundedB.filter((s) => countCrossesWithList(s, mountedA) === 0);

    remGroundedB_connected.forEach((s) => {
      pushEntry(s, 'scaffold', scafTitle, scafSub, 'scaffold_b');
    });
    remGroundedA_withoutCore.forEach((s) => {
      pushEntry(s, 'scaffold', scafTitle, scafSub, 'scaffold_a');
    });
    remGroundedB_rest.forEach((s) => {
      pushEntry(s, 'scaffold', scafTitle, scafSub, 'scaffold_b');
    });

    // Fase 3: 3.er Eje / Plantas horizontales (Z) de abajo hacia arriba
    if (allC.length > 0) {
      const axisCTitle = 'Fase 3 · 3.er Eje — Plantas Horizontales (Z)';
      const axisCSub = 'Traba horizontal de abajo hacia arriba una vez erigido el armazón vertical';
      allC.forEach((s) => {
        pushEntry(s, 'axis_c', axisCTitle, axisCSub, 'axis_c');
      });
    }

    // Fase 4: Costillas autosustentantes flotantes y tapas sólidas
    const remFloatingA = sortPuzzleSlicesCenterOut(
      allA.filter((s) => !placedSet.has(s.index)),
      refCoordA
    );
    const remFloatingB = sortPuzzleSlicesCenterOut(
      allB.filter((s) => !placedSet.has(s.index)),
      refCoordB
    );
    const mountedSlicesSoFar = () => orderedEntries.map((e) => e.slice);
    remFloatingA.sort((a, b) => countCrossesWithList(b, mountedSlicesSoFar()) - countCrossesWithList(a, mountedSlicesSoFar()));
    remFloatingB.sort((a, b) => countCrossesWithList(b, mountedSlicesSoFar()) - countCrossesWithList(a, mountedSlicesSoFar()));

    const floatTitle = 'Fase 4 · Costillas Autosustentantes y Cierre';
    const floatSub = 'Costillas en voladizo soportadas por las ranuras del armazón y tapas sólidas finales';
    remFloatingA.forEach((s) => pushEntry(s, 'floating', floatTitle, floatSub, 'floating'));
    remFloatingB.forEach((s) => pushEntry(s, 'floating', floatTitle, floatSub, 'floating'));

    const capOrderWeight = { A: 0, B: 1, C: 2 };
    solidCaps
      .slice()
      .sort((a, b) => (capOrderWeight[a.puzzleSeries] || 0) - (capOrderWeight[b.puzzleSeries] || 0) || (a.coord - b.coord))
      .forEach((s) => {
        pushEntry(s, 'floating', floatTitle, floatSub, 'solid_cap');
      });

    selectedSlices.forEach((s) => {
      if (!placedSet.has(s.index)) {
        pushEntry(s, 'floating', floatTitle, floatSub, s.isPuzzleSolidCap ? 'solid_cap' : 'floating');
      }
    });
  }

  // Renumerar las fases presentes secuencialmente (Fase 1, Fase 2, ...) para no dejar huecos
  const phaseNumberById = new Map();
  const puzzlePhasesSummary = [];
  let nextPhaseNum = 1;
  orderedEntries.forEach((entry) => {
    if (!phaseNumberById.has(entry.phaseId)) {
      const num = nextPhaseNum++;
      phaseNumberById.set(entry.phaseId, num);
      const rawTitle = entry.phaseTitle.replace(/^Fase \d+\s*·\s*/i, '');
      const normalizedTitle = 'Fase ' + num + ' · ' + rawTitle;
      puzzlePhasesSummary.push({
        phaseNumber: num,
        phaseId: entry.phaseId,
        phaseTitle: normalizedTitle,
        phaseSubtitle: entry.phaseSubtitle,
        codes: []
      });
    }
    const pNum = phaseNumberById.get(entry.phaseId);
    const phaseObj = puzzlePhasesSummary[pNum - 1];
    entry.phaseNumber = pNum;
    entry.phaseTitle = phaseObj.phaseTitle;
    phaseObj.codes.push(entry.slice.puzzleCode || ('#' + (entry.slice.index + 1)));
  });

  // Construir metadatos de cada paso sabiendo exactamente qué piezas ya están montadas en ese instante
  const stepMetaBySliceIndex = new Map();
  const mountedSoFar = new Set();

  orderedEntries.forEach((entry, stepIdx) => {
    const s = entry.slice;
    const activeSlots = activeSlotsByIdx.get(s.index) || [];
    const alreadyMountedTargets = [];
    const futureTargets = [];
    const alreadyMountedBySeries = { A: [], B: [], C: [] };
    const futureBySeries = { A: [], B: [], C: [] };
    const seenMounted = new Set();
    const seenFuture = new Set();

    activeSlots.forEach((sl) => {
      const target = sliceByIndex.get(sl.targetSliceIndex);
      if (!target) return;
      const tCode = target.puzzleCode || sl.targetCode || ('#' + (target.index + 1));
      const tSer = target.puzzleSeries || 'B';
      if (mountedSoFar.has(target.index)) {
        if (!seenMounted.has(target.index)) {
          seenMounted.add(target.index);
          alreadyMountedTargets.push(tCode);
          if (alreadyMountedBySeries[tSer]) alreadyMountedBySeries[tSer].push({ code: tCode, slot: sl, slice: target });
        }
      } else if (!seenFuture.has(target.index)) {
        seenFuture.add(target.index);
        futureTargets.push(tCode);
        if (futureBySeries[tSer]) futureBySeries[tSer].push({ code: tCode, slot: sl, slice: target });
      }
    });

    const hasSlotsA = activeSlots.some((sl) => {
      const t = sliceByIndex.get(sl.targetSliceIndex);
      return t && t.puzzleSeries === 'A';
    });
    const hasSlotsB = activeSlots.some((sl) => {
      const t = sliceByIndex.get(sl.targetSliceIndex);
      return t && t.puzzleSeries === 'B';
    });
    const hasDualAxisCLock = Boolean(s.puzzleSeries === 'C' && hasSlotsA && hasSlotsB);

    stepMetaBySliceIndex.set(s.index, {
      stepIdx: stepIdx,
      phaseNumber: entry.phaseNumber,
      phaseId: entry.phaseId,
      phaseTitle: entry.phaseTitle,
      phaseSubtitle: entry.phaseSubtitle,
      roleKind: entry.roleKind,
      activeSlots: activeSlots,
      alreadyMountedTargets: alreadyMountedTargets,
      futureTargets: futureTargets,
      alreadyMountedBySeries: alreadyMountedBySeries,
      futureBySeries: futureBySeries,
      hasDualAxisCLock: hasDualAxisCLock,
      slotDirectionSummary: summarizeSliceSlotDirections(s, activeSlots),
      isFloating: Boolean(s.isFloatingAboveFloor),
      isSolidCap: Boolean(s.isPuzzleSolidCap)
    });

    mountedSoFar.add(s.index);
  });

  return {
    orderedSlices: orderedEntries.map((e) => e.slice),
    stepMetaBySliceIndex,
    puzzlePhasesSummary,
    puzzleOrderMode: effectiveMode
  };
}

// Construye el mapa de ubicación de cada lámina e isla en los tableros para la guía de montaje
function buildAssemblyAndCuttingPlan() {
  const isPuzzle = state.constructionMode === 'puzzle3d';
  const rawSelectedSlices = state.slices.filter((s) => s.selected && s.loops && s.loops.some((l) => !l.isHole));
  // mapa: sliceIndex -> [{ islandCode, islandIdx, boardIndex, rotated, w, h, x, y, hasSup, hasInf, holesCount }]
  const slicePlacementsMap = new Map();

  state.nestedBoards.forEach((board) => {
    board.placements.forEach((pl) => {
      const isl = pl.island;
      const sIdx = isl.sliceIndex;
      if (!slicePlacementsMap.has(sIdx)) {
        slicePlacementsMap.set(sIdx, []);
      }
      const baseCode = (isPuzzle && isl.puzzleCode) ? isl.puzzleCode : ('#' + (sIdx + 1));
      const islandCode = isl.customCode || (isl.totalIslandsInSlice > 1
        ? baseCode + '.' + (isl.islandIdxInSlice + 1)
        : baseCode);
      const hasSup = !isPuzzle && state.includeNextSliceGuide && pl.upperPolys && pl.upperPolys.length > 0;
      const hasInf = !isPuzzle && state.includePrevSliceGuide && pl.lowerPolys && pl.lowerPolys.length > 0;

      slicePlacementsMap.get(sIdx).push({
        islandCode: islandCode,
        sectorCode: isl.sectorCode || null,
        puzzleSeries: isl.puzzleSeries || null,
        islandIdx: isl.islandIdxInSlice,
        totalIslandsInSlice: isl.totalIslandsInSlice,
        boardIndex: board.boardIndex,
        rotated: pl.rotated,
        isClippedToBoard: Boolean(pl.isClippedToBoard),
        origWidth: pl.origWidth || pl.w,
        origHeight: pl.origHeight || pl.h,
        w: pl.w,
        h: pl.h,
        x: pl.x,
        y: pl.y,
        hasSup: hasSup,
        hasInf: hasInf,
        holesCount: pl.holes.length
      });
    });
  });

  // Ordenar las islas dentro de cada lámina por su subíndice (#N.1, #N.2...)
  slicePlacementsMap.forEach((list) => {
    list.sort((a, b) => a.islandIdx - b.islandIdx);
  });

  let selectedSlices = rawSelectedSlices;
  let puzzleOrderMode = null;
  let stepMetaBySliceIndex = new Map();
  let puzzlePhasesSummary = [];

  if (isPuzzle && rawSelectedSlices.length > 0) {
    const ordered = orderPuzzleSlicesForAssembly(rawSelectedSlices, state.puzzleGuideOrderMode || 'structural');
    selectedSlices = ordered.orderedSlices;
    puzzleOrderMode = ordered.puzzleOrderMode;
    stepMetaBySliceIndex = ordered.stepMetaBySliceIndex;
    puzzlePhasesSummary = ordered.puzzlePhasesSummary;
  }

  // Determinar el orden recomendado de corte de tableros para poder empezar a montar desde el paso 1
  const boardPriorityOrder = [];
  const seenBoards = new Set();
  selectedSlices.forEach((s) => {
    const pls = slicePlacementsMap.get(s.index) || [];
    pls.forEach((p) => {
      if (!seenBoards.has(p.boardIndex)) {
        seenBoards.add(p.boardIndex);
        boardPriorityOrder.push(p.boardIndex);
      }
    });
  });
  state.nestedBoards.forEach((b) => {
    if (!seenBoards.has(b.boardIndex)) {
      seenBoards.add(b.boardIndex);
      boardPriorityOrder.push(b.boardIndex);
    }
  });

  return {
    selectedSlices,
    slicePlacementsMap,
    boardPriorityOrder,
    puzzleOrderMode,
    stepMetaBySliceIndex,
    puzzlePhasesSummary
  };
}

function getPuzzleEntrySlideDirectionText(slice, activeSlots, targetFilterFn) {
  const ax = slice && slice.sliceAxis ? slice.sliceAxis : 'x';
  const relevant = (activeSlots || []).filter((sl) => (!targetFilterFn || targetFilterFn(sl)));
  if (relevant.length === 0) return 'en su posición correspondiente';
  const dirs = [];
  const seen = new Set();
  relevant.forEach((sl) => {
    const d = getPuzzleSlotWorldDirection(ax, sl);
    if (!seen.has(d.slideDirLabel)) {
      seen.add(d.slideDirLabel);
      dirs.push(d.slideDirLabel);
    }
  });
  return dirs.join(' / ');
}

function getPuzzleRoleMetaBadgeInfo(slice, stepMeta) {
  const roleKind = stepMeta ? stepMeta.roleKind : (slice.puzzleSeries === 'C' ? 'seq_c' : (slice.puzzleSeries === 'B' ? 'seq_b' : 'seq_a'));
  const dirSum = stepMeta ? stepMeta.slotDirectionSummary : '';

  if (roleKind === 'solid_cap' || slice.isPuzzleSolidCap) {
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold">🏁 TAPA SÓLIDA DE CIERRE (Sin ranuras)</span>',
      printLabel: 'TAPA SÓLIDA DE CIERRE (Sin ranuras)',
      txtTag: '[TAPA SÓLIDA]',
      phasePillStyle: 'background:#e0e7ff;color:#3730a3;border:1px solid #818cf8;'
    };
  }
  if (roleKind === 'core_a' || roleKind === 'core_b') {
    const ser = slice.puzzleSeries === 'B' ? 'SERIE B' : 'SERIE A';
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">🟢 NÚCLEO AUTOESTABLE · ' + ser + ' (' + escapeGuideXml(dirSum || 'Mesa') + ')</span>',
      printLabel: 'NÚCLEO AUTOESTABLE · ' + ser + (dirSum ? (' (' + dirSum + ')') : ''),
      txtTag: '[NÚCLEO · ' + ser + ']',
      phasePillStyle: 'background:#d1fae5;color:#065f46;border:1px solid #34d399;'
    };
  }
  if (roleKind === 'scaffold_a') {
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold">🟦 ARMAZÓN SERIE A · Apoyo en mesa (' + escapeGuideXml(dirSum || '+Z') + ')</span>',
      printLabel: 'ARMAZÓN SERIE A (' + (dirSum || '+Z') + ')',
      txtTag: '[ARMAZÓN · SERIE A]',
      phasePillStyle: 'background:#e0f2fe;color:#075985;border:1px solid #38bdf8;'
    };
  }
  if (roleKind === 'scaffold_b') {
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">🟧 ARMAZÓN SERIE B · Cruce portante (' + escapeGuideXml(dirSum || '-Z') + ')</span>',
      printLabel: 'ARMAZÓN SERIE B (' + (dirSum || '-Z') + ')',
      txtTag: '[ARMAZÓN · SERIE B]',
      phasePillStyle: 'background:#fef3c7;color:#92400e;border:1px solid #fbbf24;'
    };
  }
  if (roleKind === 'axis_c' || roleKind === 'seq_c' || slice.puzzleSeries === 'C') {
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[10px] font-bold">🟩 SERIE C ⊞ · Planta horizontal Eje ' + (slice.sliceAxis || 'z').toUpperCase() + '</span>',
      printLabel: 'SERIE C ⊞ · Planta horizontal (' + (dirSum || 'X/Y') + ')',
      txtTag: '[SERIE C ⊞ · PLANTA ' + (slice.sliceAxis || 'z').toUpperCase() + ']',
      phasePillStyle: 'background:#ccfbf1;color:#115e59;border:1px solid #2dd4bf;'
    };
  }
  if (roleKind === 'floating' || slice.isFloatingAboveFloor) {
    const clearStr = slice.floatingClearanceMM ? ('+' + slice.floatingClearanceMM + ' mm') : 'voladizo';
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/40 text-[10px] font-bold">🟣 AUTOSUSTENTANTE (' + clearStr + ') · Serie ' + (slice.puzzleSeries || 'A') + '</span>',
      printLabel: 'AUTOSUSTENTANTE (' + clearStr + ') · Serie ' + (slice.puzzleSeries || 'A'),
      txtTag: '[AUTOSUSTENTANTE · SERIE ' + (slice.puzzleSeries || 'A') + ']',
      phasePillStyle: 'background:#ede9fe;color:#5b21b6;border:1px solid #a78bfa;'
    };
  }
  if (slice.puzzleSeries === 'B') {
    return {
      modalBadge: '<span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">🟧 SERIE B (' + escapeGuideXml(dirSum || '-Z ⊓') + ')</span>',
      printLabel: 'SERIE B (' + (dirSum || '-Z ⊓') + ')',
      txtTag: '[SERIE B]',
      phasePillStyle: 'background:#fef3c7;color:#92400e;border:1px solid #fbbf24;'
    };
  }
  return {
    modalBadge: '<span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold">🟦 SERIE A (' + escapeGuideXml(dirSum || '+Z ⊔') + ')</span>',
    printLabel: 'SERIE A (' + (dirSum || '+Z ⊔') + ')',
    txtTag: '[SERIE A]',
    phasePillStyle: 'background:#e0f2fe;color:#075985;border:1px solid #38bdf8;'
  };
}

// Genera el texto instructivo numerado ("1. Aplica adhesivo dentro de... 2. Asienta... 3. Deja hacia arriba...")
// compartido entre el modal interactivo, la exportación HTML y la impresión PDF
function buildStepInstructionHTML(slice, stepIdx, activeSlices, pls, stepMeta) {
  const isPuzzle = state.constructionMode === 'puzzle3d';
  const sIdx = slice.index;
  const sNum = sIdx + 1;
  const sliceTitle = (isPuzzle && slice.puzzleCode)
    ? ((slice.puzzleSeries === 'C' ? 'Planta ' : 'Costilla ') + escapeGuideXml(slice.puzzleCode))
    : ('Lámina #' + sNum);
  const sliceAxisName = (slice.sliceAxis || state.axis).toUpperCase();
  const isBase = stepIdx === 0;
  const isTop = stepIdx === activeSlices.length - 1;
  const detachHint = state.tabsEnabled
    ? 'Presiona suavemente la pieza para desprender sus micro-uniones del tablero. '
    : '';

  if (isPuzzle) {
    const mountedIdxSet = new Set(activeSlices.slice(0, stepIdx).map((s) => s.index));
    const activeSlots = (stepMeta && stepMeta.activeSlots)
      ? stepMeta.activeSlots
      : getActivePuzzleSlotsForGuide(slice, new Set(activeSlices.map((s) => s.index)));
    const mountedTargets = (stepMeta && stepMeta.alreadyMountedTargets)
      ? stepMeta.alreadyMountedTargets
      : Array.from(new Set(activeSlots.filter((sl) => mountedIdxSet.has(sl.targetSliceIndex)).map((sl) => sl.targetCode)));
    const futureTargets = (stepMeta && stepMeta.futureTargets)
      ? stepMeta.futureTargets
      : Array.from(new Set(activeSlots.filter((sl) => !mountedIdxSet.has(sl.targetSliceIndex)).map((sl) => sl.targetCode)));
    const dirSummary = (stepMeta && stepMeta.slotDirectionSummary)
      ? stepMeta.slotDirectionSummary
      : summarizeSliceSlotDirections(slice, activeSlots);
    const roleKind = stepMeta
      ? stepMeta.roleKind
      : (slice.isPuzzleSolidCap ? 'solid_cap' : (slice.isFloatingAboveFloor ? 'floating' : (slice.puzzleSeries === 'C' ? 'seq_c' : (slice.puzzleSeries === 'B' ? 'seq_b' : 'seq_a'))));

    if (roleKind === 'solid_cap' || slice.isPuzzleSolidCap) {
      return (
        '1. ' + detachHint + 'Extrae la tapa sólida <strong>' + sliceTitle + '</strong> (sin ranuras de cruce). ' +
        '2. Colócala en el extremo correspondiente del eje ' + sliceAxisName + ' (' + slice.coord.toFixed(1) + ' mm) como cierre exterior del conjunto.'
      );
    }

    if (roleKind === 'core_a' || roleKind === 'core_b') {
      if (stepIdx === 0) {
        const nextStepSlice = activeSlices[stepIdx + 1];
        const partnerCode = nextStepSlice && nextStepSlice.puzzleCode ? nextStepSlice.puzzleCode : (futureTargets[0] || '');
        const orientationTxt = slice.sliceAxis === 'z'
          ? 'en posición horizontal'
          : ('verticalmente sobre la mesa paralela al eje ' + sliceAxisName);
        return (
          '1. ' + detachHint + 'Extrae la <strong>' + sliceTitle + '</strong> y apóyala ' + orientationTxt + ', con sus <strong>' + activeSlots.length + ' ranura(s) orientadas hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
          '2. Inicia el <strong>núcleo autoestable</strong>' + (partnerCode ? (' que quedará fijado en pie al instante en el siguiente paso al cruzar con <strong>' + escapeGuideXml(partnerCode) + '</strong>.') : '.') +
          (futureTargets.length > 0 ? (' (Cruces previstos: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.)') : '')
        );
      }
      const mountedStr = mountedTargets.length > 0 ? mountedTargets.join(', ') : (activeSlots[0] ? activeSlots[0].targetCode : '');
      const slideText = getPuzzleEntrySlideDirectionText(slice, activeSlots, (sl) => mountedIdxSet.has(sl.targetSliceIndex));
      const seatTxt = (slice.isFloatingAboveFloor || slice.sliceAxis === 'z')
        ? 'hasta quedar enrasada sobre la pieza de apoyo'
        : 'hasta que apoye firme en la mesa';
      return (
        '1. ' + detachHint + 'Toma la <strong>' + sliceTitle + '</strong> con sus <strong>' + activeSlots.length + ' ranura(s) abiertas hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
        '2. Deslízala <strong>' + escapeGuideXml(slideText) + '</strong> para encajarla a media madera sobre <strong>' + escapeGuideXml(mountedStr) + '</strong> ' + seatTxt + '. ' +
        '<strong>¡Con este Paso 2 el núcleo queda autoestable en pie por sí solo!</strong>' +
        (futureTargets.length > 0 ? (' Sus ranuras restantes recibirán después: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.') : '')
      );
    }

    if (roleKind === 'scaffold_a') {
      const slideText = getPuzzleEntrySlideDirectionText(slice, activeSlots, (sl) => mountedIdxSet.has(sl.targetSliceIndex));
      return (
        '1. ' + detachHint + 'Extrae la <strong>' + sliceTitle + '</strong> (apoyo en mesa, ranuras hacia <strong>' + escapeGuideXml(dirSummary) + '</strong>). ' +
        (mountedTargets.length > 0
          ? ('2. Encájala <strong>' + escapeGuideXml(slideText) + '</strong> sobre la(s) costilla(s) ya montada(s) <strong>' + escapeGuideXml(mountedTargets.join(', ')) + '</strong> para que quede sujeta verticalmente sin caerse.')
          : ('2. Colócala paralela al eje ' + sliceAxisName + ' en su cota (' + slice.coord.toFixed(1) + ' mm).')) +
        (futureTargets.length > 0 ? (' 3. Recibirá después: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.') : '')
      );
    }

    if (roleKind === 'scaffold_b') {
      const slideText = getPuzzleEntrySlideDirectionText(slice, activeSlots, (sl) => mountedIdxSet.has(sl.targetSliceIndex));
      return (
        '1. ' + detachHint + 'Toma la <strong>' + sliceTitle + '</strong> (ranuras hacia <strong>' + escapeGuideXml(dirSummary) + '</strong>). ' +
        (mountedTargets.length > 0
          ? ('2. Deslízala <strong>' + escapeGuideXml(slideText) + '</strong> encajando a la vez sobre las costillas portantes <strong>' + escapeGuideXml(mountedTargets.join(', ')) + '</strong> hasta quedar enrasada sin pegamento.')
          : ('2. Sitúala en su posición del eje ' + sliceAxisName + ' (' + slice.coord.toFixed(1) + ' mm).')) +
        (futureTargets.length > 0 ? (' 3. Quedará lista para recibir: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.') : '')
      );
    }

    if (roleKind === 'axis_c' || roleKind === 'seq_c' || slice.puzzleSeries === 'C') {
      const bySer = stepMeta && stepMeta.alreadyMountedBySeries ? stepMeta.alreadyMountedBySeries : null;
      const targetsA = bySer ? bySer.A.map((x) => x.code) : [];
      const targetsB = bySer ? bySer.B.map((x) => x.code) : [];
      const allCrosses = mountedTargets.length > 0 ? mountedTargets : futureTargets;
      const dualLock = Boolean(
        (stepMeta && stepMeta.hasDualAxisCLock) ||
        (targetsA.length > 0 && targetsB.length > 0)
      );
      let crossDesc = '';
      if (targetsA.length > 0 || targetsB.length > 0) {
        const parts = [];
        if (targetsA.length > 0) parts.push('eje ' + (state.puzzleAxes === 'xyz' ? 'X' : 'A') + ' (<strong>' + escapeGuideXml(targetsA.join(', ')) + '</strong>)');
        if (targetsB.length > 0) parts.push('eje ' + (state.puzzleAxes === 'xyz' ? 'Y' : 'B') + ' (<strong>' + escapeGuideXml(targetsB.join(', ')) + '</strong>)');
        crossDesc = 'traba simultáneamente con ' + parts.join(' y ');
      } else if (allCrosses.length > 0) {
        crossDesc = 'encaja con <strong>' + escapeGuideXml(allCrosses.join(', ')) + '</strong>';
      } else {
        crossDesc = 'se sitúa en su cota horizontal ' + sliceAxisName + ' = ' + slice.coord.toFixed(1) + ' mm';
      }

      const dualNote = dualLock
        ? ' <strong>⚠️ Encaje coordinado en 3 ejes:</strong> al cruzar a la vez con ambos ejes verticales, presenta ligeramente sueltas las costillas exteriores o encaja progresivamente desde el borde abierto antes de asentar a fondo.'
        : '';
      return (
        '1. ' + detachHint + 'Toma la planta horizontal <strong>' + sliceTitle + '</strong> (cota ' + sliceAxisName + ' = ' + slice.coord.toFixed(1) + ' mm) con sus <strong>' + activeSlots.length + ' ranura(s) abiertas hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
        '2. Insértala horizontalmente: ' + crossDesc + '.' + dualNote +
        (futureTargets.length > 0 ? (' 3. Sus ranuras restantes conectarán después con: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.') : '')
      );
    }

    if (roleKind === 'floating' || slice.isFloatingAboveFloor) {
      const clearTxt = slice.floatingClearanceMM ? (' (elevada +' + slice.floatingClearanceMM + ' mm sobre la mesa)') : '';
      const slideText = getPuzzleEntrySlideDirectionText(slice, activeSlots, (sl) => mountedIdxSet.has(sl.targetSliceIndex));
      return (
        '1. ' + detachHint + 'Toma la costilla autosustentante <strong>' + sliceTitle + '</strong>' + clearTxt + ' con sus <strong>' + activeSlots.length + ' ranura(s) hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
        (mountedTargets.length > 0
          ? ('2. Deslízala <strong>' + escapeGuideXml(slideText) + '</strong> encajándola directamente sobre el armazón ya firme (<strong>' + escapeGuideXml(mountedTargets.join(', ')) + '</strong>) hasta quedar suspendida sin tocar la mesa.')
          : ('2. Insértala sobre las ranuras de soporte indicadas (' + escapeGuideXml(futureTargets.join(', ')) + ').'))
      );
    }

    // Fallback para modo secuencial en Serie A o Serie B (con soporte para xy/xz/yz)
    const seqTargets = mountedTargets.length > 0 ? mountedTargets : futureTargets;
    const seqSlideText = getPuzzleEntrySlideDirectionText(slice, activeSlots, mountedTargets.length > 0 ? ((sl) => mountedIdxSet.has(sl.targetSliceIndex)) : null);
    if (slice.puzzleSeries === 'A') {
      return (
        '1. ' + detachHint + 'Extrae la <strong>' + sliceTitle + '</strong> y colócala paralela al eje ' + sliceAxisName + ' con sus <strong>' + activeSlots.length + ' ranura(s) abiertas hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
        (futureTargets.length > 0
          ? ('2. Sus ranuras recibirán por presión (sin pegamento) las piezas transversales: <strong>' + escapeGuideXml(futureTargets.join(', ')) + '</strong>.')
          : '2. Esta costilla no requiere cruces activos pendientes.')
      );
    }
    return (
      '1. ' + detachHint + 'Toma la <strong>' + sliceTitle + '</strong> con sus <strong>' + activeSlots.length + ' ranura(s) abiertas hacia ' + escapeGuideXml(dirSummary) + '</strong>. ' +
      (seqTargets.length > 0
        ? ('2. Deslízala <strong>' + escapeGuideXml(seqSlideText) + '</strong> encajando sus ranuras a media madera sobre <strong>' + escapeGuideXml(seqTargets.join(', ')) + '</strong> hasta quedar enrasada sin usar pegamento.')
        : '2. Sitúala en su posición correspondiente del eje ' + sliceAxisName + '.')
    );
  }

  if (isBase) {
    return (
      '1. ' + detachHint + 'Localiza ' + (pls.length > 1 ? 'las <strong>' + pls.length + ' islas</strong> de ' : 'la pieza de ') + 'la <strong>Lámina #' + sNum + '</strong> resaltada en verde en el plano del tablero inferior y apóyala plana a <strong>0°</strong> sobre la mesa como <strong>BASE INFERIOR</strong>' +
      (state.rodCount > 0 ? ' (inserta las ' + state.rodCount + ' varillas guía de Ø' + state.rodDiameter + 'mm en sus orificios azules).' : '.') +
      (state.includeNextSliceGuide && activeSlices.length > 1 ? ' Verás grabada encima la <strong>silueta naranja (Guía Sup)</strong> donde irá pegada la Lámina #' + (activeSlices[1].index + 1) + '.' : '')
    );
  }

  if (isTop) {
    const prevSNumTop = activeSlices[stepIdx - 1].index + 1;
    return (
      '1. ' + detachHint + 'Aplica adhesivo en la zona delimitada por la guía naranja de la <strong>Lámina #' + prevSNumTop + '</strong> (ya montada debajo). ' +
      '2. Coloca encima ' + (pls.length > 1 ? 'las piezas de ' : '') + 'la <strong>Lámina #' + sNum + '</strong> en orientación <strong>0°</strong> haciéndola coincidir con la silueta guía' +
      (state.includePrevSliceGuide ? ' (verifica el encaje con su guía inferior violeta).' : '.') +
      ' ¡Con esta capa finalizas la coronación de la pieza!'
    );
  }

  const prevSNum = activeSlices[stepIdx - 1].index + 1;
  const nextSNum = activeSlices[stepIdx + 1].index + 1;
  return (
    '1. ' + detachHint + 'Aplica adhesivo dentro de la silueta naranja grabada sobre la <strong>Lámina #' + prevSNum + '</strong> (montada en el paso anterior). ' +
    '2. Asienta ' + (pls.length > 1 ? 'cada isla de ' : '') + 'la <strong>Lámina #' + sNum + '</strong> a <strong>0°</strong> alineando su contorno con la capa inferior (sombra punteada en el plano central). ' +
    '3. Deja hacia arriba la cara con la guía naranja <code>[Sup]</code> para recibir después la <strong>Lámina #' + nextSNum + '</strong>.'
  );
}

function renderAssemblyGuideModalContent() {
  const container = document.getElementById('assemblyGuideContent');
  const subEl = document.getElementById('assemblyGuideSub');
  const titleEl = document.getElementById('assemblyGuideTitle');
  const progBadge = document.getElementById('assemblyProgressBadge');
  if (!container) return;

  const isPuzzle = state.constructionMode === 'puzzle3d';
  const f = getUnitFactor();
  const dec = state.unit === 'm' ? 3 : 1;
  const u = state.unit;
  const axisName = state.axis.toUpperCase();

  syncPuzzleGuideOrderUI();
  if (titleEl) {
    titleEl.textContent = isPuzzle
      ? 'Guía Ilustrada de Corte y Ensamblaje (Puzzle 3D)'
      : 'Guía Ilustrada de Corte y Montaje (De Abajo a Arriba)';
  }

  const plan = buildAssemblyAndCuttingPlan();
  const activeSlices = plan.selectedSlices;
  const totalSteps = activeSlices.length;
  const doneCount = activeSlices.filter((s) => state.assembledSlicesDone[s.index]).length;

  if (progBadge) {
    progBadge.textContent = 'Progreso montaje: ' + doneCount + ' / ' + totalSteps + (isPuzzle ? ' costillas' : ' capas');
  }

  const totalIslandsPacked = state.nestedBoards.reduce((acc, b) => acc + b.placements.length, 0);
  if (subEl) {
    if (isPuzzle) {
      subEl.textContent =
        'Pieza: ' + state.modelName + ' | Puzzle 3D Encajable (' + state.puzzleAxes.toUpperCase() + ', Sin cola) | ' +
        totalSteps + ' costillas (' + state.puzzleTotalSlotsCount + ' ranuras de ' +
        (state.puzzleMaterialThicknessMM + state.puzzleSlotClearanceMM).toFixed(2) + ' mm) en ' +
        state.nestedBoards.length + ' tableros';
    } else {
      subEl.textContent =
        'Pieza: ' + state.modelName + ' | Eje ' + axisName + ' (de abajo a arriba) | ' +
        totalSteps + ' láminas activas (' + totalIslandsPacked + ' islas en ' + state.nestedBoards.length + ' tableros de ' +
        (state.boardWidthMM / f).toFixed(dec) + '×' + (state.boardHeightMM / f).toFixed(dec) + ' ' + u + ')';
    }
  }

  if (state.nestedBoards.length === 0) {
    container.innerHTML =
      '<div class="p-6 text-center text-xs text-rose-400 bg-rose-950/20 border border-rose-500/30 rounded-xl">' +
      (state.unfitIslandsCount > 0
        ? '⚠️ Ninguna pieza cabe en las dimensiones actuales del tablero. Aumenta el ancho o alto del tablero en la sección 5.'
        : 'No hay láminas seleccionadas para generar la guía de corte y montaje.') +
      '</div>';
    return;
  }

  let html = '';

  // =======================================================================
  // SECCIÓN 1: ORDEN DE CORTE / IMPRESIÓN Y PLANOS VECTORIALES DE TABLEROS
  // =======================================================================
  if (state.assemblyGuideTab === 'all' || state.assemblyGuideTab === 'cutting') {
    const priorityStr = plan.boardPriorityOrder.map((bIdx, i) =>
      '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">' +
      (i + 1) + 'º → Tablero #' + (bIdx + 1) + '</span>'
    ).join('<span class="text-slate-500 mx-1">➔</span>');

    let boardsCardsHTML = '';
    state.nestedBoards.forEach((board, bIdx) => {
      const bySlice = new Map();
      board.placements.forEach((pl) => {
        const sIdx = pl.island.sliceIndex;
        const sNum = sIdx + 1;
        const baseCode = (isPuzzle && pl.island.puzzleCode) ? pl.island.puzzleCode : ('#' + sNum);
        const code = pl.island.customCode || (pl.island.totalIslandsInSlice > 1
          ? baseCode + '.' + (pl.island.islandIdxInSlice + 1)
          : baseCode);
        if (!bySlice.has(sNum)) bySlice.set(sNum, []);
        bySlice.get(sNum).push({ code, rotated: pl.rotated });
      });

      const sortedSliceNums = Array.from(bySlice.keys()).sort((a, b) => a - b);
      const firstCode = sortedSliceNums.length > 0 ? bySlice.get(sortedSliceNums[0])[0].code.split('.')[0] : '#1';
      const lastCode = sortedSliceNums.length > 0 ? bySlice.get(sortedSliceNums[sortedSliceNums.length - 1])[0].code.split('.')[0] : '#N';

      const chipsHTML = sortedSliceNums.map((sNum) => {
        const items = bySlice.get(sNum);
        const label = items.map((it) => it.code + (it.rotated ? '🔄' : '')).join(', ');
        return '<span class="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-200">' + label + '</span>';
      }).join(' ');

      const boardSvgHTML = state.guideShowIllustrations
        ? '<div class="pt-2">' +
            generateBoardIllustrationSVG(board, { highlightSliceIndex: null, theme: 'dark', maxHeightPx: 230 }) +
          '</div>'
        : '';

      boardsCardsHTML +=
        '<div class="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 flex flex-col justify-between gap-2.5">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2">' +
              '<span class="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold">Tablero #' + (bIdx + 1) + '</span>' +
              '<span class="text-xs text-slate-300 font-semibold">' + board.placements.length + ' piezas (' + sortedSliceNums.length + (isPuzzle ? ' costillas' : ' láminas') + ': de ' + firstCode + ' a ' + lastCode + ')</span>' +
            '</div>' +
            '<div class="flex items-center gap-2">' +
              '<span class="text-[11px] text-amber-300 font-mono">Uso: ' + board.efficiency.toFixed(1) + '%</span>' +
              '<button onclick="closeAssemblyGuideModal(); selectActiveBoard(' + bIdx + ');" class="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-[10px] font-semibold">Ver Tablero en 2D →</button>' +
            '</div>' +
          '</div>' +
          boardSvgHTML +
          '<div class="flex flex-wrap gap-1 pt-2 border-t border-slate-700/50">' +
            chipsHTML +
          '</div>' +
        '</div>';
    });

    html +=
      '<section class="space-y-3">' +
        '<div class="flex items-center justify-between border-b border-slate-800 pb-2">' +
          '<h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">🔥 1. Planos Vectoriales de Tableros y Orden de Corte Láser</h4>' +
          '<span class="text-[11px] text-slate-400">Mapas generados automáticamente a escala 1:1 de los ' + state.nestedBoards.length + ' tableros</span>' +
        '</div>' +

        '<!-- Orden de capas dentro de cada tablero para máquina láser -->' +
        '<div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">' +
          '<span class="text-[11px] font-bold text-sky-300 block">A) Orden de Prioridad de Capas en la Cortadora Láser (dentro de cada Tablero):</span>' +
          '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px]">' +
            '<div class="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30">' +
              '<span class="font-bold text-emerald-400 block">1º GRABADO TEXTO (#008800)</span>' +
              '<span class="text-slate-400 text-[10px]">Graba primero el código <code>' + (isPuzzle ? (state.puzzleAxes === 'xyz' ? 'X1 / Y1 / Z1' : 'A1 / B1') : '#N') + '</code> mientras el tablero está intacto.</span>' +
            '</div>' +
            '<div class="p-2 rounded-lg bg-amber-950/30 border border-amber-500/30">' +
              '<span class="font-bold text-amber-300 block">' + (isPuzzle ? '2º RANURAS MEDIA MADERA' : '2º GUÍAS PEGADO (#ff8800 / #9900ff)') + '</span>' +
              '<span class="text-slate-400 text-[10px]">' + (isPuzzle ? 'Las ranuras de encaje a media madera ya van integradas directamente en el contorno rojo de corte.' : 'Marcado vectorial continuo rápido (alta velocidad, baja potencia) de las siluetas guía.') + '</span>' +
            '</div>' +
            '<div class="p-2 rounded-lg bg-sky-950/30 border border-sky-500/30">' +
              '<span class="font-bold text-sky-300 block">3º CORTE HUECOS (#0055ff)</span>' +
              '<span class="text-slate-400 text-[10px]">Corta siempre los agujeros internos antes de soltar el contorno exterior.</span>' +
            '</div>' +
            '<div class="p-2 rounded-lg bg-rose-950/30 border border-rose-500/30">' +
              '<span class="font-bold text-rose-400 block">4º CORTE EXTERIOR (#ff0000)</span>' +
              '<span class="text-slate-400 text-[10px]">Corta en último lugar el perímetro exterior' + (state.tabsEnabled ? ' (dejando los ' + state.tabWidthMM.toFixed(1) + ' mm de micro-unión para extraer a presión).' : ' de cada pieza.') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<!-- Orden de los tableros y mapas vectoriales -->' +
        '<div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">' +
          '<div class="space-y-1">' +
            '<span class="text-[11px] font-bold text-emerald-300 block">B) Secuencia Recomendada de Tableros y Planos de Distribución:</span>' +
            '<p class="text-[11px] text-slate-300">' + (isPuzzle
              ? (plan.puzzleOrderMode === 'sequential'
                  ? ('Para seguir el orden secuencial eje a eje (' + state.puzzleAxes.toUpperCase() + '), procesa los tableros en este orden:')
                  : 'Para extraer primero el <strong>núcleo autoestable</strong>, seguir por el armazón portante y completar después el resto de piezas, procesa los tableros en este orden:')
              : 'Para empezar a ensamblar desde la base (<code>Lámina #1</code>) mientras el láser sigue cortando, procesa los tableros en este orden:') + '</p>' +
          '</div>' +
          '<div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-1.5">' +
            '<div class="flex flex-wrap items-center gap-1">' + priorityStr + '</div>' +
          '</div>' +
          '<div class="grid grid-cols-1 ' + (state.nestedBoards.length > 1 ? 'lg:grid-cols-2' : '') + ' gap-3 pt-1">' +
            boardsCardsHTML +
          '</div>' +
        '</div>' +
      '</section>';
  }

  // =======================================================================
  // SECCIÓN 2: GUÍA ILUSTRADA DE MONTAJE PASO A PASO
  // =======================================================================
  if (state.assemblyGuideTab === 'all' || state.assemblyGuideTab === 'assembly') {
    let stepsHTML = '';
    let lastPhaseNum = null;

    if (isPuzzle && plan.puzzlePhasesSummary && plan.puzzlePhasesSummary.length > 0) {
      const phasesCards = plan.puzzlePhasesSummary.map((ph) =>
        '<div class="p-2 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col gap-1">' +
          '<span class="text-[11px] font-bold text-emerald-300">' + escapeGuideXml(ph.phaseTitle) + '</span>' +
          '<span class="text-[10px] text-slate-400 leading-snug">' + escapeGuideXml(ph.phaseSubtitle) + '</span>' +
          '<span class="text-[10px] font-mono text-sky-300">' + escapeGuideXml(ph.codes.join(' → ')) + '</span>' +
        '</div>'
      ).join('');
      stepsHTML +=
        '<div class="p-3 rounded-xl bg-slate-950/75 border border-emerald-500/30 space-y-2">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">' +
            '<span class="font-bold text-emerald-300">' +
              (plan.puzzleOrderMode === 'sequential'
                ? '📐 Estrategia activa: Secuencial por eje'
                : '🏗️ Estrategia activa: Núcleo autoestable → Armazón → 3.er eje / Flotantes') +
            '</span>' +
            '<span class="text-slate-400">' + plan.puzzlePhasesSummary.length + ' fase(s) de montaje</span>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-' + Math.min(4, plan.puzzlePhasesSummary.length) + ' gap-2">' +
            phasesCards +
          '</div>' +
        '</div>';
    }

    activeSlices.forEach((slice, stepIdx) => {
      const sIdx = slice.index;
      const sNum = sIdx + 1;
      const sliceTitle = (isPuzzle && slice.puzzleCode)
        ? ((slice.puzzleSeries === 'C' ? 'Planta ' : 'Costilla ') + slice.puzzleCode)
        : ('Lámina #' + sNum);
      const sliceAxisName = (slice.sliceAxis || state.axis).toUpperCase();
      const isBase = stepIdx === 0;
      const isTop = stepIdx === activeSlices.length - 1;
      const isDone = Boolean(state.assembledSlicesDone[sIdx]);
      const pls = plan.slicePlacementsMap.get(sIdx) || [];
      const accumHeightMM = (stepIdx + 1) * state.thickness;
      const stepMeta = (isPuzzle && plan.stepMetaBySliceIndex) ? plan.stepMetaBySliceIndex.get(sIdx) : null;

      if (isPuzzle && stepMeta && stepMeta.phaseNumber !== lastPhaseNum) {
        lastPhaseNum = stepMeta.phaseNumber;
        stepsHTML +=
          '<div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-700/80">' +
            '<span class="text-xs font-bold text-emerald-300">' + escapeGuideXml(stepMeta.phaseTitle) + '</span>' +
            '<span class="text-[11px] text-slate-400">' + escapeGuideXml(stepMeta.phaseSubtitle) + '</span>' +
          '</div>';
      }

      let roleBadge = '<span class="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-semibold">Capa Intermedia</span>';
      if (isPuzzle) {
        roleBadge = getPuzzleRoleMetaBadgeInfo(slice, stepMeta).modalBadge;
      } else if (isBase) {
        roleBadge = '<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">🟢 BASE INFERIOR (1ª en colocar)</span>';
      } else if (isTop) {
        roleBadge = '<span class="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold">🏁 CIMA SUPERIOR (Última capa)</span>';
      }

      const instructionText = buildStepInstructionHTML(slice, stepIdx, activeSlices, pls, stepMeta);

      // Tarjetas de cada isla perteneciente a esta lámina indicando en qué tablero buscarla
      let islandsLocateHTML = '';
      if (pls.length === 0) {
        islandsLocateHTML =
          '<div class="p-2 rounded-lg bg-rose-950/30 border border-rose-500/40 text-rose-300 text-[11px]">' +
            '⚠️ Esta pieza supera las dimensiones del tablero actual y no ha podido ser anidada.' +
          '</div>';
      } else {
        islandsLocateHTML = pls.map((p) => {
          let guideBadge = '<span class="text-slate-400">[Sin guía]</span>';
          if (isPuzzle) {
            const sCount = stepMeta ? stepMeta.activeSlots.length : (slice.puzzleSlots ? slice.puzzleSlots.filter((sl) => sl && !sl.skippedForAntiShear).length : 0);
            if (slice.puzzleSeries === 'C') {
              guideBadge = '<span class="text-emerald-300 font-semibold">[Ranuras ⊞: ' + sCount + ']</span>';
            } else if (slice.puzzleSeries === 'B') {
              guideBadge = '<span class="text-amber-300 font-semibold">[Ranuras ⊓: ' + sCount + ']</span>';
            } else {
              guideBadge = '<span class="text-sky-300 font-semibold">[Ranuras ⊔: ' + sCount + ']</span>';
            }
          } else {
            if (p.hasSup && p.hasInf) guideBadge = '<span class="text-emerald-300 font-semibold">[Ambas: Sup+Inf]</span>';
            else if (p.hasSup) guideBadge = '<span class="text-amber-300 font-semibold">[Guía Sup]</span>';
            else if (p.hasInf) guideBadge = '<span class="text-fuchsia-300 font-semibold">[Guía Inf]</span>';
          }

          const rotWarning = p.rotated
            ? '<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-semibold" title="Esta pieza se giró 90° en el tablero para optimizar espacio. Gírala 90° al montarla para que coincida con el Plano 0°.">🔄 Girada 90° en tablero (enderezar a 0° al montar)</span>'
            : '<span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">Orientación 0° directa</span>';

          const clipBadge = p.isClippedToBoard
            ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-semibold">✂️ Recortada al tablero</span>'
            : '';

          return (
            '<div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px]">' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                '<span class="font-mono font-bold text-emerald-400 text-xs">Pieza ' + p.islandCode + '</span>' +
                '<span class="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-bold">📍 Extraer de Tablero #' + (p.boardIndex + 1) + '</span>' +
                '<span class="text-slate-400 font-mono text-[10px]">Pos: (' + (p.x / f).toFixed(dec) + ', ' + (p.y / f).toFixed(dec) + ') ' + u + ' | ' + (p.w / f).toFixed(dec) + '×' + (p.h / f).toFixed(dec) + ' ' + u + '</span>' +
                clipBadge +
              '</div>' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                guideBadge +
                rotWarning +
                '<button onclick="jumpToSliceAndBoardFromGuide(' + sIdx + ', ' + p.boardIndex + ')" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[10px] font-semibold">👁️ Ver en Visor</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      // Generar los 3 diagramas vectoriales automáticos del paso
      let illustrationsGridHTML = '';
      if (state.guideShowIllustrations) {
        const uniqueBoardIndices = Array.from(new Set(pls.map((p) => p.boardIndex)));
        let boardLocatorSVGs = '';
        if (uniqueBoardIndices.length === 0) {
          boardLocatorSVGs = '<div class="text-[11px] text-rose-400 p-4 text-center">Sin tablero asignado</div>';
        } else {
          boardLocatorSVGs = uniqueBoardIndices.map((bIdx) => {
            const bObj = state.nestedBoards[bIdx];
            return generateBoardIllustrationSVG(bObj, {
              highlightSliceIndex: sIdx,
              theme: 'dark',
              maxHeightPx: uniqueBoardIndices.length > 1 ? 130 : 200
            });
          }).join('<div class="h-1.5"></div>');
        }

        const alignSvg = generateStepAlignmentIllustrationSVG(slice, stepIdx, activeSlices, {
          theme: 'dark',
          maxHeightPx: 200
        });
        const stackSvg = generateStepStackElevationSVG(slice, stepIdx, activeSlices, {
          theme: 'dark',
          maxHeightPx: 200
        });

        illustrationsGridHTML =
          '<div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">' +
            '<div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5">' +
              '<div class="flex items-center justify-between text-[10px]">' +
                '<span class="font-bold text-emerald-400 uppercase tracking-wide">1. Localizar en Tablero</span>' +
                '<span class="text-slate-400">Pieza resaltada en verde</span>' +
              '</div>' +
              boardLocatorSVGs +
            '</div>' +
            '<div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5">' +
              '<div class="flex items-center justify-between text-[10px]">' +
                '<span class="font-bold text-sky-400 uppercase tracking-wide">' + (isPuzzle ? '2. Ranuras de Encaje (0°)' : '2. Plano de Encaje y Guías (0°)') + '</span>' +
                '<span class="text-slate-400">' + (isPuzzle ? ((slice.puzzleSlots ? slice.puzzleSlots.length : 0) + ' encaje(s) a media madera') : ('Superposición sobre #' + (stepIdx > 0 ? (activeSlices[stepIdx - 1].index + 1) : 'Base'))) + '</span>' +
              '</div>' +
              alignSvg +
            '</div>' +
            '<div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5">' +
              '<div class="flex items-center justify-between text-[10px]">' +
                '<span class="font-bold text-amber-400 uppercase tracking-wide">' + (isPuzzle ? '3. Planta de Cruces Ortogonales' : '3. Alzado de Apilado') + '</span>' +
                '<span class="text-slate-400">Cota ' + sliceAxisName + ' = ' + slice.coord.toFixed(1) + ' mm</span>' +
              '</div>' +
              stackSvg +
            '</div>' +
          '</div>';
      }

      const activeSlotCountModal = isPuzzle ? (stepMeta ? stepMeta.activeSlots.length : (slice.puzzleSlots ? slice.puzzleSlots.filter((sl) => sl && !sl.skippedForAntiShear).length : 0)) : 0;
      const rightHeaderStats = isPuzzle
        ? ('<span class="text-sky-300">' + sliceAxisName + ' = ' + slice.coord.toFixed(2) + ' mm</span>' +
           '<span class="text-amber-300">| Ranuras: ' + activeSlotCountModal + '</span>')
        : ('<span class="text-sky-300">' + sliceAxisName + ' = ' + slice.coord.toFixed(2) + ' mm</span>' +
           '<span class="text-slate-400">| Altura acum.: ' + accumHeightMM.toFixed(1) + ' mm</span>');

      stepsHTML +=
        '<div class="rounded-xl border p-3.5 transition space-y-2.5 ' +
          (isDone ? 'bg-emerald-950/20 border-emerald-500/40 opacity-85' : 'bg-slate-800/50 border-slate-700/80') + '">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2.5 flex-wrap">' +
              '<label class="flex items-center gap-2 cursor-pointer">' +
                '<input type="checkbox" ' + (isDone ? 'checked' : '') + ' onchange="toggleSliceAssembledCheck(' + sIdx + ', this.checked)" class="w-4 h-4 accent-emerald-500 rounded cursor-pointer" />' +
                '<span class="px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">Paso ' + (stepIdx + 1) + ' de ' + totalSteps + '</span>' +
              '</label>' +
              '<span class="text-sm font-bold text-white">' + sliceTitle + '</span>' +
              roleBadge +
            '</div>' +
            '<div class="flex items-center gap-2 text-[11px] font-mono">' +
              rightHeaderStats +
            '</div>' +
          '</div>' +

          '<p class="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">' +
            instructionText +
          '</p>' +

          illustrationsGridHTML +

          '<div class="space-y-1.5">' +
            islandsLocateHTML +
          '</div>' +
        '</div>';
    });

    html +=
      '<section class="space-y-3">' +
        '<div class="flex items-center justify-between border-b border-slate-800 pb-2">' +
          '<h4 class="text-xs font-bold uppercase tracking-wider text-emerald-400">' +
            (isPuzzle
              ? (plan.puzzleOrderMode === 'sequential'
                  ? '🧩 2. Secuencia Ilustrada de Ensamblaje sin Pegamento (Secuencial por Eje)'
                  : '🧩 2. Secuencia Ilustrada de Ensamblaje sin Pegamento (Núcleo Autoestable → Relleno)')
              : '🧱 2. Secuencia Ilustrada de Montaje Paso a Paso (De Abajo a Arriba)') +
          '</h4>' +
          '<span class="text-[11px] text-slate-400">' +
            (isPuzzle ? 'Planos vectoriales de localización en tablero, ranuras a media madera y planta de cruces' : 'Planos vectoriales de localización en tablero, encaje 2D a 0° y alzado de apilado por capa') +
          '</span>' +
        '</div>' +
        '<div class="space-y-3">' +
          stepsHTML +
        '</div>' +
      '</section>';
  }

  container.innerHTML = html;
}

// =========================================================================
// GENERADOR DE GUÍA ILUSTRADA AUTOCONTENIDA EN HTML / IMPRESIÓN PDF
// OPTIMIZADA PARA IMPRESIÓN DIN A4 A DOBLE CARA (DÚPLEX) Y ENCUADERNACIÓN
// =========================================================================
function generateIllustratedAssemblyGuideHTML() {
  if (!state.nestingEnabled || state.nestedBoards.length === 0) {
    recomputeBoardNesting();
  }
  const isPuzzle = state.constructionMode === 'puzzle3d';
  const plan = buildAssemblyAndCuttingPlan();
  const activeSlices = plan.selectedSlices;
  const totalSteps = activeSlices.length;
  const axisName = state.axis.toUpperCase();

  const priorityHtml = plan.boardPriorityOrder
    .map((bIdx, i) => '<span class="badge badge-emerald">' + (i + 1) + 'º → Tablero #' + (bIdx + 1) + '</span>')
    .join(' <span style="color:#64748b;font-weight:bold;">➔</span> ');

  const boardCardsList = [];
  state.nestedBoards.forEach((board, bIdx) => {
    const codes = board.placements.map((pl) => {
      const sNum = pl.island.sliceIndex + 1;
      const baseCode = (isPuzzle && pl.island.puzzleCode) ? pl.island.puzzleCode : ('#' + sNum);
      const code = pl.island.customCode || (pl.island.totalIslandsInSlice > 1 ? (baseCode + '.' + (pl.island.islandIdxInSlice + 1)) : baseCode);
      return '<span class="chip">' + escapeGuideXml(code + (pl.rotated ? '↻' : '')) + '</span>';
    }).join(' ');

    const svgBoard = generateBoardIllustrationSVG(board, {
      highlightSliceIndex: null,
      theme: 'light',
      maxHeightPx: state.nestedBoards.length > 1 ? 135 : 165
    });

    boardCardsList.push(
      '<div class="card board-card">' +
        '<div class="card-header">' +
          '<div><strong>Tablero #' + (bIdx + 1) + '</strong> — ' + board.placements.length + ' pzs (' + board.width.toFixed(0) + '×' + board.height.toFixed(0) + ' mm)</div>' +
          '<div class="badge badge-amber">Uso: ' + board.efficiency.toFixed(1) + '%</div>' +
        '</div>' +
        '<div class="svg-box">' + svgBoard + '</div>' +
        '<div class="chips-row"><strong>Piezas:</strong> ' + codes + '</div>' +
      '</div>'
    );
  });

  const boardsHtml = '<div class="boards-grid ' + (state.nestedBoards.length === 1 ? 'single-board' : '') + '">' + boardCardsList.join('') + '</div>';

  const stepCardsList = [];
  activeSlices.forEach((slice, stepIdx) => {
    const sIdx = slice.index;
    const sNum = sIdx + 1;
    const sliceTitle = (isPuzzle && slice.puzzleCode)
      ? ((slice.puzzleSeries === 'C' ? 'Planta ' : 'Costilla ') + slice.puzzleCode)
      : ('Lámina #' + sNum);
    const sliceAxisName = (slice.sliceAxis || state.axis).toUpperCase();
    const pls = plan.slicePlacementsMap.get(sIdx) || [];
    const accumH = ((stepIdx + 1) * state.thickness).toFixed(1);
    const stepMeta = (isPuzzle && plan.stepMetaBySliceIndex) ? plan.stepMetaBySliceIndex.get(sIdx) : null;
    const roleInfo = isPuzzle ? getPuzzleRoleMetaBadgeInfo(slice, stepMeta) : null;
    const roleLabel = isPuzzle
      ? roleInfo.printLabel
      : (stepIdx === 0
          ? 'BASE INFERIOR (1ª)'
          : (stepIdx === totalSteps - 1 ? 'CIMA SUPERIOR (Última)' : 'Capa Intermedia'));
    const phasePillHtml = (isPuzzle && stepMeta)
      ? ('<span class="phase-pill" style="' + roleInfo.phasePillStyle + '">F' + stepMeta.phaseNumber + '</span> ')
      : '';

    const uniqueBoards = Array.from(new Set(pls.map((p) => p.boardIndex)));
    const locatorSvg = uniqueBoards.map((bIdx) =>
      generateBoardIllustrationSVG(state.nestedBoards[bIdx], {
        highlightSliceIndex: sIdx,
        theme: 'light',
        maxHeightPx: uniqueBoards.length > 1 ? 85 : 118
      })
    ).join('<div style="height:3px"></div>');

    const alignSvg = generateStepAlignmentIllustrationSVG(slice, stepIdx, activeSlices, {
      theme: 'light',
      maxHeightPx: 118
    });

    const stackSvg = generateStepStackElevationSVG(slice, stepIdx, activeSlices, {
      theme: 'light',
      maxHeightPx: 118
    });

    const activePrintSlots = isPuzzle
      ? (stepMeta ? stepMeta.activeSlots : (slice.puzzleSlots ? slice.puzzleSlots.filter((sl) => sl && !sl.skippedForAntiShear) : []))
      : [];

    const rowsHtml = pls.map((p) => {
      let gType = 'Sin guía';
      if (isPuzzle) {
        const targets = activePrintSlots.map((sl) => sl.targetCode).join(', ');
        gType = activePrintSlots.length + ' ranura(s)' + (targets ? (' → ' + targets) : '');
      } else {
        gType = (p.hasSup && p.hasInf) ? 'Sup+Inf' : (p.hasSup ? 'Guía Sup (#N+1)' : (p.hasInf ? 'Guía Inf (#N-1)' : 'Sin guía'));
      }
      const rotStr = p.rotated ? '🔄 Girada 90° (enderezar a 0°)' : '0° directa';
      return (
        '<tr>' +
          '<td><strong>Pieza ' + escapeGuideXml(p.islandCode) + '</strong></td>' +
          '<td><strong>Tablero #' + (p.boardIndex + 1) + '</strong></td>' +
          '<td>Pos (' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ') mm</td>' +
          '<td>' + p.w.toFixed(1) + ' × ' + p.h.toFixed(1) + ' mm</td>' +
          '<td>' + escapeGuideXml(gType) + '</td>' +
          '<td>' + rotStr + '</td>' +
        '</tr>'
      );
    }).join('');

    const rightMetaHtml = isPuzzle
      ? (sliceAxisName + ' = ' + slice.coord.toFixed(2) + ' mm | Ranuras: <strong>' + activePrintSlots.length + '</strong>')
      : (sliceAxisName + ' = ' + slice.coord.toFixed(2) + ' mm | Alt. acum.: <strong>' + accumH + ' mm</strong>');

    const stepInstructionHtml = buildStepInstructionHTML(slice, stepIdx, activeSlices, pls, stepMeta);

    stepCardsList.push(
      '<div class="card step-card">' +
        '<div class="card-header">' +
          '<div>' +
            '<span class="step-num">❑ PASO ' + (stepIdx + 1) + ' / ' + totalSteps + '</span> ' +
            phasePillHtml +
            '<strong>' + escapeGuideXml(sliceTitle) + '</strong> — <span style="color:#0369a1;font-weight:700;">' + escapeGuideXml(roleLabel) + '</span>' +
          '</div>' +
          '<div style="font-family:monospace;font-size:10.5px;color:#334155;">' +
            rightMetaHtml +
          '</div>' +
        '</div>' +
        '<div class="step-instruction">' + stepInstructionHtml + '</div>' +
        '<div class="diagrams-grid">' +
          '<div class="diag-box">' +
            '<div class="diag-title">1. Localización en Tablero (Verde)</div>' +
            locatorSvg +
          '</div>' +
          '<div class="diag-box">' +
            '<div class="diag-title">' + (isPuzzle ? '2. Ranuras de Encaje a 0°' : '2. Plano de Encaje y Guías a 0°') + '</div>' +
            alignSvg +
          '</div>' +
          '<div class="diag-box">' +
            '<div class="diag-title">' + (isPuzzle ? '3. Planta de Retícula Ortogonal' : '3. Alzado de Apilado Vertical') + '</div>' +
            stackSvg +
          '</div>' +
        '</div>' +
        '<table class="parts-table">' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>'
    );
  });

  const tabsSummary = state.tabsEnabled
    ? (state.tabMode === 'count'
        ? (state.tabCount + ' micro-uniones de ' + state.tabWidthMM.toFixed(1) + ' mm por pieza')
        : ('1 micro-unión de ' + state.tabWidthMM.toFixed(1) + ' mm cada ' + state.tabSpacingMM.toFixed(0) + ' mm'))
    : 'Corte continuo';

  const splitGridMeta = state.splitModelEnabled
    ? (typeof getPrimarySplitGrid === 'function' ? getPrimarySplitGrid() : (typeof getSliceSplitGrid === 'function' ? getSliceSplitGrid(state.axis, 0) : null))
    : null;
  const splitSummaryHtml = (splitGridMeta && splitGridMeta.totalParts > 1)
    ? (' · Gran Formato: ' + splitGridMeta.cols + '×' + splitGridMeta.rows + ' (' + splitGridMeta.totalParts + ' bloques)')
    : '';

  const modeMetaStr = (isPuzzle
    ? ('Puzzle 3D (' + state.puzzleAxes.toUpperCase() + ') · ' + totalSteps + ' costillas (' + state.puzzleMaterialThicknessMM.toFixed(2) + ' mm · ' + state.puzzleTotalSlotsCount + ' ranuras)')
    : ('Eje ' + axisName + ' · ' + totalSteps + ' láminas (' + state.thickness.toFixed(2) + ' mm / capa)')) + splitSummaryHtml;

  const laserPriorityBoxHtml =
    '<div class="priority-box">' +
      '<div style="font-weight:700;font-size:10.5px;color:#0369a1;margin-bottom:4px;">A) Orden de Prioridad de Capas en la Cortadora Láser (dentro de cada Tablero):</div>' +
      '<div class="priority-grid">' +
        '<div class="priority-item" style="border-left:3px solid #16a34a;">' +
          '<strong>1º GRABADO TEXTO (#008800 / C00)</strong>' +
          '<span>Graba el código <code>' + (isPuzzle ? (state.puzzleAxes === 'xyz' ? 'X1 / Y1 / Z1' : 'A1 / B1') : '#N') + '</code> con el tablero intacto.</span>' +
        '</div>' +
        '<div class="priority-item" style="border-left:3px solid #f59e0b;">' +
          '<strong>' + (isPuzzle ? '2º RANURAS MEDIA MADERA' : '2º GUÍAS PEGADO (#ff8800 / #9900ff)') + '</strong>' +
          '<span>' + (isPuzzle ? 'Ranuras integradas en el contorno rojo.' : 'Marcado superficial rápido de siluetas guía.') + '</span>' +
        '</div>' +
        '<div class="priority-item" style="border-left:3px solid #2563eb;">' +
          '<strong>3º CORTE HUECOS (#0055ff / C03)</strong>' +
          '<span>Agujeros internos antes de soltar el exterior.</span>' +
        '</div>' +
        '<div class="priority-item" style="border-left:3px solid #dc2626;">' +
          '<strong>4º CORTE EXTERIOR (#ff0000 / C04)</strong>' +
          '<span>Perímetro exterior en último lugar' + (state.tabsEnabled ? ' (con micro-uniones).' : '.') + '</span>' +
        '</div>' +
      '</div>' +
    '</div>';

  // Construir paginación DIN A4 a doble cara (Anverso Impar = Lomo Izquierdo / Reverso Par = Lomo Derecho)
  // en modo de 2 columnas por defecto (6 pasos por cara A4 = 12 pasos por hoja física a doble cara)
  const stepsOnFirstPage = state.nestedBoards.length <= 2 ? 4 : (state.nestedBoards.length <= 4 ? 2 : 0);
  const stepsPerFullA4Page = 6;
  const pagesContent = [];

  // Página 1 (Anverso Impar #1): Cabecera + Resumen + Tableros + Primeros pasos que caben en la 1ª cara A4
  const firstPageSteps = stepCardsList.slice(0, stepsOnFirstPage);
  let firstPageHtml =
    '<div class="doc-header-block">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;">' +
        '<h1>Guía de Corte y Montaje: ' + escapeGuideXml(state.modelName) + '</h1>' +
        '<span style="font-size:10.5px;color:#475569;font-weight:600;">Formato DIN A4 Dúplex Encuadernable · 2 Columnas</span>' +
      '</div>' +
      '<div class="meta-grid">' +
        '<div class="meta-item"><strong>Dimensiones Pieza</strong>' + state.dimsMM.x.toFixed(1) + ' × ' + state.dimsMM.y.toFixed(1) + ' × ' + state.dimsMM.z.toFixed(1) + ' mm</div>' +
        '<div class="meta-item"><strong>Sistema Constructivo</strong>' + escapeGuideXml(modeMetaStr) + '</div>' +
        '<div class="meta-item"><strong>Tableros de Corte</strong>' + state.nestedBoards.length + ' tab. de ' + state.boardWidthMM.toFixed(0) + '×' + state.boardHeightMM.toFixed(0) + ' mm</div>' +
        '<div class="meta-item"><strong>Sujeción (Tabs)</strong>' + escapeGuideXml(tabsSummary) + '</div>' +
      '</div>' +
    '</div>' +
    '<h2>1. Planos Vectoriales de Tableros y Orden de Corte</h2>' +
    laserPriorityBoxHtml +
    '<p style="font-size:10.5px;margin:4px 0 6px 0;"><strong>B) Secuencia recomendada de tableros:</strong> ' + priorityHtml + '</p>' +
    boardsHtml;

  const puzzleSection2Heading = isPuzzle
    ? (plan.puzzleOrderMode === 'sequential'
        ? 'Secuencia Ilustrada de Ensamblaje sin Pegamento (Secuencial por Eje)'
        : 'Secuencia Ilustrada de Ensamblaje sin Pegamento (Núcleo Autoestable → Relleno)')
    : ('Secuencia Ilustrada de Montaje Paso a Paso (De Abajo a Arriba: #1 → #' + state.slices.length + ')');

  const puzzlePhasesSummaryHtml = (isPuzzle && plan.puzzlePhasesSummary && plan.puzzlePhasesSummary.length > 0)
    ? ('<div class="phases-summary-box">' +
         '<div class="phases-summary-title">' +
           (plan.puzzleOrderMode === 'sequential' ? '📐 Orden secuencial por eje' : '🏗️ Orden estructural por fases (Núcleo → Armazón → 3.er Eje / Cierre)') +
         '</div>' +
         '<div class="phases-summary-grid">' +
           plan.puzzlePhasesSummary.map((ph) =>
             '<div class="phase-summary-item"><strong>' + escapeGuideXml(ph.phaseTitle) + '</strong><span>' + escapeGuideXml(ph.codes.join(' → ')) + '</span></div>'
           ).join('') +
         '</div>' +
       '</div>')
    : '';

  if (firstPageSteps.length > 0) {
    firstPageHtml +=
      '<h2>2. ' + puzzleSection2Heading + '</h2>' +
      puzzlePhasesSummaryHtml +
      '<div class="steps-grid">' + firstPageSteps.join('') + '</div>';
  }
  pagesContent.push(firstPageHtml);

  // Páginas siguientes: empaquetar de 6 en 6 pasos (3 filas × 2 columnas) por cara DIN A4
  for (let i = stepsOnFirstPage; i < stepCardsList.length; i += stepsPerFullA4Page) {
    const chunk = stepCardsList.slice(i, i + stepsPerFullA4Page);
    let pageChunkHtml = '';
    if (i === 0) {
      pageChunkHtml +=
        '<h2>2. ' + puzzleSection2Heading + '</h2>' +
        puzzlePhasesSummaryHtml;
    }
    pageChunkHtml += '<div class="steps-grid">' + chunk.join('') + '</div>';
    pagesContent.push(pageChunkHtml);
  }

  const totalA4Pages = pagesContent.length;
  const totalPhysicalSheets = Math.ceil(totalA4Pages / 2);

  // Si el total de páginas es impar, añadir indicación en el pie o permitir hoja par limpia
  const paginatedA4Html = pagesContent.map((contentHtml, idx) => {
    const pageNum = idx + 1;
    const isOdd = (pageNum % 2 === 1);
    const sideClass = isOdd ? 'a4-page-odd' : 'a4-page-even';
    const sideBadge = isOdd
      ? 'ANVERSO (Cara Impar · Lomo a la Izquierda ◀)'
      : 'REVERSO (Cara Par · Lomo a la Derecha ▶)';
    const isLast = pageNum === totalA4Pages;

    const footerCredits = isLast
      ? ('<div class="footer">' +
          '<div><strong>LayerStudio 3D</strong> · Autor: <strong>Norberto Martín Afonso</strong> · Licencia GNU AGPL v3.0 (Sección 7b)</div>' +
          '<div>https://github.com/nmarafo/layerstudio3D · X: @NorbertoMartnAf · GitHub/HF: @nmarafo</div>' +
        '</div>')
      : '';

    return (
      '<section class="a4-sheet ' + sideClass + '">' +
        '<div class="binding-spine" title="Margen de encuadernación y perforación Dúplex">' +
          '<span class="punch-hole hole-1"></span>' +
          '<span class="spine-label">LOMO ENCUADERNACIÓN</span>' +
          '<span class="punch-hole hole-2"></span>' +
        '</div>' +
        '<div class="a4-sheet-inner">' +
          '<div class="running-header">' +
            '<span><strong>' + escapeGuideXml(state.modelName) + '</strong> · ' + escapeGuideXml(modeMetaStr) + '</span>' +
            '<span class="duplex-side-tag">' + sideBadge + '</span>' +
          '</div>' +
          '<div class="a4-sheet-body">' +
            contentHtml +
            footerCredits +
          '</div>' +
          '<div class="running-footer">' +
            '<span>LayerStudio 3D — Guía Técnica de Taller (DIN A4 Dúplex · 2 Columnas)</span>' +
            '<span><strong>Página ' + pageNum + ' de ' + totalA4Pages + '</strong> (Hoja física ' + Math.ceil(pageNum / 2) + ' de ' + totalPhysicalSheets + ')</span>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }).join('\n');

  return [
    '<!DOCTYPE html>',
    '<html lang="es">',
    '<head>',
    '<meta charset="UTF-8" />',
    '<title>Guía DIN A4 Dúplex Encuadernable — ' + escapeGuideXml(state.modelName) + ' (LayerStudio 3D)</title>',
    '<style>',
    '  @page { size: A4 portrait; margin: 7mm 7mm 7mm 7mm; }',
    '  @page :right { margin-left: 14mm; margin-right: 7mm; }',
    '  @page :left { margin-left: 7mm; margin-right: 14mm; }',
    '  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    '  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; background: #cbd5e1; margin: 0; padding: 16px; line-height: 1.32; }',
    '  .container { max-width: 210mm; margin: 0 auto; }',
    '  .no-print-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 10px; margin-bottom: 14px; box-shadow: 0 4px 14px rgba(15,23,42,0.25); }',
    '  .no-print-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 11px; }',
    '  .btn-print { background: #0284c7; color: #fff; border: none; padding: 7px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }',
    '  .btn-mode { background: #1e293b; color: #e2e8f0; border: 1px solid #475569; padding: 5px 10px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 11px; }',
    '  .btn-mode.active { background: #0369a1; border-color: #38bdf8; color: #ffffff; }',
    '  /* Hoja DIN A4 con lomo alterno (Anverso Impar = Izquierda, Reverso Par = Derecha) */',
    '  .a4-sheet { position: relative; background: #ffffff; width: 100%; margin: 0 auto 16px auto; border: 1px solid #94a3b8; border-radius: 6px; box-shadow: 0 4px 16px rgba(15,23,42,0.12); page-break-after: always; break-after: page; overflow: hidden; }',
    '  .a4-sheet:last-child { page-break-after: auto; break-after: auto; }',
    '  .a4-page-odd { padding: 8mm 8mm 8mm 16mm; }',
    '  .a4-page-even { padding: 8mm 16mm 8mm 8mm; }',
    '  .binding-spine { position: absolute; top: 0; bottom: 0; width: 10mm; background: repeating-linear-gradient(45deg, #f8fafc, #f8fafc 4px, #f1f5f9 4px, #f1f5f9 8px); display: flex; flex-direction: column; align-items: center; justify-content: space-around; pointer-events: none; }',
    '  .a4-page-odd .binding-spine { left: 0; border-right: 1px dashed #94a3b8; }',
    '  .a4-page-even .binding-spine { right: 0; border-left: 1px dashed #94a3b8; }',
    '  .spine-label { writing-mode: vertical-rl; text-orientation: mixed; font-size: 7.5px; font-weight: 700; letter-spacing: 0.14em; color: #64748b; }',
    '  .punch-hole { width: 5mm; height: 5mm; border-radius: 50%; border: 1.2px dashed #64748b; background: #e2e8f0; }',
    '  body.hide-spine-marks .binding-spine { display: none !important; }',
    '  .running-header { display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: #475569; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-bottom: 6px; }',
    '  .a4-page-even .running-header, .a4-page-even .running-footer { flex-direction: row-reverse; }',
    '  .duplex-side-tag { font-family: monospace; font-weight: 700; color: #0369a1; font-size: 9px; }',
    '  .running-footer { display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: #475569; border-top: 1px solid #cbd5e1; padding-top: 4px; margin-top: 6px; }',
    '  h1 { margin: 0; font-size: 16px; color: #0f172a; }',
    '  h2 { margin: 7px 0 5px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.03em; color: #0369a1; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 2px; }',
    '  .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin: 5px 0; }',
    '  .meta-item { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 4px 7px; font-size: 10px; }',
    '  .meta-item strong { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; }',
    '  .priority-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid; }',
    '  .priority-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }',
    '  .priority-item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 4px 6px; font-size: 9.5px; }',
    '  .priority-item strong { display: block; font-size: 9.5px; color: #0f172a; margin-bottom: 1px; }',
    '  .priority-item span { display: block; font-size: 8.8px; color: #334155; line-height: 1.25; }',
    '  .boards-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-bottom: 6px; }',
    '  .boards-grid.single-board { grid-template-columns: 1fr; }',
    '  .steps-grid { display: grid; grid-template-columns: 1fr; gap: 6px; }',
    '  body.grid-2col-steps .steps-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }',
    '  body.grid-2col-steps .diagrams-grid { grid-template-columns: repeat(3, 1fr); gap: 3px; }',
    '  body.grid-2col-steps .step-instruction { font-size: 9.5px; padding: 4px 6px; }',
    '  .card { border: 1px solid #94a3b8; border-radius: 6px; padding: 6px 8px; background: #ffffff; page-break-inside: avoid; break-inside: avoid; }',
    '  .card-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; margin-bottom: 4px; font-size: 11px; }',
    '  .step-num { background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; font-weight: 800; padding: 1px 6px; border-radius: 4px; font-size: 10px; margin-right: 4px; }',
    '  .phase-pill { display: inline-block; padding: 1px 5px; border-radius: 4px; font-size: 9px; font-weight: 800; margin-right: 3px; }',
    '  .phases-summary-box { background: #f0fdf4; border: 1px solid #86efac; border-radius: 6px; padding: 5px 8px; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid; }',
    '  .phases-summary-title { font-size: 10px; font-weight: 700; color: #065f46; margin-bottom: 4px; }',
    '  .phases-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 4px; }',
    '  .phase-summary-item { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 5px; font-size: 8.8px; }',
    '  .phase-summary-item strong { display: block; color: #0f172a; font-size: 9px; }',
    '  .phase-summary-item span { font-family: monospace; color: #0369a1; }',
    '  .step-instruction { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 3.5px solid #0284c7; border-radius: 5px; padding: 5px 8px; margin-bottom: 5px; font-size: 10.5px; color: #0f172a; line-height: 1.35; }',
    '  .step-instruction code { background: #e2e8f0; padding: 0 4px; border-radius: 3px; font-family: monospace; font-size: 9.5px; }',
    '  .badge { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 9.5px; font-weight: 700; }',
    '  .badge-emerald { background: #d1fae5; color: #065f46; border: 1px solid #34d399; }',
    '  .badge-amber { background: #fef3c7; color: #92400e; border: 1px solid #fbbf24; }',
    '  .chip { display: inline-block; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 3px; padding: 0.5px 4px; font-family: monospace; font-size: 9.5px; margin: 1px; }',
    '  .chips-row { font-size: 9.5px; color: #334155; margin-top: 4px; padding-top: 3px; border-top: 1px dashed #cbd5e1; }',
    '  .diagrams-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 4px; }',
    '  .diag-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 4px; }',
    '  .diag-title { font-size: 9px; font-weight: 700; color: #1e293b; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.02em; }',
    '  .parts-table { width: 100%; border-collapse: collapse; font-size: 9.8px; }',
    '  .parts-table td { border: 1px solid #cbd5e1; padding: 2.5px 6px; text-align: left; background: #f8fafc; }',
    '  .footer { margin-top: 8px; padding-top: 6px; border-top: 1px dashed #94a3b8; font-size: 9.5px; color: #475569; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; }',
    '  @media print {',
    '    body { background: #ffffff; padding: 0; margin: 0; }',
    '    .container { max-width: 100%; margin: 0; }',
    '    .no-print-bar { display: none !important; }',
    '    .a4-sheet { border: none; border-radius: 0; box-shadow: none; margin: 0; width: 100%; }',
    '  }',
    '</style>',
    '</head>',
    '<body class="grid-2col-steps">',
    '<div class="container">',
    '  <div class="no-print-bar">',
    '    <div>',
    '      <div style="font-size:13px;font-weight:700;">🖨️ Guía DIN A4 Dúplex Encuadernable — ' + escapeGuideXml(state.modelName) + '</div>',
    '      <div style="font-size:11px;color:#94a3b8;">📄 <strong>' + totalA4Pages + ' páginas A4</strong> (' + totalPhysicalSheets + ' hoja(s) física(s) imprimiendo por ambas caras · Volteo por borde largo)</div>',
    '    </div>',
    '    <div class="no-print-controls">',
    '      <button type="button" id="btnCol2" class="btn-mode active" onclick="document.body.classList.add(\'grid-2col-steps\');document.getElementById(\'btnCol2\').classList.add(\'active\');document.getElementById(\'btnCol1\').classList.remove(\'active\');">📗 2 Columnas (6 Pasos/Pág · Por Defecto)</button>',
    '      <button type="button" id="btnCol1" class="btn-mode" onclick="document.body.classList.remove(\'grid-2col-steps\');document.getElementById(\'btnCol1\').classList.add(\'active\');document.getElementById(\'btnCol2\').classList.remove(\'active\');">📘 1 Columna (Amplio)</button>',
    '      <button type="button" class="btn-mode" onclick="document.body.classList.toggle(\'hide-spine-marks\');">📏 Mostrar/Ocultar Guía de Lomo</button>',
    '      <button type="button" class="btn-print" onclick="window.print()">🖨️ Imprimir DIN A4 Doble Cara / PDF</button>',
    '    </div>',
    '  </div>',
    paginatedA4Html,
    '</div>',
    '</body>',
    '</html>'
  ].join('\n');
}

function safeGuideBrowserDownload(blob, filename) {
  if (typeof triggerBrowserDownload === 'function') {
    triggerBrowserDownload(blob, filename);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadIllustratedAssemblyGuideHtml() {
  const htmlContent = generateIllustratedAssemblyGuideHTML();
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  safeGuideBrowserDownload(blob, (state.modelName || 'Modelo3D') + '_GUIA_ILUSTRADA_MONTAJE.html');
}

function printIllustratedAssemblyGuide() {
  const htmlContent = generateIllustratedAssemblyGuideHTML();
  const printWin = window.open('', '_blank');
  if (printWin && printWin.document) {
    printWin.document.open();
    printWin.document.write(htmlContent);
    printWin.document.close();
    setTimeout(() => {
      printWin.focus();
      printWin.print();
    }, 350);
    return;
  }
  // Fallback con iframe oculto si el navegador bloquea ventanas emergentes
  let printFrame = document.getElementById('illustratedGuidePrintFrame');
  if (printFrame) {
    printFrame.remove();
  }
  printFrame = document.createElement('iframe');
  printFrame.id = 'illustratedGuidePrintFrame';
  printFrame.style.position = 'fixed';
  printFrame.style.right = '0';
  printFrame.style.bottom = '0';
  printFrame.style.width = '0';
  printFrame.style.height = '0';
  printFrame.style.border = '0';
  document.body.appendChild(printFrame);
  const frameDoc = printFrame.contentWindow || printFrame.contentDocument;
  const doc = frameDoc.document || frameDoc;
  doc.open();
  doc.write(htmlContent);
  doc.close();
  setTimeout(() => {
    if (printFrame.contentWindow) {
      printFrame.contentWindow.focus();
      printFrame.contentWindow.print();
    }
  }, 400);
}

// Genera el texto completo de la Guía de Corte y Montaje (para descargar en .TXT e incluir en el .ZIP)
function generateFullAssemblyGuideText() {
  const isPuzzle = state.constructionMode === 'puzzle3d';
  const plan = buildAssemblyAndCuttingPlan();
  const axisName = state.axis.toUpperCase();
  const splitGridTxt = state.splitModelEnabled
    ? (typeof getPrimarySplitGrid === 'function' ? getPrimarySplitGrid() : (typeof getSliceSplitGrid === 'function' ? getSliceSplitGrid(state.axis, 0) : null))
    : null;
  const splitTxtLine = (splitGridTxt && splitGridTxt.totalParts > 1)
    ? ('Subdivisión Modular Gran Formato: ACTIVA (' + splitGridTxt.cols + 'x' + splitGridTxt.rows + ' = ' + splitGridTxt.totalParts + ' conjuntos modulares de ' + splitGridTxt.partW.toFixed(1) + 'x' + splitGridTxt.partH.toFixed(1) + ' mm | Unión: ' + state.splitJointType + ')')
    : 'Subdivisión Modular Gran Formato: Desactivada (1 bloque único)';

  const lines = [
    '========================================================================',
    isPuzzle
      ? 'GUÍA DE CORTE Y ENSAMBLAJE PUZZLE 3D SIN PEGAMENTO (MEDIA MADERA)'
      : 'GUÍA DE CORTE / IMPRESIÓN Y MONTAJE PASO A PASO (DE ABAJO A ARRIBA)',
    '========================================================================',
    'Modelo: ' + state.modelName,
    'Dimensiones totales de la pieza: ' + state.dimsMM.x.toFixed(2) + ' x ' + state.dimsMM.y.toFixed(2) + ' x ' + state.dimsMM.z.toFixed(2) + ' mm',
    isPuzzle
      ? ('Sistema constructivo: PUZZLE 3D ENCAJABLE SIN PEGAMENTO (Ejes ' + state.puzzleAxes.toUpperCase() + ' · Espesor material: ' + state.puzzleMaterialThicknessMM.toFixed(2) + ' mm · Holgura ranura: ' + state.puzzleSlotClearanceMM.toFixed(2) + ' mm)')
      : ('Eje perpendicular de laminado: Eje ' + axisName + ' (Montaje de menor a mayor cota ' + axisName + ')'),
    isPuzzle
      ? ('Estrategia de montaje: ' + (plan.puzzleOrderMode === 'sequential' ? 'Secuencial por eje (Serie A -> B -> C)' : 'Estructural progresiva (Núcleo autoestable -> Armazón -> 3.er Eje Z -> Flotantes/Cierre)'))
      : null,
    isPuzzle
      ? ('Total costillas e intersecciones: ' + plan.selectedSlices.length + ' piezas (' + state.puzzleTotalSlotsCount + ' ranuras de encaje a media madera)')
      : ('Grosor por lámina: ' + state.thickness.toFixed(2) + ' mm | Total láminas: ' + plan.selectedSlices.length),
    splitTxtLine,
    'Varillas guía de alineación: ' + ((!isPuzzle && state.rodCount > 0) ? (state.rodCount + ' varilla(s) de Ø' + state.rodDiameter + ' mm') : (isPuzzle ? 'No necesarias (auto-alineación por ranuras a media madera)' : 'Sin varillas (alineación por guías grabadas)')),
    'Micro-uniones de sujeción (corte por presión): ' + (state.tabsEnabled
      ? (state.tabMode === 'count'
          ? ('ACTIVAS (' + state.tabCount + ' puntos sin cortar de ' + state.tabWidthMM.toFixed(1) + ' mm por pieza para desprender a presión)')
          : ('ACTIVAS (1 punto de ' + state.tabWidthMM.toFixed(1) + ' mm cada ' + state.tabSpacingMM.toFixed(0) + ' mm de perímetro)'))
      : 'Desactivadas (corte perimetral 100% continuo)'),
    'Tableros generados: ' + state.nestedBoards.length + ' tablero(s) de ' + state.boardWidthMM.toFixed(0) + ' x ' + state.boardHeightMM.toFixed(0) + ' mm',
    '',
    '------------------------------------------------------------------------',
    '1. ORDEN DE CORTE EN LÁSER / CNC (DENTRO DE CADA TABLERO)',
    '------------------------------------------------------------------------',
    'Configura tu software láser (LightBurn / RDWorks / Inkscape) en este orden de capas:',
    '  1º VERDE   (#008800) - GRABADO DE TEXTO: Graba el código de pieza (' + (isPuzzle ? (state.puzzleAxes === 'xyz' ? 'X1, Y1, Z1...' : 'A1, B1...') : '#N') + ').',
    '  2º NARANJA (#ff8800) - GUÍA LÁMINA SUPERIOR (#N+1): Marcado continuo rápido superficial.',
    '  3º VIOLETA (#9900ff) - GUÍA LÁMINA INFERIOR (#N-1): Marcado continuo rápido superficial.',
    '  4º AZUL    (#0055ff) - CORTE INTERIOR: Corta primero huecos internos y agujeros.',
    '  5º ROJO    (#ff0000) - CORTE EXTERIOR: Corta al final el contorno exterior (incluye ranuras de encaje).',
    '',
    'ORDEN RECOMENDADO DE TABLEROS:',
    '  ' + plan.boardPriorityOrder.map((bIdx, i) => (i + 1) + 'º Tablero #' + (bIdx + 1)).join('  -->  '),
    ''
  ];

  state.nestedBoards.forEach((board, bIdx) => {
    const codes = board.placements.map((pl) => {
      const sNum = pl.island.sliceIndex + 1;
      const baseCode = (isPuzzle && pl.island.puzzleCode) ? pl.island.puzzleCode : ('#' + sNum);
      const code = pl.island.customCode || (pl.island.totalIslandsInSlice > 1 ? (baseCode + '.' + (pl.island.islandIdxInSlice + 1)) : baseCode);
      return code + (pl.rotated ? ' (Rotada 90°)' : '');
    });
    lines.push('  * TABLERO #' + (bIdx + 1) + ' (' + board.placements.length + ' piezas | Uso ' + board.efficiency.toFixed(1) + '%): ' + codes.join(', '));
  });

  lines.push('');
  lines.push('------------------------------------------------------------------------');
  lines.push(isPuzzle
    ? (plan.puzzleOrderMode === 'sequential'
        ? '2. SECUENCIA DE ENSAMBLAJE SIN PEGAMENTO (SECUENCIAL POR EJE)'
        : '2. SECUENCIA DE ENSAMBLAJE SIN PEGAMENTO (NÚCLEO AUTOESTABLE -> RELLENO)')
    : ('2. SECUENCIA DE MONTAJE PASO A PASO (DE ABAJO A ARRIBA: #1 -> #' + state.slices.length + ')'));
  lines.push('------------------------------------------------------------------------');

  if (isPuzzle && plan.puzzlePhasesSummary && plan.puzzlePhasesSummary.length > 0) {
    lines.push('RESUMEN DE FASES:');
    plan.puzzlePhasesSummary.forEach((ph) => {
      lines.push('  * ' + ph.phaseTitle + ': ' + ph.codes.join(' -> '));
    });
  }

  let lastTxtPhaseNum = null;
  plan.selectedSlices.forEach((slice, stepIdx) => {
    const sIdx = slice.index;
    const sNum = sIdx + 1;
    const pls = plan.slicePlacementsMap.get(sIdx) || [];
    const accumH = (stepIdx + 1) * state.thickness;
    const sliceAxisName = (slice.sliceAxis || state.axis).toUpperCase();
    const stepMeta = (isPuzzle && plan.stepMetaBySliceIndex) ? plan.stepMetaBySliceIndex.get(sIdx) : null;

    if (isPuzzle && stepMeta && stepMeta.phaseNumber !== lastTxtPhaseNum) {
      lastTxtPhaseNum = stepMeta.phaseNumber;
      lines.push('');
      lines.push('--- ' + stepMeta.phaseTitle.toUpperCase() + ' (' + stepMeta.phaseSubtitle + ') ---');
    }

    const plainInstruction = buildStepInstructionHTML(slice, stepIdx, plan.selectedSlices, pls, stepMeta)
      .replace(/<[^>]+>/g, '');

    if (isPuzzle) {
      const roleInfo = getPuzzleRoleMetaBadgeInfo(slice, stepMeta);
      const activeSlotsTxtCount = stepMeta ? stepMeta.activeSlots.length : (slice.puzzleSlots ? slice.puzzleSlots.filter((sl) => sl && !sl.skippedForAntiShear).length : 0);
      const pieceNoun = slice.puzzleSeries === 'C' ? 'PLANTA ' : 'COSTILLA ';
      lines.push('');
      lines.push('PASO ' + (stepIdx + 1) + ' — ' + pieceNoun + (slice.puzzleCode || ('#' + sNum)) + ' ' + roleInfo.txtTag + ' (Eje ' + sliceAxisName + ' = ' + slice.coord.toFixed(2) + ' mm | Ranuras: ' + activeSlotsTxtCount + ')');
      lines.push('  ' + plainInstruction);
      pls.forEach((p) => {
        const rotNote = p.rotated ? ' | Cortada rotada 90° en tablero -> Enderezar a 0°' : ' | Orientación 0° directa';
        lines.push('  - Pieza ' + p.islandCode + ': Extraer de TABLERO #' + (p.boardIndex + 1) + ' en pos (' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ' mm) | Medida ' + p.w.toFixed(1) + 'x' + p.h.toFixed(1) + ' mm' + rotNote);
      });
    } else {
      const role = stepIdx === 0 ? '[BASE INFERIOR]' : (stepIdx === plan.selectedSlices.length - 1 ? '[CIMA SUPERIOR]' : '[CAPA INTERMEDIA]');
      lines.push('');
      lines.push('PASO ' + (stepIdx + 1) + ' — LÁMINA #' + sNum + ' ' + role + ' (Cota ' + axisName + ' = ' + slice.coord.toFixed(2) + ' mm | Altura acumulada: ' + accumH.toFixed(1) + ' mm)');
      lines.push('  ' + plainInstruction);
      if (pls.length === 0) {
        lines.push('  ! Pieza no empaquetada (supera las dimensiones del tablero actual).');
      } else {
        pls.forEach((p) => {
          const gType = (p.hasSup && p.hasInf) ? '[Ambas Guías]' : (p.hasSup ? '[Guía Sup]' : (p.hasInf ? '[Guía Inf]' : '[Sin guía]'));
          const rotNote = p.rotated ? ' | ATENCIÓN: Cortada rotada 90° en el tablero -> Enderezar al montar' : ' | Orientación 0° directa';
          const clipNote = p.isClippedToBoard ? (' | RECORTADA AL TABLERO (Orig: ' + p.origWidth.toFixed(1) + 'x' + p.origHeight.toFixed(1) + ' mm)') : '';
          lines.push('  - Isla ' + p.islandCode + ': Extraer de TABLERO #' + (p.boardIndex + 1) + ' en pos (' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ' mm) | Medida ' + p.w.toFixed(1) + 'x' + p.h.toFixed(1) + ' mm | ' + gType + rotNote + clipNote);
        });
      }
    }
  });

  lines.push('');
  lines.push('========================================================================');
  lines.push('CRÉDITOS, AUTORÍA Y LICENCIA — LAYERSTUDIO 3D');
  lines.push('========================================================================');
  lines.push('Autor: Norberto Martín Afonso');
  lines.push('Licencia: GNU Affero General Public License v3.0 (AGPL-3.0-or-later)');
  lines.push('          con cláusula de atribución obligatoria (Sección 7b).');
  lines.push('Repositorio: https://github.com/nmarafo/layerstudio3D');
  lines.push('Redes sociales:');
  lines.push('  - X (Twitter):  https://x.com/NorbertoMartnAf (@NorbertoMartnAf)');
  lines.push('  - GitHub:       https://github.com/nmarafo (@nmarafo)');
  lines.push('  - Hugging Face: https://huggingface.co/nmarafo (@nmarafo)');
  lines.push('  - Instagram:    https://instagram.com/nmar_afo (@nmar_afo)');

  return lines.filter((l) => l !== null).join('\n');
}

function downloadAssemblyGuideTxt() {
  const txt = generateFullAssemblyGuideText();
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  safeGuideBrowserDownload(blob, (state.modelName || 'Modelo3D') + '_GUIA_CORTE_Y_MONTAJE.txt');
}

// ============================================================================
// MODAL DE CRÉDITOS, AUTORÍA, LICENCIA Y REDES SOCIALES
// ============================================================================
function openCreditsModal() {
  const modal = document.getElementById('creditsModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeCreditsModal() {
  const modal = document.getElementById('creditsModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// Exposición explícita en window para garantizar disponibilidad global desde atributos onclick HTML
if (typeof window !== 'undefined') {
  window.openBoardInfoModal = openBoardInfoModal;
  window.closeBoardInfoModal = closeBoardInfoModal;
  window.openAssemblyGuideModal = openAssemblyGuideModal;
  window.closeAssemblyGuideModal = closeAssemblyGuideModal;
  window.switchAssemblyGuideTab = switchAssemblyGuideTab;
  window.setPuzzleGuideOrderMode = setPuzzleGuideOrderMode;
  window.toggleGuideIllustrations = toggleGuideIllustrations;
  window.toggleSliceAssembledCheck = toggleSliceAssembledCheck;
  window.resetAssemblyChecklist = resetAssemblyChecklist;
  window.jumpToSliceAndBoardFromGuide = jumpToSliceAndBoardFromGuide;
  window.generateIllustratedAssemblyGuideHTML = generateIllustratedAssemblyGuideHTML;
  window.downloadIllustratedAssemblyGuideHtml = downloadIllustratedAssemblyGuideHtml;
  window.printIllustratedAssemblyGuide = printIllustratedAssemblyGuide;
  window.generateFullAssemblyGuideText = generateFullAssemblyGuideText;
  window.downloadAssemblyGuideTxt = downloadAssemblyGuideTxt;
  window.openCreditsModal = openCreditsModal;
  window.closeCreditsModal = closeCreditsModal;
}

