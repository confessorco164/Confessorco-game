/* Confessor Co PS1 desert+jungle demo. Standalone static build. No Shopify, no APIs, no real discount codes. */
(() => {
  // ~2x prior scale (Excitebike-readable rider + world)
  const STAND_H = 120;
  // Treasure barrel + cactus props (relative to Mitch): barrel ~0.75×, cactus ~1.4×
  const BARREL_H = Math.round(STAND_H * 0.78); // ~94
  const BARREL_W = Math.round(BARREL_H * (125 / 94)); // match keyed v2 sprite aspect
  const CACTUS_H = Math.round(STAND_H * 1.48); // demo cactus, ~178
  const CACTUS_W = Math.round(CACTUS_H * (141 / 178)); // demo keyed sprite aspect
  const SAFETY_CLEAR = BARREL_W; // min gap between decor cactus and safety objects
  const CACTUS_SM_H = Math.round(CACTUS_H * 0.42);
  const CACTUS_SM_W = Math.round(CACTUS_W * 0.42);
  const DUCK_H = 64;
  const STAND_W = 72;
  // Pixel scorpion (keyed art): visual ~70px tall; hitbox is body+legs only
  const SCORPION_DRAW_W = 95;
  const SCORPION_DRAW_H = 70;
  const SCORPION_OX = 1;
  const SCORPION_OY = 31;
  const SCORPION_W = 94;
  const SCORPION_H = 38;
  // Jungle enemies (8-frame sheets)
  const CHEETAH_DRAW_W = 189;
  const CHEETAH_DRAW_H = 80;
  const CHEETAH_W = 108;
  const CHEETAH_H = 44;
  const FROG_DRAW_W = 78;
  const FROG_DRAW_H = 64;
  const FROG_W = 60;
  const FROG_H = 40;
  const FROG_PAUSE_MS = 1000;
  const LEVELS = [
    {
      id: 'desert',
      name: 'DESERT',
      sky: ['#2a1848', '#c45c28', '#e8a040'],
      ground: '#c47a3a',
      groundDark: '#8a4a22',
      accent: '#c99a28',
      gap: 300,
      tallChance: 0.28,
      moving: false,
      power: 'bike',
      boxes: [1600, 5200, 7800, 9800],
    },
    {
      id: 'jungle',
      name: 'JUNGLE',
      sky: ['#87c8c0', '#5aa888', '#2f6b4a'],
      ground: '#3d8a3a',
      groundDark: '#6a3a1c',
      accent: '#c9a028',
      gap: 300,
      tallChance: 0.28,
      moving: false,
      power: 'panther',
      boxes: [1600, 5200, 7800, 9800],
    },
    {
      id: 'cyber',
      name: 'CYBER CITY',
      sky: ['#0a0618', '#2b0a4a', '#00f0ff'],
      ground: '#1a1a28',
      accent: '#ff2bd6',
      gap: 250,
      tallChance: 0.42,
      moving: true,
      moveAmp: 40,
      double: true,
      power: 'skate',
      boxes: [1500, 4000, 7600, 11200, 14000],
    },
  ];

  const GRAV = 0.62;
  // v25: barely clear cloud top (~8-12px); clouds stay at v24 height (top 276)
  const JUMP = -19.15;
  const WALK_SPEED = 3.1;
  const RUN_SPEED = 4.55;
  const BIKE_SPEED = 6.1;
  const SKATE_SPEED = 5.5;
  const BIKE_JUMP = -19.15;
  const SKATE_JUMP = -19.15;
  const MAX_LIVES = 3;
  // v37: trim flat desert after the sky-ship so a fast coin run is ~50s / skip ~40-45s
  const LEVEL_LEN = 12800;
  const RUNWAY_X = LEVEL_LEN - 720;
  // Public demo desert (Confessorco-game df4fa4bf). Jungle still uses LEVEL_LEN.
  const DEMO_DESERT_LEN = 15000;
  const DEMO_DESERT_RUNWAY = DEMO_DESERT_LEN - 720;
  const DEMO_DESERT_GAP = 420;
  const DEMO_DESERT_TALL = 0.32;
  // v39: seamless desert→jungle blend + panther mount. City later.
  const DESERT_ONLY = false;
  const LAST_PLAYABLE_INDEX = 1; // jungle is the last live stage for now
  // ~1.4 screens of gradual desert→jungle (bg crossfade + sand→grass). Floor so
  // narrow phones still get a readable mix; wide layouts stretch with viewW.
  const WORLD_BLEND_SCREENS = 1.4;
  const WORLD_BLEND_W_MIN = 560;
  const PANTHER_MOUNT_MS = 340; // quicker than bike mount (~0.3-0.4s)
  // Each section gets its own 1:20. Desert starts at 1:20. Crossing the fade
  // into the jungle (and any later section) resets a fresh 1:20. A desert
  // death respawns at the desert start on a fresh 1:20.
  const LEVEL_TIME_MS = 80000;
  const MIN_HUMAN_LEVEL_MS = 32000;
  const INVULN_MS = 1400;
  const BIKE_HIT_INVULN_MS = 1000; // bike-lifesaver: ~1s i-frames after scorpion hit
  const PANTHER_HIT_INVULN_MS = 1000;
  const DUST_SETTLE_MS = 650; // 0.5-0.8s settle after release
  const RUN_HOLD_MS = 280;
  const DESERT_SEED = 6042;
  const JUMP_PEAK = Math.round((JUMP * JUMP) / (2 * GRAV)); // ~296 continuous; discrete ~286
  const BIKE_JUMP_PEAK = Math.round((BIKE_JUMP * BIKE_JUMP) / (2 * GRAV)); // same barely-clear target
  // Mesa step ≈ Mitch head height + bike clearance so upper-tier scorpions sit above him
  const MESA_TIER_H = STAND_H + 18; // ~138
  // v24: cloud BOTTOM sits 2× idle stand height above the supporting surface (ground or mesa top)
  const CLOUD_H = 36;
  const CLOUD_W = 72;
  const CLOUD_BOB = 4.5;
  const CLOUD_UNDER_CLEARANCE = 2 * STAND_H; // walk under freely (one full body of air)
  const CLOUD_TOP_OFFSET = CLOUD_UNDER_CLEARANCE + CLOUD_H; // ~276 to cloud top
  // Vertical cam unlock line: painted desert mountain crest (~9% from top of playfield).
  // camsY stays hard-locked at 0 while the head is below this line  -  cloud stands and
  // cloud/rock/barrel jumps do not scroll until the head reaches the mountain ridge.
  const CAM_MOUNTAIN_HEAD_FRAC = 0.09;
  // v35 first-mesa sky ship (owner keyed art)  -  deck ~8 character heights up
  const SHIP_BOB_AMP = 7;
  const SHIP_BOB_SPEED = 1.15; // rad/sec
  const CLOUD_SHIP_PHASE = Math.PI / 2; // leftover flank-cloud phase (hull band uses ship bob)
  const SHIP_DECK_CHARS = 8; // deck above first-mountain top surface
  const LADDER_CHAR_MIN = 7.6;
  const LADDER_CHAR_MAX = 8.4;
  // Legacy mid-gap pink clouds (disabled on sky-ship; hull cloud band replaces them)
  const SHIP_CLOUD_CHARS = 3.5;
  const SHIP_TARGET_W = 1100; // ~2.8× phone width  -  deck arrival is cropped
  const SHIP_ART_W = 1904;
  const SHIP_ART_H = 712;
  // Walkable deck = railing-post base / top edge of hull planks (not boom/sail)
  const SHIP_ART_DECK_Y = 438;
  // Raised stern cabin roof (walkable) + right-facing step wall
  const SHIP_ART_STERN_DECK_Y = 300;
  const SHIP_ART_STERN_STEP_X = 470;
  const SHIP_ART_STERN_COIN_X = 310; // mid cabin, past left wall, before step
  // Skull-sail ladder hang (sprite ladder erased; game draws ladder in front of hull)
  const SHIP_ART_LADDER_CX = 955;
  const SHIP_ART_LADDER_W = 72;
  const LADDER_SWAY_AMP = 5; // px at bottom of full ladder
  const LADDER_SWAY_SPEED = 1.7;
  const COIN_H = Math.round(STAND_H * 0.5); // ~60px
  const PICKUP_GLOW_MS = 5500; // ~5s glow, faded by ~5.5s
  const PICKUP_GLOW_FADE_MS = 800;
  const TOKEN_TOTAL = 3; // one 5% token per stylized stage (desert is stage 1)
  const climbSheetVersion = 'v61-jungle-dismount';
  // Source row where the neon city's metal platform meets the sky.
  const CITY_PLAT_Y = 672;
  // TEMPORARY DEMO. Set false, or delete this flag and the demoSkip block, to remove Skip to Jungle.
  const DEMO_SKIP_TO_JUNGLE = false;
  // Foot jump: INSTANT liftoff on press (no ground wind-up). Sheet frames while rising.
  const JUMP_LAND_MS = 110; // hold landing frame 7, then walk/idle
  const JUMP_BUFFER_MS = 100; // press slightly early still jumps on land
  const COYOTE_MS = 80; // jump shortly after walking off an edge
  // Walk cadence locked to travel distance so feet don't slide (both walk + run)
  const WALK_PX_PER_FRAME = 11; // ~8-frame cycle covers ~88px at any speed
  const WALK_STOP_MS = 70; // brief plant-frame hold when releasing move (idle handoff)
  const MOUNT_MS = 420; // 3 equal mount frames (~140ms each), stop → 1 → 2 → 3 → ride

function makeDesertRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function el(tag, attrs) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'className') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (v != null) n.setAttribute(k, v);
    });
    return n;
  }

  function create(root) {
    if (!root || root._ccGame) return root && root._ccGame;
    const apiBase = ''; // DEMO: fully static, no network rewards
    const fetch = (..._args) => Promise.reject(new Error('DEMO: network disabled'));
    const demoNoNetwork = (..._args) => Promise.reject(new Error('DEMO: network disabled'));

    const desertBgUrl =
      root.getAttribute('data-ccps1-desert-bg') ||
      (root.querySelector('.ccps1-desert') &&
        getComputedStyle(root.querySelector('.ccps1-desert'))
          .getPropertyValue('--ccps1-desert-url')
          .replace(/^url\(["']?/, '')
          .replace(/["']?\)$/, '')) ||
      '';
    let offerPercent = 15;
    const demoPlayLabel = (root.getAttribute('data-ccps1-game-label') || 'PLAY DEMO').trim() || 'PLAY DEMO';
    const isStaticDemo = !apiBase;
    let playLabel = isStaticDemo ? demoPlayLabel : `PLAY FOR ${offerPercent}% OFF`;

    // Single glowing PLAY CTA (top-right). Always rebuild so reinject/hot-reload
    // cannot leave a second button or stack duplicate click handlers.
    root.querySelectorAll('.ccps1-prompts, .ccps1-play').forEach((n) => n.remove());
    const btn = el('button', {
      type: 'button',
      className: 'ccps1-play',
      'aria-label': playLabel,
      text: playLabel,
    });
    const top = root.querySelector('.ccps1-top');
    if (top) top.appendChild(btn);
    else root.appendChild(btn);

    // Drop any leftover game overlays from a prior inject before building a new one.
    document.querySelectorAll('.ccps1-game').forEach((n) => n.remove());

    const overlay = el('div', {
      className: 'ccps1-game',
      hidden: 'hidden',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Play demo',
    });
    overlay.innerHTML = `
      <div class="ccps1-game__shell">
        <div class="ccps1-game__bar">
          <canvas class="ccps1-game__hud" data-ccg-hud width="390" height="56" aria-hidden="true"></canvas>
          <span class="ccps1-game__hud-sr" data-ccg-level>DESERT</span>
          <span class="ccps1-game__hud-sr" data-ccg-clock>TIME 1:20</span>
          <span class="ccps1-game__hud-sr" data-ccg-power>FOOT</span>
          <span class="ccps1-game__hud-sr" data-ccg-token>% TOKENS 0/3</span>
          <span class="ccps1-game__hud-sr" data-ccg-lives>LIVES 3/3</span>
          <button type="button" class="ccps1-game__close" data-ccg-close aria-label="Close game">X</button>
        </div>
        <div class="ccps1-game__screen">
          <canvas class="ccps1-game__canvas" data-ccg-canvas width="390" height="220"></canvas>
          <div class="ccps1-game__hint" data-ccg-hint hidden>
            <strong>CONTROLS</strong>
            <span>←→ MOVE · ↑ CLIMB</span>
            <span>A JUMP</span>
          </div>
          <div class="ccps1-game__banner" data-ccg-banner hidden>
            <p class="ccps1-game__banner-text" data-ccg-banner-text></p>
            <p class="ccps1-game__banner-hint" data-ccg-banner-hint>TAP TO SKIP</p>
          </div>
        </div>
        <div class="ccps1-game__pad" data-ccg-pad>
          <div class="ccps1-game__dpad" role="group" aria-label="D-pad">
            <button type="button" class="ccps1-game__dpad-up" data-ccg-up aria-label="Up / climb">▲</button>
            <button type="button" class="ccps1-game__dpad-left" data-ccg-left aria-label="Move left">◀</button>
            <button type="button" class="ccps1-game__dpad-center" tabindex="-1" aria-hidden="true"></button>
            <button type="button" class="ccps1-game__dpad-right" data-ccg-right aria-label="Move right">▶</button>
            <button type="button" class="ccps1-game__dpad-down" data-ccg-down aria-label="Down">▼</button>
          </div>
          <div class="ccps1-game__actions-pad" role="group" aria-label="Action buttons">
            <button type="button" class="ccps1-game__b" data-ccg-action aria-label="Unused" tabindex="-1">B</button>
            <button type="button" class="ccps1-game__a" data-ccg-jump aria-label="Jump">A</button>
          </div>
        </div>
        <div class="ccps1-game__brand" aria-hidden="true">CONFESSOR · PLAY</div>
      </div>
      <div class="ccps1-game__intro" data-ccg-intro hidden>
        <p class="ccps1-game__intro-kicker" data-ccg-intro-beat>BEAT THE LEVEL. WIN 15% OFF.</p>
        <p data-ccg-intro-tries>YOU HAVE 3 TRIES</p>
        <p class="ccps1-game__intro-ctrl">←→ MOVE · ↑ CLIMB · A JUMP · ▼ DISMOUNT BIKE</p>
        <p class="ccps1-game__intro-lock" aria-label="Locked code">
          <span class="ccps1-game__lock-ico" aria-hidden="true"></span>
          <span data-ccg-intro-code>????-????</span>
        </p>
        <button type="button" class="ccps1-game__start-btn" data-ccg-start>START</button>
      </div>
      <div class="ccps1-game__panel" data-ccg-panel hidden>
        <h2 data-ccg-title></h2>
        <p data-ccg-msg></p>
        <p class="ccps1-game__code" data-ccg-code hidden></p>
        <p class="ccps1-game__timer" data-ccg-expire hidden></p>
        <div class="ccps1-game__actions">
          <a class="ccps1-game__cta" data-ccg-apply hidden href="#">APPLY CODE TO CART</a>
          <button type="button" data-ccg-retry>TRY AGAIN</button>
          <button type="button" data-ccg-done>CLOSE</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Full-bleed playfield: canvas fills all space above a compact controls pad
    // (no empty purple strip between dirt and D-pad). Injected so draft/preview
    // always get the latest layout CSS.
    {
      let layoutCss = document.getElementById('ccps1-game-layout-css');
      if (!layoutCss) {
        layoutCss = document.createElement('style');
        layoutCss.id = 'ccps1-game-layout-css';
        document.head.appendChild(layoutCss);
      }
      layoutCss.textContent = `
.ccps1-game{position:fixed!important;inset:0!important;z-index:9999!important;background:#0e1016!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;padding:env(safe-area-inset-top,0) 0 0!important;box-sizing:border-box!important;user-select:none!important;-webkit-user-select:none!important;-webkit-touch-callout:none!important;touch-action:none!important}
.ccps1-game__shell{width:100%!important;max-width:100%!important;height:100%!important;max-height:100%!important;display:flex!important;flex-direction:column!important;background:#1a1e28!important;border:none!important;border-radius:0!important;box-shadow:none!important;overflow:hidden!important;user-select:none!important;-webkit-user-select:none!important;-webkit-touch-callout:none!important;touch-action:none!important}
.ccps1-game__bar{position:relative!important;padding:.2rem .55rem .28rem!important;font-size:.34rem!important;flex:0 0 auto!important;background:#0c1018!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;gap:0!important;flex-wrap:nowrap!important;min-height:52px!important;box-sizing:border-box!important;border-bottom:2px solid #000!important}
.ccps1-game__hud{display:block!important;width:100%!important;height:48px!important;max-width:none!important;image-rendering:pixelated!important;image-rendering:crisp-edges!important;-ms-interpolation-mode:nearest-neighbor!important;flex:1 1 auto!important}
.ccps1-game__hud-sr{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.ccps1-game__close{position:absolute!important;top:4px!important;right:6px!important;z-index:2!important;width:28px!important;height:28px!important;min-width:28px!important;min-height:28px!important;padding:0!important;font-size:.55rem!important;line-height:1!important}
.ccps1-game__screen{position:relative!important;margin:0!important;padding:0!important;background:#2a1848!important;border:none!important;border-radius:0!important;box-shadow:none!important;display:block!important;flex:1 1 auto!important;width:100%!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:hidden!important}
.ccps1-game__canvas{width:100%!important;height:100%!important;max-width:none!important;display:block!important;border-radius:0!important;position:absolute!important;inset:0!important;touch-action:none!important;-webkit-user-select:none!important;user-select:none!important}
.ccps1-game__banner{position:absolute!important;inset:0!important;z-index:8!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;pointer-events:auto!important;background:rgba(6,8,14,0.62)!important;cursor:pointer!important;padding:0.6rem!important;box-sizing:border-box!important}
.ccps1-game__banner[hidden]{display:none!important}
.ccps1-game__banner-text{margin:0!important;padding:0 .35rem!important;max-width:96%!important;color:#ffd34d!important;font-family:"Press Start 2P",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace!important;font-weight:400!important;font-size:clamp(1.55rem,9.5vw,3.35rem)!important;line-height:1.25!important;letter-spacing:.04em!important;text-align:center!important;text-transform:uppercase!important;text-shadow:-4px 0 0 #000,4px 0 0 #000,0 -4px 0 #000,0 4px 0 #000,-3px -3px 0 #000,3px -3px 0 #000,-3px 3px 0 #000,3px 3px 0 #000,0 6px 0 #000,0 0 22px rgba(0,0,0,0.85)!important;transform:scale(1)!important;opacity:1!important}
.ccps1-game__banner.is-in .ccps1-game__banner-text{animation:ccps1BannerPop .28s cubic-bezier(.2,1.4,.4,1) both!important}
.ccps1-game__banner-hint{margin:.85rem 0 0!important;color:rgba(255,255,255,0.62)!important;font-family:"Press Start 2P",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace!important;font-size:clamp(.42rem,2.2vw,.62rem)!important;line-height:1.3!important;letter-spacing:.12em!important;text-shadow:0 2px 0 #000,2px 0 0 #000,-2px 0 0 #000!important}
@keyframes ccps1BannerPop{0%{transform:scale(.72);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){
  .ccps1-game__banner.is-in .ccps1-game__banner-text{animation:none!important;transform:scale(1)!important;opacity:1!important}
}
.ccps1-game__pad{width:100%!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:.35rem!important;padding:.45rem .55rem calc(max(env(safe-area-inset-bottom,0px),0px) + 70px) .55rem!important;box-sizing:border-box!important;background:linear-gradient(180deg,#1e2430 0%,#181c26 100%)!important;flex:0 0 auto!important;min-height:0!important;touch-action:manipulation!important;-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}
.ccps1-game__dpad{display:grid!important;grid-template-columns:42px 42px 42px!important;grid-template-rows:42px 42px 42px!important;width:126px!important;height:126px!important;gap:0!important;flex-shrink:0!important}
.ccps1-game__pad button{min-height:42px!important;min-width:42px!important;border:2px solid #0a0c10!important;touch-action:manipulation!important;-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}
.ccps1-game__a,.ccps1-game__b{width:54px!important;height:54px!important;font-size:.7rem!important;box-shadow:0 3px 0 #0a0c10!important}
.ccps1-game__b{width:48px!important;height:48px!important;margin-bottom:.45rem!important}
.ccps1-game__brand{font-size:.28rem!important;padding:.06rem .4rem .45rem!important;flex:0 0 auto!important;-webkit-user-select:none!important;user-select:none!important}
@media (min-width:768px){
  .ccps1-game__dpad{grid-template-columns:48px 48px 48px!important;grid-template-rows:48px 48px 48px!important;width:144px!important;height:144px!important}
  .ccps1-game__pad button{min-height:48px!important;min-width:48px!important}
  .ccps1-game__a,.ccps1-game__b{width:64px!important;height:64px!important}
  .ccps1-game__b{width:56px!important;height:56px!important}
}
@media (orientation:landscape) and (max-height:500px){
  .ccps1-game__shell{flex-direction:row!important;flex-wrap:wrap!important}
  .ccps1-game__bar{width:100%!important;min-height:44px!important;padding:.12rem .5rem .18rem!important}
  .ccps1-game__hud{height:40px!important}
  .ccps1-game__screen{flex:1 1 62%!important;min-height:0!important;height:auto!important;max-height:none!important}
  .ccps1-game__pad{flex:0 0 auto!important;width:38%!important;min-height:0!important;padding:.3rem .45rem calc(max(env(safe-area-inset-bottom,0px),0px) + 24px)!important;align-self:stretch!important}
}
@media (min-width:768px) and (orientation:portrait), (min-width:900px){
  .ccps1-game__pad{padding:.4rem .55rem calc(max(env(safe-area-inset-bottom,0px),0px) + 28px) .55rem!important}
}
.ccps1-game__panel [data-ccg-msg].is-small{font-family:"Press Start 2P",ui-monospace,monospace!important;font-size:.4rem!important;line-height:1.45!important;margin:.4rem 0 .15rem!important;}
.ccps1-game__code{user-select:text!important;-webkit-user-select:text!important;}
.ccps1-game__back{font-family:"Press Start 2P",ui-monospace,monospace!important;font-size:.4rem!important;line-height:1.45!important;padding:.55rem .45rem!important;margin-top:.35rem!important;cursor:pointer!important;background:#ffd34d!important;color:#1a1208!important;border:3px solid #1a1208!important;}
`;
    }

    const canvas = overlay.querySelector('[data-ccg-canvas]');
    const ctx = canvas.getContext('2d');
    const hudCanvas = overlay.querySelector('[data-ccg-hud]');
    const hudCtx = hudCanvas ? hudCanvas.getContext('2d') : null;
    const panel = overlay.querySelector('[data-ccg-panel]');
    const clockEl = overlay.querySelector('[data-ccg-clock]');
    const powerEl = overlay.querySelector('[data-ccg-power]');
    const tokenEl = overlay.querySelector('[data-ccg-token]');
    const livesEl = overlay.querySelector('[data-ccg-lives]');

    const state = {
      open: false,
      running: false,
      levelIndex: 0,
      lives: MAX_LIVES,
      player: null,
      camsX: 0,
      camsY: 0,
      // Mario-style vertical cam: tracks landed surface height, not jump arc
      camFloorY: 0,
      hazards: [],
      solids: [],
      scorpions: [],
      cheetahs: [],
      frogs: [],
      props: [],
      overheads: [],
      climbs: [],
      boxes: [],
      pickups: [],
      skyShip: null,
      deckCoin: null,
      stageFx: null,
      tokenGot: false,
      tokensGot: 0,
      jungleTokenGot: false,
      jungleLifeGranted: false,
      enteredJungle: false,
      blend: null,
      jungleOrigin: 0,
      sectionOrigin: 0,
      sectionLen: LEVEL_LEN,
      livesPulseUntil: 0,
      pickupGlowUntil: 0,
      runway: null,
      finish: null,
      plane: null,
      cutscene: null,
      hintUntil: 0,
      groundY: 0,
      keys: { left: false, right: false, up: false, down: false, jump: false, action: false },
      jumpLatch: false,
      jumpBufferUntil: 0, // early-press buffer (JUMP_BUFFER_MS)
      lastGroundedAt: 0, // coyote timer anchor
      holdMoveSince: 0,
      inputs: [],
      startedAt: 0,
      levelStartedAt: 0,
      levelTimes: [],
      session: null,
      sideA: null,
      sideB: null,
      walkSheet: null,
      idleSprite: null,
      jumpSheet: null,
      mountSheet: null,
      climbSheet: null,
      bikeSprite: null,
      bikeDustSheet: null,
      desertBg: null,
      jungleBg: null,
      jungleGround: null,
      cityPeek: null,
      cityCut: 0,
      cheetahSheet: null,
      frogSheet: null,
      treasureSprite: null,
      stoneHeadSprite: null,
      pantherSprite: null,
      pantherMountSheet: null,
      pantherMountSheetNavy: null,
      pantherWalkSheet: null,
      pantherWalkSheetNavy: null,
      pantherJumpSheet: null,
      pantherJumpSheetNavy: null,
      fossils: [],
      char: 'a',
      power: null,
      mount: null,
      pendingBike: false,
      pendingPanther: false,
      usedPowers: [],
      jumpAnim: null, // { t, landedT, started, frame, launched }
      invulnUntil: 0,
      // Bike dust: 'off' | 'kick' | 'hold' | 'settle'
      bikeDust: { phase: 'off', t: 0, frame: 0 },
      raf: 0,
      countdownId: null,
      lastTs: 0,
      percentOff: 15,
      round: 1,
      canReplay: false,
      alreadyWon: false,
      intro: true,
      animT: 0, // kept for debug poses; walk cadence uses animDist
      animDist: 0, // distance-tied walk frame accumulator (px)
      walkStopT: 0, // >0 while holding plant frame after releasing move
      walkStopFrame: 0,
      facing: 1,
      debugFreezePlayer: false,
      death: null,
      banner: null,
      bannerResolve: null,
    };

    function setOffer(pct, label) {
      offerPercent = Math.max(5, Number(pct) || 15);
      state.percentOff = offerPercent;
      if (isStaticDemo) {
        playLabel = demoPlayLabel;
      } else {
        playLabel = label || `PLAY FOR ${offerPercent}% OFF`;
      }
      btn.textContent = playLabel;
      btn.setAttribute('aria-label', playLabel);
      const beat = overlay.querySelector('[data-ccg-intro-beat]');
      if (beat) {
        beat.textContent = isStaticDemo
          ? 'BEAT THE LEVEL. DEMO MODE.'
          : `BEAT THE LEVEL. WIN ${offerPercent}% OFF.`;
      }
    }

    function applyServerOffer(data) {
      if (!data || typeof data !== 'object') return;
      if (typeof data.round === 'number') state.round = data.round;
      if (typeof data.percentOff === 'number') setOffer(data.percentOff, data.playLabel);
      else if (data.playLabel) setOffer(offerPercent, data.playLabel);
      if (typeof data.triesLeft === 'number') {
        state.lives = data.triesLeft > 0 ? data.triesLeft : 0;
        updateHud();
      }
      state.canReplay = !!data.canReplay;
      state.alreadyWon = !!data.won;
      const triesEl = overlay.querySelector('[data-ccg-intro-tries]');
      if (triesEl) {
        const n = typeof data.triesLeft === 'number' ? data.triesLeft : MAX_LIVES;
        triesEl.textContent = n > 0 ? `YOU HAVE ${n} TRIES` : 'NO TRIES LEFT';
      }
    }

    async function refreshOffer() {
      if (!apiBase) {
        setOffer(offerPercent, demoPlayLabel);
        return;
      }
      try {
        const res = await demoNoNetwork(apiBase + '/status', { credentials: 'include' });
        applyServerOffer(await res.json());
      } catch (_) {
        setOffer(15);
      }
    }

    // Choose Your Character: pick "a" = navy shirt → dark sprites; "b" = white shirt → white sprites.
    const CHAR_PICK_KEY = 'ccps1-char-pick';

    function persistCharPick(pick) {
      const p = pick === 'b' ? 'b' : 'a';
      try {
        sessionStorage.setItem(CHAR_PICK_KEY, p);
      } catch (_) {}
      return p;
    }

    function selectedChar() {
      const fromDom = root.querySelector('.ccps1-slot.is-on')?.getAttribute('data-ccps1-pick');
      if (fromDom === 'a' || fromDom === 'b') return persistCharPick(fromDom);
      try {
        const stored = sessionStorage.getItem(CHAR_PICK_KEY);
        if (stored === 'a' || stored === 'b') return stored;
      } catch (_) {}
      return 'a';
    }

    function bindCharPickPersistence() {
      if (root._ccps1PickBound) return;
      root._ccps1PickBound = true;
      root.addEventListener(
        'click',
        (ev) => {
          const slot = ev.target && ev.target.closest ? ev.target.closest('.ccps1-slot[data-ccps1-pick]') : null;
          if (!slot) return;
          const pick = slot.getAttribute('data-ccps1-pick');
          if (pick === 'a' || pick === 'b') {
            persistCharPick(pick);
            state.char = pick;
            applyCharSheets();
          }
        },
        true
      );
    }

    function themeAssetUrl(fileName) {
      const key = fileName.replace(/\.[^.]+$/, '').replace(/^cc-ps1-/, '');
      const isNavy = fileName.indexOf('navy') >= 0;
      const base = fileName.replace(/\.(webp|png)$/i, '');
      // Player sheets only — cheetah-walk / frog-jump / panther-* must not hit these fallbacks
      // (static demo index.html sets data-ccps1-walk-sheet etc.; Shopify root does not).
      const isPlayerWalk =
        base === 'cc-ps1-walk-sheet' || base === 'cc-ps1-walk-sheet-navy';
      const isPlayerIdle = base === 'cc-ps1-idle' || base === 'cc-ps1-idle-navy';
      const isPlayerJump =
        base === 'cc-ps1-jump-sheet' || base === 'cc-ps1-jump-sheet-navy';
      const isPlayerMount =
        base === 'cc-ps1-mount-sheet' || base === 'cc-ps1-mount-sheet-navy';
      const isPlayerClimb =
        base === 'cc-ps1-climb-sheet' || base === 'cc-ps1-climb-sheet-navy';
      // Exact attr first. Generic walk/idle/jump/mount fallbacks are white-only  - 
      // never let them redirect *-navy.webp lookups to the white sheets.
      const attr =
        root.getAttribute(`data-ccps1-${key}`) ||
        root.getAttribute(`data-ccps1-${fileName}`) ||
        (!isNavy && isPlayerWalk
          ? root.getAttribute('data-ccps1-walk') || root.getAttribute('data-ccps1-walk-sheet')
          : null) ||
        (!isNavy && isPlayerIdle ? root.getAttribute('data-ccps1-idle') : null) ||
        (!isNavy && isPlayerJump
          ? root.getAttribute('data-ccps1-jump') || root.getAttribute('data-ccps1-jump-sheet')
          : null) ||
        (!isNavy && isPlayerMount ? root.getAttribute('data-ccps1-mount') : null) ||
        (!isNavy && isPlayerClimb
          ? root.getAttribute('data-ccps1-climb') || root.getAttribute('data-ccps1-climb-sheet')
          : null) ||
        (fileName.indexOf('bike-dust') >= 0
          ? root.getAttribute('data-ccps1-bike-dust')
          : null) ||
        (fileName.indexOf('bike') >= 0 && fileName.indexOf('dust') < 0
          ? root.getAttribute('data-ccps1-bike')
          : null);
      if (attr) return attr;
      const scripts = document.querySelectorAll('script[src*="cc-ps1-game"]');
      for (const s of scripts) {
        if (!s.src) continue;
        return s.src.replace(/cc-ps1-game[^/?#]*/, fileName);
      }
      return '';
    }

    function loadThemeImage(fileWebp, filePng) {
      const img = new Image();
      img.decoding = 'async';
      const src = themeAssetUrl(fileWebp) || themeAssetUrl(filePng) || '';
      // data: URLs break when crossOrigin is set; only need it for CDN assets
      if (src && src.indexOf('data:') !== 0) img.crossOrigin = 'anonymous';
      img.src = src;
      return img;
    }

    /** Point active draw atlases at navy (a) or white (b) sheet set. */
    function applyCharSheets() {
      const navy = state.char !== 'b';
      const pack = navy ? state.sheetsNavy : state.sheetsWhite;
      if (!pack) return;
      state.walkSheet = pack.walk;
      state.idleSprite = pack.idle;
      state.jumpSheet = pack.jump;
      state.mountSheet = pack.mount;
      state.climbSheet = pack.climb || null;
    }

    function loadSprites() {
      bindCharPickPersistence();
      const loadSide = (sel, fallbackAsset) => {
        const b = root.querySelector(sel);
        const img = new Image();
        img.decoding = 'async';
        img.crossOrigin = 'anonymous';
        const raw =
          b?.getAttribute('data-side') ||
          b?.getAttribute('data-portrait') ||
          b?.querySelector('img')?.src ||
          '';
        img.src = raw || root.getAttribute(fallbackAsset) || '';
        img.onload = () => {
          state._charSheets = null;
        };
        return img;
      };
      state.sideA = loadSide('[data-ccps1-pick="a"]', 'data-ccps1-side-a');
      state.sideB = loadSide('[data-ccps1-pick="b"]', 'data-ccps1-side-b');
      // White sheets (pick "b")  -  unchanged v19 assets
      if (!state.sheetsWhite) {
        state.sheetsWhite = {
          walk: loadThemeImage('cc-ps1-walk-sheet.webp', 'cc-ps1-walk-sheet.png'),
          idle: loadThemeImage('cc-ps1-idle.webp', 'cc-ps1-idle.png'),
          jump: loadThemeImage('cc-ps1-jump-sheet.webp', 'cc-ps1-jump-sheet.png'),
          mount: loadThemeImage('cc-ps1-mount-sheet.webp', 'cc-ps1-mount-sheet.png'),
          climb: loadThemeImage('cc-ps1-climb-sheet.webp', 'cc-ps1-climb-sheet.png'),
        };
      }
      // Navy / dark-shirt sheets (pick "a")
      if (!state.sheetsNavy) {
        state.sheetsNavy = {
          walk: loadThemeImage('cc-ps1-walk-sheet-navy.webp', 'cc-ps1-walk-sheet-navy.png'),
          idle: loadThemeImage('cc-ps1-idle-navy.webp', 'cc-ps1-idle-navy.png'),
          jump: loadThemeImage('cc-ps1-jump-sheet-navy.webp', 'cc-ps1-jump-sheet-navy.png'),
          mount: loadThemeImage('cc-ps1-mount-sheet-navy.webp', 'cc-ps1-mount-sheet-navy.png'),
          climb: loadThemeImage('cc-ps1-climb-sheet-navy.webp', 'cc-ps1-climb-sheet-navy.png'),
        };
      }
      applyCharSheets();
      if (!state.bikeSprite) state.bikeSprite = loadThemeImage('cc-ps1-bike.webp', 'cc-ps1-bike.png');
      if (!state.bikeDustSheet) {
        state.bikeDustSheet = loadThemeImage('cc-ps1-bike-dust.webp', 'cc-ps1-bike-dust.png');
      }
      if (!state.scorpionSprite) {
        state.scorpionSprite = loadThemeImage('cc-ps1-scorpion.webp', 'cc-ps1-scorpion.png');
      }
      if (!state.barrelSprite) {
        state.barrelSprite = loadThemeImage('cc-ps1-barrel.webp', 'cc-ps1-barrel.png');
      }
      if (!state.cactusSprite) {
        state.cactusSprite = loadThemeImage('cc-ps1-cactus.webp', 'cc-ps1-cactus.png');
      }
      if (!state.cactusScenerySprite) {
        state.cactusScenerySprite = loadThemeImage(
          'cc-ps1-cactus-scenery.webp',
          'cc-ps1-cactus-scenery.png'
        );
      }
      if (!state.skyShipSprite || !state.skyShipSprite.src) {
        state.skyShipSprite = loadThemeImage('cc-ps1-sky-ship.webp', 'cc-ps1-sky-ship.png');
      }
      if (!state.shipCloudsSprite || !state.shipCloudsSprite.src) {
        state.shipCloudsSprite = loadThemeImage(
          'cc-ps1-ship-clouds.webp',
          'cc-ps1-ship-clouds.png'
        );
      }
      if (!state.deckCoinSprite || !state.deckCoinSprite.src) {
        state.deckCoinSprite = loadThemeImage('cc-ps1-coin-c.webp', 'cc-ps1-coin-c.png');
      }
      if (desertBgUrl && !state.desertBg) {
        const bg = new Image();
        bg.decoding = 'async';
        bg.src = desertBgUrl;
        state.desertBg = bg;
      }
      if (!state.jungleBg) {
        state.jungleBg = loadThemeImage('cc-ps1-jungle-bg.webp', 'cc-ps1-jungle-bg.png');
      }
      if (!state.jungleGround) {
        state.jungleGround = loadThemeImage('cc-ps1-jungle-ground.webp', 'cc-ps1-jungle-ground.png');
      }
      if (!state.cityPeek) {
        state.cityPeek = loadThemeImage('cc-ps1-city-peek.webp', 'cc-ps1-city-peek.png');
      }
      if (!state.cheetahSheet) {
        state.cheetahSheet = loadThemeImage('cc-ps1-cheetah-walk.webp', 'cc-ps1-cheetah-walk.png');
      }
      if (!state.frogSheet) {
        state.frogSheet = loadThemeImage('cc-ps1-frog-jump.webp', 'cc-ps1-frog-jump.png');
      }
      if (!state.treasureSprite) {
        state.treasureSprite = loadThemeImage(
          'cc-ps1-treasure-chest.webp',
          'cc-ps1-treasure-chest.png'
        );
      }
      if (!state.stoneHeadSprite) {
        state.stoneHeadSprite = loadThemeImage('cc-ps1-stone-head.webp', 'cc-ps1-stone-head.png');
      }
      if (!state.pantherSprite) {
        state.pantherSprite = loadThemeImage('cc-ps1-panther.webp', 'cc-ps1-panther.png');
      }
      if (!state.pantherMountSheet) {
        state.pantherMountSheet = loadThemeImage(
          'cc-ps1-panther-mount.webp',
          'cc-ps1-panther-mount.png'
        );
      }
      if (!state.pantherMountSheetNavy) {
        state.pantherMountSheetNavy = loadThemeImage(
          'cc-ps1-panther-mount-navy.webp',
          'cc-ps1-panther-mount-navy.png'
        );
      }
      if (!state.pantherWalkSheet) {
        state.pantherWalkSheet = loadThemeImage(
          'cc-ps1-panther-walk.webp',
          'cc-ps1-panther-walk.png'
        );
      }
      if (!state.pantherWalkSheetNavy) {
        state.pantherWalkSheetNavy = loadThemeImage(
          'cc-ps1-panther-walk-navy.webp',
          'cc-ps1-panther-walk-navy.png'
        );
      }
      if (!state.pantherJumpSheet) {
        state.pantherJumpSheet = loadThemeImage(
          'cc-ps1-panther-jump.webp',
          'cc-ps1-panther-jump.png'
        );
      }
      if (!state.pantherJumpSheetNavy) {
        state.pantherJumpSheetNavy = loadThemeImage(
          'cc-ps1-panther-jump-navy.webp',
          'cc-ps1-panther-jump-navy.png'
        );
      }
    }

    function beginBikeMount(pk) {
      const p = state.player;
      const facing = state.facing || 1;
      const surf =
        pk.surfaceY != null && Number.isFinite(pk.surfaceY) ? pk.surfaceY : pk.y + pk.h;
      // Stop → mount frames 1,2,3 → ride. Feet/wheels share surface baseline.
      p.x = pk.x + Math.floor((pk.w - p.w) / 2);
      p.y = surf - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.keys.left = false;
      state.keys.right = false;
      state.jumpAnim = null;
      state.walkStopT = 0;
      state.animDist = 0;
      state.mount = {
        dir: 1, // 1 = mounting, -1 = dismounting
        t: 0,
        dur: MOUNT_MS,
        facing,
        bikeX: pk.x,
        bikeY: pk.y,
        bikeW: pk.w,
        bikeH: pk.h,
        surfaceY: surf,
        kind: 'bike',
      };
      state.pendingBike = true;
      state.pickups = state.pickups.filter((x) => x !== pk);
      pushInput('bike_mount');
    }

    function beginPantherMount(pk) {
      const p = state.player;
      const facing = state.facing || 1;
      const surf =
        pk.surfaceY != null && Number.isFinite(pk.surfaceY) ? pk.surfaceY : pk.y + pk.h;
      p.x = pk.x + Math.floor((pk.w - p.w) / 2);
      p.y = surf - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.keys.left = false;
      state.keys.right = false;
      state.jumpAnim = null;
      state.walkStopT = 0;
      state.animDist = 0;
      state.mount = {
        dir: 1,
        t: 0,
        dur: PANTHER_MOUNT_MS,
        facing,
        bikeX: pk.x,
        bikeY: pk.y,
        bikeW: pk.w,
        bikeH: pk.h,
        surfaceY: surf,
        kind: 'panther',
        frames: 3,
      };
      state.pendingPanther = true;
      state.pickups = state.pickups.filter((x) => x !== pk);
      pushInput('panther_mount');
    }

    function beginBikeDismount() {
      if (!state.power || state.power !== 'bike' || state.mount) return;
      const p = state.player;
      state.mount = {
        dir: -1,
        t: 0,
        dur: MOUNT_MS,
        facing: state.facing || 1,
        bikeX: p.x + Math.floor(p.w / 2) - 59,
        bikeY: state.groundY - 56,
        bikeW: 118,
        bikeH: 56,
      };
      state.power = null;
      pushInput('bike_dismount');
      updateHud();
    }

    function mountFrameIndex() {
      const m = state.mount;
      if (!m) return 2;
      const slot = Math.max(1, m.dur / 3);
      const i = Math.min(2, Math.floor(m.t / slot));
      // Mount 0→1→2; dismount reverse 2→1→0  -  equal time, no skips/repeats
      return m.dir > 0 ? i : 2 - i;
    }

    const BIKE_PITCH_MAX = 0.38; // ~22° nose-up at jump apex

    /** Pitch (radians) while airborne on bike  -  peaks at apex, 0 on ground/landing. */
    function bikeJumpPitch() {
      const p = state.player;
      if (!p || p.onGround || (state.power !== 'bike' && state.power !== 'panther')) return 0;
      const jv = Math.abs(BIKE_JUMP) || 16.8;
      // 0 at takeoff/landing (|vy|≈jump), 1 at apex (vy≈0)
      const t = Math.max(0, Math.min(1, 1 - Math.abs(p.vy) / jv));
      const s = t * t * (3 - 2 * t); // smoothstep
      return BIKE_PITCH_MAX * s;
    }

    /**
     * Draw Mitch mount atlas frame (0..2). Feet/wheels share atlas baseline.
     * Optional pitchRad rotates about the rear-wheel contact (visual only).
     * No ground-shadow ellipse  -  v22 sprites are shadow-free (looked wrong mid-jump).
     */
    function drawMountSheetFrame(frame, groundY, facing, pitchRad) {
      const atlas = state.mountSheet;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 16) return false;
      const fw = Math.floor(atlas.naturalWidth / 3);
      const fh = atlas.naturalHeight;
      // Match walk height (STAND_H) so size doesn't jump on mount
      const destH = STAND_H;
      const destW = Math.max(96, destH * (fw / fh));
      const pitch = pitchRad || 0;
      ctx.save();
      enableCharSmooth();
      ctx.scale(facing, 1);
      // Rear wheel sits near the aft third of the facing-right sprite, on the baseline
      const rearX = -destW * 0.28;
      const rearY = groundY;
      if (pitch) {
        ctx.translate(rearX, rearY);
        // After scale(facing), -pitch lifts the nose for both facings
        ctx.rotate(-pitch);
        ctx.translate(-rearX, -rearY);
      }
      ctx.drawImage(atlas, frame * fw, 0, fw, fh, -destW * 0.5, groundY - destH, destW, destH);
      ctx.restore();
      return true;
    }

    /**
     * Parked bike (cloud pop-out / fall / waiting) with gold silhouette glow.
     * Uses Mitch's riderless #1 cutout (cc-ps1-bike.webp). Width matches mount
     * sheet destW at STAND_H so size doesn't pop on mount handoff; wheels on box baseline.
     * `sy` is the top of the pickup box  -  wheels align to sy + boxH.
     */
    function drawParkedBikeSprite(sx, sy, facing, glow) {
      const bike = state.bikeSprite;
      const boxH = 56;
      // New v2 bike: draw at intrinsic size (authored to match v19 wheelbase on-screen)
      let BW = 132;
      if (bike && bike.complete && bike.naturalWidth > 16) {
        BW = bike.naturalWidth;
      } else {
        const atlas = state.mountSheet;
        if (atlas && atlas.complete && atlas.naturalWidth >= 16) {
          const fw = Math.floor(atlas.naturalWidth / 3);
          const fh = atlas.naturalHeight || 1;
          BW = Math.round(Math.max(96, STAND_H * (fw / fh)));
        }
      }
      if (bike && bike.complete && bike.naturalWidth > 16) {
        const BH = Math.max(
          52,
          Math.round(BW * (bike.naturalHeight / Math.max(1, bike.naturalWidth)))
        );
        if (!state._bikeSprBuf || state._bikeSprBuf.width !== BW || state._bikeSprBuf.height !== BH) {
          state._bikeSprBuf = document.createElement('canvas');
          state._bikeSprBuf.width = BW;
          state._bikeSprBuf.height = BH;
        }
        const buf = state._bikeSprBuf;
        const bctx = buf.getContext('2d');
        bctx.clearRect(0, 0, BW, BH);
        bctx.imageSmoothingEnabled = false;
        bctx.drawImage(bike, 0, 0, BW, BH);
        const dy = sy + boxH - BH;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        let dx = sx;
        if (facing < 0) {
          ctx.translate(sx + BW, 0);
          ctx.scale(-1, 1);
          dx = 0;
        }
        if (glow) {
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 220));
          stampSilhouetteGlow(buf, dx, dy, pulse);
        }
        ctx.drawImage(buf, dx, dy);
        ctx.restore();
        return;
      }
      drawPixelDirtBike(sx, sy + 52, facing, !!glow);
    }

    function pantherSheetPack(kind) {
      const navy = state.char !== 'b';
      if (kind === 'mount') {
        return navy ? state.pantherMountSheetNavy || state.pantherMountSheet : state.pantherMountSheet;
      }
      if (kind === 'jump') {
        return navy ? state.pantherJumpSheetNavy || state.pantherJumpSheet : state.pantherJumpSheet;
      }
      return navy ? state.pantherWalkSheetNavy || state.pantherWalkSheet : state.pantherWalkSheet;
    }

    /**
     * Bike footprint used for parked bike + panther body (matched visual mass).
     * Ride sheets draw seated Mitch+panther at ~1.43× bike width (≤1.6×).
     */
    function bikeFootprintSize() {
      const bike = state.bikeSprite;
      if (bike && bike.complete && bike.naturalWidth > 16) {
        return { w: bike.naturalWidth, h: bike.naturalHeight };
      }
      return { w: 140, h: 86 };
    }

    /** Target ride draw width: ~200px panther, capped at 1.6× bike length. */
    function pantherRideDrawWidth() {
      const foot = bikeFootprintSize();
      const target = Math.round(foot.w * (200 / 140));
      const cap = Math.round(foot.w * 1.6);
      return Math.max(foot.w, Math.min(target, cap));
    }

    /** Parked panther with gold outline glow (same silhouette path as bike). */
    function drawParkedPantherSprite(sx, sy, facing, glow) {
      const img = state.pantherSprite;
      const boxH = 70;
      const foot = bikeFootprintSize();
      let BW = foot.w;
      let BH = foot.h;
      if (img && img.complete && img.naturalWidth > 16) {
        // Force parked panther into the bike footprint (authored 140×86).
        BW = foot.w;
        BH = foot.h;
      }
      if (img && img.complete && img.naturalWidth > 16) {
        if (!state._pantherSprBuf || state._pantherSprBuf.width !== BW || state._pantherSprBuf.height !== BH) {
          state._pantherSprBuf = document.createElement('canvas');
          state._pantherSprBuf.width = BW;
          state._pantherSprBuf.height = BH;
        }
        const buf = state._pantherSprBuf;
        const bctx = buf.getContext('2d');
        bctx.clearRect(0, 0, BW, BH);
        bctx.imageSmoothingEnabled = false;
        bctx.drawImage(img, 0, 0, BW, BH);
        const dy = sy + boxH - BH;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        let dx = sx;
        if (facing < 0) {
          ctx.translate(sx + BW, 0);
          ctx.scale(-1, 1);
          dx = 0;
        }
        if (glow) {
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 220));
          stampSilhouetteGlow(buf, dx, dy, pulse);
        }
        ctx.drawImage(buf, dx, dy);
        ctx.restore();
        return true;
      }
      return false;
    }

    /**
     * Draw Mitch's seated panther ride atlas (walk-12 / jump-8 / mount-3).
     * Sheets already bake the astride rider; never composite a standing on-foot
     * sprite on the panther's back. Uniform scale to ~200px panther width
     * (≤1.6× bike length). Fallback: riderless panther body only.
     */
    function drawPantherSheetFrame(atlas, frame, frames, groundY, facing, pitchRad) {
      const foot = bikeFootprintSize();
      const bodyW = foot.w;
      const bodyH = foot.h;
      const pitch = pitchRad || 0;
      const n = Math.max(1, frames | 0);
      const fi = Math.max(0, Math.min(n - 1, frame | 0));
      const sheetOk = !!(atlas && atlas.complete && atlas.naturalWidth >= 16);
      const fw = sheetOk ? Math.floor(atlas.naturalWidth / n) : 0;
      const fh = sheetOk ? atlas.naturalHeight : 0;
      const rideW = pantherRideDrawWidth();

      ctx.save();
      enableCharSmooth();
      ctx.scale(facing, 1);
      const rearX = -rideW * 0.28;
      const rearY = groundY;
      if (pitch) {
        ctx.translate(rearX, rearY);
        ctx.rotate(-pitch);
        ctx.translate(-rearX, -rearY);
      }

      if (sheetOk && fw > 0 && fh > 0) {
        // Uniform scale from sheet cell → ~200px ride width (panther ≤1.6× bike).
        const scale = rideW / fw;
        const dw = Math.max(1, Math.round(fw * scale));
        const dh = Math.max(1, Math.round(fh * scale));
        ctx.drawImage(atlas, fi * fw, 0, fw, fh, -dw * 0.5, groundY - dh, dw, dh);
        ctx.restore();
        return true;
      }

      // Fallback: riderless panther body at bike footprint (no standing rider).
      const bodyImg =
        state.pantherSprite && state.pantherSprite.complete && state.pantherSprite.naturalWidth > 16
          ? state.pantherSprite
          : null;
      if (bodyImg) {
        ctx.drawImage(bodyImg, -bodyW * 0.5, groundY - bodyH, bodyW, bodyH);
        ctx.restore();
        return true;
      }
      ctx.restore();
      return false;
    }

    function pantherWalkFrame() {
      const dist = state.animDist || 0;
      return Math.floor(dist / 14) % 12;
    }

    function pantherJumpFrame() {
      const p = state.player;
      if (!p) return 0;
      if (p.onGround) return 0;
      const jv = Math.abs(BIKE_JUMP) || 16.8;
      const t = Math.max(0, Math.min(1, 1 - Math.abs(p.vy) / jv));
      // 8-frame jump sheet: 0–1 rise, 2–4 apex, 5–7 fall/land
      if (p.vy < -1) return Math.min(2, Math.floor(t * 3));
      if (Math.abs(p.vy) < 1.2) return 3 + Math.min(1, Math.floor(t * 2));
      return 5 + Math.min(2, Math.floor((1 - t) * 3));
    }

    /**
     * Mitch's 8-frame walk atlas (foot-aligned), both characters.
     * Cadence is distance-tied so frame rate scales with speed (no foot slide).
     * Optional animOverride is treated as a millisecond clock for debug poses.
     */
    function walkFrameIndex(running, animOverride) {
      if (animOverride != null) {
        const ms = running ? 58 : 83;
        return Math.floor(animOverride / ms) % 8;
      }
      if (state.walkStopT > 0) return state.walkStopFrame & 7;
      const dist = state.animDist || 0;
      return Math.floor(dist / WALK_PX_PER_FRAME) % 8;
    }

    function drawWalkSheetFrame(frame, destH, topY) {
      const atlas = state.walkSheet;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 16) return false;
      const fw = Math.floor(atlas.naturalWidth / 8);
      const fh = atlas.naturalHeight;
      const destW = Math.max(40, destH * (fw / fh));
      enableCharSmooth();
      // Feet anchored to bottom of player box (shared baseline in atlas)
      ctx.drawImage(atlas, frame * fw, 0, fw, fh, -destW * 0.5, topY, destW, destH);
      return true;
    }

    /** Standing idle (Mitch side-profile). Same feet baseline as walk. */
    function drawIdleFrame(destH, topY) {
      const img = state.idleSprite;
      if (!img || !img.complete || img.naturalWidth < 8) return drawWalkSheetFrame(0, destH, topY);
      const destW = Math.max(40, destH * (img.naturalWidth / Math.max(1, img.naturalHeight)));
      enableCharSmooth();
      ctx.drawImage(img, -destW * 0.5, topY, destW, destH);
      return true;
    }

    /**
     * Jump sheet frames 0-7 (Mitch 1-8), both characters:
     * 0-3 unused at liftoff (skipped / only while already rising if needed),
     * 4 takeoff, 5 rise, 6 peak (held), 7 land. Instant jump starts at 4.
     */
    function drawJumpSheetFrame(frame, destH, topY) {
      const atlas = state.jumpSheet;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 16) return false;
      const fw = Math.floor(atlas.naturalWidth / 8);
      const fh = atlas.naturalHeight;
      const destW = Math.max(40, destH * (fw / fh));
      const fi = Math.max(0, Math.min(7, frame | 0));
      enableCharSmooth();
      ctx.drawImage(atlas, fi * fw, 0, fw, fh, -destW * 0.5, topY, destW, destH);
      return true;
    }

    /**
     * Monotonic jump frame picker  -  never skips backward.
     * Liftoff is instant (frame 4+ while rising); 7 on land. No ground wind-up.
     */
    function jumpDrawFrame() {
      const ja = state.jumpAnim;
      if (!ja) return 7;
      if (ja.landedT != null) return 7;
      if (ja.frame != null) return Math.max(0, Math.min(7, ja.frame | 0));
      return 4;
    }

    /** Advance airborne jump sheet (already launched). Frames 4→5→6 hold → 7 on land. */
    function advanceJumpAnim(dt) {
      const ja = state.jumpAnim;
      const p = state.player;
      if (!ja || !p || ja.landedT != null) return;
      ja.t = (ja.t || 0) + dt;
      ja.launched = true;
      const jv = Math.abs(JUMP) || 15.4;
      let target = 4;
      if (p.vy < -jv * 0.45) target = 4; // strong rise / takeoff
      else if (p.vy < -1.2) target = 5; // rising
      else target = 6; // apex + descent held until touchdown
      ja.frame = Math.max(ja.frame || 4, target);
    }

    function canCoyoteJump() {
      return Date.now() - (state.lastGroundedAt || 0) <= COYOTE_MS;
    }

    function hasJumpBuffer() {
      return Date.now() < (state.jumpBufferUntil || 0);
    }

    function noteJumpPress() {
      state.jumpBufferUntil = Date.now() + JUMP_BUFFER_MS;
    }

    /** 3x smoothed sheet from the Choose Your Character side render (crisp on hi-DPI). */
    function charSheet(isB) {
      const key = isB ? 'b' : 'a';
      const img = isB ? state.sideB : state.sideA;
      if (!img || !img.complete || img.naturalWidth < 8) return null;
      if (!state._charSheets) state._charSheets = {};
      if (state._charSheets[key]) return state._charSheets[key];
      const scale = 3;
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.floor(img.naturalWidth * scale));
      c.height = Math.max(1, Math.floor(img.naturalHeight * scale));
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = true;
      if (x.imageSmoothingQuality) x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, c.width, c.height);
      state._charSheets[key] = c;
      return c;
    }

    function viewW() {
      return state.viewW || canvas.clientWidth || 360;
    }

    function viewH() {
      return state.viewH || canvas.clientHeight || 200;
    }

    /** Continuous desert+jungle exceeds the single-stage LEVEL_LEN constant. */
    function worldLen() {
      let end = LEVEL_LEN;
      if (state.finish && state.finish.x) end = Math.max(end, state.finish.x + 420);
      if (state.runway && state.runway.x != null) {
        end = Math.max(end, state.runway.x + (state.runway.w || 0) + 240);
      }
      if (state.jungleOrigin) {
        end = Math.max(end, state.jungleOrigin + RUNWAY_X + 480);
      }
      if (state.cityCut) end = Math.max(end, state.cityCut + viewW());
      return end;
    }

    function camMaxX() {
      return Math.max(0, worldLen() - viewW());
    }

    function resize() {
      const shell = overlay.querySelector('.ccps1-game__shell');
      const screen = overlay.querySelector('.ccps1-game__screen');
      const portrait = window.innerHeight >= window.innerWidth;
      // Prefer laid-out box; fall back to viewport fractions for first paint
      const rect = screen && screen.getBoundingClientRect ? screen.getBoundingClientRect() : null;
      let cssW = Math.floor((rect && rect.width) || (screen && screen.clientWidth) || 0);
      let cssH = Math.floor((rect && rect.height) || (screen && screen.clientHeight) || 0);
      if (cssW < 280) cssW = Math.max(280, Math.floor(window.innerWidth));
      if (cssH < 200) {
        // Screen now flex-fills above the pad; reserve ~150px for controls + chrome
        cssH = portrait
          ? Math.max(360, Math.floor(window.innerHeight - 170))
          : Math.max(240, Math.floor(window.innerHeight * 0.78));
      }
      if (!portrait && cssH > Math.floor(window.innerHeight * 0.9)) {
        cssH = Math.floor(window.innerHeight * 0.9);
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      // Keep gameplay units in CSS pixels so timer/distance stay balanced across DPR
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.viewW = cssW;
      state.viewH = cssH;
      state.dpr = dpr;
      // Ground sits low in frame so the taller viewport shows lots of sky/headroom.
      // Strata still fill everything below the sand line (no purple void).
      state.groundY = cssH * (cssH >= 520 ? 0.82 : cssH >= 400 ? 0.8 : 0.76);
      if (shell) shell.dataset.orient = portrait ? 'portrait' : 'landscape';
      drawPixelHud();
    }

    function pushInput(type) {
      state.inputs.push({ t: Date.now() - state.startedAt, type });
      if (state.inputs.length > 500) state.inputs.shift();
    }

    function isRunningMove() {
      if (state.power) return true;
      if (!state.keys.left && !state.keys.right) return false;
      return state.holdMoveSince && Date.now() - state.holdMoveSince >= RUN_HOLD_MS;
    }

    function speedNow() {
      if (state.power === 'bike' || state.power === 'panther') return BIKE_SPEED;
      if (state.power === 'skate') return SKATE_SPEED;
      return isRunningMove() ? RUN_SPEED : WALK_SPEED;
    }

    function jumpNow() {
      if (state.power === 'bike' || state.power === 'panther') return BIKE_JUMP;
      if (state.power === 'skate') return SKATE_JUMP;
      return JUMP;
    }

    function isFinalLevel() {
      return state.levelIndex >= LAST_PLAYABLE_INDEX;
    }

    function isSafetySolid(s) {
      return (
        s &&
        (s.kind === 'rock' ||
          s.kind === 'barrel' ||
          s.kind === 'treasure' ||
          s.kind === 'stone-head')
      );
    }

    /** Place tall decor cactus with ≥ one safety-object width of horizontal clearance. */
    function tryPlaceDecorCactus(props, solids, x, g, variant) {
      const w = CACTUS_W;
      const clear = SAFETY_CLEAR;
      const overlapsSafety = (left, right) =>
        (solids || []).some((s) => {
          if (!isSafetySolid(s)) return false;
          return !(right < s.x - clear || left > s.x + s.w + clear);
        });
      let px = Math.round(x);
      if (overlapsSafety(px, px + w)) {
        const tries = [
          px - (w + clear + 20),
          px + (w + clear + 20),
          px - (w + clear + 80),
          px + (w + clear + 80),
          px - (w + clear + 160),
          px + (w + clear + 160),
        ];
        let found = false;
        for (const t of tries) {
          if (t >= 40 && !overlapsSafety(t, t + w)) {
            px = t;
            found = true;
            break;
          }
        }
        if (!found) return false;
      }
      if (px < 40) return false;
      if (
        (props || []).some(
          (p) =>
            p.kind === 'cactus' &&
            !(px + w < p.x - 24 || px > p.x + p.w + 24)
        )
      ) {
        return false;
      }
      props.push({
        x: px,
        y: g - CACTUS_H,
        w,
        h: CACTUS_H,
        kind: 'cactus',
        variant: variant || 0,
        scenery: true,
      });
      return true;
    }

    function buildDesertLevel() {
      const L = LEVELS[0];
      const g = state.groundY;
      const solids = [];
      const scorpions = [];
      const props = [];
      const boxes = [];
      const markers = [];
      const rnd = makeDesertRng(DESERT_SEED);
      const mesaZones = [];
      const climbs = [];
      state.skyShip = null;
      state.deckCoin = null;
      // Keep state.tokensGot / tokenGot across death rebuilds; cleared on a fresh run.

      // One-way mesa: land on tops only (no side walls). Drawn behind the player so
      // he walks/rides past tier faces. Tier height ≈ head height so scorpions on
      // the ledge above pass over him safely.
      const placeMesa = (baseX, cloudPower, opts) => {
        const skyShip = !!(opts && opts.skyShip);
        const tierH = MESA_TIER_H;
        // ~1.75× prior widths  -  more time on each level, keep pyramid shape
        const widths = [560, 400, 260];
        const ledges = [];
        let topY = g;
        for (let i = 0; i < 3; i++) {
          const w = widths[i];
          const x = baseX + Math.floor((widths[0] - w) / 2);
          topY -= tierH;
          // Visual body + one-way top (no mesa-wall solids)
          solids.push({
            x,
            y: topY,
            w,
            h: tierH,
            kind: 'mesa',
            tier: i,
            variant: i,
            solid: false,
            oneWay: true,
            mesaTop: true,
          });
          ledges.push({ x, y: topY, w, h: tierH, tier: i });
          // Desert greenery on each ledge (small cactus / scrub / dry grass)
          const greenery = [
            { kind: 'tuft', ox: 22, w: 14, h: 12 },
            { kind: 'scrub', ox: Math.floor(w * 0.28), w: 22, h: 16 },
            { kind: 'cactus-sm', ox: Math.floor(w * 0.58), w: CACTUS_SM_W, h: CACTUS_SM_H },
            { kind: 'tuft', ox: w - 40, w: 12, h: 10 },
          ];
          greenery.forEach((gr, gi) => {
            // Keep scorpion patrol lanes clear on tiers 0 and 1
            if (i <= 1 && gi === 2) return;
            props.push({
              x: x + gr.ox,
              y: topY - gr.h,
              w: gr.w,
              h: gr.h,
              kind: gr.kind,
              variant: (i + gi) % 3,
            });
          });
        }
        // Scorpions on bottom + mid tiers only (top stays clear for cloud jump)
        for (const ledge of [ledges[0], ledges[1]]) {
          scorpions.push(
            makeScorpion({
              x: ledge.x + 20,
              y: ledge.y - SCORPION_H,
              vx: ledge.tier === 0 ? 1.25 : 1.45,
              left: ledge.x + 8,
              right: ledge.x + ledge.w - 8,
              walkT: 0.4 + ledge.tier * 0.3,
              mesa: true,
              surfaceY: ledge.y,
              mesaTier: ledge.tier,
            })
          );
        }
        // Clouds above top tier. First mountain: deck sits SHIP_DECK_CHARS above mesa.
        // v35: sky-ship uses a thick hull cloud band (drawn with the ship) instead of
        // tiny pink flank platforms  -  ladder gap stays clear in that band asset.
        const top = ledges[2];
        let cloudY;
        let deckBase = null;
        let shipScale = null;
        if (skyShip) {
          shipScale = SHIP_TARGET_W / SHIP_ART_W;
          deckBase = top.y - SHIP_DECK_CHARS * STAND_H;
          cloudY = null;
        } else {
          cloudY = Math.max(8, top.y - CLOUD_TOP_OFFSET);
        }
        // First mountain (sky ship): no pink flank clouds. Later mesas keep 3 clouds.
        const cloudCount = skyShip ? 0 : 3;
        const cloudGap = 18;
        const cloudSpan = cloudCount * CLOUD_W + Math.max(0, cloudCount - 1) * cloudGap;
        const cloudStart = top.x + Math.floor((top.w - cloudSpan) / 2);
        for (let i = 0; i < cloudCount; i++) {
          boxes.push({
            x: cloudStart + i * (CLOUD_W + cloudGap),
            y: cloudY,
            w: CLOUD_W,
            h: CLOUD_H,
            hit: false,
            power: cloudPower && i === 1 ? 'bike' : null,
            kind: 'cloud',
            bounce: 0,
            bobPhase: i % 2 === 0 ? 0 : Math.PI,
            bobAmp: CLOUD_BOB,
            platform: true,
            mesa: true,
            firstMesa: false,
          });
        }
        if (skyShip) {
          // Owner pirate sky-ship: ~1100px hull (won't fit on a 390 phone screen).
          const scale = shipScale;
          const shipW = Math.round(SHIP_ART_W * scale);
          const shipH = Math.round(SHIP_ART_H * scale);
          // One ladder only: hang from erased sprite ladder slot under the skull sail.
          const ladderW = Math.max(48, Math.round(SHIP_ART_LADDER_W * scale * 1.2));
          const ladderCenterOnShip = SHIP_ART_LADDER_CX * scale;
          // Keep ladder over the mountain top; ship extends past mesa both ways.
          const ladderX = top.x + Math.floor(top.w * 0.5) - Math.floor(ladderW / 2);
          const shipX = Math.round(ladderX + ladderW * 0.5 - ladderCenterOnShip);
          let ladderH = top.y - deckBase + SHIP_BOB_AMP + 12;
          const minH = LADDER_CHAR_MIN * STAND_H;
          const maxH = LADDER_CHAR_MAX * STAND_H + SHIP_BOB_AMP;
          if (ladderH < minH) ladderH = minH;
          if (ladderH > maxH) ladderH = maxH;
          state.skyShip = {
            x: shipX,
            baseDeckY: deckBase,
            w: shipW,
            h: shipH,
            scale,
            artDeckY: SHIP_ART_DECK_Y,
            bobAmp: SHIP_BOB_AMP,
            bobPhase: 0,
            bobSpeed: SHIP_BOB_SPEED,
            ladderX,
            ladderW,
            ladderBaseH: ladderH,
            ladderCenterOnShip,
            mesaTopY: top.y,
            mesaTopX: top.x,
            mesaTopW: top.w,
            placeholder: false,
          };
          const insetL = Math.round(shipW * 0.045);
          const insetR = Math.round(shipW * 0.06);
          const sternRise = Math.round((SHIP_ART_DECK_Y - SHIP_ART_STERN_DECK_Y) * scale);
          const sternDeckY = deckBase - sternRise;
          const stepX = Math.round(shipX + SHIP_ART_STERN_STEP_X * scale);
          // Main deck starts at the stern step face (cannot walk under cabin)
          solids.push({
            x: stepX,
            y: deckBase,
            w: shipX + shipW - insetR - stepX,
            h: 10,
            kind: 'ship-deck',
            solid: false,
            oneWay: true,
            _ship: true,
          });
          // Raised stern cabin roof  -  solid ground above the main deck
          solids.push({
            x: shipX + insetL,
            y: sternDeckY,
            w: Math.max(24, stepX - (shipX + insetL)),
            h: 10,
            kind: 'ship-stern-deck',
            solid: false,
            oneWay: true,
            _ship: true,
          });
          // Vertical step face: walking left into the cabin from main deck hits a wall
          solids.push({
            x: stepX - 8,
            y: sternDeckY,
            w: 14,
            h: sternRise + 14,
            kind: 'ship-wall',
            solid: true,
            oneWay: false,
            _ship: true,
            side: 'stern-step',
          });
          const wallH = STAND_H * 2.6;
          solids.push({
            x: shipX + insetL - 6,
            y: deckBase - wallH,
            w: 16,
            h: wallH + 12,
            kind: 'ship-wall',
            solid: true,
            oneWay: false,
            _ship: true,
            side: 'left',
          });
          solids.push({
            x: shipX + shipW - insetR - 10,
            y: deckBase - wallH,
            w: 16,
            h: wallH + 12,
            kind: 'ship-wall',
            solid: true,
            oneWay: false,
            _ship: true,
            side: 'right',
          });
          climbs.push({
            x: ladderX,
            y: deckBase,
            w: ladderW,
            h: ladderH,
            topY: deckBase,
            bottomY: top.y,
            kind: 'ship-ladder',
            _ship: true,
          });
          // Coin on raised stern cabin roof (past left wall, before step)
          const coinH = COIN_H;
          state.deckCoin = {
            ox: Math.round(SHIP_ART_STERN_COIN_X * scale),
            oy: -Math.round(coinH * 0.85),
            w: coinH,
            h: coinH,
            collected: !!(state.tokenGot || (state.tokensGot | 0) > 0),
            spin: 0,
            onStern: true,
            placeholder: false,
          };
          state.skyShip.sternRise = sternRise;
          state.skyShip.sternDeckY0 = sternDeckY;
          state.skyShip.stepX0 = stepX;
        }
        mesaZones.push({ left: baseX - 80, right: baseX + widths[0] + 80 });
        return ledges;
      };

      // Demo desert layout (df4fa4bf): same order, x, scorpions, cacti, clouds.
      const early = [
        { x: 720, w: 92, h: 68, kind: 'rock' },
        { x: 1280, w: BARREL_W, h: BARREL_H, kind: 'barrel' },
        { x: 1860, w: 100, h: 78, kind: 'rock' },
        { x: 2480, w: BARREL_W, h: BARREL_H, kind: 'barrel' },
        { x: 3100, w: 88, h: 58, kind: 'rock' },
      ];
      early.forEach((r, n) => {
        solids.push({
          x: r.x,
          y: g - r.h,
          w: r.w,
          h: r.h,
          kind: r.kind,
          variant: n % 4,
          solid: true,
          oneWay: false,
        });
        markers.push({ x: r.x, w: r.w, h: r.h });
      });
      props.push({
        x: 1520,
        y: g - CACTUS_H,
        w: CACTUS_W,
        h: CACTUS_H,
        kind: 'cactus',
        variant: 0,
      });

      placeMesa(3920, true, { skyShip: true });

      let x = 4480;
      let n = early.length;
      let secondBikeMesa = false;
      while (x < DEMO_DESERT_RUNWAY - 280) {
        if (mesaZones.some((z) => x + 100 > z.left && x < z.right)) {
          x = Math.max(
            x + 40,
            mesaZones.reduce((m, z) => (x < z.right && x + 100 > z.left ? Math.max(m, z.right) : m), x)
          );
          continue;
        }
        if (n === 12) {
          placeMesa(x, true);
          secondBikeMesa = true;
          x += 420;
          n += 1;
          continue;
        }
        if (!secondBikeMesa && n === 20) {
          placeMesa(x, true);
          secondBikeMesa = true;
          x += 420;
          n += 1;
          continue;
        }
        n += 1;
        const isBarrel = n % 2 === 1;
        const tall = !isBarrel && rnd() < DEMO_DESERT_TALL;
        const h = isBarrel ? BARREL_H : tall ? 76 + (n % 3) * 16 : 48 + (n % 4) * 10;
        const w = isBarrel ? BARREL_W : tall ? 90 + (n % 2) * 16 : 70 + (n % 3) * 12;
        solids.push({
          x,
          y: g - h,
          w,
          h,
          kind: isBarrel ? 'barrel' : 'rock',
          variant: n % 4,
          solid: true,
          oneWay: false,
        });
        markers.push({ x, w, h });
        if (n % 4 === 0) {
          props.push({
            x: x - Math.floor(CACTUS_W * 0.55) - 24,
            y: g - CACTUS_H,
            w: CACTUS_W,
            h: CACTUS_H,
            kind: 'cactus',
            variant: n % 3,
          });
        }
        const gapBump = Math.floor(rnd() * 80);
        x += DEMO_DESERT_GAP + (n % 5) * 28 + gapBump + (x > 8000 ? -30 : 0);
      }

      for (let i = 0; i < markers.length - 1; i++) {
        const a = markers[i];
        const b = markers[i + 1];
        const left = a.x + a.w + 4;
        const right = b.x - 4;
        const span = right - left;
        if (span < 140) continue;
        if (i > 2 && i % 2 === 1 && a.x < 5000) continue;
        const speed = 1.15 + (i % 5) * 0.35 + (a.x > 7500 ? 0.4 : 0) + (a.x > 11000 ? 0.3 : 0);
        scorpions.push(
          makeScorpion({
            x: left + 12,
            y: g - SCORPION_H,
            vx: i % 2 === 0 ? speed : -speed,
            left,
            right,
            walkT: i * 0.5,
            surfaceY: g,
          })
        );
      }

      const cloudTop = Math.max(8, g - CLOUD_TOP_OFFSET);
      const placeCloudLine = (startX, count, powerIndex) => {
        for (let i = 0; i < count; i++) {
          boxes.push({
            x: startX + i * (CLOUD_W + 24),
            y: cloudTop,
            w: CLOUD_W,
            h: CLOUD_H,
            hit: false,
            power: i === powerIndex ? 'bike' : null,
            kind: 'cloud',
            bounce: 0,
            bobPhase: i % 2 === 0 ? 0 : Math.PI,
            bobAmp: CLOUD_BOB,
            platform: true,
          });
        }
      };
      placeCloudLine(2580, 4, 2);
      placeCloudLine(3280, 4, -1);
      let powerPlaced = true;
      for (let i = 0; i < markers.length - 1; i++) {
        const left = markers[i].x + markers[i].w + 48;
        const right = markers[i + 1].x - 48;
        const span = right - left;
        if (span < 560) continue;
        if (markers[i].x < 3600) continue;
        if (i % 3 !== 0) continue;
        const step = CLOUD_W + 24;
        const count = Math.min(4, Math.max(3, Math.floor(span / step)));
        const used = count * step - 24;
        const startX = left + Math.floor((span - used) / 2);
        const givePower = !powerPlaced && markers[i].x > 5000;
        placeCloudLine(startX, count, givePower ? Math.floor(count / 2) : -1);
        if (givePower) powerPlaced = true;
      }
      if (boxes.filter((b) => b.kind === 'cloud').length < 8) {
        placeCloudLine(9800, 4, 2);
        placeCloudLine(12800, 4, -1);
      }

      // Fade starts a short walk past the rock after the barrel at 6091.
      // Ending at the 5574 rock was a little early: the barrel alone is only
      // about 2s of running. This rock is about 4s further and is still the
      // demo object. Demo placement above is unchanged, then anything past
      // the cut is dropped. Ship pieces stay (they sit earlier).
      const fadeAnchor = solids.find((s) => s.kind === 'rock' && s.x === 6646);
      const desertCut = fadeAnchor ? fadeAnchor.x + fadeAnchor.w + 220 : 6948;
      const endsByCut = (o) => o.x + (o.w || 0) <= desertCut;
      // Keep demo scorpions whose whole patrol is before the cut, including
      // the one between the rock at 5574 and the barrel at 6091. Drop only a
      // patrol that runs past the cut into the fade. The gap from this rock
      // to the next barrel is wider than one running jump, and that barrel
      // is past the cut, so that scorpion stays out.
      state.solids = solids.filter((s) => s._ship || endsByCut(s));
      state.scorpions = scorpions.filter((sc) => {
        const right = sc.right != null ? sc.right : sc.x + (sc.w || 0);
        return right <= desertCut;
      });
      state.props = props.filter(endsByCut);
      state.hazards = [];
      state.overheads = [];
      state.climbs = climbs;
      state.boxes = boxes.filter(endsByCut);
      state.pickups = [];
      if (!state.skyShip) state.deckCoin = null;
      state.fossils = buildDesertFossils().filter((f) => f.x < desertCut);
      state._desertCut = desertCut;
      state.plane = null;
      state.cutscene = null;
      state.cheetahs = [];
      state.frogs = [];
      // v39: seamless desert→jungle. No FINISH flag / stage wipe.
      if (DESERT_ONLY) {
        state.runway = { x: RUNWAY_X, w: LEVEL_LEN - RUNWAY_X, y: g };
        state.finish = {
          x: RUNWAY_X + 48,
          y: g,
          w: 52,
          h: Math.round(STAND_H * 1.15),
        };
        state.blend = null;
        state.jungleOrigin = 0;
        state.sectionOrigin = 0;
        state.sectionLen = RUNWAY_X + 48;
      } else {
        state.runway = null;
        state.finish = null;
        state.cityCut = 0;
        const blendW = Math.max(WORLD_BLEND_W_MIN, Math.round((viewW() || 390) * WORLD_BLEND_SCREENS));
        const blendStart = state._desertCut || 6948;
        const blendEnd = blendStart + blendW;
        const blendMid = blendStart + Math.floor(blendW * 0.48);
        state.blend = { start: blendStart, mid: blendMid, end: blendEnd, w: blendW };
        state.jungleOrigin = blendEnd;
        state.sectionOrigin = 0;
        state.sectionLen = blendMid;
        state.enteredJungle = false;
        appendJungleWorld(blendEnd);
        // Jungle animals stay in the jungle. The blend corridor itself stays clear.
        const seamR = blendEnd;
        state.cheetahs = (state.cheetahs || []).filter((ch) => ch.x >= seamR);
        state.frogs = (state.frogs || []).filter((fr) => fr.x >= seamR);
      }
    }

    /**
     * Build jungle stage content.
     * @param {{ originX?: number, replace?: boolean }} [opts]
     *   originX — world X offset (seamless append after desert blend)
     *   replace — true clears desert actors (standalone ?stage=2); false merges
     */
    function buildJungleLevel(opts) {
      const origin = (opts && opts.originX) || 0;
      const replace = !opts || opts.replace !== false;
      const L = LEVELS[1];
      const g = state.groundY;
      const solids = [];
      const cheetahs = [];
      const frogs = [];
      const props = [];
      const boxes = [];
      const markers = [];
      const rnd = makeDesertRng(DESERT_SEED + 38);
      const ox = (v) => v + origin;

      if (replace) {
        // Standalone jungle boot: clear desert-only actors
        state.skyShip = null;
        state.climbs = [];
        state.scorpions = [];
        state.boxes = [];
        state.pickups = [];
        state.hazards = [];
        state.overheads = [];
        state.blend = null;
        state.jungleOrigin = 0;
        state.sectionOrigin = 0;
        state.sectionLen = RUNWAY_X + 48;
        state.enteredJungle = true;
      }

      // Tight hitboxes matching art (slightly inset vs visual draw size)
      const chestH = 96;
      const chestW = 118;
      const headH = 112;
      const headW = 100;

      // v41: space jungle solids like desert — no top-to-top chains
      const JUNGLE_MIN_CLEAR = 400;
      const early = [
        { x: 680, kind: 'chest' },
        { x: 1550, kind: 'head' },
        { x: 2500, kind: 'chest' },
        { x: 3450, kind: 'head' },
      ];
      early.forEach((r, n) => {
        const isChest = r.kind === 'chest';
        const w = isChest ? chestW : headW;
        const h = isChest ? chestH : headH;
        solids.push({
          x: ox(r.x),
          y: g - h,
          w,
          h,
          kind: isChest ? 'treasure' : 'stone-head',
          variant: n % 3,
          solid: true,
          oneWay: false,
        });
        markers.push({ x: ox(r.x), w, h });
      });

      const tokenHeadX = ox(5600);
      const tokenChestX = tokenHeadX - (chestW + JUNGLE_MIN_CLEAR);
      let x = ox(4200);
      let n = early.length;
      const localRunway = ox(RUNWAY_X);
      while (x < localRunway - 280) {
        // Leave a clear band for the token pedestal pair (placed after the loop)
        if (
          x + chestW > tokenChestX - JUNGLE_MIN_CLEAR &&
          x < tokenHeadX + headW + JUNGLE_MIN_CLEAR
        ) {
          x = tokenHeadX + headW + JUNGLE_MIN_CLEAR + 40;
          continue;
        }
        n += 1;
        const placed = markers.length;
        const isChest = placed % 2 === 0;
        const tall = !isChest && rnd() < L.tallChance;
        const h = isChest ? chestH : tall ? headH : Math.round(headH * 0.82);
        const w = isChest ? chestW : tall ? headW : Math.round(headW * 0.9);
        solids.push({
          x,
          y: g - h,
          w,
          h,
          kind: isChest ? 'treasure' : 'stone-head',
          variant: n % 3,
          solid: true,
          oneWay: false,
        });
        markers.push({ x, w, h });
        const gapBump = Math.floor(rnd() * 64);
        x += Math.max(JUNGLE_MIN_CLEAR + w, L.gap + 140 + (n % 5) * 24 + gapBump);
      }

      // Token pedestal: chest then head with a full clear gap (no top-to-top)
      solids.push({
        x: tokenChestX,
        y: g - chestH,
        w: chestW,
        h: chestH,
        kind: 'treasure',
        variant: 2,
        solid: true,
        oneWay: false,
      });
      markers.push({
        x: tokenChestX,
        w: chestW,
        h: chestH,
      });
      solids.push({
        x: tokenHeadX,
        y: g - headH,
        w: headW,
        h: headH,
        kind: 'stone-head',
        variant: 1,
        solid: true,
        oneWay: false,
        tokenPedestal: true,
      });
      markers.push({ x: tokenHeadX, w: headW, h: headH });
      // Keep markers sorted for cheetah/frog span placement
      markers.sort((a, b) => a.x - b.x);

      // One animal group per gap between safety objects.
      // Cheetahs are the usual patrol (one per gap, like a desert scorpion).
      // Every 5th gap gets exactly two frogs instead. A running jump clears
      // about 280px; a walked gap can be longer, but a span past 900px is
      // left empty so the player is not trapped in a gap they cannot cross.
      const CHEETAH_MAX_GAP = 900;
      markers.sort((a, b) => a.x - b.x);
      let animalGaps = 0;
      for (let i = 0; i < markers.length - 1; i++) {
        const a = markers[i];
        const b = markers[i + 1];
        const open = b.x - (a.x + a.w);
        const overhang = Math.round((CHEETAH_DRAW_W - CHEETAH_W) / 2);
        const left = a.x + a.w + overhang + 6;
        const right = b.x - overhang - 6;
        if (right - left < CHEETAH_W + 36) continue;
        if (open > CHEETAH_MAX_GAP) continue;
        if (a.x - origin > RUNWAY_X - 400) continue;
        const early = a.x < origin + 1600;
        const frogGap = !early && animalGaps % 5 === 4;
        animalGaps += 1;
        if (frogGap) {
          const mid = left + Math.floor((right - left) / 2);
          const halves = [
            [left + 10, mid - 10],
            [mid + 10, right - 10],
          ];
          for (let fi = 0; fi < halves.length; fi++) {
            const frLeft = halves[fi][0];
            const frRight = halves[fi][1];
            if (frRight - frLeft < FROG_W + 24) continue;
            frogs.push({
              x: frLeft + 16,
              y: g - FROG_H,
              w: FROG_W,
              h: FROG_H,
              baseY: g - FROG_H,
              left: frLeft,
              right: frRight,
              facing: fi === 0 ? 1 : -1,
              phase: 'pause',
              phaseT: (i * 2 + fi) * 160,
              hopT: 0,
              hopDur: 420,
              fromX: frLeft + 16,
              toX: frLeft + 16,
              frame: 0,
              kind: 'frog',
              surfaceY: g,
            });
          }
        } else {
          const speed = 2.86 + (i % 4) * 0.293;
          // Start far enough into the gap that the jungle spawn (origin+70) is clear.
          const startX = Math.min(right - CHEETAH_W - 12, left + Math.max(24, Math.floor(open * 0.28)));
          cheetahs.push({
            x: startX,
            y: g - CHEETAH_H,
            w: CHEETAH_W,
            h: CHEETAH_H,
            vx: i % 2 === 0 ? speed : -speed,
            left,
            right,
            walkT: i * 0.6,
            kind: 'cheetah',
            surfaceY: g,
            dead: false,
            vy: 0,
            flip: 0,
          });
        }
      }

      const already = (state.tokensGot | 0) >= 2 || !!(state.jungleTokenGot);
      // Prefer keeping desert ship coin until jungle; only set jungle coin when
      // replacing or when desert coin is already collected / absent.
      if (replace || !state.deckCoin || state.deckCoin.collected || state.deckCoin.jungle) {
        state.deckCoin = {
          ox: 0,
          oy: 0,
          x: tokenHeadX + headW * 0.5 - COIN_H * 0.5,
          y: g - headH - COIN_H - 8,
          w: COIN_H,
          h: COIN_H,
          collected: already,
          onStern: false,
          jungle: true,
        };
        state.jungleTokenGot = !!already;
      }

      // Rain clouds: same art as desert, but ONLY in open gaps between solids
      // (never above chest/head — jump-bonk trap). First panther cloud gets a
      // cheetah/frog-free safe zone underneath.
      const cloudY = Math.max(8, g - CLOUD_TOP_OFFSET);
      const jPads = markers.map((m) => ({ left: m.x - 28, right: m.x + m.w + 28 }));
      const jOverlap = (x0, x1) => jPads.some((o) => x0 < o.right && x1 > o.left);
      let firstPantherCloud = null;
      let pantherPlaced = false;
      for (let i = 0; i < markers.length - 1; i++) {
        const left = markers[i].x + markers[i].w + 72;
        const right = markers[i + 1].x - 72;
        const span = right - left;
        if (span < CLOUD_W * 3 + 60) continue;
        if (markers[i].x < origin + 900) continue; // keep seam air clear
        if (i % 2 !== 0) continue;
        const step = CLOUD_W + 24;
        const count = Math.min(3, Math.max(2, Math.floor((span - 40) / step)));
        const used = count * step - 24;
        const startX = left + Math.floor((span - used) / 2);
        const givePanther = !pantherPlaced && markers[i].x > origin + 2000;
        for (let ci = 0; ci < count; ci++) {
          const cx = startX + ci * step;
          if (jOverlap(cx, cx + CLOUD_W)) continue;
          const isPanther = givePanther && ci === Math.floor(count / 2);
          const box = {
            x: cx,
            y: cloudY,
            w: CLOUD_W,
            h: CLOUD_H,
            hit: false,
            bounce: 0,
            platform: false,
            kind: 'cloud',
            rain: true,
            power: isPanther ? 'panther' : null,
            bobPhase: ci % 2 === 0 ? 0 : Math.PI,
            bobAmp: CLOUD_BOB,
          };
          boxes.push(box);
          if (isPanther) {
            pantherPlaced = true;
            firstPantherCloud = box;
          }
        }
      }
      if (!pantherPlaced) {
        for (let i = 0; i < markers.length - 1 && !pantherPlaced; i++) {
          const left = markers[i].x + markers[i].w + 90;
          const right = markers[i + 1].x - 90;
          if (right - left < CLOUD_W + 40) continue;
          if (markers[i].x < origin + 1800) continue;
          const cx = left + Math.floor((right - left - CLOUD_W) / 2);
          if (jOverlap(cx, cx + CLOUD_W)) continue;
          const box = {
            x: cx,
            y: cloudY,
            w: CLOUD_W,
            h: CLOUD_H,
            hit: false,
            bounce: 0,
            platform: false,
            kind: 'cloud',
            rain: true,
            power: 'panther',
            bobPhase: 0,
            bobAmp: CLOUD_BOB,
          };
          boxes.push(box);
          pantherPlaced = true;
          firstPantherCloud = box;
        }
      }
      // Match the desert's playable run: from the jungle spawn (origin+70)
      // to this finish equals x 70 to the desert fade.
      const desertPlayLen = (state._desertCut || 6948) - 70;
      const jungleEnd = origin + 70 + desertPlayLen;
      const keepBeforeEnd = (o) => o.x < jungleEnd;
      for (let i = solids.length - 1; i >= 0; i--) {
        if (!keepBeforeEnd(solids[i])) solids.splice(i, 1);
      }
      for (let i = props.length - 1; i >= 0; i--) {
        if (!keepBeforeEnd(props[i])) props.splice(i, 1);
      }
      for (let i = boxes.length - 1; i >= 0; i--) {
        if (!keepBeforeEnd(boxes[i])) boxes.splice(i, 1);
      }
      const keptSafety = solids
        .filter((s) => s.kind === 'treasure' || s.kind === 'stone-head')
        .sort((a, b) => a.x - b.x);
      const lastSafe = keptSafety.length ? keptSafety[keptSafety.length - 1] : null;
      const finalOpen = lastSafe ? jungleEnd - (lastSafe.x + lastSafe.w) : 0;
      const tooWideFinal = finalOpen > 320;
      const dropAnimal = (en) => {
        if (en.x >= jungleEnd) return true;
        if (en.right > jungleEnd) return true;
        if (
          tooWideFinal &&
          lastSafe &&
          en.right > lastSafe.x + lastSafe.w + 8
        ) {
          return true;
        }
        return false;
      };
      for (let i = cheetahs.length - 1; i >= 0; i--) {
        if (dropAnimal(cheetahs[i])) cheetahs.splice(i, 1);
      }
      for (let i = frogs.length - 1; i >= 0; i--) {
        if (dropAnimal(frogs[i])) frogs.splice(i, 1);
      }
      const bones = buildJungleBones(origin, solids).filter((b) => b.x < jungleEnd);
      state._jungleEnd = jungleEnd;

      if (replace) {
        state.solids = solids;
        state.cheetahs = cheetahs;
        state.frogs = frogs;
        state.props = props;
        state.fossils = bones;
        state.scorpions = [];
        state.skyShip = null;
        state.climbs = [];
        state.boxes = boxes;
        state.pickups = [];
      } else {
        state.solids = (state.solids || []).concat(solids);
        state.cheetahs = (state.cheetahs || []).concat(cheetahs);
        state.frogs = (state.frogs || []).concat(frogs);
        state.props = (state.props || []).concat(props);
        state.fossils = (state.fossils || []).concat(bones);
        state.boxes = (state.boxes || []).concat(boxes);
        // Keep desert pickups; do not add parked bikes
      }

      // Flagpole is the 100% point. A short runway continues past it, then a hard cut into the city peek.
      const cityCut = jungleEnd + 96;
      state.cityCut = cityCut;
      state.runway = { x: jungleEnd - 36, w: cityCut - (jungleEnd - 36), y: g };
      state.finish = {
        x: jungleEnd,
        y: g,
        w: 16,
        h: Math.round(STAND_H * 1.15),
      };
      state.plane = null;
      state.cutscene = null;
    }

    /** Append jungle after the desert blend corridor (continuous world). */
    function appendJungleWorld(originX) {
      buildJungleLevel({ originX: originX || 0, replace: false });
    }

    /** Jungle dirt decor: subtle roots + mossy stones (no desert fossils / tan squares). */
    function buildJungleBones(originX, solids) {
      const bones = [];
      const origin = originX || 0;
      const rnd = makeDesertRng(DESERT_SEED + 99);
      const blocked = (solids || []).filter(
        (s) => s.kind === 'treasure' || s.kind === 'stone-head'
      );
      let x = origin + 400;
      const end = origin + LEVEL_LEN - 200;
      while (x < end) {
        const roll = rnd();
        const kind = roll < 0.45 ? 'root' : roll < 0.75 ? 'stone' : 'moss';
        const under = blocked.some((s) => x + 20 > s.x - 8 && x < s.x + s.w + 8);
        if (!under) {
          bones.push({
            x,
            yOff: Math.floor(rnd() * 36),
            kind,
            layer: 'dirt',
            jungle: true,
          });
        }
        x += 380 + Math.floor(rnd() * 420);
      }
      return bones;
    }

    function drawJungleDirtDecor(kind, sx, sy) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(sx, sy);
      if (kind === 'root') {
        ctx.fillStyle = '#3a2210';
        ctx.fillRect(0, 4, 18, 3);
        ctx.fillRect(2, 2, 4, 5);
        ctx.fillRect(10, 5, 3, 6);
        ctx.fillRect(14, 1, 5, 3);
        ctx.fillStyle = '#2a1808';
        ctx.fillRect(4, 5, 10, 1);
      } else if (kind === 'stone') {
        ctx.fillStyle = '#4a5040';
        ctx.fillRect(1, 3, 10, 6);
        ctx.fillRect(8, 5, 7, 5);
        ctx.fillStyle = '#6a7060';
        ctx.fillRect(3, 4, 3, 2);
        ctx.fillStyle = '#2a3028';
        ctx.fillRect(2, 8, 8, 1);
      } else {
        // moss clump
        ctx.fillStyle = '#2f5a28';
        ctx.fillRect(2, 4, 8, 4);
        ctx.fillRect(6, 2, 6, 4);
        ctx.fillStyle = '#3f7a38';
        ctx.fillRect(4, 3, 3, 2);
      }
      ctx.restore();
    }

    function buildGenericLevel(idx) {
      const L = LEVELS[idx];
      const hazards = [];
      const overheads = [];
      const climbs = [];
      const boxes = [];
      const g = state.groundY;
      let x = 520;
      let n = 0;
      while (x < RUNWAY_X - 120) {
        n += 1;
        const tall = Math.random() < L.tallChance;
        const h = tall ? 50 : 28 + (n % 3) * 6;
        const w = tall ? 32 : 24;
        hazards.push({
          x,
          y: g - h,
          w,
          h,
          kind: tall ? 2 : n % 2,
          baseX: x,
          phase: n * 0.7,
          moving: !!L.moving && n % 2 === 0,
          amp: L.moveAmp || 0,
          small: h <= 34,
        });
        if (L.double && n % 4 === 0) {
          hazards.push({
            x: x + 52,
            y: g - 24,
            w: 22,
            h: 24,
            kind: 1,
            baseX: x + 52,
            phase: n,
            moving: false,
            amp: 0,
            small: true,
          });
        }
        if (n % 5 === 0) {
          overheads.push({ x: x + 40, y: g - 52, w: 78, h: 16, kind: 'beam' });
        }
        if (n % 7 === 0) {
          const cx = x + 90;
          climbs.push({ x: cx, y: g - 120, w: 18, h: 120, topY: g - 120 });
          overheads.push({
            x: cx - 10,
            y: g - 128,
            w: 70,
            h: 14,
            kind: 'ledge',
            solidTop: true,
          });
        }
        x += L.gap + (n % 5) * 10;
      }
      (L.boxes || []).forEach((bx, i) => {
        boxes.push({
          x: bx,
          y: g - 130 - (i % 2) * 18,
          w: 34,
          h: 34,
          hit: false,
          power: L.power,
          bounce: 0,
        });
      });
      state.hazards = hazards;
      state.solids = [];
      state.scorpions = [];
      state.props = [];
      state.overheads = overheads;
      state.climbs = climbs;
      state.boxes = boxes;
      state.pickups = [];
      state.runway = { x: RUNWAY_X, w: LEVEL_LEN - RUNWAY_X, y: g };
      state.finish = null;
      state.plane =
        !DESERT_ONLY && idx >= LEVELS.length - 1
          ? { x: LEVEL_LEN - 280, y: g - 64, w: 148, h: 56, angle: 0 }
          : null;
      state.cutscene = null;
    }

    function buildLevel(idx) {
      state.cheetahs = [];
      state.frogs = [];
      if (idx === 0) buildDesertLevel();
      else if (idx === 1) buildJungleLevel();
      else buildGenericLevel(idx);
    }

    function resetPlayer() {
      state.player = {
        x: 70,
        y: state.groundY - STAND_H,
        w: STAND_W,
        h: STAND_H,
        vx: 0,
        vy: 0,
        onGround: true,
        ducking: false,
        climbing: false,
        visible: true,
      };
      state.camsX = 0;
      state.camsY = 0;
      state.camFloorY = state.groundY;
      state._camFromLow = true;
      state.jumpLatch = false;
      state.jumpBufferUntil = 0;
      state.lastGroundedAt = Date.now();
      state.holdMoveSince = 0;
      state.facing = 1;
      state.power = null;
      state.mount = null;
      state.pendingBike = false;
      state.pendingPanther = false;
      state.bikePoof = null;
      state.jumpAnim = null;
      state.animT = 0;
      state.animDist = 0;
      state.walkStopT = 0;
      state.walkStopFrame = 0;
      state.invulnUntil = 0;
      state.pickupGlowUntil = 0;
      state.cutscene = null;
      startSectionClock();
      if (state._resetClearsTokens) {
        state.tokenGot = false;
        state.tokensGot = 0;
        state.jungleTokenGot = false;
        if (state.deckCoin) state.deckCoin.collected = false;
        state._resetClearsTokens = false;
      } else if (state.deckCoin) {
        // Death / mid-run respawn: keep tokens; hide coin if already banked
        if (state.deckCoin.jungle) {
          state.deckCoin.collected =
            !!(state.jungleTokenGot) || (state.tokensGot | 0) >= 2;
        } else {
          state.deckCoin.collected = !!(state.tokenGot || (state.tokensGot | 0) > 0);
        }
      }
      updateHud();
    }

    function setDuck(p, want) {
      if (want && !p.ducking && p.onGround && !p.climbing && !state.power) {
        p.ducking = true;
        p.h = DUCK_H;
        p.y = state.groundY - DUCK_H;
      } else if (!want && p.ducking) {
        const probe = { x: p.x, y: state.groundY - STAND_H, w: p.w, h: STAND_H - DUCK_H };
        const blocked = state.overheads.some((o) => aabb(probe, o));
        if (!blocked) {
          p.ducking = false;
          p.h = STAND_H;
          p.y = state.groundY - STAND_H;
        }
      }
    }

    /** Fresh 1:20 for the section that is starting (desert, jungle, or a later stage). */
    function startSectionClock() {
      state.levelStartedAt = Date.now();
    }

    function levelLeftMs() {
      return Math.max(0, LEVEL_TIME_MS - (Date.now() - state.levelStartedAt));
    }

    // Tiny 5x7 pixel glyphs for the gameplay HUD (local, no font CDN).
    // Rows are bit masks; bit 4 is the leftmost pixel.
    const HUD_GLYPH_W = 5;
    const HUD_GLYPH_H = 7;
    const HUD_GLYPHS = {
      '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
      '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
      '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
      '3': [0x0e, 0x11, 0x01, 0x06, 0x01, 0x11, 0x0e],
      '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
      '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
      '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
      '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
      '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
      '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
      A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
      E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
      F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
      I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
      K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
      L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
      M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
      N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
      O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
      S: [0x0e, 0x11, 0x10, 0x0e, 0x01, 0x11, 0x0e],
      T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
      U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
      V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
      '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x13, 0x03],
      '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
      ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
      ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
    };

    function drawHudGlyph(hctx, ch, x, y, scale, color) {
      const g = HUD_GLYPHS[ch] || HUD_GLYPHS[' '];
      hctx.fillStyle = color;
      for (let row = 0; row < HUD_GLYPH_H; row++) {
        const bits = g[row];
        for (let col = 0; col < HUD_GLYPH_W; col++) {
          if (bits & (1 << (HUD_GLYPH_W - 1 - col))) {
            hctx.fillRect(x + col * scale, y + row * scale, scale, scale);
          }
        }
      }
    }

    function drawHudText(hctx, text, x, y, scale, color) {
      let cx = x;
      const gap = scale;
      const advance = HUD_GLYPH_W * scale + gap;
      for (const raw of String(text)) {
        const ch = raw.toUpperCase();
        drawHudGlyph(hctx, ch, cx, y, scale, color);
        cx += advance;
      }
      return cx;
    }

    function hudTextWidth(text, scale) {
      const n = String(text).length;
      if (!n) return 0;
      return n * (HUD_GLYPH_W * scale + scale) - scale;
    }

    function stageProgress() {
      const p = state.player;
      const origin = state.sectionOrigin || 0;
      const finishX = state.finish
        ? state.finish.x
        : origin + (state.sectionLen || RUNWAY_X + 48);
      const x = p ? p.x + p.w * 0.5 : origin;
      return Math.max(0, Math.min(1, (x - origin) / Math.max(1, finishX - origin)));
    }

    /** Once per run: crossing desert→jungle blend mid grants +1 life (cap 3). */
    function maybeEnterJungleSeamless() {
      if (DESERT_ONLY || state.enteredJungle) return;
      const blend = state.blend;
      const p = state.player;
      if (!blend || !p) return;
      const midX = p.x + p.w * 0.5;
      if (midX < blend.mid) return;
      // Continuous world: same physics, no stop and no respawn. Do NOT swap to
      // standalone jungle (levelIndex 1). The jungle gets its own fresh 1:20.
      startSectionClock();
      state.enteredJungle = true;
      state.sectionOrigin = state.jungleOrigin || blend.end;
      state.sectionLen = state.finish && state.finish.x
        ? state.finish.x - (state.jungleOrigin || blend.end)
        : RUNWAY_X + 48;
      if (!state.jungleLifeGranted) {
        state.jungleLifeGranted = true;
        state.lives = Math.min(MAX_LIVES, (state.lives | 0) + 1);
        state.livesPulseUntil = Date.now() + 900;
        pushInput('jungle_life_bonus');
      }
      // Swap to jungle token once desert ship coin is done / absent
      if (!state.deckCoin || state.deckCoin.collected || !state.deckCoin.jungle) {
        // jungle coin already placed by appendJungleWorld when desert coin collected
      }
      updateHud();
      pushInput('jungle_enter');
      enforceNoJungleBike();
    }

    /** Drop any dirt bike that has crossed into the jungle. Panther is left alone. */
    function stripJungleBikePickups() {
      const line = state.jungleOrigin || (state.blend && state.blend.end) || 0;
      if (!line) return;
      state.pickups = (state.pickups || []).filter((pk) => !(pk.power === 'bike' && pk.x + (pk.w || 0) > line - 8));
    }

    function beginJungleBikeKick() {
      const p = state.player;
      if (!p) return;
      if (state.mount && state.mount.junglePoof) return;
      const facing = (state.mount && state.mount.facing) || state.facing || 1;
      const surf = state.groundY;
      state.mount = {
        dir: -1,
        t: 0,
        dur: MOUNT_MS,
        facing,
        bikeX: p.x + Math.floor(p.w / 2) - 59,
        bikeY: surf - 56,
        bikeW: 118,
        bikeH: 56,
        surfaceY: surf,
        kind: 'bike',
        junglePoof: true,
      };
      state.power = null;
      state.pendingBike = false;
      state.keys.left = false;
      state.keys.right = false;
      state.keys.jump = false;
      p.vx = 0;
      p.vy = 0;
      pushInput('jungle_bike_off');
      updateHud();
    }

    function enforceNoJungleBike() {
      if (DESERT_ONLY || !state.enteredJungle) return;
      stripJungleBikePickups();
      const m = state.mount;
      if (m && m.kind === 'panther') return;
      if (state.power === 'panther' && !state.pendingBike) return;
      if (m && m.junglePoof) return;
      const onBike = state.power === 'bike' || state.pendingBike || (m && m.kind !== 'panther');
      if (onBike) beginJungleBikeKick();
    }

    function drawHudProgress(hctx, x, y, w, h, progress) {
      // Track
      hctx.fillStyle = '#1a2230';
      hctx.fillRect(x, y, w, h);
      hctx.fillStyle = '#000';
      hctx.fillRect(x, y, w, 1);
      hctx.fillRect(x, y + h - 1, w, 1);
      hctx.fillRect(x, y, 1, h);
      hctx.fillRect(x + w - 1, y, 1, h);
      // Fill behind rider
      const filled = Math.round((w - 4) * progress);
      hctx.fillStyle = '#3d5a2e';
      hctx.fillRect(x + 2, y + 2, filled, h - 4);
      // Checkpoint ticks: start, landmark, mid, finish (relative to sectionOrigin)
      const origin = state.sectionOrigin || 0;
      const finishX = state.finish
        ? state.finish.x
        : origin + (state.sectionLen || RUNWAY_X + 48);
      let markA;
      if (state.levelIndex === 1 || state.enteredJungle) {
        const coinX =
          state.deckCoin && state.deckCoin.jungle
            ? state.deckCoin.x + state.deckCoin.w * 0.5
            : origin + (finishX - origin) * 0.42;
        markA = coinX;
      } else {
        markA =
          state.skyShip != null
            ? state.skyShip.x + state.skyShip.w * 0.5
            : origin + (finishX - origin) * 0.38;
      }
      const span = Math.max(1, finishX - origin);
      const shipT = Math.max(0.08, Math.min(0.7, (markA - origin) / span));
      const midT = Math.max(shipT + 0.08, Math.min(0.92, shipT + (1 - shipT) * 0.5));
      const ticks = [0, shipT, midT, 1];
      hctx.fillStyle = '#7a8699';
      for (const t of ticks) {
        const tx = x + 2 + Math.round((w - 4) * t);
        hctx.fillRect(tx, y + 1, 1, h - 2);
      }
      // Finish flag
      const fx = x + w - 7;
      hctx.fillStyle = '#c8c8c8';
      hctx.fillRect(fx, y - 1, 1, h + 1);
      hctx.fillStyle = '#e8e8e8';
      hctx.fillRect(fx + 1, y, 4, 3);
      hctx.fillStyle = '#222';
      hctx.fillRect(fx + 2, y + 1, 1, 1);
      hctx.fillRect(fx + 4, y + 2, 1, 1);
      // Tiny rider / bike marker
      const mx = x + 2 + Math.round((w - 10) * progress);
      const my = y + Math.floor(h / 2) - 3;
      hctx.fillStyle = '#f0d060';
      hctx.fillRect(mx + 1, my + 2, 5, 2); // bike body
      hctx.fillStyle = '#222';
      hctx.fillRect(mx, my + 3, 2, 2); // rear wheel
      hctx.fillRect(mx + 5, my + 3, 2, 2); // front wheel
      hctx.fillStyle = '#ffe8a0';
      hctx.fillRect(mx + 2, my, 2, 3); // rider
    }

    function resizeHudCanvas() {
      if (!hudCanvas || !hudCtx) return;
      const cssW = Math.max(180, Math.floor(hudCanvas.clientWidth || overlay.clientWidth || 390));
      const cssH = Math.max(36, Math.floor(hudCanvas.clientHeight || 48));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = Math.max(1, Math.round(cssW * dpr));
      const bh = Math.max(1, Math.round(cssH * dpr));
      if (hudCanvas.width !== bw || hudCanvas.height !== bh) {
        hudCanvas.width = bw;
        hudCanvas.height = bh;
      }
      hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hudCtx.imageSmoothingEnabled = false;
    }

    function drawPixelHud() {
      if (!hudCanvas || !hudCtx) return;
      resizeHudCanvas();
      const w = hudCanvas.clientWidth || 390;
      const h = 48;
      hudCtx.clearRect(0, 0, w, h);
      hudCtx.fillStyle = '#0c1018';
      hudCtx.fillRect(0, 0, w, h);

      const left = levelLeftMs();
      const sec = Math.ceil(left / 1000);
      const clock =
        String(Math.floor(sec / 60)) + ':' + String(sec % 60).padStart(2, '0');
      const tokens = Math.max(0, Math.min(TOKEN_TOTAL, state.tokensGot | 0));
      const lives = Math.max(0, state.lives | 0);
      const tokenStr = '% TOKENS ' + tokens + '/' + TOKEN_TOTAL;
      const livesStr = 'LIVES ' + lives + '/' + MAX_LIVES;
      const low = left < 10000;

      // Timer noticeably bigger than side labels, never overlapping them.
      // Close is position:absolute over the bar; reserve its hit target only.
      const closePad = 34;
      const pad = 4;
      const gap = 4;
      let sideScale = 2;
      let timerScale = w >= 560 ? 4 : 3;
      const sideY = 5;
      let tokenW = hudTextWidth(tokenStr, sideScale);
      let livesW = hudTextWidth(livesStr, sideScale);
      let livesX = Math.max(pad, w - livesW - closePad);
      let leftBound = pad + tokenW + gap;
      let rightBound = livesX - gap;
      let band = rightBound - leftBound;
      let clockW = hudTextWidth(clock, timerScale);
      // Prefer a big timer; if the band is too tight, drop side scale first, then timer.
      if (clockW > band && sideScale > 1) {
        sideScale = 1;
        tokenW = hudTextWidth(tokenStr, sideScale);
        livesW = hudTextWidth(livesStr, sideScale);
        livesX = Math.max(pad, w - livesW - closePad);
        leftBound = pad + tokenW + gap;
        rightBound = livesX - gap;
        band = rightBound - leftBound;
      }
      while (timerScale > 2 && clockW > band) {
        timerScale -= 1;
        clockW = hudTextWidth(clock, timerScale);
      }
      let clockX = Math.round((leftBound + rightBound - clockW) * 0.5);
      if (clockX < leftBound) clockX = leftBound;
      if (clockX + clockW > rightBound) clockX = Math.max(leftBound, rightBound - clockW);
      const timerY = timerScale >= 4 ? 2 : 4;

      drawHudText(hudCtx, tokenStr, pad, sideY, sideScale, '#f2d56b');
      drawHudText(hudCtx, clock, clockX, timerY, timerScale, low ? '#ff6b4a' : '#ffffff');
      {
        const pulse = state.livesPulseUntil && Date.now() < state.livesPulseUntil;
        drawHudText(hudCtx, livesStr, livesX, sideY, sideScale, pulse ? '#ffe08a' : '#9fd0ff');
      }

      const progress = stageProgress();
      drawHudProgress(hudCtx, pad, 30, Math.max(40, w - closePad - pad), 12, progress);
    }

    function updateHud() {
      const levelEl = overlay.querySelector('[data-ccg-level]');
      if (levelEl) levelEl.textContent = LEVELS[state.levelIndex].name;
      const tokens = Math.max(0, Math.min(TOKEN_TOTAL, state.tokensGot | 0));
      if (livesEl) livesEl.textContent = 'LIVES ' + state.lives + '/' + MAX_LIVES;
      if (tokenEl) tokenEl.textContent = '% TOKENS ' + tokens + '/' + TOKEN_TOTAL;
      const left = levelLeftMs();
      const s = Math.ceil(left / 1000);
      const clock =
        'TIME ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (clockEl) {
        clockEl.textContent = clock;
        clockEl.classList.toggle('is-low', left < 10000);
      }
      if (powerEl) {
        powerEl.textContent =
          state.power === 'bike'
            ? 'DIRT BIKE'
            : state.power === 'panther'
              ? 'PANTHER'
              : state.power === 'skate'
                ? 'SKATEBOARD'
                : 'FOOT';
      }
      drawPixelHud();
    }

    function hidePanel() {
      panel.hidden = true;
      if (state.countdownId) {
        clearInterval(state.countdownId);
        state.countdownId = null;
      }
    }

    function showPanel(title, msg, opts = {}) {
      state.running = false;
      panel.hidden = false;
      panel.querySelector('[data-ccg-title]').textContent = title;
      const msgEl = panel.querySelector('[data-ccg-msg]');
      msgEl.textContent = msg;
      msgEl.classList.toggle('is-small', !!opts.smallMsg);
      const codeEl = panel.querySelector('[data-ccg-code]');
      const expireEl = panel.querySelector('[data-ccg-expire]');
      const apply = panel.querySelector('[data-ccg-apply]');
      const retry = panel.querySelector('[data-ccg-retry]');
      codeEl.hidden = !(opts.code || opts.comingSoon);
      expireEl.hidden = !opts.endsAt;
      apply.hidden = !opts.checkoutUrl;
      retry.hidden = !!opts.hideRetry;
      if (opts.comingSoon) {
        codeEl.hidden = false;
        codeEl.textContent = isStaticDemo
          ? 'DEMO CLEAR. No store code in this build.'
          : 'CODE COMING SOON';
      } else if (opts.code) codeEl.textContent = opts.code;
      if (opts.checkoutUrl) {
        apply.href = opts.checkoutUrl;
        apply.hidden = false;
      }
      if (opts.endsAt) {
        const ends = new Date(opts.endsAt).getTime();
        const tick = () => {
          const left = Math.max(0, ends - Date.now());
          const sec = Math.floor(left / 1000);
          expireEl.hidden = false;
          expireEl.textContent =
            'YOU HAVE ' +
            String(Math.floor(sec / 60)).padStart(2, '0') +
            ':' +
            String(sec % 60).padStart(2, '0') +
            ' TO USE THIS CODE';
          if (left <= 0 && state.countdownId) {
            clearInterval(state.countdownId);
            state.countdownId = null;
          }
        };
        tick();
        if (state.countdownId) clearInterval(state.countdownId);
        state.countdownId = setInterval(tick, 250);
      }
      let back = panel.querySelector('[data-ccg-back]');
      if (!back) {
        back = document.createElement('button');
        back.type = 'button';
        back.className = 'ccps1-game__back';
        back.setAttribute('data-ccg-back', '');
        back.textContent = 'BACK TO CHARACTER SELECT';
        panel.querySelector('.ccps1-game__actions').appendChild(back);
        back.addEventListener('click', () => returnToCharacterSelect());
      }
      back.hidden = !opts.backToSelect;
      if (state.winReturnId) {
        clearTimeout(state.winReturnId);
        state.winReturnId = null;
      }
      if (opts.backToSelect) {
        state.winReturnId = setTimeout(() => returnToCharacterSelect(), 6000);
      }
    }

    function returnToCharacterSelect() {
      if (state._leftSelect) return;
      state._leftSelect = true;
      if (state.winReturnId) {
        clearTimeout(state.winReturnId);
        state.winReturnId = null;
      }
      close();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function triesBannerCopy(n) {
      const left = Math.max(0, Number(n) || 0);
      if (left === 1) return '1 TRY LEFT';
      return `${left} TRIES LEFT`;
    }

    function hideBanner() {
      const node = overlay.querySelector('[data-ccg-banner]');
      if (node) {
        node.hidden = true;
        node.classList.remove('is-in');
      }
      const hint = overlay.querySelector('[data-ccg-banner-hint]');
      if (hint) hint.hidden = false;
      if (state.bannerResolve) {
        const resolve = state.bannerResolve;
        state.bannerResolve = null;
        state.banner = null;
        resolve();
      } else {
        state.banner = null;
      }
    }

    /** Big centered retro overlay inside the game screen. Resolves after ms or on tap/click/key. */
    function showBanner(text, ms, opts) {
      hideBanner();
      const skippable = !opts || opts.skippable !== false;
      const node = overlay.querySelector('[data-ccg-banner]');
      const textEl = overlay.querySelector('[data-ccg-banner-text]');
      const hint = overlay.querySelector('[data-ccg-banner-hint]');
      if (textEl) textEl.textContent = text;
      if (hint) hint.hidden = !skippable;
      if (node) {
        node.classList.remove('is-in');
        node.hidden = false;
        // Retrigger pop-in on every show (including back-to-back tries banners).
        void node.offsetWidth;
        node.classList.add('is-in');
      }
      state.banner = {
        text,
        until: Date.now() + Math.max(200, ms || 1500),
        skippable,
      };
      clearKeys();
      return new Promise((resolve) => {
        state.bannerResolve = resolve;
      });
    }

    function clearKeys() {
      state.keys.left = false;
      state.keys.right = false;
      state.keys.up = false;
      state.keys.down = false;
      state.keys.jump = false;
      state.keys.action = false;
      state.jumpLatch = false;
      state.jumpBufferUntil = 0;
    }

    function skipBanner() {
      if (!state.banner || !state.banner.skippable) return;
      hideBanner();
    }

    /** Out of tries: advance reward round server-side, close back to character select. */
    async function showOutOfTries() {
      state.running = false;
      state.death = null;
      state.canReplay = true;
      hidePanel();
      hideIntro();
      hideBanner();
      try {
        if (!state.alreadyWon) await requestReplay(true);
      } catch (_) {}
      close(true);
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function showIntro() {
      state.intro = true;
      state.running = false;
      hidePanel();
      const intro = overlay.querySelector('[data-ccg-intro]');
      if (intro) intro.hidden = false;
      const hint = overlay.querySelector('[data-ccg-hint]');
      if (hint) hint.hidden = true;
      const codeEl = overlay.querySelector('[data-ccg-intro-code]');
      if (codeEl) codeEl.textContent = '????-????';
      const beat = overlay.querySelector('[data-ccg-intro-beat]');
      if (beat) {
        beat.textContent = isStaticDemo
          ? 'BEAT THE LEVEL. DEMO MODE.'
          : `BEAT THE LEVEL. WIN ${state.percentOff || offerPercent}% OFF.`;
      }
      const triesEl = overlay.querySelector('[data-ccg-intro-tries]');
      if (triesEl) triesEl.textContent = `YOU HAVE ${state.lives > 0 ? state.lives : MAX_LIVES} TRIES`;
      state.tokenGot = false;
      state.tokensGot = 0;
      state.jungleTokenGot = false;
      state._resetClearsTokens = true;
      state.jungleLifeGranted = false;
      state.enteredJungle = false;
      state.livesPulseUntil = 0;
      if (!(state.lives > 0)) state.lives = MAX_LIVES;
      resize();
      cancelAnimationFrame(state.raf);
      state.levelIndex = 0;
      buildLevel(0);
      resetPlayer();
      state.raf = requestAnimationFrame(loop);
      draw();
    }

    function hideIntro() {
      state.intro = false;
      const intro = overlay.querySelector('[data-ccg-intro]');
      if (intro) intro.hidden = true;
    }

    async function beginSession() {
      state.session = null;
      if (!apiBase) return { ok: true };
      try {
        const res = await demoNoNetwork(apiBase + '/start', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        const data = await res.json();
        applyServerOffer(data);
        if (data.error === 'already_won') {
          state.running = false;
          showPanel('ALREADY WON', 'One code per player. You already claimed yours.', {
            hideRetry: true,
          });
          return { ok: false };
        }
        if (data.session) state.session = data.session;
        if (data.error === 'no_tries' || (typeof data.triesLeft === 'number' && data.triesLeft <= 0)) {
          await showOutOfTries();
          return { ok: false };
        }
        return { ok: true };
      } catch (_) {
        return { ok: true };
      }
    }

    async function requestReplay(silent) {
      if (state.alreadyWon) return;
      if (!apiBase) {
        state.round += 1;
        state.lives = MAX_LIVES;
        const pct = state.round <= 1 ? 15 : state.round === 2 ? 10 : 5;
        setOffer(pct);
        state.canReplay = false;
        if (!silent) showIntro();
        return;
      }
      try {
        const res = await demoNoNetwork(apiBase + '/replay', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        const data = await res.json();
        applyServerOffer(data);
        if (!silent && data.error !== 'already_won') showIntro();
      } catch (_) {
        if (!silent) showIntro();
      }
    }

    /** TEMPORARY DEMO. Drop the fresh run at the jungle start. Remove with DEMO_SKIP_TO_JUNGLE. */
    function demoPlaceAtJungle() {
      const jungleAt = state.jungleOrigin || (state.blend && state.blend.end) || 0;
      state.enteredJungle = true;
      state.jungleLifeGranted = true;
      state.sectionOrigin = jungleAt;
      state.sectionLen = state.finish && state.finish.x
        ? state.finish.x - jungleAt
        : RUNWAY_X + 48;
      startSectionClock();
      const p = state.player;
      if (!p || !jungleAt) return;
      p.x = jungleAt + 70;
      p.y = state.groundY - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.camsX = Math.max(0, Math.min(camMaxX(), p.x - viewW() * 0.35));
      state.camsY = 0;
    }

    async function startRun(freshLives) {
      hidePanel();
      hideIntro();
      hideBanner();
      state.death = null;
      if (freshLives) state.lives = MAX_LIVES;
      else if (!(state.lives > 0)) state.lives = MAX_LIVES;
      // Fresh run: tokens and lives counters reset for the HUD
      state.tokenGot = false;
      state.tokensGot = 0;
      state.jungleTokenGot = false;
      state._resetClearsTokens = true;
      state.jungleLifeGranted = false;
      state.enteredJungle = false;
      state.livesPulseUntil = 0;
      // Draft/debug only: ?stage=2 requires data-ccps1-debug="1" on the root
      // (production builds must not ship that attribute).
      let bootLevel = 0;
      try {
        const allowStage =
          root.getAttribute('data-ccps1-debug') === '1' ||
          root.getAttribute('data-ccps1-allow-stage') === '1';
        if (allowStage) {
          const q = new URLSearchParams(window.location.search || '');
          const stageQ = q.get('stage');
          if (stageQ === '2' || stageQ === 'jungle') bootLevel = 1;
        }
      } catch (_) {}
      state.levelIndex = bootLevel;
      state.inputs = [];
      state.levelTimes = [];
      state.usedPowers = [];
      state.startedAt = Date.now();
      state.char = selectedChar();
      loadSprites();
      resize();
      buildLevel(bootLevel);
      resetPlayer();
      // TEMPORARY DEMO: only Skip to Jungle sets this. Normal START leaves it unset.
      if (DEMO_SKIP_TO_JUNGLE && state._demoSkipJungle) {
        state._demoSkipJungle = false;
        demoPlaceAtJungle();
      }
      state.running = true;
      state.lastTs = 0;
      state.hintUntil = 0;
      const hint = overlay.querySelector('[data-ccg-hint]');
      if (hint) hint.hidden = true;
      updateHud();
      cancelAnimationFrame(state.raf);
      loop(0);
      await beginSession();
      if (!state.open || !state.running) return;
      const n = state.lives > 0 ? state.lives : MAX_LIVES;
      await showBanner(triesBannerCopy(n), 1500);
    }

    async function reportDeath() {
      if (!apiBase || !state.session) return;
      try {
        const res = await demoNoNetwork(apiBase + '/complete', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session: state.session,
            won: false,
            consumeTry: true,
            run: runPayload(false),
          }),
        });
        const data = await res.json().catch(() => null);
        if (data) applyServerOffer(data);
      } catch (_) {}
    }

    function runPayload(won) {
      return {
        durationMs: Date.now() - state.startedAt,
        levelsCompleted: won ? 3 : state.levelIndex,
        levelTimes: state.levelTimes,
        levelTimeLimitMs: LEVEL_TIME_MS,
        usedPowers: state.usedPowers.slice(),
        inputs: state.inputs,
        char: state.char,
      };
    }

    function poleTopY() {
      return Math.max(10, Math.round(state.groundY - viewH() * 0.74));
    }

    function startFlagSlide() {
      if (state.flagSlide || state._won) return;
      const p = state.player;
      const f = state.finish;
      if (!p || !f) return;
      state.flagSlide = {
        t: 0,
        dur: 1300,
        rise: 0,
        fromY: p.y,
        toY: state.groundY - p.h,
        poleX: f.x - Math.round(p.w * 0.35),
      };
      p.vx = 0;
      p.vy = 0;
      p.x = state.flagSlide.poleX;
    }

    function updateFlagSlide(dt) {
      const s = state.flagSlide;
      const p = state.player;
      if (!s || !p || state._won) return;
      s.t += dt;
      const u = Math.max(0, Math.min(1, s.t / s.dur));
      s.rise = u;
      p.x = s.poleX;
      p.y = s.fromY + (s.toY - s.fromY) * u;
      p.vx = 0;
      p.vy = 0;
      p.onGround = u >= 1;
      if (u >= 1 && !state.fireworks && !state._won) startFireworks();
    }

    function startFireworks() {
      if (state.fireworks) return;
      const rnd = makeDesertRng(DESERT_SEED + 91);
      const colors = ['#ffd34d', '#ff4fd8', '#46e0ff', '#fff6d0', '#ff6a3d', '#b388ff'];
      const bursts = [];
      for (let i = 0; i < 6; i++) {
        bursts.push({
          x: 0.16 + rnd() * 0.68,
          y: 0.08 + rnd() * 0.38,
          delay: i * 260,
          color: colors[i],
        });
      }
      state.fireworks = { t: 0, dur: 2200, bursts };
    }

    function updateFireworks(dt) {
      const fw = state.fireworks;
      if (!fw || state._won) return;
      fw.t += dt;
      if (fw.t < fw.dur) return;
      state._won = true;
      onWin();
    }

    function drawFireworks() {
      const fw = state.fireworks;
      if (!fw) return;
      const w = viewW();
      const h = viewH();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const b of fw.bursts) {
        const age = fw.t - b.delay;
        if (age < 0 || age > 980) continue;
        const u = age / 980;
        const cx = Math.round(b.x * w);
        const cy = Math.round(b.y * h);
        const radius = 8 + Math.floor(u * 42);
        ctx.fillStyle = b.color;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.fillRect(cx + Math.round(Math.cos(a) * radius) - 1, cy + Math.round(Math.sin(a) * radius) - 1, 3, 3);
          const inner = Math.floor(radius * 0.5);
          ctx.fillRect(cx + Math.round(Math.cos(a + 0.35) * inner), cy + Math.round(Math.sin(a + 0.35) * inner), 2, 2);
        }
      }
      ctx.restore();
    }

    async function onWin() {
      state._leftSelect = false;
      state.running = false;
      state.cutscene = null;
      const winTitle = 'YOU WIN!';
      const winMsg = isStaticDemo
        ? 'DEMO CLEAR. No store code in this build.'
        : 'NEXT LEVEL COMING SOON';
      const winOpts = { comingSoon: true, hideRetry: true, backToSelect: true, smallMsg: true };
      if (!apiBase) {
        showPanel(winTitle, winMsg, winOpts);
        return;
      }
      showPanel(winTitle, 'Securing your code...', { hideRetry: true });
      const codeEl = panel.querySelector('[data-ccg-code]');
      if (codeEl) {
        codeEl.hidden = false;
        codeEl.textContent = '????-????';
      }
      try {
        const res = await demoNoNetwork(apiBase + '/complete', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session: state.session,
            won: true,
            consumeTry: true,
            run: runPayload(true),
          }),
        });
        const data = await res.json();
        applyServerOffer(data);
        if (data.code) {
          showPanel(winTitle, winMsg, {
            code: data.code,
            checkoutUrl: data.checkoutUrl,
            comingSoon: !data.code,
            hideRetry: true,
            backToSelect: true,
            smallMsg: true,
          });
        } else if (data.error === 'already_won') {
          showPanel('ALREADY WON', 'One code per player. You already claimed yours.', {
            hideRetry: true,
          });
        } else if (data.error === 'no_tries') await showOutOfTries();
        else showPanel(winTitle, winMsg, winOpts);
      } catch (_) {
        showPanel(winTitle, winMsg, winOpts);
      }
    }

    function beginPlayerDeath(reason) {
      if (state.death || state.cutscene || state.banner) return;
      const p = state.player;
      if (!p) return;
      // Strip powers; death only fires when there was nothing left to lose
      state.power = null;
      state.mount = null;
      state.pendingBike = false;
      state.jumpAnim = null;
      state.invulnUntil = 0;
      clearKeys();
      state.death = {
        reason: reason || 'die',
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        vy: -9.2,
        flip: 0,
        facing: state.facing || 1,
        finishing: false,
      };
      p.visible = false;
      p.vx = 0;
      p.vy = 0;
      updateHud();
    }

    function updatePlayerDeath(dt, scale) {
      const d = state.death;
      if (!d || d.finishing) return;
      d.vy += GRAV * 1.05 * scale;
      d.y += d.vy * scale;
      d.flip = (d.flip || 0) + dt * 0.025;
      // Keep camera roughly on the fall
      state.camsX = Math.max(0, Math.min(camMaxX(), d.x - viewW() * 0.35));
      if (d.y > viewH() + (state.camsY || 0) + 100) {
        d.finishing = true;
        finishPlayerDeath(d.reason);
      }
    }

    async function finishPlayerDeath(reason) {
      pushInput(reason || 'die');
      state.lives -= 1;
      updateHud();
      await reportDeath();
      const left = state.lives;
      state.death = null;
      if (left <= 0) {
        state.running = true;
        await showBanner('GAME OVER', 2000, { skippable: true });
        await showOutOfTries();
        return;
      }
      // jungleOrigin is set as soon as the world is built, even in the desert.
      // Only a death after the player has actually entered the jungle resumes there.
      const diedInJungle = !DESERT_ONLY && !!state.enteredJungle;
      if (diedInJungle) {
        const jungleAt = state.jungleOrigin || (state.blend && state.blend.end) || 0;
        buildDesertLevel();
        state.enteredJungle = true;
        state.sectionOrigin = jungleAt;
        state.sectionLen = state.finish && state.finish.x
          ? state.finish.x - jungleAt
          : RUNWAY_X + 48;
        resetPlayer();
        if (jungleAt) {
          state.enteredJungle = true;
          state.sectionOrigin = jungleAt;
          state.sectionLen = state.finish && state.finish.x
            ? state.finish.x - jungleAt
            : RUNWAY_X + 48;
          state.player.x = jungleAt + 70;
          state.camsX = Math.max(0, Math.min(camMaxX(), state.player.x - viewW() * 0.35));
          state.camsY = 0;
          state.power = null;
          state.mount = null;
          state.pendingBike = false;
          stripJungleBikePickups();
        }
      } else {
        state.levelIndex = 0;
        state.enteredJungle = false;
        buildLevel(0);
        resetPlayer();
        state.player.x = 70;
        state.camsX = 0;
        state.camsY = 0;
      }
      state.running = true;
      await beginSession();
      const n = state.lives > 0 ? state.lives : left;
      await showBanner(triesBannerCopy(n), 1500);
    }

    function loseTry(reason) {
      if (state.cutscene || state.death || state.banner) return;
      beginPlayerDeath(reason);
    }

    function losePower() {
      const wasBike = state.power === 'bike';
      const wasPanther = state.power === 'panther';
      const p = state.player;
      state.power = null;
      state.mount = null;
      state.pendingBike = false;
      state.pendingPanther = false;
      state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      state.invulnUntil = Date.now() + INVULN_MS;
      // Non-enemy power loss can still drop a glowing mount (hazards/overhead)
      if (wasBike && p) {
        state.pickups.push({
          x: p.x + Math.floor(p.w / 2) - 59,
          y: state.groundY - 56,
          w: 118,
          h: 56,
          vx: 0,
          vy: 0,
          power: 'bike',
          life: 0,
          grounded: true,
          glow: true,
          slide: 0,
        });
      } else if (wasPanther && p) {
        state.pickups.push({
          x: p.x + Math.floor(p.w / 2) - 75,
          y: state.groundY - 70,
          w: 150,
          h: 70,
          vx: 0,
          vy: 0,
          power: 'panther',
          life: 0,
          grounded: true,
          glow: true,
          slide: 0,
          surfaceY: state.groundY,
        });
      }
      pushInput('power_lost');
      updateHud();
    }

    /**
     * Mount lifesaver: enemy hit while riding bike/panther  -  NO life lost.
     * Brief flash (invuln blink), knockback, mount gone; continue on foot.
     * Mount only returns via a later cloud pickup.
     */
    function bikeHitSurvive() {
      const p = state.player;
      if (!p || (state.power !== 'bike' && state.power !== 'panther')) return;
      const livesBefore = state.lives;
      const wasPanther = state.power === 'panther';
      state.power = null;
      state.mount = null;
      state.pendingBike = false;
      state.pendingPanther = false;
      state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      state.jumpAnim = null; // never show on-foot jump frames from a mount hit
      state.animT = 0;
      state.animDist = 0;
      state.walkStopT = 0;
      state.invulnUntil = Date.now() + (wasPanther ? PANTHER_HIT_INVULN_MS : BIKE_HIT_INVULN_MS);
      state.debugFlashVisible = false;
      // Small knockback away from facing → land into walk/idle cleanly
      const dir = state.facing || 1;
      p.vx = -dir * 3.2;
      p.vy = -6.5;
      p.onGround = false;
      pushInput(wasPanther ? 'panther_hit_survive' : 'bike_hit_survive');
      updateHud();
      if (state.lives !== livesBefore) state.lives = livesBefore;
    }




    function spawnPickup(box) {
      const isBike = box.power === 'bike';
      const isPanther = box.power === 'panther';
      const pw = isPanther ? 150 : isBike ? 118 : 56;
      const ph = isPanther ? 70 : isBike ? 56 : 28;
      state.pickups.push({
        x: box.x + Math.floor((box.w - pw) / 2),
        y: cloudBobY(box) - 16,
        w: pw,
        h: ph,
        vx: 2.6,
        vy: -7.2,
        power: box.power,
        life: 0,
        grounded: false,
        glow: true,
        slide: 1,
        surfaceY: state.groundY,
      });
    }

    function nextLevel() {
      state.levelTimes.push(Date.now() - state.levelStartedAt);
      pushInput('level');
      if (isFinalLevel()) {
        onWin();
        return;
      }
      beginStageTransition(state.levelIndex + 1);
    }

    function beginStageTransition(nextIndex) {
      if (state.stageFx) return;
      state.running = false;
      state.stageFx = {
        nextIndex,
        t: 0,
        dur: 1400,
        label: LEVELS[nextIndex] ? LEVELS[nextIndex].name : 'STAGE',
      };
      pushInput('stage_fx');
    }

    function updateStageFx(dt) {
      const fx = state.stageFx;
      if (!fx) return;
      fx.t += dt;
      if (fx.t < fx.dur) return;
      const next = fx.nextIndex;
      state.stageFx = null;
      state.levelIndex = next;
      // Keep lives + tokens across stages; do not clear token banks.
      state._resetClearsTokens = false;
      buildLevel(next);
      resetPlayer();
      startSectionClock();
      state.running = true;
      updateHud();
      pushInput('stage_' + next);
    }

    function drawStageFx() {
      const fx = state.stageFx;
      if (!fx) return;
      const w = viewW();
      const h = viewH();
      const u = Math.max(0, Math.min(1, fx.t / fx.dur));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Pixel wipe bars + stage title
      const cover = u < 0.45 ? u / 0.45 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
      ctx.fillStyle = `rgba(8,12,10,${0.88 * cover})`;
      ctx.fillRect(0, 0, w, h);
      const band = Math.floor(h * 0.14 * cover);
      ctx.fillStyle = '#0c1812';
      for (let y = 0; y < h; y += 10) {
        ctx.fillRect(0, y, w, Math.min(6, band));
      }
      if (u > 0.18 && u < 0.88) {
        const label = 'STAGE 2';
        const name = fx.label || 'JUNGLE';
        ctx.fillStyle = '#f2d56b';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, w * 0.5, h * 0.42);
        ctx.fillStyle = '#9fd0ff';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(name, w * 0.5, h * 0.42 + 36);
      }
      ctx.restore();
    }

    function startTakeoff() {
      if (state.cutscene) return;
      state.levelTimes.push(Date.now() - state.levelStartedAt);
      pushInput('takeoff');
      const plane = state.plane || {
        x: LEVEL_LEN - 200,
        y: state.groundY - 64,
        w: 148,
        h: 56,
        angle: 0,
      };
      state.plane = plane;
      state.cutscene = {
        phase: 'run',
        t: 0,
        planeX: plane.x,
        planeY: plane.y,
        angle: 0,
        prop: 0,
      };
      state.keys.left = false;
      state.keys.right = false;
      state.keys.up = false;
      state.keys.down = false;
      state.keys.jump = false;
      state.power = null;
    }

    function updateCutscene(dt) {
      const cs = state.cutscene;
      if (!cs) return;
      const scale = Math.min(2, dt / 16.67);
      const p = state.player;
      cs.t += dt;
      cs.prop += dt * 0.04;
      if (cs.phase === 'run') {
        p.vx = RUN_SPEED * 1.1;
        p.x += p.vx * scale;
        p.y = state.groundY - p.h;
        p.onGround = true;
        state.facing = 1;
        state.camsX = Math.max(0, Math.min(camMaxX(), p.x - viewW() * 0.4));
        if (p.x + p.w >= cs.planeX - 8) {
          cs.phase = 'board';
          cs.t = 0;
          p.vy = JUMP * 0.55;
          p.onGround = false;
        }
      } else if (cs.phase === 'board') {
        p.vy += GRAV * scale;
        p.y += p.vy * scale;
        p.x += 1.2 * scale;
        if (p.y + p.h >= cs.planeY + 8 || cs.t > 420) {
          p.visible = false;
          cs.phase = 'roll';
          cs.t = 0;
        }
      } else if (cs.phase === 'roll') {
        cs.planeX += 2.4 * scale;
        state.camsX = Math.max(0, Math.min(camMaxX(), cs.planeX - viewW() * 0.45));
        if (cs.t > 700) {
          cs.phase = 'fly';
          cs.t = 0;
        }
      } else if (cs.phase === 'fly') {
        cs.planeX += (3.2 + cs.t / 400) * scale;
        cs.planeY -= (1.1 + cs.t / 900) * scale;
        cs.angle = Math.min(0.35, cs.t / 1800);
        state.camsX = Math.max(0, Math.min(camMaxX(), cs.planeX - viewW() * 0.5));
        if (cs.t > 1600) {
          state.cutscene = null;
          onWin();
        }
      }
      if (state.plane) {
        state.plane.x = cs.planeX;
        state.plane.y = cs.planeY;
        state.plane.angle = cs.angle || 0;
      }
    }

    function cloudBobY(box, tMs) {
      if (!box || box.kind !== 'cloud') return box ? box.y : 0;
      const t = (tMs != null ? tMs : Date.now()) / 1000;
      const amp = box.bobAmp != null ? box.bobAmp : CLOUD_BOB;
      const phase = box.bobPhase != null ? box.bobPhase : 0;
      return box.y + Math.sin(t * 2.1 + phase) * amp;
    }


    function shipBobOffset(tMs) {
      const ship = state.skyShip;
      if (!ship) return 0;
      const t = (tMs != null ? tMs : Date.now()) / 1000;
      const amp = ship.bobAmp != null ? ship.bobAmp : SHIP_BOB_AMP;
      const phase = ship.bobPhase != null ? ship.bobPhase : 0;
      const spd = ship.bobSpeed != null ? ship.bobSpeed : SHIP_BOB_SPEED;
      return Math.sin(t * spd + phase) * amp;
    }

    function shipDeckY(tMs) {
      const ship = state.skyShip;
      if (!ship) return 0;
      return ship.baseDeckY + shipBobOffset(tMs);
    }

    function ladderSwayX(fracFromTop, tMs) {
      const ship = state.skyShip;
      if (!ship) return 0;
      // Damp sway while climbing  -  keeps the rider planted cleanly on the rungs.
      if (state.player && state.player.climbing) return 0;
      const t = (tMs != null ? tMs : Date.now()) / 1000;
      const f = Math.max(0, Math.min(1, fracFromTop));
      return Math.sin(t * LADDER_SWAY_SPEED + (ship.bobPhase || 0)) * LADDER_SWAY_AMP * f;
    }

    function shipSternDeckY(tMs) {
      const ship = state.skyShip;
      if (!ship) return 0;
      const rise =
        ship.sternRise != null
          ? ship.sternRise
          : Math.round((SHIP_ART_DECK_Y - SHIP_ART_STERN_DECK_Y) * (ship.scale || 1));
      return shipDeckY(tMs) - rise;
    }

    /** Keep ship-linked solids/climbs/coin synced to the current bob frame. */
    function syncSkyShip(tMs) {
      const ship = state.skyShip;
      if (!ship) return;
      const bob = shipBobOffset(tMs);
      const deckY = ship.baseDeckY + bob;
      const scale = ship.scale || SHIP_TARGET_W / SHIP_ART_W;
      const rise =
        ship.sternRise != null
          ? ship.sternRise
          : Math.round((SHIP_ART_DECK_Y - SHIP_ART_STERN_DECK_Y) * scale);
      const sternDeckY = deckY - rise;
      const stepX = Math.round(ship.x + SHIP_ART_STERN_STEP_X * scale);
      ship.deckY = deckY;
      ship.sternDeckY = sternDeckY;
      ship.stepX = stepX;
      ship.bob = bob;
      const insetL = Math.round(ship.w * 0.045);
      const insetR = Math.round(ship.w * 0.06);
      for (const s of state.solids) {
        if (!s._ship) continue;
        if (s.kind === 'ship-deck') {
          s.x = stepX;
          s.y = deckY;
          s.w = ship.x + ship.w - insetR - stepX;
        } else if (s.kind === 'ship-stern-deck') {
          s.x = ship.x + insetL;
          s.y = sternDeckY;
          s.w = Math.max(24, stepX - (ship.x + insetL));
        } else if (s.kind === 'ship-wall') {
          if (s.side === 'stern-step') {
            s.x = stepX - 8;
            s.y = sternDeckY;
            s.h = rise + 14;
          } else {
            const wallH = STAND_H * 2.6;
            s.y = deckY - wallH;
            s.h = wallH + 12;
            s.x = s.side === 'left' ? ship.x + insetL - 6 : ship.x + ship.w - insetR - 10;
          }
        }
      }
      for (const c of state.climbs) {
        if (!c._ship) continue;
        c.topY = deckY;
        c.y = deckY;
        c.h = ship.ladderBaseH;
        c.bottomY = ship.mesaTopY;
        c.baseX = ship.ladderX;
        c.w = ship.ladderW;
        // Sway strongest at the mountain end; pinned at the ship.
        const midFrac = 0.55;
        c.x = ship.ladderX + ladderSwayX(midFrac, tMs);
        c.swayBottom = ladderSwayX(1, tMs);
      }
      if (state.deckCoin && !state.deckCoin.collected && !state.deckCoin.jungle) {
        state.deckCoin.x = ship.x + state.deckCoin.ox;
        const coinBase = state.deckCoin.onStern ? sternDeckY : deckY;
        state.deckCoin.y = coinBase + state.deckCoin.oy;
      }
    }

    function parkBikeAtLadder(climb) {
      const p = state.player;
      const surf = climb && climb.bottomY != null ? climb.bottomY : state.groundY;
      const bikeW = 118;
      const bikeH = 56;
      const bikeX = Math.round((climb ? climb.x + climb.w * 0.5 : p.x) - bikeW * 0.5);
      state.power = null;
      state.mount = null;
      state.pendingBike = false;
      state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      // Remove other glowing bikes so only the parked one waits at the ladder
      state.pickups = state.pickups.filter((pk) => pk.power !== 'bike');
      state.pickups.push({
        x: bikeX,
        y: surf - bikeH,
        w: bikeW,
        h: bikeH,
        vx: 0,
        vy: 0,
        power: 'bike',
        life: 0,
        grounded: true,
        glow: true,
        slide: 0,
        surfaceY: surf,
        parkedAtLadder: true,
      });
      updateHud();
      pushInput('bike_park_ladder');
    }

    function drawClimbSheetFrame(frame, destH, topY) {
      const atlas = state.climbSheet;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 16) return false;
      const frames = 8;
      const fw = Math.floor(atlas.naturalWidth / frames);
      const fh = atlas.naturalHeight;
      const destW = Math.max(40, destH * (fw / fh));
      const fi = ((frame % frames) + frames) % frames;
      ctx.drawImage(atlas, fi * fw, 0, fw, fh, -destW * 0.5, topY, destW, destH);
      return true;
    }

    function drawSkyShip(ship) {
      const spr = state.skyShipSprite;
      const deckY = ship.deckY != null ? ship.deckY : ship.baseDeckY;
      const scale = ship.scale || SHIP_TARGET_W / SHIP_ART_W;
      const artDeck = ship.artDeckY != null ? ship.artDeckY : SHIP_ART_DECK_Y;
      const sx = ship.x - state.camsX;
      const topY = deckY - artDeck * scale;
      if (spr && spr.complete && spr.naturalWidth > 16) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spr, sx, topY, ship.w, ship.h);
      } else {
        ctx.fillStyle = '#3e2818';
        ctx.fillRect(sx, deckY - 40, ship.w, 40);
      }
    }

    /** Thick cream/lavender hull cloud band  -  bob with ship, ladder gap in asset. */
    function drawShipCloudBand(ship) {
      const spr = state.shipCloudsSprite;
      if (!spr || !spr.complete || spr.naturalWidth < 16) return;
      const deckY = ship.deckY != null ? ship.deckY : ship.baseDeckY;
      const scale = ship.scale || SHIP_TARGET_W / SHIP_ART_W;
      const artDeck = ship.artDeckY != null ? ship.artDeckY : SHIP_ART_DECK_Y;
      const sx = ship.x - state.camsX;
      const topY = deckY - artDeck * scale;
      // Gentle extra bob so the band feels alive without desyncing the hull silhouette
      const t = Date.now() / 1000;
      const extra = Math.sin(t * SHIP_BOB_SPEED * 1.15 + 0.55) * 2.2;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, sx, topY + extra, ship.w, ship.h);
    }

    function drawShipLadder(climb) {
      // Single game ladder: hangs from hull/deck edge down to the mountain top.
      const top = climb.topY;
      const bot = climb.bottomY != null ? climb.bottomY : top + climb.h;
      if (bot - top < 8) return;
      const w = Math.max(climb.w || 44, 44);
      const baseX = (climb.baseX != null ? climb.baseX : climb.x) - state.camsX;
      const swayB = climb.swayBottom || 0;
      const ropeW = 5;
      const rungW = 3.5;
      const inset = Math.max(8, Math.round(w * 0.18));
      const step = 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const side of [inset, w - inset]) {
        ctx.strokeStyle = '#5a3a1c';
        ctx.lineWidth = ropeW + 1.5;
        ctx.beginPath();
        ctx.moveTo(baseX + side, top + 1);
        ctx.lineTo(baseX + side + swayB, bot);
        ctx.stroke();
        ctx.strokeStyle = '#8a6230';
        ctx.lineWidth = ropeW;
        ctx.beginPath();
        ctx.moveTo(baseX + side, top + 1);
        ctx.lineTo(baseX + side + swayB, bot);
        ctx.stroke();
      }
      for (let y = top + 10; y <= bot - 4; y += step) {
        const t = (y - top) / Math.max(1, bot - top);
        const sway = swayB * t;
        ctx.strokeStyle = '#6b4420';
        ctx.lineWidth = rungW + 1;
        ctx.beginPath();
        ctx.moveTo(baseX + inset - 2 + sway, y);
        ctx.lineTo(baseX + w - inset + 2 + sway, y);
        ctx.stroke();
        ctx.strokeStyle = '#a07438';
        ctx.lineWidth = rungW;
        ctx.beginPath();
        ctx.moveTo(baseX + inset - 1 + sway, y);
        ctx.lineTo(baseX + w - inset + 1 + sway, y);
        ctx.stroke();
      }
    }

    function drawDeckCoin(coin) {
      if (!coin || coin.collected) return;
      // World coords  -  parent draw() already translates by -camsY
      const cx = coin.x - state.camsX + coin.w * 0.5;
      const cy = coin.y + coin.h * 0.5;
      const t = Date.now() / 1000;
      coin.spin = t * ((Math.PI * 2) / 1.7);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      const glowR = coin.w * 1.25;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowR);
      g.addColorStop(0, `rgba(255, 210, 80, ${0.55 + pulse * 0.3})`);
      g.addColorStop(1, 'rgba(255, 180, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 230, 120, ${0.55 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, coin.w * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      const squash = Math.cos(coin.spin);
      const absSq = Math.max(0.14, Math.abs(squash));
      const backFace = squash < 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(absSq, 1);
      const spr = state.deckCoinSprite;
      if (spr && spr.complete && spr.naturalWidth > 8) {
        ctx.imageSmoothingEnabled = false;
        if (backFace) ctx.filter = 'brightness(0.55) saturate(0.85)';
        ctx.drawImage(spr, -coin.w * 0.5, -coin.h * 0.5, coin.w, coin.h);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = backFace ? '#8a5010' : '#e8b028';
        ctx.beginPath();
        ctx.arc(0, 0, coin.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6a3810';
        ctx.font = `bold ${Math.round(coin.h * 0.55)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('C', 0, 1);
      }
      if (absSq < 0.28) {
        ctx.fillStyle = '#5a3010';
        ctx.fillRect(-coin.w * 0.08, -coin.h * 0.48, coin.w * 0.16, coin.h * 0.96);
      }
      ctx.restore();
    }

    function hitBox(box, p) {
      if (box.hit) return;
      const by = cloudBobY(box);
      const rising = p.vy < 0;
      const headPad = Math.max(22, Math.floor(p.h * 0.18));
      if (
        rising &&
        p.x + p.w > box.x + 4 &&
        p.x < box.x + box.w - 4 &&
        p.y <= by + box.h &&
        p.y >= by + box.h - headPad
      ) {
        box.hit = true;
        box.bounce = 10;
        // One-way clouds: the underside still counts as a hit, but a rising
        // player passes through instead of being bounced back down.
        if (!box.platform) p.vy = 2.4;
        if (box.power) spawnPickup(box);
        pushInput(box.kind === 'cloud' ? 'cloud' : 'box');
      }
    }

    /**
     * Axis-separated X walls for rocks/barrels  -  clamp to edge, zero vx.
     * Never side-push while standing on / taking off from the top (v23).
     */
    function resolveWallsX(p, prevX) {
      p._blockedH = false;
      const rising = p.vy < -0.01;
      const feet = p.y + p.h;
      for (const s of state.solids) {
        if (
          s.kind !== 'rock' &&
          s.kind !== 'barrel' &&
          s.kind !== 'treasure' &&
          s.kind !== 'stone-head' &&
          s.kind !== 'ship-wall'
        ) {
          continue;
        }
        // Stern step face: only solid when approaching from the main deck (below roof).
        // Standing on the raised stern can walk off the right edge and drop down.
        if (s.kind === 'ship-wall' && s.side === 'stern-step') {
          if (feet <= s.y + 10) continue;
        }
        // On/above the top ledge (incl. takeoff frames before Y integrates)  -  not a wall
        // Ship end-walls still collide when airborne so you cannot jump off the deck.
        if (s.kind !== 'ship-wall' && feet <= s.y + 8) continue;
        // Rising jump: never shove sideways off the platform we just left
        if (s.kind !== 'ship-wall' && rising) continue;
        // Same surface we were standing on this jump  -  ignore side body during leave
        if (
          s.kind !== 'ship-wall' &&
          p._standSurfaceY != null &&
          Math.abs(p._standSurfaceY - s.y) <= 2 &&
          feet <= s.y + 14
        ) {
          continue;
        }
        // No vertical overlap with the body
        if (p.y >= s.y + s.h - 1) continue;
        if (!aabb(p, s)) continue;
        const xBefore = p.x;
        const wentRight = p.x > prevX + 0.001;
        const wentLeft = p.x < prevX - 0.001;
        if (wentRight || (!wentLeft && state.keys.right && !state.keys.left)) {
          p.x = Math.round(s.x - p.w);
        } else if (wentLeft || state.keys.left) {
          p.x = Math.round(s.x + s.w);
        } else {
          const overlapL = p.x + p.w - s.x;
          const overlapR = s.x + s.w - p.x;
          p.x = Math.round(overlapL <= overlapR ? s.x - p.w : s.x + s.w);
        }
        p.vx = 0;
        p._blockedH = true;
        if (state._colLog && state._colLog.active) {
          state._colLog.events.push({
            frame: state._colLog.frame,
            type: 'wallX',
            solid: s.kind,
            sx: s.x,
            sy: s.y,
            xBefore,
            xAfter: p.x,
            feet,
            solidTop: s.y,
          });
        }
      }
    }

    /** Y landings: mesa one-way tops, rock/barrel tops, cloud tops. */
    function resolveSolids(p, scale) {
      let landed = false;
      const landables = [];
      // Hold ↓ to drop through mesa / cloud tops only (rocks/barrels stay solid)
      const dropThrough = !!state.keys.down;
      state.solids.forEach((s) => {
        if (s.kind === 'mesa-wall') return;
        if (
          s.kind === 'mesa' ||
          s.kind === 'rock' ||
          s.kind === 'barrel' ||
          s.kind === 'treasure' ||
          s.kind === 'stone-head' ||
          s.kind === 'ship-deck' ||
          s.kind === 'ship-stern-deck'
        ) {
          landables.push(s);
        }
      });
      // Desert clouds (platform) are one-way floors: land while falling,
      // pass through while rising. Jungle clouds stay bonk-only.
      p._mesaSurface = null;
      p._shipDeck = false;
      p._shipStern = false;
      for (const s of landables) {
        const canDrop =
          s.kind === 'mesa' ||
          s.kind === 'cloud-top' ||
          s.kind === 'ship-deck' ||
          s.kind === 'ship-stern-deck';
        if (canDrop && dropThrough) continue;
        const topSlop = s.kind === 'cloud-top' ? 20 + Math.abs(p.vy) * scale : 18 + Math.abs(p.vy) * scale;
        if (
          p.vy >= 0 &&
          p.x + p.w > s.x + 4 &&
          p.x < s.x + s.w - 4 &&
          p.y + p.h >= s.y &&
          p.y + p.h <= s.y + topSlop
        ) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
          landed = true;
          p._standSurfaceY = s.y;
          if (s.kind === 'mesa') p._mesaSurface = s.y;
          if (s.kind === 'ship-deck' || s.kind === 'ship-stern-deck') {
            p._shipDeck = true;
            p._mesaSurface = s.y;
            if (s.kind === 'ship-stern-deck') p._shipStern = true;
          }
          if (s._cloud) p._cloudRide = s._cloud;
          if (state._colLog && state._colLog.active) {
            state._colLog.events.push({
              frame: state._colLog.frame,
              type: 'land',
              solid: s.kind,
              sy: s.y,
              y: p.y,
            });
          }
        }
      }
      // One-way cloud tops. Feet must cross the bobbing top this frame, so a
      // rising pass-through does not stick, and walking off the side falls.
      if (!dropThrough && p.vy >= 0) {
        const feet = p.y + p.h;
        const prevFeet = feet - p.vy * (scale || 1);
        for (const box of state.boxes) {
          if (!box || box.kind !== 'cloud' || !box.platform) continue;
          if (p.x + p.w <= box.x + 4 || p.x >= box.x + box.w - 4) continue;
          const top = cloudBobY(box);
          const slop = 10 + Math.abs(p.vy) * (scale || 1);
          if (prevFeet <= top + 8 && feet >= top - 2 && feet <= top + slop) {
            p.y = top - p.h;
            p.vy = 0;
            p.onGround = true;
            landed = true;
            p._standSurfaceY = top;
            p._cloudRide = box;
            break;
          }
        }
      }
      return landed;
    }

    function tickFinale(dt) {
      if (state.flagSlide) updateFlagSlide(dt);
      if (state.fireworks) updateFireworks(dt);
    }

    function step(dt) {
      // Ending keeps moving even if a later return pauses the rest of the step.
      if (state.flagSlide || state.fireworks) tickFinale(dt);
      if (!state.running && !state.cutscene && !state.death) return;
      if (state.cutscene) {
        updateCutscene(dt);
        return;
      }

      // Tries / GAME OVER banner: freeze world and input
      if (state.banner) {
        clearKeys();
        if (Date.now() >= state.banner.until) hideBanner();
        updateHud();
        return;
      }

      const scale = Math.min(2, dt / 16.67);

      // Player death: bounce, flip, fall; freeze enemies and input
      if (state.death) {
        clearKeys();
        updatePlayerDeath(dt, scale);
        updateHud();
        return;
      }

      if (levelLeftMs() <= 0) {
        loseTry('timeout');
        return;
      }
      updateHud();
      state.animT += dt;

      const p = state.player;
      const g = state.groundY;

      if (state.bikePoof) {
        state.bikePoof.t += dt;
        if (state.bikePoof.t >= state.bikePoof.dur) state.bikePoof = null;
      }
      if (state.enteredJungle) enforceNoJungleBike();

      // Quick mount / dismount (0.3-0.4s). Bike still; walk input ignored.
      if (state.mount) {
        const m = state.mount;
        if (!state.debugFreezePlayer && !state.debugMountHold) m.t += dt;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        p.x = m.bikeX + Math.floor((m.bikeW - p.w) / 2);
        {
          const surf = m.surfaceY != null ? m.surfaceY : g;
          p.y = surf - p.h;
        }
        state.facing = m.facing || state.facing || 1;
        state.keys.left = false;
        state.keys.right = false;
        if (!state.debugFreezePlayer && !state.debugMountHold && m.t >= m.dur) {
          if (m.dir > 0) {
            const kind = m.kind === 'panther' ? 'panther' : 'bike';
            state.power = kind;
            state.pendingBike = false;
            state.pendingPanther = false;
            if (!state.usedPowers.includes(kind)) state.usedPowers.push(kind);
            pushInput('power_' + kind);
            updateHud();
          } else if (m.junglePoof) {
            const surf = m.surfaceY != null ? m.surfaceY : g;
            state.bikePoof = {
              x: m.bikeX,
              y: surf - m.bikeH,
              w: m.bikeW,
              h: m.bikeH,
              t: 0,
              dur: 320,
            };
            state.power = null;
            state.pendingBike = false;
            p.y = surf - p.h;
            p.x = m.facing >= 0 ? m.bikeX - p.w + 8 : m.bikeX + m.bikeW - 8;
          } else {
            // Voluntary dismount finished: leave glowing mount behind
            {
              const surf = m.surfaceY != null ? m.surfaceY : g;
              const kind = m.kind === 'panther' ? 'panther' : 'bike';
              state.pickups.push({
                x: m.bikeX,
                y: surf - m.bikeH,
                w: m.bikeW,
                h: m.bikeH,
                vx: 0,
                vy: 0,
                power: kind,
                life: 0,
                grounded: true,
                glow: true,
                slide: 0,
                surfaceY: surf,
              });
              p.y = surf - p.h;
            }
            // Step off beside the mount
            p.x = m.facing >= 0 ? m.bikeX - p.w + 8 : m.bikeX + m.bikeW - 8;
          }
          state.mount = null;
        }
        // Keep world alive (scorpions etc.) but skip player locomotion
        state.scorpions.forEach((sc) => {
          if (sc.dead) {
            sc.vy = (sc.vy || 0) + GRAV * 1.05 * scale;
            sc.y += sc.vy * scale;
            sc.flip = (sc.flip || 0) + dt * 0.025;
            return;
          }
          sc.x += sc.vx * scale;
          sc.walkT = (sc.walkT || 0) + dt * 0.028;
          sc.tailT = (sc.tailT || 0) + dt * 0.016;
          if (sc.x <= sc.left) {
            sc.x = sc.left;
            sc.vx = Math.abs(sc.vx);
          } else if (sc.x + sc.w >= sc.right) {
            sc.x = sc.right - sc.w;
            sc.vx = -Math.abs(sc.vx);
          }
        });
        state.camsX = Math.max(0, p.x - viewW() * 0.35);
        return;
      }

      // Voluntary dismount: D-pad down while stopped on bike
      if (
        state.power === 'bike' &&
        p.onGround &&
        Math.abs(p.vx) < 0.4 &&
        state.keys.down &&
        !state.keys.left &&
        !state.keys.right
      ) {
        beginBikeDismount();
        return;
      }

      // Screenshot / debug poses: keep mid-stride facing + legs without physics drift
      if (state.debugFreezePlayer) {
        state.scorpions.forEach((sc) => {
          // Keep dead stomps posed for screenshots (live fall runs in normal step)
          if (sc.dead) return;
          sc.x += sc.vx * scale;
          sc.walkT = (sc.walkT || 0) + dt * 0.02;
          sc.tailT = (sc.tailT || 0) + dt * 0.018;
          if (sc.x <= sc.left) {
            sc.x = sc.left;
            sc.vx = Math.abs(sc.vx);
          } else if (sc.x + sc.w >= sc.right) {
            sc.x = sc.right - sc.w;
            sc.vx = -Math.abs(sc.vx);
          }
        });
        state.boxes.forEach((box) => {
          if (box.bounce > 0) box.bounce -= 1;
        });
        state.pickups.forEach((pk) => {
          if (pk.grounded) return;
          pk.vy += GRAV * 0.35 * scale;
          pk.x += (pk.vx || 0) * scale;
          pk.y += pk.vy * scale;
          if (pk.y + pk.h >= g) {
            pk.y = g - pk.h;
            pk.vy = 0;
            pk.grounded = true;
          }
        });
        return;
      }
      const moving = state.keys.left || state.keys.right;
      if (moving) {
        if (!state.holdMoveSince) state.holdMoveSince = Date.now();
      } else state.holdMoveSince = 0;

      // Sync sky ship bob before climb / deck tests
      syncSkyShip();
      {
        // Carry the player with the ship while standing on deck
        const prevBob = state._shipBobPrev || 0;
        const curBob = state.skyShip ? state.skyShip.bob || 0 : 0;
        if (p._shipDeck && p.onGround && !p.climbing) {
          p.y += curBob - prevBob;
        }
        state._shipBobPrev = curBob;
      }

      const climbPad = 14;
      // Generous ladder overlap: use bike/player center + body width so a slow
      // bike approach still catches UP (touch D-pad or keyboard) on one press.
      const onClimb = state.climbs.find((c) => {
        const bot = c.bottomY != null ? c.bottomY : c.y + c.h;
        const top = c.topY != null ? c.topY : c.y;
        const cx = c.baseX != null ? c.baseX : c.x;
        const onBike = state.power === 'bike';
        const bodyW = onBike ? Math.max(p.w, 118) : p.w;
        const pcx = p.x + p.w * 0.5;
        const half = bodyW * 0.55;
        const pad = onBike ? 18 : 14;
        return (
          pcx + half > cx - pad &&
          pcx - half < cx + c.w + pad &&
          p.y + p.h > top - 8 &&
          p.y < bot + climbPad
        );
      });

      // Bike + UP at the ladder foot: park bike and enter climb in one motion.
      // Touching the ladder alone never auto-dismounts.
      if (onClimb && state.keys.up && state.power === 'bike' && !state.mount && !p.climbing) {
        const bot = onClimb.bottomY != null ? onClimb.bottomY : g;
        if (p.onGround || p.y + p.h >= bot - STAND_H * 0.85) {
          parkBikeAtLadder(onClimb);
        }
      }

      let didClimb = false;
      if (onClimb && !state.power) {
        const bot = onClimb.bottomY != null ? onClimb.bottomY : g;
        const top = onClimb.topY != null ? onClimb.topY : onClimb.y;
        const atFoot = p.onGround && p.y + p.h >= bot - 10;
        const canStart = state.keys.up && (atFoot || p.y + p.h < bot - 4);
        if (p.climbing || canStart) {
          didClimb = true;
          const startClimb = !p.climbing && state.keys.up;
          const movingClimb = !!(state.keys.up || state.keys.down);
          p.climbing = true;
          p.ducking = false;
          p.h = STAND_H;
          p.vx = 0;
          const cx = onClimb.baseX != null ? onClimb.baseX : onClimb.x;
          p.x = cx + (onClimb.w - p.w) * 0.5;
          if (startClimb && atFoot) p.y = bot - p.h - 2;
          if (state.keys.up) p.y -= 2.6 * scale;
          else if (state.keys.down) p.y += 2.6 * scale;
          p.vy = 0;
          if (movingClimb) state.climbAnimT = (state.climbAnimT || 0) + 16.67 * scale;
          if (p.y + p.h >= bot - 2 && !state.keys.up) {
            p.y = bot - p.h;
            p.climbing = false;
            p.onGround = true;
            p._standSurfaceY = bot;
            p._shipDeck = false;
          } else if (p.y <= top - 2 && state.keys.up) {
            p.y = top - p.h;
            p.climbing = false;
            p.onGround = true;
            p._shipDeck = true;
            p._standSurfaceY = top;
          } else {
            p.onGround = false;
          }
        }
      }
      if (!didClimb) {
        p.climbing = false;

        // Duck removed from action buttons; D-pad down stays climb-down only (no duck)
        if (p.ducking) {
          p.ducking = false;
          p.h = STAND_H;
        }
        const spd = speedNow();
        if (state.flagSlide) {
          p.vx = 0;
          p.vy = 0;
        } else {
          p.vx = state.keys.left ? -spd : state.keys.right ? spd : 0;
        }
        if (p.vx > 0) state.facing = 1;
        if (p.vx < 0) state.facing = -1;
        const wasGrounded = p.onGround;
        if (p.onGround) state.lastGroundedAt = Date.now();

        // Instant jump on press (same frame): coyote + buffer, foot and bike
        const wantJump = state.keys.jump || hasJumpBuffer();
        const canJumpNow =
          (p.onGround || canCoyoteJump()) &&
          !state.jumpLatch &&
          !(state.jumpAnim && state.jumpAnim.landedT == null && state.jumpAnim.launched);
        if (wantJump && canJumpNow) {
          if (p._standSurfaceY == null || !Number.isFinite(p._standSurfaceY)) {
            p._standSurfaceY = p.y + p.h;
          }
          p.vy = jumpNow();
          p.onGround = false;
          state.jumpLatch = true;
          state.jumpBufferUntil = 0;
          state.lastGroundedAt = 0; // consume coyote  -  no mid-air double jump
          state.walkStopT = 0;
          if (!state.power) {
            // Start at takeoff/airborne frame  -  no ground crouch delay
            state.jumpAnim = { t: 0, landedT: null, started: true, frame: 4, launched: true };
            pushInput('jump');
          } else {
            state.jumpAnim = null; // bike/skate: seated / board air draw
            pushInput(state.power === 'skate' ? 'ollie' : 'jump');
          }
          if (state._colLog && state._colLog.active) {
            state._colLog.events.push({
              frame: state._colLog.frame,
              type: 'jumpPressLaunch',
              x: p.x,
              y: p.y,
              vy: p.vy,
              power: state.power || 'foot',
            });
          }
        }
        // Latch clears when button released and buffer expired (allows next press)
        if (!state.keys.jump && !hasJumpBuffer()) state.jumpLatch = false;

        // Airborne foot-jump sheet while rising (already launched)
        if (state.jumpAnim && state.jumpAnim.landedT == null && !state.power) {
          advanceJumpAnim(dt);
        }

        // Distance-tied walk cadence + soft idle handoff (foot + panther ride)
        {
          const onFootWalk = !state.power && !state.jumpAnim && p.onGround;
          const onPantherWalk = state.power === 'panther' && p.onGround && !state.mount;
          if (onFootWalk || onPantherWalk) {
            const movingNow = state.keys.left || state.keys.right;
            if (movingNow && p.vx !== 0) {
              state.animDist = (state.animDist || 0) + Math.abs(p.vx) * scale;
              state.walkStopT = 0;
              if (onFootWalk) state.walkStopFrame = walkFrameIndex(isRunningMove());
            } else if (onFootWalk && state.walkStopT > 0) {
              state.walkStopT = Math.max(0, state.walkStopT - dt);
            } else if (onFootWalk && (state.animDist || 0) > 0 && !movingNow) {
              const cur = Math.floor((state.animDist || 0) / WALK_PX_PER_FRAME) % 8;
              state.walkStopFrame = cur <= 3 ? 0 : 4;
              state.walkStopT = WALK_STOP_MS;
              state.animDist = 0;
            } else if (onPantherWalk && !movingNow) {
              // Idle panther holds frame 0
              state.animDist = 0;
            }
          }
        }

        {
          p.vy += GRAV * scale;
          // Axis-separated: X + walls, then Y + landings (no side-push jitter)
          const prevX = p.x;
          const prevY = p.y;
          p.x += p.vx * scale;
          if (p.x < 0) p.x = 0;
          resolveWallsX(p, prevX);
          p.y += p.vy * scale;

          p._cloudRide = null;
          let landed = resolveSolids(p, scale);
          if (landed && p._cloudRide) {
            const cy = cloudBobY(p._cloudRide);
            p.y = cy - p.h;
            p.onGround = true;
            p.vy = 0;
            p._standSurfaceY = cy;
          }

          for (const o of state.overheads) {
            if (!o.solidTop) continue;
            if (
              p.vy >= 0 &&
              p.x + p.w > o.x + 4 &&
              p.x < o.x + o.w - 4 &&
              p.y + p.h >= o.y &&
              p.y + p.h <= o.y + 14 &&
              !state.keys.down
            ) {
              p.y = o.y - p.h;
              p.vy = 0;
              p.onGround = true;
              landed = true;
              p._standSurfaceY = o.y;
            }
          }
          if (!landed) {
            if (p.y + p.h >= g) {
              p.y = g - p.h;
              p.vy = 0;
              p.onGround = true;
              p._standSurfaceY = g;
            } else p.onGround = false;
          }
          if (state._colLog && state._colLog.active) {
            state._colLog.frames.push({
              frame: state._colLog.frame,
              x: +p.x.toFixed(3),
              y: +p.y.toFixed(3),
              vx: +p.vx.toFixed(3),
              vy: +p.vy.toFixed(3),
              prevX: +prevX.toFixed(3),
              prevY: +prevY.toFixed(3),
              dx: +(p.x - prevX).toFixed(3),
              dy: +(p.y - prevY).toFixed(3),
              onGround: !!p.onGround,
              blockedH: !!p._blockedH,
              surfaceY: p._standSurfaceY != null ? +p._standSurfaceY.toFixed(3) : null,
              power: state.power || 'foot',
            });
            state._colLog.frame += 1;
          }
        }

        // Landing: hold frame 7, then walk frame 0 or idle  -  no skip/repeat
        if (state.jumpAnim) {
          if (!wasGrounded && p.onGround && state.jumpAnim.landedT == null && state.jumpAnim.launched) {
            state.jumpAnim.landedT = 0;
            state.jumpAnim.frame = 7;
          }
          if (state.jumpAnim.landedT != null) {
            state.jumpAnim.landedT += dt;
            state.jumpAnim.frame = 7;
            if (state.jumpAnim.landedT >= JUMP_LAND_MS) {
              state.jumpAnim = null;
              state.animT = 0;
              state.animDist = 0;
              state.walkStopT = 0;
            }
          }
        }
      }

      // Soft clamp on the sky-ship deck: cannot leave except by the rope ladder
      if (state.skyShip && !p.climbing) {
        const ship = state.skyShip;
        const deckY = ship.deckY != null ? ship.deckY : ship.baseDeckY;
        const sternY = ship.sternDeckY != null ? ship.sternDeckY : deckY;
        const onOrAboveDeck =
          !!p._shipDeck ||
          (p.y + p.h <= deckY + 10 &&
            p.y + p.h >= sternY - STAND_H * 2.8 &&
            p.x + p.w > ship.x - 20 &&
            p.x < ship.x + ship.w + 20);
        if (onOrAboveDeck) {
          const insetL = Math.round(ship.w * 0.045);
          const insetR = Math.round(ship.w * 0.06);
          const minX = ship.x + insetL;
          const maxX = ship.x + ship.w - insetR - p.w;
          if (p.x < minX) {
            p.x = minX;
            p.vx = 0;
            p._blockedH = true;
          } else if (p.x > maxX) {
            p.x = maxX;
            p.vx = 0;
            p._blockedH = true;
          }
        }
      }

      if (!state.fireworks && state.cityCut && p.x + p.w > state.cityCut - 4) {
        p.x = state.cityCut - 4 - p.w;
        p.vx = 0;
      }
      state.camsX = Math.max(0, Math.min(camMaxX(), p.x - viewW() * 0.35));
      // Vertical camera  -  hard lock at camsY 0 until the head reaches the painted
      // desert mountain crest (near the top of the playfield). Below that line the
      // camera never scrolls. Once past the ridge: HARD clamp upward so the head
      // never rises above the crest; smooth lerp only when returning toward 0.
      {
        const vh = viewH();
        const gY = state.groundY;
        const headLine = vh * CAM_MOUNTAIN_HEAD_FRAC; // mountain crest band
        state._camMountainLine = headLine;
        const bikeAir = state.power === 'bike' && !p.onGround;
        const pitch = bikeAir ? bikeJumpPitch() : 0;
        const pitchLift = bikeAir ? Math.sin(Math.abs(pitch)) * Math.max(p.w, 96) * 0.9 : 0;
        const spriteTop = p.y - pitchLift;

        // Track whether grounded on a low surface (debug / proofs only)
        const lowSurfaceCut = gY - (MESA_TIER_H * 0.85);
        if (p.onGround) {
          const surfaceY =
            p._mesaSurface != null ? p._mesaSurface : p.y + p.h;
          state._camFromLow = surfaceY >= lowSurfaceCut - 1;
        }
        if (state._camFromLow == null) state._camFromLow = true;

        // camsY that places the head exactly on the mountain crest line
        const trackY = spriteTop - headLine;
        const cur = state.camsY || 0;
        let wantY = 0;
        if (trackY < 0) {
          wantY = trackY; // follow as far as needed  -  head must not leave the top
        }
        if (wantY > 0) wantY = 0;

        if (wantY === 0 && (cur === 0 || cur > -0.5)) {
          state.camsY = 0; // hard lock below the crest
        } else if (wantY < cur - 0.01) {
          // Rising past the crest: snap immediately (no lerp lag)
          state.camsY = wantY;
        } else {
          // Returning toward ground: smooth ease back to 0
          const easeBase = 0.7;
          const ease = 1 - Math.pow(easeBase, scale);
          state.camsY = cur + (wantY - cur) * Math.min(1, ease * 1.3);
          if (Math.abs(wantY - state.camsY) < 0.15) state.camsY = wantY;
          if (wantY === 0 && state.camsY > -0.5) state.camsY = 0;
        }
      }

      state.boxes.forEach((box) => {
        if (box.bounce > 0) box.bounce -= 1;
        hitBox(box, p);
      });

      state.pickups.forEach((pk) => {
        pk.life = (pk.life || 0) + dt;
        if (!pk.grounded) {
          pk.vy += GRAV * 0.55 * scale;
          pk.x += pk.vx * scale;
          pk.y += pk.vy * scale;
          if (pk.y + pk.h >= g) {
            pk.y = g - pk.h;
            pk.vy = 0;
            pk.grounded = true;
          }
        } else if (pk.slide) {
          pk.vx *= 0.935;
          pk.x += pk.vx * scale;
          if (Math.abs(pk.vx) < 0.12) {
            pk.vx = 0;
            pk.slide = 0;
          }
        }
      });
      for (let i = state.pickups.length - 1; i >= 0; i--) {
        const pk = state.pickups[i];
        if (!aabb(p, pk)) continue;
        // Bike: auto-mount on contact (more responsive than requiring A)
        if (pk.power === 'bike') {
          if (state.enteredJungle) {
            state.pickups.splice(i, 1);
            continue;
          }
          if (state.mount || state.power === 'bike' || state.power === 'panther') continue;
          // Never remount while climbing, or the same-frame ladder UP park.
          if (p.climbing) continue;
          if (pk.parkedAtLadder && state.keys.up) continue;
          if (!pk.grounded && pk.vy < -1) continue; // wait until it settles a bit
          // Passing up through the cloud spawns the bike in the air. Do not
          // mount it (and drop to the ground) until it has landed, or while
          // the rider is still up on a cloud. It stays collectable below.
          if (!pk.grounded && p._cloudRide) continue;
          if (
            !pk.grounded &&
            p.y + p.h < (pk.surfaceY != null ? pk.surfaceY : state.groundY) - 48
          ) {
            continue;
          }
          beginBikeMount(pk);
          if (!state.usedPowers.includes('bike')) state.usedPowers.push('bike');
          p.ducking = false;
          p.h = STAND_H;
          updateHud();
          continue;
        }
        if (pk.power === 'panther') {
          if (state.mount || state.power === 'panther' || state.power === 'bike') continue;
          if (p.climbing) continue;
          if (!pk.grounded && pk.vy < -1) continue;
          beginPantherMount(pk);
          if (!state.usedPowers.includes('panther')) state.usedPowers.push('panther');
          p.ducking = false;
          p.h = STAND_H;
          updateHud();
          continue;
        }
        state.power = pk.power;
        pk.glow = false;
        if (!state.usedPowers.includes(pk.power)) state.usedPowers.push(pk.power);
        state.pickups.splice(i, 1);
        p.ducking = false;
        p.h = STAND_H;
        pushInput('power_' + pk.power);
        updateHud();
      }

      // Deck coin (5% token)  -  soft glow + character pickup flash
      if (state.deckCoin && !state.deckCoin.collected && !p.climbing) {
        const c = state.deckCoin;
        if (
          p.x + p.w > c.x &&
          p.x < c.x + c.w &&
          p.y + p.h > c.y &&
          p.y < c.y + c.h
        ) {
          c.collected = true;
          state.tokenGot = true;
          if (c.jungle) state.jungleTokenGot = true;
          state.tokensGot = Math.min(TOKEN_TOTAL, Math.max(1, (state.tokensGot | 0) + 1));
          state.percentOff = 5;
          state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
          pushInput('token_coin');
          updateHud();
        }
      }

      // Dust while riding (same for navy + white)
      if (state.power === 'bike' && !state.mount) {
        const movingBike =
          Math.abs(p.vx) > 0.4 || !!(state.keys.left || state.keys.right) || !!state.debugSpray;
        updateBikeDust(dt, movingBike && p.onGround);
      } else if (state.bikeDust && state.bikeDust.phase !== 'off' && state.power !== 'bike') {
        state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      }

      // Scorpions: full-span patrol; stomp kills (flip + fall); side touch hurts
      for (let si = state.scorpions.length - 1; si >= 0; si--) {
        const sc = state.scorpions[si];
        if (sc.dead) {
          sc.vy = (sc.vy || 0) + GRAV * 1.05 * scale;
          sc.y += sc.vy * scale;
          sc.flip = (sc.flip || 0) + dt * 0.025;
          if (sc.y > viewH() + 80) state.scorpions.splice(si, 1);
          continue;
        }
        sc.x += sc.vx * scale;
        sc.walkT = (sc.walkT || 0) + dt * 0.028;
        sc.tailT = (sc.tailT || 0) + dt * 0.016;
        if (sc.x <= sc.left) {
          sc.x = sc.left;
          sc.vx = Math.abs(sc.vx);
        } else if (sc.x + sc.w >= sc.right) {
          sc.x = sc.right - sc.w;
          sc.vx = -Math.abs(sc.vx);
        }
      }

      // Jungle cheetahs: patrol between the two safety objects, same as scorpions.
      for (let ci = (state.cheetahs || []).length - 1; ci >= 0; ci--) {
        const ch = state.cheetahs[ci];
        if (ch.dead) {
          ch.vy = (ch.vy || 0) + GRAV * 1.05 * scale;
          ch.y += ch.vy * scale;
          ch.flip = (ch.flip || 0) + dt * 0.02;
          if (ch.y > viewH() + 80) state.cheetahs.splice(ci, 1);
          continue;
        }
        ch.x += ch.vx * scale;
        ch.walkT = (ch.walkT || 0) + dt * 0.016;
        if (ch.x <= ch.left) {
          ch.x = ch.left;
          ch.vx = Math.abs(ch.vx);
        } else if (ch.x + ch.w >= ch.right) {
          ch.x = ch.right - ch.w;
          ch.vx = -Math.abs(ch.vx);
        }
        ch.y = (ch.surfaceY != null ? ch.surfaceY : state.groundY) - ch.h;
      }

      // Jungle frogs: hop, pause ~1s, hop again. A stomp makes them tumble off.
      for (let fi = (state.frogs || []).length - 1; fi >= 0; fi--) {
        const fr = state.frogs[fi];
        if (fr.dead) {
          fr.vy = (fr.vy || 0) + GRAV * 1.05 * scale;
          fr.y += fr.vy * scale;
          fr.flip = (fr.flip || 0) + dt * 0.02;
          if (fr.y > viewH() + 80) state.frogs.splice(fi, 1);
          continue;
        }
        if (fr.phase === 'pause') {
          fr.phaseT = (fr.phaseT || 0) + dt;
          fr.frame = 0;
          fr.y = fr.baseY;
          if (fr.phaseT >= FROG_PAUSE_MS) {
            fr.phase = 'hop';
            fr.phaseT = 0;
            fr.hopT = 0;
            fr.fromX = fr.x;
            const dir = fr.facing || 1;
            let dest = fr.x + dir * (90 + ((Math.floor(fr.x) | 0) % 40));
            if (dest < fr.left + 4) {
              dest = fr.left + 4;
              fr.facing = 1;
            } else if (dest > fr.right - fr.w - 4) {
              dest = fr.right - fr.w - 4;
              fr.facing = -1;
            }
            fr.toX = dest;
            if (Math.abs(fr.toX - fr.fromX) < 8) fr.facing *= -1;
          }
        } else {
          fr.hopT = (fr.hopT || 0) + dt;
          const u = Math.max(0, Math.min(1, fr.hopT / (fr.hopDur || 420)));
          fr.x = fr.fromX + (fr.toX - fr.fromX) * u;
          const arc = Math.sin(u * Math.PI) * 54;
          fr.y = fr.baseY - arc;
          fr.frame = Math.min(7, Math.floor(u * 8));
          if (u >= 1) {
            fr.x = fr.toX;
            fr.y = fr.baseY;
            fr.phase = 'pause';
            fr.phaseT = 0;
            fr.frame = 7;
            if (fr.x <= fr.left + 8) fr.facing = 1;
            if (fr.x + fr.w >= fr.right - 8) fr.facing = -1;
          }
        }
      }

      const invuln = Date.now() < state.invulnUntil;
      const t = (Date.now() - state.levelStartedAt) / 1000;

      // Generic (beach/cyber) moving hazards still lethal
      for (const h of state.hazards) {
        if (h.moving) h.x = h.baseX + Math.sin(t * 2.2 + h.phase) * h.amp;
        if (invuln || p.climbing) continue;
        if (state.power === 'bike' && h.small && p.vy >= 0 && p.y + p.h <= h.y + 10) continue;
        if (aabb(p, h)) {
          if (state.power) {
            losePower();
            p.vy = -6;
          } else {
            loseTry('hit');
            return;
          }
        }
      }

      // Scorpion contact  -  stomp from above always; side hurt only on same surface
      // so riding past a higher tier's face under its scorpion is safe.
      for (const sc of state.scorpions) {
        if (sc.dead || invuln || p.climbing) continue;
        if (!aabb(p, sc)) continue;
        // Stomp from above: bounce, flip, fall off screen
        const stompZone = Math.max(14, Math.floor(sc.h * 0.45));
        if (p.vy > 0 && p.y + p.h <= sc.y + stompZone) {
          p.vy = JUMP * 0.62;
          sc.dead = true;
          sc.vy = -3.2;
          sc.vx = 0;
          sc.flip = 0;
          pushInput('stomp');
          continue;
        }
        const scSurface =
          sc.surfaceY != null ? sc.surfaceY : sc.y + sc.h;
        const pSurface = p.onGround
          ? p.y + p.h
          : p._mesaSurface != null
            ? p._mesaSurface
            : p.y + p.h;
        const sameSurface = Math.abs(pSurface - scSurface) <= 14;
        if (!sameSurface) continue;
        if (state.power === 'bike' || state.power === 'panther') {
          // Lifesaver: no life lost  -  mount gone, continue on foot
          bikeHitSurvive();
          continue;
        }
        if (state.power) {
          losePower();
          p.vy = -7;
        } else {
          loseTry('scorpion');
          return;
        }
      }

      // Cheetahs use the scorpion rules: stomp from above, side touch hurts,
      // bike and panther are a lifesaver.
      for (const ch of state.cheetahs || []) {
        if (ch.dead || invuln || p.climbing) continue;
        if (!aabb(p, ch)) continue;
        const stompZone = Math.max(14, Math.floor(ch.h * 0.45));
        if (p.vy > 0 && p.y + p.h <= ch.y + stompZone) {
          p.vy = JUMP * 0.62;
          ch.dead = true;
          ch.vy = -3.2;
          ch.vx = 0;
          ch.flip = 0;
          pushInput('stomp');
          continue;
        }
        const chSurface = ch.surfaceY != null ? ch.surfaceY : ch.y + ch.h;
        const pSurface = p.onGround
          ? p.y + p.h
          : p._mesaSurface != null
            ? p._mesaSurface
            : p.y + p.h;
        if (Math.abs(pSurface - chSurface) > 14) continue;
        if (state.power === 'bike' || state.power === 'panther') {
          bikeHitSurvive();
          continue;
        }
        if (state.power) {
          losePower();
          p.vy = -7;
        } else {
          loseTry('cheetah');
          return;
        }
      }

      // Frogs: landing on top kills them with the same bounce as a cheetah.
      // A side touch still hurts. Hop speed and placement stay as they are.
      for (const fr of state.frogs || []) {
        if (fr.dead || invuln || p.climbing) continue;
        if (!aabb(p, fr)) continue;
        const stompZone = Math.max(14, Math.floor(fr.h * 0.45));
        if (p.vy > 0 && p.y + p.h <= fr.y + stompZone) {
          p.vy = JUMP * 0.62;
          fr.dead = true;
          fr.vy = -3.2;
          fr.vx = 0;
          fr.flip = 0;
          pushInput('stomp');
          continue;
        }
        if (state.power === 'bike' || state.power === 'panther') {
          bikeHitSurvive();
          continue;
        }
        if (state.power) {
          losePower();
          p.vy = -7;
        } else {
          loseTry(fr.kind || 'frog');
          return;
        }
      }

      for (const o of state.overheads) {
        if (o.solidTop) continue;
        if (invuln || p.climbing) continue;
        if (aabb(p, o)) {
          if (state.power) {
            losePower();
            setDuck(p, true);
          } else {
            loseTry('overhead');
            return;
          }
        }
      }

      // v39: seamless blend mid → jungle section (timer/progress reset, +1 life once)
      maybeEnterJungleSeamless();

      if (
        !state.flagSlide &&
        !state._won &&
        state.finish &&
        (state.enteredJungle || state.levelIndex >= LAST_PLAYABLE_INDEX)
      ) {
        const poleX = state.finish.x;
        const top = poleTopY();
        if (p.x + p.w > poleX - 6 && p.x < poleX + 22 && p.y < state.groundY && p.y + p.h > top) {
          startFlagSlide();
          return;
        }
      }

      if (state.runway && p.x + p.w * 0.5 >= state.runway.x + 36) {
        // Jungle wins on the flagpole slide, not by walking the runway.
        if (isFinalLevel() && (state.enteredJungle || state.levelIndex >= LAST_PLAYABLE_INDEX)) {
          return;
        }
        if (!DESERT_ONLY && state.levelIndex === 0) {
          // Should have entered via blend; never black-wipe.
          return;
        }
        nextLevel();
        return;
      }
      if (p.y > state.groundY + 220) loseTry('fall');
    }

    function aabb(a, b) {
      const pad = 3;
      return (
        a.x + pad < b.x + b.w &&
        a.x + a.w - pad > b.x &&
        a.y + pad < b.y + b.h &&
        a.y + a.h - pad > b.y
      );
    }




    function drawQuestionBox(sx, sy, w, h, hit, bounce) {
      const y = sy - bounce;
      ctx.fillStyle = hit ? '#6a5a2a' : '#c99a28';
      ctx.fillRect(sx, y, w, h);
      ctx.strokeStyle = '#1a100c';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 1, y + 1, w - 2, h - 2);
      if (!hit) {
        ctx.fillStyle = '#1a100c';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('?', sx + w / 2, y + h / 2 + 6);
      }
    }

    /**
     * Mid-1990s motocross dirt bike, Excitebike proportions.
     * Tall skinny front fender, number plate, long-travel forks,
     * thin spoked knobby wheels, high seat, bright plastics. No logos.
     */
    /** Pulsing gold outline that hugs opaque silhouette (no box fill). */
    function stampSilhouetteGlow(srcCanvas, dx, dy, pulse) {
      if (!state._goldSil) {
        state._goldSil = document.createElement('canvas');
      }
      const g = state._goldSil;
      g.width = srcCanvas.width;
      g.height = srcCanvas.height;
      const gx = g.getContext('2d');
      gx.clearRect(0, 0, g.width, g.height);
      gx.drawImage(srcCanvas, 0, 0);
      const id = gx.getImageData(0, 0, g.width, g.height);
      const d = id.data;
      const gr = 255, gg = 210, gb = 60;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 20) {
          d[i + 3] = 0;
          continue;
        }
        d[i] = gr;
        d[i + 1] = gg;
        d[i + 2] = gb;
        d[i + 3] = 255;
      }
      gx.putImageData(id, 0, 0);
      const a = 0.45 + pulse * 0.45;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = a;
      for (const [ox, oy] of [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        ctx.drawImage(g, dx + ox, dy + oy);
      }
      ctx.globalAlpha = Math.min(1, a + 0.2);
      for (const [ox, oy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        ctx.drawImage(g, dx + ox, dy + oy);
      }
      ctx.restore();
    }

    /**
     * Pixel MX dirt bike (Mitch ref): white/red plastics, red fenders,
     * white #1 plate, silver forks/exhaust, black seat, knobby spoked wheels.
     */
    function paintMxBike(c, ox, oy) {
      const red = '#e01818';
      const redLite = '#ff4848';
      const white = '#f7f7f3';
      const frame = '#0e0e12';
      const silver = '#c0c6d0';
      const silverLite = '#eef2f8';
      const rearX = ox + 20;
      const frontX = ox + 100;
      const wheelY = oy + 40;
      const R = 16;

      const spokeWheel = (cx, cy, r) => {
        c.fillStyle = '#050505';
        for (let a = 0; a < 16; a++) {
          const ang = (a * Math.PI) / 8;
          c.fillRect(Math.round(cx + Math.cos(ang) * r) - 2, Math.round(cy + Math.sin(ang) * r) - 2, 4, 4);
        }
        c.fillStyle = '#0a0a0a';
        c.beginPath();
        c.arc(cx, cy, r - 1, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#303030';
        c.beginPath();
        c.arc(cx, cy, r - 5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#c8c8c8';
        c.lineWidth = 1;
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          c.beginPath();
          c.moveTo(cx, cy);
          c.lineTo(cx + Math.cos(ang) * (r - 5), cy + Math.sin(ang) * (r - 5));
          c.stroke();
        }
        c.fillStyle = silverLite;
        c.beginPath();
        c.arc(cx, cy, 3, 0, Math.PI * 2);
        c.fill();
      };

      spokeWheel(rearX, wheelY, R);
      spokeWheel(frontX, wheelY, R);

      // Raked silver forks
      c.fillStyle = silver;
      c.fillRect(frontX - 5, oy - 28, 3, 54);
      c.fillRect(frontX + 3, oy - 28, 3, 54);
      c.fillStyle = silverLite;
      c.fillRect(frontX - 4, oy - 28, 1, 54);
      c.fillStyle = frame;
      c.fillRect(frontX - 7, oy - 30, 16, 3);

      // Thin black frame (motorcycle diamond, not a cart box)
      c.fillStyle = frame;
      c.fillRect(rearX + 6, oy + 26, 58, 2);
      c.fillRect(ox + 34, oy + 10, 52, 2);
      c.fillRect(ox + 50, oy - 4, 2, 22);
      c.fillRect(ox + 70, oy - 2, 2, 18);
      c.fillRect(ox + 36, oy + 10, 2, 16);

      // Engine nugget
      c.fillStyle = '#2a2a32';
      c.fillRect(ox + 48, oy + 14, 16, 12);
      c.fillStyle = silver;
      c.fillRect(ox + 58, oy + 18, 5, 4);

      // Upswept silver exhaust
      c.fillStyle = silver;
      c.fillRect(ox + 6, oy + 14, 30, 2);
      c.fillRect(ox + 4, oy - 4, 5, 20);
      c.fillStyle = silverLite;
      c.fillRect(ox + 2, oy - 6, 9, 3);

      // White side plastics + red accent
      c.fillStyle = white;
      c.fillRect(ox + 34, oy - 4, 18, 14);
      c.fillStyle = red;
      c.fillRect(ox + 48, oy - 2, 4, 10);

      // Black seat perch
      c.fillStyle = '#0a0a0a';
      c.fillRect(ox + 16, oy - 10, 34, 6);
      c.fillRect(ox + 46, oy - 8, 10, 4);

      // Red rear fender
      c.fillStyle = red;
      c.fillRect(ox + 4, oy - 10, 18, 4);
      c.fillRect(ox + 2, oy - 6, 6, 12);
      c.fillStyle = redLite;
      c.fillRect(ox + 6, oy - 9, 12, 2);

      // Tall skinny red front fender
      c.fillStyle = red;
      c.fillRect(frontX - 11, oy - 34, 22, 4);
      c.fillRect(frontX - 9, oy - 30, 18, 3);
      c.fillRect(frontX - 7, oy - 27, 14, 3);
      c.fillStyle = redLite;
      c.fillRect(frontX - 8, oy - 33, 12, 2);

      // White #1 number plate
      c.fillStyle = white;
      c.fillRect(frontX - 11, oy - 12, 18, 16);
      c.strokeStyle = '#111';
      c.lineWidth = 1;
      c.strokeRect(frontX - 11, oy - 12, 18, 16);
      c.fillStyle = '#111';
      c.fillRect(frontX - 3, oy - 8, 4, 10);
      c.fillRect(frontX - 5, oy - 8, 6, 2);

      // High bars + red grips
      c.fillStyle = '#111';
      c.fillRect(frontX - 14, oy - 40, 28, 3);
      c.fillRect(frontX - 16, oy - 52, 3, 12);
      c.fillRect(frontX + 13, oy - 52, 3, 12);
      c.fillStyle = red;
      c.fillRect(frontX - 18, oy - 53, 5, 5);
      c.fillRect(frontX + 13, oy - 53, 5, 5);

      // Pegs
      c.fillStyle = silver;
      c.fillRect(ox + 44, oy + 30, 10, 2);
      c.fillRect(ox + 62, oy + 30, 8, 2);
    }

    function drawPixelDirtBike(sx, sy, facing, glow) {
      const BW = 128;
      const BH = 100;
      if (!state._bikeBuf) state._bikeBuf = document.createElement('canvas');
      const buf = state._bikeBuf;
      buf.width = BW;
      buf.height = BH;
      const bctx = buf.getContext('2d');
      bctx.clearRect(0, 0, BW, BH);
      bctx.imageSmoothingEnabled = false;
      // Paint bike into buffer with local origin so wheels sit near bottom
      paintMxBike(bctx, 4, 52);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (facing < 0) {
        ctx.translate(sx + BW, 0);
        ctx.scale(-1, 1);
        sx = 0;
      }
      if (glow) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 220));
        stampSilhouetteGlow(buf, sx, sy - 52, pulse);
      }
      ctx.drawImage(buf, sx, sy - 52);
      ctx.restore();
    }

    /**
     * Dust behind rear wheel while riding (both characters).
     * Frames: 0=small, 1=big, 2=small. Kick→hold big while moving; settle on release.
     * `sx` is local (facing-applied) left of bike box; wheels near bottom of `sy` box.
     */
    function drawBikeDirtSpray(sx, sy, facing) {
      const sheet = state.bikeDustSheet;
      const dust = state.bikeDust || { phase: 'off', t: 0, frame: 0 };
      if (dust.phase === 'off' || dust.frame < 0) return;
      const fi = Math.max(0, Math.min(2, dust.frame | 0));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (sheet && sheet.complete && sheet.naturalWidth > 8) {
        const fw = Math.floor(sheet.naturalWidth / 3);
        const fh = sheet.naturalHeight || 1;
        // Anchor behind rear wheel (~18% from left of bike when facing right)
        const bikeW = state.bikeSprite && state.bikeSprite.naturalWidth > 16 ? state.bikeSprite.naturalWidth : 132;
        const rearX = sx + bikeW * 0.12 - fw * 0.55;
        const destY = sy + 52 - fh + 4;
        let alpha = 1;
        if (dust.phase === 'settle') {
          alpha = Math.max(0, 1 - dust.t / DUST_SETTLE_MS);
        }
        ctx.globalAlpha = alpha;
        ctx.drawImage(sheet, fi * fw, 0, fw, fh, Math.floor(rearX), Math.floor(destY), fw, fh);
        ctx.globalAlpha = 1;
      } else {
        // Fallback pixel dust if sheet missing
        for (let i = 0; i < 10; i++) {
          const ox = sx + 10 - i * 4;
          const oy = sy + 40 + (i % 3) * 3;
          ctx.fillStyle = i % 2 ? '#8a5a28' : '#c48a42';
          ctx.fillRect(Math.floor(ox), Math.floor(oy), 3, 2);
        }
      }
      ctx.restore();
    }

    function updateBikeDust(dt, movingBike) {
      if (!state.bikeDust) state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      const d = state.bikeDust;
      if (state.power !== 'bike' || state.mount) {
        d.phase = 'off';
        d.t = 0;
        d.frame = 0;
        return;
      }
      if (movingBike) {
        if (d.phase === 'off' || d.phase === 'settle') {
          d.phase = 'kick';
          d.t = 0;
          d.frame = 0; // small puff
        }
        d.t += dt;
        if (d.phase === 'kick') {
          if (d.t > 90) {
            d.phase = 'hold';
            d.frame = 1; // big cloud
            d.t = 0;
          }
        } else if (d.phase === 'hold') {
          // Animate small↔big while holding so dust feels alive
          d.frame = Math.floor(d.t / 120) % 2 === 0 ? 1 : 2;
        }
      } else {
        // Released / stopped  -  settle big → small → fade
        if (d.phase === 'kick' || d.phase === 'hold') {
          d.phase = 'settle';
          d.t = 0;
          d.frame = 1;
        }
        if (d.phase === 'settle') {
          d.t += dt;
          if (d.t < DUST_SETTLE_MS * 0.35) d.frame = 1;
          else if (d.t < DUST_SETTLE_MS * 0.7) d.frame = 0;
          else if (d.t < DUST_SETTLE_MS) d.frame = 2;
          else {
            d.phase = 'off';
            d.frame = 0;
            d.t = 0;
          }
        }
      }
    }

    function drawPixelSkate(sx, sy, facing, glow) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (facing < 0) {
        ctx.translate(sx + 56, 0);
        ctx.scale(-1, 1);
        sx = 0;
      }
      if (!state._skateBuf) state._skateBuf = document.createElement('canvas');
      const sbuf = state._skateBuf;
      sbuf.width = 64;
      sbuf.height = 36;
      const sc = sbuf.getContext('2d');
      sc.clearRect(0, 0, 64, 36);
      sc.imageSmoothingEnabled = false;
      sc.fillStyle = '#4ecdc4';
      sc.fillRect(4, 14, 56, 8);
      sc.fillStyle = '#2a8a82';
      sc.fillRect(7, 12, 50, 3);
      sc.fillStyle = '#222';
      sc.fillRect(10, 22, 10, 6);
      sc.fillRect(44, 22, 10, 6);
      if (glow) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 220));
        stampSilhouetteGlow(sbuf, sx - 4, sy, pulse);
      }
      ctx.drawImage(sbuf, sx - 4, sy);
      ctx.restore();
    }

    function makeScorpion(partial) {
      return Object.assign(
        {
          w: SCORPION_W,
          h: SCORPION_H,
          drawW: SCORPION_DRAW_W,
          drawH: SCORPION_DRAW_H,
          ox: SCORPION_OX,
          oy: SCORPION_OY,
          walkT: 0,
          kind: 'scorpion',
          dead: false,
          flip: 0,
          vy: 0,
        },
        partial
      );
    }

    /**
     * World-space visibility test. Cull only when the full AABB is past a
     * generous margin (≥ one screen + object size) on each side  -  never pop
     * while any part is still on screen. Accounts for vertical camsY scroll.
     */
    function isOffScreen(x, y, w, h) {
      const vw = viewW();
      const vh = viewH();
      const camX = state.camsX || 0;
      const camY = state.camsY || 0;
      const ow = Math.max(1, w || 0);
      const oh = Math.max(1, h || 0);
      const marginX = vw + ow;
      const marginY = vh + oh;
      const left = x - camX;
      const right = left + ow;
      // Inside translate(0,-camY): screenY = worldY - camY
      const top = y - camY;
      const bot = top + oh;
      return right < -marginX || left > vw + marginX || bot < -marginY || top > vh + marginY;
    }

    function drawSheetFrame(img, cols, rows, frame, dx, dy, dw, dh, flipX) {
      if (!img || !img.complete || !img.naturalWidth) return false;
      const fw = Math.floor(img.naturalWidth / cols);
      const fh = Math.floor(img.naturalHeight / rows);
      const fi = ((frame % (cols * rows)) + cols * rows) % (cols * rows);
      const col = fi % cols;
      const row = Math.floor(fi / cols);
      const sx = col * fw;
      const sy = row * fh;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (flipX) {
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, fw, fh, 0, 0, dw, dh);
      } else {
        ctx.drawImage(img, sx, sy, fw, fh, dx, dy, dw, dh);
      }
      ctx.restore();
      return true;
    }

    function drawCheetah(ch) {
      const drawW = CHEETAH_DRAW_W;
      const drawH = CHEETAH_DRAW_H;
      if (isOffScreen(ch.x - 40, ch.y - 20, drawW + 40, drawH + 20)) return;
      const ground = ch.dead
        ? ch.y + ch.h
        : ch.surfaceY != null
          ? ch.surfaceY
          : ch.y + ch.h;
      const sx = ch.x - state.camsX + ch.w * 0.5 - drawW * 0.5;
      const drawY = Math.round(ground - drawH);
      const facing = ch.vx >= 0 ? 1 : -1;
      const frame = Math.floor(ch.walkT || 0) % 8;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (
        !drawSheetFrame(
          state.cheetahSheet,
          4,
          2,
          frame,
          Math.round(sx),
          drawY,
          drawW,
          drawH,
          facing < 0
        )
      ) {
        ctx.fillStyle = '#d4a028';
        ctx.fillRect(ch.x - state.camsX, ch.y, ch.w, ch.h);
      }
      ctx.restore();
    }

    function drawFrog(fr) {
      if (isOffScreen(fr.x - 12, fr.y - 40, FROG_DRAW_W + 24, FROG_DRAW_H + 60)) return;
      const sx = fr.x - state.camsX;
      const facing = fr.facing >= 0 ? 1 : -1;
      const frame = Math.max(0, Math.min(7, fr.frame | 0));
      // Pose from sheet; hop height comes from fr.y (code arc)
      const drawW = FROG_DRAW_W;
      const drawH = FROG_DRAW_H;
      const drawX = Math.round(sx + (fr.w - drawW) * 0.5);
      const drawY = Math.round(fr.y + fr.h - drawH);
      const img = state.frogSheet;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (fr.dead) {
        const cx = sx + fr.w / 2;
        const cy = fr.y + fr.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI + (fr.flip || 0) * 0.55);
        ctx.translate(-drawW / 2, -drawH / 2);
        if (!drawSheetFrame(img, 8, 1, frame, 0, 0, drawW, drawH, false)) {
          ctx.fillStyle = '#d84a28';
          ctx.fillRect(0, 0, fr.w, fr.h);
        }
        ctx.restore();
        return;
      }
      if (fr.phase === 'pause') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(sx + 8, fr.y + fr.h - 2, Math.max(18, fr.w - 16), 3);
      }
      if (
        !drawSheetFrame(
          img,
          8,
          1,
          frame,
          drawX,
          drawY,
          drawW,
          drawH,
          facing < 0
        )
      ) {
        ctx.fillStyle = '#d84a28';
        ctx.fillRect(sx, fr.y, fr.w, fr.h);
      }
      ctx.restore();
    }

    function drawTreasure(s) {
      if (isOffScreen(s.x - 4, s.y - 4, s.w + 8, s.h + 8)) return;
      const sx = s.x - state.camsX;
      if (drawPropSprite(state.treasureSprite, sx, s.y, s.w, s.h)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#6a3a18';
      ctx.fillRect(sx + 4, s.y + s.h * 0.35, s.w - 8, s.h * 0.65);
      ctx.fillStyle = '#c9a028';
      ctx.fillRect(sx + 10, s.y + s.h * 0.2, s.w - 20, s.h * 0.28);
      ctx.fillStyle = '#f0d060';
      ctx.fillRect(sx + s.w * 0.3, s.y + 4, s.w * 0.4, s.h * 0.25);
      ctx.restore();
    }

    function drawStoneHead(s) {
      if (isOffScreen(s.x - 4, s.y - 4, s.w + 8, s.h + 8)) return;
      const sx = s.x - state.camsX;
      if (drawPropSprite(state.stoneHeadSprite, sx, s.y, s.w, s.h)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#a88868';
      ctx.fillRect(sx + 8, s.y + 6, s.w - 16, s.h - 10);
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(sx + s.w * 0.22, s.y + s.h * 0.28, s.w * 0.18, 8);
      ctx.fillRect(sx + s.w * 0.6, s.y + s.h * 0.28, s.w * 0.18, 8);
      ctx.fillStyle = '#4a8a3a';
      ctx.fillRect(sx + 4, s.y, s.w * 0.45, 12);
      ctx.restore();
    }

    function drawScorpion(sc) {
      const drawW = sc.drawW || SCORPION_DRAW_W;
      const drawH = sc.drawH || SCORPION_DRAW_H;
      const ox = sc.ox != null ? sc.ox : SCORPION_OX;
      const oy = sc.oy != null ? sc.oy : SCORPION_OY;
      if (isOffScreen(sc.x - ox, sc.y - oy, drawW, drawH)) return;
      const sx = sc.x - state.camsX;
      const img = state.scorpionSprite;
      // Face walk direction (art faces right). Dead: upside-down flip while falling.
      const facing = sc.dead ? 1 : sc.vx >= 0 ? 1 : -1;
      const walkFrame = Math.floor(sc.walkT || 0) % 4;
      const bob = sc.dead ? 0 : walkFrame === 1 || walkFrame === 3 ? 2 : 1;
      const drawX = sx - ox;
      const drawY = sc.y - oy + bob;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!sc.dead) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(sx + 10, sc.y + sc.h - 2, Math.max(24, sc.w - 20), 3);
      }
      if (img && img.complete && img.naturalWidth > 0) {
        if (sc.dead) {
          // Upside-down death flip about the hitbox center, then tumble
          const cx = sx + sc.w / 2;
          const cy = sc.y + sc.h / 2;
          ctx.translate(cx, cy);
          ctx.rotate(Math.PI + (sc.flip || 0) * 0.55);
          ctx.translate(-drawW / 2, -drawH / 2);
          ctx.drawImage(img, 0, 0, drawW, drawH);
        } else if (facing < 0) {
          ctx.translate(drawX + drawW, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0, drawW, drawH);
        } else {
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        }
      } else {
        // Fallback block while the sprite loads
        ctx.fillStyle = '#c45a18';
        ctx.fillRect(sx, sc.y, sc.w, sc.h);
      }
      ctx.restore();
    }

    /** Felix-style stepped mesa: 3 stacked tiers with strata stripes + ledge tops. */
    function drawMesa(s) {
      if (isOffScreen(s.x - 2, s.y, s.w + 4, s.h)) return;
      const sx = s.x - state.camsX;
      const y = s.y;
      const w = s.w;
      const h = s.h;
      const tier = s.tier || 0;
      // Match desert ground strata (sand / dirt / rocky)
      const sand = '#d4a05a';
      const sandLite = '#e8b870';
      const dirt = '#7a4a28';
      const dirtLite = '#8a5530';
      const rock = '#4a3428';
      const rockLite = '#6a5040';
      const band = tier === 0 ? dirt : tier === 1 ? rock : dirt;
      const bandLite = tier === 0 ? dirtLite : tier === 1 ? rockLite : dirtLite;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Body with horizontal strata stripes (layered cake sides)
      ctx.fillStyle = band;
      ctx.fillRect(sx, y + 8, w, h - 8);
      const stripeH = 10;
      for (let yy = y + 14; yy < y + h - 4; yy += stripeH + 4) {
        ctx.fillStyle = bandLite;
        ctx.fillRect(sx + 2, yy, w - 4, 4);
        ctx.fillStyle = '#3a2818';
        ctx.fillRect(sx + 2, yy + 4, w - 4, 2);
      }
      // Textured standable top ledge
      ctx.fillStyle = sand;
      ctx.fillRect(sx - 2, y, w + 4, 10);
      ctx.fillStyle = sandLite;
      ctx.fillRect(sx, y + 1, w, 3);
      ctx.fillStyle = '#c48a42';
      for (let i = 6; i < w - 4; i += 14) {
        ctx.fillRect(sx + i, y + 4, 7, 2);
      }
      // Soft undercut shade
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(sx + 2, y + h - 5, w - 4, 5);
      ctx.restore();
    }

    function drawScrub(pr) {
      if (isOffScreen(pr.x, pr.y, pr.w, pr.h)) return;
      const sx = pr.x - state.camsX;
      ctx.fillStyle = '#3a5a28';
      ctx.fillRect(sx + 4, pr.y + 6, pr.w - 8, pr.h - 6);
      ctx.fillStyle = '#4a6a30';
      ctx.fillRect(sx, pr.y + 4, 6, 8);
      ctx.fillRect(sx + pr.w - 6, pr.y + 5, 6, 7);
      ctx.fillRect(sx + Math.floor(pr.w / 2) - 2, pr.y, 5, 8);
    }

    function drawTuft(pr) {
      if (isOffScreen(pr.x, pr.y, pr.w, pr.h)) return;
      const sx = pr.x - state.camsX;
      ctx.fillStyle = '#6a7a28';
      ctx.fillRect(sx + 2, pr.y + 4, 2, pr.h - 4);
      ctx.fillRect(sx + 6, pr.y + 2, 2, pr.h - 2);
      ctx.fillRect(sx + 10, pr.y + 5, 2, pr.h - 5);
      ctx.fillStyle = '#8a9a38';
      ctx.fillRect(sx + 4, pr.y, 2, 5);
      ctx.fillRect(sx + 8, pr.y + 1, 2, 4);
    }

    function spriteOpaqueBottom(img) {
      if (img._opaqueBottom != null) return img._opaqueBottom;
      const sw = img.naturalWidth;
      const sh = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const cctx = c.getContext('2d', { willReadFrequently: true });
      cctx.drawImage(img, 0, 0);
      const data = cctx.getImageData(0, 0, sw, sh).data;
      let row = sh - 1;
      for (; row >= 0; row--) {
        const start = row * sw * 4 + 3;
        let hit = false;
        for (let i = start; i < start + sw * 4; i += 4) {
          if (data[i] > 30) {
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
      img._opaqueBottom = row < 0 ? sh - 1 : row;
      return img._opaqueBottom;
    }

    function drawPropSprite(img, sx, y, w, h) {
      if (!img || !img.complete || !img.naturalWidth) return false;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const destW = Math.max(1, Math.round(w));
      const destH = Math.max(1, Math.round(h));
      const ground = Math.round(y + h);
      const srcH = img.naturalHeight;
      const bottom = spriteOpaqueBottom(img);
      const dy = ground - ((bottom + 1) * destH) / srcH;
      ctx.drawImage(img, 0, 0, img.naturalWidth, srcH, Math.round(sx), dy, destW, destH);
      ctx.restore();
      return true;
    }

    function drawSmallCactus(pr) {
      if (isOffScreen(pr.x, pr.y, pr.w, pr.h)) return;
      const sx = pr.x - state.camsX;
      if (drawPropSprite(state.cactusSprite, sx, pr.y, pr.w, pr.h)) return;
      ctx.fillStyle = '#2f6b2f';
      ctx.fillRect(sx + 5, pr.y, 6, pr.h);
      ctx.fillRect(sx, pr.y + 8, 5, 5);
      ctx.fillRect(sx, pr.y + 4, 4, 10);
      ctx.fillRect(sx + 10, pr.y + 12, 5, 5);
      ctx.fillRect(sx + 11, pr.y + 8, 4, 10);
      ctx.fillStyle = '#3f8b3f';
      ctx.fillRect(sx + 6, pr.y + 2, 3, pr.h - 6);
    }

    function drawRock(s) {
      if (isOffScreen(s.x - 2, s.y, s.w + 4, s.h)) return;
      const sx = s.x - state.camsX;
      const v = s.variant || 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Irregular pixel boulder  -  stacked blocks with shade (not a smooth oval)
      const base = v === 0 ? '#6a5040' : v === 1 ? '#5a4030' : v === 2 ? '#4a3828' : '#7a5848';
      const mid = v === 2 ? '#5a4838' : '#7a6050';
      const lite = '#a88868';
      const dark = '#2a1c14';
      const w = s.w;
      const h = s.h;
      const y = s.y;
      // Bottom mass
      ctx.fillStyle = base;
      ctx.fillRect(sx + 2, y + h * 0.45, w - 4, h * 0.55);
      ctx.fillRect(sx - 1, y + h * 0.62, w * 0.35, h * 0.38);
      ctx.fillRect(sx + w * 0.55, y + h * 0.55, w * 0.5, h * 0.45);
      // Mid shelves (jagged)
      ctx.fillStyle = mid;
      ctx.fillRect(sx + w * 0.12, y + h * 0.28, w * 0.55, h * 0.32);
      ctx.fillRect(sx + w * 0.4, y + h * 0.18, w * 0.42, h * 0.28);
      // Peaks
      ctx.fillStyle = base;
      ctx.fillRect(sx + w * 0.22, y + 2, w * 0.28, h * 0.28);
      ctx.fillRect(sx + w * 0.48, y + 6, w * 0.22, h * 0.22);
      if (v % 2 === 0) ctx.fillRect(sx + w * 0.08, y + h * 0.35, w * 0.18, h * 0.2);
      else ctx.fillRect(sx + w * 0.7, y + h * 0.3, w * 0.2, h * 0.22);
      // Sunlit top edge
      ctx.fillStyle = lite;
      ctx.fillRect(sx + w * 0.24, y + 3, Math.max(5, w * 0.2), 3);
      ctx.fillRect(sx + w * 0.5, y + 8, Math.max(4, w * 0.14), 2);
      // Contact shadow ON the ground line (no hover gap / undercut trench)
      ctx.fillStyle = dark;
      ctx.fillRect(sx + 3, y + h - 3, w - 6, 3);
      ctx.fillRect(sx + w * 0.42, y + h * 0.42, 4, 10);
      ctx.fillRect(sx + w * 0.18, y + h * 0.55, 6, 4);
      // Opaque pixels on the same integer line as the sand.
      const ground = Math.round(y + h);
      ctx.fillStyle = base;
      ctx.fillRect(sx + 1, ground - 2, w - 2, 2);
      ctx.restore();
    }

    function drawBarrel(s) {
      if (isOffScreen(s.x, s.y, s.w, s.h)) return;
      const sx = s.x - state.camsX;
      const y = s.y;
      const w = s.w;
      const h = s.h;
      if (drawPropSprite(state.barrelSprite, sx, y, w, h)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Fallback procedural barrel if sprite not ready
      ctx.fillStyle = '#8a5a28';
      ctx.fillRect(sx + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = '#6a4018';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(sx + 4 + i * Math.floor((w - 8) / 4), y + 2, 2, h - 4);
      }
      ctx.fillStyle = '#3a3a42';
      ctx.fillRect(sx + 1, y + 6, w - 2, 3);
      ctx.fillRect(sx + 1, y + h - 10, w - 2, 3);
      ctx.restore();
    }

    function drawCloud(box) {
      const by = cloudBobY(box) + (box.bounce > 0 ? -box.bounce * 0.5 : 0);
      const y = by;
      const gY = state.groundY;
      const rainReach = box.rain ? Math.max(90, gY - (y + box.h) + 8) : 0;
      if (isOffScreen(box.x, y, box.w, box.h + rainReach)) return;
      const sx = box.x - state.camsX;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const c = box.hit ? '#9aa8c0' : '#e8f0ff';
      const edge = box.hit ? '#6a7890' : '#b8c8e0';
      const w = box.w;
      const h = box.h;
      // Same puff silhouette for desert + jungle (CLOUD_W x CLOUD_H)
      ctx.fillStyle = c;
      ctx.fillRect(sx + w * 0.18, y + h * 0.35, w * 0.64, h * 0.45);
      ctx.fillRect(sx + 2, y + h * 0.48, w * 0.32, h * 0.38);
      ctx.fillRect(sx + w * 0.62, y + h * 0.42, w * 0.34, h * 0.4);
      ctx.fillRect(sx + w * 0.28, y + 2, w * 0.42, h * 0.48);
      ctx.fillStyle = edge;
      ctx.fillRect(sx + w * 0.18, y + h * 0.78, w * 0.64, 3);
      ctx.fillRect(sx + 2, y + h * 0.82, w * 0.32, 3);
      if (!box.hit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + w * 0.36, y + h * 0.2, w * 0.22, 4);
      }
      // v42: misty drizzle — thin streaks, ~35% alpha, cloud bottom → ground
      if (box.rain) {
        const t = Date.now() * 0.001;
        const dropSpan = Math.max(48, gY - (y + h * 0.82));
        ctx.fillStyle = '#cfe8ff';
        for (let i = 0; i < 18; i++) {
          const px = sx + 4 + ((i * 5 + Math.floor(t * 48 + i * 5) * 2) % Math.max(10, w - 8));
          const cycle = ((t * 70 + i * 13) % (dropSpan + 12)) - 4;
          const len = 5 + (i % 3);
          ctx.globalAlpha = 0.32 + (i % 3) * 0.03; // ~0.32-0.38
          ctx.fillRect(px, y + h * 0.82 + cycle, 1, len);
          if (i % 4 === 0) {
            ctx.globalAlpha = 0.22;
            ctx.fillRect(px + 1, y + h * 0.82 + cycle + 2, 1, Math.max(3, len - 2));
          }
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function drawCactus(pr) {
      if (isOffScreen(pr.x, pr.y, pr.w, pr.h)) return;
      const sx = pr.x - state.camsX;
      if (drawPropSprite(state.cactusSprite, sx, pr.y, pr.w, pr.h)) return;
      const trunk = Math.max(14, Math.floor(pr.w * 0.45));
      const mid = sx + Math.floor(pr.w / 2) - Math.floor(trunk / 2);
      ctx.fillStyle = '#2f6b2f';
      ctx.fillRect(mid, pr.y, trunk, pr.h);
      ctx.fillRect(sx, pr.y + 28, trunk, 10);
      ctx.fillRect(sx, pr.y + 16, Math.floor(trunk * 0.75), 28);
      ctx.fillRect(sx + pr.w - trunk, pr.y + 40, trunk, 10);
      ctx.fillRect(sx + pr.w - Math.floor(trunk * 0.75), pr.y + 24, Math.floor(trunk * 0.75), 32);
      ctx.fillStyle = '#3f8b3f';
      ctx.fillRect(mid + 3, pr.y + 4, Math.max(4, trunk - 6), pr.h - 12);
    }

    /** Wrap scroll offset so parallax works both left and right. */
    function wrapScroll(scroll, period) {
      if (!period) return 0;
      return ((scroll % period) + period) % period;
    }

    /** Average the top rows of the painted desert bg so extended sky matches exactly. */
    function ensureDesertBgTopSample(bg) {
      if (!bg || !bg.complete || !bg.naturalWidth) return null;
      if (state._bgTopSample && state._bgTopSample.key === bg.src) return state._bgTopSample;
      try {
        const tw = Math.min(96, bg.naturalWidth);
        const th = Math.min(6, bg.naturalHeight);
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const cctx = c.getContext('2d', { willReadFrequently: true });
        if (!cctx) return null;
        cctx.drawImage(bg, 0, 0, bg.naturalWidth, th, 0, 0, tw, th);
        const data = cctx.getImageData(0, 0, tw, th).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const n = tw * th;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        r = Math.round(r / n);
        g = Math.round(g / n);
        b = Math.round(b / n);
        state._bgTopSample = {
          key: bg.src,
          r,
          g,
          b,
          css: `rgb(${r},${g},${b})`,
          // Zenith: same hue family, only gently deeper  -  keep it one continuous sky
          topCss: `rgb(${Math.max(0, Math.round(r * 0.72))},${Math.max(0, Math.round(g * 0.68))},${Math.max(0, Math.round(b * 0.76))})`,
          midCss: `rgb(${Math.max(0, Math.round(r * 0.88))},${Math.max(0, Math.round(g * 0.86))},${Math.max(0, Math.round(b * 0.9))})`,
          cloudA: `rgb(${Math.min(255, r + 42)},${Math.min(255, g + 34)},${Math.min(255, b + 22)})`,
          cloudB: `rgb(${Math.min(255, r + 22)},${Math.min(255, g + 16)},${Math.min(255, b + 10)})`,
          cloudC: `rgb(${Math.max(0, r - 8)},${Math.max(0, g - 12)},${Math.max(0, b - 4)})`,
        };
        return state._bgTopSample;
      } catch (e) {
        return null;
      }
    }

    /**
     * Extend sky above the painted plate with a seamless vertical gradient that
     * starts from the sampled top-row color (no hard edge). Feathers 40-60px
     * down into the painted image so the join is invisible.
     */
    function fillSeamlessSkyExtension(viewTop, plateTop, w, sample) {
      if (!sample) return;
      const feather = 52;
      const y0 = Math.min(viewTop, plateTop) - 4;
      const y1 = plateTop + feather;
      if (y1 <= y0) return;
      const span = y1 - y0;
      const seamT = Math.max(0.02, Math.min(0.92, (plateTop - y0) / span));
      const grad = ctx.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, sample.topCss);
      grad.addColorStop(Math.max(0.04, seamT * 0.55), sample.midCss);
      grad.addColorStop(seamT, sample.css); // exact bg top color at the plate edge
      grad.addColorStop(Math.min(0.99, seamT + (1 - seamT) * 0.45), `rgba(${sample.r},${sample.g},${sample.b},0.55)`);
      grad.addColorStop(1, `rgba(${sample.r},${sample.g},${sample.b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, w, y1 - y0);
    }

    /** Fallback full-height sky when the painted bg isn't ready yet. */
    function fillDesertSkyFallback(y0, y1, w, gY) {
      if (y1 <= y0) return;
      const grad = ctx.createLinearGradient(0, Math.min(y0, gY - 520), 0, gY);
      grad.addColorStop(0, '#5a4870');
      grad.addColorStop(0.35, '#8a74a2');
      grad.addColorStop(0.62, '#c45c28');
      grad.addColorStop(1, '#e8a040');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, w, y1 - y0);
    }

    /** Sparse chunky clouds matching the painted bg palette (not a foreign purple band). */
    function drawHighSkyClouds(y0, y1, w, camX, sample) {
      if (y1 - y0 < 16) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const scroll = wrapScroll(camX * 0.1, 240);
      const cA = (sample && sample.cloudA) || '#d8c8b0';
      const cB = (sample && sample.cloudB) || '#c8b49c';
      const cC = (sample && sample.cloudC) || '#b09888';
      const rows = [
        { y: 0.22, x0: 28, gap: 175, ww: 34, hh: 9, c: cA },
        { y: 0.4, x0: 100, gap: 200, ww: 42, hh: 11, c: cB },
        { y: 0.58, x0: 50, gap: 185, ww: 26, hh: 8, c: cA },
        { y: 0.76, x0: 130, gap: 220, ww: 36, hh: 10, c: cC },
      ];
      for (const row of rows) {
        const yy = Math.floor(y0 + (y1 - y0) * row.y);
        if (yy < y0 + 2 || yy + row.hh > y1 - 4) continue;
        ctx.fillStyle = row.c;
        for (let x = -scroll + row.x0; x < w + 40; x += row.gap) {
          const sx = Math.floor(x);
          ctx.fillRect(sx, yy, row.ww, row.hh);
          ctx.fillRect(sx + 7, yy - 4, Math.floor(row.ww * 0.58), row.hh);
          ctx.fillRect(sx + Math.floor(row.ww * 0.32), yy + 2, Math.floor(row.ww * 0.48), row.hh - 1);
        }
      }
      ctx.restore();
    }

    function drawDesertBg(opts) {
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const bg = state.desertBg;
      const cam = state.camsX;
      const camY = state.camsY || 0;
      // ONE full background image scrolls slowly as a whole; ground is 1x.
      // Mirror-alternate copies so the wrap has no hard vertical seam.
      const BG = 0.22;
      // Visible world Y range after translate(0,-camY)
      const viewTop = camY - 80;
      const viewBot = camY + h + 80;

      if (bg && bg.complete && bg.naturalWidth) {
        const imgW = bg.naturalWidth;
        const imgH = bg.naturalHeight;
        // Demo plate: full image, same scale and 0.22 parallax. Do not crop.
        const scale = Math.max(w / imgW, (g + 8) / imgH);
        const dw = imgW * scale;
        const dh = imgH * scale;
        const top = g + 4 - dh;
        const period = dw * 2; // image + mirror
        const scroll = wrapScroll(cam * BG, period);
        const sample = ensureDesertBgTopSample(bg);

        // Base fill with exact top-row color so no CSS purple peeks through
        if (sample) {
          ctx.fillStyle = sample.css;
          ctx.fillRect(0, Math.min(viewTop, top) - 4, w, Math.max(g, viewBot) - Math.min(viewTop, top) + 8);
        } else {
          fillDesertSkyFallback(viewTop, g, w, g);
        }

        ctx.imageSmoothingEnabled = false;
        let x = -scroll;
        let flip = false;
        while (x < w + dw) {
          ctx.save();
          if (flip) {
            ctx.translate(x + dw, top);
            ctx.scale(-1, 1);
            ctx.drawImage(bg, 0, 0, dw, dh);
          } else {
            ctx.drawImage(bg, x, top, dw, dh);
          }
          ctx.restore();
          x += dw;
          flip = !flip;
        }

        // Seamless extension + feather over the top of the painted plate (after draw)
        if (sample) {
          fillSeamlessSkyExtension(viewTop, top, w, sample);
          if (viewTop < top + 8) {
            drawHighSkyClouds(viewTop, top + 24, w, cam, sample);
          }
        }
      } else {
        fillDesertSkyFallback(Math.min(viewTop, 0), g, w, g);
        drawHighSkyClouds(Math.min(viewTop, 0), Math.min(g * 0.45, g - 80), w, cam, null);
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(w * 0.7 - cam * BG, g * 0.38, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!(opts && opts.skipStrata)) drawDesertStrata(cam, viewBot);
    }

    function fillJungleSkyFallback(y0, y1, w, gY) {
      if (y1 <= y0) return;
      const grad = ctx.createLinearGradient(0, Math.min(y0, gY - 520), 0, gY);
      grad.addColorStop(0, '#87c8c0');
      grad.addColorStop(0.4, '#5aa888');
      grad.addColorStop(0.75, '#3d7a55');
      grad.addColorStop(1, '#2f6b4a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, w, y1 - y0);
    }

    /**
     * One opaque jungle plate at desert parallax (0.22). The painted dirt,
     * bones, and skull below the grass are cropped off. The grass line sits
     * on the real ground. The blend crossfade is the caller's globalAlpha.
     */
    function drawJungleBg(opts) {
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const bg = state.jungleBg;
      const cam = state.camsX;
      const camY = state.camsY || 0;
      const viewTop = camY - 80;
      const viewBot = camY + h + 80;
      const BG = 0.22;
      // Rows 0..933 are sky, trees, bushes, and grass. Solid dirt starts at 942.
      const SRC_H = 942;
      const GRASS_Y = 934;

      if (bg && bg.complete && bg.naturalWidth) {
        const imgW = bg.naturalWidth;
        const scale = Math.max(w / imgW, (g + 16) / GRASS_Y);
        const dw = imgW * scale;
        const dh = SRC_H * scale;
        // Grass row meets the top of the real ground. The few mixed rows
        // under it tuck behind the ground strip.
        const top = Math.round(g - GRASS_Y * scale);
        const period = dw * 2;
        const scroll = wrapScroll(cam * BG, period);

        fillJungleSkyFallback(Math.min(viewTop, top) - 4, Math.max(g, viewBot), w, g);

        ctx.imageSmoothingEnabled = false;
        let x = -scroll;
        let flip = false;
        while (x < w + dw) {
          ctx.save();
          if (flip) {
            ctx.translate(x + dw, top);
            ctx.scale(-1, 1);
            ctx.drawImage(bg, 0, 0, imgW, SRC_H, 0, 0, dw, dh);
          } else {
            ctx.drawImage(bg, 0, 0, imgW, SRC_H, x, top, dw, dh);
          }
          ctx.restore();
          x += dw;
          flip = !flip;
        }
      } else {
        fillJungleSkyFallback(Math.min(viewTop, 0), g, w, g);
      }

      if (!(opts && opts.skipStrata)) drawJungleStrata(cam, viewBot);
    }

    function jungleGroundReady() {
      const img = state.jungleGround;
      return !!(img && img.complete && img.naturalWidth);
    }

    /**
     * Jungle ground strip. Grass top is the collision line. Art pixels are 1:1
     * with the character sheet. Stones repeat under the strip if the band is taller.
     */
    function drawJungleGroundTile(cam, viewBot, target, topY) {
      const img = state.jungleGround;
      const c = target || ctx;
      const w = viewW();
      const h = viewH();
      const g = Math.round(state.groundY);
      const y0 = topY == null ? g : topY;
      const camY = state.camsY || 0;
      const needBot = Math.max(
        typeof viewBot === 'number' ? viewBot : camY + h + 80,
        g + Math.max(h - g, 48) + 40,
        camY + h + 120
      );
      const depth = Math.max(topY == null ? needBot - g : viewBot, 48);
      const dw = img.naturalWidth;
      const dh = img.naturalHeight;
      const scroll = wrapScroll(cam, dw);
      c.imageSmoothingEnabled = false;
      const stoneSrcY = 40;
      const stoneSrcH = dh - stoneSrcY;
      let x = -scroll;
      while (x < w) {
        c.drawImage(img, Math.round(x), y0, dw, dh);
        let y = y0 + dh;
        const limit = y0 + depth;
        while (y < limit) {
          const rows = Math.max(1, Math.min(stoneSrcH, limit - y));
          c.drawImage(img, 0, stoneSrcY, img.naturalWidth, rows, Math.round(x), y, dw, rows);
          y += rows;
        }
        x += dw;
      }
    }

    /** Desert sand under a jungle-ground wipe. Same ease as the sky crossfade. */
    function drawJungleGroundFade(cam, viewBot, blend) {
      const w = viewW();
      const h = viewH();
      const g = Math.round(state.groundY);
      const camY = state.camsY || 0;
      const needBot = Math.max(
        typeof viewBot === 'number' ? viewBot : camY + h + 80,
        g + Math.max(h - g, 48) + 40,
        camY + h + 120
      );
      const depth = Math.ceil(Math.max(needBot - g, 48));
      const dpr = state.dpr || 1;
      let scratch = state._jgScratch;
      if (!scratch) {
        scratch = document.createElement('canvas');
        state._jgScratch = scratch;
      }
      const pw = Math.max(1, Math.ceil(w * dpr));
      const ph = Math.max(1, Math.ceil(depth * dpr));
      if (scratch.width !== pw || scratch.height !== ph) {
        scratch.width = pw;
        scratch.height = ph;
      }
      const sctx = scratch.getContext('2d');
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, w, depth);
      drawJungleGroundTile(cam, depth, sctx, 0);
      sctx.globalCompositeOperation = 'destination-in';
      const grad = sctx.createLinearGradient(blend.start - cam, 0, blend.end - cam, 0);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        grad.addColorStop(t, 'rgba(0,0,0,' + (t * t).toFixed(3) + ')');
      }
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, w, depth);
      sctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scratch, 0, 0, pw, ph, 0, g, w, depth);
    }

    /**
     * World-X sand→grass wipe across the blend corridor (proves gradual mix at 25/50/75%).
     * Left of blend.start = full desert strata; right of blend.end = full jungle strata.
     */
    function drawBlendStrata(cam, viewBot, blend) {
      if (jungleGroundReady()) {
        drawDesertStrata(cam, viewBot);
        drawJungleGroundFade(cam, viewBot, blend);
        return;
      }
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const camY = state.camsY || 0;
      const needBot = Math.max(
        typeof viewBot === 'number' ? viewBot : camY + h + 80,
        g + Math.max(h - g, 48) + 40,
        camY + h + 120
      );
      const depth = Math.max(needBot - g, 48);
      const topH = Math.max(10, Math.min(26, Math.floor(depth * 0.13)));
      const dirtH = Math.max(24, Math.floor(depth * 0.4));
      const rockH = Math.max(depth - topH - dirtH, 24);
      const topY = g;
      const dirtY = g + topH;
      const rockY = dirtY + dirtH;
      const b0 = blend.start;
      const b1 = blend.end;
      const span = Math.max(1, b1 - b0);
      const step = 3;
      for (let sx = 0; sx < w; sx += step) {
        const worldX = cam + sx + step * 0.5;
        let t = (worldX - b0) / span;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        // smoothstep so mid reads as a real mix, not a hard seam
        t = t * t * (3 - 2 * t);
        const iw = Math.min(step, w - sx);
        // Top: sand → grass
        const sandR = 212;
        const sandG = 160;
        const sandB = 90;
        const grassR = 61;
        const grassG = 138;
        const grassB = 58;
        const tr = Math.round(sandR + (grassR - sandR) * t);
        const tg = Math.round(sandG + (grassG - sandG) * t);
        const tb = Math.round(sandB + (grassB - sandB) * t);
        ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
        ctx.fillRect(sx, topY, iw, topH);
        // Highlight seam
        const hiR = Math.round(232 + (90 - 232) * t);
        const hiG = Math.round(184 + (170 - 184) * t);
        const hiB = Math.round(112 + (72 - 112) * t);
        ctx.fillStyle = `rgb(${hiR},${hiG},${hiB})`;
        ctx.fillRect(sx, topY, iw, 3);
        // Dirt: desert tan-brown → jungle brown
        const dR = Math.round(122 + (106 - 122) * t);
        const dG = Math.round(74 + (58 - 74) * t);
        const dB = Math.round(40 + (28 - 40) * t);
        ctx.fillStyle = `rgb(${dR},${dG},${dB})`;
        ctx.fillRect(sx, dirtY, iw, dirtH);
        // Rock
        const rR = Math.round(74 + (58 - 74) * t);
        const rG = Math.round(52 + (36 - 52) * t);
        const rB = Math.round(40 + (24 - 40) * t);
        ctx.fillStyle = `rgb(${rR},${rG},${rB})`;
        ctx.fillRect(sx, rockY, iw, rockH);
      }
      // Surface texture ticks (sand left / grass right)
      for (let sx = 0; sx < w; sx += 14) {
        const worldX = cam + sx;
        let t = (worldX - b0) / span;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        if (t < 0.55) {
          ctx.fillStyle = '#c48a42';
          ctx.fillRect(sx, topY + 2, 8, 2);
        }
        if (t > 0.45) {
          ctx.fillStyle = '#2a6a28';
          ctx.fillRect(sx + 2, topY + 3, 6, 3);
        }
      }
      // Decor: desert fossils fade out early; jungle roots fade in. Jungle dirt
      // must not keep skulls/ribs after the mix.
      for (const f of state.fossils || []) {
        const sx = f.x - cam;
        if (sx + 40 < -w || sx > w * 2) continue;
        let t = (f.x - b0) / span;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        t = t * t * (3 - 2 * t);
        const sy = Math.min(dirtY + 6 + (f.yOff || 0), dirtY + dirtH - 14);
        if (f.jungle) {
          if (t < 0.35) continue;
          ctx.globalAlpha = Math.min(1, (t - 0.35) / 0.4);
          drawJungleDirtDecor(f.kind || 'root', sx, sy);
          ctx.globalAlpha = 1;
        } else {
          // No desert bones once the corridor starts  -  jungle dirt stays fossil-free.
          if (f.x >= b0) continue;
          drawFossil(f.kind || 'skull', sx, sy);
        }
      }
    }

    function drawJungleStrata(cam, viewBot) {
      if (jungleGroundReady()) {
        drawJungleGroundTile(cam, viewBot);
        return;
      }
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const camY = state.camsY || 0;
      const needBot = Math.max(
        typeof viewBot === 'number' ? viewBot : camY + h + 80,
        g + Math.max(h - g, 48) + 40,
        camY + h + 120
      );
      const depth = Math.max(needBot - g, 48);
      const grassH = Math.max(12, Math.min(26, Math.floor(depth * 0.14)));
      const dirtH = Math.max(28, Math.floor(depth * 0.42));
      const rockH = Math.max(depth - grassH - dirtH, 24);
      const grassY = g;
      const dirtY = g + grassH;
      const rockY = dirtY + dirtH;

      ctx.fillStyle = '#3d8a3a';
      ctx.fillRect(0, grassY, w, grassH);
      ctx.fillStyle = '#5aaa48';
      ctx.fillRect(0, grassY, w, 3);
      const grassScroll = wrapScroll(cam, 14);
      ctx.fillStyle = '#2a6a28';
      for (let x = -grassScroll; x < w; x += 14) {
        ctx.fillRect(x, grassY + 3, 6, 3);
        ctx.fillRect(x + 7, grassY + 7, 5, 2);
      }
      ctx.fillStyle = '#8ad050';
      for (let x = -wrapScroll(cam, 20); x < w; x += 20) {
        ctx.fillRect(x + 2, grassY + 1, 3, 2);
      }

      ctx.fillStyle = '#6a3a1c';
      ctx.fillRect(0, dirtY, w, dirtH);
      ctx.fillStyle = '#7a4a28';
      ctx.fillRect(0, dirtY, w, 2);
      const dirtScroll = wrapScroll(cam, 16);
      ctx.fillStyle = '#4a2810';
      for (let x = -dirtScroll; x < w; x += 16) {
        for (let yy = dirtY + 4; yy < dirtY + dirtH - 4; yy += 12) {
          ctx.fillRect(x, yy, 7, 3);
          ctx.fillRect(x + 8, yy + 5, 5, 2);
        }
      }
      // Soft moss speckles (no desert tan squares)
      ctx.fillStyle = '#3a5a28';
      for (let x = -wrapScroll(cam, 26); x < w; x += 26) {
        for (let yy = dirtY + 10; yy < dirtY + dirtH - 8; yy += 22) {
          ctx.fillRect(x + 4, yy, 2, 1);
        }
      }

      ctx.fillStyle = '#3a2418';
      ctx.fillRect(0, rockY, w, rockH);
      ctx.fillStyle = '#2a1810';
      ctx.fillRect(0, rockY, w, 2);
      const rockScroll = wrapScroll(cam, 18);
      ctx.fillStyle = '#5a4030';
      for (let x = -rockScroll; x < w; x += 18) {
        for (let yy = rockY + 3; yy < rockY + rockH - 6; yy += 14) {
          ctx.fillRect(x + 2, yy, 7, 4);
        }
      }

      const jungleDecor = (state.fossils || []).filter((f) => f.jungle);
      const decor =
        jungleDecor.length > 0
          ? jungleDecor
          : buildJungleBones(state.jungleOrigin || 0, state.solids || []);
      for (const f of decor) {
        const sx = f.x - cam;
        if (sx + 40 < -w || sx > w * 2) continue;
        const sy = Math.min(dirtY + 6 + (f.yOff || 0), dirtY + dirtH - 14);
        drawJungleDirtDecor(f.kind || 'root', sx, sy);
      }
    }

    /** Pixel fossil sprites  -  decorative only, scroll with ground @ 1x. */
    function drawFossil(kind, sx, sy) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(sx, sy);
      ctx.scale(2, 2);
      sx = 0;
      sy = 0;
      const bone = '#d8c9a0';
      const boneDark = '#a89068';
      const boneLite = '#efe6c8';
      if (kind === 'skull') {
        ctx.fillStyle = bone;
        ctx.fillRect(sx, sy, 16, 12);
        ctx.fillRect(sx + 12, sy + 4, 7, 6);
        ctx.fillStyle = '#3a2a18';
        ctx.fillRect(sx + 3, sy + 3, 4, 4);
        ctx.fillRect(sx + 9, sy + 3, 4, 4);
        ctx.fillStyle = boneDark;
        ctx.fillRect(sx + 2, sy + 10, 3, 4);
        ctx.fillRect(sx + 6, sy + 10, 3, 4);
        ctx.fillRect(sx + 10, sy + 10, 3, 4);
      } else if (kind === 'tusk') {
        ctx.fillStyle = boneLite;
        ctx.fillRect(sx, sy + 8, 3, 3);
        ctx.fillRect(sx + 2, sy + 6, 3, 3);
        ctx.fillRect(sx + 4, sy + 4, 3, 3);
        ctx.fillRect(sx + 6, sy + 2, 4, 3);
        ctx.fillRect(sx + 9, sy, 4, 3);
        ctx.fillRect(sx + 12, sy - 2, 3, 3);
        ctx.fillStyle = boneDark;
        ctx.fillRect(sx + 1, sy + 9, 2, 1);
      } else if (kind === 'ribs') {
        ctx.fillStyle = bone;
        for (let i = 0; i < 5; i++) {
          ctx.fillRect(sx + i * 4, sy + (i % 2), 3, 10 - (i % 2));
        }
        ctx.fillStyle = boneDark;
        ctx.fillRect(sx, sy + 4, 18, 2);
      } else if (kind === 'spine') {
        ctx.fillStyle = bone;
        ctx.fillRect(sx, sy + 4, 20, 3);
        for (let i = 0; i < 6; i++) {
          ctx.fillRect(sx + 1 + i * 3, sy, 2, 4);
          ctx.fillRect(sx + 1 + i * 3, sy + 7, 2, 3);
        }
      } else if (kind === 'ammonite') {
        ctx.fillStyle = boneDark;
        ctx.fillRect(sx + 1, sy + 1, 12, 12);
        ctx.fillStyle = bone;
        ctx.fillRect(sx + 4, sy + 4, 6, 6);
        ctx.fillStyle = boneLite;
        ctx.fillRect(sx + 6, sy + 6, 3, 3);
        ctx.fillStyle = bone;
        ctx.fillRect(sx + 11, sy, 4, 3);
      } else if (kind === 'femur') {
        ctx.fillStyle = bone;
        ctx.fillRect(sx, sy + 1, 5, 4);
        ctx.fillRect(sx + 3, sy + 2, 16, 4);
        ctx.fillRect(sx + 16, sy + 1, 5, 5);
        ctx.fillStyle = boneDark;
        ctx.fillRect(sx + 6, sy + 3, 10, 1);
      } else {
        ctx.fillStyle = bone;
        ctx.fillRect(sx, sy + 2, 10, 3);
        ctx.fillRect(sx + 7, sy, 4, 4);
      }
      ctx.restore();
    }

    /**
     * Cross-section ground: sand → dirt → rocky dirt, with sparse fossils.
     * All scroll at 1x with the camera (decorative, no collision).
     * Depth always reaches viewBot so scrolled-up mesa/cloud shots never show
     * a solid purple void under the dirt.
     */
    function drawDesertStrata(cam, viewBot) {
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const camY = state.camsY || 0;
      // Fill from sand line through the bottom of the visible view (+ margin)
      const needBot = Math.max(
        typeof viewBot === 'number' ? viewBot : camY + h + 80,
        g + Math.max(h - g, 48) + 40,
        camY + h + 120
      );
      const depth = Math.max(needBot - g, 48);
      // Keep sand thin; expand dirt + rock so taller fill still reads as strata
      const sandH = Math.max(10, Math.min(28, Math.floor(depth * 0.12)));
      const dirtH = Math.max(22, Math.floor(depth * 0.38));
      const rockH = Math.max(depth - sandH - dirtH, 24);
      const sandY = Math.round(g);
      const dirtY = sandY + sandH;
      const rockY = dirtY + dirtH;

      // --- Sand top ---
      ctx.fillStyle = '#d4a05a';
      ctx.fillRect(0, sandY, w, sandH);
      ctx.fillStyle = '#e8b870';
      ctx.fillRect(0, sandY, w, 3);
      const sandScroll = wrapScroll(cam, 16);
      ctx.fillStyle = '#c48a42';
      for (let x = -sandScroll; x < w; x += 16) {
        ctx.fillRect(x, sandY + 2, 8, 2);
        ctx.fillRect(x + 5, sandY + 5, 5, 2);
      }
      ctx.fillStyle = '#f0c888';
      for (let x = -wrapScroll(cam, 22); x < w; x += 22) {
        ctx.fillRect(x + 3, sandY + 1, 3, 1);
      }

      // --- Dirt layer ---
      ctx.fillStyle = '#7a4a28';
      ctx.fillRect(0, dirtY, w, dirtH);
      ctx.fillStyle = '#8a5530';
      ctx.fillRect(0, dirtY, w, 2);
      const dirtScroll = wrapScroll(cam, 14);
      ctx.fillStyle = '#5a3218';
      for (let x = -dirtScroll; x < w; x += 14) {
        for (let yy = dirtY + 4; yy < dirtY + dirtH - 4; yy += 11) {
          ctx.fillRect(x, yy, 6, 3);
          ctx.fillRect(x + 7, yy + 5, 5, 2);
        }
      }
      ctx.fillStyle = '#9a6340';
      for (let x = -wrapScroll(cam, 20); x < w; x += 20) {
        for (let yy = dirtY + 6; yy < dirtY + dirtH - 6; yy += 16) {
          ctx.fillRect(x + 4, yy, 2, 2);
        }
      }

      // --- Rocky dirt (extends as far as needed under the camera) ---
      ctx.fillStyle = '#4a3428';
      ctx.fillRect(0, rockY, w, rockH);
      ctx.fillStyle = '#3a2818';
      ctx.fillRect(0, rockY, w, 2);
      const rockScroll = wrapScroll(cam, 18);
      ctx.fillStyle = '#6a5040';
      for (let x = -rockScroll; x < w; x += 18) {
        for (let yy = rockY + 3; yy < rockY + rockH - 6; yy += 14) {
          ctx.fillRect(x + 2, yy, 7, 4);
          ctx.fillRect(x + 10, yy + 5, 5, 3);
        }
      }
      ctx.fillStyle = '#2a1c10';
      for (let x = -wrapScroll(cam, 24); x < w; x += 24) {
        for (let yy = rockY + 8; yy < rockY + rockH - 4; yy += 18) {
          ctx.fillRect(x, yy, 10, 3);
          ctx.fillRect(x + 8, yy - 3, 3, 2);
        }
      }

      // Sparse prehistoric fossils (world-locked @ 1x)  -  keep near upper strata.
      // Never draw desert bones once the world-X is inside/after the jungle blend.
      if (!state.fossils || !state.fossils.length) {
        state.fossils = buildDesertFossils();
      }
      const fossilDirtCap = dirtY + Math.min(dirtH - 8, 80);
      const fossilRockCap = rockY + Math.min(rockH - 8, 90);
      const blend = state.blend;
      for (const f of state.fossils) {
        if (f.jungle) continue; // roots/stones belong to jungle strata only
        if (blend && f.x >= blend.start) continue;
        if (state.enteredJungle && state.jungleOrigin != null && f.x >= state.jungleOrigin) continue;
        const sx = f.x - cam;
        // Fossils are tiny decorations  -  keep a full-screen margin
        if (sx + 32 < -(w + 32) || sx > w + (w + 32)) continue;
        let sy = dirtY + 4;
        if (f.layer === 'rock') sy = Math.min(rockY + 3 + (f.yOff || 0), fossilRockCap);
        else if (f.layer === 'dirt') sy = Math.min(dirtY + 3 + (f.yOff || 0), fossilDirtCap);
        else sy = sandY + sandH - 2; // rarely peek under sand seam
        drawFossil(f.kind, sx, sy);
      }
    }

    function buildDesertFossils() {
      // Guaranteed variety early, then denser mix across the whole desert
      const roster = [
        { x: 420, kind: 'skull', layer: 'dirt', yOff: 2 },
        { x: 520, kind: 'ribs', layer: 'dirt', yOff: 4 },
        { x: 610, kind: 'tusk', layer: 'rock', yOff: 1 },
        { x: 720, kind: 'ammonite', layer: 'rock', yOff: 3 },
        { x: 840, kind: 'spine', layer: 'dirt', yOff: 2 },
        { x: 960, kind: 'femur', layer: 'rock', yOff: 2 },
        { x: 1100, kind: 'tusk', layer: 'dirt', yOff: 1 },
        { x: 1240, kind: 'ribs', layer: 'rock', yOff: 4 },
      ];
      const kinds = ['skull', 'tusk', 'ribs', 'spine', 'ammonite', 'femur', 'shard', 'tusk', 'ribs', 'ammonite', 'spine', 'femur'];
      const layers = ['dirt', 'rock', 'dirt', 'rock', 'dirt', 'rock', 'dirt', 'rock', 'dirt', 'rock', 'dirt', 'rock'];
      const list = roster.slice();
      const rnd = makeDesertRng(DESERT_SEED ^ 0xF05511);
      let x = 1400;
      let i = 0;
      while (x < DEMO_DESERT_LEN - 200) {
        const gap = 140 + Math.floor(rnd() * 200);
        x += gap;
        list.push({
          x,
          kind: kinds[i % kinds.length],
          layer: layers[i % layers.length],
          yOff: Math.floor(rnd() * 6),
        });
        if (rnd() < 0.35) {
          list.push({
            x: x + 22 + Math.floor(rnd() * 24),
            kind: kinds[(i + 3) % kinds.length],
            layer: layers[(i + 1) % layers.length],
            yOff: Math.floor(rnd() * 5),
          });
        }
        i += 1;
      }
      return list;
    }

    /**
     * Modern high-detail character from Choose Your Character 3D side renders.
     * Intentionally NOT pixel-matched to the retro world: smooth shading,
     * anti-aliased edges, hi-DPI sheets. World props stay chunky pixel art.
     */
    function charPalette() {
      const isB = state.char === 'b';
      return {
        isB,
        shirt: isB ? '#f2f2f2' : '#1a2a48',
        jeans: isB ? '#6a8eb8' : '#3a3a42',
        jeansLite: isB ? '#8aacd0' : '#5a5a64',
        jeansDark: isB ? '#4a6a90' : '#222228',
        jeansCuff: isB ? '#5a5a62' : '#6a6a72',
        skin: '#c9a07a',
        skinDark: '#a07852',
        skinLite: '#dbb894',
        shoe: '#2a2a30',
        shoeSole: '#e8e8e8',
      };
    }

    function gaitFrame(frame, running) {
      // Classic 8-phase walk: contact → down → pass → up (each leg)
      const amp = running ? 1.35 : 1;
      const table = [
        { fSwing: 20, fLift: 0, fKnee: 4, bSwing: -18, bLift: 14, bKnee: 18, bob: 0, arm: -16, lean: 0.03 },
        { fSwing: 12, fLift: 0, fKnee: 2, bSwing: -6, bLift: 20, bKnee: 22, bob: 2, arm: -10, lean: 0.04 },
        { fSwing: 4, fLift: 1, fKnee: 6, bSwing: 6, bLift: 16, bKnee: 16, bob: 3.5, arm: -2, lean: 0.05 },
        { fSwing: -8, fLift: 8, fKnee: 14, bSwing: 16, bLift: 4, bKnee: 6, bob: 1.5, arm: 8, lean: 0.04 },
        { fSwing: -18, fLift: 14, fKnee: 18, bSwing: 20, bLift: 0, bKnee: 4, bob: 0, arm: 16, lean: 0.03 },
        { fSwing: -6, fLift: 20, fKnee: 22, bSwing: 12, bLift: 0, bKnee: 2, bob: 2, arm: 10, lean: 0.04 },
        { fSwing: 6, fLift: 16, fKnee: 16, bSwing: 4, bLift: 1, bKnee: 6, bob: 3.5, arm: 2, lean: 0.05 },
        { fSwing: 16, fLift: 4, fKnee: 6, bSwing: -8, bLift: 8, bKnee: 14, bob: 1.5, arm: -8, lean: 0.04 },
      ];
      const t = table[frame & 7];
      return {
        fSwing: t.fSwing * amp,
        fLift: t.fLift * amp,
        fKnee: t.fKnee * amp,
        bSwing: t.bSwing * amp,
        bLift: t.bLift * amp,
        bKnee: t.bKnee * amp,
        bob: t.bob * (running ? 1.25 : 1),
        arm: t.arm * amp,
        lean: t.lean * (running ? 1.4 : 1),
      };
    }

    function enableCharSmooth() {
      ctx.imageSmoothingEnabled = true;
      if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
    }

    function roundCapsule(x0, y0, x1, y1, r, c0, c1) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(x0, y0);
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, c1);
      g.addColorStop(0.45, c0);
      g.addColorStop(1, c1);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(len, -r);
      ctx.arc(len, 0, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(0, r);
      ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2);
      ctx.fill();
      ctx.restore();
    }

    function drawSmoothLeg(hipX, hipY, swing, lift, kneeBend, P, scale) {
      const s = scale || 1;
      const thigh = 20 * s;
      const shin = 19 * s;
      // Knee pulled forward with bend; shin continues to heel/toe
      const kneeX = hipX + swing * 0.52 * s;
      const kneeY = hipY + thigh - lift * 0.55 * s + kneeBend * 0.18 * s;
      const footX = kneeX + swing * 0.42 * s + kneeBend * 0.08 * s;
      const footY = hipY + thigh + shin - lift * 0.28 * s;
      // Baggy thigh + shin follow the bones
      roundCapsule(hipX, hipY, kneeX, kneeY, 8.2 * s, P.jeans, P.jeansDark);
      roundCapsule(kneeX, kneeY, footX, footY - 5 * s, 6.4 * s, P.jeansDark, P.jeans);
      // Rolled cuff over ankle
      const g = ctx.createLinearGradient(footX - 9 * s, footY - 11 * s, footX + 9 * s, footY);
      g.addColorStop(0, P.jeansCuff);
      g.addColorStop(1, P.jeansLite);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(footX, footY - 6 * s, 8.5 * s, 3.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Shoe (heel strike / toe-off reads from footY + swing)
      const toe = swing >= 0 ? 3.5 * s : 1.5 * s;
      ctx.fillStyle = P.shoe;
      ctx.beginPath();
      ctx.ellipse(footX + toe, footY - 1.5 * s, 11 * s, 4.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.shoeSole;
      ctx.beginPath();
      ctx.ellipse(footX + toe, footY + 2 * s, 11 * s, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawSmoothArm(sx, sy, ex, ey, P) {
      roundCapsule(sx, sy, ex, ey, 3.6, P.skin, P.skinDark);
      ctx.fillStyle = P.skinLite;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawModelUpper(sheet, destW, destH, topY, lean) {
      // Head + torso only (cut above stuck idle legs) from the 3D side render
      const srcH = sheet.height;
      const srcW = sheet.width;
      const cut = Math.floor(srcH * 0.5);
      ctx.save();
      if (lean) {
        ctx.translate(0, topY + destH * 0.32);
        ctx.rotate(lean);
        ctx.translate(0, -(topY + destH * 0.32));
      }
      ctx.drawImage(sheet, 0, 0, srcW, cut, -destW * 0.52, topY, destW, destH * 0.5);
      ctx.restore();
    }

    function drawSideCharacterAt(px, py, pw, ph, opts) {
      const facing = (opts && opts.facing) || state.facing || 1;
      const moving = opts && opts.moving != null ? opts.moving : Math.abs(state.player.vx) > 0.2;
      const running = opts && opts.running != null ? opts.running : isRunningMove() && moving;
      const airborne = opts && opts.airborne != null ? opts.airborne : !state.player.onGround;
      const stopping = !!(state.walkStopT > 0);
      const frame =
        opts && opts.frame != null ? opts.frame : walkFrameIndex(running, null);
      const P = charPalette();
      const sheet = charSheet(P.isB);
      // Keep walk sheet through plant-frame stop so idle handoff doesn't snap mid-stride
      const wantGait = !!(moving || stopping || (opts && opts.gait)) && !airborne;

      ctx.save();
      enableCharSmooth();
      const cx = px + pw / 2;
      ctx.translate(cx, 0);
      ctx.scale(facing, 1);

      const destH = ph;
      const destW = sheet
        ? Math.max(48, destH * (sheet.width / sheet.height))
        : Math.max(48, pw * 0.85);

      // --- Mount anim or bike/panther ride ---
      if (state.mount && !(opts && opts.gait)) {
        const fi = opts && opts.mountFrame != null ? opts.mountFrame : mountFrameIndex();
        ctx.restore(); // undo facing translate; drawMount handles facing
        const groundY = py + ph;
        ctx.save();
        ctx.translate(cx, 0);
        if (state.mount.kind === 'panther') {
          const atlas = pantherSheetPack('mount');
          // Mount sheet is 3 seated/approach frames (Mitch mount-3).
          if (!drawPantherSheetFrame(atlas, fi % 3, 3, groundY, facing, 0)) {
            drawParkedPantherSprite(-Math.round(bikeFootprintSize().w * 0.5), groundY - 70, facing, false);
          }
        } else if (!drawMountSheetFrame(fi, groundY, facing)) {
          drawParkedBikeSprite(-58, groundY - 70, facing, false);
        }
        ctx.restore();
        return;
      }
      if (state.power === 'panther' && !(opts && opts.gait)) {
        const groundY = py + ph;
        const pitch =
          opts && opts.bikePitch != null ? opts.bikePitch : bikeJumpPitch();
        ctx.restore();
        ctx.save();
        ctx.translate(cx, 0);
        const airborneP = !state.player.onGround;
        if (airborneP || (opts && opts.jumpFrame != null)) {
          const jf = opts && opts.jumpFrame != null ? opts.jumpFrame : pantherJumpFrame();
          const atlas = pantherSheetPack('jump');
          // Jump sheet is 8 seated frames.
          if (!drawPantherSheetFrame(atlas, jf % 8, 8, groundY, facing, pitch)) {
            drawParkedPantherSprite(-Math.round(bikeFootprintSize().w * 0.5), groundY - 70, facing, false);
          }
        } else {
          const wf = opts && opts.walkFrame != null ? opts.walkFrame : pantherWalkFrame();
          const atlas = pantherSheetPack('walk');
          if (!drawPantherSheetFrame(atlas, wf % 12, 12, groundY, facing, 0)) {
            drawParkedPantherSprite(-Math.round(bikeFootprintSize().w * 0.5), groundY - 70, facing, false);
          }
        }
        ctx.restore();
        return;
      }
      if (state.power === 'bike' && !(opts && opts.gait)) {
        const groundY = py + ph;
        const movingBike =
          Math.abs(state.player.vx) > 0.4 || !!(opts && opts.spray) || !!state.debugSpray;
        const pitch =
          opts && opts.bikePitch != null ? opts.bikePitch : bikeJumpPitch();
        // Dust phase advances in step(); draw uses current frame
        ctx.restore();
        ctx.save();
        ctx.translate(cx, 0);
        // Dust behind rear wheel (both navy + white)
        if (movingBike || (state.bikeDust && state.bikeDust.phase !== 'off')) {
          ctx.save();
          ctx.scale(facing, 1);
          const bikeW =
            state.bikeSprite && state.bikeSprite.naturalWidth > 16
              ? state.bikeSprite.naturalWidth
              : 132;
          drawBikeDirtSpray(-bikeW * 0.5, groundY - 58, 1);
          ctx.restore();
        }
        // Mount sheet frame 3 = seated rider on new-bike composite (both chars)
        if (!drawMountSheetFrame(2, groundY, facing, pitch)) {
          drawParkedBikeSprite(-58, groundY - 70, facing, false);
        }
        ctx.restore();
        return;
      }

      if (state.power === 'skate' && !(opts && opts.gait)) {
        ctx.imageSmoothingEnabled = false;
        drawPixelSkate(-28, py + ph - 30, 1, false);
        enableCharSmooth();
        if (sheet) {
          ctx.drawImage(sheet, -destW * 0.52, py - 4, destW, destH);
        } else {
          drawWalkSheetFrame(0, destH, py);
        }
        ctx.restore();
        return;
      }

      // Foot jump / landing sequence (not while powered). Bike never uses these frames.
      const ja = state.jumpAnim;
      const inJumpAnim =
        !state.power &&
        ja &&
        (airborne || ja.landedT != null || !ja.launched) &&
        !(opts && opts.gait);
      if (inJumpAnim || (opts && opts.jumpFrame != null)) {
        const jf = opts && opts.jumpFrame != null ? opts.jumpFrame : jumpDrawFrame();
        if (!drawJumpSheetFrame(jf, destH, py)) {
          drawIdleFrame(destH, py);
        }
        ctx.restore();
        return;
      }

      // Idle / grounded still: Mitch standing side-profile
      if (!wantGait && !airborne && !(opts && opts.gait)) {
        if (!drawIdleFrame(destH, py)) {
          if (sheet) ctx.drawImage(sheet, -destW * 0.52, py, destW, destH);
          else drawWalkSheetFrame(0, destH, py);
        }
        ctx.restore();
        return;
      }

      // Walk / run: Mitch's 8-frame PS1 sheet (feet baseline, crisp, not pixelated)
      if (wantGait || (opts && opts.gait)) {
        if (!drawWalkSheetFrame(frame, destH, py)) {
          // Fallback if atlas not loaded yet
          const gait = gaitFrame(frame, running);
          drawSmoothLeg(-3, py + destH * 0.5, gait.bSwing, gait.bLift, gait.bKnee, P, 1);
          if (sheet) drawModelUpper(sheet, destW, destH, py + gait.bob, gait.lean);
          drawSmoothLeg(4, py + destH * 0.5, gait.fSwing, gait.fLift, gait.fKnee, P, 1);
        }
        ctx.restore();
        return;
      }

      // Airborne without jumpAnim (edge cases): idle-ish tuck fallback
      if (!drawJumpSheetFrame(6, destH, py)) {
        drawIdleFrame(destH, py);
      }
      ctx.restore();
    }

    function drawSideCharacter(px, py, pw, ph) {
      drawSideCharacterAt(px, py, pw, ph, null);
    }

    function drawWalkCycleStrip() {
      const w = viewW();
      const camY = state.camsY || 0;
      const bandY = camY + 8;
      ctx.fillStyle = 'rgba(8,10,16,0.88)';
      ctx.fillRect(0, bandY, w, 156);
      enableCharSmooth();
      ctx.fillStyle = '#f0c040';
      ctx.font = '600 12px system-ui,sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('WALK x8 (Mitch sheet)', 8, bandY + 16);
      const slotW = Math.floor((w - 16) / 8);
      for (let i = 0; i < 8; i++) {
        const sx = 8 + i * slotW + Math.floor(slotW / 2);
        drawSideCharacterAt(sx - STAND_W / 2, bandY + 22, STAND_W, STAND_H, {
          facing: 1,
          moving: true,
          running: false,
          airborne: false,
          frame: i,
          gait: true,
        });
      }
    }

    function drawPlane(sx, sy, angle, propSpin) {
      ctx.save();
      ctx.translate(sx + 68, sy + 30);
      ctx.rotate(angle || 0);
      ctx.fillStyle = '#e8e4dc';
      ctx.fillRect(-64, -12, 118, 26);
      ctx.fillStyle = '#cfc8bc';
      ctx.fillRect(34, -8, 34, 18);
      ctx.fillStyle = '#3a5a78';
      ctx.fillRect(-20, -8, 18, 12);
      ctx.fillRect(4, -8, 16, 12);
      ctx.fillStyle = '#d8d2c8';
      ctx.fillRect(-42, -30, 98, 14);
      ctx.fillStyle = '#d0cac0';
      ctx.fillRect(-72, -34, 16, 30);
      ctx.fillRect(-80, -12, 26, 10);
      ctx.fillStyle = '#333';
      ctx.fillRect(-16, 14, 6, 16);
      ctx.fillRect(18, 14, 6, 16);
      ctx.beginPath();
      ctx.arc(-13, 30, 6, 0, Math.PI * 2);
      ctx.arc(21, 30, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(68, 0);
      ctx.rotate(propSpin || 0);
      ctx.fillStyle = '#555';
      ctx.fillRect(-4, -22, 8, 44);
      ctx.fillRect(-22, -4, 44, 8);
      ctx.restore();
      ctx.restore();
    }

    function drawRunway() {
      const rw = state.runway;
      if (!rw) return;
      if (isOffScreen(rw.x, state.groundY - 4, rw.w, 18)) return;
      const sx = rw.x - state.camsX;
      const g = state.groundY;
      ctx.fillStyle = '#3a3a42';
      ctx.fillRect(sx, g - 4, rw.w, 18);
      ctx.fillStyle = '#fff8e8';
      for (let i = 12; i < rw.w - 20; i += 36) ctx.fillRect(sx + i, g + 4, 18, 3);
    }

    /** Tall end pole: ball on top, flag rises from the bottom after the grab. */
    function drawFinishFlag() {
      const f = state.finish;
      if (!f) return;
      const g = state.groundY;
      const top = poleTopY();
      const poleH = g - top;
      if (poleH < 40) return;
      if (isOffScreen(f.x - 8, top, 48, poleH + 8)) return;
      const poleX = Math.round(f.x - state.camsX);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(poleX, top + 8, 6, poleH - 8);
      ctx.fillStyle = '#f4f0e6';
      ctx.fillRect(poleX + 1, top + 8, 2, poleH - 8);
      ctx.fillStyle = '#f4f0e6';
      ctx.fillRect(poleX - 3, top, 12, 12);
      ctx.fillStyle = '#c8c0a8';
      ctx.fillRect(poleX - 1, top + 2, 8, 8);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(poleX + 1, top + 4, 4, 4);
      const slide = state.flagSlide;
      const u = slide ? Math.max(0, Math.min(1, slide.rise != null ? slide.rise : slide.t / slide.dur)) : 0;
      const flagTop = top + 14;
      const flagBot = g - 36;
      const fy = Math.round(flagBot + (flagTop - flagBot) * u);
      const fw = 28;
      const fh = 20;
      const cell = 4;
      for (let row = 0; row < fh / cell; row++) {
        for (let col = 0; col < fw / cell; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#f4f0e6' : '#1a1a1a';
          ctx.fillRect(poleX + 6 + col * cell, fy + row * cell, cell, cell);
        }
      }
    }

    /** City art past the jungle cut. Visible, not playable. */
    function drawCityPeek() {
      const img = state.cityPeek;
      const cut = state.cityCut;
      if (!cut || !img || !img.complete || !img.naturalWidth) return;
      const w = viewW();
      const h = viewH();
      const g = state.groundY;
      const cam = state.camsX;
      const camY = state.camsY || 0;
      const sx = cut - cam;
      if (sx > w + 8) return;
      const scale = g / CITY_PLAT_Y;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const top = Math.round(g - CITY_PLAT_Y * scale);
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, camY - 20, Math.max(dw, w), h + camY + 40);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(sx), top, dw, dh);
      ctx.restore();
      ctx.fillStyle = '#0c0614';
      ctx.fillRect(Math.round(sx), camY - 8, 4, h + 24);
    }

    function drawBikePoof() {
      const po = state.bikePoof;
      if (!po) return;
      const u = Math.max(0, Math.min(1, po.t / po.dur));
      const cx = po.x + po.w * 0.5 - state.camsX;
      const cy = po.y + po.h * 0.5;
      const r = 6 + Math.floor(u * 20);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = '#fff6d0';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 2, Math.round(cy + Math.sin(a) * r) - 2, 4, 4);
      }
      ctx.fillStyle = '#ffd34d';
      ctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 3, 6, 6);
      ctx.restore();
    }

    function draw() {
      const L = LEVELS[state.levelIndex];
      const w = viewW();
      const h = viewH();
      const camY = state.camsY || 0;

      const dpr = state.dpr || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // World layer scrolls with camsY (mesa climbs)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.translate(0, -camY);

      // Seamless desert→jungle: camera-locked crossfade (ignore enteredJungle so
      // mid-corridor never snaps to full jungle — that broke the v39 blend proof).
      const blend = state.blend;
      let bgMode = L.id;
      let blendT = 0;
      if (blend) {
        const midCam = state.camsX + w * 0.5;
        blendT = Math.max(0, Math.min(1, (midCam - blend.start) / Math.max(1, blend.end - blend.start)));
        if (blendT <= 0.02) bgMode = 'desert';
        else if (blendT >= 0.98) bgMode = 'jungle';
        else bgMode = 'blend';
      } else if (state.enteredJungle || state.levelIndex === 1) {
        bgMode = 'jungle';
      }
      if (bgMode === 'desert') {
        drawDesertBg();
      } else if (bgMode === 'jungle') {
        drawJungleBg();
      } else if (bgMode === 'blend') {
        const viewBot = (state.camsY || 0) + h + 80;
        const cam = state.camsX;
        // True alpha crossfade over the same corridor as the ground wipe.
        // Draw desert opaque, then jungle at eased t (source-over). Ease-in
        // (t^2) keeps mid-corridor closer to half desert; linear/t^1.5 still
        // read mostly jungle by 50% because the jungle plate is denser.
        const t = Math.max(0, Math.min(1, blendT));
        const bt = t * t;
        drawDesertBg({ skipStrata: true });
        ctx.save();
        ctx.globalAlpha = bt;
        drawJungleBg({ skipStrata: true });
        ctx.restore();
        drawBlendStrata(cam, viewBot, blend);
      } else {
        const grad = ctx.createLinearGradient(0, camY, 0, camY + h);
        grad.addColorStop(0, L.sky[0]);
        grad.addColorStop(0.55, L.sky[1]);
        grad.addColorStop(1, L.sky[2]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, camY - 40, w, h + 80);
        ctx.fillStyle = L.accent;
        ctx.beginPath();
        ctx.arc(w * 0.78 - state.camsX * 0.12, state.groundY * 0.28, 26, 0, Math.PI * 2);
        ctx.fill();
        if (L.id === 'beach') {
          ctx.fillStyle = '#16365f';
          ctx.fillRect(0, state.groundY - 16, w, 16);
        }
        if (L.id === 'cyber') {
          ctx.strokeStyle = 'rgba(255,43,214,0.4)';
          for (let i = 0; i < 10; i++) {
            const bx = ((i * 150 - state.camsX * 0.45) % (w + 150)) - 40;
            ctx.strokeRect(bx, state.groundY - 130 - (i % 4) * 24, 36, 130 + (i % 4) * 24);
          }
        }
        ctx.fillStyle = L.ground;
        ctx.fillRect(0, state.groundY, w, Math.max(h, state.groundY + 200) - state.groundY + camY);
      }

      drawCityPeek();
      drawRunway();
      drawFinishFlag();

      // Mesa bodies first (behind the player) so he rides past tier faces
      state.solids.forEach((s) => {
        if (s.kind === 'mesa') drawMesa(s);
      });

      state.props.forEach((pr) => {
        if (pr.kind === 'cactus') drawCactus(pr);
        else if (pr.kind === 'cactus-sm') drawSmallCactus(pr);
        else if (pr.kind === 'scrub') drawScrub(pr);
        else if (pr.kind === 'tuft') drawTuft(pr);
        else {
          if (isOffScreen(pr.x, pr.y, pr.w, pr.h)) return;
          const sx = pr.x - state.camsX;
          ctx.fillStyle = '#4a3020';
          ctx.fillRect(sx, pr.y, pr.w, pr.h);
        }
      });

      state.solids.forEach((s) => {
        if (s.kind === 'mesa' || s.kind === 'mesa-wall') return;
        if (s.kind === 'barrel') drawBarrel(s);
        else if (s.kind === 'treasure') drawTreasure(s);
        else if (s.kind === 'stone-head') drawStoneHead(s);
        else drawRock(s);
      });

      // Sky ship → hull cloud band → ladder (ladder always in front of clouds)
      if (state.skyShip) {
        syncSkyShip();
        drawSkyShip(state.skyShip);
        drawShipCloudBand(state.skyShip);
      }

      for (const c of state.climbs) {
        const bot = c.bottomY != null ? c.bottomY : c.y + c.h;
        const top = c.topY != null ? c.topY : c.y;
        const h = Math.max(8, bot - top);
        if (isOffScreen(c.x, top, c.w || 18, h)) continue;
        if (c.kind === 'ship-ladder') drawShipLadder(c);
        else {
          const sx = c.x - state.camsX;
          ctx.fillStyle = '#8b6914';
          ctx.fillRect(sx + 4, top, 10, h);
        }
      }

      for (const o of state.overheads) {
        if (isOffScreen(o.x, o.y, o.w, o.h)) continue;
        const sx = o.x - state.camsX;
        ctx.fillStyle = o.kind === 'ledge' ? '#5a4a3a' : '#2a2a38';
        ctx.fillRect(sx, o.y, o.w, o.h);
      }

      for (const hz of state.hazards) {
        if (isOffScreen(hz.x, hz.y, hz.w, hz.h)) continue;
        const sx = hz.x - state.camsX;
        ctx.fillStyle = hz.kind === 2 ? '#111' : hz.kind === 1 ? '#3d2a1c' : '#2f6b2f';
        ctx.fillRect(sx, hz.y, hz.w, hz.h);
        ctx.fillStyle = L.accent;
        ctx.fillRect(sx, hz.y, hz.w, 4);
      }

      state.scorpions.forEach(drawScorpion);
      (state.cheetahs || []).forEach(drawCheetah);
      (state.frogs || []).forEach(drawFrog);

      state.boxes.forEach((box) => {
        if (box.kind === 'cloud') drawCloud(box);
        else drawQuestionBox(box.x - state.camsX, box.y, box.w, box.h, box.hit, box.bounce);
      });

      state.pickups.forEach((pk) => {
        const sx = pk.x - state.camsX;
        if (pk.power === 'bike') drawParkedBikeSprite(sx, pk.y, 1, !!pk.glow);
        else if (pk.power === 'panther') drawParkedPantherSprite(sx, pk.y, 1, !!pk.glow);
        else drawPixelSkate(sx, pk.y, 1, !!pk.glow);
      });

      drawDeckCoin(state.deckCoin);

      if (state.plane) {
        const pl = state.plane;
        const cs = state.cutscene;
        drawPlane(pl.x - state.camsX, pl.y, pl.angle || 0, cs ? cs.prop : Date.now() / 40);
      }

      const p = state.player;
      if (state.death) {
        const d = state.death;
        const px = d.x - state.camsX;
        ctx.save();
        ctx.translate(px + d.w / 2, d.y + d.h / 2);
        ctx.rotate(Math.PI + (d.flip || 0) * 0.55);
        ctx.translate(-(px + d.w / 2), -(d.y + d.h / 2));
        drawSideCharacterAt(px, d.y, d.w, d.h, {
          facing: d.facing || 1,
          moving: false,
          running: false,
          airborne: true,
          gait: false,
        });
        ctx.restore();
      } else if (p && p.visible !== false) {
        const px = p.x - state.camsX;
        // Debug poses can force a visible flash frame so screenshots catch the character
        const forceFlash = !!state.debugFlashVisible;
        const flash =
          !forceFlash &&
          Date.now() < state.invulnUntil &&
          Math.floor(Date.now() / 80) % 2 === 0;
        if (!flash) {
          if (forceFlash) ctx.globalAlpha = 0.55;
          const glowRemain = (state.pickupGlowUntil || 0) - Date.now();
          const glow = glowRemain > 0;
          const drawBody = () => {
            if (p.climbing) {
              const fi = Math.floor((state.climbAnimT || 0) / 90) % 8;
              const facing = state.facing || 1;
              ctx.save();
              ctx.translate(px + p.w / 2, 0);
              ctx.scale(facing, 1);
              if (!drawClimbSheetFrame(fi, p.h, p.y)) {
                ctx.restore();
                drawSideCharacter(px, p.y, p.w, p.h);
              } else {
                ctx.restore();
              }
            } else {
              drawSideCharacter(px, p.y, p.w, p.h);
            }
          };
          if (glow) {
            // Soft gold silhouette outline  -  pulses ~5s then fades out
            const fade =
              glowRemain < PICKUP_GLOW_FADE_MS
                ? Math.max(0, glowRemain / PICKUP_GLOW_FADE_MS)
                : 1;
            const pulse = 0.55 + 0.45 * Math.sin(Date.now() / 170);
            const strength = fade * pulse;
            ctx.save();
            ctx.shadowColor = `rgba(255, 205, 70, ${0.9 * strength})`;
            ctx.shadowBlur = 16 + 14 * pulse;
            // Gold rim stamps (silhouette outline around sprite edge)
            const rim = [
              [0, -2],
              [0, 2],
              [-2, 0],
              [2, 0],
              [-2, -2],
              [2, -2],
              [-2, 2],
              [2, 2],
            ];
            ctx.globalAlpha = 0.28 * strength;
            ctx.filter = 'brightness(2.4) sepia(1) saturate(6) hue-rotate(-8deg)';
            for (const [ox, oy] of rim) {
              ctx.save();
              ctx.translate(ox, oy);
              drawBody();
              ctx.restore();
            }
            ctx.filter = 'none';
            ctx.globalAlpha = 1;
            drawBody();
            ctx.restore();
          } else {
            drawBody();
          }
          if (forceFlash) ctx.globalAlpha = 1;
        }
      }

      // Walk-cycle strip overlay (debug / screenshot)
      if (state.debugWalkStrip) {
        drawWalkCycleStrip();
      }

      drawBikePoof();
      ctx.restore(); // end world camsY layer

      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

      if (state.stageFx) drawStageFx();
      drawFireworks();
    }

    function loop(ts) {
      if (!state.open) return;
      const dt = state.lastTs ? Math.min(34, ts - state.lastTs) : 16.7;
      state.lastTs = ts;
      const finaleOn = !!(state.flagSlide || state.fireworks);
      const stepping = !state.stageFx && (state.running || state.cutscene);
      if (finaleOn && !stepping) tickFinale(dt);
      if (state.stageFx) {
        updateStageFx(dt);
      } else if (stepping) {
        step(dt);
      } else if (state.intro) {
        state.animT += dt;
        // Idle ambient: scorpions still patrol on intro backdrop
        const scale = Math.min(2, dt / 16.67);
        state.scorpions.forEach((sc) => {
          sc.x += sc.vx * scale * 0.5;
          sc.frame += dt * 0.015;
          if (sc.x <= sc.left) {
            sc.x = sc.left;
            sc.vx = Math.abs(sc.vx);
          } else if (sc.x + sc.w >= sc.right) {
            sc.x = sc.right - sc.w;
            sc.vx = -Math.abs(sc.vx);
          }
        });
        (state.cheetahs || []).forEach((ch) => {
          ch.x += ch.vx * scale * 0.5;
          ch.walkT = (ch.walkT || 0) + dt * 0.0267;
          if (ch.x <= ch.left) {
            ch.x = ch.left;
            ch.vx = Math.abs(ch.vx);
          } else if (ch.x + ch.w >= ch.right) {
            ch.x = ch.right - ch.w;
            ch.vx = -Math.abs(ch.vx);
          }
        });
      }
      draw();
      state.raf = requestAnimationFrame(loop);
    }

    function open() {
      state.open = true;
      overlay.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      state.lives = state.lives > 0 ? state.lives : MAX_LIVES;
      if (!state.lives) state.lives = MAX_LIVES;
      state.char = selectedChar();
      loadSprites();
      resize();
      showIntro();
      refreshOffer().then(() => {
        if (state.open && state.intro) showIntro();
      });
    }

    function close(fromLose) {
      if (state.winReturnId) {
        clearTimeout(state.winReturnId);
        state.winReturnId = null;
      }
      state.open = false;
      state.running = false;
      state.cutscene = null;
      state.death = null;
      state.intro = false;
      overlay.hidden = true;
      hidePanel();
      hideIntro();
      hideBanner();
      document.documentElement.style.overflow = '';
      cancelAnimationFrame(state.raf);
      if (!fromLose) refreshOffer();
    }

    const bindHold = (selector, key) => {
      const node = overlay.querySelector(selector);
      if (!node) return;
      const on = (e) => {
        e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        if (state.death || state.banner) return;
        state.keys[key] = true;
        if (key === 'jump') noteJumpPress(); // buffer + same-frame liftoff on pointerdown
        pushInput(key);
      };
      const off = (e) => {
        e.preventDefault();
        state.keys[key] = false;
      };
      // pointerdown (not click/touchend)  -  no 300ms delay; CSS touch-action:manipulation too
      ['pointerdown', 'pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
        node.addEventListener(ev, ev === 'pointerdown' ? on : off, { passive: false });
      });
    };
    bindHold('[data-ccg-left]', 'left');
    bindHold('[data-ccg-right]', 'right');
    bindHold('[data-ccg-up]', 'up');
    bindHold('[data-ccg-down]', 'down');
    bindHold('[data-ccg-action]', 'action');
    bindHold('[data-ccg-jump]', 'jump');

    // Keep taps on the pad from scrolling the page or selecting text (Safari)
    const padNode = overlay.querySelector('[data-ccg-pad]');
    if (padNode) {
      const blockPad = (e) => {
        e.preventDefault();
      };
      ['touchstart', 'touchmove', 'touchend', 'gesturestart'].forEach((ev) => {
        padNode.addEventListener(ev, blockPad, { passive: false });
      });
      padNode.addEventListener(
        'contextmenu',
        (e) => {
          e.preventDefault();
        },
        { passive: false }
      );
    }
    overlay.addEventListener(
      'selectstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );

    const bannerNode = overlay.querySelector('[data-ccg-banner]');
    if (bannerNode) {
      bannerNode.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        skipBanner();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!state.open) return;
      if (state.banner) {
        if (state.banner.skippable) skipBanner();
        e.preventDefault();
        return;
      }
      if (state.death) {
        e.preventDefault();
        return;
      }
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) {
        state.keys.left = true;
        pushInput('left');
        e.preventDefault();
      }
      if (['ArrowRight', 'd', 'D'].includes(e.key)) {
        state.keys.right = true;
        pushInput('right');
        e.preventDefault();
      }
      if (['ArrowUp', 'w', 'W'].includes(e.key)) {
        state.keys.up = true;
        pushInput('up');
        e.preventDefault();
      }
      if (['ArrowDown', 's', 'S'].includes(e.key)) {
        state.keys.down = true;
        pushInput('down');
        e.preventDefault();
      }
      if (e.key === ' ' || e.key === 'Spacebar') {
        if (!state.keys.jump) noteJumpPress();
        state.keys.jump = true;
        pushInput('jump');
        e.preventDefault();
      }
      if (['b', 'B', 'z', 'Z', 'j', 'J'].includes(e.key)) {
        state.keys.action = true;
        pushInput('action');
        e.preventDefault();
      }
      if (e.key === 'Escape') close();
    });
    window.addEventListener('keyup', (e) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) state.keys.left = false;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) state.keys.right = false;
      if (['ArrowUp', 'w', 'W'].includes(e.key)) state.keys.up = false;
      if (['ArrowDown', 's', 'S'].includes(e.key)) state.keys.down = false;
      if (e.key === ' ' || e.key === 'Spacebar') state.keys.jump = false;
      if (['b', 'B', 'z', 'Z', 'j', 'J'].includes(e.key)) state.keys.action = false;
    });
    window.addEventListener('resize', () => {
      if (state.open) resize();
    });

    btn.addEventListener('click', open);
    overlay.querySelector('[data-ccg-close]').addEventListener('click', () => close());
    overlay.querySelector('[data-ccg-done]').addEventListener('click', () => close());
    overlay.querySelector('[data-ccg-start]').addEventListener('click', () => {
      if (state.alreadyWon) {
        showPanel('ALREADY WON', 'One code per player. You already claimed yours.', {
          hideRetry: true,
        });
        return;
      }
      if (state.lives <= 0) {
        showOutOfTries();
        return;
      }
      startRun(true);
    });
    // TEMPORARY DEMO: Skip to Jungle. Delete this block and DEMO_SKIP_TO_JUNGLE to remove it.
    if (DEMO_SKIP_TO_JUNGLE) {
      const startBtn = overlay.querySelector('[data-ccg-start]');
      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'ccps1-demo-skip-jungle';
      skipBtn.setAttribute('data-ccg-skip-jungle', '');
      skipBtn.textContent = 'Skip to Jungle';
      if (startBtn) startBtn.insertAdjacentElement('afterend', skipBtn);
      if (!document.getElementById('ccps1-demo-skip-css')) {
        const skipCss = document.createElement('style');
        skipCss.id = 'ccps1-demo-skip-css';
        skipCss.textContent = `
.ccps1-demo-skip-jungle{
  margin-top:.35rem;border:3px solid #ffd34d;background:transparent;color:#ffd34d;
  font-family:"Press Start 2P",ui-monospace,monospace;font-size:.42rem;line-height:1.55;
  padding:.65rem .7rem;cursor:pointer;max-width:16rem;text-align:center;
}`;
        document.head.appendChild(skipCss);
      }
      skipBtn.addEventListener('click', () => {
        if (state.alreadyWon) {
          showPanel('ALREADY WON', 'One code per player. You already claimed yours.', {
            hideRetry: true,
          });
          return;
        }
        if (state.lives <= 0) {
          showOutOfTries();
          return;
        }
        state._demoSkipJungle = true;
        startRun(true);
      });
    }
    overlay.querySelector('[data-ccg-retry]').addEventListener('click', () => {
      if (state.lives <= 0) return showOutOfTries();
      showIntro();
    });

    refreshOffer();

    const api = {
      open,
      close,
      LEVEL_TIME_MS,
      LEVEL_LEN,
      LAST_PLAYABLE_INDEX,
      getState() {
        return state;
      },
      climbSheetVersion,
      worldLen,
      camMaxX,
      syncSkyShip,
      hasShipSprite: () => {
        const s = state.skyShipSprite;
        // Real keyed hull is 1904×712  -  reject tiny placeholders
        return !!(s && s.complete && s.naturalWidth >= 1600 && s.naturalHeight >= 500);
      },
      hasCoinSprite: () => {
        const s = state.deckCoinSprite;
        // Real coin-c art is ~845×835
        return !!(s && s.complete && s.naturalWidth >= 400 && s.naturalHeight >= 400);
      },
      hasShipClouds: () => {
        const s = state.shipCloudsSprite;
        return !!(s && s.complete && s.naturalWidth >= 1600 && s.naturalHeight >= 500);
      },

      shipDeckY,
      shipSternDeckY,
      shipBobOffset,
      pickupGlowMs: PICKUP_GLOW_MS,
      tokenTotal: TOKEN_TOTAL,
      drawPixelHud,
      updateHud,
      /** Advance one physics tick (for takeoff collision proofs). */
      debugStep(dt) {
        const d = dt == null ? 16.67 : dt;
        state.debugFreezePlayer = false;
        state.running = true;
        step(d);
        draw();
        return {
          x: state.player && +state.player.x.toFixed(3),
          y: state.player && +state.player.y.toFixed(3),
          vx: state.player && +state.player.vx.toFixed(3),
          vy: state.player && +state.player.vy.toFixed(3),
          onGround: !!(state.player && state.player.onGround),
          blockedH: !!(state.player && state.player._blockedH),
          surfaceY: state.player && state.player._standSurfaceY,
        };
      },
      /** Redraw without physics  -  keeps debugFreezePlayer / cams for proof crops. */
      debugDraw() {
        syncSkyShip();
        draw();
      },
      /** Begin recording collision frames into state._colLog */
      debugColLogStart(label) {
        state._colLog = { active: true, label: label || 'takeoff', frame: 0, frames: [], events: [] };
      },
      debugColLogStop() {
        if (!state._colLog) return null;
        state._colLog.active = false;
        return state._colLog;
      },
      /** Simulate jump press (pointerdown): sets key + jump buffer. */
      debugPressJump() {
        state.keys.jump = true;
        noteJumpPress();
        pushInput('jump');
      },
      debugReleaseJump() {
        state.keys.jump = false;
      },
      debugShow(kind) {
        // Preserve tee pick across open(): open() re-reads the DOM slot and was
        // wiping setChar('b') back to navy whenever the page slot stayed on "a".
        const keptChar = state.char === 'b' ? 'b' : state.char === 'a' ? 'a' : null;
        open();
        if (keptChar) {
          state.char = keptChar;
          persistCharPick(keptChar);
          root.querySelectorAll('.ccps1-slot[data-ccps1-pick]').forEach((slot) => {
            const on = slot.getAttribute('data-ccps1-pick') === keptChar;
            slot.classList.toggle('is-on', on);
          });
          applyCharSheets();
        }
        hidePanel();
        hideIntro();
        hideBanner();
        state.death = null;
        state.running = true;
        state.debugFreezePlayer = false;
        loadSprites();
        applyCharSheets();
        resize();
        // Second pass after full-bleed CSS lays out the screen box
        requestAnimationFrame(() => {
          try {
            resize();
            draw();
          } catch (_) {}
        });
        if (kind === 'start' || kind === 'intro') {
          showIntro();
          return;
        }
        state.levelIndex = 0;
        buildLevel(0);
        resetPlayer();
        // Clear leftover input from prior debug poses
        clearKeys();
        state.jumpAnim = null;
        state.debugFlashVisible = false;
        state.debugWalkStrip = false;
        state.debugSpray = false;
        state.debugMountHold = false;
        state.mount = null;
        state.pendingBike = false;
        state.camsY = 0;
        state.camFloorY = state.groundY;
        if (state.player) state.player.visible = true;
        if (kind === 'walk') {
          state.player.x = 600;
          state.camsX = 440;
          state.keys.right = true;
          state.holdMoveSince = Date.now();
          state.facing = 1;
          state.animT = 220;
          state.player.vx = WALK_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'walkL' || kind === 'walk-left' || kind === 'turn') {
          state.player.x = 640;
          state.camsX = 460;
          state.keys.left = true;
          state.holdMoveSince = Date.now();
          state.facing = -1;
          state.animT = 280;
          state.player.vx = -WALK_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'run') {
          state.player.x = 600;
          state.camsX = 420;
          state.keys.right = true;
          state.holdMoveSince = Date.now() - 1000;
          state.facing = 1;
          state.animT = 340;
          state.player.vx = RUN_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'runL' || kind === 'run-left') {
          state.player.x = 640;
          state.camsX = 460;
          state.keys.left = true;
          state.holdMoveSince = Date.now() - 1000;
          state.facing = -1;
          state.animT = 400;
          state.player.vx = -RUN_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'bike' || kind === 'ride' || kind === 'ride-dust') {
          state.power = 'bike';
          state.mount = null;
          state.player.x = 1180;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vy = 0;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.keys.right = true;
          state.holdMoveSince = Date.now() - 1000;
          state.facing = 1;
          state.player.vx = RUN_SPEED;
          state.debugSpray = true;
          state.bikeDust = { phase: 'hold', t: 200, frame: 1 }; // big dust for proofs
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-hit' || kind === 'bike-lifesaver') {
          // Pose: just after scorpion hit while riding  -  on foot, flashing, no bike
          state.power = null;
          state.mount = null;
          state.bikeDust = { phase: 'off', t: 0, frame: 0 };
          state.player.x = 1180;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.invulnUntil = Date.now() + BIKE_HIT_INVULN_MS;
          state.debugFlashVisible = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-pickup-2' || kind === 'second-bike' || kind === 'cloud-bike-2') {
          // Frame the later mesa cloud bike pickup
          state.power = null;
          state.mount = null;
          buildLevel(0);
          const cloudBike = (state.boxes || []).filter((b) => b.kind === 'cloud' && b.power === 'bike');
          const target = cloudBike[1] || cloudBike[0];
          if (target) {
            state.player.x = target.x + target.w * 0.5 - state.player.w * 0.5;
            state.player.y = target.y - state.player.h - 8;
            state.camsX = Math.max(0, target.x - 80);
            state.camsY = Math.max(0, state.groundY - target.y - 40);
          }
          state.player.onGround = false;
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-pickup' || kind === 'pickup-bike') {
          // Clear grounded glowing standalone bike (no white box) for proofs
          state.power = null;
          state.mount = null;
          state.scorpions = [];
          const bikeX = 1180;
          state.player.x = bikeX - 110;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, bikeX - viewW() * 0.45);
          state.camsY = 0;
          state.pickups = [
            {
              x: bikeX,
              y: state.groundY - 56,
              w: 118,
              h: 56,
              vx: 0,
              vy: 0,
              power: 'bike',
              life: 0,
              grounded: true,
              glow: true,
              slide: 0,
            },
          ];
          state.debugFreezePlayer = true;
        } else if (
          kind === 'bike-jump-takeoff' ||
          kind === 'bike-jump-peak' ||
          kind === 'bike-jump-down' ||
          kind === 'bike-jump-land'
        ) {
          state.power = 'bike';
          state.mount = null;
          state.pickups = [];
          state.facing = 1;
          state.player.x = 1180;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.player.vx = RUN_SPEED * 0.85;
          state.keys.right = true;
          state.debugSpray = false;
          if (kind === 'bike-jump-land') {
            state.player.y = state.groundY - state.player.h;
            state.player.onGround = true;
            state.player.vy = 0;
          } else if (kind === 'bike-jump-takeoff') {
            state.player.onGround = false;
            state.player.vy = BIKE_JUMP * 0.92; // just left ground  -  nearly level
            state.player.y = state.groundY - state.player.h - 18;
          } else if (kind === 'bike-jump-peak') {
            state.player.onGround = false;
            state.player.vy = 0; // apex  -  max nose-up
            state.player.y = state.groundY - state.player.h - 96;
          } else {
            state.player.onGround = false;
            state.player.vy = Math.abs(BIKE_JUMP) * 0.55; // descending
            state.player.y = state.groundY - state.player.h - 55;
          }
          // Flat-ground bike jumps: platform-snap keeps camsY at 0 (no ground bounce)
          state.camFloorY = state.groundY;
          state.camsY = 0;
          state.debugFreezePlayer = true;
        } else if (kind === 'char-a' || kind === 'a') {
          state.char = 'a';
          state.player.x = 600;
          state.camsX = 440;
          state.keys.right = true;
          state.holdMoveSince = Date.now();
          state.facing = 1;
          state.animT = 240;
          state.player.vx = WALK_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'char-b' || kind === 'b') {
          state.char = 'b';
          state.player.x = 600;
          state.camsX = 440;
          state.keys.right = true;
          state.holdMoveSince = Date.now();
          state.facing = 1;
          state.animT = 260;
          state.player.vx = WALK_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'clouds' || kind === 'cloud') {
          // Full unhit cloud line (no bike yet)  -  frame ground + raised clouds
          state.power = null;
          state.jumpAnim = null;
          state.mount = null;
          state.pickups = [];
          const g = state.groundY;
          const cloudY = Math.max(8, g - CLOUD_TOP_OFFSET);
          // Force a clear 3-cloud line above the player for screenshots
          const lineX = 2580;
          state.boxes = state.boxes.filter((b) => b.kind !== 'cloud');
          for (let i = 0; i < 3; i++) {
            state.boxes.push({
              x: lineX + i * (CLOUD_W + 24),
              y: cloudY,
              w: CLOUD_W,
              h: CLOUD_H,
              hit: false,
              power: null,
              kind: 'cloud',
              bounce: 0,
              bobPhase: i % 2 === 0 ? 0 : Math.PI,
              bobAmp: CLOUD_BOB,
              platform: false,
            });
          }
          const cloud = state.boxes.find((b) => b.kind === 'cloud');
          state.player.x = cloud.x + 10;
          state.player.y = g - state.player.h;
          state.player.onGround = true;
          state.player.vx = WALK_SPEED;
          state.keys.right = true;
          state.holdMoveSince = Date.now();
          state.facing = 1;
          state.animT = 220;
          state.camsX = Math.max(0, cloud.x - 100);
          // Standing on ground  -  camera stays put (clouds are just scenery above)
          state.camFloorY = g;
          state.camsY = 0;
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-clouds' || kind === 'bike-under-clouds') {
          // Riding under raised cloud line (bike+rider headroom)
          state.jumpAnim = null;
          state.mount = null;
          state.power = 'bike';
          state.pickups = [];
          const g = state.groundY;
          const cloudY = Math.max(8, g - CLOUD_TOP_OFFSET);
          const lineX = 2580;
          state.boxes = state.boxes.filter((b) => b.kind !== 'cloud');
          for (let i = 0; i < 3; i++) {
            state.boxes.push({
              x: lineX + i * (CLOUD_W + 24),
              y: cloudY,
              w: CLOUD_W,
              h: CLOUD_H,
              hit: false,
              power: null,
              kind: 'cloud',
              bounce: 0,
              bobPhase: i % 2 === 0 ? 0 : Math.PI,
              bobAmp: CLOUD_BOB,
              platform: false,
            });
          }
          const cloud = state.boxes.find((b) => b.kind === 'cloud');
          state.player.x = cloud.x + 8;
          state.player.y = g - state.player.h;
          state.player.onGround = true;
          state.player.vx = BIKE_SPEED;
          state.facing = 1;
          state.camsX = Math.max(0, cloud.x - 120);
          state.camFloorY = g;
          state.camsY = 0;
          state.debugFreezePlayer = true;
        } else if (kind === 'on-cloud' || kind === 'cloud-top') {
          state.power = null;
          const cloud =
            state.boxes.find((b) => b.kind === 'cloud' && !b.mesa) ||
            state.boxes.find((b) => b.kind === 'cloud') || {
              x: 2580,
              y: Math.max(8, state.groundY - CLOUD_TOP_OFFSET),
              w: CLOUD_W,
              h: CLOUD_H,
              kind: 'cloud',
              platform: false,
              bobPhase: 0,
              bobAmp: 0,
              hit: false,
              bounce: 0,
            };
          if (!state.boxes.includes(cloud)) state.boxes.push(cloud);
          cloud.bobAmp = 0; // stable land proof
          const cy = cloud.y;
          state.player.x = cloud.x + Math.floor((cloud.w - state.player.w) / 2);
          state.player.y = cy - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.player.vy = 0;
          state.player._standSurfaceY = cy;
          state.player._cloudRide = cloud;
          state.facing = 1;
          state.camsX = Math.max(0, cloud.x - 100);
          state.camFloorY = state.groundY;
          state.camsY = 0;
          state._camFromLow = false;
          state.pickups = [];
          // Settle v19 camera from cloud stance (do not force scroll)
          state.debugFreezePlayer = false;
          state.running = true;
          step(16.67);
          draw();
          state.debugFreezePlayer = true;
        } else if (kind === 'cloud-bob' || kind === 'bob') {
          state.power = null;
          const cloud =
            state.boxes.find((b) => b.kind === 'cloud') || {
              x: 2580,
              y: Math.max(8, state.groundY - CLOUD_TOP_OFFSET),
              w: CLOUD_W,
              h: CLOUD_H,
              kind: 'cloud',
              platform: false,
              bobPhase: 0,
              bobAmp: CLOUD_BOB,
              hit: false,
              bounce: 0,
            };
          if (!state.boxes.includes(cloud)) state.boxes.push(cloud);
          // Freeze time offset via bobPhase so screenshots can capture up/down
          cloud.bobPhase = kind === 'bob' ? 0 : 0;
          const cy = cloudBobY(cloud, Date.now());
          state.player.x = cloud.x + 10;
          state.player.y = cy - state.player.h;
          state.player.onGround = true;
          state.player._cloudRide = cloud;
          state.camsX = Math.max(0, cloud.x - 110);
          state.camFloorY = cy;
          state.camsY = cy - state.groundY;
          state.debugFreezePlayer = true;
        } else if (kind === 'cloud-bob-up') {
          state.power = null;
          const clouds = state.boxes.filter((b) => b.kind === 'cloud');
          clouds.forEach((b, i) => {
            b.bobPhase = i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
          });
          const cloud = clouds[0] || {
            x: 2580,
            y: Math.max(8, state.groundY - CLOUD_TOP_OFFSET),
            w: CLOUD_W,
            h: CLOUD_H,
            kind: 'cloud',
            platform: false,
            bobPhase: Math.PI / 2,
            bobAmp: CLOUD_BOB,
          };
          if (!clouds.length) state.boxes.push(cloud);
          const cy = cloud.y - CLOUD_BOB;
          state.player.x = cloud.x + 10;
          state.player.y = cy - state.player.h;
          state.player.onGround = true;
          state.camsX = Math.max(0, cloud.x - 110);
          state.debugFreezePlayer = true;
        } else if (kind === 'cloud-bob-down') {
          state.power = null;
          const clouds = state.boxes.filter((b) => b.kind === 'cloud');
          clouds.forEach((b, i) => {
            b.bobPhase = i % 2 === 0 ? -Math.PI / 2 : Math.PI / 2;
          });
          const cloud = clouds[0] || {
            x: 2580,
            y: Math.max(8, state.groundY - CLOUD_TOP_OFFSET),
            w: CLOUD_W,
            h: CLOUD_H,
            kind: 'cloud',
            platform: false,
            bobPhase: -Math.PI / 2,
            bobAmp: CLOUD_BOB,
          };
          if (!clouds.length) state.boxes.push(cloud);
          const cy = cloud.y + CLOUD_BOB;
          state.player.x = cloud.x + 10;
          state.player.y = cy - state.player.h;
          state.player.onGround = true;
          state.camsX = Math.max(0, cloud.x - 110);
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-pop' || kind === 'pop' || kind === 'bike-glow' || kind === 'bike-stand') {
          state.power = null;
          state.mount = null;
          // Place glowing bike next to the player for a clear screenshot
          const bikeX = 1100;
          state.player.x = bikeX - 100;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, bikeX - viewW() * 0.5);
          state.pickups = [
            {
              x: bikeX,
              y: state.groundY - 56,
              w: 118,
              h: 56,
              vx: 0,
              vy: 0,
              power: 'bike',
              life: 0,
              grounded: true,
              glow: true,
              slide: 0,
            },
          ];
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-mount' || kind === 'mounted') {
          state.power = 'bike';
          state.mount = null;
          state.pickups = [];
          state.player.x = 2700;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.facing = 1;
          state.player.vx = 0;
          state.camsX = Math.max(0, 2580);
          state.debugFreezePlayer = true;
        } else if (
          kind === 'mount1' ||
          kind === 'mount2' ||
          kind === 'mount3' ||
          kind === 'dismount' ||
          kind === 'dismount2'
        ) {
          state.power = null;
          state.pickups = [];
          const frame =
            kind === 'mount1' ? 0 : kind === 'mount2' || kind === 'dismount2' ? 1 : 2;
          const dir = kind.startsWith('dismount') ? -1 : 1;
          const bikeX = 1180;
          state.player.x = bikeX + 20;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, bikeX - 160);
          state.mount = {
            dir,
            t: dir > 0 ? (frame + 0.5) * (MOUNT_MS / 3) : (2.5 - frame) * (MOUNT_MS / 3),
            dur: MOUNT_MS,
            facing: 1,
            bikeX,
            bikeY: state.groundY - 56,
            bikeW: 118,
            bikeH: 56,
          };
          // Freeze on this frame for screenshots
          state.debugFreezePlayer = true;
          state.debugMountHold = true;
        } else if (kind === 'barrels' || kind === 'rocks' || kind === 'obstacles' || kind === 'spacing') {
          // Frame early rock + barrel pair with roomy gaps
          state.player.x = 980;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, 680);
          state.debugFreezePlayer = true;
        } else if (
          kind === 'props-scale' ||
          kind === 'barrel-cactus' ||
          kind === 'scale-compare' ||
          kind === 'loot-scale'
        ) {
          // Character + treasure barrel + cactus for relative size check
          const g = state.groundY;
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = 44;
          state.player.x = 900;
          state.player.y = g - STAND_H;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, 820);
          state.camsY = 0;
          // Ensure a barrel + cactus sit on the ground beside Mitch (no scorpions in frame)
          state.solids = (state.solids || []).filter((s) => s.kind !== 'barrel' || s.x < 800 || s.x > 1200);
          state.solids.push({
            x: 980,
            y: g - BARREL_H,
            w: BARREL_W,
            h: BARREL_H,
            kind: 'barrel',
            variant: 0,
            solid: true,
            oneWay: false,
          });
          state.props = (state.props || []).filter((p) => p.kind !== 'cactus' || p.x < 800 || p.x > 1300);
          // Keep ≥ one barrel-width between scenery cactus and the safety barrel
          tryPlaceDecorCactus(state.props, state.solids, 980 + BARREL_W + SAFETY_CLEAR + 30, g, 0);
          state.scorpions = (state.scorpions || []).filter((sc) => sc.x < 700 || sc.x > 1400);
          state.debugFreezePlayer = true;
        } else if (kind === 'bg' || kind === 'background' || kind === 'gameplay') {
          state.player.x = 2200;
          state.camsX = 2000;
          state.keys.right = true;
          state.holdMoveSince = Date.now();
          state.facing = 1;
          state.animT = 300;
          state.player.vx = WALK_SPEED;
          state.player.onGround = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'scorpion' || kind === 'scorpions') {
          // Frame a full rock/barrel→rock/barrel patrol span
          let pack = state.scorpions.slice();
          let sc = pack.find((s) => s.left >= 500 && s.right <= 2000) || pack[0];
          if (!sc) {
            const g = state.groundY;
            sc = makeScorpion({
              x: 900,
              y: g - SCORPION_H,
              vx: 1.4,
              left: 820,
              right: 1260,
              walkT: 0,
            });
            state.scorpions = [sc];
          }
          sc.vx = Math.abs(sc.vx) || 1.2;
          sc.walkT = 1;
          sc.dead = false;
          // Frame player + scorpion together (sprite is ~95px wide)
          state.player.x = Math.max(40, sc.left + 24);
          state.player.y = state.groundY - state.player.h;
          sc.x = state.player.x + state.player.w + 28;
          if (sc.x + sc.w > sc.right) sc.x = Math.max(sc.left, sc.right - sc.w);
          state.camsX = Math.max(0, state.player.x - 48);
          state.debugFreezePlayer = true;
        } else if (kind === 'stomp' || kind === 'stomp1') {
          const g = state.groundY;
          const sc = makeScorpion({
            x: 900,
            y: g - SCORPION_H,
            vx: 0,
            left: 820,
            right: 1100,
            walkT: 1,
          });
          state.scorpions = [sc];
          state.player.x = sc.x + 8;
          state.player.y = sc.y - state.player.h - 4;
          state.player.vy = 2;
          state.player.onGround = false;
          state.facing = 1;
          state.camsX = Math.max(0, sc.x - 140);
          state.debugFreezePlayer = true;
        } else if (kind === 'stomp2') {
          const g = state.groundY;
          const sc = makeScorpion({
            x: 900,
            y: g - SCORPION_H,
            vx: 0,
            left: 820,
            right: 1100,
            walkT: 0,
            dead: true,
            flip: 1.8,
            vy: 0,
          });
          state.scorpions = [sc];
          state.player.x = sc.x + 4;
          state.player.y = sc.y - state.player.h - 28;
          state.player.vy = JUMP * 0.62;
          state.player.onGround = false;
          state.facing = 1;
          state.camsX = Math.max(0, sc.x - 140);
          state.debugFreezePlayer = true;
        } else if (kind === 'stomp3') {
          const g = state.groundY;
          const sc = makeScorpion({
            x: 900,
            y: g + 40,
            vx: 0,
            left: 820,
            right: 1100,
            walkT: 0,
            dead: true,
            flip: 2.4,
            vy: 6,
          });
          state.scorpions = [sc];
          state.player.x = sc.x - 10;
          state.player.y = g - state.player.h;
          state.player.onGround = true;
          state.facing = 1;
          state.camsX = Math.max(0, sc.x - 140);
          state.debugFreezePlayer = true;
        } else if (kind === 'bike-stand' || kind === 'bike-glow2') {
          state.power = null;
          // Close frame on parked MX bike (soft glow, clear silhouette)
          state.player.x = 600;
          state.player.y = state.groundY - state.player.h;
          state.facing = 1;
          state.camsX = Math.max(0, 560);
          state.pickups = [
            {
              x: 720,
              y: state.groundY - 56,
              w: 118,
              h: 56,
              power: 'bike',
              grounded: true,
              glow: true,
              slide: 0,
              vx: 0,
              vy: 0,
              life: 0,
            },
          ];
          state.debugFreezePlayer = true;

        } else if (kind === 'v33-mountain' || kind === 'first-mountain' || kind === 'sky-ship' || kind === 'v34-ship') {
          syncSkyShip();
          const ship = state.skyShip;
          const top = state.solids.find((s) => s.kind === 'mesa' && s.tier === 2);
          if (ship && top) {
            state.player.x = top.x + top.w * 0.35;
            state.player.y = top.y - state.player.h;
            state.player.onGround = true;
            state.player.climbing = false;
            state.power = null;
            // Frame ladder + ship midsection (full hull won't fit at 390)
            const c = state.climbs.find((x) => x.kind === 'ship-ladder');
            const cx = c ? (c.baseX != null ? c.baseX : c.x) : ship.x + ship.w * 0.38;
            state.camsX = Math.max(0, cx - viewW() * 0.45);
            state.camsY = Math.min(0, ship.baseDeckY - viewH() * 0.4);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v33-climb' || kind === 'ship-climb' || kind === 'v34-climb') {
          syncSkyShip();
          const c = state.climbs.find((x) => x.kind === 'ship-ladder') || state.climbs[0];
          if (c) {
            const top = c.topY;
            const bot = c.bottomY;
            const cx = c.baseX != null ? c.baseX : c.x;
            state.player.x = cx + (c.w - state.player.w) * 0.5;
            state.player.y = (top + bot) * 0.5 - state.player.h * 0.5;
            state.player.climbing = true;
            state.player.onGround = false;
            state.climbAnimT = 270;
            state.power = null;
            state.camsX = Math.max(0, cx - viewW() * 0.45);
            state.camsY = Math.min(0, state.player.y - viewH() * 0.35);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v34-deck-arrival' || kind === 'deck-arrival') {
          // Player on deck near ladder  -  ship must be cropped at 390 width
          syncSkyShip();
          const ship = state.skyShip;
          const c = state.climbs.find((x) => x.kind === 'ship-ladder');
          if (ship && c) {
            const deckY = shipDeckY();
            const cx = c.baseX != null ? c.baseX : c.x;
            state.player.x = cx + 30;
            state.player.y = deckY - state.player.h;
            state.player.onGround = true;
            state.player.climbing = false;
            state.player._shipDeck = true;
            state.power = null;
            state.facing = 1;
            state.animT = 180;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, deckY - viewH() * 0.55);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v34-ship-overview' || kind === 'ship-overview') {
          syncSkyShip();
          const ship = state.skyShip;
          if (ship) {
            const deckY = shipDeckY();
            state.player.x = ship.x + ship.w * 0.5;
            state.player.y = deckY - state.player.h;
            state.player.onGround = true;
            state.player._shipDeck = true;
            state.power = null;
            // Zoom out by placing cam to show full ship width as much as possible
            state.camsX = Math.max(0, ship.x + ship.w * 0.5 - viewW() * 0.5);
            state.camsY = Math.min(0, deckY - viewH() * 0.62);
            state._debugOverview = true;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v33-deck' || kind === 'ship-deck' || kind === 'v34-deck') {
          syncSkyShip();
          const ship = state.skyShip;
          if (ship) {
            const deckY = shipDeckY();
            // Walk in front of main mast / skull sail
            state.player.x = ship.x + ship.w * 0.42;
            state.player.y = deckY - state.player.h;
            state.player.onGround = true;
            state.player.climbing = false;
            state.player._shipDeck = true;
            state.keys.right = true;
            state.facing = 1;
            state.animT = 240;
            state.player.vx = WALK_SPEED;
            state.power = null;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, deckY - viewH() * 0.55);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v34-ladder-foot' || kind === 'ladder-foot') {
          syncSkyShip();
          const c = state.climbs.find((x) => x.kind === 'ship-ladder');
          if (c) {
            const cx = c.baseX != null ? c.baseX : c.x;
            state.player.x = cx + (c.w - state.player.w) * 0.5;
            state.player.y = c.bottomY - state.player.h;
            state.player.onGround = true;
            state.player.climbing = false;
            state.power = null;
            state.camsX = Math.max(0, cx - viewW() * 0.45);
            state.camsY = Math.min(0, c.bottomY - viewH() * 0.7);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v34-ladder-full' || kind === 'ladder-full-height' || kind === 'ladder-full') {
          // Frame as much of the ~8-char ladder as a 390 screen can show (hull join → mountain).
          syncSkyShip();
          const c = state.climbs.find((x) => x.kind === 'ship-ladder');
          const ship = state.skyShip;
          if (c && ship) {
            const cx = c.baseX != null ? c.baseX : c.x;
            const midY = (c.topY + c.bottomY) * 0.5;
            state.player.x = cx + (c.w - state.player.w) * 0.5;
            state.player.y = midY - state.player.h * 0.5;
            state.player.climbing = true;
            state.player.onGround = false;
            state.climbAnimT = 400;
            state.power = null;
            state.camsX = Math.max(0, cx - viewW() * 0.45);
            // Prefer showing mountain foot + long climb; hull may clip top.
            state.camsY = Math.min(0, c.bottomY - viewH() * 0.88);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v34-bike-ladder' || kind === 'bike-ladder') {
          syncSkyShip();
          const c = state.climbs.find((x) => x.kind === 'ship-ladder');
          if (c) {
            const cx = c.baseX != null ? c.baseX : c.x;
            state.power = 'bike';
            state.player.h = 56;
            state.player.w = 96;
            state.player.x = cx - 110;
            state.player.y = c.bottomY - state.player.h;
            state.player.onGround = true;
            state.player.vx = BIKE_SPEED;
            state.keys.right = true;
            state.facing = 1;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.35);
            state.camsY = Math.min(0, c.bottomY - viewH() * 0.7);
          }
          state.debugFreezePlayer = false;
        } else if (kind === 'v33-bike-park') {
          syncSkyShip();
          const c = state.climbs.find((x) => x.kind === 'ship-ladder');
          if (c) {
            parkBikeAtLadder(c);
            state.player.x = c.x - 20;
            state.player.y = c.bottomY - state.player.h;
            state.player.onGround = true;
            state.camsX = Math.max(0, c.x - viewW() * 0.45);
            state.camsY = Math.min(0, c.bottomY - viewH() * 0.65);
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'v35-stern' ||
          kind === 'stern-deck' ||
          kind === 'stern-wall' ||
          kind === 'stern-coin'
        ) {
          syncSkyShip();
          const ship = state.skyShip;
          if (ship) {
            const sternY = ship.sternDeckY != null ? ship.sternDeckY : shipSternDeckY();
            const stepX = ship.stepX != null ? ship.stepX : ship.x + SHIP_ART_STERN_STEP_X * ship.scale;
            const deckY = ship.deckY != null ? ship.deckY : ship.baseDeckY;
            state.power = null;
            state.mount = null;
            if (kind === 'stern-wall') {
              // On main deck, walking left into the step face
              state.player.x = stepX + 8;
              state.player.y = deckY - state.player.h;
              state.player._shipStern = false;
              state.keys.left = true;
              state.facing = -1;
              state.player.vx = -WALK_SPEED;
            } else {
              // On raised stern near coin
              const coin = state.deckCoin;
              if (coin) {
                coin.collected = false;
                syncSkyShip();
                state.player.x = coin.x + (kind === 'stern-coin' ? 4 : coin.w + 20);
              } else {
                state.player.x = stepX - 80;
              }
              state.player.y = sternY - state.player.h;
              state.player._shipStern = true;
              state.keys.left = false;
              state.player.vx = 0;
              state.facing = 1;
            }
            state.player.onGround = true;
            state.player.climbing = false;
            state.player._shipDeck = true;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, sternY - viewH() * 0.55);
            if (kind === 'stern-coin' || kind === 'v35-stern') {
              state.pickupGlowUntil = 0;
            }
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v35-glow' || kind === 'coin-glow' || kind === 'pickup-glow') {
          syncSkyShip();
          const ship = state.skyShip;
          const coin = state.deckCoin;
          if (ship && coin) {
            const sternY = ship.sternDeckY != null ? ship.sternDeckY : shipSternDeckY();
            coin.collected = true;
            state.tokenGot = true;
            state.tokensGot = Math.max(1, state.tokensGot | 0);
            state.percentOff = 5;
            state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
            state.power = null;
            state.player.x = ship.x + coin.ox;
            state.player.y = sternY - state.player.h;
            state.player.onGround = true;
            state.player._shipDeck = true;
            state.player._shipStern = true;
            state.facing = 1;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, sternY - viewH() * 0.55);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'v35-glow-bike' || kind === 'coin-glow-bike') {
          syncSkyShip();
          const ship = state.skyShip;
          if (ship) {
            const deckY = ship.deckY != null ? ship.deckY : ship.baseDeckY;
            state.power = 'bike';
            state.mount = null;
            state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
            state.player.x = ship.x + ship.w * 0.42;
            state.player.y = deckY - state.player.h;
            state.player.onGround = true;
            state.player._shipDeck = true;
            state.player.vx = 0;
            state.facing = 1;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, deckY - viewH() * 0.55);
          }
          state.debugFreezePlayer = true;

        } else if (kind === 'mesa' || kind === 'butte' || kind === 'steps') {
          // Frame first 3-tier mesa bottom-to-top: approach, mid scorpion, top clouds
          const bottom = state.solids.find((s) => s.kind === 'mesa' && s.tier === 0);
          const mid = state.solids.find((s) => s.kind === 'mesa' && s.tier === 1);
          const mx = bottom ? bottom.x : 3920;
          const mw = bottom ? bottom.w : 320;
          state.player.x = mx + 36;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.facing = 1;
          state.animT = 180;
          state.camsX = Math.max(0, mx + Math.floor(mw / 2) - Math.floor(viewW() / 2));
          // Park a mid-tier scorpion mid-ledge so the shot reads clearly
          const sc = state.scorpions.find((s) => s.mesa) || state.scorpions[0];
          if (sc && mid) {
            sc.x = mid.x + Math.floor(mid.w * 0.45);
            sc.y = mid.y - sc.h;
            sc.vx = 1.2;
            sc.left = mid.x + 6;
            sc.right = mid.x + mid.w - 6;
            sc.dead = false;
            sc.walkT = 1;
            sc.tailT = 2;
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'mesa-under' ||
          kind === 'mesa-front' ||
          kind === 'mesa-pass' ||
          kind === 'under-scorpion'
        ) {
          // Bike riding on ground/lower tier IN FRONT of tier-1 face, under its scorpion
          const mid = state.solids.find((s) => s.kind === 'mesa' && s.tier === 1);
          const bottom = state.solids.find((s) => s.kind === 'mesa' && s.tier === 0);
          if (mid) {
            state.power = 'bike';
            state.char = 'b';
            state.player.h = 56;
            state.player.w = 96;
            // On ground, inside mid-tier X so we ride in front of its face under the scorpion
            state.player.x = mid.x + Math.floor(mid.w * 0.22);
            state.player.y = state.groundY - state.player.h;
            state.player.onGround = true;
            state.player.vx = BIKE_SPEED;
            state.player.vy = 0;
            state.facing = 1;
            state.keys.right = true;
            state.camsX = Math.max(0, state.player.x - Math.floor(viewW() * 0.35));
            state.camsY = 0;
            let sc = state.scorpions.find((s) => s.mesa && s.mesaTier === 1) ||
              state.scorpions.find((s) => s.mesa && s.surfaceY === mid.y);
            if (!sc) {
              sc = makeScorpion({
                x: mid.x + 40,
                y: mid.y - SCORPION_H,
                vx: -1.1,
                left: mid.x + 8,
                right: mid.x + mid.w - 8,
                walkT: 2,
                mesa: true,
                surfaceY: mid.y,
                mesaTier: 1,
              });
              state.scorpions.push(sc);
            }
            sc.x = mid.x + Math.floor(mid.w * 0.35);
            sc.y = mid.y - sc.h;
            sc.left = mid.x + 8;
            sc.right = mid.x + mid.w - 8;
            sc.surfaceY = mid.y;
            sc.mesaTier = 1;
            sc.dead = false;
            sc.vx = -1.1;
            sc.walkT = 2;
            if (bottom) {
              // Keep a lower-tier scorpion visible for the shot
              let sc0 = state.scorpions.find((s) => s.mesaTier === 0);
              if (sc0) {
                sc0.x = bottom.x + 60;
                sc0.y = bottom.y - sc0.h;
                sc0.surfaceY = bottom.y;
                sc0.dead = false;
              }
            }
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'mesa-mid' || kind === 'mesa2' || kind === 'scorpion-mesa') {
          const mid = state.solids.find((s) => s.kind === 'mesa' && s.tier === 1);
          if (mid) {
            state.player.x = mid.x + 36;
            state.player.y = mid.y - state.player.h;
            state.player.onGround = true;
            state.player.vx = 0;
            state.player.vy = 0;
            state.animT = 200;
            state.facing = 1;
            state.camsX = Math.max(0, mid.x + Math.floor(mid.w / 2) - Math.floor(viewW() / 2));
            state.camFloorY = mid.y;
            {
              const trackY = state.player.y - viewH() * 0.25;
              state.camsY = trackY < 0 ? Math.min(0, trackY) : 0;
            }
            let sc = state.scorpions.find((s) => s.mesaTier === 1) || state.scorpions.find((s) => s.mesa);
            if (!sc) {
              sc = makeScorpion({
                x: mid.x + 80,
                y: mid.y - SCORPION_H,
                vx: -1.1,
                left: mid.x + 8,
                right: mid.x + mid.w - 8,
                walkT: 2,
                mesa: true,
                surfaceY: mid.y,
                mesaTier: 1,
              });
              state.scorpions.push(sc);
            }
            sc.x = state.player.x + state.player.w + 40;
            sc.y = mid.y - sc.h;
            sc.left = mid.x + 8;
            sc.right = mid.x + mid.w - 8;
            sc.surfaceY = mid.y;
            sc.mesaTier = 1;
            sc.dead = false;
            sc.vx = -1.1;
            sc.walkT = 2;
            sc.mesa = true;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'mesa-top' || kind === 'mesa3' || kind === 'mesa-cam') {
          const top = state.solids.find((s) => s.kind === 'mesa' && s.tier === 2);
          if (top) {
            state.power = null;
            state.char = 'b';
            state.player.h = STAND_H;
            state.player.w = STAND_W;
            state.player.x = top.x + 40;
            state.player.y = top.y - state.player.h;
            state.player.onGround = true;
            state.facing = 1;
            state.camsX = Math.max(0, top.x + Math.floor(top.w / 2) - Math.floor(viewW() / 2));
            state.camFloorY = top.y;
            // 25%-from-top head line framing
            {
              const trackY = state.player.y - viewH() * 0.25;
              state.camsY = trackY < 0 ? Math.min(0, trackY) : 0;
            }
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'mesa-return' ||
          kind === 'mesa-ground' ||
          kind === 'cam-relock'
        ) {
          // Back on flat ground after mesa  -  camera re-locked
          const bottom = state.solids.find((s) => s.kind === 'mesa' && s.tier === 0);
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          state.player.x = bottom ? bottom.x + bottom.w + 40 : 4200;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, state.player.x - Math.floor(viewW() * 0.4));
          state.camsY = 0;
          state.camFloorY = state.groundY;
          state.debugFreezePlayer = true;
        } else if (
          kind === 'mesa-walkaway' ||
          kind === 'mesa-visible' ||
          kind === 'no-despawn'
        ) {
          // Walking away from mesa  -  left edge past the old -120 cull, but AABB still on screen
          const bottom = state.solids.find((s) => s.kind === 'mesa' && s.tier === 0);
          if (bottom) {
            state.power = null;
            state.char = 'b';
            state.player.h = STAND_H;
            state.player.w = STAND_W;
            // camsX just past bottom.x+120 (old cull trigger) while mesa right still in view
            const vw = viewW();
            state.camsX = Math.max(0, bottom.x + 160);
            state.player.x = state.camsX + Math.floor(vw * 0.55);
            state.player.y = state.groundY - state.player.h;
            state.player.onGround = true;
            state.player.vx = WALK_SPEED;
            state.keys.right = true;
            state.facing = 1;
            state.animT = 240;
            state.camsY = 0;
            state.camFloorY = state.groundY;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'mesa-clouds' || kind === 'mesa-cloud') {
          const top = state.solids.find((s) => s.kind === 'mesa' && s.tier === 2);
          const cloud = state.boxes.find((b) => b.kind === 'cloud' && b.mesa);
          if (top && cloud) {
            state.player.x = top.x + 20;
            state.player.y = top.y - state.player.h;
            state.player.onGround = true;
            state.facing = 1;
            state.camsX = Math.max(0, top.x - 40);
            state.camFloorY = top.y;
            const trackY = state.player.y - viewH() * 0.25;
            state.camsY = trackY < 0 ? Math.min(0, trackY) : 0;
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'mesa-jump' ||
          kind === 'mesa-cloud-jump' ||
          kind === 'cloud-jump-peak' ||
          kind === 'mesa-peak' ||
          kind === 'sky-high'
        ) {
          // Peak of a max jump from the top mesa toward raised clouds  -  fully on-screen
          const top = state.solids.find((s) => s.kind === 'mesa' && s.tier === 2);
          const cloud =
            state.boxes.find((b) => b.kind === 'cloud' && b.mesa) ||
            state.boxes.find((b) => b.kind === 'cloud');
          const takeoffY = top ? top.y : cloud ? cloud.y : state.groundY;
          const peakLift = JUMP_PEAK;
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          if (top) state.player.x = top.x + Math.floor(top.w * 0.45);
          else if (cloud) state.player.x = cloud.x + 8;
          state.player.y = takeoffY - STAND_H - peakLift;
          state.player.onGround = false;
          state.player.vy = 0.6;
          state.player.vx = 0;
          state.facing = 1;
          state.jumpAnim = { t: 200, landedT: null, started: true, frame: 6, launched: true };
          state.camsX = Math.max(0, state.player.x - Math.floor(viewW() * 0.42));
          state.camFloorY = top ? top.y : state.groundY;
          {
            const trackY = state.player.y - viewH() * 0.25;
            state.camsY = trackY < 0 ? Math.min(0, trackY) : 0;
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'barrel-stand' ||
          kind === 'on-barrel' ||
          kind === 'barrel-land'
        ) {
          // Standing on barrel  -  camera must stay locked (head near midpoint)
          const barrel =
            state.solids.find((s) => s.kind === 'barrel' && s.x > 900 && s.x < 1600) ||
            state.solids.find((s) => s.kind === 'barrel');
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          if (barrel) {
            state.player.x = barrel.x + Math.floor((barrel.w - STAND_W) / 2);
            state.player.y = barrel.y - STAND_H;
            state.player._standSurfaceY = barrel.y;
            state.camsX = Math.max(0, barrel.x - Math.floor(viewW() * 0.35));
          } else {
            state.player.x = 1280;
            state.player.y = state.groundY - BARREL_H - STAND_H;
            state.player._standSurfaceY = state.groundY - BARREL_H;
            state.camsX = Math.max(0, 1100);
          }
          state.player.onGround = true;
          state.player.vx = 0;
          state.player.vy = 0;
          state.facing = 1;
          state.camsY = 0;
          state.camFloorY = state.player.y + state.player.h;
          state.debugFreezePlayer = true;
        } else if (kind === 'barrel-jump' || kind === 'jump-barrel') {
          // Mid-jump onto barrel  -  ground Y must match standing (camsY 0)
          const barrel =
            state.solids.find((s) => s.kind === 'barrel' && s.x > 900 && s.x < 1600) ||
            state.solids.find((s) => s.kind === 'barrel');
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          const bx = barrel ? barrel.x : 1280;
          state.player.x = bx - 10;
          state.player.y = state.groundY - STAND_H - Math.min(JUMP_PEAK * 0.45, 70);
          state.player.onGround = false;
          state.player.vy = 0.8;
          state.player.vx = 1.2;
          state.facing = 1;
          state.jumpAnim = { t: 160, landedT: null, started: true, frame: 6, launched: true };
          state.camsX = Math.max(0, bx - Math.floor(viewW() * 0.4));
          state.camsY = 0;
          state.camFloorY = state.groundY;
          state.debugFreezePlayer = true;
        } else if (
          kind === 'block-rock' ||
          kind === 'blocked-rock' ||
          kind === 'block-barrel' ||
          kind === 'blocked-barrel' ||
          kind === 'against-rock' ||
          kind === 'against-barrel'
        ) {
          // Pressed against solid side  -  x clamped to edge, vx 0 (idle while pushing)
          const wantBarrel =
            kind === 'block-barrel' || kind === 'blocked-barrel' || kind === 'against-barrel';
          const solid = wantBarrel
            ? state.solids.find((s) => s.kind === 'barrel')
            : state.solids.find((s) => s.kind === 'rock');
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          if (solid) {
            state.player.x = Math.round(solid.x - STAND_W);
            state.camsX = Math.max(0, solid.x - Math.floor(viewW() * 0.45));
          } else {
            state.player.x = 720;
            state.camsX = 520;
          }
          state.player.y = state.groundY - STAND_H;
          state.player.onGround = true;
          state.player.vy = 0;
          state.player.vx = 0;
          state.player._blockedH = true;
          state.keys.right = true;
          state.keys.left = false;
          state.holdMoveSince = 0; // idle pose while blocked (vx 0)
          state.facing = 1;
          state.animT = 0;
          state.camsY = 0;
          state.camFloorY = state.groundY;
          state.debugFreezePlayer = true;
        } else if (
          kind === 'on-rock' ||
          kind === 'rock-top' ||
          kind === 'stand-rock'
        ) {
          const rock = state.solids.find((s) => s.kind === 'rock');
          state.power = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          if (rock) {
            state.player.x = rock.x + Math.floor((rock.w - STAND_W) / 2);
            state.player.y = rock.y - STAND_H;
            state.player._standSurfaceY = rock.y;
            state.camsX = Math.max(0, rock.x - Math.floor(viewW() * 0.4));
          }
          state.player.onGround = true;
          state.player.vx = 0;
          state.player.vy = 0;
          state.facing = 1;
          state.camsY = 0;
          state.camFloorY = state.player.y + state.player.h;
          state.debugFreezePlayer = true;
        } else if (kind === 'idle' || kind === 'idle-pose' || kind === 'stand-ground') {
          state.power = null;
          state.jumpAnim = null;
          state.char = 'b';
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          state.player.x = 700;
          state.player.y = state.groundY - state.player.h;
          state.player.vx = 0;
          state.player.vy = 0;
          state.player.onGround = true;
          state.facing = 1;
          state.animT = 0;
          state.camsX = Math.max(0, 560);
          state.camsY = 0;
          state.camFloorY = state.groundY;
          state.debugFreezePlayer = true;
        } else if (
          kind === 'jump-anticip' ||
          kind === 'jump-takeoff' ||
          kind === 'jump-peak' ||
          kind === 'jump-land' ||
          kind === 'jump-rise' ||
          kind === 'jump-ground'
        ) {
          state.power = null;
          state.char = 'b';
          state.pickups = [];
          state.player.h = STAND_H;
          state.player.w = STAND_W;
          state.player.x = 900;
          state.facing = 1;
          state.camsX = Math.max(0, 740);
          state.player.vx = 0;
          // Flat-ground jumps: camera stays locked (camsY 0)  -  ground must not bounce
          state.camFloorY = state.groundY;
          state.camsY = 0;
          if (kind === 'jump-anticip') {
            // Legacy pose name: anticip removed  -  show takeoff frame already rising
            state.player.onGround = false;
            state.player.vy = jumpNow() * 0.95;
            state.player.y = state.groundY - state.player.h - 8;
            state.jumpAnim = { t: 0, landedT: null, started: true, frame: 4, launched: true };
          } else if (kind === 'jump-takeoff') {
            state.player.onGround = false;
            state.player.vy = jumpNow() * 0.9;
            state.player.y = state.groundY - state.player.h - 22;
            state.jumpAnim = { t: 10, landedT: null, started: true, frame: 4, launched: true };
          } else if (kind === 'jump-rise') {
            state.player.onGround = false;
            state.player.vy = jumpNow() * 0.35;
            state.player.y = state.groundY - state.player.h - 70;
            state.jumpAnim = { t: 80, landedT: null, started: true, frame: 5, launched: true };
          } else if (kind === 'jump-peak' || kind === 'jump-ground') {
            state.player.onGround = false;
            state.player.vy = 1.2;
            state.player.y = state.groundY - state.player.h - Math.min(JUMP_PEAK - 20, 150);
            state.jumpAnim = { t: 200, landedT: null, started: true, frame: 6, launched: true };
          } else {
            // jump-land  -  feet on ground, hold frame 7
            state.player.y = state.groundY - state.player.h;
            state.player.onGround = true;
            state.player.vy = 0;
            state.jumpAnim = { t: 200, landedT: 20, started: true, frame: 7, launched: true };
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'walk-strip' || kind === 'walkstrip') {
          state.power = null;
          state.char = 'b';
          state.debugWalkStrip = true;
          state.player.x = 700;
          state.player.y = state.groundY - state.player.h;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, 560);
          state.debugFreezePlayer = true;
        } else if (kind === 'strata' || kind === 'fossils' || kind === 'ground') {
          if (!state.fossils || !state.fossils.length) state.fossils = buildDesertFossils();
          state.player.x = 700;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.camsX = Math.max(0, 480);
          state.debugFreezePlayer = true;
        } else if (kind === 'desert' || kind === 'desert2' || kind === 'desert3') {
          const spots = [560, 2100, 5400];
          const i = kind === 'desert2' ? 1 : kind === 'desert3' ? 2 : 0;
          state.player.x = spots[i];
          state.camsX = Math.max(0, spots[i] - 140);
          state.debugFreezePlayer = true;
        } else if (
          kind === 'panther' ||
          kind === 'panther-ride' ||
          kind === 'ride-panther'
        ) {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = 'panther';
          state.mount = null;
          state.player.x = 1180;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vy = 0;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.keys.right = true;
          state.holdMoveSince = Date.now() - 1000;
          state.facing = 1;
          state.player.vx = RUN_SPEED;
          state.animDist = 280;
          state.debugFreezePlayer = true;
        } else if (
          kind === 'panther-pickup' ||
          kind === 'panther-pop' ||
          kind === 'panther-glow' ||
          kind === 'panther-stand'
        ) {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = null;
          state.mount = null;
          const px = 1100;
          state.player.x = px - 110;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, px - viewW() * 0.5);
          state.pickups = [
            {
              x: px,
              y: state.groundY - 70,
              w: 150,
              h: 70,
              vx: 0,
              vy: 0,
              power: 'panther',
              life: 0,
              grounded: true,
              glow: true,
              slide: 0,
              surfaceY: state.groundY,
            },
          ];
          state.debugFreezePlayer = true;
        } else if (
          kind === 'panther-mount1' ||
          kind === 'panther-mount2' ||
          kind === 'panther-mount3' ||
          kind === 'panther-mount'
        ) {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = null;
          state.pickups = [];
          const frame =
            kind === 'panther-mount1' ? 0 : kind === 'panther-mount2' ? 1 : 2;
          const px = 1180;
          state.player.x = px + 20;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, px - 160);
          state.mount = {
            dir: 1,
            t: (frame + 0.5) * (PANTHER_MOUNT_MS / 3),
            dur: PANTHER_MOUNT_MS,
            facing: 1,
            bikeX: px,
            bikeY: state.groundY - 70,
            bikeW: 150,
            bikeH: 70,
            surfaceY: state.groundY,
            kind: 'panther',
            frames: 3,
          };
          state.debugFreezePlayer = true;
          state.debugMountHold = true;
        } else if (
          kind === 'panther-jump-takeoff' ||
          kind === 'panther-jump-peak' ||
          kind === 'panther-jump-down' ||
          kind === 'panther-jump-land'
        ) {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = 'panther';
          state.mount = null;
          state.pickups = [];
          state.facing = 1;
          state.player.x = 1180;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.player.vx = RUN_SPEED * 0.85;
          state.keys.right = true;
          if (kind === 'panther-jump-land') {
            state.player.y = state.groundY - state.player.h;
            state.player.onGround = true;
            state.player.vy = 0;
          } else if (kind === 'panther-jump-takeoff') {
            state.player.onGround = false;
            state.player.vy = BIKE_JUMP * 0.92;
            state.player.y = state.groundY - state.player.h - 18;
          } else if (kind === 'panther-jump-peak') {
            state.player.onGround = false;
            state.player.vy = 0;
            state.player.y = state.groundY - state.player.h - 96;
          } else {
            state.player.onGround = false;
            state.player.vy = Math.abs(BIKE_JUMP) * 0.55;
            state.player.y = state.groundY - state.player.h - 55;
          }
          state.camFloorY = state.groundY;
          state.camsY = 0;
          state.debugFreezePlayer = true;
        } else if (kind === 'panther-hit' || kind === 'panther-lifesaver') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = null;
          state.mount = null;
          state.player.x = 1180;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = 0;
          state.facing = 1;
          state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
          state.invulnUntil = Date.now() + PANTHER_HIT_INVULN_MS;
          state.debugFlashVisible = true;
          state.debugFreezePlayer = true;
        } else if (kind === 'rain-cloud' || kind === 'jungle-rain' || kind === 'rain') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.power = null;
          const rains = (state.boxes || []).filter((b) => b.kind === 'cloud' && b.rain);
          const rain = rains[1] || rains[0];
          if (rain) {
            state.player.x = rain.x + rain.w * 0.25;
            state.player.y = state.groundY - state.player.h;
            state.camsX = Math.max(0, rain.x - viewW() * 0.35);
          }
          state.debugFreezePlayer = true;
        } else if (
          kind === 'blend' ||
          kind === 'jungle-blend' ||
          kind === 'seamless' ||
          kind === 'blend-25' ||
          kind === 'blend-50' ||
          kind === 'blend-75' ||
          kind === 'blend25' ||
          kind === 'blend50' ||
          kind === 'blend75'
        ) {
          state.levelIndex = 0;
          buildLevel(0);
          resetPlayer();
          const blend = state.blend;
          if (blend) {
            let frac = 0.5;
            if (kind === 'blend-25' || kind === 'blend25') frac = 0.25;
            else if (kind === 'blend-75' || kind === 'blend75') frac = 0.75;
            else if (kind === 'blend-50' || kind === 'blend50' || kind === 'blend') frac = 0.5;
            const worldX = blend.start + (blend.end - blend.start) * frac;
            state.player.x = worldX - state.player.w * 0.5;
            state.player.y = state.groundY - state.player.h;
            // Center camera on the blend sample so midCam ≈ worldX → exact blendT
            state.camsX = Math.max(0, worldX - viewW() * 0.5);
            // Keep enteredJungle false so bg stays in blend mode for proofs
            state.enteredJungle = false;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'jungle-life' || kind === 'life-bonus' || kind === 'lives-pulse') {
          state.levelIndex = 0;
          buildLevel(0);
          resetPlayer();
          state.lives = 2;
          state.jungleLifeGranted = false;
          const blend = state.blend;
          if (blend) {
            state.player.x = blend.mid + 20;
            state.player.y = state.groundY - state.player.h;
            state.camsX = Math.max(0, blend.mid - viewW() * 0.4);
          }
          maybeEnterJungleSeamless();
          state.debugFreezePlayer = true;
          updateHud();
        } else if (
          kind === 'jungle' ||
          kind === 'jungle-start' ||
          kind === 'stage2' ||
          kind === 'stage-2'
        ) {
          state.levelIndex = 1;
          state.lives = Math.max(1, state.lives || MAX_LIVES);
          state.tokensGot = Math.max(1, state.tokensGot | 0);
          state.tokenGot = true;
          state.jungleTokenGot = false;
          buildLevel(1);
          resetPlayer();
          state.player.x = 120;
          state.player.y = state.groundY - state.player.h;
          state.camsX = 0;
          state.levelStartedAt = Date.now();
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'jungle-parallax' || kind === 'jungle-bg') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          state.player.x = 2200;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, 2060);
          state.debugFreezePlayer = true;
        } else if (kind === 'jungle-chest' || kind === 'chest') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          const chest = (state.solids || []).find((s) => s.kind === 'treasure');
          if (chest) {
            state.player.x = chest.x + chest.w * 0.35;
            state.player.y = chest.y - state.player.h;
            state.player.onGround = true;
            state.camsX = Math.max(0, chest.x - viewW() * 0.35);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'jungle-head' || kind === 'stone-head' || kind === 'head') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          const head =
            (state.solids || []).find((s) => s.tokenPedestal) ||
            (state.solids || []).find((s) => s.kind === 'stone-head');
          if (head) {
            state.player.x = head.x + head.w * 0.3;
            state.player.y = head.y - state.player.h;
            state.player.onGround = true;
            state.camsX = Math.max(0, head.x - viewW() * 0.35);
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'jungle-token' || kind === 'jungle-coin') {
          state.levelIndex = 1;
          state.tokensGot = 1;
          state.tokenGot = true;
          state.jungleTokenGot = false;
          buildLevel(1);
          resetPlayer();
          const coin = state.deckCoin;
          const head = (state.solids || []).find((s) => s.tokenPedestal);
          if (head) {
            state.player.x = head.x + head.w * 0.3;
            state.player.y = head.y - state.player.h;
            state.camsX = Math.max(0, head.x - viewW() * 0.4);
          }
          if (coin) coin.collected = false;
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'jungle-token-got' || kind === 'jungle-coin-got') {
          state.levelIndex = 1;
          state.tokensGot = 2;
          state.tokenGot = true;
          state.jungleTokenGot = true;
          buildLevel(1);
          resetPlayer();
          const head = (state.solids || []).find((s) => s.tokenPedestal);
          if (head) {
            state.player.x = head.x + head.w * 0.3;
            state.player.y = head.y - state.player.h;
            state.camsX = Math.max(0, head.x - viewW() * 0.4);
          }
          state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'cheetah' || kind === 'jungle-cheetah') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          const ch = (state.cheetahs || [])[0];
          if (ch) {
            state.player.x = ch.x - 90;
            state.player.y = state.groundY - state.player.h;
            state.camsX = Math.max(0, ch.x - viewW() * 0.45);
            ch.walkT = 2.4;
            ch.vx = Math.abs(ch.vx) || 2.4;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'frog' || kind === 'jungle-frog') {
          state.levelIndex = 1;
          buildLevel(1);
          resetPlayer();
          const fr = (state.frogs || [])[0];
          if (fr) {
            state.player.x = fr.x - 100;
            state.player.y = state.groundY - state.player.h;
            state.camsX = Math.max(0, fr.x - viewW() * 0.45);
            fr.phase = 'hop';
            fr.phaseT = 0;
            fr.hopT = 180;
            fr.fromX = fr.x;
            fr.toX = Math.min(fr.right - fr.w - 4, fr.x + 110);
            fr.facing = 1;
            fr.frame = 3;
            const u = Math.min(1, fr.hopT / (fr.hopDur || 420));
            fr.y = fr.baseY - Math.sin(u * Math.PI) * 54;
          }
          state.debugFreezePlayer = true;
        } else if (kind === 'jungle-death' || kind === 'cheetah-death' || kind === 'frog-death') {
          state.levelIndex = 1;
          state.lives = 2;
          buildLevel(1);
          resetPlayer();
          state.power = null;
          state.player.x = 900;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, 740);
          state.player.visible = false;
          state.death = {
            reason: kind.indexOf('frog') >= 0 ? 'frog' : 'cheetah',
            x: state.player.x,
            y: state.groundY - state.player.h - 48,
            w: state.player.w,
            h: state.player.h,
            vy: 2.5,
            flip: 1.65,
            facing: 1,
            finishing: true,
          };
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'jungle-finish' || kind === 'jungle-end') {
          state.levelIndex = 1;
          buildLevel(1);
          state.power = 'panther';
          state.mount = null;
          state.lives = Math.max(1, state.lives || 3);
          state.tokensGot = Math.max(1, state.tokensGot | 0);
          const fin = state.finish || { x: RUNWAY_X + 48 };
          state.player.x = fin.x - 100;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.facing = 1;
          state.camsX = Math.max(0, fin.x - viewW() * 0.55);
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'stage-fx' || kind === 'stage-transition' || kind === 'wipe') {
          state.levelIndex = 0;
          buildLevel(0);
          resetPlayer();
          const fin = state.finish || { x: RUNWAY_X + 48 };
          state.player.x = fin.x - 80;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, fin.x - viewW() * 0.55);
          state.running = false;
          state.stageFx = {
            nextIndex: 1,
            t: 700,
            dur: 1400,
            label: 'JUNGLE',
          };
          state.debugFreezePlayer = true;
        } else if (kind === 'beach' || kind === 'cyber') {
          // Desert-only: keep debug hooks but do not leave desert
          if (DESERT_ONLY) {
            state.levelIndex = 0;
            buildLevel(0);
            resetPlayer();
          } else {
            state.levelIndex = kind === 'beach' ? 1 : 2;
            buildLevel(state.levelIndex);
            resetPlayer();
          }
        } else if (kind === 'hud-start' || kind === 'v36-hud-start') {
          state.lives = MAX_LIVES;
          state.tokensGot = 0;
          state.tokenGot = false;
          state.levelIndex = 0;
          buildLevel(0);
          resetPlayer();
          state.player.x = 120;
          state.player.y = state.groundY - state.player.h;
          state.camsX = 0;
          state.levelStartedAt = Date.now();
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'hud-death' || kind === 'v36-hud-death') {
          state.lives = 2;
          state.tokensGot = 0;
          state.tokenGot = false;
          state.levelIndex = 0;
          buildLevel(0);
          resetPlayer();
          state.player.x = 420;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, 200);
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'hud-token' || kind === 'v36-hud-token') {
          state.lives = MAX_LIVES;
          state.tokensGot = 1;
          state.tokenGot = true;
          state.percentOff = 5;
          syncSkyShip();
          const ship = state.skyShip;
          const coin = state.deckCoin;
          if (ship && coin) {
            coin.collected = true;
            const sternY = ship.sternDeckY != null ? ship.sternDeckY : shipSternDeckY();
            state.player.x = ship.x + coin.ox;
            state.player.y = sternY - state.player.h;
            state.player._shipDeck = true;
            state.camsX = Math.max(0, state.player.x - viewW() * 0.4);
            state.camsY = Math.min(0, sternY - viewH() * 0.55);
          }
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'hud-end' || kind === 'v36-hud-end') {
          state.lives = Math.max(1, state.lives || 3);
          state.tokensGot = Math.max(1, state.tokensGot | 0);
          state.tokenGot = true;
          state.levelIndex = 0;
          buildLevel(0);
          state.power = 'bike';
          state.mount = null;
          const fin = state.finish || { x: RUNWAY_X + 48 };
          state.player.x = fin.x - 110;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.facing = 1;
          state.camsX = Math.max(0, fin.x - viewW() * 0.55);
          state.debugFreezePlayer = true;
          updateHud();
        } else if (kind === 'end' || kind === 'finish' || kind === 'finish-flag') {
          state.levelIndex = 0;
          buildLevel(0);
          state.power = 'bike';
          state.mount = null;
          state.lives = Math.max(1, state.lives || 3);
          const fin = state.finish || { x: RUNWAY_X + 48 };
          state.player.x = fin.x - 90;
          state.player.y = state.groundY - state.player.h;
          state.player.onGround = true;
          state.player.vx = BIKE_SPEED * 0.35;
          state.facing = 1;
          state.camsX = Math.max(0, fin.x - viewW() * 0.55);
          state.bikeDust = { phase: 'hold', t: 120, frame: 1 };
          state.debugFreezePlayer = true;
        } else if (kind === 'win') {
          state.running = false;
          showPanel(
            'YOU WIN',
            isStaticDemo ? 'DEMO CLEAR. No store code in this build.' : 'CODE COMING SOON',
            {
              comingSoon: true,
            endsAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          });
        } else if (kind === 'death' || kind === 'death-flip' || kind === 'die') {
          state.power = null;
          state.mount = null;
          state.player.x = 720;
          state.player.y = state.groundY - state.player.h;
          state.camsX = Math.max(0, 560);
          state.facing = 1;
          state.player.visible = false;
          state.death = {
            reason: 'scorpion',
            x: state.player.x,
            y: state.groundY - state.player.h - 48,
            w: state.player.w,
            h: state.player.h,
            vy: 2.5,
            flip: 1.65,
            facing: 1,
            finishing: true, // posed; do not auto-finish
          };
          state.debugFreezePlayer = true;
        } else if (kind === 'tries-3' || kind === 'tries3') {
          state.lives = 3;
          state.death = null;
          showBanner('3 TRIES LEFT', 60000, { skippable: false });
          state.debugFreezePlayer = true;
        } else if (kind === 'tries-2' || kind === 'tries2') {
          state.lives = 2;
          state.death = null;
          showBanner('2 TRIES LEFT', 60000, { skippable: false });
          state.debugFreezePlayer = true;
        } else if (kind === 'tries-1' || kind === 'tries1') {
          state.lives = 1;
          state.death = null;
          showBanner('1 TRY LEFT', 60000, { skippable: false });
          state.debugFreezePlayer = true;
        } else if (kind === 'game-over' || kind === 'gameover') {
          state.lives = 0;
          state.death = null;
          if (state.player) state.player.visible = false;
          showBanner('GAME OVER', 60000, { skippable: false });
          state.debugFreezePlayer = true;
        } else if (kind === 'char-select' || kind === 'select' || kind === 'close-select') {
          state.lives = 0;
          state.death = null;
          hideBanner();
          showOutOfTries();
          return;
        } else if (kind === 'out' || kind === 'lose') {
          state.lives = 0;
          showOutOfTries();
        }
        applyCharSheets();
        updateHud();
        draw();
        // Redraw once desert bg / side sprites finish decoding (screenshot-friendly)
        const imgs = [
          state.desertBg,
          state.jungleBg,
          state.cheetahSheet,
          state.frogSheet,
          state.treasureSprite,
          state.stoneHeadSprite,
          state.sideA,
          state.sideB,
          state.walkSheet,
          state.idleSprite,
          state.jumpSheet,
          state.mountSheet,
        ].filter(Boolean);
        imgs.forEach((img) => {
          if (img.complete && img.naturalWidth) return;
          img.addEventListener(
            'load',
            () => {
              try {
                draw();
              } catch (_) {}
            },
            { once: true }
          );
        });
      },
      /** Switch playable sheets: "a"=navy dark shirt, "b"=white shirt. */
      setChar(pick) {
        state.char = pick === 'b' ? 'b' : 'a';
        persistCharPick(state.char);
        // Keep character-select DOM in sync so open()/selectedChar() cannot
        // snap back to the other tee (was resetting white climbs to navy).
        root.querySelectorAll('.ccps1-slot[data-ccps1-pick]').forEach((slot) => {
          const on = slot.getAttribute('data-ccps1-pick') === state.char;
          slot.classList.toggle('is-on', on);
          slot.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        loadSprites();
        applyCharSheets();
        try {
          draw();
        } catch (_) {}
        return state.char;
      },
    };
    root._ccGame = api;
    return api;
  }

  window.CcPs1Game = { create, LEVEL_TIME_MS, MIN_HUMAN_LEVEL_MS, LEVEL_LEN };
})();
