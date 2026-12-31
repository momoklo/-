window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  // 确定性伪随机数（确保每次构建微缩沙盘布局完全一致、精致可控）
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // 2D 平滑值噪声
  function hash2(ix, iz) {
    const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise2(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
  }

  function fbm2(x, z, octaves) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    const count = octaves || 4;
    for (let i = 0; i < count; i++) {
      sum += amp * valueNoise2(x * freq, z * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return sum / norm;
  }

  // 点到线段最短距离
  function distToSegment(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const c1 = wx * vx + wz * vz;
    if (c1 <= 0) return Math.hypot(px - ax, pz - az);
    const c2 = vx * vx + vz * vz;
    if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
    const t = c1 / c2;
    return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
  }

  // 点到折线最短距离
  function distToPolyline(px, pz, pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
    return best;
  }

  // 多边形点内判断 + 最短边界带符号距离（内部为正，外部为负）
  function polygonSDF(px, pz, poly) {
    let inside = false;
    let minDist = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1];
      const xj = poly[j][0], zj = poly[j][1];
      const intersect = ((zi > pz) !== (zj > pz)) &&
        (px < (xj - xi) * (pz - zi) / ((zj - zi) || 1e-6) + xi);
      if (intersect) inside = !inside;
      const d = distToSegment(px, pz, xi, zi, xj, zj);
      if (d < minDist) minDist = d;
    }
    return inside ? minDist : -minDist;
  }

  // ========== 厦门岛群真实方位轮廓定义（X: 西-东, Z: 北-南） ==========
  const XIAMEN_ISLAND_POLY = [
    [-4.9, -4.6], [-4.5, -2.5], [-4.9, -0.7], [-4.5, 0.8],
    [-4.7, 2.2], [-4.3, 3.6], [-3.7, 4.9], [-2.9, 5.1],
    [-2.5, 4.2], [-2.0, 4.3], [-1.9, 5.1], [-0.4, 5.2],
    [1.1, 5.4], [2.4, 5.8], [3.5, 5.6], [4.9, 5.0],
    [6.7, 4.5], [8.5, 3.5], [10.0, 2.1], [10.9, 0.1],
    [10.8, -2.0], [9.6, -4.1], [8.2, -3.5], [7.2, -4.7],
    [5.2, -5.6], [2.2, -5.9], [-1.4, -5.8], [-3.5, -5.4]
  ];

  // 鼓浪屿轮廓
  const GULANGYU_POLY = [
    [-9.5, 1.3], [-7.9, 0.8], [-6.6, 1.4], [-6.1, 2.4],
    [-6.1, 3.6], [-5.9, 4.5], [-6.7, 5.2], [-7.7, 5.0],
    [-8.6, 5.4], [-10.0, 5.2], [-11.3, 4.3], [-11.5, 2.9],
    [-10.8, 1.8]
  ];

  // 集美半岛（位于北侧边缘，通过高集海堤/厦门大桥连接厦门本岛）
  const JIMEI_POLY = [
    [-5.0, -11.9], [4.6, -11.9], [4.2, -9.8], [3.2, -8.8],
    [2.3, -8.3], [1.4, -8.35], [0.4, -8.8], [-0.5, -8.1],
    [-1.7, -8.1], [-2.7, -8.7], [-3.8, -9.3], [-4.8, -10.5]
  ];

  // 海沧远岸微缩角（左上角山水框景，平衡博物馆构图）
  const HAICANG_POLY = [
    [-14.9, -11.9], [-10.2, -11.9], [-10.8, -9.2], [-12.0, -7.2],
    [-13.5, -6.2], [-14.9, -5.6]
  ];

  // 筼筜湖（内湖开挖）
  const YUNDANG_LAKE_POLY = [
    [-4.1, 0.1], [-2.8, -0.6], [-1.1, -0.9], [0.7, -0.8],
    [1.6, -0.3], [1.2, 0.4], [-0.8, 0.3], [-2.7, 0.5]
  ];

  // 沙坡尾避风坞小海湾凹槽
  const SHAPOWEI_BAY_POLY = [
    [-3.15, 4.35], [-2.35, 4.15], [-2.05, 4.85], [-2.65, 5.05]
  ];

  // 龙舟池（集美学村内湾）
  const DRAGON_POND_POLY = [
    [-1.55, -8.35], [-0.55, -8.35], [-0.4, -9.05], [-1.45, -9.15]
  ];

  // 厦门大学芙蓉湖（微缩景观湖）
  const FURONG_LAKE_CENTER = [0.65, 4.15];

  // 重点山地峰脊（高度、中心、主/副半径、旋转角）
  const MOUNTAIN_PEAKS = [
    // 厦门岛东坪山 / 云顶岩（最高峰，形成雄秀东方山水背景）
    { x: 5.9, z: 1.5, h: 2.95, rx: 3.1, rz: 2.2, rot: -0.3 },
    { x: 7.6, z: 0.7, h: 2.35, rx: 2.2, rz: 1.8, rot: 0.2 },
    { x: 4.5, z: 0.2, h: 1.95, rx: 2.1, rz: 1.6, rot: 0.4 },
    // 万石山 / 植物园山岭
    { x: 3.4, z: 2.3, h: 1.55, rx: 2.3, rz: 1.6, rot: -0.2 },
    { x: 1.8, z: 1.8, h: 1.28, rx: 1.8, rz: 1.4, rot: 0.3 },
    // 五老峰（紧贴南普陀寺背后）
    { x: 0.05, z: 2.05, h: 1.62, rx: 1.35, rz: 0.95, rot: 0.1 },
    { x: -1.0, z: 2.15, h: 1.15, rx: 1.15, rz: 0.85, rot: -0.25 },
    // 仙岳山与狐尾山（山海健康步道云海线山脊）
    { x: -2.2, z: -2.5, h: 1.42, rx: 1.7, rz: 1.25, rot: 0.15 },
    { x: 0.5, z: -3.4, h: 1.88, rx: 2.6, rz: 1.45, rot: -0.1 },
    { x: 3.6, z: -3.1, h: 1.55, rx: 2.1, rz: 1.35, rot: 0.2 },
    { x: 6.2, z: -2.2, h: 1.25, rx: 1.9, rz: 1.4, rot: 0 },
    // 磨心山/曾厝垵东侧山肩
    { x: 5.5, z: 3.2, h: 1.25, rx: 1.8, rz: 1.15, rot: 0.1 },
    // 鼓浪屿日光岩与笔架山
    { x: -8.9, z: 3.55, h: 1.52, rx: 1.15, rz: 0.95, rot: 0.2 },
    { x: -10.1, z: 3.2, h: 1.05, rx: 1.25, rz: 1.0, rot: -0.3 },
    { x: -7.7, z: 1.95, h: 0.82, rx: 1.05, rz: 0.95, rot: 0.1 },
    // 集美北山背景与海沧远峰
    { x: -2.6, z: -10.8, h: 1.25, rx: 2.4, rz: 1.4, rot: 0 },
    { x: 1.8, z: -11.0, h: 0.98, rx: 2.2, rz: 1.3, rot: 0 },
    { x: -13.1, z: -9.8, h: 1.45, rx: 2.5, rz: 2.4, rot: 0.4 }
  ];

  // 平整台地（保证核心建筑“坐”在水平稳固的台基上，绝不悬空或斜插）
  const FLATTEN_PADS = [
    { x: -7.7, z: 1.9, r: 0.95, soft: 0.65, h: 0.78 },    // 八卦楼台地
    { x: -8.3, z: 5.0, r: 0.7, soft: 0.45, h: 0.26 },     // 菽庄花园
    { x: -6.4, z: 4.2, r: 0.68, soft: 0.45, h: 0.34 },    // 皓月园
    { x: -3.2, z: 1.3, r: 0.9, soft: 0.55, h: 0.26 },     // 八市
    { x: -3.5, z: 2.6, r: 1.05, soft: 0.55, h: 0.28 },    // 中山路
    { x: -2.9, z: 4.9, r: 0.85, soft: 0.4, h: 0.24 },     // 双子塔底座
    { x: -0.1, z: 3.05, r: 1.15, soft: 0.55, h: 0.38 },   // 南普陀寺台基坪
    { x: 0.65, z: 4.4, r: 1.15, soft: 0.55, h: 0.28 },    // 厦门大学校区
    { x: 2.9, z: 5.4, r: 0.8, soft: 0.42, h: 0.36 },      // 胡里山炮台
    { x: 5.4, z: 4.6, r: 1.05, soft: 0.55, h: 0.28 },     // 曾厝垵
    { x: 8.8, z: 2.9, r: 1.1, soft: 0.6, h: 0.22 },       // 黄厝沙滩岸线
    { x: 2.9, z: 1.7, r: 0.9, soft: 0.55, h: 0.82 },      // 植物园中心台地
    { x: -0.2, z: -9.35, r: 1.1, soft: 0.55, h: 0.30 },   // 集美南薰楼
    { x: 1.75, z: -8.9, r: 0.85, soft: 0.48, h: 0.28 },   // 集美鳌园
    { x: -0.9, z: -0.3, r: 0.6, soft: 0.35, h: 0.16 }     // 白鹭洲湖心岛
  ];

  // 主要道路折线（用于地形烘焙及路缘石/路灯细节）
  const ROADS = {
    huandao: [
      [-1.9, 5.1], [-0.4, 5.25], [1.4, 5.4], [2.4, 5.1], [3.7, 5.25],
      [5.3, 4.9], [7.2, 4.1], [8.8, 3.0], [10.0, 1.4], [10.5, -0.7],
      [10.2, -2.6], [9.2, -3.9]
    ],
    lujiang: [
      [-4.6, -2.4], [-4.5, -0.6], [-4.3, 1.1], [-4.4, 2.3],
      [-4.0, 3.6], [-3.4, 4.7]
    ],
    simingSouth: [
      [-4.1, 2.7], [-2.5, 2.7], [-1.3, 2.9], [-0.2, 3.6], [0.5, 4.8]
    ],
    zhongshan: [
      [-4.35, 2.6], [-3.2, 2.6], [-2.1, 2.55]
    ],
    hubin: [
      [-4.2, -1.0], [-2.2, -1.15], [0.2, -1.1], [2.6, -0.9], [5.8, -0.8]
    ]
  };

  function getLandSDF(x, z) {
    const d1 = polygonSDF(x, z, XIAMEN_ISLAND_POLY);
    const d2 = polygonSDF(x, z, GULANGYU_POLY);
    const d3 = polygonSDF(x, z, JIMEI_POLY);
    const d4 = polygonSDF(x, z, HAICANG_POLY);
    // 叠加微小自然岸线有机抖动
    const n = (fbm2(x * 0.65 + 11.3, z * 0.65 - 7.1, 3) - 0.5) * 0.42;
    let sdf = Math.max(d1, d2, d3, d4) + n;
    // 沙坡尾小避风坞凹槽
    const dSpw = polygonSDF(x, z, SHAPOWEI_BAY_POLY);
    if (dSpw > -0.25) sdf = Math.min(sdf, -dSpw);
    return sdf;
  }

  function isInYundangLake(x, z) {
    // 留出白鹭洲湖心小岛
    const islandDist = Math.hypot((x + 0.9) * 1.15, (z + 0.3) * 1.45);
    if (islandDist < 0.62) return false;
    return polygonSDF(x, z, YUNDANG_LAKE_POLY) > 0;
  }

  function getYundangSDF(x, z) {
    const lake = polygonSDF(x, z, YUNDANG_LAKE_POLY);
    const islandDist = Math.hypot((x + 0.9) * 1.15, (z + 0.3) * 1.45);
    const notIsland = islandDist - 0.58;
    return Math.min(lake, notIsland);
  }

  function getDragonPondSDF(x, z) {
    return polygonSDF(x, z, DRAGON_POND_POLY);
  }

  function getTerrainHeight(x, z) {
    const sdf = getLandSDF(x, z);

    // 海底缓坡（供树脂半透明海块呈现层次分明的浅滩→深海青渐变）
    if (sdf <= -0.15) {
      const seaDepth = smoothstep(-0.15, -3.4, sdf);
      const seaWave = (fbm2(x * 0.45, z * 0.45, 2) - 0.5) * 0.14;
      return lerp(-0.08, -1.08, seaDepth) + seaWave;
    }

    // 海岸抬升基台
    let coast = smoothstep(-0.15, 0.55, sdf);
    let h = lerp(-0.08, 0.24, coast);

    // 叠加轻微地貌肌理
    const baseNoise = fbm2(x * 0.36 + 3.1, z * 0.36 + 8.7, 4);
    const ridgeNoise = 1.0 - Math.abs(fbm2(x * 0.52 - 5.2, z * 0.52 + 2.1, 3) * 2.0 - 1.0);
    h += (baseNoise - 0.3) * 0.22 * coast;

    // 东方山水特征峰脊叠加
    let peakSum = 0;
    for (let i = 0; i < MOUNTAIN_PEAKS.length; i++) {
      const p = MOUNTAIN_PEAKS[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const ca = Math.cos(p.rot), sa = Math.sin(p.rot);
      const lx = (dx * ca - dz * sa) / p.rx;
      const lz = (dx * sa + dz * ca) / p.rz;
      const d2 = lx * lx + lz * lz;
      if (d2 < 3.6) {
        // 略带山水峭拔感的高斯 + 岭线调制
        const fall = Math.exp(-d2 * 1.48);
        const crag = 0.86 + 0.24 * ridgeNoise;
        peakSum += p.h * fall * crag;
      }
    }
    // 使用轻微压缩防止邻峰过度累加刺破画幅
    h += (peakSum / (1 + peakSum * 0.13)) * smoothstep(0.0, 0.72, sdf);

    // 鼓浪屿日光岩陡峭花岗岩台峰再强化
    const dr = Math.hypot((x + 8.9) / 0.85, (z - 3.55) / 0.75);
    if (dr < 1.8) {
      h += 0.42 * Math.exp(-dr * dr * 2.2);
    }

    // 沙滩区域柔和放平
    const baicheng = smoothstep(1.5, 0.4, Math.hypot((x - 1.9) * 0.85, (z - 5.45) * 1.9));
    const huangcuo = smoothstep(2.0, 0.5, Math.hypot((x - 8.9) * 0.7, (z - 3.0) * 0.9));
    const gangzai = smoothstep(1.1, 0.3, Math.hypot((x + 8.9) * 1.0, (z - 5.15) * 1.8));
    const beachBlend = Math.max(baicheng, huangcuo, gangzai) * smoothstep(0.0, 0.45, sdf);
    if (beachBlend > 0) {
      h = lerp(h, 0.11 + smoothstep(-0.1, 0.55, sdf) * 0.12, beachBlend * 0.72);
    }

    // 核心景点平整台地
    for (let i = 0; i < FLATTEN_PADS.length; i++) {
      const pad = FLATTEN_PADS[i];
      const d = Math.hypot(x - pad.x, z - pad.z);
      if (d < pad.r + pad.soft) {
        const t = 1.0 - smoothstep(pad.r, pad.r + pad.soft, d);
        h = lerp(h, pad.h, t * 0.92);
      }
    }

    // 开挖筼筜湖与龙舟池内湾水面以下
    const dYd = getYundangSDF(x, z);
    if (dYd > -0.18) {
      const t = smoothstep(-0.18, 0.22, dYd);
      h = lerp(h, -0.22, t);
    }
    const dDp = getDragonPondSDF(x, z);
    if (dDp > -0.14) {
      const t = smoothstep(-0.14, 0.16, dDp);
      h = lerp(h, -0.18, t);
    }
    // 芙蓉湖浅凹槽
    const dFr = Math.hypot((x - FURONG_LAKE_CENTER[0]) * 1.4, (z - FURONG_LAKE_CENTER[1]) * 1.9);
    if (dFr < 0.46) {
      h = lerp(h, 0.12, smoothstep(0.46, 0.18, dFr));
    }

    // 限制外边缘自然压低
    const edgeFade = smoothstep(14.95, 14.3, Math.abs(x)) * smoothstep(11.95, 11.3, Math.abs(z));
    if (edgeFade < 1 && sdf > 0) {
      h = lerp(h * 0.88, h, edgeFade);
    }

    return h;
  }

  function getTerrainNormal(x, z) {
    const eps = 0.08;
    const hL = getTerrainHeight(x - eps, z);
    const hR = getTerrainHeight(x + eps, z);
    const hD = getTerrainHeight(x, z - eps);
    const hU = getTerrainHeight(x, z + eps);
    const n = new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
    return n;
  }

  // 计算地表与建筑/水系关系（供纹理烘焙与植被避让使用）
  function isBeachArea(x, z) {
    const sdf = getLandSDF(x, z);
    if (sdf < -0.08 || sdf > 0.65) return false;
    const b1 = Math.hypot((x - 1.9) * 0.9, (z - 5.45) * 2.0) < 1.35;
    const b2 = Math.hypot((x - 8.9) * 0.72, (z - 3.0) * 0.95) < 1.85;
    const b3 = Math.hypot((x + 8.9) * 1.0, (z - 5.15) * 2.0) < 1.05;
    const b4 = Math.hypot((x - 5.3) * 0.9, (z - 5.05) * 2.1) < 1.15;
    return b1 || b2 || b3 || b4;
  }

  ns.WORLD = {
    WIDTH: 30,
    DEPTH: 24,
    WATER_Y: 0.0,
    SEABED_Y: -1.15,
    XIAMEN_ISLAND_POLY,
    GULANGYU_POLY,
    JIMEI_POLY,
    HAICANG_POLY,
    YUNDANG_LAKE_POLY,
    DRAGON_POND_POLY,
    SHAPOWEI_BAY_POLY,
    FURONG_LAKE_CENTER,
    FLATTEN_PADS,
    ROADS,
    MOUNTAIN_PEAKS
  };

  ns.math = {
    mulberry32,
    clamp,
    lerp,
    smoothstep,
    fbm2,
    valueNoise2,
    distToSegment,
    distToPolyline,
    polygonSDF,
    getLandSDF,
    getYundangSDF,
    getDragonPondSDF,
    isInYundangLake,
    isBeachArea,
    getTerrainHeight,
    getTerrainNormal
  };
})(window.XiamenDiorama);
