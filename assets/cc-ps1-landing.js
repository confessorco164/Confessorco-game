(() => {
  const root = document.querySelector('[data-ccps1]');
  if (!root) return;
  window.CcPs1SelectAudio = (function () {
    let ctx = null;
    let bgmBuf = null;
    let btnBuf = null;
    let bgmSrc = null;
    let bgmGain = null;
    let wantBgm = true;
    const bgmUrl = root.getAttribute('data-ccps1-select-bgm');
    const btnUrl = root.getAttribute('data-ccps1-ui-button');
    const ensure = () => {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try {
          if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch (_) {}
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      return ctx;
    };
    const load = (url) => {
      if (!url) return Promise.resolve(null);
      return fetch(url).then((res) => {
        if (!res.ok) throw new Error('audio');
        return res.arrayBuffer();
      }).then((raw) => {
        const c = ensure();
        if (!c) return null;
        return c.decodeAudioData(raw);
      });
    };
    const startBgm = () => {
      if (!wantBgm || bgmSrc || !bgmBuf || !ctx || ctx.state !== 'running') return;
      if (document.visibilityState === 'hidden') return;
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.20;
      bgmGain.connect(ctx.destination);
      bgmSrc = ctx.createBufferSource();
      bgmSrc.buffer = bgmBuf;
      bgmSrc.loop = true;
      bgmSrc.connect(bgmGain);
      bgmSrc.start(0);
    };
    const stopBgm = (fade) => {
      wantBgm = false;
      if (!bgmSrc || !ctx) return;
      const src = bgmSrc;
      const gain = bgmGain;
      bgmSrc = null;
      bgmGain = null;
      const now = ctx.currentTime;
      const dur = fade ? 0.55 : 0.02;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + dur);
      } catch (_) {}
      try { src.stop(now + dur + 0.02); } catch (_) {}
    };
    const unlock = () => {
      const c = ensure();
      if (!c) return;
      const go = () => { if (wantBgm) startBgm(); };
      if (c.state === 'running') go();
      else if (c.resume) c.resume().then(go).catch(() => {});
    };
    ensure();
    load(bgmUrl).then((buf) => { bgmBuf = buf; startBgm(); }).catch(() => {});
    load(btnUrl).then((buf) => { btnBuf = buf; }).catch(() => {});
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, unlock, { passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (!bgmSrc) return;
        const keep = wantBgm;
        stopBgm(false);
        wantBgm = keep;
      } else if (wantBgm) {
        unlock();
      }
    });
    return {
      stop: () => stopBgm(true),
      resume: () => {
        wantBgm = true;
        unlock();
      },
      click: () => {
        unlock();
        if (!btnBuf || !ctx || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = btnBuf;
        src.connect(ctx.destination);
        src.start(0);
      },
    };
  })();
  const viewer = root.querySelector('[data-ccps1-viewer]');
  const spin = root.querySelector('[data-ccps1-spin]');
  const canvas = root.querySelector('[data-ccps1-canvas]');
  const faceFront = spin.querySelector('[data-ccps1-face="front"]');
  const faceBack = spin.querySelector('[data-ccps1-face="back"]');
  const buy = root.querySelector('[data-ccps1-buy]');
  const hint = root.querySelector('[data-ccps1-hint]');
  const priceEl = root.querySelector('.ccps1-price');
  const bars = root.querySelectorAll('[data-ccps1-bar]');
  const earlyEl = root.querySelector('[data-ccps1-early]');
  const statusEl = root.querySelector('[data-ccps1-status]');
  const sizeBtns = root.querySelectorAll('[data-ccps1-size]');
  const syncDesert = () => {
    if (!priceEl) return;
    const rootRect = root.getBoundingClientRect();
    const priceRect = priceEl.getBoundingClientRect();
    // Align image dirt strip to the price baseline.
    const dirtRatio = Number(getComputedStyle(root).getPropertyValue('--ccps1-dirt-ratio')) || 0.985;
    const seam = Math.max(120, priceRect.top - rootRect.top + priceRect.height * 0.15);
    const desertH = Math.max(seam, seam / dirtRatio);
    root.style.setProperty('--ccps1-desert-h', desertH + 'px');
    root.style.setProperty('--ccps1-under-top', seam + 'px');
  };
  syncDesert();
  window.addEventListener('resize', syncDesert, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncDesert()).catch(() => {});
  }
  requestAnimationFrame(() => {
    syncDesert();
    setTimeout(syncDesert, 250);
    setTimeout(syncDesert, 900);
  });
  const keys = ['strength', 'speed', 'skill', 'creativity'];
  const setBars = (btn) => {
    keys.forEach((k, i) => {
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
  let selectedSize = 'S';
  let busy = false;
  const qs = new URLSearchParams(location.search);
  const yawLock = qs.has('ccps1_yaw') ? Number(qs.get('ccps1_yaw')) : null;
  const charLock = (qs.get('ccps1_char') || '').toLowerCase();
  const zoomLock = qs.get('ccps1_zoom') === '1' || qs.get('ccps1_zoom') === 'true';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parseMap = (raw) => {
    try { return JSON.parse(raw || '{}'); } catch (_) { return {}; }
  };
  const variantsA = parseMap(root.getAttribute('data-ccps1-variants-a'));
  const variantsB = parseMap(root.getAttribute('data-ccps1-variants-b'));

  const apply = () => {
    if (use3d && glView) glView.setYaw(yaw);
    else spin.style.transform = 'rotateY(' + yaw + 'deg)';
  };
  const setZoom = (on, opts) => {
    if (use3d && glView && glView.setZoom) glView.setZoom(on ? 1 : 0, opts);
  };
  const stopIntro = () => {
    if (intro) {
      cancelAnimationFrame(intro);
      intro = 0;
    }
  };
  const runIntro = () => {
    stopIntro();
    syncDesert();
    if (yawLock != null && !Number.isNaN(yawLock)) {
      yaw = yawLock;
      apply();
      setZoom(zoomLock, { instant: true });
      return;
    }
    if (reduce) {
      yaw = 0;
      apply();
      return;
    }
    const t0 = performance.now();
    const from = 0;
    const span = 360;
    yaw = 0;
    apply();
    const tick = (now) => {
      if (drag) {
        intro = 0;
        return;
      }
      const p = Math.min(1, (now - t0) / 2200);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      yaw = from + span * e;
      apply();
      intro = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    intro = requestAnimationFrame(tick);
  };
  const faceCache = {};
  const warmFace = (url) => {
    if (!url || faceCache[url]) return faceCache[url];
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (img.decode) img.decode().catch(() => {});
    faceCache[url] = img;
    return img;
  };
  root.querySelectorAll('[data-ccps1-pick]').forEach((btn) => {
    warmFace(btn.dataset.front);
    warmFace(btn.dataset.back);
    warmFace(btn.dataset.portrait);
  });
  const setFaces = (btn) => {
    const front = warmFace(btn.dataset.front);
    const back = warmFace(btn.dataset.back);
    if (front && faceFront.src !== front.src) faceFront.src = front.src;
    if (back && faceBack.src !== back.src) faceBack.src = back.src;
  };
  const enable3d = (on) => {
    use3d = !!on;
    viewer.classList.toggle('is-3d', use3d);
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
  const warmGlbs = () => {
    if (!glView || !glView.preload) return;
    root.querySelectorAll('[data-ccps1-pick]').forEach((btn) => {
      if (btn.dataset.glb) glView.preload(btn.dataset.glb).catch(() => {});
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
    stopIntro();
    if (glView) loadGlb(btn.dataset.glb);
    apply();
  };

  const setSize = (size) => {
    selectedSize = size;
    sizeBtns.forEach((b) => {
      const on = b.getAttribute('data-ccps1-size') === size;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  const variantIdForCart = () => {
    return (selectedChar === 'b' ? variantsB : variantsA)[selectedSize];
  };


  const goStraightToCheckout = () => {
    if (statusEl) statusEl.textContent = '';
  };

  root.addEventListener('click', (e) => {
    const colorBtn = e.target.closest('[data-ccps1-color]');
    if (colorBtn && root.contains(colorBtn)) {
      const slot = root.querySelector('[data-ccps1-pick="' + (colorBtn.getAttribute('data-ccps1-color') === 'white' ? 'b' : 'a') + '"]');
      if (slot && slot.getAttribute('data-ccps1-pick') !== selectedChar) {
        if (window.CcPs1SelectAudio) window.CcPs1SelectAudio.click();
        setChar(slot);
      }
      return;
    }
    const sizeBtn = e.target.closest('[data-ccps1-size]');
    if (sizeBtn && root.contains(sizeBtn)) {
      setSize(sizeBtn.getAttribute('data-ccps1-size'));
      return;
    }
    const btn = e.target.closest('[data-ccps1-pick]');
    if (!btn || !root.contains(btn)) return;
    if (window.CcPs1SelectAudio) window.CcPs1SelectAudio.click();
    setChar(btn);
  });

  if (buy) {
    buy.addEventListener('click', (e) => {
      e.preventDefault();
      goStraightToCheckout();
    });
  }

  const onDown = (e) => {
    if (e.button != null && e.button !== 0) return;
    drag = true;
    stopIntro();
    lastX = e.clientX;
    viewer.classList.add('is-drag');
    if (hint) hint.hidden = true;
    if (!zoomLock) setZoom(true);
    viewer.setPointerCapture?.(e.pointerId);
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
    if (!zoomLock) setZoom(false);
    try {
      viewer.releasePointerCapture?.(e.pointerId);
    } catch (_) {}
  };
  viewer.addEventListener('pointerdown', onDown);
  viewer.addEventListener('pointermove', onMove);
  viewer.addEventListener('pointerup', onUp);
  viewer.addEventListener('pointercancel', onUp);
  viewer.addEventListener('lostpointercapture', onUp);

  const boot3d = () => {
    if (charLock === 'a' || charLock === 'b') {
      const locked = root.querySelector('[data-ccps1-pick="' + charLock + '"]');
      if (locked) {
        root.querySelectorAll('[data-ccps1-pick]').forEach((b) => {
          const on = b === locked;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        setBars(locked);
        setFaces(locked);
      }
    }
    if (!canvas || !window.CcPs1Viewer) {
      runIntro();
      return;
    }
    try {
      glView = window.CcPs1Viewer.create(canvas);
    } catch (_) {
      enable3d(false);
      runIntro();
      return;
    }
    warmGlbs();
    const first = root.querySelector('[data-ccps1-pick].is-on') || root.querySelector('[data-ccps1-pick]');
    loadGlb(first && first.dataset.glb).then((ok) => {
      if (!ok) enable3d(false);
      runIntro();
      if (ok && zoomLock) setZoom(true, { instant: true });
    });
  };
  const jsUrl = root.getAttribute('data-ccps1-viewer-js');
  if (jsUrl && canvas) {
    const s = document.createElement('script');
    s.src = jsUrl;
    s.async = true;
    s.onload = boot3d;
    s.onerror = () => {
      enable3d(false);
      runIntro();
    };
    document.head.appendChild(s);
  } else {
    runIntro();
  }
  const gameJsUrl = root.getAttribute('data-ccps1-game-js');
  if (gameJsUrl) {
    const gs = document.createElement('script');
    gs.src = gameJsUrl;
    gs.async = true;
    gs.onload = () => { if (window.CcPs1Game) window.CcPs1Game.create(root); };
    document.head.appendChild(gs);
  }
})();
