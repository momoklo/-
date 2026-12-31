window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  // 共享精细建筑材质工厂
  ns.createArchMaterials = function (tex) {
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xffd78e,
      emissive: 0xffa842,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.05
    });

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xc23e2b,
      emissive: 0xe64d2e,
      emissiveIntensity: 0.65,
      roughness: 0.45,
      metalness: 0.02
    });

    return {
      roofRed: new THREE.MeshStandardMaterial({
        map: tex.roofRed.map, bumpMap: tex.roofRed.bumpMap, bumpScale: 0.022,
        roughness: 0.62, metalness: 0.06
      }),
      roofAmber: new THREE.MeshStandardMaterial({
        map: tex.roofAmber.map, bumpMap: tex.roofAmber.bumpMap, bumpScale: 0.025,
        roughness: 0.42, metalness: 0.14
      }),
      roofCeladon: new THREE.MeshStandardMaterial({
        map: tex.roofCeladon.map, bumpMap: tex.roofCeladon.bumpMap, bumpScale: 0.022,
        roughness: 0.46, metalness: 0.1
      }),
      roofSlate: new THREE.MeshStandardMaterial({
        map: tex.roofSlate.map, bumpMap: tex.roofSlate.bumpMap, bumpScale: 0.02,
        roughness: 0.68, metalness: 0.05
      }),
      minnanBrick: new THREE.MeshStandardMaterial({
        map: tex.minnanBrick.map, bumpMap: tex.minnanBrick.bumpMap, bumpScale: 0.02,
        roughness: 0.78, metalness: 0.02
      }),
      granite: new THREE.MeshStandardMaterial({
        map: tex.granite.map, bumpMap: tex.granite.bumpMap, bumpScale: 0.018,
        roughness: 0.82, metalness: 0.03
      }),
      whiteStone: new THREE.MeshStandardMaterial({
        color: 0xebe4d6, roughness: 0.72, metalness: 0.02
      }),
      warmPlaster: new THREE.MeshStandardMaterial({
        color: 0xf1e8d6, roughness: 0.8, metalness: 0.02
      }),
      vermilion: new THREE.MeshStandardMaterial({
        color: 0x9b3727, roughness: 0.56, metalness: 0.05
      }),
      darkTimber: new THREE.MeshStandardMaterial({
        color: 0x3b2a1e, roughness: 0.75, metalness: 0.04
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: 0x6f5f42, roughness: 0.42, metalness: 0.68
      }),
      brass: new THREE.MeshStandardMaterial({
        color: 0xc29c57, roughness: 0.34, metalness: 0.82
      }),
      jadeStone: new THREE.MeshStandardMaterial({
        color: 0x5c7c72, roughness: 0.52, metalness: 0.28
      }),
      qilouCream: new THREE.MeshStandardMaterial({
        map: tex.qilouCream, roughness: 0.76, metalness: 0.02
      }),
      qilouTerracotta: new THREE.MeshStandardMaterial({
        map: tex.qilouTerracotta, roughness: 0.76, metalness: 0.02
      }),
      qilouCeladon: new THREE.MeshStandardMaterial({
        map: tex.qilouCeladon, roughness: 0.76, metalness: 0.02
      }),
      twinGlass: new THREE.MeshPhysicalMaterial({
        map: tex.twinGlass, roughness: 0.16, metalness: 0.22,
        clearcoat: 0.75, clearcoatRoughness: 0.14, reflectivity: 0.9
      }),
      warmWindow: warmWindowMat,
      lantern: lanternMat,
      shadowDecal: new THREE.MeshBasicMaterial({
        map: tex.contactShadow, transparent: true, opacity: 0.66,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }),
      emissiveGroup: [warmWindowMat, lanternMat]
    };
  };

  function setShadow(obj, cast, receive) {
    obj.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = cast !== false;
        c.receiveShadow = receive !== false;
      }
    });
    return obj;
  }

  // 柔和接触阴影贴花（直接垫在建筑基座下，彻底杜绝飘浮感）
  function createContactShadow(mats, w, d, opacity) {
    const mat = opacity ? mats.shadowDecal.clone() : mats.shadowDecal;
    if (opacity) mat.opacity = opacity;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.014;
    m.receiveShadow = false;
    m.castShadow = false;
    return m;
  }

  // ========== 精细曲面飞檐歇山顶（带凹曲反宇、翘角飞檐、屋脊、燕尾脊！） ==========
  function createCurvedRoof(opts) {
    const {
      w = 1.0,
      d = 0.72,
      h = 0.34,
      overhang = 0.14,
      lift = 0.08,
      ridgeRatio = 0.52,
      roofMat,
      ridgeMat,
      swallowtail = true,
      gableMat
    } = opts;

    const group = new THREE.Group();
    const hw = w / 2 + overhang;
    const hd = d / 2 + overhang;
    const rw = (w / 2) * ridgeRatio;

    const segX = 14;
    const segZ = 10;
    const positions = [];
    const uvs = [];
    const indices = [];

    // 用分段曲面网格生成正反两坡屋面（举折曲线 + 角隅翘飞）
    function evalPoint(side, ix, iz) {
      const u = ix / segX; // 0..1 沿面宽
      const v = iz / segZ; // 0..1 从正脊(0)到檐口(1)
      const s = (u - 0.5) * 2; // -1..1
      const absS = Math.abs(s);

      // 歇山式：上半部沿正脊收拢，下半部放宽到悬挑角
      const halfSpanX = THREE.MathUtils.lerp(rw, hw, Math.pow(v, 0.92));
      const x = s * halfSpanX;
      const z = side * v * hd;

      // 举折反宇凹曲线：越靠近檐口斜度越平缓，角隅优雅上扬
      let y = h * Math.pow(1 - v, 1.38);
      const cornerFactor = Math.pow(absS, 2.15) * Math.pow(v, 1.85);
      y += cornerFactor * lift;

      return [x, y, z];
    }

    function addSlope(side) {
      const base = positions.length / 3;
      for (let iz = 0; iz <= segZ; iz++) {
        for (let ix = 0; ix <= segX; ix++) {
          const [x, y, z] = evalPoint(side, ix, iz);
          positions.push(x, y, z);
          uvs.push((ix / segX) * 2.0, (iz / segZ) * 1.4);
        }
      }
      const stride = segX + 1;
      for (let iz = 0; iz < segZ; iz++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = base + iz * stride + ix;
          const b = a + 1;
          const c = a + stride;
          const dIdx = c + 1;
          if (side > 0) indices.push(a, c, b, b, c, dIdx);
          else indices.push(a, b, c, b, dIdx, c);
        }
      }
    }

    addSlope(1);
    addSlope(-1);

    // 两侧山花面（歇山坡翼三角形）
    function addSideHip(dir) {
      const base = positions.length / 3;
      const segH = 8;
      const segW = 8;
      for (let ih = 0; ih <= segH; ih++) {
        const v = ih / segH;
        const halfZ = v * hd;
        const xBase = dir * THREE.MathUtils.lerp(rw, hw, Math.pow(v, 0.92));
        for (let iw = 0; iw <= segW; iw++) {
          const t = (iw / segW - 0.5) * 2;
          const z = t * halfZ;
          const absT = Math.abs(t);
          let y = h * Math.pow(1 - v, 1.38);
          y += Math.pow(absT, 2.0) * Math.pow(v, 1.85) * lift;
          positions.push(xBase, y, z);
          uvs.push((iw / segW) * 1.2, (ih / segH) * 1.2);
        }
      }
      const stride = segW + 1;
      for (let ih = 0; ih < segH; ih++) {
        for (let iw = 0; iw < segW; iw++) {
          const a = base + ih * stride + iw;
          const b = a + 1;
          const c = a + stride;
          const dIdx = c + 1;
          if (dir > 0) indices.push(a, b, c, b, dIdx, c);
          else indices.push(a, c, b, b, c, dIdx);
        }
      }
    }
    addSideHip(1);
    addSideHip(-1);

    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roofGeo.setIndex(indices);
    roofGeo.computeVertexNormals();

    const roofMatDouble = roofMat.clone();
    roofMatDouble.side = THREE.DoubleSide;
    const roofMesh = new THREE.Mesh(roofGeo, roofMatDouble);
    group.add(roofMesh);

    // 暗木色檐底封板（防止仰视穿帮）
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 1.9, 0.025, hd * 1.9),
      gableMat || ridgeMat
    );
    soffit.position.y = 0.008;
    group.add(soffit);

    // 正脊（主脊横梁）
    const ridgeR = Math.max(0.016, h * 0.055);
    const mainRidge = new THREE.Mesh(
      new THREE.BoxGeometry(rw * 2.04, ridgeR * 1.65, ridgeR * 1.4),
      ridgeMat
    );
    mainRidge.position.y = h + ridgeR * 0.65;
    group.add(mainRidge);

    // 正脊中央宝珠脊饰
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(ridgeR * 0.95, 8, 8), ridgeMat);
    pearl.position.y = h + ridgeR * 1.9;
    group.add(pearl);

    // 闽南标志性「燕尾脊」双叉飞翘脊饰！
    if (swallowtail) {
      for (const dir of [-1, 1]) {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dir * rw * 0.94, h + ridgeR * 0.6, 0),
          new THREE.Vector3(dir * (rw + h * 0.14), h + ridgeR * 1.5, 0),
          new THREE.Vector3(dir * (rw + h * 0.28), h + ridgeR * 3.1, 0)
        ]);
        const tailGeo = new THREE.TubeGeometry(tailCurve, 6, ridgeR * 0.5, 6, false);
        const tailA = new THREE.Mesh(tailGeo, ridgeMat);
        tailA.position.z = ridgeR * 0.42;
        const tailB = new THREE.Mesh(tailGeo, ridgeMat);
        tailB.position.z = -ridgeR * 0.42;
        group.add(tailA, tailB);
      }
    }

    // 四条垂脊/戗脊（勾勒清晰古建屋脊骨架）
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dx * rw * 0.98, h + ridgeR * 0.3, dz * 0.01),
          new THREE.Vector3(dx * ((rw + hw) * 0.5), h * 0.34 + lift * 0.15, dz * hd * 0.52),
          new THREE.Vector3(dx * hw * 0.99, lift + ridgeR * 0.35, dz * hd * 0.99)
        ]);
        const hip = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, ridgeR * 0.46, 5, false), ridgeMat);
        group.add(hip);
      }
    }

    return setShadow(group, true, true);
  }

  // ========== 斗拱层（紧贴屋檐下的层叠木构斗拱群） ==========
  function createDougongRing(w, d, h, mats) {
    const group = new THREE.Group();
    const stepX = Math.max(2, Math.round(w / 0.14));
    const stepZ = Math.max(2, Math.round(d / 0.14));
    const geo = new THREE.BoxGeometry(0.052, h, 0.085);
    const topGeo = new THREE.BoxGeometry(0.072, h * 0.55, 0.115);

    for (let i = 0; i <= stepX; i++) {
      const x = -w / 2 + (w * i) / stepX;
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(geo, mats.vermilion);
        b.position.set(x, 0, s * (d / 2 + 0.01));
        const t = new THREE.Mesh(topGeo, mats.brass);
        t.position.set(x, h * 0.52, s * (d / 2 + 0.025));
        group.add(b, t);
      }
    }
    for (let i = 1; i < stepZ; i++) {
      const z = -d / 2 + (d * i) / stepZ;
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(geo, mats.vermilion);
        b.rotation.y = Math.PI / 2;
        b.position.set(s * (w / 2 + 0.01), 0, z);
        const t = new THREE.Mesh(topGeo, mats.brass);
        t.rotation.y = Math.PI / 2;
        t.position.set(s * (w / 2 + 0.025), h * 0.52, z);
        group.add(b, t);
      }
    }
    return group;
  }

  // ========== 花岗岩石台基（含压顶石线脚、白石望柱栏杆与御路石阶） ==========
  function createStonePlinth(w, d, h, mats, opts) {
    const o = opts || {};
    const group = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.granite);
    base.position.y = h / 2;
    group.add(base);

    // 压顶白石线脚
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.036, d + 0.06), mats.whiteStone);
    cap.position.y = h + 0.018;
    group.add(cap);

    // 望柱栏杆（留出正面阶梯口）
    if (o.balustrade !== false) {
      const bh = 0.075;
      const postGeo = new THREE.BoxGeometry(0.026, bh + 0.028, 0.026);
      const railGeoX = new THREE.BoxGeometry(w * 0.36, 0.018, 0.018);

      // 左右与背面围栏
      for (const s of [-1, 1]) {
        const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, d - 0.04), mats.whiteStone);
        sideRail.position.set(s * (w / 2 - 0.015), h + bh * 0.85, 0);
        group.add(sideRail);

        const frontRail = new THREE.Mesh(railGeoX, mats.whiteStone);
        frontRail.position.set(s * (w * 0.31), h + bh * 0.85, d / 2 - 0.015);
        group.add(frontRail);

        for (let k = -2; k <= 2; k++) {
          const post = new THREE.Mesh(postGeo, mats.whiteStone);
          post.position.set(s * (w / 2 - 0.015), h + bh * 0.52, (k / 2) * (d / 2 - 0.04));
          group.add(post);
        }
      }
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.018, 0.018), mats.whiteStone);
      backRail.position.set(0, h + bh * 0.85, -d / 2 + 0.015);
      group.add(backRail);
    }

    // 正面阶梯
    if (o.stairs !== false) {
      const steps = Math.max(3, Math.round(h / 0.045));
      const sw = w * (o.stairWidthRatio || 0.28);
      for (let i = 0; i < steps; i++) {
        const sh = ((steps - i) / steps) * h;
        const step = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.045), mats.whiteStone);
        step.position.set(0, sh / 2, d / 2 + 0.025 + i * 0.036);
        group.add(step);
      }
    }

    return setShadow(group, true, true);
  }

  // ========== 传统闽南/官式重檐或单檐殿堂 ==========
  function createChineseHall(opts) {
    const {
      w = 1.15,
      d = 0.72,
      wallH = 0.44,
      plinthH = 0.16,
      doubleEave = true,
      roofMat,
      ridgeMat,
      wallMat,
      swallowtail = true,
      mats
    } = opts;

    const group = new THREE.Group();
    // 接触阴影
    group.add(createContactShadow(mats, w * 1.55, d * 1.65, 0.7));

    // 石台基
    const plinth = createStonePlinth(w + 0.24, d + 0.22, plinthH, mats, { balustrade: true, stairs: true });
    group.add(plinth);
    const y0 = plinthH + 0.036;

    // 殿身墙体
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat || mats.vermilion);
    body.position.y = y0 + wallH / 2;
    group.add(body);

    // 前檐廊柱
    const colCount = Math.max(4, Math.round(w / 0.26));
    const colGeo = new THREE.CylinderGeometry(0.021, 0.025, wallH, 8);
    for (let i = 0; i < colCount; i++) {
      const cx = -w * 0.45 + (w * 0.9 * i) / (colCount - 1);
      const colF = new THREE.Mesh(colGeo, mats.vermilion);
      colF.position.set(cx, y0 + wallH / 2, d / 2 + 0.048);
      const baseF = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.032, 8), mats.whiteStone);
      baseF.position.set(cx, y0 + 0.016, d / 2 + 0.048);
      group.add(colF, baseF);
    }

    // 格栅暖光门窗（中门宽、次间窄）
    const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, wallH * 0.72, 0.022), mats.warmWindow);
    door.position.set(0, y0 + wallH * 0.36, d / 2 + 0.005);
    group.add(door);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w * 0.27, wallH * 0.76, 0.014), mats.darkTimber);
    frame.position.set(0, y0 + wallH * 0.38, d / 2 + 0.002);
    group.add(frame);

    for (const s of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, wallH * 0.42, 0.02), mats.warmWindow);
      win.position.set(s * w * 0.31, y0 + wallH * 0.48, d / 2 + 0.005);
      group.add(win);
    }

    // 斗拱层
    const dg1 = createDougongRing(w * 1.02, d * 1.06, 0.048, mats);
    dg1.position.y = y0 + wallH - 0.02;
    group.add(dg1);

    if (doubleEave) {
      // 下檐歇山围廊顶
      const lowerRoof = createCurvedRoof({
        w: w * 1.06, d: d * 1.08, h: 0.19, overhang: 0.18, lift: 0.075,
        ridgeRatio: 0.78, roofMat: roofMat || mats.roofAmber, ridgeMat: ridgeMat || mats.brass,
        swallowtail: false, gableMat: mats.darkTimber
      });
      lowerRoof.position.y = y0 + wallH;
      group.add(lowerRoof);

      // 上层明楼
      const upH = wallH * 0.46;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, upH, d * 0.68), mats.vermilion);
      upper.position.y = y0 + wallH + 0.11 + upH / 2;
      group.add(upper);

      // 鎏金扁额
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.068, 0.02), mats.brass);
      plaque.position.set(0, y0 + wallH + 0.17, d * 0.35 + 0.01);
      group.add(plaque);

      const dg2 = createDougongRing(w * 0.76, d * 0.7, 0.04, mats);
      dg2.position.y = y0 + wallH + 0.11 + upH - 0.01;
      group.add(dg2);

      const upperRoof = createCurvedRoof({
        w: w * 0.76, d: d * 0.72, h: 0.32, overhang: 0.15, lift: 0.095,
        ridgeRatio: 0.56, roofMat: roofMat || mats.roofAmber, ridgeMat: ridgeMat || mats.brass,
        swallowtail, gableMat: mats.darkTimber
      });
      upperRoof.position.y = y0 + wallH + 0.11 + upH;
      group.add(upperRoof);
    } else {
      const roof = createCurvedRoof({
        w, d, h: 0.3, overhang: 0.16, lift: 0.085,
        ridgeRatio: 0.6, roofMat: roofMat || mats.roofRed, ridgeMat: ridgeMat || mats.whiteStone,
        swallowtail, gableMat: mats.darkTimber
      });
      roof.position.y = y0 + wallH;
      group.add(roof);
    }

    return setShadow(group, true, true);
  }

  // ========== 多层八角宝塔 / 万寿塔 ==========
  function createOctagonalPagoda(tiers, baseR, tierH, mats, roofMat) {
    const group = new THREE.Group();
    group.add(createContactShadow(mats, baseR * 3.4, baseR * 3.4, 0.68));

    const base = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.25, baseR * 1.38, 0.11, 8), mats.granite);
    base.position.y = 0.055;
    group.add(base);

    let y = 0.11;
    for (let i = 0; i < tiers; i++) {
      const s = Math.pow(0.84, i);
      const r = baseR * s;
      const h = tierH * Math.pow(0.92, i);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.98, h, 8), mats.whiteStone);
      body.position.y = y + h / 2;
      group.add(body);

      // 佛龛暖窗
      for (let f = 0; f < 4; f++) {
        const a = (f / 4) * Math.PI * 2;
        const win = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, h * 0.45, 0.025), mats.warmWindow);
        win.position.set(Math.sin(a) * r * 0.94, y + h * 0.48, Math.cos(a) * r * 0.94);
        win.rotation.y = a;
        group.add(win);
      }

      // 塔檐
      const eave = new THREE.Mesh(
        new THREE.ConeGeometry(r * 1.56, h * 0.48, 8, 1, false),
        roofMat || mats.roofAmber
      );
      eave.position.y = y + h + h * 0.16;
      eave.rotation.y = Math.PI / 8;
      group.add(eave);

      // 檐下暗木阴影环
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.02, 8), mats.darkTimber);
      rim.position.y = y + h - 0.01;
      group.add(rim);

      y += h + h * 0.22;
    }

    // 铜铸塔刹宝顶
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, baseR * 0.16, 0.28, 8), mats.brass);
    spire.position.y = y + 0.14;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(baseR * 0.14, 8, 8), mats.brass);
    bead.position.y = y + 0.08;
    group.add(spire, bead);

    return setShadow(group, true, true);
  }

  // ========== 六角飞檐观景亭 ==========
  function createHexPavilion(radius, height, mats, roofMat) {
    const group = new THREE.Group();
    group.add(createContactShadow(mats, radius * 3.1, radius * 3.1, 0.62));

    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.24, 0.07, 6), mats.granite);
    base.position.y = 0.035;
    group.add(base);

    const y0 = 0.07;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, height, 6), mats.vermilion);
      col.position.set(Math.cos(a) * radius * 0.85, y0 + height / 2, Math.sin(a) * radius * 0.85);
      group.add(col);
      // 美人靠矮栏
      const na = ((i + 1) / 6) * Math.PI * 2;
      const mx = (Math.cos(a) + Math.cos(na)) * 0.5 * radius * 0.85;
      const mz = (Math.sin(a) + Math.sin(na)) * 0.5 * radius * 0.85;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.82, 0.028, 0.018), mats.whiteStone);
      rail.position.set(mx, y0 + 0.055, mz);
      rail.rotation.y = -((a + na) * 0.5) + Math.PI / 2;
      group.add(rail);
    }

    // 攒尖六角反宇顶
    const roofGeo = new THREE.ConeGeometry(radius * 1.52, height * 0.82, 6, 4);
    const pos = roofGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const t = (py + height * 0.41) / (height * 0.82); // 0 檐口 -> 1 尖顶
      const dist = Math.hypot(px, pz);
      const bend = 1.0 - Math.sin(t * Math.PI * 0.5) * 0.25;
      pos.setY(i, py + Math.pow(dist / (radius * 1.52), 2.2) * 0.065 * (1 - t));
      if (t > 0.08 && t < 0.96) {
        pos.setX(i, px * bend);
        pos.setZ(i, pz * bend);
      }
    }
    roofGeo.computeVertexNormals();
    const roof = new THREE.Mesh(roofGeo, roofMat || mats.roofAmber);
    roof.position.y = y0 + height + height * 0.28;
    group.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mats.brass);
    finial.position.y = y0 + height + height * 0.72;
    group.add(finial);

    return setShadow(group, true, true);
  }

  // ========== 闽南红砖燕尾脊古厝 ==========
  function createMinnanGuCuo(w, d, h, mats, roofMat) {
    const group = new THREE.Group();
    group.add(createContactShadow(mats, w * 1.45, d * 1.55, 0.6));

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.045, d + 0.05), mats.granite);
    plinth.position.y = 0.0225;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.minnanBrick);
    body.position.y = 0.045 + h / 2;
    group.add(body);

    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.25, h * 0.52, 0.015), mats.warmWindow);
    win.position.set(0, 0.045 + h * 0.34, d / 2 + 0.004);
    group.add(win);

    const roof = createCurvedRoof({
      w, d, h: h * 0.68, overhang: 0.055, lift: 0.035, ridgeRatio: 0.94,
      roofMat: roofMat || mats.roofRed, ridgeMat: mats.whiteStone,
      swallowtail: true, gableMat: mats.darkTimber
    });
    roof.position.y = 0.045 + h;
    group.add(roof);

    return setShadow(group, true, true);
  }

  // ========== 南洋骑楼街块 ==========
  function createQilouBlock(w, d, h, mats, facadeMat) {
    const group = new THREE.Group();
    group.add(createContactShadow(mats, w * 1.25, d * 1.32, 0.58));

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat || mats.qilouCream);
    body.position.y = h / 2;
    group.add(body);

    // 屋顶女儿墙 & 欧式弧形山花
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.045, d + 0.02), mats.whiteStone);
    parapet.position.y = h + 0.022;
    group.add(parapet);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.2, w * 0.2, 0.03, 12, 1, false, 0, Math.PI), mats.whiteStone);
    ped.rotation.z = Math.PI / 2;
    ped.rotation.y = Math.PI / 2;
    ped.position.set(0, h + 0.035, d / 2 + 0.005);
    group.add(ped);

    // 小红灯笼点缀骑楼廊下
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), mats.lantern);
    lan.position.set(-w * 0.28, h * 0.36, d / 2 + 0.022);
    const lan2 = lan.clone();
    lan2.position.x = w * 0.28;
    group.add(lan, lan2);

    return setShadow(group, true, true);
  }

  ns.arch = {
    setShadow,
    createContactShadow,
    createCurvedRoof,
    createDougongRing,
    createStonePlinth,
    createChineseHall,
    createOctagonalPagoda,
    createHexPavilion,
    createMinnanGuCuo,
    createQilouBlock
  };
})(window.XiamenDiorama);
