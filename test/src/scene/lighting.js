window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  // 博物馆展陈 × 东方四时光影预设
  const PRESETS = {
    dawn: {
      bgTop: '#dce6e5',
      bgBottom: '#efe7d8',
      fogColor: 0xe3e7e0,
      fogDensity: 0.0085,
      keyColor: 0xffe4c4,
      keyInt: 1.55,
      keyPos: [-16, 15, 11],
      hemiSky: 0xdcebf0,
      hemiGround: 0x7e8a7a,
      hemiInt: 0.78,
      rimColor: 0xfbe5cc,
      rimInt: 0.45,
      emissive: 0.55,
      exposure: 1.06,
      waterDeep: 0x2c6472,
      waterShallow: 0x88beb8,
      waterSun: 0xffe8c6,
      isNight: false
    },
    afternoon: {
      // 推荐默认：柔和暖色自然光，雕塑级阴影与展陈温润质感
      bgTop: '#eae1ce',
      bgBottom: '#d7cab1',
      fogColor: 0xe6dcc8,
      fogDensity: 0.006,
      keyColor: 0xffe6c2,
      keyInt: 2.05,
      keyPos: [18, 21, 14],
      hemiSky: 0xfff7e8,
      hemiGround: 0x6f745c,
      hemiInt: 0.74,
      rimColor: 0xb7d2d4,
      rimInt: 0.52,
      emissive: 0.28,
      exposure: 1.04,
      waterDeep: 0x255e6a,
      waterShallow: 0x74b2ab,
      waterSun: 0xffe2ae,
      isNight: false
    },
    sunset: {
      bgTop: '#cf9e7d',
      bgBottom: '#e8c49b',
      fogColor: 0xdfb28b,
      fogDensity: 0.008,
      keyColor: 0xffa65c,
      keyInt: 2.25,
      keyPos: [-22, 9.5, 12],
      hemiSky: 0xffd7b5,
      hemiGround: 0x5c4738,
      hemiInt: 0.62,
      rimColor: 0x7ea5b8,
      rimInt: 0.58,
      emissive: 1.15,
      exposure: 1.02,
      waterDeep: 0x224c5c,
      waterShallow: 0x6e9896,
      waterSun: 0xffb36c,
      isNight: false
    },
    night: {
      bgTop: '#16202a',
      bgBottom: '#232e38',
      fogColor: 0x1a2430,
      fogDensity: 0.0085,
      keyColor: 0x8fb0d4,
      keyInt: 0.92,
      keyPos: [-12, 18, 16],
      hemiSky: 0x455c78,
      hemiGround: 0x1b1a18,
      hemiInt: 0.52,
      rimColor: 0xe6b56d,
      rimInt: 0.38,
      emissive: 2.25,
      exposure: 1.1,
      waterDeep: 0x122634,
      waterShallow: 0x26525c,
      waterSun: 0xffd699,
      isNight: true
    }
  };

  ns.setupLighting = function (scene, renderer, mats, waterUniforms) {
    // 使用 RoomEnvironment 作为微弱柔光反射环境贴图，让黄铜、瓦片与玻璃幕墙呈现高级博物馆质感
    if (THREE.RoomEnvironment) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    }

    // 柔和雾化边界，营造东方山水宣纸空气透视
    scene.fog = new THREE.FogExp2(PRESETS.afternoon.fogColor, PRESETS.afternoon.fogDensity);

    // 主自然光（暖色柔和投影，紧凑视锥确保建筑底部与檐角投射锐利柔边阴影）
    const keyLight = new THREE.DirectionalLight(PRESETS.afternoon.keyColor, PRESETS.afternoon.keyInt);
    keyLight.position.set(...PRESETS.afternoon.keyPos);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 4096;
    keyLight.shadow.mapSize.height = 4096;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 68;
    const d = 19.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.normalBias = 0.042;
    scene.add(keyLight);

    // 天地漫反射（天青暖白 × 温润苔地反光）
    const hemiLight = new THREE.HemisphereLight(
      PRESETS.afternoon.hemiSky,
      PRESETS.afternoon.hemiGround,
      PRESETS.afternoon.hemiInt
    );
    scene.add(hemiLight);

    // 背面冷青轮廓辅光（勾勒屋脊、塔檐、双子塔帆形与海浪）
    const rimLight = new THREE.DirectionalLight(PRESETS.afternoon.rimColor, PRESETS.afternoon.rimInt);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);

    // 展台前下方微弱暖色补光（照亮胡桃木框与黄铜雕刻铭牌）
    const plaqueFill = new THREE.DirectionalLight(0xfff0d4, 0.28);
    plaqueFill.position.set(0, 4, 24);
    scene.add(plaqueFill);

    // 远景博物馆柔和背景渐变画布（替代死板纯色）
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = 256;
    bgCanvas.height = 256;
    const bgCtx = bgCanvas.getContext('2d');
    const bgTex = new THREE.CanvasTexture(bgCanvas);
    bgTex.encoding = THREE.sRGBEncoding;

    function paintBackdrop(topHex, botHex) {
      const g = bgCtx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, topHex);
      g.addColorStop(1, botHex);
      bgCtx.fillStyle = g;
      bgCtx.fillRect(0, 0, 256, 256);
      bgTex.needsUpdate = true;
    }
    paintBackdrop(PRESETS.afternoon.bgTop, PRESETS.afternoon.bgBottom);
    scene.background = bgTex;

    function applyPreset(name) {
      const p = PRESETS[name] || PRESETS.afternoon;
      paintBackdrop(p.bgTop, p.bgBottom);
      document.body.classList.toggle('theme-night', Boolean(p.isNight));

      scene.fog.color.setHex(p.fogColor);
      scene.fog.density = p.fogDensity;

      keyLight.color.setHex(p.keyColor);
      keyLight.intensity = p.keyInt;
      keyLight.position.set(...p.keyPos);

      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = p.hemiInt;

      rimLight.color.setHex(p.rimColor);
      rimLight.intensity = p.rimInt;

      renderer.toneMappingExposure = p.exposure;

      if (mats && mats.emissiveGroup) {
        for (const em of mats.emissiveGroup) {
          em.emissiveIntensity = p.emissive;
        }
      }

      if (waterUniforms) {
        waterUniforms.uDeepColor.value.setHex(p.waterDeep);
        waterUniforms.uShallowColor.value.setHex(p.waterShallow);
        waterUniforms.uSunColor.value.setHex(p.waterSun);
        waterUniforms.uSunDir.value.copy(keyLight.position).normalize();
      }
    }

    applyPreset('afternoon');

    return { applyPreset, keyLight, hemiLight, rimLight, PRESETS };
  };
})(window.XiamenDiorama);
