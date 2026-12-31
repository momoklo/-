window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  ns.boot = function () {
    const wrap = document.getElementById('canvas-wrap');
    const pinLayer = document.getElementById('pin-layer');
    const barFill = document.getElementById('loading-bar-fill');
    const loadingSub = document.getElementById('loading-sub');
    const overlay = document.getElementById('loading-overlay');

    function setProgress(pct, label) {
      if (barFill) barFill.style.width = pct + '%';
      if (loadingSub) loadingSub.textContent = label;
    }

    setProgress(24, '创建展陈画布与渲染管线…');

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.25, 160);
    const HOME_POS = new THREE.Vector3(-4.2, 18.8, 25.4);
    const HOME_TARGET = new THREE.Vector3(0.15, 0.3, 0.25);
    camera.position.copy(HOME_POS);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(HOME_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.068;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 4.2;
    controls.maxDistance = 48;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.6;
    controls.update();

    setProgress(48, '烘焙东方山水地貌、瓦片与 AO 纹理…');
    const textures = ns.createTexturePack();
    const mats = ns.createArchMaterials(textures);

    setProgress(66, '雕塑海岛地形、翡翠海面与跨海大桥…');
    const terrainInfo = ns.buildTerrainAndPlinth(scene, textures, mats);

    setProgress(82, '筑造 18 处闽南与嘉庚精细地标建筑…');
    const landmarkInfo = ns.buildLandmarks(scene, mats);

    setProgress(92, '栽植微缩松榕椰林、渡轮与山海步道…');
    const envInfo = ns.buildEnvironment(scene, textures, mats, terrainInfo);
    const lightCtrl = ns.setupLighting(scene, renderer, mats, terrainInfo.waterUniforms);

    // ========== 应用状态 ==========
    const state = {
      selectedId: null,
      hoveredId: null,
      activeRouteId: null,
      showLabels: true,
      showContours: true,
      animate: true,
      autoOrbit: false,
      timeMode: 'afternoon'
    };

    // 平滑镜头飞行动画
    let camTween = null;
    function flyCameraTo(pos, target, duration) {
      camTween = {
        startPos: camera.position.clone(),
        endPos: pos.clone(),
        startTarget: controls.target.clone(),
        endTarget: target.clone(),
        startTime: performance.now(),
        duration: duration || 1050
      };
    }

    // 用户开始拖拽时立即取消镜头飞行
    controls.addEventListener('start', function () {
      camTween = null;
    });

    // ========== 创建 2D 博物馆投影标牌 ==========
    const pinEls = {};
    for (const poi of ns.POIS) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'poi-pin';
      pin.dataset.id = poi.id;
      pin.dataset.zone = poi.zone;
      pin.title = poi.name + ' · 点击查看导览展签';
      pin.innerHTML =
        '<div class="poi-badge">' +
          '<span class="poi-num">' + poi.num + '</span>' +
          '<span class="poi-label">' + poi.name.split(' · ')[0] + '</span>' +
        '</div>' +
        '<div class="poi-stem"></div>' +
        '<div class="poi-dot"></div>';

      pin.addEventListener('mouseenter', function () {
        state.hoveredId = poi.id;
        syncHighlights();
      });
      pin.addEventListener('mouseleave', function () {
        if (state.hoveredId === poi.id) state.hoveredId = null;
        syncHighlights();
      });
      pin.addEventListener('click', function (ev) {
        ev.stopPropagation();
        api.selectPoi(poi.id);
      });

      pinLayer.appendChild(pin);
      pinEls[poi.id] = pin;
    }

    const tempVec = new THREE.Vector3();
    function updatePins() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const activeRoute = state.activeRouteId
        ? ns.ROUTES.find((r) => r.id === state.activeRouteId)
        : null;

      const list = [];
      for (const poi of ns.POIS) {
        const el = pinEls[poi.id];
        const info = landmarkInfo.poiObjects[poi.id];
        if (!el || !info) continue;

        if (!state.showLabels) {
          el.classList.add('is-hidden');
          continue;
        }

        tempVec.copy(info.anchorPos).project(camera);
        if (tempVec.z > 1 || tempVec.z < -1) {
          el.classList.add('is-hidden');
          continue;
        }

        const sx = (tempVec.x * 0.5 + 0.5) * w;
        const sy = (-tempVec.y * 0.5 + 0.5) * h;

        const out = sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30;
        if (out) {
          el.classList.add('is-hidden');
          continue;
        }
        el.classList.remove('is-hidden');

        const dist = camera.position.distanceTo(info.anchorPos);
        const isPriority = poi.id === state.selectedId || poi.id === state.hoveredId;
        const inRoute = activeRoute && activeRoute.stops.indexOf(poi.id) >= 0;

        el.classList.toggle('is-active', poi.id === state.selectedId);
        el.classList.toggle('is-hovered', poi.id === state.hoveredId);
        el.classList.toggle('is-route-stop', Boolean(inRoute));
        el.classList.toggle('is-dimmed', Boolean(activeRoute && !inRoute && !isPriority));

        list.push({ el, sx, sy, dist, isPriority });
      }

      // 简易防重叠垂直微调（优先保护选中/悬停与近景标牌）
      list.sort((a, b) => (b.isPriority - a.isPriority) || (a.dist - b.dist));
      const placed = [];
      for (const item of list) {
        let px = item.sx;
        let py = item.sy;
        for (const p of placed) {
          const dx = Math.abs(px - p.x);
          const dy = Math.abs(py - p.y);
          if (dx < 84 && dy < 24) {
            py -= (26 - dy);
          }
        }
        placed.push({ x: px, y: py });
        item.el.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px) translate(-50%, -100%)`;
        item.el.style.zIndex = item.isPriority ? '12' : String(Math.max(1, 10 - Math.round(item.dist * 0.15)));
      }
    }

    function syncHighlights() {
      const targetId = state.selectedId || state.hoveredId;
      const ring = landmarkInfo.focusRing;
      if (targetId && landmarkInfo.poiObjects[targetId]) {
        const info = landmarkInfo.poiObjects[targetId];
        ring.position.set(info.focusCenter.x, Math.max(0.05, info.focusCenter.y + 0.06), info.focusCenter.z);
        ring.material.opacity = state.selectedId ? 0.85 : 0.45;
      } else {
        ring.material.opacity = 0;
      }
    }

    // ========== 射线拾取（点击/悬停 3D 微缩模型） ==========
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    function getHitPoiId(ev) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(landmarkInfo.hitTargets, false);
      if (hits.length > 0) {
        return hits[0].object.userData.poiId || null;
      }
      return null;
    }

    renderer.domElement.addEventListener('pointerdown', function (ev) {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    });

    renderer.domElement.addEventListener('pointermove', function (ev) {
      const hitId = getHitPoiId(ev);
      if (hitId !== state.hoveredId) {
        state.hoveredId = hitId;
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        syncHighlights();
      }
    });

    renderer.domElement.addEventListener('pointerup', function (ev) {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return; // 拖动视角不触发点击选中
      const hitId = getHitPoiId(ev);
      if (hitId) {
        api.selectPoi(hitId);
      }
    });

    // ========== 公开控制接口（供 HUD 与调试调用） ==========
    let hudCallbacks = {};
    const api = {
      state,
      scene,
      camera,
      controls,
      setCallbacks(cbs) { hudCallbacks = cbs || {}; },
      selectPoi(id, skipCamera) {
        const info = landmarkInfo.poiObjects[id];
        if (!info) return;
        state.selectedId = id;
        state.autoOrbit = false;
        controls.autoRotate = false;
        syncHighlights();
        if (!skipCamera) {
          const [cx, cy, cz] = info.poi.camOffset || [3, 3, 4];
          const [tx, ty, tz] = info.poi.targetOffset || [0, 0.5, 0];
          const target = new THREE.Vector3(info.focusCenter.x + tx, info.focusCenter.y + ty, info.focusCenter.z + tz);
          const pos = new THREE.Vector3(info.focusCenter.x + cx, info.focusCenter.y + cy, info.focusCenter.z + cz);
          flyCameraTo(pos, target, 1050);
        }
        if (hudCallbacks.onSelectPoi) hudCallbacks.onSelectPoi(info.poi);
      },
      clearSelection() {
        state.selectedId = null;
        syncHighlights();
        if (hudCallbacks.onSelectPoi) hudCallbacks.onSelectPoi(null);
      },
      resetView() {
        state.autoOrbit = false;
        controls.autoRotate = false;
        flyCameraTo(HOME_POS, HOME_TARGET, 1100);
        if (hudCallbacks.onOrbitChange) hudCallbacks.onOrbitChange(false);
      },
      setTimeMode(mode) {
        state.timeMode = mode;
        lightCtrl.applyPreset(mode);
      },
      setLabelsVisible(v) {
        state.showLabels = v;
        updatePins();
      },
      setContoursVisible(v) {
        state.showContours = v;
        terrainInfo.contourMesh.visible = v;
      },
      setAnimate(v) {
        state.animate = v;
      },
      setAutoOrbit(v) {
        state.autoOrbit = v;
        controls.autoRotate = v;
        if (v) camTween = null;
      },
      setActiveRoute(routeId) {
        state.activeRouteId = routeId || null;
        for (const [id, mesh] of Object.entries(envInfo.routeMeshes)) {
          mesh.visible = id === state.activeRouteId;
        }
        if (routeId) {
          const route = ns.ROUTES.find((r) => r.id === routeId);
          if (route && route.stops.length > 0) {
            // 调整镜头框住整条路线
            const box = new THREE.Box3();
            for (const sid of route.stops) {
              const obj = landmarkInfo.poiObjects[sid];
              if (obj) box.expandByPoint(obj.focusCenter);
            }
            const center = new THREE.Vector3();
            const size = new THREE.Vector3();
            box.getCenter(center);
            box.getSize(size);
            const span = Math.max(size.x, size.z, 4.5);
            const dist = span * 1.48;
            flyCameraTo(
              new THREE.Vector3(center.x - dist * 0.2, Math.max(7.2, dist * 0.82), center.z + dist * 0.92),
              new THREE.Vector3(center.x, 0.35, center.z),
              1150
            );
          }
        }
        if (hudCallbacks.onRouteChange) hudCallbacks.onRouteChange(state.activeRouteId);
      },
      // 便于自动化截图检查机位
      setCameraInstant(px, py, pz, tx, ty, tz) {
        camTween = null;
        camera.position.set(px, py, pz);
        controls.target.set(tx, ty, tz);
        controls.update();
        renderer.render(scene, camera);
        updatePins();
      }
    };
    ns.app = api;

    // 初始化 HUD
    if (typeof ns.initHUD === 'function') {
      ns.initHUD(api);
    }

    // 窗口自适应
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ========== 主渲染循环 ==========
    let simTime = 0;
    let lastNow = performance.now();

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;

      if (state.animate) {
        simTime += dt;
        terrainInfo.waterUniforms.uTime.value = simTime;
        envInfo.updateAnimated(simTime);
      }

      if (landmarkInfo.focusRing.material.opacity > 0.02) {
        const pulse = 1.0 + Math.sin(now * 0.004) * 0.08;
        landmarkInfo.focusRing.scale.set(pulse, 1, pulse);
      }

      if (camTween) {
        const u = Math.min(1, (now - camTween.startTime) / camTween.duration);
        const e = easeOutCubic(u);
        camera.position.lerpVectors(camTween.startPos, camTween.endPos, e);
        controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, e);
        if (u >= 1) camTween = null;
      }

      controls.update();
      renderer.render(scene, camera);
      updatePins();
    }

    setProgress(100, '完成');
    renderer.render(scene, camera);
    updatePins();

    setTimeout(function () {
      if (overlay) overlay.classList.add('is-done');
    }, 260);

    requestAnimationFrame(frame);
  };
})(window.XiamenDiorama);
