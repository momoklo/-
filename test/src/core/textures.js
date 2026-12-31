window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  const { WORLD, math } = ns;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureTexture(canvas, repeatX, repeatY, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX && repeatY) {
      tex.repeat.set(repeatX, repeatY);
    }
    if (isColor !== false) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  // ========== 1. 圆柱筒瓦纹理（闽南红陶瓦 / 官式鎏金瓦 / 嘉庚青琉璃瓦） ==========
  function createRoofTileSet(baseHex, darkHex, highlightHex) {
    const w = 256, h = 256;
    const cCol = makeCanvas(w, h);
    const ctx = cCol.getContext('2d');
    const cBump = makeCanvas(w, h);
    const bctx = cBump.getContext('2d');

    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, 0, w, h);

    const cols = 16;
    const colW = w / cols;
    const rng = math.mulberry32(9132);

    // 筒瓦竖向瓦垄
    for (let i = 0; i < cols; i++) {
      const x = i * colW;
      const g = ctx.createLinearGradient(x, 0, x + colW, 0);
      g.addColorStop(0.0, darkHex);
      g.addColorStop(0.28, baseHex);
      g.addColorStop(0.55, highlightHex);
      g.addColorStop(0.84, baseHex);
      g.addColorStop(1.0, darkHex);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, colW, h);

      const bg = bctx.createLinearGradient(x, 0, x + colW, 0);
      bg.addColorStop(0.0, '#222222');
      bg.addColorStop(0.32, '#bdbdbd');
      bg.addColorStop(0.5, '#f2f2f2');
      bg.addColorStop(0.75, '#b0b0b0');
      bg.addColorStop(1.0, '#222222');
      bctx.fillStyle = bg;
      bctx.fillRect(x, 0, colW, h);

      // 细微手工窑变色差
      ctx.fillStyle = `rgba(30,18,12,${0.03 + rng() * 0.06})`;
      ctx.fillRect(x, 0, colW, h);
    }

    // 横向瓦片搭接阴影线
    const rows = 10;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.fillStyle = 'rgba(20, 12, 8, 0.24)';
      ctx.fillRect(0, y, w, 2.2);
      ctx.fillStyle = 'rgba(255, 240, 220, 0.12)';
      ctx.fillRect(0, y + 2.2, w, 1.5);

      bctx.fillStyle = '#181818';
      bctx.fillRect(0, y, w, 2.5);
    }

    return {
      map: configureTexture(cCol, 2.5, 2.0, true),
      bumpMap: configureTexture(cBump, 2.5, 2.0, false)
    };
  }

  // ========== 2. 闽南“红砖白石”砌体纹理 ==========
  function createMinnanBrickSet() {
    const w = 256, h = 256;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const b = makeCanvas(w, h);
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#d8cec0';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#5a5a5a';
    bctx.fillRect(0, 0, w, h);

    const rng = math.mulberry32(4421);
    const rows = 14;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const isWhiteBand = (r === 11 || r === 12 || r === 13);
      const cols = isWhiteBand ? 6 : 8;
      const cw = w / cols;
      const offset = (r % 2) * cw * 0.5;
      for (let i = -1; i <= cols; i++) {
        const x = i * cw + offset;
        if (isWhiteBand) {
          const v = 204 + Math.floor(rng() * 24);
          ctx.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
          bctx.fillStyle = '#c8c8c8';
        } else {
          const rr = 148 + Math.floor(rng() * 34);
          const gg = 72 + Math.floor(rng() * 20);
          const bb = 54 + Math.floor(rng() * 14);
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
          bctx.fillStyle = `rgb(${155 + Math.floor(rng() * 40)},${155 + Math.floor(rng() * 40)},${155 + Math.floor(rng() * 40)})`;
        }
        ctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
        bctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      }
    }
    return {
      map: configureTexture(c, 2, 1.5, true),
      bumpMap: configureTexture(b, 2, 1.5, false)
    };
  }

  // ========== 3. 花岗岩石阶/台基砌块纹理 ==========
  function createGraniteSet() {
    const w = 256, h = 256;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const b = makeCanvas(w, h);
    const bctx = b.getContext('2d');
    const rng = math.mulberry32(7731);

    ctx.fillStyle = '#b9b1a2';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#555555';
    bctx.fillRect(0, 0, w, h);

    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = w / cols;
      const off = (r % 2) * cw * 0.5;
      for (let i = -1; i <= cols; i++) {
        const shade = 198 + Math.floor(rng() * 26);
        ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 16})`;
        ctx.fillRect(i * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
        bctx.fillStyle = '#d4d4d4';
        bctx.fillRect(i * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
    }
    // 细微石材麻点
    for (let i = 0; i < 1600; i++) {
      const px = rng() * w;
      const py = rng() * h;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(90,82,70,0.08)' : 'rgba(255,250,240,0.1)';
      ctx.fillRect(px, py, 2, 2);
    }
    return {
      map: configureTexture(c, 2, 2, true),
      bumpMap: configureTexture(b, 2, 2, false)
    };
  }

  // ========== 4. 博物馆黑胡桃木底座纹理 ==========
  function createWalnutSet() {
    const w = 512, h = 256;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const b = makeCanvas(w, h);
    const bctx = b.getContext('2d');
    const rng = math.mulberry32(319);

    ctx.fillStyle = '#38291d';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin(y * 0.08) * 0.5 + 0.5;
      const dark = Math.floor(38 + wave * 24 + rng() * 12);
      ctx.fillStyle = `rgb(${dark + 18},${dark + 4},${dark - 9})`;
      ctx.fillRect(0, y, w, 2);

      const bv = 95 + Math.floor(wave * 55 + rng() * 25);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(0, y, w, 2);
    }
    // 木纹流线
    ctx.strokeStyle = 'rgba(22,14,8,0.28)';
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      const baseY = rng() * h;
      ctx.lineWidth = 0.8 + rng() * 1.6;
      for (let x = 0; x <= w; x += 24) {
        const yy = baseY + Math.sin(x * 0.015 + i * 0.7) * (3 + rng() * 4);
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    return {
      map: configureTexture(c, 2, 1, true),
      bumpMap: configureTexture(b, 2, 1, false)
    };
  }

  // ========== 5. 南洋骑楼门面立面贴图 ==========
  function createQilouFacadeTexture(wallHex, shutterHex) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, 256, 256);

    // 檐口装饰线脚
    ctx.fillStyle = 'rgba(255, 250, 240, 0.72)';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillStyle = 'rgba(90, 68, 48, 0.25)';
    ctx.fillRect(0, 16, 256, 4);
    ctx.fillRect(0, 128, 256, 6);

    // 三开间二楼百叶窗与券眉
    const bays = [24, 98, 172];
    for (const bx of bays) {
      ctx.fillStyle = 'rgba(255, 248, 234, 0.7)';
      ctx.fillRect(bx - 5, 36, 66, 70);
      ctx.fillStyle = shutterHex;
      ctx.fillRect(bx, 42, 56, 60);
      // 暖光窗心
      ctx.fillStyle = 'rgba(255, 210, 130, 0.42)';
      ctx.fillRect(bx + 12, 50, 32, 42);
      ctx.strokeStyle = 'rgba(65, 45, 28, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 12, 50, 32, 42);
      ctx.beginPath();
      ctx.moveTo(bx + 28, 50);
      ctx.lineTo(bx + 28, 92);
      ctx.moveTo(bx + 12, 71);
      ctx.lineTo(bx + 44, 71);
      ctx.stroke();

      // 底层骑楼券拱阴影廊洞
      ctx.fillStyle = '#33261d';
      ctx.beginPath();
      ctx.moveTo(bx, 256);
      ctx.lineTo(bx, 182);
      ctx.arc(bx + 28, 182, 28, Math.PI, 0, false);
      ctx.lineTo(bx + 56, 256);
      ctx.closePath();
      ctx.fill();

      // 廊内暖色店灯微光
      const g = ctx.createRadialGradient(bx + 28, 210, 4, bx + 28, 210, 30);
      g.addColorStop(0, 'rgba(255, 206, 128, 0.62)');
      g.addColorStop(1, 'rgba(51, 38, 29, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(bx, 155, 56, 95);
    }

    return configureTexture(c, 1, 1, true);
  }

  // ========== 6. 双子塔青玉玻璃幕墙 ==========
  function createTwinTowerGlass() {
    const c = makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#cfe3e4');
    g.addColorStop(0.35, '#8ab4bc');
    g.addColorStop(0.7, '#5a8792');
    g.addColorStop(1, '#3b5d68');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);

    // 水平楼层幕墙线
    for (let y = 0; y < 512; y += 12) {
      ctx.fillStyle = y % 48 === 0 ? 'rgba(240, 248, 248, 0.45)' : 'rgba(230, 244, 245, 0.16)';
      ctx.fillRect(0, y, 256, y % 48 === 0 ? 2 : 1);
      // 柔和室内暖光灯带点缀
      if ((y * 7) % 5 === 0) {
        ctx.fillStyle = 'rgba(255, 224, 165, 0.18)';
        ctx.fillRect(16, y + 3, 224, 5);
      }
    }
    // 竖向幕墙龙骨
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(x, 0, 1.5, 512);
    }
    return configureTexture(c, 1, 1, true);
  }

  // ========== 7. 博物馆黄铜罗盘徽纹（镶嵌于海面东南角） ==========
  function createCompassRoseTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2, cy = size / 2;

    // 外圈双刻线
    ctx.strokeStyle = 'rgba(208, 173, 102, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 200, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 186, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 刻度
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 172 : 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
      ctx.stroke();
    }

    // 八芒星指针
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const major = i % 2 === 0;
      const len = major ? 156 : 104;
      const half = major ? 20 : 12;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a + Math.PI / 2) * half, cy + Math.sin(a + Math.PI / 2) * half);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.closePath();
      ctx.fillStyle = major ? 'rgba(218, 184, 114, 0.85)' : 'rgba(196, 160, 92, 0.56)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - Math.PI / 2) * half, cy + Math.sin(a - Math.PI / 2) * half);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.closePath();
      ctx.fillStyle = major ? 'rgba(148, 112, 54, 0.72)' : 'rgba(130, 98, 48, 0.45)';
      ctx.fill();
    }

    // 方位篆意文字
    ctx.fillStyle = 'rgba(232, 200, 134, 0.92)';
    ctx.font = 'bold 34px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('北', cx, cy - 224);
    ctx.font = '24px "Noto Serif SC", "Songti SC", serif';
    ctx.fillStyle = 'rgba(216, 182, 114, 0.74)';
    ctx.fillText('南', cx, cy + 224);
    ctx.fillText('东', cx + 224, cy);
    ctx.fillText('西', cx - 224, cy);

    return configureTexture(c, false, false, true);
  }

  // ========== 8. 前沿展签黄铜铭牌贴图 ==========
  function createPlaqueTexture() {
    const c = makeCanvas(1024, 160);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 1024, 160);
    g.addColorStop(0, '#9d773f');
    g.addColorStop(0.5, '#d2ad68');
    g.addColorStop(1, '#9a733b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 160);

    // 拉丝横纹
    for (let y = 0; y < 160; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,248,225,0.08)' : 'rgba(60,40,15,0.05)';
      ctx.fillRect(0, y, 1024, 1);
    }

    // 边框刻槽
    ctx.strokeStyle = 'rgba(64, 44, 18, 0.6)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 996, 132);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 22, 980, 116);

    // 四角铆钉
    for (const [rx, ry] of [[34, 34], [990, 34], [34, 126], [990, 126]]) {
      ctx.fillStyle = '#5e431c';
      ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ebd093';
      ctx.beginPath(); ctx.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#2d1e0d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('厦 门 · 海 上 花 园 微 缩 舆 图', 512, 66);
    ctx.font = '600 21px Georgia, serif';
    ctx.fillStyle = 'rgba(54, 36, 14, 0.85)';
    ctx.fillText('XIAMEN  MINIATURE  DIORAMA  ·  ORIENTAL  SHANSHUI  COLLECTION', 512, 116);

    return configureTexture(c, false, false, true);
  }

  // ========== 9. 接触阴影柔和贴花（让所有建筑真正“坐”在地面上） ==========
  function createContactShadowTexture() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
    g.addColorStop(0.0, 'rgba(34, 24, 16, 0.56)');
    g.addColorStop(0.45, 'rgba(38, 27, 18, 0.34)');
    g.addColorStop(0.75, 'rgba(42, 31, 22, 0.12)');
    g.addColorStop(1.0, 'rgba(42, 31, 22, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return configureTexture(c, false, false, true);
  }

  // ========== 10. 建筑暖光灯笼光晕 ==========
  function createGlowSpriteTexture() {
    const size = 128;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 224, 152, 0.95)');
    g.addColorStop(0.3, 'rgba(255, 182, 92, 0.42)');
    g.addColorStop(0.7, 'rgba(240, 128, 56, 0.08)');
    g.addColorStop(1.0, 'rgba(240, 128, 56, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return configureTexture(c, false, false, true);
  }

  // ========== 11. 烘焙 1280×1024「东方山水 × 矿物颜料 × AO 凹缝」地形贴图与等高线层 ==========
  function createTerrainBakedTextures() {
    const w = 1024;
    const h = 820;
    const cCol = makeCanvas(w, h);
    const ctx = cCol.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;

    const cBump = makeCanvas(w, h);
    const bctx = cBump.getContext('2d');
    const bImg = bctx.createImageData(w, h);
    const bData = bImg.data;

    const cContour = makeCanvas(w, h);
    const ctCtx = cContour.getContext('2d');
    const ctImg = ctCtx.createImageData(w, h);
    const ctData = ctImg.data;

    const W = WORLD.WIDTH;
    const D = WORLD.DEPTH;
    const heights = new Float32Array(w * h);

    // 预采样高度场以便计算精细坡度与腔体 AO（Ambient Occlusion）
    for (let j = 0; j < h; j++) {
      const z = (j / (h - 1) - 0.5) * D;
      for (let i = 0; i < w; i++) {
        const x = (i / (w - 1) - 0.5) * W;
        heights[j * w + i] = math.getTerrainHeight(x, z);
      }
    }

    function hAt(i, j) {
      const ii = i < 0 ? 0 : i >= w ? w - 1 : i;
      const jj = j < 0 ? 0 : j >= h ? h - 1 : j;
      return heights[jj * w + ii];
    }

    const mix = math.lerp;
    const smooth = math.smoothstep;

    for (let j = 0; j < h; j++) {
      const z = (j / (h - 1) - 0.5) * D;
      for (let i = 0; i < w; i++) {
        const x = (i / (w - 1) - 0.5) * W;
        const idx = j * w + i;
        const p = idx * 4;
        const elev = heights[idx];

        // 坡度 & 局地曲率（凹缝处自然加深形成软 AO！）
        const dx = (hAt(i + 2, j) - hAt(i - 2, j)) * 0.25;
        const dz = (hAt(i, j + 2) - hAt(i, j - 2)) * 0.25;
        const slope = Math.hypot(dx, dz);
        const avgNear = (hAt(i - 5, j) + hAt(i + 5, j) + hAt(i, j - 5) + hAt(i, j + 5)) * 0.25;
        const avgWide = (hAt(i - 12, j) + hAt(i + 12, j) + hAt(i, j - 12) + hAt(i, j + 12)) * 0.25;
        const cavity = math.clamp((avgNear - elev) * 2.2 + (avgWide - elev) * 0.9, -0.25, 0.42);
        const ao = math.clamp(1.0 - cavity * 0.72, 0.62, 1.08);

        // 细微宣纸/矿物颜料肌理噪声
        const grain = (math.fbm2(x * 1.9 + 5, z * 1.9 - 3, 3) - 0.5);
        const wash = math.fbm2(x * 0.55 - 2, z * 0.55 + 4, 3);

        let r, g, b;

        if (elev <= 0.02) {
          // 海底渐层：浅滩青白碧玉 → 深海墨青（透过上方半透明树脂海呈立体层次）
          const deepT = smooth(0.02, -0.95, elev);
          r = mix(174, 24, deepT);
          g = mix(204, 68, deepT);
          b = mix(186, 86, deepT);
          // 靠岸沙色透光浅礁
          const shoreGlow = smooth(-0.18, 0.02, elev);
          r = mix(r, 212, shoreGlow * 0.36);
          g = mix(g, 206, shoreGlow * 0.28);
          b = mix(b, 178, shoreGlow * 0.22);
        } else {
          // 陆地：千里江山石绿 / 苔青 / 赭石花岗岩 / 暖沙海岸
          // 低地城郭与草坪：清雅茶绿 + 宣纸暖灰
          r = mix(140, 118, wash) + grain * 18;
          g = mix(154, 138, wash) + grain * 16;
          b = mix(116, 98, wash) + grain * 12;

          // 中高海拔山林：沉郁石绿与松青层次
          const midT = smooth(0.32, 1.45, elev);
          r = mix(r, 76 + wash * 26, midT);
          g = mix(g, 108 + wash * 28, midT);
          b = mix(b, 84 + wash * 20, midT);

          // 高峰远山：山水青黛石青微染 + 顶部暖雾高光
          const hiT = smooth(1.65, 2.85, elev);
          r = mix(r, 98, hiT * 0.45);
          g = mix(g, 122, hiT * 0.45);
          b = mix(b, 118, hiT * 0.45);

          // 陡坡花岗岩裸露肌理（赭石 + 浅花岗岩灰暖调）
          const rockMask = smooth(0.055, 0.145, slope);
          const rockTone = 172 + grain * 34 + (elev > 1.3 ? 16 : 0);
          r = mix(r, rockTone * 1.02, rockMask * 0.85);
          g = mix(g, rockTone * 0.94, rockMask * 0.85);
          b = mix(b, rockTone * 0.82, rockMask * 0.85);

          // 沙滩金色细腻海岸（白城、曾厝垵、黄厝、港仔后）
          if (math.isBeachArea(x, z)) {
            const bt = smooth(0.34, 0.08, elev);
            r = mix(r, 224 + grain * 14, bt * 0.92);
            g = mix(g, 206 + grain * 12, bt * 0.92);
            b = mix(b, 166 + grain * 10, bt * 0.92);
          } else {
            // 海岸石堤暗边（增加海陆分界立体感）
            const wallEdge = smooth(0.02, 0.12, elev) * (1 - smooth(0.14, 0.25, elev));
            r = mix(r, 182, wallEdge * 0.55);
            g = mix(g, 172, wallEdge * 0.55);
            b = mix(b, 152, wallEdge * 0.55);
          }

          // 城镇肌理（老城/集美/厦大周边呈浅米灰石板院落底色，与苍翠山林形成节奏）
          const cityDist = Math.min(
            Math.hypot((x + 3.4) * 0.9, (z - 1.9) * 0.72),
            Math.hypot((x - 0.3) * 0.95, (z - 4.4) * 1.2) * 1.15,
            Math.hypot((x - 5.4) * 1.1, (z - 4.6) * 1.3) * 1.25,
            Math.hypot((x + 0.3) * 0.95, (z + 9.4) * 1.25) * 1.2
          );
          if (cityDist < 1.55 && elev < 0.65) {
            const ct = smooth(1.55, 0.45, cityDist);
            r = mix(r, 186 + grain * 12, ct * 0.64);
            g = mix(g, 176 + grain * 12, ct * 0.64);
            b = mix(b, 156 + grain * 10, ct * 0.64);
          }

          // 烘焙核心建筑底部软接触 AO 阴影环（增强微缩沙盘接地感）
          for (let k = 0; k < WORLD.FLATTEN_PADS.length; k++) {
            const pad = WORLD.FLATTEN_PADS[k];
            const pd = Math.hypot(x - pad.x, z - pad.z);
            if (pd < pad.r * 0.85) {
              const pao = 1.0 - smooth(pad.r * 0.85, pad.r * 0.25, pd) * 0.14;
              r *= pao;
              g *= pao;
              b *= pao;
            }
          }

          // 施加地形凹缝 AO
          r *= ao;
          g *= ao;
          b *= ao;

          // 等高线层：古舆图金褐细墨线（间隔 0.22 高度单位）
          const step = 0.22;
          const level = elev / step;
          const frac = Math.abs(level - Math.round(level));
          const lineW = math.clamp(0.032 + slope * 0.14, 0.028, 0.08);
          if (elev > 0.24 && frac < lineW) {
            const isMajor = Math.round(level) % 3 === 0;
            const alpha = (1 - frac / lineW) * (isMajor ? 0.46 : 0.22);
            ctData[p] = 74;
            ctData[p + 1] = 56;
            ctData[p + 2] = 36;
            ctData[p + 3] = Math.floor(alpha * 255);
          }
        }

        // 写回像素
        data[p] = math.clamp(Math.round(r), 0, 255);
        data[p + 1] = math.clamp(Math.round(g), 0, 255);
        data[p + 2] = math.clamp(Math.round(b), 0, 255);
        data[p + 3] = 255;

        const bv = math.clamp(Math.round(128 + grain * 60 + slope * 160), 0, 255);
        bData[p] = bv;
        bData[p + 1] = bv;
        bData[p + 2] = bv;
        bData[p + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    bctx.putImageData(bImg, 0, 0);
    ctCtx.putImageData(ctImg, 0, 0);

    // 在地形烘焙层叠加精致道路线（环岛路、鹭江道、中山路、思明南路、湖滨路）
    function worldToPx(wx, wz) {
      return [(wx / W + 0.5) * w, (wz / D + 0.5) * h];
    }

    function strokeRoad(pts, width, color, edgeColor) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const [px, py] = worldToPx(pt[0], pt[1]);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      if (edgeColor) {
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = width + 3.2;
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.restore();
    }

    strokeRoad(WORLD.ROADS.huandao, 7.2, '#dfd5be', '#9f947f');
    strokeRoad(WORLD.ROADS.lujiang, 6.2, '#d8ceb9', '#978d78');
    strokeRoad(WORLD.ROADS.hubin, 5.4, '#d9d0bb', '#998f7a');
    strokeRoad(WORLD.ROADS.simingSouth, 5.2, '#d5cab4', '#948a75');
    strokeRoad(WORLD.ROADS.zhongshan, 7.6, '#ccb59a', '#8c765c');

    return {
      map: configureTexture(cCol, false, false, true),
      bumpMap: configureTexture(cBump, false, false, false),
      contourMap: configureTexture(cContour, false, false, true)
    };
  }

  ns.createTexturePack = function () {
    const terrain = createTerrainBakedTextures();
    return {
      terrain,
      roofRed: createRoofTileSet('#a84733', '#6b291d', '#c9654b'),
      roofAmber: createRoofTileSet('#be8a3c', '#7d541f', '#dfb062'),
      roofCeladon: createRoofTileSet('#4a756f', '#2b4945', '#6e9b93'),
      roofSlate: createRoofTileSet('#4e5256', '#2e3134', '#70767b'),
      minnanBrick: createMinnanBrickSet(),
      granite: createGraniteSet(),
      walnut: createWalnutSet(),
      qilouCream: createQilouFacadeTexture('#ebe0cb', '#7c5338'),
      qilouTerracotta: createQilouFacadeTexture('#dfb79b', '#6d4732'),
      qilouCeladon: createQilouFacadeTexture('#d7ddd3', '#526860'),
      twinGlass: createTwinTowerGlass(),
      compass: createCompassRoseTexture(),
      plaque: createPlaqueTexture(),
      contactShadow: createContactShadowTexture(),
      glowSprite: createGlowSpriteTexture()
    };
  };
})(window.XiamenDiorama);
