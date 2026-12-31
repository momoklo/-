window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  const { WORLD, math, arch } = ns;

  ns.buildTerrainAndPlinth = function (scene, tex, mats) {
    const W = WORLD.WIDTH;
    const D = WORLD.DEPTH;
    const group = new THREE.Group();
    group.name = 'terrain-and-plinth';

    // ========== 1. 精密起伏山水地形网格 ==========
    const segX = 180;
    const segZ = 144;
    const geo = new THREE.PlaneGeometry(W, D, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, math.getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: tex.terrain.map,
      bumpMap: tex.terrain.bumpMap,
      bumpScale: 0.038,
      roughness: 0.88,
      metalness: 0.02
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    terrainMesh.name = 'xiamen-terrain';
    group.add(terrainMesh);

    // 可开关山水等高线贴层
    const contourMat = new THREE.MeshBasicMaterial({
      map: tex.terrain.contourMap,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const contourGeo = geo.clone();
    const cPos = contourGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      cPos.setY(i, cPos.getY(i) + 0.008);
    }
    const contourMesh = new THREE.Mesh(contourGeo, contourMat);
    contourMesh.name = 'contour-overlay';
    group.add(contourMesh);

    // ========== 2. 地形切面地质岩层裙边（衔接海床与胡桃木底座） ==========
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x5c4f41,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const baseBottom = WORLD.SEABED_Y - 0.1;

    function buildEdgeSkirt(axis, fixedVal, steps, minV, maxV) {
      const verts = [];
      const idx = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const v = math.lerp(minV, maxV, t);
        const x = axis === 'z' ? v : fixedVal;
        const z = axis === 'z' ? fixedVal : v;
        const topY = math.getTerrainHeight(x, z);
        verts.push(x, topY, z);
        verts.push(x, baseBottom, z);
        if (i < steps) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      sg.setIndex(idx);
      sg.computeVertexNormals();
      const sm = new THREE.Mesh(sg, skirtMat);
      sm.receiveShadow = true;
      return sm;
    }

    group.add(
      buildEdgeSkirt('z', D / 2, segX, -W / 2, W / 2),
      buildEdgeSkirt('z', -D / 2, segX, -W / 2, W / 2),
      buildEdgeSkirt('x', W / 2, segZ, -D / 2, D / 2),
      buildEdgeSkirt('x', -W / 2, segZ, -D / 2, D / 2)
    );

    // ========== 3. 东方天青翡翠树脂海面（定制 GLSL 着色器：浅滩透翠 / 浪花岸线 / 微光波纹） ==========
    const waterSegX = 160;
    const waterSegZ = 128;
    const waterGeo = new THREE.PlaneGeometry(W - 0.04, D - 0.04, waterSegX, waterSegZ);
    waterGeo.rotateX(-Math.PI / 2);

    // 预存每顶点海岸 SDF（用于精准贴岸白浪与碧玉浅滩过渡）
    const wPos = waterGeo.attributes.position;
    const sdfArr = new Float32Array(wPos.count);
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      // 叠加内湖高度使内湖与海面均呈层次感
      const landD = math.getLandSDF(wx, wz);
      const ydD = math.getYundangSDF(wx, wz);
      const dpD = math.getDragonPondSDF(wx, wz);
      let s = landD;
      if (ydD > -0.1) s = -ydD;
      if (dpD > -0.1) s = -dpD;
      sdfArr[i] = s;
    }
    waterGeo.setAttribute('aShore', new THREE.BufferAttribute(sdfArr, 1));

    const waterUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.58, 0.65, 0.48).normalize() },
      uDeepColor: { value: new THREE.Color(0x285f6b) },
      uShallowColor: { value: new THREE.Color(0x74afa9) },
      uFoamColor: { value: new THREE.Color(0xf2efe6) },
      uSunColor: { value: new THREE.Color(0xffe2ae) },
      uOpacity: { value: 0.78 }
    };

    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aShore;
        varying float vShore;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vShore = aShore;
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 1.45 + uTime * 1.15) * cos(p.z * 1.25 + uTime * 0.85) * 0.011;
          float shoreDamp = smoothstep(0.05, -0.5, aShore);
          p.y += wave * shoreDamp;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying float vShore;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunColor;
        uniform float uOpacity;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          // 浅滩青玉 → 深海墨青渐变
          float depthT = smoothstep(-0.08, -2.15, vShore);
          vec3 col = mix(uShallowColor, uDeepColor, depthT);

          // 柔和树脂内波纹与焦散微光
          float n1 = vnoise(vWorldPos.xz * 1.35 + vec2(uTime * 0.14, -uTime * 0.09));
          float n2 = vnoise(vWorldPos.xz * 2.75 - vec2(uTime * 0.18, uTime * 0.12));
          float ripple = (n1 * 0.6 + n2 * 0.4) - 0.5;
          col += ripple * 0.075;

          // 贴岸细微浪花等高线（东方版画水纹感）
          float ring1 = smoothstep(0.04, 0.0, abs(vShore + 0.10 + sin(uTime * 1.2 + vWorldPos.x * 1.7 + vWorldPos.z * 1.5) * 0.025));
          float ring2 = smoothstep(0.032, 0.0, abs(vShore + 0.34 + cos(uTime * 0.9 - vWorldPos.x * 1.3) * 0.03)) * 0.42;
          float shoreEdge = smoothstep(-0.18, 0.02, vShore) * 0.52;
          float foam = clamp(ring1 * 0.65 + ring2 + shoreEdge, 0.0, 0.85);
          col = mix(col, uFoamColor, foam);

          // 柔和法线微扰与阳光碎波高光
          vec3 N = normalize(vec3(
            (vnoise(vWorldPos.xz * 2.4 + vec2(0.1, uTime * 0.2)) - 0.5) * 0.14,
            1.0,
            (vnoise(vWorldPos.xz * 2.4 + vec2(-uTime * 0.18, 0.2)) - 0.5) * 0.14
          ));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 46.0) * 0.42;
          float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.28;
          col += uSunColor * spec + mix(uShallowColor, uFoamColor, 0.5) * fres;

          // 岸边微透明，深海略浑厚如浇筑翡翠树脂
          float alpha = mix(0.60, uOpacity, smoothstep(-0.04, -1.25, vShore));
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = WORLD.WATER_Y;
    waterMesh.name = 'ocean-surface';
    group.add(waterMesh);

    // 厦大芙蓉湖精致碧玉水面
    const furongMat = new THREE.MeshPhysicalMaterial({
      color: 0x4e968f,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.8
    });
    const furong = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), furongMat);
    furong.rotation.x = -Math.PI / 2;
    furong.scale.set(1.38, 0.9, 1);
    furong.position.set(WORLD.FURONG_LAKE_CENTER[0], 0.21, WORLD.FURONG_LAKE_CENTER[1]);
    group.add(furong);

    // 树脂海块四周半透明玻璃截面壁
    const resinSideMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b7880,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const wallH = Math.abs(WORLD.SEABED_Y);
    function addResinWall(w, x, z, ry) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), resinSideMat);
      m.position.set(x, -wallH / 2, z);
      m.rotation.y = ry;
      group.add(m);
    }
    addResinWall(W, 0, D / 2 + 0.01, 0);
    addResinWall(W, 0, -D / 2 - 0.01, Math.PI);
    addResinWall(D, W / 2 + 0.01, 0, Math.PI / 2);
    addResinWall(D, -W / 2 - 0.01, 0, -Math.PI / 2);

    // ========== 4. 博物馆黑胡桃木 + 拉丝黄铜展陈底座 ==========
    const walnutMat = new THREE.MeshStandardMaterial({
      map: tex.walnut.map,
      bumpMap: tex.walnut.bumpMap,
      bumpScale: 0.018,
      roughness: 0.44,
      metalness: 0.06
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc29c57,
      roughness: 0.28,
      metalness: 0.85
    });

    const frameThick = 0.56;
    const frameH = 1.65;
    const plinthY = -1.2 - frameH / 2 + 0.52;

    // 实心底盘（承接整个沙盘重量）
    const bottomTray = new THREE.Mesh(
      new THREE.BoxGeometry(W + frameThick * 2, 0.55, D + frameThick * 2),
      walnutMat
    );
    bottomTray.position.y = WORLD.SEABED_Y - 0.34;
    bottomTray.receiveShadow = true;
    bottomTray.castShadow = true;
    group.add(bottomTray);

    // 四周包边胡桃木边框（略高于海底，形成沉稳展柜框感）
    const rimH = 1.56;
    const rimY = WORLD.SEABED_Y + rimH / 2 - 0.3;
    const northRim = new THREE.Mesh(new THREE.BoxGeometry(W + frameThick * 2, rimH, frameThick), walnutMat);
    northRim.position.set(0, rimY, -D / 2 - frameThick / 2);
    const southRim = northRim.clone();
    southRim.position.z = D / 2 + frameThick / 2;
    const eastRim = new THREE.Mesh(new THREE.BoxGeometry(frameThick, rimH, D), walnutMat);
    eastRim.position.set(W / 2 + frameThick / 2, rimY, 0);
    const westRim = eastRim.clone();
    westRim.position.x = -W / 2 - frameThick / 2;
    for (const r of [northRim, southRim, eastRim, westRim]) {
      r.castShadow = true;
      r.receiveShadow = true;
      group.add(r);
    }

    // 底部外扩阶梯脚线（稳重博物馆家具比例）
    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(W + frameThick * 2 + 0.52, 0.24, D + frameThick * 2 + 0.52),
      walnutMat
    );
    footPad.position.y = WORLD.SEABED_Y - 0.66;
    footPad.receiveShadow = true;
    footPad.castShadow = true;
    group.add(footPad);

    // 底座顶部一圈精致拉丝黄铜嵌条
    const inlayY = rimY + rimH / 2 + 0.015;
    const bw = W + frameThick * 2 - 0.08;
    const bd = D + frameThick * 2 - 0.08;
    const barThick = 0.08;
    const barH = 0.04;
    const brN = new THREE.Mesh(new THREE.BoxGeometry(bw, barH, barThick), brassTrimMat);
    brN.position.set(0, inlayY, -D / 2 - frameThick * 0.5);
    const brS = brN.clone(); brS.position.z = D / 2 + frameThick * 0.5;
    const brE = new THREE.Mesh(new THREE.BoxGeometry(barThick, barH, bd - 0.2), brassTrimMat);
    brE.position.set(W / 2 + frameThick * 0.5, inlayY, 0);
    const brW = brE.clone(); brW.position.x = -W / 2 - frameThick * 0.5;
    group.add(brN, brS, brE, brW);

    // 展台四角黄铜护角包件
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, rimH + 0.06, 0.68), brassTrimMat);
        cap.position.set(sx * (W / 2 + frameThick * 0.45), rimY, sz * (D / 2 + frameThick * 0.45));
        cap.castShadow = true;
        group.add(cap);
      }
    }

    // 南面前沿黄铜雕刻铭牌
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: tex.plaque, roughness: 0.36, metalness: 0.72
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.05), plaqueMat);
    plaque.position.set(0, rimY - 0.02, D / 2 + frameThick + 0.015);
    group.add(plaque);

    // 展桌下方柔和投影底面（承接整个展品台体的环境接触阴影）
    const tableShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 10, D + 10),
      mats.shadowDecal.clone()
    );
    tableShadow.material.opacity = 0.42;
    tableShadow.rotation.x = -Math.PI / 2;
    tableShadow.position.y = WORLD.SEABED_Y - 0.785;
    group.add(tableShadow);

    // ========== 5. 东南海面镶嵌黄铜古舆图罗盘 ==========
    const compassMat = new THREE.MeshBasicMaterial({
      map: tex.compass, transparent: true, opacity: 0.88, depthWrite: false
    });
    const compass = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), compassMat);
    compass.rotation.x = -Math.PI / 2;
    compass.position.set(11.3, 0.035, 8.6);
    group.add(compass);

    // ========== 6. 演武大桥 / 厦门大桥 / 高集海堤（海上地铁线）/ 轮渡码头 ==========
    const bridgeWhite = new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.56, metalness: 0.08 });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0xd5cebf, roughness: 0.72, metalness: 0.04 });
    const timberDeck = new THREE.MeshStandardMaterial({ color: 0x8b623f, roughness: 0.8, metalness: 0.02 });

    // 演武大桥（贴海流线白桥 + 观景平台）
    const yanwuCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.0, 0.28, 4.95),
      new THREE.Vector3(-3.3, 0.27, 5.75),
      new THREE.Vector3(-1.4, 0.26, 6.18),
      new THREE.Vector3(0.4, 0.27, 5.98),
      new THREE.Vector3(1.55, 0.26, 5.45)
    ]);
    const yanwuDeck = new THREE.Mesh(new THREE.TubeGeometry(yanwuCurve, 44, 0.115, 6, false), bridgeWhite);
    yanwuDeck.scale.y = 0.28;
    yanwuDeck.position.y = 0.19;
    yanwuDeck.castShadow = true;
    yanwuDeck.receiveShadow = true;
    group.add(yanwuDeck);

    // 桥面两侧微缩白栏杆边带
    for (let i = 1; i < 13; i++) {
      const p = yanwuCurve.getPoint(i / 13);
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.45, 8), bridgeDeckMat);
      pier.position.set(p.x, 0.04, p.z);
      pier.castShadow = true;
      group.add(pier);
    }

    // 演武大桥观景木平台（伸入海中）
    const viewDeck = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.44), timberDeck);
    viewDeck.position.set(-0.9, 0.29, 6.0);
    viewDeck.rotation.y = 0.06;
    viewDeck.castShadow = true;
    viewDeck.receiveShadow = true;
    group.add(viewDeck);
    const viewRail = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.028, 0.46), mats.whiteStone);
    viewRail.position.set(-0.9, 0.33, 6.0);
    viewRail.rotation.y = 0.06;
    group.add(viewRail);

    // 高集海堤（跨海石堤 + 地铁1号线高架轨道，连接厦门北端与集美学村！）
    const causewayPts = [
      new THREE.Vector3(-1.3, 0.18, -5.6),
      new THREE.Vector3(-1.15, 0.18, -6.9),
      new THREE.Vector3(-1.05, 0.18, -8.25)
    ];
    const causewayCurve = new THREE.CatmullRomCurve3(causewayPts);
    const embankment = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 2.8), mats.granite);
    embankment.position.set(-1.18, 0.03, -6.92);
    embankment.rotation.y = -0.09;
    embankment.castShadow = true;
    embankment.receiveShadow = true;
    group.add(embankment);

    // 厦门大桥（平行高架斜拉/连续梁桥，象征厦门通往集美的跨海通途）
    const xmBridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.1, 0.26, -5.5),
      new THREE.Vector3(1.25, 0.38, -6.95),
      new THREE.Vector3(1.3, 0.26, -8.6)
    ]);
    const xmBridge = new THREE.Mesh(new THREE.TubeGeometry(xmBridgeCurve, 24, 0.12, 6, false), bridgeWhite);
    xmBridge.scale.y = 0.32;
    xmBridge.position.y = 0.24;
    xmBridge.castShadow = true;
    group.add(xmBridge);
    for (let i = 1; i <= 5; i++) {
      const p = xmBridgeCurve.getPoint(i / 6);
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.56, 8), bridgeDeckMat);
      pier.position.set(p.x, 0.05, p.z);
      group.add(pier);
    }
    // 厦门大桥主塔双拱饰件
    for (const tz of [-6.45, -7.45]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.85, 0.065), bridgeWhite);
      pylon.position.set(1.25, 0.62, tz);
      pylon.castShadow = true;
      group.add(pylon);
    }

    // 轮渡码头（厦门轮渡码头 + 东渡厦鼓码头 + 鼓浪屿三丘田码头）
    function addPier(x, z, rotY, len) {
      const p = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.26), timberDeck);
      deck.position.y = 0.16;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len * 0.42, 0.05, 0.32), mats.roofCeladon);
      roof.position.set(-len * 0.18, 0.36, 0);
      const shed = new THREE.Mesh(new THREE.BoxGeometry(len * 0.38, 0.16, 0.22), mats.warmPlaster);
      shed.position.set(-len * 0.18, 0.26, 0);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.28, 6), mats.granite);
      post.position.set(len * 0.35, 0.08, 0);
      p.add(deck, roof, shed, post);
      p.position.set(x, 0, z);
      p.rotation.y = rotY;
      arch.setShadow(p, true, true);
      group.add(p);
    }
    addPier(-4.72, 1.9, Math.PI, 0.68);      // 厦门轮渡码头
    addPier(-4.78, -2.25, Math.PI, 0.62);    // 东渡邮轮厦鼓码头
    addPier(-6.02, 2.0, 0, 0.62);            // 鼓浪屿三丘田码头

    scene.add(group);

    return {
      group,
      terrainMesh,
      contourMesh,
      waterMesh,
      waterUniforms,
      causewayCurve
    };
  };
})(window.XiamenDiorama);
