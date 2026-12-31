window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  const { math, arch } = ns;

  // 创建透明点击命中体（让微缩建筑点击灵敏友好）
  function addHitBox(group, w, h, d, yCenter, poiId) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    m.position.y = yCenter;
    m.userData.poiId = poiId;
    group.add(m);
    return m;
  }

  // ========== 1. 日光岩（花岗岩层叠巨峰 + 岩壁栈道 + 峰顶避暑亭） ==========
  function buildSunlightRock(mats) {
    const g = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xbda98e, roughness: 0.88, metalness: 0.03
    });
    const darkRockMat = new THREE.MeshStandardMaterial({
      color: 0x8e7c67, roughness: 0.9, metalness: 0.02
    });

    // 多层雕塑感花岗岩巨石叠加
    const boulders = [
      { pos: [0, 0.14, 0], s: [0.95, 0.42, 0.78], r: [0.1, 0.3, -0.05], m: darkRockMat },
      { pos: [-0.22, 0.36, 0.12], s: [0.62, 0.46, 0.56], r: [0.05, 0.8, 0.08], m: rockMat },
      { pos: [0.18, 0.42, -0.1], s: [0.56, 0.52, 0.48], r: [-0.08, -0.4, 0.06], m: rockMat },
      { pos: [-0.02, 0.68, 0.02], s: [0.48, 0.42, 0.42], r: [0.02, 0.2, -0.04], m: rockMat }
    ];
    for (const b of boulders) {
      const geo = new THREE.DodecahedronGeometry(0.5, 1);
      const m = new THREE.Mesh(geo, b.m);
      m.position.set(...b.pos);
      m.scale.set(...b.s);
      m.rotation.set(...b.r);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }

    // 岩顶石台与栏杆
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.08, 8), mats.whiteStone);
    plat.position.y = 0.9;
    g.add(plat);

    // 峰顶飞檐六角观景亭
    const pav = arch.createHexPavilion(0.18, 0.24, mats, mats.roofAmber);
    pav.position.y = 0.94;
    g.add(pav);

    // 半山日光岩寺小殿（红砖燕尾脊）
    const temple = arch.createMinnanGuCuo(0.36, 0.24, 0.16, mats, mats.roofRed);
    temple.position.set(0.36, 0.1, 0.26);
    temple.rotation.y = 0.45;
    g.add(temple);

    // 盘旋石阶
    for (let i = 0; i < 6; i++) {
      const a = -0.6 + i * 0.28;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.09), mats.whiteStone);
      step.position.set(Math.cos(a) * 0.35, 0.22 + i * 0.11, Math.sin(a) * 0.32 + 0.05);
      step.rotation.y = -a;
      g.add(step);
    }

    g.add(arch.createContactShadow(mats, 1.5, 1.3, 0.65));
    addHitBox(g, 1.2, 1.6, 1.1, 0.7, 'gulangyu-sunlight');
    return arch.setShadow(g, true, true);
  }

  // ========== 2. 八卦楼（鼓浪屿红穹顶 + 陶立克券廊柱列 + 八角鼓座） ==========
  function buildBaguaMansion(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 1.55, 1.55, 0.7));

    // 石台基与台阶
    const plinth = arch.createStonePlinth(1.12, 1.12, 0.15, mats, { balustrade: true, stairs: true });
    g.add(plinth);
    const y0 = 0.186;

    // 方形白石柱廊下层
    const baseBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.34, 0.82), mats.minnanBrick);
    baseBody.position.y = y0 + 0.17;
    g.add(baseBody);

    // 四面券廊白柱列（陶立克式列柱）
    const colGeo = new THREE.CylinderGeometry(0.019, 0.022, 0.33, 8);
    for (let side = 0; side < 4; side++) {
      const sideG = new THREE.Group();
      for (let i = -2; i <= 2; i++) {
        const col = new THREE.Mesh(colGeo, mats.whiteStone);
        col.position.set(i * 0.18, y0 + 0.165, 0.45);
        sideG.add(col);
      }
      // 廊顶檐口三角山花
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.11), mats.whiteStone);
      lintel.position.set(0, y0 + 0.34, 0.43);
      sideG.add(lintel);

      const ped = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.1, 3), mats.whiteStone);
      ped.rotation.y = Math.PI / 6;
      ped.scale.set(1.6, 1, 0.25);
      ped.position.set(0, y0 + 0.4, 0.47);
      sideG.add(ped);

      sideG.rotation.y = (side * Math.PI) / 2;
      g.add(sideG);
    }

    // 八角形白石鼓座
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.22, 8), mats.whiteStone);
    drum.position.y = y0 + 0.46;
    g.add(drum);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.025), mats.warmWindow);
      win.position.set(Math.sin(a) * 0.325, y0 + 0.46, Math.cos(a) * 0.325);
      win.rotation.y = a;
      g.add(win);
    }

    // 标志性陶红瓜棱大穹顶
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xa63f2f, roughness: 0.48, metalness: 0.08
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      domeMat
    );
    dome.scale.y = 0.88;
    dome.position.y = y0 + 0.55;
    g.add(dome);

    // 瓜棱竖筋与铜顶亭
    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.342, 0.008, 4, 14, Math.PI * 0.5),
        mats.whiteStone
      );
      rib.position.y = y0 + 0.55;
      rib.rotation.y = (i / 12) * Math.PI * 2;
      rib.scale.y = 0.88;
      g.add(rib);
    }
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.09, 8), mats.whiteStone);
    cupola.position.y = y0 + 0.87;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), domeMat);
    cap.position.y = y0 + 0.92;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 0.14, 6), mats.brass);
    spire.position.y = y0 + 1.02;
    g.add(cupola, cap, spire);

    addHitBox(g, 1.25, 1.35, 1.25, 0.65, 'gulangyu-bagua');
    return arch.setShadow(g, true, true);
  }

  // ========== 3. 菽庄花园 · 四十四桥与钢琴博物馆 ==========
  function buildShuzhuangGarden(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 1.2, 1.0, 0.55));

    // 园内粉墙黛瓦「听涛轩 / 钢琴博物馆」
    const museum = arch.createChineseHall({
      w: 0.62, d: 0.38, wallH: 0.24, plinthH: 0.09,
      doubleEave: false, roofMat: mats.roofSlate, ridgeMat: mats.whiteStone,
      wallMat: mats.warmPlaster, swallowtail: false, mats
    });
    museum.position.set(-0.18, 0, -0.18);
    g.add(museum);

    // 园林小假山石组
    const rMat = new THREE.MeshStandardMaterial({ color: 0x9b8d7a, roughness: 0.9 });
    for (const [rx, rz, rs] of [[0.28, -0.22, 0.18], [0.42, -0.1, 0.12], [0.16, -0.34, 0.14]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rMat);
      rock.position.set(rx, rs * 0.65, rz);
      g.add(rock);
    }

    // 折线跨海「四十四桥」伸向南部翡翠海湾！
    const bridgePts = [
      new THREE.Vector3(-0.08, -0.05, 0.14),
      new THREE.Vector3(0.05, -0.05, 0.48),
      new THREE.Vector3(-0.22, -0.05, 0.78),
      new THREE.Vector3(0.02, -0.05, 1.08)
    ];
    for (let i = 0; i < bridgePts.length - 1; i++) {
      const a = bridgePts[i], b = bridgePts[i + 1];
      const len = a.distanceTo(b);
      const mid = a.clone().lerp(b, 0.5);
      const ang = Math.atan2(b.x - a.x, b.z - a.z);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, len + 0.04), mats.whiteStone);
      seg.position.copy(mid);
      seg.rotation.y = ang;
      g.add(seg);
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.34, 6), mats.granite);
      pier.position.set(b.x, -0.2, b.z);
      g.add(pier);
    }

    // 海中观涛亭（渡月亭）
    const seaPav = arch.createHexPavilion(0.11, 0.16, mats, mats.roofCeladon);
    seaPav.position.set(0.02, -0.04, 1.08);
    g.add(seaPav);

    addHitBox(g, 1.15, 0.9, 1.65, 0.35, 'gulangyu-shuzhuang');
    return arch.setShadow(g, true, true);
  }

  // ========== 4. 皓月园 · 郑成功海崖石雕 ==========
  function buildHaoyueGarden(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 1.0, 1.0, 0.6));

    // 八角花岗岩基台
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.24, 8), mats.granite);
    base.position.y = 0.12;
    g.add(base);
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.14, 8), mats.whiteStone);
    tier.position.y = 0.31;
    g.add(tier);

    // 郑成功雕像轮廓（披风、身躯、盔甲头冠，面朝东侧鹭江海峡）
    const statueMat = new THREE.MeshStandardMaterial({
      color: 0xd7d1c6, roughness: 0.62, metalness: 0.1
    });
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.145, 0.56, 8), statueMat);
    robe.position.y = 0.65;
    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 6), statueMat);
    cape.position.set(-0.04, 0.62, 0);
    cape.rotation.z = 0.24;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), statueMat);
    head.position.y = 0.98;
    const helmet = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.09, 6), mats.brass);
    helmet.position.y = 1.045;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 6), statueMat);
    arm.position.set(0.08, 0.77, 0.04);
    arm.rotation.z = -0.9;
    g.add(robe, cape, head, helmet, arm);

    // 旁侧曲廊碑亭
    const pav = arch.createHexPavilion(0.12, 0.17, mats, mats.roofRed);
    pav.position.set(-0.36, 0.02, -0.22);
    g.add(pav);

    addHitBox(g, 1.05, 1.25, 1.0, 0.55, 'gulangyu-haoyue');
    return arch.setShadow(g, true, true);
  }

  // ========== 5. 南普陀寺（多进中轴：放生池 + 山门 + 大雄宝殿 + 藏经阁 + 万寿双塔） ==========
  function buildNanputuoTemple(mats) {
    const g = new THREE.Group();
    g.rotation.y = -0.18; // 微朝西南面向厦大广场与海湾

    // 大雄宝殿（重檐歇山鎏金瓦 + 燕尾脊 + 斗拱 + 栏杆石台基！）
    const mainHall = arch.createChineseHall({
      w: 0.98, d: 0.62, wallH: 0.34, plinthH: 0.14,
      doubleEave: true, roofMat: mats.roofAmber, ridgeMat: mats.brass,
      wallMat: mats.vermilion, swallowtail: true, mats
    });
    mainHall.position.set(0, 0, -0.02);
    g.add(mainHall);

    // 后进藏经阁（依五老峰抬升半层）
    const backHall = arch.createChineseHall({
      w: 0.72, d: 0.44, wallH: 0.28, plinthH: 0.18,
      doubleEave: false, roofMat: mats.roofAmber, ridgeMat: mats.brass,
      wallMat: mats.vermilion, swallowtail: true, mats
    });
    backHall.position.set(0, 0.16, -0.68);
    g.add(backHall);

    // 前进天王殿 / 山门
    const frontGate = arch.createChineseHall({
      w: 0.66, d: 0.34, wallH: 0.2, plinthH: 0.08,
      doubleEave: false, roofMat: mats.roofAmber, ridgeMat: mats.brass,
      wallMat: mats.vermilion, swallowtail: true, mats
    });
    frontGate.position.set(0, -0.02, 0.62);
    g.add(frontGate);

    // 东西对称万寿双塔（八角七层塔檐！）
    const towerL = arch.createOctagonalPagoda(5, 0.088, 0.125, mats, mats.roofAmber);
    towerL.position.set(-0.68, 0.02, 0.48);
    const towerR = arch.createOctagonalPagoda(5, 0.088, 0.125, mats, mats.roofAmber);
    towerR.position.set(0.68, 0.02, 0.48);
    g.add(towerL, towerR);

    // 放生池（莲池碧水 + 小拱石桥）
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0x4b8f86, roughness: 0.16, clearcoat: 0.7 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.5, 0.62, 1);
    pond.position.set(0, 0.025, 0.94);
    g.add(pond);

    // 院前香炉青铜宝鼎
    const ding = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.09, 8), mats.bronze);
    ding.position.set(0, 0.055, 0.36);
    g.add(ding);

    // 东西配殿厢房
    for (const s of [-1, 1]) {
      const wing = arch.createMinnanGuCuo(0.26, 0.56, 0.16, mats, mats.roofRed);
      wing.position.set(s * 0.68, 0, -0.04);
      g.add(wing);
    }

    addHitBox(g, 1.8, 1.35, 1.9, 0.55, 'nanputuo');
    return arch.setShadow(g, true, true);
  }

  // ========== 6. 厦门大学（嘉庚风格群贤楼群 / 颂恩楼 / 建南大会堂弧顶） ==========
  function buildXiamenUniversity(mats) {
    const g = new THREE.Group();

    // 建南大会堂 / 群贤楼（标志性「穿西装戴斗笠」：白石基座 + 红砖券廊 + 橙红飞檐大屋顶）
    const main = arch.createChineseHall({
      w: 0.92, d: 0.44, wallH: 0.32, plinthH: 0.11,
      doubleEave: true, roofMat: mats.roofRed, ridgeMat: mats.whiteStone,
      wallMat: mats.minnanBrick, swallowtail: true, mats
    });
    main.position.set(-0.18, 0, 0.25);
    main.rotation.y = 0.08;
    g.add(main);

    // 颂恩楼（21层嘉庚双塔式塔楼轮廓）
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.22), mats.warmPlaster);
    towerBase.position.set(0.45, 0.33, -0.15);
    const towerRoof = arch.createCurvedRoof({
      w: 0.29, d: 0.24, h: 0.14, overhang: 0.05, lift: 0.035,
      roofMat: mats.roofRed, ridgeMat: mats.whiteStone, swallowtail: true, gableMat: mats.darkTimber
    });
    towerRoof.position.set(0.45, 0.66, -0.15);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.2), mats.minnanBrick);
    wingL.position.set(0.18, 0.13, -0.16);
    const wingRoofL = arch.createCurvedRoof({
      w: 0.32, d: 0.2, h: 0.11, overhang: 0.04, lift: 0.03,
      roofMat: mats.roofRed, ridgeMat: mats.whiteStone, swallowtail: true, gableMat: mats.darkTimber
    });
    wingRoofL.position.set(0.18, 0.26, -0.16);
    g.add(towerBase, towerRoof, wingL, wingRoofL);

    // 嘉庚群贤侧楼
    const side = arch.createMinnanGuCuo(0.46, 0.24, 0.2, mats, mats.roofRed);
    side.position.set(-0.56, 0, -0.14);
    side.rotation.y = 0.28;
    g.add(side);

    g.add(arch.createContactShadow(mats, 1.8, 1.1, 0.6));
    addHitBox(g, 1.75, 1.1, 1.15, 0.45, 'xmu');
    return arch.setShadow(g, true, true);
  }

  // ========== 7. 世茂海峡大厦（双子塔风帆摩天楼 + 沙坡尾避风坞骑楼群） ==========
  function buildTwinTowersShapowei(mats) {
    const g = new THREE.Group();

    // 商业裙楼基座（面向海岸）
    const podium = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.56), mats.whiteStone);
    podium.position.set(-0.22, 0.11, 0.12);
    g.add(podium);
    g.add(arch.createContactShadow(mats, 1.65, 1.25, 0.72));

    // 两柄迎风帆船曲线塔身（精细斜切弧顶）
    function makeSailTower(h, xOff, zOff, tilt) {
      const segY = 14;
      const geo = new THREE.CylinderGeometry(0.08, 0.19, h, 12, segY);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const t = (y + h / 2) / h; // 0 底 -> 1 顶
        const bulge = 1.0 + Math.sin(t * Math.PI) * 0.28;
        const sailX = p.getX(i) * bulge * (1.28 - t * 0.36);
        const sailZ = p.getZ(i) * 0.62 * (1.1 - t * 0.25);
        // 塔顶微斜风帆弧度
        p.setX(i, sailX + tilt * Math.sin(t * Math.PI * 0.85) * 0.08);
        p.setZ(i, sailZ);
        if (t > 0.85) {
          p.setY(i, y + (p.getX(i) * tilt) * 0.26);
        }
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mats.twinGlass);
      mesh.position.set(xOff, 0.22 + h / 2, zOff);
      return mesh;
    }

    const tA = makeSailTower(2.05, -0.44, 0.12, -1);
    const tB = makeSailTower(1.92, -0.02, 0.14, 1);
    const spireA = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.32, 6), mats.brass);
    spireA.position.set(-0.46, 2.42, 0.12);
    const spireB = spireA.clone();
    spireB.position.set(0.0, 2.28, 0.14);
    g.add(tA, tB, spireA, spireB);

    // 避风坞沿岸沙坡尾老骑楼排屋（与现代双子塔形成绝美新旧反差！）
    const spw1 = arch.createQilouBlock(0.38, 0.22, 0.24, mats, mats.qilouTerracotta);
    spw1.position.set(0.58, -0.02, -0.35);
    spw1.rotation.y = -0.32;
    const spw2 = arch.createQilouBlock(0.34, 0.2, 0.2, mats, mats.qilouCream);
    spw2.position.set(0.76, -0.02, -0.68);
    spw2.rotation.y = -0.95;
    g.add(spw1, spw2);

    addHitBox(g, 1.5, 2.6, 1.4, 1.15, 'twin-towers-shapowei');
    return arch.setShadow(g, true, true);
  }

  // ========== 8. 演武大桥观景平台（独立可点击标记点，主体桥体在 terrain.js 中） ==========
  function buildYanwuMarker(mats) {
    const g = new THREE.Group();
    const lampMat = mats.lantern;
    for (const lx of [-0.32, 0.32]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 6), mats.brass);
      pole.position.set(lx, 0.14, 0.14);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), mats.warmWindow);
      bulb.position.set(lx, 0.26, 0.14);
      g.add(pole, bulb);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.06), mats.darkTimber);
    bench.position.set(0, 0.05, 0.08);
    g.add(bench);
    // 标志性海鸥线条雕塑
    const archSculp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 16, Math.PI), mats.whiteStone);
    archSculp.position.set(0, 0.07, -0.06);
    g.add(archSculp);
    addHitBox(g, 1.1, 0.65, 0.7, 0.2, 'yanwu-bridge');
    return arch.setShadow(g, true, true);
  }

  // ========== 9. 中山路步行街（成排南洋骑楼 + 灯笼街市） ==========
  function buildZhongshanRoad(mats) {
    const g = new THREE.Group();
    const facadeList = [mats.qilouCream, mats.qilouTerracotta, mats.qilouCeladon];
    const layout = [
      [-0.58, -0.22, 0.44, 0.24, 0.32, 0],
      [-0.1, -0.22, 0.42, 0.24, 0.36, 1],
      [0.36, -0.22, 0.44, 0.24, 0.3, 2],
      [-0.54, 0.22, 0.42, 0.24, 0.34, 2],
      [-0.08, 0.22, 0.44, 0.24, 0.29, 0],
      [0.38, 0.22, 0.4, 0.24, 0.35, 1]
    ];
    for (const [x, z, w, d, h, fi] of layout) {
      const b = arch.createQilouBlock(w, d, h, mats, facadeList[fi]);
      b.position.set(x, 0, z);
      if (z < 0) b.rotation.y = 0;
      else b.rotation.y = Math.PI;
      g.add(b);
    }
    // 街道中央牌坊式灯笼廊架
    const archP = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.03), mats.vermilion);
    archP.position.set(-0.78, 0.14, 0);
    const archP2 = archP.clone();
    archP2.position.x = 0.62;
    g.add(archP, archP2);
    addHitBox(g, 1.55, 0.75, 0.9, 0.28, 'zhongshan-road');
    return g;
  }

  // ========== 10. 八市 · 第八海鲜市场（老市井棚廊 + 摊档烟火） ==========
  function buildBashiMarket(mats) {
    const g = new THREE.Group();
    const b1 = arch.createQilouBlock(0.56, 0.28, 0.28, mats, mats.qilouTerracotta);
    b1.position.set(-0.18, 0, -0.22);
    const b2 = arch.createQilouBlock(0.52, 0.26, 0.26, mats, mats.qilouCream);
    b2.position.set(0.32, 0, 0.16);
    b2.rotation.y = Math.PI / 2;
    const stallMat = new THREE.MeshStandardMaterial({ color: 0xb84634, roughness: 0.78 });
    const stallMat2 = new THREE.MeshStandardMaterial({ color: 0x3b6e6d, roughness: 0.78 });
    for (let i = 0; i < 4; i++) {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.16), i % 2 === 0 ? stallMat : stallMat2);
      canopy.position.set(-0.34 + i * 0.19, 0.14, 0.14);
      canopy.rotation.x = 0.14;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.13), mats.darkTimber);
      box.position.set(-0.34 + i * 0.19, 0.045, 0.14);
      g.add(canopy, box);
    }
    const gucuo = arch.createMinnanGuCuo(0.36, 0.26, 0.18, mats, mats.roofRed);
    gucuo.position.set(-0.38, 0, 0.34);
    g.add(b1, b2, gucuo);
    g.add(arch.createContactShadow(mats, 1.35, 1.15, 0.56));
    addHitBox(g, 1.3, 0.7, 1.2, 0.28, 'bashi-market');
    return arch.setShadow(g, true, true);
  }

  // ========== 11. 厦门园林植物园（半透明雾化雨林穹顶 + 天界寺飞檐山亭 + 多肉红岩台） ==========
  function buildBotanicalGarden(mats) {
    const g = new THREE.Group();
    const pav = arch.createHexPavilion(0.17, 0.25, mats, mats.roofCeladon);
    pav.position.set(-0.22, 0.05, -0.14);
    g.add(pav);

    // 热带雨林温室玻璃花棚（致敬经典雨林区薄雾意境）
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcece6, transparent: true, opacity: 0.52, roughness: 0.15, clearcoat: 0.9
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), glassMat);
    dome.position.set(0.28, 0.02, 0.14);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 20), mats.whiteStone);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0.28, 0.02, 0.14);
    g.add(dome, frame);

    // 沙生仙人掌红岩小景
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x4b744c, roughness: 0.78 });
    for (const [cx, cz, ch] of [[0.14, -0.34, 0.18], [0.26, -0.28, 0.13], [0.36, -0.36, 0.2]]) {
      const cac = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, ch, 6), cactusMat);
      cac.position.set(cx, ch / 2, cz);
      g.add(cac);
    }

    // 园内山门石牌
    const temple = arch.createMinnanGuCuo(0.32, 0.22, 0.15, mats, mats.roofAmber);
    temple.position.set(-0.42, 0, 0.26);
    temple.rotation.y = 0.55;
    g.add(temple);

    addHitBox(g, 1.35, 0.9, 1.15, 0.35, 'botanical-garden');
    return arch.setShadow(g, true, true);
  }

  // ========== 12. 钟鼓索道（缆车站 + 支架塔 + 飞跃峡谷的复古索道线） ==========
  function buildZhongguCablewayMarker(mats) {
    const g = new THREE.Group();
    const st = arch.createChineseHall({
      w: 0.42, d: 0.28, wallH: 0.18, plinthH: 0.08,
      doubleEave: false, roofMat: mats.roofCeladon, ridgeMat: mats.whiteStone,
      wallMat: mats.warmPlaster, swallowtail: false, mats
    });
    g.add(st);
    addHitBox(g, 1.0, 0.85, 0.9, 0.3, 'zhonggu-cableway');
    return arch.setShadow(g, true, true);
  }

  // ========== 13. 胡里山炮台（八角花岗岩海防堡垒 + 德国克虏伯巨炮 + 望海楼亭） ==========
  function buildHulishanFortress(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 1.35, 1.25, 0.68));

    // 八角厚重花岗岩石堡城垛
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.26, 8), mats.granite);
    wall.position.y = 0.13;
    g.add(wall);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.28, 8), mats.whiteStone);
    inner.position.y = 0.15;
    g.add(inner);

    // 城墙垛口
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.055), mats.granite);
      merlon.position.set(Math.cos(a) * 0.44, 0.295, Math.sin(a) * 0.44);
      merlon.rotation.y = -a + Math.PI / 2;
      g.add(merlon);
    }

    // 镇台克虏伯古铜巨炮（朝南面海！）
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 12), mats.bronze);
    turret.position.set(0, 0.32, 0.06);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.056, 0.52, 10), mats.bronze);
    barrel.rotation.x = Math.PI / 2 - 0.16;
    barrel.position.set(0, 0.41, 0.26);
    g.add(turret, barrel);

    // 后侧瞭望飞檐值房
    const tower = arch.createMinnanGuCuo(0.34, 0.22, 0.16, mats, mats.roofSlate);
    tower.position.set(-0.18, 0.24, -0.22);
    g.add(tower);

    addHitBox(g, 1.25, 0.9, 1.25, 0.38, 'hulishan-fortress');
    return arch.setShadow(g, true, true);
  }

  // ========== 14. 曾厝垵（簇拥的闽南燕尾脊红砖古厝村落 + 妈祖宫庙） ==========
  function buildZengcuoan(mats) {
    const g = new THREE.Group();
    const homes = [
      [0, 0, 0.44, 0.28, 0.18, 0.1, mats.roofRed],
      [-0.44, -0.14, 0.32, 0.22, 0.14, -0.35, mats.roofRed],
      [0.42, -0.18, 0.34, 0.24, 0.16, 0.42, mats.roofAmber],
      [-0.36, 0.26, 0.3, 0.2, 0.14, 0.18, mats.roofSlate],
      [0.34, 0.24, 0.32, 0.22, 0.15, -0.24, mats.roofRed],
      [0.02, -0.38, 0.34, 0.22, 0.16, 0.05, mats.roofRed]
    ];
    for (const [x, z, w, d, h, r, rm] of homes) {
      const house = arch.createMinnanGuCuo(w, d, h, mats, rm);
      house.position.set(x, 0, z);
      house.rotation.y = r;
      g.add(house);
    }
    // 村口鱼骨天桥微缩意象拱架
    const archBridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.022, 6, 16, Math.PI),
      mats.whiteStone
    );
    archBridge.position.set(0.05, 0.03, 0.56);
    g.add(archBridge);

    addHitBox(g, 1.45, 0.72, 1.25, 0.28, 'zengcuoan');
    return arch.setShadow(g, true, true);
  }

  // ========== 15. 黄厝沙滩（观日出海滨木栈道 + 凉亭 + 椰风躺椅点缀） ==========
  function buildHuangcuoBeach(mats) {
    const g = new THREE.Group();
    // 观日出滨海亭
    const pav = arch.createHexPavilion(0.16, 0.22, mats, mats.roofCeladon);
    pav.position.set(-0.22, 0.02, -0.1);
    g.add(pav);

    // 细长海边木栈道
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x9c7149, roughness: 0.8 });
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.45), timberMat);
    boardwalk.position.set(0.26, 0.03, 0.02);
    boardwalk.rotation.y = -0.52;
    g.add(boardwalk);

    // 白色遮阳帆伞微缩点缀
    const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.7 });
    for (const [ux, uz] of [[0.52, 0.16], [0.64, -0.08], [0.38, 0.4]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), mats.darkTimber);
      pole.position.set(ux, 0.06, uz);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.05, 8), umbrellaMat);
      top.position.set(ux, 0.14, uz);
      g.add(pole, top);
    }

    addHitBox(g, 1.4, 0.7, 1.5, 0.25, 'huangcuo-beach');
    return arch.setShadow(g, true, true);
  }

  // ========== 16. 白鹭洲公园（白鹭女神汉白玉雕塑 + 筼筜湖心石拱桥） ==========
  function buildBailuzhouPark(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 0.95, 0.95, 0.52));

    const islandRing = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.08, 16), mats.granite);
    islandRing.position.y = 0.02;
    g.add(islandRing);

    // 白鹭女神雕塑（修长跪姿剪影 + 停驻肩上的微缩白鹭）
    const marble = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.48, metalness: 0.06 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.11, 10), mats.whiteStone);
    base.position.y = 0.1;
    const figure = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.078, 0.34, 8), marble);
    figure.position.y = 0.31;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), marble);
    head.position.y = 0.52;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.035), marble);
    wing.position.set(0.08, 0.46, 0);
    wing.rotation.z = 0.42;
    g.add(base, figure, head, wing);

    // 筼筜书院微缩飞檐亭
    const pav = arch.createHexPavilion(0.11, 0.14, mats, mats.roofSlate);
    pav.position.set(-0.24, 0.05, 0.16);
    g.add(pav);

    // 湖面跨岸石拱桥
    const bridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.042, 6, 16, Math.PI),
      mats.whiteStone
    );
    bridge.scale.set(1.2, 0.52, 0.9);
    bridge.position.set(0.45, -0.04, 0.0);
    g.add(bridge);

    addHitBox(g, 1.15, 0.9, 1.0, 0.35, 'bailuzhou');
    return arch.setShadow(g, true, true);
  }

  // ========== 17. 山海健康步道 · 云海线（和熙楼螺旋观景塔 + 白色流线廊桥节点） ==========
  function buildHealthTrailMarker(mats) {
    const g = new THREE.Group();
    const spiralMat = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.46, metalness: 0.12 });
    // 和熙楼标志性多层螺旋圆环坡道塔
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 6, 24), spiralMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08 + i * 0.14;
      g.add(ring);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.62, 10), mats.warmWindow);
    core.position.y = 0.3;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.03, 18), spiralMat);
    cap.position.y = 0.62;
    g.add(core, cap);
    g.add(arch.createContactShadow(mats, 0.9, 0.9, 0.58));
    addHitBox(g, 1.0, 0.95, 1.0, 0.38, 'health-trail');
    return arch.setShadow(g, true, true);
  }

  // ========== 18. 集美学村 · 南薰楼（嘉庚地标Y形塔楼）+ 龙舟池七亭 + 鳌园 ==========
  function buildJimeiVillage(mats) {
    const g = new THREE.Group();
    g.add(arch.createContactShadow(mats, 2.2, 1.5, 0.68));

    // 南薰楼（高耸西式花岗岩柱廊楼身 + 中式重檐青琉璃顶冠！「穿西装戴斗笠」）
    const base = arch.createStonePlinth(0.68, 0.44, 0.14, mats, { balustrade: true, stairs: true });
    g.add(base);
    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.86, 0.34), mats.warmPlaster);
    towerBody.position.y = 0.18 + 0.43;
    g.add(towerBody);

    // 两侧对称翼楼
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.28), mats.minnanBrick);
      wing.position.set(s * 0.48, 0.18 + 0.18, 0.04);
      const wRoof = arch.createCurvedRoof({
        w: 0.58, d: 0.3, h: 0.16, overhang: 0.06, lift: 0.045,
        roofMat: mats.roofCeladon, ridgeMat: mats.whiteStone, swallowtail: true, gableMat: mats.darkTimber
      });
      wRoof.position.set(s * 0.48, 0.54, 0.04);
      g.add(wing, wRoof);
    }

    // 塔身暖光拱窗列
    for (let row = 0; row < 4; row++) {
      for (const cx of [-0.14, 0, 0.14]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.025), mats.warmWindow);
        w.position.set(cx, 0.32 + row * 0.18, 0.175);
        g.add(w);
      }
    }

    // 南薰楼飞檐重顶 + 攒尖宝阁冠
    const lowerEave = arch.createCurvedRoof({
      w: 0.48, d: 0.36, h: 0.16, overhang: 0.09, lift: 0.055,
      roofMat: mats.roofCeladon, ridgeMat: mats.whiteStone, swallowtail: false, gableMat: mats.darkTimber
    });
    lowerEave.position.y = 1.04;
    const crownBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), mats.vermilion);
    crownBox.position.y = 1.24;
    const crownRoof = arch.createCurvedRoof({
      w: 0.3, d: 0.24, h: 0.22, overhang: 0.08, lift: 0.07,
      roofMat: mats.roofCeladon, ridgeMat: mats.brass, swallowtail: true, gableMat: mats.darkTimber
    });
    crownRoof.position.y = 1.35;
    g.add(lowerEave, crownBox, crownRoof);

    // 龙舟池畔「启明/南辉」微缩亭（跨池相映）
    const pavL = arch.createHexPavilion(0.11, 0.16, mats, mats.roofRed);
    pavL.position.set(-0.98, -0.02, 0.72);
    const pavR = arch.createHexPavilion(0.11, 0.16, mats, mats.roofCeladon);
    pavR.position.set(0.32, -0.02, 0.78);
    g.add(pavL, pavR);

    // 东侧鳌园纪念碑与青石雕长廊
    const aoyuanBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.42), mats.granite);
    aoyuanBase.position.set(1.75, 0.05, 0.42);
    const monument = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), mats.whiteStone);
    monument.position.set(1.75, 0.41, 0.42);
    const monCap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 4), mats.brass);
    monCap.rotation.y = Math.PI / 4;
    monCap.position.set(1.75, 0.78, 0.42);
    const reliefWall = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.06), mats.granite);
    reliefWall.position.set(1.75, 0.19, 0.62);
    g.add(aoyuanBase, monument, monCap, reliefWall);

    addHitBox(g, 2.8, 1.85, 1.8, 0.75, 'jimei-village');
    return arch.setShadow(g, true, true);
  }

  const BUILDERS = {
    'gulangyu-sunlight': buildSunlightRock,
    'gulangyu-bagua': buildBaguaMansion,
    'gulangyu-shuzhuang': buildShuzhuangGarden,
    'gulangyu-haoyue': buildHaoyueGarden,
    'nanputuo': buildNanputuoTemple,
    'xmu': buildXiamenUniversity,
    'twin-towers-shapowei': buildTwinTowersShapowei,
    'yanwu-bridge': buildYanwuMarker,
    'zhongshan-road': buildZhongshanRoad,
    'bashi-market': buildBashiMarket,
    'botanical-garden': buildBotanicalGarden,
    'zhonggu-cableway': buildZhongguCablewayMarker,
    'hulishan-fortress': buildHulishanFortress,
    'zengcuoan': buildZengcuoan,
    'huangcuo-beach': buildHuangcuoBeach,
    'bailuzhou': buildBailuzhouPark,
    'health-trail': buildHealthTrailMarker,
    'jimei-village': buildJimeiVillage
  };

  ns.buildLandmarks = function (scene, mats) {
    const root = new THREE.Group();
    root.name = 'landmarks';
    const hitTargets = [];
    const poiObjects = {};

    // 选中地标时脚下的黄铜光环提示
    const focusRingGeo = new THREE.RingGeometry(0.55, 0.68, 36);
    focusRingGeo.rotateX(-Math.PI / 2);
    const focusRingMat = new THREE.MeshBasicMaterial({
      color: 0xdab464,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const focusRing = new THREE.Mesh(focusRingGeo, focusRingMat);
    scene.add(focusRing);

    for (const poi of ns.POIS) {
      const fn = BUILDERS[poi.id];
      if (!fn) continue;
      const obj = fn(mats);
      const [x, z] = poi.pos;
      let y;
      if (poi.id === 'yanwu-bridge') {
        y = 0.28;
      } else if (poi.id === 'bailuzhou') {
        y = 0.14;
      } else if (poi.id === 'gulangyu-shuzhuang') {
        y = 0.22;
      } else {
        y = math.getTerrainHeight(x, z) - 0.02;
      }
      obj.position.set(x, y, z);
      obj.name = 'poi-' + poi.id;
      obj.traverse((child) => {
        if (child.isMesh && !child.userData.poiId) {
          child.userData.poiId = poi.id;
        }
        if (child.isMesh) hitTargets.push(child);
      });

      // 在每个地标上方记录精准 3D 标牌锚点
      const anchorPos = new THREE.Vector3(x, y + (poi.pinHeight || 1.2), z);
      poiObjects[poi.id] = {
        poi,
        group: obj,
        baseY: y,
        anchorPos,
        focusCenter: new THREE.Vector3(x, y, z)
      };

      root.add(obj);
    }

    scene.add(root);

    return {
      root,
      hitTargets,
      poiObjects,
      focusRing
    };
  };
})(window.XiamenDiorama);
