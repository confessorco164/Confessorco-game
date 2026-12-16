(() => {
  const root = document.querySelector('[data-ccps1]');
  if (!root) return;
  const viewer = root.querySelector('[data-ccps1-viewer]');
  const spin = root.querySelector('[data-ccps1-spin]');
  const canvas = root.querySelector('[data-ccps1-canvas]');
  const faceFront = spin && spin.querySelector('[data-ccps1-face="front"]');
  const faceBack = spin && spin.querySelector('[data-ccps1-face="back"]');
  const buy = root.querySelector('[data-ccps1-buy]');
  const hint = root.querySelector('[data-ccps1-hint]');
  const priceEl = root.querySelector('.ccps1-price');
  const bars = root.querySelectorAll('[data-ccps1-bar]');
  const sizeBtns = root.querySelectorAll('[data-ccps1-size]');
  const syncDesert = () => {
    if (!priceEl) return;
    const rootRect = root.getBoundingClientRect();
    const priceRect = priceEl.getBoundingClientRect();
    const dirtRatio = Number(getComputedStyle(root).getPropertyValue('--ccps1-dirt-ratio')) || 0.985;
    const seam = Math.max(120, priceRect.top - rootRect.top + priceRect.height * 0.15);
    const desertH = Math.max(seam, seam / dirtRatio);
    root.style.setProperty('--ccps1-desert-h', desertH + 'px');
    root.style.setProperty('--ccps1-under-top', seam + 'px');
  };
  syncDesert();
  window.addEventListener('resize', syncDesert, { passive: true });
  requestAnimationFrame(() => { syncDesert(); setTimeout(syncDesert, 250); setTimeout(syncDesert, 900); });
  const keys = ['strength', 'speed', 'skill', 'creativity'];
  const setBars = (btn) => {
    keys.forEach((k, i) => {
      if (!bars[i]) return;
      const pct = Number(btn.dataset[k]);
      bars[i].style.setProperty('--pct', Number.isFinite(pct) ? pct : 50);
    });
  };
  let yaw = 0;
  let drag = false;
  let lastX = 0;
  let intro = 0;
  let glView = null;
  let use3d = false;
  let loadToken = 0;
  let selectedChar = 'a';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apply = () => {
    if (use3d && glView) glView.setYaw(yaw);
    else if (spin) spin.style.transform = 'rotateY(' + yaw + 'deg)';
  };
  const setZoom = (on, opts) => {
    if (use3d && glView && glView.setZoom) glView.setZoom(on ? 1 : 0, opts);
  };
  const stopIntro = () => { if (intro) { cancelAnimationFrame(intro); intro = 0; } };
  const runIntro = () => {
    stopIntro();
    syncDesert();
    if (reduce) { yaw = 18; apply(); return; }
    const t0 = performance.now();
    yaw = 0;
    apply();
    const tick = (now) => {
      if (drag) { intro = 0; return; }
      const p = Math.min(1, (now - t0) / 2200);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      yaw = 360 * e;
      apply();
      intro = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    intro = requestAnimationFrame(tick);
  };
  const setFaces = (btn) => {
    if (faceFront) faceFront.src = btn.dataset.front || faceFront.src;
    if (faceBack) faceBack.src = btn.dataset.back || faceBack.src;
  };
  const enable3d = (on) => {
    use3d = !!on;
    if (viewer) viewer.classList.toggle('is-3d', use3d);
  };
  const loadGlb = (url) => {
    if (!glView || !url) return Promise.resolve(false);
    const token = ++loadToken;
    return glView.load(url).then(() => {
      if (token !== loadToken) return false;
      enable3d(true);
      apply();
      return true;
    }).catch(() => {
      if (token !== loadToken) return false;
      enable3d(false);
      return false;
    });
  };
  const setChar = (btn) => {
    root.querySelectorAll('[data-ccps1-pick]').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    selectedChar = btn.getAttribute('data-ccps1-pick') || 'a';
    const wantColor = selectedChar === 'b' ? 'white' : 'navy';
    root.querySelectorAll('[data-ccps1-color]').forEach((c) => {
      const on = c.getAttribute('data-ccps1-color') === wantColor;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    setBars(btn);
    setFaces(btn);
    if (glView) loadGlb(btn.dataset.glb).then(() => runIntro());
    else runIntro();
  };
  const setSize = (size) => {
    sizeBtns.forEach((b) => {
      const on = b.getAttribute('data-ccps1-size') === size;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  root.addEventListener('click', (e) => {
    const colorBtn = e.target.closest && e.target.closest('[data-ccps1-color]');
    if (colorBtn && root.contains(colorBtn)) {
      const slot = root.querySelector('[data-ccps1-pick="' + (colorBtn.getAttribute('data-ccps1-color') === 'white' ? 'b' : 'a') + '"]');
      if (slot) setChar(slot);
      return;
    }
    const sizeBtn = e.target.closest && e.target.closest('[data-ccps1-size]');
    if (sizeBtn && root.contains(sizeBtn)) {
      setSize(sizeBtn.getAttribute('data-ccps1-size'));
      return;
    }
    const pick = e.target.closest && e.target.closest('[data-ccps1-pick]');
    if (pick && root.contains(pick)) setChar(pick);
  });
  if (buy) buy.addEventListener('click', (e) => { e.preventDefault(); });
  root.querySelectorAll('a[href="#"]').forEach((a) => {
    a.addEventListener('click', (e) => e.preventDefault());
  });
  if (viewer) {
    const onDown = (e) => {
      if (e.button != null && e.button !== 0) return;
      drag = true;
      stopIntro();
      lastX = e.clientX;
      viewer.classList.add('is-drag');
      if (hint) hint.hidden = true;
      setZoom(true);
      if (viewer.setPointerCapture) viewer.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!drag) return;
      yaw += (e.clientX - lastX) * 0.55;
      lastX = e.clientX;
      apply();
    };
    const onUp = (e) => {
      if (!drag) return;
      drag = false;
      viewer.classList.remove('is-drag');
      setZoom(false);
      try { if (viewer.releasePointerCapture) viewer.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    viewer.addEventListener('pointerdown', onDown);
    viewer.addEventListener('pointermove', onMove);
    viewer.addEventListener('pointerup', onUp);
    viewer.addEventListener('pointercancel', onUp);
  }
  const boot3d = () => {
    if (!canvas || !window.CcPs1Viewer) { runIntro(); return; }
    try { glView = window.CcPs1Viewer.create(canvas); }
    catch (_) { enable3d(false); runIntro(); return; }
    const first = root.querySelector('[data-ccps1-pick].is-on') || root.querySelector('[data-ccps1-pick]');
    loadGlb(first && first.dataset.glb).then((ok) => {
      if (!ok) enable3d(false);
      runIntro();
    });
  };
  const jsUrl = root.getAttribute('data-ccps1-viewer-js');
  if (jsUrl && canvas) {
    const s = document.createElement('script');
    s.src = jsUrl;
    s.onload = boot3d;
    s.onerror = () => { enable3d(false); runIntro(); };
    document.head.appendChild(s);
  } else runIntro();
  const game = document.createElement('script');
  game.src = 'assets/cc-ps1-game.js?v=dccc5fc59f3f17c5';
  game.onload = () => { if (window.CcPs1Game) window.CcPs1Game.create(root); };
  document.body.appendChild(game);
})();
