window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  const { WORLD, math, arch } = ns;

  // 判断某坐标是否避让核心景点与主要水体/道路（绝不遮挡景点！）
  function isClearForVegetation(x, z, minPoiDist) {
    const sdf = math.getLandSDF(x, z);
    if (sdf < 0.24) return false;
    if (math.getYundangSDF(x, z) > -0.14) return false;
    if (math.getDragonPondSDF(x, z) > -0.12) return false;
    if (math.isBeachArea(x, z)) return false;

    // 避让芙蓉湖
    if (Math.hypot(x - WORLD.FURONG_LAKE_CENTER[0], z - WORLD.FURONG_LAKE_CENTER[1]) < 0.56) return false;

    // 避让全部 18 个核心地标视线与基座
    for (const poi of ns.POIS) {
      const r = poi.id === 'jimei-village' ? 1.55
        : poi.id === 'nanputuo' ? 1.35
        : poi.id === 'zhongshan-road' ? 1.15
        : poi.id === 'twin-towers-shapowei' ? 1.15
        : poi.id === 'xmu' ? 1.15
        : poi.id === 'gulangyu-sunlight' ? 0.92
        : poi.id === 'gulangyu-bagua' ? 0.95
        : poi.id === 'gulangyu-shuzhuang' ? 0.85
        : poi.id === 'zengcuoan' ? 0.95
        : (minPoiDist || 0.78);
      if (Math.hypot(x - poi.pos[0], z - poi.pos[1]) < r) return false;
    }

    // 避让主道路中心
    for (const key of Object.keys(WORLD.ROADS)) {
      if (math.distToPolyline(x, z, WORLD.ROADS[key]) < 0.22) return false;
    }

    // 避让海堤与桥头
    if (Math.abs(x + 1.18) < 0.45 && z < -5.3 && z > -8.6) return false;

    return true;
  }

  // ========== 1. 东方山水微缩造型松（曲干 + 层叠云片松针） ==========
  function createShanshuiPine(scale, rng, trunkMat, leafMats) {
    const g = new THREE.Group();
    const tilt = (rng() - 0.5) * 0.24;
    const h = (0.34 + rng() * 0.16) * scale;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.032 * scale, h, 5), trunkMat);
    trunk.position.set(tilt * 0.08, h * 0.46, 0);
    trunk.rotation.z = -tilt;
    g.add(trunk);

    const tiers = 2 + (rng() > 0.5 ? 1 : 0);
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const r = (0.145 - t * 0.035) * scale * (0.9 + rng() * 0.25);
      const pad = new THREE.Mesh(
        new THREE.SphereGeometry(r, 7, 5),
        leafMats[Math.floor(rng() * leafMats.length)]
      );
      pad.scale.set(1.22, 0.34, 1.05);
      const offX = (i === 0 ? -0.05 : i === 1 ? 0.06 : 0.0) * scale;
      pad.position.set(offX + tilt * (0.12 + t * 0.1), h * (0.58 + t * 0.34), (rng() - 0.5) * 0.04 * scale);
      g.add(pad);
    }
    return g;
  }

  // ========== 2. 闽南大榕树（阔冠厚荫，雅致苔青/石绿层次） ==========
  function createBanyanTree(scale, rng, trunkMat, leafMats) {
    const g = new THREE.Group();
    const h = (0.24 + rng() * 0.09) * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * scale, 0.042 * scale, h, 6), trunkMat);
    trunk.position.y = h * 0.45;
    g.add(trunk);

    const m = leafMats[Math.floor(rng() * leafMats.length)];
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 7, 6), m);
    crown.scale.set(1.25, 0.68, 1.15);
    crown.position.y = h * 0.92;
    g.add(crown);

    const sub = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 6, 5), m);
    sub.scale.set(1.1, 0.62, 1.05);
    sub.position.set((rng() - 0.5) * 0.12 * scale, h * 0.8, (rng() - 0.5) * 0.12 * scale);
    g.add(sub);
    return g;
  }

  // ========== 3. 滨海曲线椰子树 / 棕榈 ==========
  function createPalmTree(scale, rng, trunkMat, frondMat) {
    const g = new THREE.Group();
    const h = (0.42 + rng() * 0.18) * scale;
    const lean = 0.08 + rng() * 0.12;
    const dir = rng() * Math.PI * 2;
    const topX = Math.cos(dir) * lean * scale;
    const topZ = Math.sin(dir) * lean * scale;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(topX * 0.35, h * 0.55, topZ * 0.35),
      new THREE.Vector3(topX, h, topZ)
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.015 * scale, 5, false), trunkMat);
    g.add(trunk);

    // 放射状垂弧羽叶
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng() * 0.25;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.19 * scale, 0.012 * scale, 0.036 * scale), frondMat);
      frond.position.set(topX + Math.cos(a) * 0.08 * scale, h - 0.01 * scale, topZ + Math.sin(a) * 0.08 * scale);
      frond.rotation.y = -a;
      frond.rotation.z = -0.35 - rng() * 0.2;
      g.add(frond);
    }
    return g;
  }

  ns.buildEnvironment = function (scene, tex, mats, terrainInfo) {
    const rng = math.mulberry32(20261231);
    const group = new THREE.Group();
    group.name = 'environment-and-props';

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.92 });
    const pineLeafMats = [
      new THREE.MeshStandardMaterial({ color: 0x2f5343, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x3b6450, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x48725a, roughness: 0.82 })
    ];
    const banyanLeafMats = [
      new THREE.MeshStandardMaterial({ color: 0x4a734b, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x5d8252, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x3d6347, roughness: 0.82 })
    ];
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x4e7c4c, roughness: 0.78 });
    const bougainMat = new THREE.MeshStandardMaterial({ color: 0xaa4253, roughness: 0.72 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x998b78, roughness: 0.92, metalness: 0.02 });
    const seaRockMat = new THREE.MeshStandardMaterial({ color: 0x766c5f, roughness: 0.9 });

    // ========== 1. 山林微缩松树与闽南大榕树（克制雅致，不挡地标！） ==========
    const treeGroup = new THREE.Group();
    let placed = 0;
    let attempts = 0;
    while (placed < 290 && attempts < 2400) {
      attempts++;
      const x = (rng() - 0.5) * 28.4;
      const z = (rng() - 0.5) * 22.4;
      if (!isClearForVegetation(x, z)) continue;

      const y = math.getTerrainHeight(x, z);
      if (y < 0.22) continue;

      const isHighland = y > 0.78;
      const n = math.getTerrainNormal(x, z);
      if (n.y < 0.65) continue; // 陡崖留给花岗岩露岩，不强塞树木

      // 按高度自然分布：山脊与五老峰种东方松，谷地与城镇边缘种榕树
      const s = 0.72 + rng() * 0.58;
      const tree = (isHighland || rng() < 0.42)
        ? createShanshuiPine(s, rng, trunkMat, pineLeafMats)
        : createBanyanTree(s * 0.92, rng, trunkMat, banyanLeafMats);
      tree.position.set(x, y - 0.03, z);
      tree.rotation.y = rng() * Math.PI * 2;
      arch.setShadow(tree, true, true);
      treeGroup.add(tree);
      placed++;
    }
    group.add(treeGroup);

    // 滨海椰林带（环岛路、白城、黄厝、鼓浪屿港仔后）
    const palmSpots = [
      // 黄厝与环岛东路
      [8.2, 3.8], [8.5, 3.4], [9.1, 2.5], [9.5, 1.9], [9.9, 1.1], [7.3, 4.15], [6.6, 4.45],
      // 曾厝垵与白城沙滩
      [4.5, 4.9], [4.0, 5.2], [2.2, 5.5], [1.6, 5.35], [1.1, 5.18],
      // 鼓浪屿港仔后与海岸
      [-9.3, 4.9], [-9.9, 4.6], [-7.2, 4.7], [-6.6, 2.9],
      // 筼筜湖与白鹭洲岸畔
      [-2.1, 0.3], [-1.7, -0.8], [0.2, -0.75]
    ];
    for (const [px, pz] of palmSpots) {
      const py = math.getTerrainHeight(px, pz);
      if (py < 0.06) continue;
      const palm = createPalmTree(0.82 + rng() * 0.36, rng, trunkMat, palmLeafMat);
      palm.position.set(px, py - 0.02, pz);
      arch.setShadow(palm, true, true);
      group.add(palm);
    }

    // 厦门市花「三角梅」绯红雅致点缀（鼓浪屿、厦大、曾厝垵、老城转角）
    const flowerSpots = [
      [-7.2, 2.5], [-8.2, 2.8], [-3.8, 3.3], [-2.5, 2.2],
      [0.15, 4.05], [1.2, 4.0], [4.75, 4.3], [5.85, 4.1],
      [-0.7, 2.6], [2.35, 1.95], [0.4, -8.8]
    ];
    for (const [fx, fz] of flowerSpots) {
      const fy = math.getTerrainHeight(fx, fz);
      if (fy < 0.14) continue;
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.11 + rng() * 0.05, 7, 6), bougainMat);
      bush.scale.set(1.3, 0.62, 1.15);
      bush.position.set(fx, fy + 0.03, fz);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }

    // ========== 2. 花岗岩山石与海岸礁石（增强地貌雕塑质感） ==========
    const rockCoords = [
      // 东坪山/云顶岩峰肩露岩
      [5.5, 1.2, 0.32], [6.4, 1.8, 0.36], [7.2, 0.9, 0.28], [4.2, 0.5, 0.26],
      // 五老峰背后巨石
      [0.45, 2.05, 0.24], [-0.6, 2.05, 0.28],
      // 日光岩附近礁岩与海岸岬角
      [-10.9, 4.1, 0.24], [-11.3, 2.8, 0.22], [-6.1, 4.8, 0.18],
      // 胡里山 & 演武海岸礁石
      [3.5, 5.85, 0.22], [2.6, 6.02, 0.16], [9.9, 2.9, 0.2], [10.8, 0.2, 0.22],
      // 远海小屿点景（衬托海峡层次，保持画幅平衡）
      [-12.2, 8.2, 0.48], [-11.7, 8.5, 0.3], [11.6, -7.8, 0.42]
    ];
    for (const [rx, rz, rs] of rockCoords) {
      const ry = math.getTerrainHeight(rx, rz);
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), ry < 0.05 ? seaRockMat : rockMat);
      mesh.scale.set(1.25 + rng() * 0.4, 0.65 + rng() * 0.45, 1.1 + rng() * 0.35);
      mesh.position.set(rx, ry < 0.05 ? 0.04 : ry + rs * 0.18, rz);
      mesh.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.3);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    // ========== 3. 鼓浪屿红顶万国建筑群 & 思明低层肌理微缩房子（衬托主次关系） ==========
    const villaWallMat = new THREE.MeshStandardMaterial({ color: 0xefe5d2, roughness: 0.8 });
    const villaRoofMat = new THREE.MeshStandardMaterial({ color: 0xa44b39, roughness: 0.72 });
    const villaRoofAlt = new THREE.MeshStandardMaterial({ color: 0x62736d, roughness: 0.74 });

    const contextClusters = [
      // 鼓浪屿红瓦别墅群（环绕日光岩与八卦楼四周斜坡）
      { cx: -9.8, cz: 2.6, count: 9, spread: 1.0, minH: 0.1, maxH: 0.18, tileAlt: 0.15 },
      { cx: -7.1, cz: 3.1, count: 8, spread: 0.75, minH: 0.1, maxH: 0.17, tileAlt: 0.2 },
      // 思明老城与筼筜湖周边低层肌理
      { cx: -2.0, cz: 1.5, count: 10, spread: 1.1, minH: 0.12, maxH: 0.24, tileAlt: 0.45 },
      { cx: 1.4, cz: -1.6, count: 8, spread: 1.3, minH: 0.18, maxH: 0.42, tileAlt: 0.75 },
      // 集美学村红顶校园肌理
      { cx: -2.3, cz: -9.3, count: 7, spread: 0.85, minH: 0.12, maxH: 0.2, tileAlt: 0.2 }
    ];
    for (const cl of contextClusters) {
      for (let i = 0; i < cl.count; i++) {
        const vx = cl.cx + (rng() - 0.5) * cl.spread * 2;
        const vz = cl.cz + (rng() - 0.5) * cl.spread * 1.6;
        if (!isClearForVegetation(vx, vz, 0.72)) continue;
        const vy = math.getTerrainHeight(vx, vz);
        if (vy < 0.2) continue;
        const w = 0.15 + rng() * 0.12;
        const d = 0.12 + rng() * 0.1;
        const h = cl.minH + rng() * (cl.maxH - cl.minH);
        const house = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), villaWallMat);
        body.position.y = h / 2;
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * 0.55, 4),
          rng() < cl.tileAlt ? villaRoofAlt : villaRoofMat
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = h + h * 0.25;
        house.add(body, roof);
        house.position.set(vx, vy - 0.02, vz);
        house.rotation.y = rng() * Math.PI;
        arch.setShadow(house, true, true);
        group.add(house);
      }
    }

    // ========== 4. 山海健康步道（云海线白色飘带高架长廊） ==========
    const trailPts = [
      [-4.1, -2.0], [-2.5, -2.4], [-1.3, -2.9], [-0.3, -3.3],
      [1.2, -3.3], [3.0, -3.1], [4.7, -2.9]
    ].map(([tx, tz]) => new THREE.Vector3(tx, math.getTerrainHeight(tx, tz) + 0.24, tz));
    const trailCurveFlat = new THREE.CatmullRomCurve3(trailPts);
    const trailMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.48, metalness: 0.08 });
    const ribbonGeo = new THREE.TubeGeometry(trailCurveFlat, 64, 0.048, 6, false);
    const trailRibbon = new THREE.Mesh(ribbonGeo, trailMat);
    trailRibbon.castShadow = true;
    group.add(trailRibbon);
    // 廊桥立柱
    for (let i = 1; i < 16; i++) {
      const p = trailCurveFlat.getPoint(i / 16);
      const gy = math.getTerrainHeight(p.x, p.z);
      const ph = Math.max(0.15, p.y - gy);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, ph, 5), trailMat);
      post.position.set(p.x, gy + ph / 2, p.z);
      group.add(post);
    }

    // ========== 5. 钟鼓索道（缆绳 + 支架 + 动态复古吊厢！） ==========
    const cabStart = new THREE.Vector3(2.45, math.getTerrainHeight(2.45, 2.15) + 0.36, 2.15);
    const cabEnd = new THREE.Vector3(0.55, math.getTerrainHeight(0.55, 3.65) + 0.46, 3.65);
    const cabCurve = new THREE.CatmullRomCurve3([
      cabStart,
      cabStart.clone().lerp(cabEnd, 0.5).add(new THREE.Vector3(0, 0.34, 0)),
      cabEnd
    ]);
    const cableLine = new THREE.Mesh(
      new THREE.TubeGeometry(cabCurve, 28, 0.008, 4, false),
      new THREE.MeshBasicMaterial({ color: 0x3b352c })
    );
    group.add(cableLine);

    const gondolas = [];
    const gonColors = [0xc2543d, 0xd4a448, 0x3d7b78, 0xc2543d];
    for (let i = 0; i < 4; i++) {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(0.068, 0.072, 0.068),
        new THREE.MeshStandardMaterial({ color: gonColors[i], roughness: 0.48, metalness: 0.12 })
      );
      cab.castShadow = true;
      group.add(cab);
      gondolas.push({ mesh: cab, offset: i / 4 });
    }

    // ========== 6. 动态微缩航运与生灵（鼓浪屿渡轮、渔船、白帆、龙舟、海上地铁、白鹭！） ==========
    const animatedProps = { ferries: [], boats: [], dragonBoats: [], egrets: [], gondolas, cabCurve };

    // 鼓浪屿渡轮（带微缩双层舱体与 V 形白色航迹！）
    function createFerry() {
      const f = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.065, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.42 })
      );
      hull.position.y = 0.032;
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.06, 0.095),
        new THREE.MeshStandardMaterial({ color: 0xa63f2e, roughness: 0.5 })
      );
      deck.position.set(-0.01, 0.088, 0);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.078), mats.warmWindow);
      cabin.position.set(0.0, 0.092, 0);
      const wake = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 0.22),
        new THREE.MeshBasicMaterial({
          color: 0xf2f0e8, transparent: true, opacity: 0.34, depthWrite: false
        })
      );
      wake.rotation.x = -Math.PI / 2;
      wake.position.set(-0.34, 0.016, 0);
      f.add(hull, deck, cabin, wake);
      arch.setShadow(f, true, false);
      return f;
    }

    const ferryRoutes = [
      { a: new THREE.Vector3(-4.95, 0.02, 1.9), b: new THREE.Vector3(-5.85, 0.02, 2.0), speed: 0.09, phase: 0.1 },
      { a: new THREE.Vector3(-4.95, 0.02, -2.05), b: new THREE.Vector3(-6.15, 0.02, 1.5), speed: 0.065, phase: 0.58 }
    ];
    for (const r of ferryRoutes) {
      const m = createFerry();
      group.add(m);
      animatedProps.ferries.push({ mesh: m, ...r });
    }

    // 沙坡尾避风坞木质小渔船 & 东南海面帆船
    const boatWood = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.85 });
    const sailWhite = new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.65, side: THREE.DoubleSide });
    const sampanPos = [[-2.55, 4.55], [-2.78, 4.68], [-2.35, 4.72]];
    for (const [bx, bz] of sampanPos) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.075), boatWood);
      b.position.set(bx, 0.02, bz);
      b.rotation.y = rng() * Math.PI;
      b.castShadow = true;
      group.add(b);
      animatedProps.boats.push({ mesh: b, baseY: 0.02, phase: rng() * Math.PI * 2 });
    }

    // 五缘湾 & 东海微缩小白帆船（东方海上花园诗意）
    const sailSpots = [[8.9, -4.6], [9.6, -5.2], [10.4, 5.2], [11.6, 3.8], [5.8, 7.6]];
    for (const [sx, sz] of sailSpots) {
      const sb = new THREE.Group();
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.085), mats.whiteStone);
      h.position.y = 0.025;
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 3), sailWhite);
      sail.scale.set(0.32, 1, 1);
      sail.position.set(0.02, 0.21, 0);
      sb.add(h, sail);
      sb.position.set(sx, 0.015, sz);
      sb.rotation.y = rng() * Math.PI * 2;
      arch.setShadow(sb, true, false);
      group.add(sb);
      animatedProps.boats.push({ mesh: sb, baseY: 0.015, phase: rng() * Math.PI * 2 });
    }

    // 集美龙舟池彩色龙舟
    for (let i = 0; i < 2; i++) {
      const db = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.035, 0.052),
        new THREE.MeshStandardMaterial({ color: i === 0 ? 0xb53c2a : 0x32756e, roughness: 0.5 })
      );
      db.position.set(-1.15 + i * 0.35, 0.025, -8.62 - i * 0.14);
      db.castShadow = true;
      group.add(db);
      animatedProps.dragonBoats.push({ mesh: db, z: -8.62 - i * 0.14, phase: i * 1.9 });
    }

    // 跨海地铁 1 号线小火车（宫崎骏海上列车彩蛋！行驶于高集海堤）
    const trainGroup = new THREE.Group();
    const carBody = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.42 });
    const carStripe = new THREE.MeshStandardMaterial({ color: 0xb63d2d, roughness: 0.46 });
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.078, 0.18), carBody);
      car.position.set(0, 0.05, -0.22 + c * 0.21);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.089, 0.022, 0.182), carStripe);
      stripe.position.set(0, 0.046, -0.22 + c * 0.21);
      trainGroup.add(car, stripe);
    }
    arch.setShadow(trainGroup, true, false);
    group.add(trainGroup);
    animatedProps.train = { mesh: trainGroup, curve: terrainInfo.causewayCurve };

    // 筼筜湖与鼓浪屿上空翱翔的微缩白鹭群
    const egretMat = new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.55, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const eg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.036), egretMat);
      wingL.position.x = -0.055;
      const wingR = wingL.clone();
      wingR.position.x = 0.055;
      wingL.rotation.x = -Math.PI / 2;
      wingR.rotation.x = -Math.PI / 2;
      eg.add(wingL, wingR);
      group.add(eg);
      animatedProps.egrets.push({
        group: eg, wingL, wingR,
        cx: i < 4 ? -0.9 : -7.9,
        cz: i < 4 ? -0.3 : 3.2,
        r: 0.85 + (i % 3) * 0.35,
        h: 0.95 + (i % 2) * 0.32,
        speed: 0.42 + rng() * 0.25,
        phase: i * 1.15
      });
    }

    // ========== 7. 经典导览路线发光丝带（点击左侧路线卡时优雅点亮） ==========
    const routeMeshes = {};
    for (const route of ns.ROUTES) {
      const pts = [];
      for (const sid of route.stops) {
        const poi = ns.POIS.find((p) => p.id === sid);
        if (!poi) continue;
        const [rx, rz] = poi.pos;
        const ry = Math.max(0.28, math.getTerrainHeight(rx, rz)) + 0.38;
        pts.push(new THREE.Vector3(rx, ry, rz));
      }
      if (pts.length < 2) continue;
      // 对中间点略微抬高形成优雅弧线
      const smoothPts = [];
      for (let i = 0; i < pts.length; i++) {
        smoothPts.push(pts[i]);
        if (i < pts.length - 1) {
          const mid = pts[i].clone().lerp(pts[i + 1], 0.5);
          const groundMid = Math.max(0.18, math.getTerrainHeight(mid.x, mid.z));
          mid.y = Math.max(mid.y, groundMid + 0.52) + 0.22;
          smoothPts.push(mid);
        }
      }
      const curve = new THREE.CatmullRomCurve3(smoothPts);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 80, 0.055, 8, false),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(route.color),
          transparent: true,
          opacity: 0.92
        })
      );
      mesh.visible = false;
      routeMeshes[route.id] = mesh;
      group.add(mesh);
    }

    scene.add(group);

    function updateAnimated(t) {
      // 渡轮往返
      for (const f of animatedProps.ferries) {
        const raw = (t * f.speed + f.phase) % 2;
        const forward = raw <= 1;
        const u = forward ? raw : 2 - raw;
        const eased = u * u * (3 - 2 * u);
        f.mesh.position.lerpVectors(f.a, f.b, eased);
        const dir = forward ? f.b.clone().sub(f.a) : f.a.clone().sub(f.b);
        f.mesh.rotation.y = Math.atan2(-dir.z, dir.x);
      }
      // 渔船与白帆轻晃
      for (const b of animatedProps.boats) {
        b.mesh.position.y = b.baseY + Math.sin(t * 1.45 + b.phase) * 0.012;
        b.mesh.rotation.z = Math.sin(t * 1.1 + b.phase) * 0.04;
      }
      // 龙舟池轻缓划行
      for (const d of animatedProps.dragonBoats) {
        d.mesh.position.x = -0.98 + Math.sin(t * 0.35 + d.phase) * 0.28;
      }
      // 钟鼓索道吊厢上下往复
      for (const gItem of animatedProps.gondolas) {
        const raw = (t * 0.08 + gItem.offset) % 1;
        const p = animatedProps.cabCurve.getPoint(raw);
        gItem.mesh.position.set(p.x, p.y - 0.052, p.z);
      }
      // 海上地铁小火车（宫崎骏跨海列车感）
      if (animatedProps.train) {
        const raw = (t * 0.14) % 2;
        const u = raw <= 1 ? raw : 2 - raw;
        const p = animatedProps.train.curve.getPoint(u);
        animatedProps.train.mesh.position.set(p.x, 0.25, p.z);
        animatedProps.train.mesh.rotation.y = -0.09;
      }
      // 白鹭振翅环飞
      for (const e of animatedProps.egrets) {
        const a = t * e.speed + e.phase;
        e.group.position.set(
          e.cx + Math.cos(a) * e.r,
          e.h + Math.sin(t * 1.6 + e.phase) * 0.07,
          e.cz + Math.sin(a) * e.r * 0.72
        );
        e.group.rotation.y = -a;
        const flap = Math.sin(t * 6.5 + e.phase) * 0.45;
        e.wingL.rotation.y = flap;
        e.wingR.rotation.y = -flap;
      }
    }

    updateAnimated(0);

    return {
      group,
      routeMeshes,
      updateAnimated
    };
  };
})(window.XiamenDiorama);
