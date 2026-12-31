window.XiamenDiorama = window.XiamenDiorama || {};

(function (ns) {
  ns.initHUD = function (app) {
    const panelSpots = document.getElementById('panel-spots');
    const panelRoutes = document.getElementById('panel-routes');
    const drawer = document.getElementById('guide-drawer');
    const btnDrawerToggle = document.getElementById('btn-drawer-toggle');

    const card = document.getElementById('exhibit-card');
    const btnCardClose = document.getElementById('btn-card-close');
    const btnPrev = document.getElementById('btn-prev-spot');
    const btnNext = document.getElementById('btn-next-spot');
    const btnFocus = document.getElementById('btn-focus-spot');

    const routeBanner = document.getElementById('route-banner');
    const routeBannerText = document.getElementById('route-banner-text');
    const btnClearRoute = document.getElementById('btn-clear-route');

    const btnLabels = document.getElementById('btn-labels');
    const btnContours = document.getElementById('btn-contours');
    const btnAnimate = document.getElementById('btn-animate');
    const btnOrbit = document.getElementById('btn-orbit');
    const btnReset = document.getElementById('btn-reset');

    // ========== 1. 渲染左侧片区景点目录 ==========
    const spotButtons = {};
    for (const zone of ns.ZONES) {
      const grp = document.createElement('div');
      grp.className = 'zone-group';
      const hd = document.createElement('div');
      hd.className = 'zone-heading';
      hd.textContent = zone.name;
      grp.appendChild(hd);

      const zonePois = ns.POIS.filter((p) => p.zone === zone.id);
      for (const poi of zonePois) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'spot-item';
        btn.dataset.zone = poi.zone;
        btn.dataset.id = poi.id;
        btn.innerHTML =
          '<span class="spot-item-num">' + poi.num + '</span>' +
          '<span class="spot-item-info">' +
            '<div class="spot-item-name">' + poi.name + '</div>' +
            '<div class="spot-item-cat">' + poi.category + '</div>' +
          '</span>';
        btn.addEventListener('click', function () {
          app.selectPoi(poi.id);
        });
        grp.appendChild(btn);
        spotButtons[poi.id] = btn;
      }
      panelSpots.appendChild(grp);
    }

    // ========== 2. 渲染左侧经典路线 ==========
    const routeCards = {};
    for (const route of ns.ROUTES) {
      const el = document.createElement('div');
      el.className = 'route-card';
      const stopNames = route.stops
        .map((id) => {
          const p = ns.POIS.find((x) => x.id === id);
          return p ? p.name.split(' · ')[0] : '';
        })
        .filter(Boolean)
        .join(' → ');

      el.innerHTML =
        '<div class="route-title-row">' +
          '<span class="route-name">' +
            '<span class="route-swatch" style="background:' + route.color + '"></span>' +
            route.name +
          '</span>' +
          '<span class="route-duration">' + route.duration + '</span>' +
        '</div>' +
        '<div class="route-desc">' + route.desc + '</div>' +
        '<div class="route-stops">' + stopNames + '</div>';

      el.addEventListener('click', function () {
        if (app.state.activeRouteId === route.id) {
          app.setActiveRoute(null);
        } else {
          app.setActiveRoute(route.id);
        }
      });
      panelRoutes.appendChild(el);
      routeCards[route.id] = el;
    }

    // Tab 切换
    document.querySelectorAll('.drawer-tab').forEach((tab) => {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.drawer-tab').forEach((t) => {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        const name = tab.dataset.tab;
        panelSpots.classList.toggle('is-active', name === 'spots');
        panelRoutes.classList.toggle('is-active', name === 'routes');
        drawer.classList.remove('is-collapsed');
      });
    });

    btnDrawerToggle.addEventListener('click', function () {
      drawer.classList.toggle('is-collapsed');
    });

    // ========== 3. 展签详情卡更新 ==========
    function renderCard(poi) {
      Object.values(spotButtons).forEach((b) => b.classList.remove('is-active'));
      if (!poi) {
        card.classList.add('is-hidden');
        return;
      }
      if (spotButtons[poi.id]) spotButtons[poi.id].classList.add('is-active');

      document.getElementById('card-num').textContent = poi.num;
      document.getElementById('card-zone').textContent = poi.zoneLabel;
      document.getElementById('card-category').textContent = poi.category;
      document.getElementById('card-title').textContent = poi.name;
      document.getElementById('card-en').textContent = poi.en;
      document.getElementById('card-ticket').textContent = poi.ticket;
      document.getElementById('card-hours').textContent = poi.hours;
      document.getElementById('card-location').textContent = poi.location;

      const tagsEl = document.getElementById('card-tags');
      tagsEl.innerHTML = '';
      (poi.tags || []).forEach((tg) => {
        const s = document.createElement('span');
        s.className = 'card-tag';
        s.textContent = tg;
        tagsEl.appendChild(s);
      });

      const hlEl = document.getElementById('card-highlights');
      hlEl.innerHTML = '';
      (poi.highlights || []).forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        hlEl.appendChild(li);
      });

      const tipEl = document.getElementById('card-tips');
      tipEl.innerHTML = '';
      (poi.tips || []).forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        tipEl.appendChild(li);
      });

      const foodWrap = document.getElementById('card-food-wrap');
      if (poi.food) {
        foodWrap.style.display = 'flex';
        document.getElementById('card-food').textContent = poi.food;
      } else {
        foodWrap.style.display = 'none';
      }

      card.classList.remove('is-hidden');
    }

    function stepPoi(delta) {
      const idx = ns.POIS.findIndex((p) => p.id === app.state.selectedId);
      const next = idx < 0 ? 0 : (idx + delta + ns.POIS.length) % ns.POIS.length;
      app.selectPoi(ns.POIS[next].id);
    }

    btnCardClose.addEventListener('click', () => app.clearSelection());
    btnPrev.addEventListener('click', () => stepPoi(-1));
    btnNext.addEventListener('click', () => stepPoi(1));
    btnFocus.addEventListener('click', () => {
      if (app.state.selectedId) app.selectPoi(app.state.selectedId);
    });

    // 路线条更新
    function renderRouteState(routeId) {
      Object.entries(routeCards).forEach(([id, el]) => {
        el.classList.toggle('is-active', id === routeId);
      });
      if (!routeId) {
        routeBanner.classList.add('is-hidden');
        return;
      }
      const route = ns.ROUTES.find((r) => r.id === routeId);
      if (route) {
        routeBannerText.textContent = '已点亮推荐路线：' + route.name + '（' + route.stops.length + ' 站 · ' + route.duration + '）';
        routeBanner.classList.remove('is-hidden');
      }
    }
    btnClearRoute.addEventListener('click', () => app.setActiveRoute(null));

    // ========== 4. 顶部光影与图层工具栏 ==========
    document.querySelectorAll('.lighting-group .ctrl-chip').forEach((btn) => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.lighting-group .ctrl-chip').forEach((b) => b.classList.toggle('is-active', b === btn));
        app.setTimeMode(btn.dataset.time);
      });
    });

    btnLabels.addEventListener('click', function () {
      const next = !app.state.showLabels;
      app.setLabelsVisible(next);
      btnLabels.classList.toggle('is-active', next);
    });

    btnContours.addEventListener('click', function () {
      const next = !app.state.showContours;
      app.setContoursVisible(next);
      btnContours.classList.toggle('is-active', next);
    });

    btnAnimate.addEventListener('click', function () {
      const next = !app.state.animate;
      app.setAnimate(next);
      btnAnimate.classList.toggle('is-active', next);
    });

    btnOrbit.addEventListener('click', function () {
      const next = !app.state.autoOrbit;
      app.setAutoOrbit(next);
      btnOrbit.classList.toggle('is-active', next);
    });

    btnReset.addEventListener('click', function () {
      app.resetView();
      btnOrbit.classList.remove('is-active');
    });

    app.setCallbacks({
      onSelectPoi: renderCard,
      onRouteChange: renderRouteState,
      onOrbitChange: (v) => btnOrbit.classList.toggle('is-active', Boolean(v))
    });

    // ========== 5. 键盘快捷键 ==========
    window.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        app.clearSelection();
      } else if (ev.key === 'r' || ev.key === 'R') {
        app.resetView();
        btnOrbit.classList.remove('is-active');
      } else if (ev.key === 'ArrowRight' && app.state.selectedId) {
        stepPoi(1);
      } else if (ev.key === 'ArrowLeft' && app.state.selectedId) {
        stepPoi(-1);
      }
    });
  };
})(window.XiamenDiorama);
