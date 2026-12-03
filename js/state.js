/**
 * LayerStudio 3D - Global State & 3D Scene References
 * Estado reactivo centralizado de la aplicación y referencias de escena Three.js.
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
// ESTADO GLOBAL DE LA APLICACIÓN
// =========================================================================
const state = {
  modelName: 'nudo_toroidal',
  unit: 'mm', // 'mm' | 'cm' | 'm'
  constructionMode: 'stacked', // 'stacked' (Apilado 1 Eje) | 'puzzle3d' (Puzzle 3D Encajable 2 Ejes sin pegamento)
  axis: 'z',  // 'x' | 'y' | 'z' (para modo apilado 1 eje)
  mode: 'count', // 'count' | 'thickness'
  sliceCount: 24,
  thickness: 5,
  // Configuración de Modalidad Puzzle 3D (Costillas ortogonales con ranuras de encaje sin pegamento: 3 ejes por defecto)
  puzzleAxes: 'xyz',           // 'xyz' (3 Ejes simultáneos X × Y × Z por defecto) | 'xy' (encaje Z) | 'xz' (encaje Y) | 'yz' (encaje X)
  puzzleCountA: 7,             // Nº de costillas en el 1º eje (Serie A)
  puzzleCountB: 7,             // Nº de costillas en el 2º eje (Serie B)
  puzzleCountC: 4,             // Nº de costillas en el 3º eje (Serie C, cuando puzzleAxes === 'xyz')
  puzzleStartOffsetAMM: 0.0,   // Desplazamiento del comienzo del laminado en el 1º eje (Serie A) en mm
  puzzleStartOffsetBMM: 0.0,   // Desplazamiento del comienzo del laminado en el 2º eje (Serie B) en mm
  puzzleStartOffsetCMM: 0.0,   // Desplazamiento del comienzo del laminado en el 3º eje (Serie C) en mm
  puzzleStartMode: 'start',    // 'start' (Mover inicio y repartir) | 'symmetric' (Simétrico en ambos extremos) | 'shift' (Desplazar conjunto)
  puzzleRibOffsetsAMM: {},     // Desplazamiento individual en mm por costilla de la Serie A { [seriesIndex]: deltaMM }
  puzzleRibOffsetsBMM: {},     // Desplazamiento individual en mm por costilla de la Serie B { [seriesIndex]: deltaMM }
  puzzleRibOffsetsCMM: {},     // Desplazamiento individual en mm por costilla de la Serie C { [seriesIndex]: deltaMM }
  puzzleHideSeriesA: false,    // true = oculta en la vista todas las costillas del 1.er eje (Serie A)
  puzzleHideSeriesB: false,    // true = oculta en la vista todas las costillas del 2.º eje (Serie B)
  puzzleHideSeriesC: false,    // true = oculta en la vista todas las costillas del 3.er eje (Serie C)
  puzzleHiddenRibs: { A: {}, B: {}, C: {} }, // Costillas individuales ocultas en la vista { A, B, C }
  sliceImageEngravings: {},    // Grabado de imagen personalizado por lámina / costilla { [sliceKey]: config }
  sliceEngravePanelOpen: false,// true = muestra el panel de grabado de imagen sobre la lámina seleccionada en el Inspector 2D
  puzzleEngraveEndRibs: false, // true = graba automáticamente la primera y última costilla de los ejes en modo Puzzle 3D
  puzzleEngraveEndRibsAxes: 'both',      // 'both' (Ejes A y B) | 'A' (Solo Serie A) | 'B' (Solo Serie B)
  puzzleEngraveEndRibsPreset: 'drawing', // 'drawing' | 'crest' | 'medallion' | 'badge'
  puzzleEngraveEndRibsScalePct: 75,      // Escala porcentual del grabado en las costillas extremas (primera y última)
  puzzleEngraveEndRibsMirrorLast: true,  // true = invierte horizontalmente (flipX) el grabado en la última costilla del eje para simetría exterior
  activeSidebarTab: 'cut',     // 'cut' (1-2: Pieza y Corte) | 'clean' (4: Islas y Huecos) | 'finish' (3: Vista 3D y Acabado) | 'boards' (5-6: Tableros) | 'all' (Todo)
  collapsedSidebarCards: {},   // Tarjetas plegadas individualmente en la barra lateral { [cardNum]: boolean }
  legend2DCollapsed: false,    // true = oculta el desglose de colores de la leyenda flotante del visor 2D
  bottomStripCollapsed: false, // true = pliega la galería inferior de miniaturas para dar más altura a los visores 3D y 2D
  puzzleMaterialThicknessMM: 5.0, // Grosor del tablero/poliexpan en mm
  puzzleSlotClearanceMM: 0.0,  // Holgura/tolerancia de encaje en mm (ancho ranura = grosor + holgura)
  puzzleTotalSlotsCount: 0,    // Total de ranuras de encaje generadas
  puzzleSimplifyCutLine: false,// true = simplifica la línea de corte de las costillas del Puzzle 3D preservando las ranuras exactas
  puzzleSimplifyMode: 'rdp',   // 'rdp' (Poligonal limpia) | 'smooth' (Curva suavizada) | 'bridge' (Cerrar entrantes) | 'convex' (Envolvente convexa)
  puzzleSimplifyToleranceMM: 1.5, // Tolerancia de simplificación de la línea de corte en mm
  puzzleSimplifySmoothPasses: 1,  // Pasadas de suavizado Chaikin cuando puzzleSimplifyMode === 'smooth'
  puzzleRawVerticesCount: 0,      // Total de vértices originales en los contornos base del Puzzle 3D
  puzzleSimplifiedVerticesCount: 0, // Total de vértices tras simplificar la línea de corte del Puzzle 3D
  // Modo Autosustentante en Puzzle 3D (la costilla no viene desde el suelo y se sostiene sola con la unión)
  puzzleSelfSupporting: true,         // true = las costillas indicadas no bajan hasta el suelo y se sostienen con la unión (activo por defecto)
  puzzleSelfSupportTarget: 'outer',   // 'outer' (Exteriores y voladizos) | 'series_b' (Serie B) | 'series_a' (Serie A) | 'all' (Todas) | 'custom' (Solo individuales)
  puzzleSelfSupportStyle: 'trim_union', // 'trim_union' (Corte recto bajo unión) | 'arch' (Costilla en arco siguiendo silueta) | 'natural' (Solo perfil 3D flotante)
  puzzleSelfSupportClearanceMM: 22.0, // Altura libre desde el suelo en mm (protegiendo siempre el encaje de unión)
  puzzleDropUnconnectedIslands: true, // true = descarta islas aéreas sueltas que no toquen el suelo ni tengan ranuras de unión
  puzzleSelfSupportRibs: { A: {}, B: {}, C: {} }, // Override individual por costilla { A: {0: true}, B: {}, C: {} }
  puzzleSelfSupportCount: 0,          // Total de costillas actualmente autosustentantes (suspendidas por unión)
  explodeFactor: 0,
  showGhost: true,
  isolateCurrent: false,
  includeLabels: true,
  includeNextSliceGuide: true, // Mostrar/exportar guía de la lámina superior (#N+1)
  includePrevSliceGuide: true, // Mostrar/exportar guía de la lámina inferior (#N-1)
  upperGuideStyle: 'solid',    // 'solid' | 'dashed' (continuo por defecto para velocidad láser)
  lowerGuideStyle: 'solid',    // 'solid' | 'dotted' | 'dashdot' (continuo por defecto para velocidad láser)
  guideOnlyOuter: false,       // true = solo contorno exterior de las lascas adyacentes
  guideClipToSlice: true,      // true = recorta las guías que sobresalgan fuera del contorno de la lasca actual
  rodCount: 0,
  rodDiameter: 4,
  // Marco Configurable 2D para Corte/Grabado alrededor del Tablero o Vectorizado 2D (sin modificar el modelo 3D)
  slicerFrameEnabled: false,          // true = añade un marco 2D de corte y/o grabado alrededor del tablero o lienzo 2D
  slicerFrameFit: 'board',            // 'board' (Alrededor del borde del Tablero / Lienzo 2D) | 'pieces' (Ajustado alrededor de las piezas)
  slicerFrameShape: 'rounded_rect',   // 'rounded_rect' | 'circle' | 'octagon' | 'arch' | 'hexagon'
  slicerFrameLaserMode: 'cut_outer',  // 'cut_outer' (Corte Ext. #ff0000) | 'cut_and_engrave' (Corte Ext. #ff0000 + Orla #008800) | 'cut_window' (Marco Calado: Ext. #ff0000 + Ventana #0055ff) | 'engrave_only' (Solo Orla Grabada #008800)
  slicerFrameStyle: 'double_line',    // 'double_line' | 'ornate_corners' | 'solid_band'
  slicerFrameThicknessMM: 8.0,        // Grosor de la banda/orla del marco en mm
  slicerFrameMarginMM: 2.0,           // Margen / separación respecto al borde del tablero o piezas en mm
  slicerFrameRadiusMM: 6.0,           // Radio de esquina o chaflán en mm (0 = esquina recta)
  slicerFrameKeyhole: false,          // true = añade taladro superior para colgar (#0055ff)
  slicerFrameKeyholeDiamMM: 5.0,      // Diámetro del taladro de colgado en mm
  // Sistema de Micro-uniones / Pestañas de sujeción por presión (Holding Tabs / Bridges)
  tabsEnabled: false,          // true = deja puntos sin cortar para desprender la pieza haciendo presión
  tabMode: 'count',            // 'count' (nº fijo de puntos por pieza) | 'spacing' (cada X mm de perímetro)
  tabCount: 4,                 // Nº de puntos sin cortar por pieza (ej. 4 puntos)
  tabSpacingMM: 60,            // Distancia entre puntos en mm cuando tabMode === 'spacing'
  tabWidthMM: 1.0,             // Longitud sin cortar de cada micro-unión en mm (ej. 1.0 mm)
  tabApplyToHoles: false,      // true = aplica también micro-uniones a los huecos interiores
  tabShowMarkers: true,        // true = resalta visualmente los puentes de sujeción en el visor 2D
  // Filtro de eliminación de islas pequeñas y relleno de huecos internos
  filterSmallIslands: false,   // true = descarta islas inferiores al umbral indicado
  minIslandSizeMM: 10,         // Valor umbral en mm (o mm² si el criterio es área)
  minIslandCriteria: 'max_dim',// 'max_dim' | 'min_dim' | 'area'
  filteredIslandsCount: 0,     // Total de islas descartadas en el modelo actual
  fillInternalHoles: false,    // true = rellena (elimina) los huecos interiores de cada lasca dejándolas macizas
  fillHolesMode: 'all',        // 'all' (Todos los huecos internos) | 'max_dim' (Huecos menores que X mm) | 'area' (Huecos con área menor que X mm²)
  fillHolesMaxSizeMM: 15,      // Umbral máximo de hueco a rellenar en mm (o mm² si fillHolesMode === 'area')
  filledHolesCount: 0,         // Total de huecos internos rellenados en el modelo actual
  // Subdivisión Modular del Modelo en Partes / Conjuntos (Gran Formato)
  splitModelEnabled: false,    // true = divide la figura en conjuntos/bloques modulares (ej. bloques de 30x30 cm para armar figuras de 60x60 o 120x120 cm)
  splitMode: 'max_size',       // 'max_size' (según tamaño máx. de parte/tablero) | 'grid' (según cuadrícula manual Columnas x Filas)
  splitMaxPartWidthMM: 300,    // Ancho máximo por conjunto/parte en mm (estándar habitual: 300 mm = 30 cm)
  splitMaxPartHeightMM: 250,   // Alto máximo por conjunto/parte en mm (estándar habitual: 250 mm = 25 cm)
  splitCols: 2,                // Nº de columnas de división en modo 'grid'
  splitRows: 2,                // Nº de filas de división en modo 'grid'
  splitJointType: 'dovetail',  // 'dovetail' (Cola de Milano / Puzzle ⏢) | 'tenon' (Espiga Rectangular ▭) | 'straight' (Corte Recto ∣)
  splitJointDepthMM: 6.0,      // Profundidad de la pestaña de unión en mm
  splitStaggerLayers: false,   // true = alterna (desfasa) las juntas entre capas pares e impares (aparejo tipo ladrillo)
  splitExplodeFactor: 0,       // Separación visual 3D entre conjuntos/bloques (0% a 100%)
  splitTotalPartsCount: 0,     // Total de sub-piezas generadas tras dividir en bloques
  splitTotalJointsCount: 0,    // Total de conectores mecánicos (colas de milano/espigas) tallados
  // Configuración de Distribución en Tablero (Nesting de islas — estándar por defecto: 30 × 25 cm = 300 × 250 mm)
  nestingEnabled: false,
  boardWidthMM: 300,
  boardHeightMM: 250,
  nestSpacingMM: 3,
  nestMarginMM: 5,
  nestAllowRotate: true,
  nestUseInnerHoles: true,
  nestClipOversized: false,    // true = incluye piezas mayores que el tablero recortando la parte que no cabe
  nestEngraveSliceNum: true,
  nestEngraveGuideType: true,
  nestedBoards: [],            // [{ boardIndex, width, height, margin, placements: [...], efficiency }]
  unfitIslandsCount: 0,        // Islas cuyas dimensiones superan el tamaño total de un tablero
  clippedIslandsCount: 0,      // Islas que fueron recortadas para caber en el tablero
  activeBoardIndex: 0,
  // Configuración de Distribución de Tableros en Soporte Mayor (Apartado 6: Plancha Madre / Cama Láser)
  carrierEnabled: false,       // true = distribuye los tableros generados dentro de un soporte mayor configurable
  carrierWidthMM: 1220,        // Ancho del soporte mayor en mm (ej. 1220 mm = 122 cm)
  carrierHeightMM: 800,        // Alto del soporte mayor en mm (ej. 800 mm = 80 cm)
  carrierSpacingMM: 8,         // Separación entre tableros dentro del soporte mayor en mm
  carrierMarginMM: 10,         // Margen exterior del soporte mayor en mm
  carrierAllowRotate: true,    // true = permite rotar tableros 90° para optimizar cabida en el soporte mayor
  carrierCutBoardBorders: true,// true = corta el perímetro o marco configurable de cada sub-tablero (#ff0000)
  carrierCutOuterBorder: false,// true = corta también el borde perimetral exterior del soporte mayor (#ff0000)
  carrierEngraveBoardLabels: true, // true = graba la etiqueta de cada sub-tablero (TABLERO #1...)
  nestedCarriers: [],          // [{ carrierIndex, width, height, margin, spacing, boardPlacements: [...], totalIslands, efficiency }]
  unfitBoardsCount: 0,         // Tableros cuyas dimensiones superan el soporte mayor
  activeCarrierIndex: 0,
  assemblyGuideTab: 'all',     // 'all' | 'cutting' | 'assembly'
  puzzleGuideOrderMode: 'structural', // 'structural' (Núcleo autoestable -> Armazón -> 3.er eje Z -> Flotantes) | 'sequential' (Eje a eje A -> B -> C)
  guideShowIllustrations: true,// true = muestra diagramas vectoriales automáticos en la guía de montaje
  assembledSlicesDone: {},     // Registro de pasos marcados como montados { [sliceIndex]: boolean }
  // Configuración de Recortables Escolares (Tijeras + Pestañas para Pegamento Escolar)
  papercraftActiveInStudio: false, // true = las lascas actuales en el visor principal son piezas de recortable con pestañas
  papercraftSourceMode: 'model3d', // 'model3d' | 'single_image' | 'multi_images'
  papercraftCutoutType: 'stacked_platforms', // 'stacked_platforms' | 'layered_tabs' | 'accordion_spacers' | 'standee_peana' | 'prism_net'
  papercraftTabDepthMM: 10.0,      // Profundidad de la pestaña de pegamento escolar en mm
  papercraftWallHeightMM: 14.0,    // Altura de plataforma / escalón / separador entre capas en mm
  papercraftShowGlueLabels: true,  // Mostrar etiquetas 'PEGAR' y códigos en pestañas y zonas guía
  papercraftShowScissors: true,    // Mostrar iconos de tijeras en el borde exterior
  view2D: {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    hasMoved: false
  },
  activeSliceIndex: 0,
  isPlaying: false,
  playTimer: null,
  baseVertices: null, // Float32Array centrado en origen
  dimsMM: { x: 120, y: 120, z: 120 },
  slices: [] // [{ index, coord, selected, loops: [{ points, isHole, area }] }]
};

// Variables Three.js
let scene, camera, renderer, controls, raycaster, mouse;
let sliceGroup3D, ghostMesh3D, gridHelper3D;

