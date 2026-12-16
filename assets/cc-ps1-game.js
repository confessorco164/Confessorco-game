/**
 * Confessor Co PS1 character-select side-scroller (ADVANCED).
 * Static demo. No store connection, no store API, no discount codes.
 * The page leaves the game API empty, so offer status stays on this page.
 * Rewards shown in the win panel follow tokens collected (5% each, up to 15%).
 */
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
  const DESERT_BG_PARALLAX = 0.22;
  const DESERT_MID_PARALLAX = (DESERT_BG_PARALLAX + 1) * 0.5;
  const CACTUS_MID_DRAW_H = Math.round(CACTUS_H * 0.72);
  const CACTUS_MID_DRAW_W = Math.round(CACTUS_MID_DRAW_H * (186 / 183));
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
  // Rider cells are 145×147. Row 142 is the wheel contact. The coast wheels
  // meet that line at x 55 and x 99, so the pivot is their midpoint, x 77.
  const SKATE_ANCHOR_X = 75;
  const SKATE_BASELINE_Y = 142;
  const SKATE_WHEEL_MID_X = 77;
  const SKATE_TILT_EASE_MS = 180;
  const MAX_LIVES = 3;
  // Creatures patrol, face the way they walk, and can hurt him. Falls and pits stay live.
  const ENEMIES_PAUSED = false;
  // Section clocks do not count down and cannot fail a run. Set false to restore the 1:20.
  const TIMER_PAUSED = true;
  // Cove fish stay live while the other creatures are held, so they can be tested.
  const COVE_FISH_ACTIVE = true;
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
  const WORLD_BLEND_SCREENS = 0.7;
  const WORLD_BLEND_W_MIN = 280;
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
  // Jungle stone blocks replace jungle clouds. Widths are the unlit sheets.
  const JUNGLE_BLOCK_H = 64;
  const JUNGLE_BLOCK_GAP = 2;
  const JUNGLE_BLOCK_DESIGNS = ['vines', 'squares', 'triangles', 'snakes', 'skull'];
  const JUNGLE_BLOCK_W = { vines: 69, squares: 69, triangles: 69, snakes: 70, skull: 69 };
  // Desert headbutt blocks replace desert clouds. Widths are the unlit sheets.
  const DESERT_BLOCK_H = 64;
  const DESERT_BLOCK_GAP = 2;
  const DESERT_BLOCK_DESIGNS = ['stars', 'slashes', 'bullets', 'skulls', 'cactus'];
  const DESERT_BLOCK_W = { stars: 82, slashes: 82, bullets: 82, skulls: 83, cactus: 82 };
  const CLOUD_BOB = 4.5;
  const CLOUD_UNDER_CLEARANCE = 2 * STAND_H; // walk under freely (one full body of air)
  const CLOUD_TOP_OFFSET = CLOUD_UNDER_CLEARANCE + CLOUD_H; // ~276 to cloud top
  // Vertical cam unlock line: painted desert mountain crest (~9% from top of playfield).
  // The head stays below this line on a normal jump. It snaps up only at the ridge.
  const CAM_MOUNTAIN_HEAD_FRAC = 0.09;
  // Whole-game view scale. World units stay put; the playfield shows 1/VIEW_ZOOM more.
  // 0.85 turns the 120 CSS px body into 102 CSS px on every stage.
  const VIEW_ZOOM = 0.85;
  // Vertical camera outside the water pit. Water uses the same lerp and speed cap.
  // Feet sit 63.5% down the view. A normal jump peaks at 296px (vy -19.15, grav 0.62)
  // and must stay under CAM_UP_TRIGGER_PX. The city stand camera does not lift until
  // his feet would enter the top quarter of the view. On an 844px-tall screen that
  // rise is (0.75 * 844 - 51) / 0.85 = 685 world px. Other stages use that same line.
  const CAM_FOOT_FRAC = 0.635;
  const CAM_LERP = 0.08;
  const CAM_MAX_SPEED = 5;
  const CAM_FALL_LOOKAHEAD = 10;
  const CAM_FALL_FEET_MAX = 0.8;
  const CAM_TOP_MARGIN = 0.15;
  const CAM_WATER_DEAD_TOP = 1 / 3;
  const CAM_WATER_DEAD_BOTTOM = 2 / 3;
  const CAM_UP_TRIGGER_PX = 685;
  const DESERT_LAYOUT = 'v2';
  // Oasis track after the temple run-out. False keeps the temple v2 ending.
  const DESERT_OASIS = true;
  // Horizontal only. 0 turns it off. Eases in and out over about half a second.
  const CAM_BIKE_LOOKAHEAD_X = 240;
  // Oasis bike air, per tick at 60 ticks per second, y down.
  // Oasis cruise is OASIS_BIKE.SPEED (10, 600 px/s). The power-up BIKE_SPEED stays 6.1.
  // Switch BIKE_PHYSICS_PRESET to 'video-match' or 'snappy'.
  const BIKE_PHYSICS_PRESET = 'default';
  const BIKE_KICKER_BOOST = 0.3;
  const BIKE_POP_DEG = 8;
  const BIKE_LAND_CAM_DIP_PX = 0;
  const BIKE_PRESETS = {
    default: { grav: 0.45, jump: -15.1 },
    'video-match': { grav: 0.2, jump: -14.7 },
    snappy: { grav: 0.62, jump: -19.15 },
  };
  const OASIS_BIKE = {
    ACCEL_TICKS: 54,
    WHEEL_BASE: 96,
    RIDER_HEIGHT: 120,
    STOP_X: 14700,
    LANE_LIFT: 0.45,
    SPEED: 10,
  };
  const DESERT_INTRO_CAM_DY = 0;
  const DESERT_SCORPION_ART = 'desert-ext-scorpion-placeholder';
  const DESERT_V2_ORIGIN_X = 3370;
  const COVE_DARK_FLOOR = 0.72;
  const COVE_LURE_LIGHT_R = 250;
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
  const TOKEN_TOTAL = 3; // Temple, sea, city walkway. 5% each.
  const climbSheetVersion = 'v61-jungle-dismount';
  // Source row where the neon city's metal platform meets the sky.
  const CITY_PLAT_Y = 672;
  // Cheetah run speeds at the city gate (2.86 + (i % 4) * 0.293). Street dogs use these.
  const CITY_DOG_SPEEDS = [2.86, 3.153, 3.446, 3.739];
  // Sprite sizes in art pixels. top is the standable surface, measured up from the
  // sprite bottom (the walkway). Crate top is the sprite top. Dumpster top is the
  // front rim; the open lid and trash above it are decoration.
  const CITY_CRATE_W = 129;
  const CITY_CRATE_H = 134;
  const CITY_CRATE_TOP = 134;
  const CITY_DUMPSTER_W = 206;
  const CITY_DUMPSTER_H = 145;
  const CITY_DUMPSTER_TOP = 100;
  // Skate kicker. Low end on the left, tall face on the right. Values are the first
  // opaque sprite row from the top, so 0 is the top of the sprite.
  const CITY_SKATE_RAMP_X = 6150;
  const CITY_SKATE_RAMP_W = 373;
  const CITY_SKATE_RAMP_H = 201;
  const CITY_SKATE_RAMP_LIP = [
    [0, 195], [20, 178], [40, 169], [60, 163], [80, 157], [100, 151], [120, 144],
    [140, 135], [160, 127], [180, 118], [200, 104], [220, 89], [240, 74], [260, 58],
    [280, 38], [300, 17], [320, 9], [340, 3], [360, 0], [372, 0],
  ];
  // Van route on the high walkway. Left edge never goes left of the skate ramp's
  // right face. Right edge never goes right of RIGHT_MAX (one player-height
  // before the sewer ramp at 7261).
  const CITY_VAN_W = 442;
  const CITY_VAN_H = 201;
  const CITY_VAN_TOP = 201;
  const CITY_VAN_LEFT_MIN = 6523;
  const CITY_VAN_RIGHT_MAX = 7127;
  const CITY_VAN_LEFT_MAX = CITY_VAN_RIGHT_MAX - CITY_VAN_W;
  const CITY_VAN_SPEED = CITY_DOG_SPEEDS[0] * 0.25;
  const CITY_VAN_BOB = 1.5;
  const CITY_VAN_BOB_HZ = 2;
  // Headbutting blocks. Wide pair is red and pink. The middle three are narrow.
  // The row gap above the walkway is 3 city body-heights, set from the live scale.
  const CITY_HEADBUTT_H = 72;
  // Underside above the walkway. Dumpster rims are 100; feet then rise 319.6,
  // peaking at 419.6. Tops (clear + 72) sit 27.6 art px under that peak.
  const CITY_HEADBUTT_CLEAR = 320;
  const CITY_HEADBUTT_WIDE = 107;
  const CITY_HEADBUTT_NARROW = 97;
  const CITY_HEADBUTT_ORDER = ['red', 'yellow', 'green', 'blue', 'pink'];
  const CITY_HEADBUTT_BUMP = 8;
  const CITY_SKATE_SPIN_FRAMES = 4;
  const CITY_SKATE_SPIN_W = 77;
  const CITY_SKATE_SPIN_H = 30;
  const CITY_SKATE_RIDE_W = 67;
  const CITY_SKATE_RIDE_H = 12;
  // Loose pickup only. Rider strips stay at the idle scale.
  const CITY_SKATE_PICKUP_SCALE = 1.2;
  const CITY_SKATE_RISE_MS = 380;
  // Extra-life glow from a chocolate bar. A hit spends it sooner.
  const CHOCOLATE_DURATION_MS = 15000;
  const CITY_SKATE_SLIDE_ART = 80; // art px per second, toward the ramp
  // Add a kind here, then a row in CITY_STREET_OBSTACLES. sprite is the state image key.
  const CITY_OBSTACLE_KINDS = {
    crate: { sprite: 'cityCrateSprite', w: CITY_CRATE_W, h: CITY_CRATE_H, top: CITY_CRATE_TOP },
    dumpster: { sprite: 'cityDumpsterSprite', w: CITY_DUMPSTER_W, h: CITY_DUMPSTER_H, top: CITY_DUMPSTER_TOP },
  };
  // Left to right. Nothing before art x 794. The last crate ends 1260 art px before the skate ramp.
  const CITY_STREET_OBSTACLES = [
    { x: 794, type: 'crate' },
    { x: 1792, type: 'dumpster' },
    { x: 2867, type: 'crate' },
    { x: 3865, type: 'dumpster' },
    { x: 4761, type: 'crate' },
  ];
  // TEMPORARY TEST BUTTONS on the start screen. Set false to remove Skip to Jungle and Skip to City.
  const DEMO_STAGE_SKIPS = false;
  // Foot jump: INSTANT liftoff on press (no ground wind-up). Sheet frames while rising.
  const JUMP_LAND_MS = 110; // hold landing frame 7, then walk/idle
  const JUMP_BUFFER_MS = 100; // press slightly early still jumps on land
  const COYOTE_MS = 80; // jump shortly after walking off an edge
  // Walk cadence locked to travel distance so feet don't slide (both walk + run)
  const WALK_PX_PER_FRAME = 11; // ~8-frame cycle covers ~88px at any speed
  const WALK_STOP_MS = 70; // brief plant-frame hold when releasing move (idle handoff)
  const MOUNT_MS = 420; // 3 equal mount frames (~140ms each), stop → 1 → 2 → 3 → ride
  // Jungle layout switch. 'v2' is the water jungle. 'v1' is the jungle before that.
  // Revert by changing this one line back to 'v1'.
  const JUNGLE_LAYOUT = 'v2';
  const JUNGLE_V2 = JUNGLE_LAYOUT === 'v2';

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
    const apiBase = (root.getAttribute('data-ccps1-game-api') || '').replace(/\/$/, '');
    const desertBgUrl =
      root.getAttribute('data-ccps1-desert-bg') ||
      (root.querySelector('.ccps1-desert') &&
        getComputedStyle(root.querySelector('.ccps1-desert'))
          .getPropertyValue('--ccps1-desert-url')
          .replace(/^url\(["']?/, '')
          .replace(/["']?\)$/, '')) ||
      '';
    let offerPercent = 15;
    let playLabel = `PLAY FOR ${offerPercent}% OFF`;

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
      'aria-label': 'Play for percent off',
    });
    overlay.innerHTML = `
      <div class="ccps1-game__shell">
        <div class="ccps1-game__bar">
          <canvas class="ccps1-game__hud" data-ccg-hud width="390" height="56" aria-hidden="true"></canvas>
          <span class="ccps1-game__hud-sr" data-ccg-level>DESERT</span>
          <span class="ccps1-game__hud-sr" data-ccg-clock>TIME 1:20</span>
          <span class="ccps1-game__hud-sr" data-ccg-power>FOOT</span>
          <span class="ccps1-game__hud-sr" data-ccg-token>TOKENS 0/3</span>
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
            <button type="button" class="ccps1-game__b" data-ccg-action aria-label="Action">B</button>
            <button type="button" class="ccps1-game__a" data-ccg-jump aria-label="Jump">A</button>
          </div>
        </div>
        <div class="ccps1-game__brand" aria-hidden="true">CONFESSOR · PLAY</div>
      </div>
      <div class="ccps1-game__intro" data-ccg-intro hidden>
        <p class="ccps1-game__intro-kicker" data-ccg-intro-beat>BEAT THE LEVEL. WIN 15% OFF.</p>
        <p data-ccg-intro-tries>YOU HAVE 3 TRIES</p>
        <p class="ccps1-game__intro-ctrl">←→ MOVE · ↑ CLIMB · A JUMP · ▼ DISMOUNT BIKE</p>
        <canvas class="ccps1-game__howto" data-ccg-howto width="360" height="250" aria-hidden="true"></canvas>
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
.ccps1-game__a,.ccps1-game__b{width:68px!important;height:68px!important;font-size:.88rem!important;box-shadow:0 3px 0 #0a0c10!important}
.ccps1-game__b{width:60px!important;height:60px!important;margin-bottom:.45rem!important}
.ccps1-game__brand{font-size:.28rem!important;padding:.06rem .4rem .45rem!important;flex:0 0 auto!important;-webkit-user-select:none!important;user-select:none!important}
@media (min-width:768px){
  .ccps1-game__dpad{grid-template-columns:48px 48px 48px!important;grid-template-rows:48px 48px 48px!important;width:144px!important;height:144px!important}
  .ccps1-game__pad button{min-height:48px!important;min-width:48px!important}
  .ccps1-game__a,.ccps1-game__b{width:80px!important;height:80px!important}
  .ccps1-game__b{width:70px!important;height:70px!important}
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
.ccps1-game__howto{display:block!important;width:min(94%,440px)!important;height:250px!important;margin:.4rem auto .15rem!important;image-rendering:pixelated!important;image-rendering:crisp-edges!important;background:transparent!important;}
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
      chocolateGlow: false,
      chocolateUntil: 0,
      cityChocolate: null,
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
      midgroundCacti: [],
      overheads: [],
      climbs: [],
      boxes: [],
      pickups: [],
      skyShip: null,
      deckCoin: null,
      jungleBlockCoin: null,
      sewerBlockCoin: null,
      sewerTokenGot: false,
      stageFx: null,
      tokenGot: false,
      tokensGot: 0,
      jungleTokenGot: false,
      jungleLifeGranted: false,
      jungleTimeBonus: false,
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
      desertSky: null,
      desertPyramids: null,
      desertDunes: null,
      desertGround: null,
      jungleBg: null,
      jungleGround: null,
      jungleSpringSheet: null,
      jungleVineTile: null,
      vineClimbWhite: null,
      vineClimbNavy: null,
      jungleCliffTile: null,
      jungleLedgeRock: null,
      jungleLogA: null,
      jungleLogB: null,
      jungleLogC: null,
      attackSlideWhite: null,
      attackSlideNavy: null,
      attackStandWhite: null,
      attackStandNavy: null,
      attackRampWhite: null,
      attackRampNavy: null,
      rockSlideV2: null,
      rockSlideV2Navy: null,
      rockSlideV2Stand: null,
      rockSlideV2StandNavy: null,
      diveSheet: null,
      diveNavy: null,
      swimLoop: null,
      swimLoopNavy: null,
      swimEntry: null,
      swimEntryNavy: null,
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
      const n = Number(pct);
      offerPercent = Number.isFinite(n) ? Math.max(0, Math.min(15, n)) : 15;
      state.percentOff = offerPercent;
      playLabel = label || `PLAY FOR ${offerPercent}% OFF`;
      btn.textContent = playLabel;
      btn.setAttribute('aria-label', playLabel);
      const beat = overlay.querySelector('[data-ccg-intro-beat]');
      if (beat) {
        beat.textContent = label && label.indexOf('UP TO') >= 0
          ? 'BEAT THE LEVEL. WIN UP TO 15% OFF.'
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
        setOffer(15);
        return;
      }
      try {
        const res = await fetch(apiBase + '/status', { credentials: 'include' });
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
      // Desert barrel v2: PNG only via Liquid asset_url (?v= per file).
      if (fileName === 'cc-ps1-barrel-v2.png') {
        const barrelV2 = root.getAttribute('data-ccps1-barrel-v2');
        if (barrelV2) return barrelV2;
      }
      if (fileName === 'cc-ps1-cactus-mid.png') {
        const cactusMid = root.getAttribute('data-ccps1-cactus-mid');
        if (cactusMid) return cactusMid;
      }
      const isImageFile = /\.(?:png|webp|jpe?g|gif)$/i.test(fileName);
      const isNavy = fileName.indexOf('navy') >= 0;
      const isCityActor = fileName.indexOf('city-dog') >= 0 || fileName.indexOf('city-rat') >= 0;
      // Only the player sheets may use the short walk/jump/mount attrs.
      // cheetah-walk, frog-jump, and panther-mount must not inherit those.
      const playerSheet =
        key === 'walk' || key === 'walk-sheet'
          ? 'walk'
          : key === 'idle'
            ? 'idle'
            : key === 'jump' || key === 'jump-sheet'
              ? 'jump'
              : key === 'mount' || key === 'mount-sheet'
                ? 'mount'
                : key === 'climb' || key === 'climb-sheet'
                  ? 'climb'
                  : '';
      // Exact attr first. Generic walk/idle/jump/mount fallbacks are white-only  - 
      // never let them redirect *-navy.webp lookups to the white sheets.
      const attr =
        root.getAttribute(`data-ccps1-${key}`) ||
        root.getAttribute(`data-ccps1-${fileName}`) ||
        (!isNavy && !isCityActor && playerSheet === 'walk'
          ? root.getAttribute('data-ccps1-walk') || root.getAttribute('data-ccps1-walk-sheet')
          : null) ||
        (!isNavy && playerSheet === 'idle' ? root.getAttribute('data-ccps1-idle') : null) ||
        (!isNavy && playerSheet === 'jump'
          ? root.getAttribute('data-ccps1-jump') || root.getAttribute('data-ccps1-jump-sheet')
          : null) ||
        (!isNavy && playerSheet === 'mount' ? root.getAttribute('data-ccps1-mount') : null) ||
        (!isNavy && playerSheet === 'climb'
          ? root.getAttribute('data-ccps1-climb') || root.getAttribute('data-ccps1-climb-sheet')
          : null) ||
        (isImageFile && fileName.indexOf('bike-dust') >= 0
          ? root.getAttribute('data-ccps1-bike-dust')
          : null) ||
        (isImageFile && (fileName === 'cc-ps1-bike.webp' || fileName === 'cc-ps1-bike.png')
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

    function loadWaterFrames(prefix, count) {
      const frames = [];
      for (let i = 1; i <= count; i++) {
        const name = prefix + (i < 10 ? '0' : '') + i;
        frames.push(loadThemeImage(name + '.webp', name + '.png'));
      }
      return frames;
    }

    function listedArtUrl(fileName) {
      if (!state._artUrlMap) {
        state._artUrlMap = {};
        let node = null;
        if (root && typeof root.querySelector === 'function') node = root.querySelector('[data-ccps1-art-urls]');
        if (!node && typeof document !== 'undefined' && document.querySelector) {
          node = document.querySelector('[data-ccps1-art-urls]');
        }
        if (node && node.textContent) {
          try {
            const parsed = JSON.parse(node.textContent);
            if (parsed && typeof parsed === 'object') state._artUrlMap = parsed;
          } catch (_) {}
        }
      }
      const listed = state._artUrlMap[fileName];
      if (listed) return listed;
      const key = String(fileName).replace(/\.[^.]+$/, '').replace(/^cc-ps1-/, '');
      if (!root || typeof root.getAttribute !== 'function') return '';
      return root.getAttribute('data-ccps1-' + key) || root.getAttribute('data-ccps1-' + fileName) || '';
    }

    // format=png without a per-file v= stays cached after the asset is replaced.
    // v= comes from that file's Liquid asset_url, never from a shared constant.
    function withFormatPng(url) {
      if (!url || url.indexOf('data:') === 0) return url || '';
      if (url.indexOf('//') === 0) url = 'https:' + url;
      if (/[?&]format=png(?:&|#|$)/.test(url)) return url;
      return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'format=png';
    }

    function exactPngUrl(fileName) {
      let url = listedArtUrl(fileName) || '';
      if (!/[?&]v=/.test(url)) return '';
      return withFormatPng(url);
    }

    function loadExactPng(fileName, fallbackWebp) {
      const img = new Image();
      img.decoding = 'async';
      const pngName = /\.png$/i.test(fileName) ? fileName : fileName.replace(/\.\w+$/, '') + '.png';
      const plain = withFormatPng(themeAssetUrl(pngName) || '');
      const exact = exactPngUrl(pngName) || plain;
      const webp = fallbackWebp ? listedArtUrl(fallbackWebp) || themeAssetUrl(fallbackWebp) : '';
      const useSrc = (url, cors) => {
        if (!url) return;
        if (cors && url.indexOf('data:') !== 0 && url.indexOf('blob:') !== 0) img.crossOrigin = 'anonymous';
        img.src = url;
      };
      const fallback = () => useSrc(plain || webp, true);
      if (!exact || typeof fetch !== 'function') {
        fallback();
        return img;
      }
      fetch(exact, { headers: { Accept: 'image/png' } })
        .then((res) => {
          if (!res || !res.ok || typeof res.blob !== 'function') throw new Error('png');
          return res.blob();
        })
        .then((blob) => {
          const url = URL.createObjectURL(blob);
          img.onload = () => {
            try { URL.revokeObjectURL(url); } catch (_) {}
          };
          img.onerror = () => {
            try { URL.revokeObjectURL(url); } catch (_) {}
            fallback();
          };
          useSrc(url, false);
        })
        .catch(fallback);
      return img;
    }

    function loadThemeImage(fileWebp, filePng) {
      const img = new Image();
      img.decoding = 'async';
      const src =
        (fileWebp && themeAssetUrl(fileWebp)) || (filePng && themeAssetUrl(filePng)) || '';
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
          mount: loadThemeImage('', 'cc-ps1-mount-sheet-redbike-lined.png'),
          climb: loadThemeImage('cc-ps1-climb-sheet.webp'),
        };
      }
      // Navy / dark-shirt sheets (pick "a")
      if (!state.sheetsNavy) {
        state.sheetsNavy = {
          walk: loadThemeImage('cc-ps1-walk-sheet-navy.webp', 'cc-ps1-walk-sheet-navy.png'),
          idle: loadThemeImage('cc-ps1-idle-navy.webp', 'cc-ps1-idle-navy.png'),
          jump: loadThemeImage('cc-ps1-jump-sheet-navy.webp', 'cc-ps1-jump-sheet-navy.png'),
          mount: loadThemeImage('', 'cc-ps1-mount-sheet-navy-redbike-lined.png'),
          climb: loadThemeImage('cc-ps1-climb-sheet-navy.webp'),
        };
      }
      applyCharSheets();
      preloadWhipSheets();
      if (!state.bikeSprite) state.bikeSprite = loadThemeImage('cc-ps1-bike-lined.webp', 'cc-ps1-bike-lined.png');
      if (!state.bikeDustSheet) {
        state.bikeDustSheet = loadThemeImage('cc-ps1-bike-dust.webp', 'cc-ps1-bike-dust.png');
      }
      if (!state.scorpionSprite) {
        state.scorpionSprite = loadThemeImage('cc-ps1-scorpion.webp', 'cc-ps1-scorpion.png');
      }
      if (!state.barrelSprite) {
        state.barrelSprite = loadThemeImage('', 'cc-ps1-barrel-v2.png');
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
      if (!state.cactusMidSprite) {
        state.cactusMidSprite = loadThemeImage('', 'cc-ps1-cactus-mid.png');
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
      if (!state.desertSky) {
        state.desertSky = loadThemeImage('cc-ps1-desert-sky.webp', 'cc-ps1-desert-sky.png');
      }
      if (!state.desertPyramids) {
        state.desertPyramids = loadThemeImage('cc-ps1-desert-pyramids.webp', 'cc-ps1-desert-pyramids.png');
      }
      if (!state.desertDunes) {
        state.desertDunes = loadThemeImage('cc-ps1-desert-dunes.webp', 'cc-ps1-desert-dunes.png');
      }
      if (!state.jungleBg) {
        state.jungleBg = loadThemeImage('cc-ps1-jungle-bg-tall.webp', 'cc-ps1-jungle-bg-tall.png');
      }
      if (!state.jungleGround) {
        state.jungleGround = loadThemeImage('cc-ps1-jungle-ground.webp', 'cc-ps1-jungle-ground.png');
      }
      if (!state.jungleSpringSheet) {
        state.jungleSpringSheet = loadThemeImage('cc-ps1-jungle-spring.webp', 'cc-ps1-jungle-spring.png');
      }
      if (!state.jungleVineTile) {
        state.jungleVineTile = loadThemeImage('cc-ps1-jungle-vine.webp', 'cc-ps1-jungle-vine.png');
      }
      if (!state.vineClimbWhite) state.vineClimbWhite = loadExactPng('cc-ps1-vine-climb-sheet.png');
      if (!state.vineClimbNavy) state.vineClimbNavy = loadExactPng('cc-ps1-vine-climb-sheet-navy.png');
      if (!state.jungleCliffTile) {
        state.jungleCliffTile = loadThemeImage('cc-ps1-jungle-cliff.webp', 'cc-ps1-jungle-cliff.png');
      }
      if (!state.jungleCliffStack) state.jungleCliffStack = loadExactPng('cc-ps1-jungle-cliff-stack.png');
      if (!state.jungleCliffHardline) state.jungleCliffHardline = loadExactPng('cc-ps1-jungle-cliff-hardline-edge.png');
      if (!state.jungleCliffEdgeLeft) state.jungleCliffEdgeLeft = loadExactPng('cc-ps1-jungle-cliff-edge-left.png');
      if (!state.jungleCliffEdgeRight) state.jungleCliffEdgeRight = loadExactPng('cc-ps1-jungle-cliff-edge-right.png');
      if (!state.jungleCliffCapLeft) state.jungleCliffCapLeft = loadExactPng('cc-ps1-jungle-cliff-cap-left.png');
      if (!state.jungleCliffCapRight) state.jungleCliffCapRight = loadExactPng('cc-ps1-jungle-cliff-cap-right.png');
      if (!state.jungleCliffLedgeTop) state.jungleCliffLedgeTop = loadExactPng('cc-ps1-jungle-cliff-ledge-top.png');
      if (!state.jungleLogA) state.jungleLogA = loadExactPng('cc-ps1-jungle-log-a.png');
      if (!state.jungleLogB) state.jungleLogB = loadExactPng('cc-ps1-jungle-log-b.png');
      if (!state.jungleLogC) state.jungleLogC = loadExactPng('cc-ps1-jungle-log-c.png');
      if (!state.ledgePullupWhite) state.ledgePullupWhite = loadExactPng('cc-ps1-ledge-pullup-sheet.png');
      if (!state.ledgePullupNavy) state.ledgePullupNavy = loadExactPng('cc-ps1-ledge-pullup-sheet-navy.png');
      if (!state.rockSlideWhite) state.rockSlideWhite = loadExactPng('cc-ps1-rock-slide.png');
      if (!state.rockSlideNavy) state.rockSlideNavy = loadExactPng('cc-ps1-rock-slide-navy.png');
      if (!state.rockSlideV2) state.rockSlideV2 = loadExactPng('cc-ps1-rock-slide-v2-sheet.png');
      if (!state.rockSlideV2Navy) state.rockSlideV2Navy = loadExactPng('cc-ps1-rock-slide-v2-sheet-navy.png');
      if (!state.rockSlideV2Stand) state.rockSlideV2Stand = loadExactPng('cc-ps1-rock-slide-v2-standup-sheet.png');
      if (!state.rockSlideV2StandNavy) state.rockSlideV2StandNavy = loadExactPng('cc-ps1-rock-slide-v2-standup-sheet-navy.png');
      if (!state.diveSheet) state.diveSheet = loadExactPng('cc-ps1-dive-sheet.png');
      if (!state.diveNavy) state.diveNavy = loadExactPng('cc-ps1-dive-sheet-navy.png');
      if (!state.swimLoop) state.swimLoop = loadExactPng('cc-ps1-swim-loop-sheet.png');
      if (!state.swimLoopNavy) state.swimLoopNavy = loadExactPng('cc-ps1-swim-loop-sheet-navy.png');
      if (!state.swimEntry) state.swimEntry = loadExactPng('cc-ps1-swim-entry-sheet.png');
      if (!state.swimEntryNavy) state.swimEntryNavy = loadExactPng('cc-ps1-swim-entry-sheet-navy.png');
      [
        'desert-exit3-backwall-seg',
        'desert-exit3-mouth-cap',
        'desert-exit3-mouth-jamb',
        'desert-exit3-roof-seg',
        'desert-exit3-roof-seg-entry',
        'desert-exit3-underfill-tile',
      ].forEach((name) => templeArt(name));
      [
        'int-gold-button2-idle-glow-sheet.png',
        'int-gold-button2-press-sheet.png',
        'int-gold-button2-pressed-idle-sheet.png',
        'int-gold-button2-up.png',
        'int-gold-button2-pressed.png',
      ].forEach((file) => {
        if (!state._goldBtn) state._goldBtn = {};
        if (!state._goldBtn[file]) state._goldBtn[file] = loadExactPng(file);
      });
      if (!state.jungleLedgeRock) {
        state.jungleLedgeRock = loadExactPng('cc-ps1-jungle-ledge-rock.png');
      }
      if (!state.attackSlideWhite) state.attackSlideWhite = loadExactPng('cc-ps1-attack-slide-flat-sheet.png');
      if (!state.attackSlideNavy) state.attackSlideNavy = loadExactPng('cc-ps1-attack-slide-flat-sheet-navy.png');
      if (!state.attackRampWhite) state.attackRampWhite = loadExactPng('cc-ps1-attack-slide-ramp-sheet.png');
      if (!state.attackRampNavy) state.attackRampNavy = loadExactPng('cc-ps1-attack-slide-ramp-sheet-navy.png');
      if (!state.attackStandWhite) state.attackStandWhite = loadExactPng('cc-ps1-attack-slide-standup-sheet.png');
      if (!state.attackStandNavy) state.attackStandNavy = loadExactPng('cc-ps1-attack-slide-standup-sheet-navy.png');
      if (!state.waterSurface) {
        state.waterSurface = loadWaterFrames('cc-ps1-jungle-water-surface-', 6);
        state.waterFill = loadThemeImage('cc-ps1-jungle-water-fill.webp', 'cc-ps1-jungle-water-fill.png');
        state.waterFillBottom = loadThemeImage(
          'cc-ps1-jungle-water-fill-bottom.webp',
          'cc-ps1-jungle-water-fill-bottom.png'
        );
        state.waterShafts = loadWaterFrames('cc-ps1-jungle-water-shafts-', 3);
        state.bubbleSmall = loadThemeImage('cc-ps1-jungle-water-bubble-small.webp', 'cc-ps1-jungle-water-bubble-small.png');
        state.bubbleMedium = loadThemeImage('cc-ps1-jungle-water-bubble-medium.webp', 'cc-ps1-jungle-water-bubble-medium.png');
        state.bubbleLarge = loadThemeImage('cc-ps1-jungle-water-bubble-large.webp', 'cc-ps1-jungle-water-bubble-large.png');
        state.seaweedA = loadWaterFrames('cc-ps1-jungle-seaweed-a-', 4);
        state.seaweedB = loadWaterFrames('cc-ps1-jungle-seaweed-b-', 4);
        state.seaweedC = loadWaterFrames('cc-ps1-jungle-seaweed-c-', 4);
        state.coralBrain = loadThemeImage('cc-ps1-jungle-coral-brain.webp', 'cc-ps1-jungle-coral-brain.png');
        state.coralBranch = loadThemeImage('cc-ps1-jungle-coral-branch.webp', 'cc-ps1-jungle-coral-branch.png');
        state.coralFan = loadThemeImage('cc-ps1-jungle-coral-fan.webp', 'cc-ps1-jungle-coral-fan.png');
        state.coralTube = loadThemeImage('cc-ps1-jungle-coral-tube.webp', 'cc-ps1-jungle-coral-tube.png');
      }
      if (!state.desertGround) {
        state.desertGround = loadThemeImage('cc-ps1-desert-ground.webp', 'cc-ps1-desert-ground.png');
      }
      if (!state.cityPeek) {
        state.cityPeek = loadThemeImage('cc-ps1-city-peek.webp', 'cc-ps1-city-peek.png');
      }
      if (!state.cityStreet1) state.cityStreet1 = loadThemeImage('', 'cc-ps1-city-street-1-ext160.png');
      if (!state.cityStreet2) state.cityStreet2 = loadThemeImage('', 'cc-ps1-city-street-2-ext160.png');
      if (!state.cityStreet3) state.cityStreet3 = loadThemeImage('', 'cc-ps1-city-street-3-ext160-v3.png');
      if (!state.cityTransition) state.cityTransition = loadThemeImage('', 'cc-ps1-city-transition-sewer-v6.png');
      if (!state.cityUnder1) state.cityUnder1 = loadThemeImage('', 'cc-ps1-city-under-1-sewer-v2.png');
      if (!state.cityUnder2) state.cityUnder2 = loadThemeImage('', 'cc-ps1-city-under-2.png');
      if (!state.cityUnder3) state.cityUnder3 = loadThemeImage('', 'cc-ps1-city-under-3-sewer-v2.png');
      if (!state.sewerDoorClosed) {
        state.sewerDoorClosed = loadThemeImage('cc-ps1-sewer-door-closed.webp', 'cc-ps1-sewer-door-closed.png');
      }
      if (!state.sewerDoorOpen) {
        state.sewerDoorOpen = loadThemeImage('cc-ps1-sewer-door-open.webp', 'cc-ps1-sewer-door-open.png');
      }
      if (!state.cityCrateSprite) state.cityCrateSprite = loadThemeImage('', 'cc-ps1-city-crates.png');
      if (!state.cityDumpsterSprite) state.cityDumpsterSprite = loadThemeImage('', 'cc-ps1-city-dumpster.png');
      if (!state.citySkateRampSprite) state.citySkateRampSprite = loadThemeImage('', 'cc-ps1-city-skate-ramp.png');
      if (!state.cityVanSprite) state.cityVanSprite = loadThemeImage('', 'cc-ps1-city-van.png');
      if (!state.cityDogSheet) state.cityDogSheet = loadThemeImage('', 'cc-ps1-city-dog-walk.png');
      if (!state.cityRatSheet) state.cityRatSheet = loadThemeImage('', 'cc-ps1-city-rat-walk.png');
      if (!state.cityHeadbuttSprites) {
        state.cityHeadbuttSprites = {};
        for (const color of CITY_HEADBUTT_ORDER) {
          state.cityHeadbuttSprites[color] = {
            unlit: loadThemeImage('', `cc-ps1-city-headbutting-block-${color}-unlit.png`),
            lit: loadThemeImage('', `cc-ps1-city-headbutting-block-${color}-lit.png`),
          };
        }
      }
      if (!state.sewerBoxSprites) {
        state.sewerBoxSprites = {};
        for (const design of ['cc', 'radiation', 'biohazard', 'skull']) {
          state.sewerBoxSprites[design] = {
            off: loadThemeImage('', `sewer-box-${design}-off.png`),
            on: loadThemeImage('', `sewer-box-${design}-on.png`),
          };
        }
      }
      if (!state.citySkateRide) state.citySkateRide = loadThemeImage('', 'cc-ps1-city-skateboard-ride.png');
      if (!state.cityChocolateSprite) state.cityChocolateSprite = loadThemeImage('', 'cc-ps1-chocolate.png');
      if (!state.jungleBlocks) {
        state.jungleBlocks = {};
        for (const id of JUNGLE_BLOCK_DESIGNS) {
          state.jungleBlocks[id] = {
            unlit: loadThemeImage('', `cc-ps1-jungle-block-${id}-unlit.png`),
            lit: loadThemeImage('', `cc-ps1-jungle-block-${id}-lit.png`),
          };
        }
      }
      if (!state.desertBlocks) {
        state.desertBlocks = {};
        for (const id of DESERT_BLOCK_DESIGNS) {
          state.desertBlocks[id] = {
            unlit: loadThemeImage('', `cc-ps1-desert-block-${id}-unlit.png`),
            lit: loadThemeImage('', `cc-ps1-desert-block-${id}-lit.png`),
          };
        }
      }
      if (!state.citySkateSpin) state.citySkateSpin = loadThemeImage('', 'cc-ps1-city-skateboard-spin.png');
      if (!state.skateSheets) {
        const loadPack = (tone) => ({
          pickup: loadThemeImage('', `cc-ps1-skate-pickup-${tone}.png`),
          coast: loadThemeImage('', `cc-ps1-skate-coast-${tone}.png`),
          push: loadThemeImage('', `cc-ps1-skate-push-${tone}.png`),
          kick: loadThemeImage('', `cc-ps1-skate-kickflip-${tone}.png`),
        });
        state.skateSheets = { navy: loadPack('navy'), white: loadPack('white') };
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
      if (!state.pantherMountSheet) state.pantherMountSheet = loadExactPng('cc-ps1-panther-mount-v2.png');
      if (!state.pantherMountSheetNavy) state.pantherMountSheetNavy = loadExactPng('cc-ps1-panther-mount-navy-v3.png');
      if (!state.pantherWalkSheet) state.pantherWalkSheet = loadExactPng('cc-ps1-panther-walk-v2.png');
      if (!state.pantherWalkSheetNavy) state.pantherWalkSheetNavy = loadExactPng('cc-ps1-panther-walk-navy-v3.png');
      if (!state.pantherJumpSheet) state.pantherJumpSheet = loadExactPng('cc-ps1-panther-jump-v2.png');
      if (!state.pantherJumpSheetNavy) state.pantherJumpSheetNavy = loadExactPng('cc-ps1-panther-jump-navy-v3.png');
      if (!state.swimStroke) {
        state.swimStroke = loadExactPng('cc-ps1-swim-stroke.png', 'cc-ps1-swim-stroke.webp');
      }
      if (!state.swimStrokeNavy) {
        state.swimStrokeNavy = loadExactPng('cc-ps1-swim-stroke-navy.png', 'cc-ps1-swim-stroke-navy.webp');
      }
      if (!state.swimFloat) {
        state.swimFloat = loadExactPng('cc-ps1-swim-float.png', 'cc-ps1-swim-float.webp');
      }
      if (!state.swimFloatNavy) {
        state.swimFloatNavy = loadExactPng('cc-ps1-swim-float-navy.png', 'cc-ps1-swim-float-navy.webp');
      }
      if (!state.pantherStroke) state.pantherStroke = loadExactPng('cc-ps1-panther-stroke-v2.png');
      if (!state.pantherStrokeNavy) state.pantherStrokeNavy = loadExactPng('cc-ps1-panther-stroke-navy-v3.png');
      if (!state.pantherFloat) state.pantherFloat = loadExactPng('cc-ps1-panther-float-v2.png');
      if (!state.pantherFloatNavy) state.pantherFloatNavy = loadExactPng('cc-ps1-panther-float-navy-v3.png');
      if (!state.grindRail) state.grindRail = loadThemeImage('', 'cc-ps1-grind-rail.png');
      if (!state.grindNavy) state.grindNavy = loadThemeImage('', 'cc-ps1-grind-navy.png');
      if (!state.grindWhite) state.grindWhite = loadThemeImage('', 'cc-ps1-grind-white.png');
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

    function beginPantherDismount() {
      if (state.power !== 'panther' || state.mount) return;
      const p = state.player;
      const facing = state.facing || 1;
      const surf = p._standSurfaceY != null && Number.isFinite(p._standSurfaceY) ? p._standSurfaceY : p.y + p.h;
      const foot = bikeFootprintSize();
      const bw = Math.max(118, foot.w || 0);
      const bh = Math.max(56, foot.h || 0);
      state.mount = {
        dir: -1,
        t: 0,
        dur: PANTHER_MOUNT_MS,
        facing,
        bikeX: p.x + Math.floor(p.w / 2) - Math.floor(bw / 2),
        bikeY: surf - bh,
        bikeW: bw,
        bikeH: bh,
        surfaceY: surf,
        kind: 'panther',
        frames: 3,
      };
      state.power = null;
      state.pendingPanther = false;
      state.pantherRemountAt = Date.now() + 600;
      state.pantherGroundShadow = false;
      clearKeys();
      notePowerLoss();
      pushInput('panther_dismount');
      updateHud();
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
      notePowerLoss();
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
      if (state.chocolateGlow) drawChocHalo(atlas, frame * fw, 0, fw, fh, -destW * 0.5, groundY - destH, destW, destH);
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
      return;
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
    // Wider than the standing box, centered on him, feet on the same line.
    function pantherStompBox(p) {
      const w = pantherRideDrawWidth();
      const h = p.h;
      const cx = p.x + p.w * 0.5;
      return { x: cx - w * 0.5, y: p.y, w, h };
    }

    // Walking cap brim is 25px wide in the 120px-tall side sheet, drawn 1:1.
    // The ride cell's cap is 35px wide. Rider and panther are one image, so
    // this scale matches his head and shrinks the panther with him.
    const PANTHER_RIDER_SCALE = 25 / 35;

    function pantherRideDrawWidth() {
      return Math.round(204 * PANTHER_RIDER_SCALE);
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
     * sprite on the panther's back. The cell is scaled so his cap matches the
     * walking sprite. Fallback: riderless panther body only.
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
      ctx.save();
      enableCharSmooth();
      ctx.scale(facing, 1);

      if (sheetOk && fw > 0 && fh > 0) {
        const dw = Math.max(1, Math.round(fw * PANTHER_RIDER_SCALE));
        const dh = Math.max(1, Math.round(fh * PANTHER_RIDER_SCALE));
        const rearX = -dw * 0.28;
        const rearY = groundY;
        if (pitch) {
          ctx.translate(rearX, rearY);
          ctx.rotate(-pitch);
          ctx.translate(-rearX, -rearY);
        }
        state.pantherGroundShadow = false;
        const cell = pantherCellWithoutShadow(atlas, fi, fw, fh);
        if (state.chocolateGlow) drawChocHalo(atlas, fi * fw, 0, fw, fh, -dw * 0.5, groundY - dh, dw, dh);
        ctx.drawImage(cell, 0, 0, fw, fh, -dw * 0.5, groundY - dh, dw, dh);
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

    // The walk and jump cells include a detached dark blob under the paws.
    // Clear that blob. The body, scale, and frame timing stay the same.
    function pantherCellWithoutShadow(atlas, frame, fw, fh) {
      state._pantherClean = state._pantherClean || {};
      const key = String(atlas.src || atlas) + ':' + frame + ':' + fw + 'x' + fh;
      if (state._pantherClean[key]) return state._pantherClean[key];
      const cnv = document.createElement('canvas');
      cnv.width = fw;
      cnv.height = fh;
      const bx = cnv.getContext('2d');
      if (!bx || !bx.getImageData) {
        state._pantherClean[key] = atlas;
        return atlas;
      }
      bx.imageSmoothingEnabled = false;
      bx.drawImage(atlas, frame * fw, 0, fw, fh, 0, 0, fw, fh);
      let data = null;
      try {
        data = bx.getImageData(0, 0, fw, fh);
      } catch (err) {
        data = null;
      }
      if (!data || !data.data || data.data.length < fw * fh * 4) {
        state._pantherClean[key] = cnv;
        return cnv;
      }
      const d = data.data;
      const seen = new Uint8Array(fw * fh);
      const qx = [];
      const qy = [];
      const seedBottom = Math.floor(fh * 0.72);
      for (let y = 0; y < seedBottom; y++) {
        for (let x = 0; x < fw; x++) {
          const i = y * fw + x;
          if (d[i * 4 + 3] <= 20 || seen[i]) continue;
          seen[i] = 1;
          qx.push(x);
          qy.push(y);
          for (let q = 0; q < qx.length; q++) {
            const cx = qx[q];
            const cy = qy[q];
            const next = [cx + 1, cy, cx - 1, cy, cx, cy + 1, cx, cy - 1];
            for (let n = 0; n < next.length; n += 2) {
              const nx = next[n];
              const ny = next[n + 1];
              if (nx < 0 || ny < 0 || nx >= fw || ny >= fh) continue;
              const ni = ny * fw + nx;
              if (seen[ni] || d[ni * 4 + 3] <= 20) continue;
              seen[ni] = 1;
              qx.push(nx);
              qy.push(ny);
            }
          }
          qx.length = 0;
          qy.length = 0;
        }
      }
      for (let x = 0; x < fw; x++) {
        let y = fh - 1;
        while (y >= 0 && d[(y * fw + x) * 4 + 3] <= 20) y -= 1;
        if (y < 0) continue;
        const bot = y;
        while (y >= 0 && d[(y * fw + x) * 4 + 3] > 20) y -= 1;
        const top = y + 1;
        let gap = 0;
        while (y >= 0 && d[(y * fw + x) * 4 + 3] <= 20) {
          gap += 1;
          y -= 1;
        }
        if (gap < 1 || bot - top > 5 || bot < fh - 16) continue;
        const sample = d[(top * fw + x) * 4];
        if (sample > 40) continue;
        for (let yy = top; yy <= bot; yy++) d[(yy * fw + x) * 4 + 3] = 0;
      }
      bx.putImageData(data, 0, 0);
      state._pantherClean[key] = cnv;
      return cnv;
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

    function drawChocHalo(img, sx, sy, sw, sh, dx, dy, dw, dh, alpha) {
      const key = (img.currentSrc || img.src || 'c') + ':' + sx + ':' + sw;
      state._chocHalos = state._chocHalos || {};
      let halo = state._chocHalos[key];
      if (!halo) {
        const c = document.createElement('canvas');
        c.width = dw + 8;
        c.height = dh + 8;
        const g = c.getContext('2d');
        if (!g) return;
        g.imageSmoothingEnabled = false;
        g.drawImage(img, sx, sy, sw, sh, 4, 4, dw, dh);
        const data = g.getImageData(0, 0, c.width, c.height);
        const src = data.data;
        const out = g.createImageData(c.width, c.height);
        const o = out.data;
        for (let y = 0; y < c.height; y++) {
          for (let x = 0; x < c.width; x++) {
            if (src[(y * c.width + x) * 4 + 3] > 40) continue;
            let band = 0;
            for (let k = 1; k <= 3 && !band; k++) {
              for (let dy2 = -k; dy2 <= k && !band; dy2++) {
                for (let dx2 = -k; dx2 <= k; dx2++) {
                  if (Math.max(Math.abs(dx2), Math.abs(dy2)) !== k) continue;
                  const xx = x + dx2;
                  const yy = y + dy2;
                  if (xx < 0 || yy < 0 || xx >= c.width || yy >= c.height) continue;
                  if (src[(yy * c.width + xx) * 4 + 3] > 40) band = k;
                }
              }
            }
            if (!band) continue;
            const i = (y * c.width + x) * 4;
            o[i] = 255;
            o[i + 1] = band === 1 ? 220 : 170;
            o[i + 2] = 70;
            o[i + 3] = band === 1 ? 180 : 90;
          }
        }
        g.putImageData(out, 0, 0);
        halo = c;
        state._chocHalos[key] = c;
      }
      const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 280);
      const fade = alpha == null ? 1 : alpha;
      if (fade <= 0) return;
      ctx.save();
      ctx.globalAlpha = pulse * fade;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(halo, dx - 4, dy - 4);
      ctx.restore();
    }

    function drawWalkSheetFrame(frame, destH, topY) {
      const atlas = state.walkSheet;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 16) return false;
      const fw = Math.floor(atlas.naturalWidth / 8);
      const fh = atlas.naturalHeight;
      const destW = Math.max(40, destH * (fw / fh));
      enableCharSmooth();
      // Feet anchored to the ground pixel. The sole is the last row of the cell.
      const bottom = Math.round(topY + destH);
      const dw = Math.round(destW);
      const dh = Math.round(destH);
      const dx = -Math.round(dw * 0.5);
      if (state.chocolateGlow) drawChocHalo(atlas, frame * fw, 0, fw, fh, dx, bottom - dh, dw, dh);
      ctx.drawImage(atlas, frame * fw, 0, fw, fh, dx, bottom - dh, dw, dh);
      return true;
    }

    /** Standing idle (Mitch side-profile). Same feet baseline as walk. */
    function drawIdleFrame(destH, topY) {
      const img = state.idleSprite;
      if (!img || !img.complete || img.naturalWidth < 8) return drawWalkSheetFrame(0, destH, topY);
      const destW = Math.max(40, destH * (img.naturalWidth / Math.max(1, img.naturalHeight)));
      enableCharSmooth();
      const bottom = Math.round(topY + destH);
      const dw = Math.round(destW);
      const dh = Math.round(destH);
      const dx = -Math.round(dw * 0.5);
      if (state.chocolateGlow) drawChocHalo(img, 0, 0, img.naturalWidth, img.naturalHeight, dx, bottom - dh, dw, dh);
      ctx.drawImage(img, dx, bottom - dh, dw, dh);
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
      const bottom = Math.round(topY + destH);
      const dw = Math.round(destW);
      const dh = Math.round(destH);
      const dx = -Math.round(dw * 0.5);
      if (state.chocolateGlow) drawChocHalo(atlas, fi * fw, 0, fw, fh, dx, bottom - dh, dw, dh);
      ctx.drawImage(atlas, fi * fw, 0, fw, fh, dx, bottom - dh, dw, dh);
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

    function skateRampWindow() {
      return state.power === 'skate' && state._skateRampUntil && Date.now() <= state._skateRampUntil;
    }

    function canCoyoteJump() {
      const window = skateRampWindow() ? 100 : COYOTE_MS;
      return Date.now() - (state.lastGroundedAt || 0) <= window;
    }

    function hasJumpBuffer() {
      return Date.now() < (state.jumpBufferUntil || 0);
    }

    function noteJumpPress() {
      const window = skateRampWindow() ? 120 : JUMP_BUFFER_MS;
      state.jumpBufferUntil = Date.now() + window;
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

    // Oasis view factor on the normal zoom. 0.8 shows more than the old 0.85.
    // It is a scale inside the lock, not a second camera. 1 means the normal view.
    const OASIS_ZOOM = 0.8;
    // Track pixels of the ease back to 1. About 3s at the oasis cruise, done at the jungle.
    const OASIS_ZOOM_BACK = 1800;

    function smoothstep01(u) {
      const t = Math.max(0, Math.min(1, u));
      return t * t * (3 - 2 * t);
    }

    function oasisZoomFactor() {
      if (typeof oasisOn !== 'function' || !oasisOn()) return 1;
      const p = state.player;
      if (!p) return 1;
      const room = state.desertRoom;
      if (room && room.slide && typeof DESERT_INTERIOR !== 'undefined') {
        const lay = DESERT_INTERIOR;
        const slideX = lay.endWall.x - (lay.slideLead || 0);
        const rampEnd = lay.endWall.x + lay.rampRun;
        const u = (p.x - slideX) / Math.max(1, rampEnd - slideX);
        return 1 + (OASIS_ZOOM - 1) * smoothstep01(u);
      }
      if (room) return 1;
      if (typeof oasisTrackX === 'function' && typeof OASIS_JOIN_X === 'number') {
        const xt = oasisTrackX(p.x + p.w * 0.5);
        if (xt >= OASIS_JOIN_X) return 1;
        const start = OASIS_JOIN_X - OASIS_ZOOM_BACK;
        if (xt >= start) {
          const u = (xt - start) / OASIS_ZOOM_BACK;
          return OASIS_ZOOM + (1 - OASIS_ZOOM) * smoothstep01(u);
        }
      }
      if (typeof oasisOwns === 'function' && oasisOwns(p)) return OASIS_ZOOM;
      if (typeof oasisOriginX === 'function' && p.x >= oasisOriginX() - 800) {
        if (!state.jungleOrigin || p.x < state.jungleOrigin) return OASIS_ZOOM;
      }
      return 1;
    }

    function viewZoom() {
      const factor = oasisZoomFactor();
      state._oasisZoom = factor;
      return VIEW_ZOOM * factor;
    }

    function worldViewW() {
      return viewW() / viewZoom();
    }

    function worldViewH() {
      return viewH() / viewZoom();
    }

    // One damper for every camera. tau is seconds. A short tau stays tight
    // on the spring and the vine. The move slows as it arrives, so it does not jerk.
    function easeTau(easePerFrame) {
      const ease = easePerFrame == null ? CAM_LERP : easePerFrame;
      const clamped = Math.min(0.92, Math.max(0.04, ease));
      return (1 / 60) / -Math.log(1 - clamped);
    }

    function dampCamera(current, target, dtMs, tau, settle) {
      const cur = current || 0;
      const dest = target == null ? 0 : target;
      const t = Math.max(0, Number(dtMs) || 0) / 1000;
      const a = 1 - Math.exp(-t / Math.max(0.001, tau || 0.2));
      const next = cur + (dest - cur) * a;
      const eps = settle == null ? 0.2 : settle;
      return Math.abs(dest - next) < eps ? dest : next;
    }

    // Locked camera. His center is 33% from the left. His feet sit on the 80% line.
    // The follow stays sub-pixel. Sprites round to whole pixels at draw time.
    // Clamp only at a true level edge. Dead zones and look-ahead are not part of play.
    const CAM_LOCK_X = 0.33;
    const CAM_LOCK_Y = 0.80;
    const CAM_LOCK_TAU = 0.7;

    function lockScreenX() {
      return Math.round(viewW() * CAM_LOCK_X);
    }

    function lockScreenY() {
      return Math.round(viewH() * CAM_LOCK_Y);
    }

    function lockedCamTarget(p) {
      const zoom = viewZoom() || 1;
      const feet = p.y + p.h;
      let x = p.x + p.w * 0.5 - lockScreenX() / zoom;
      let y = feet - lockScreenY() / zoom;
      if (x < 0) x = 0;
      const maxX = Math.round(camMaxX());
      if (x > maxX) x = maxX;
      if (typeof cityCameraActive === 'function' && cityCameraActive()) y = clampCityCam(y);
      return { x: x, y: y };
    }

    function snapLockedCamera(p) {
      if (!p) return;
      const t = lockedCamTarget(p);
      state.camsX = t.x;
      state.camsY = t.y;
      state._camEase = null;
    }

    function easeLockedCamera(p, dt) {
      if (!p) return;
      const t = lockedCamTarget(p);
      const dtMs = dt == null ? state._camDt || 16.67 : dt;
      state.camsX = dampCamera(state.camsX || 0, t.x, dtMs, CAM_LOCK_TAU, 0.51);
      state.camsY = dampCamera(state.camsY || 0, t.y, dtMs, CAM_LOCK_TAU, 0.51);
      if (state.camsX === t.x && state.camsY === t.y) state._camEase = null;
    }

    function bikeAirborne(p) {
      if (!p) return false;
      if (state.oasisMounted && state.oasisAir) return true;
      if (state.power === 'bike' && !state.mount && !p.onGround && !p.swimming && !p.climbing) return true;
      return false;
    }

    // How far the camera may rise on a bike jump. One sprite height, but the
    // takeoff line stays high enough that the gap and the lower landing stay
    // inside the view. A short landscape view therefore rises less.
    function bikeJumpCamRise(p) {
      const charH = (p && p.h) || STAND_H;
      const view = worldViewH();
      const landingDrop = 48;
      const bottomPad = 20;
      const room = view - landingDrop - bottomPad - view * CAM_LOCK_Y;
      return Math.max(0, Math.min(charH, room));
    }

    // X stays on the 33% lock. Y follows until he is bikeJumpCamRise above the
    // takeoff ground, then holds. Landing eases Y back with a short damper.
    function applyBikeJumpCamera(p, dt) {
      const t = lockedCamTarget(p);
      const air = bikeAirborne(p);
      state.camsX = t.x;
      if (air) {
        if (!state._bikeJumpCam) {
          const feet = state._bikeGroundFeet != null ? state._bikeGroundFeet : p.y + p.h;
          state._bikeJumpCam = { ground: feet };
        }
        const zoom = viewZoom() || 1;
        const holdY = state._bikeJumpCam.ground - bikeJumpCamRise(p) - lockScreenY() / zoom;
        state.camsY = Math.max(t.y, holdY);
        state._bikeJumpRelock = true;
        return;
      }
      state._bikeGroundFeet = p.y + p.h;
      if (state._bikeJumpRelock) {
        state._bikeJumpCam = null;
        const dtMs = dt == null ? state._camDt || 16.67 : dt;
        state.camsY = dampCamera(state.camsY || t.y, t.y, dtMs, 0.18, 0.4);
        if (Math.abs((state.camsY || 0) - t.y) < 0.4) {
          state.camsY = t.y;
          state._bikeJumpRelock = false;
        }
        return;
      }
      state.camsY = t.y;
    }

    // Opening desert, the temple interior before the secret tunnel, and the jungle.
    // The oasis calls the same vertical lock through oasisStageCamera.
    function earlyStageVertical(p) {
      if (!p || state.enteredCity) return false;
      // Jungle runs this same lock: one third from the left, feet on the main
      // ground, rise only after mid-screen, same damper. Water, the spring,
      // Rockledge, and the slide are chosen in applyPlayCamera and never get here.
      if (state.enteredJungle) return true;
      if (state.desertRoom) {
        const room = state.desertRoom;
        if (room.slide) return false;
        if (room.reveal === 'go' || room.reveal === 'hold' || room.reveal === 'back') return false;
        if (room.phase === 'out' || room.phase === 'leave' || room.phase === 'arrive') return false;
        return true;
      }
      if (typeof oasisOwns === 'function' && oasisOwns(p)) return false;
      if (typeof oasisOriginX === 'function' && p.x >= oasisOriginX() - 500) return false;
      if (state.jungleOrigin && p.x >= state.jungleOrigin - 80) return false;
      return true;
    }

    function earlyGroundFeet() {
      if (state.desertRoom && typeof DESERT_INTERIOR !== 'undefined') return DESERT_INTERIOR.floorY;
      // Upper city uses this same rest: the street walkway, not the jungle floor.
      if (state.enteredCity && state.cityOrigin && typeof cityY === 'function' && typeof citySrcX === 'function') {
        const p = state.player;
        const ramp = state.cityRampTopSrc || 7261;
        if (p && citySrcX(p.x + p.w * 0.5) < ramp) return cityY(CITY_WALK_ROW);
      }
      // After the Rockledge stand-up, the floor he is walking is the ground
      // line. Before that flag, this is the desert ground.
      if (state._postSlideCam && state._postSlideFeet != null) return state._postSlideFeet;
      return state.groundY;
    }

    // Rest on the main ground, feet at 80%. Jumps do not move it. A platform
    // only lifts it once his feet cross the screen midpoint, and by at most
    // one sprite height. The damper eases both ways. Whole pixels after the ease.
    function applyEarlyVerticalCamera(p, dt) {
      const t = lockedCamTarget(p);
      const zoom = viewZoom() || 1;
      const view = worldViewH();
      const restY = earlyGroundFeet() - lockScreenY() / zoom;
      const halfY = restY + view * 0.5;
      const feet = p.y + p.h;
      // Latch the post-slide floor only while he is standing on it. A jump
      // keeps the floor he left, so the view does not follow him up.
      if (state._postSlideCam && p.onGround && typeof postSlideFloorFeet === 'function') {
        const floor = postSlideFloorFeet(p);
        if (Math.abs(feet - floor) < 36) state._postSlideFeet = floor;
      }
      const above = feet < halfY ? Math.min(STAND_H, halfY - feet) : 0;
      // The temple stairs ease the view up as he climbs, up to 240px on the
      // terrace, then ease back on the way down. A jump does not add lift.
      if (p.onGround) state._summitLift = desertTempleApproachLift(p);
      const climb = state._summitLift || 0;
      const want = Math.max(above, climb);
      if (p.onGround || want < (state._earlyLift || 0)) state._earlyLift = want;
      const targetY = restY - (state._earlyLift || 0);
      const dtMs = dt == null ? state._camDt || 16.67 : dt;
      // The damper keeps a float so a short move is not eaten by rounding.
      // The published camera is a whole pixel, which is what the frame draws.
      if (state._earlyCamY == null || Math.abs(state._earlyCamY - (state.camsY || 0)) > 2) {
        state._earlyCamY = state.camsY == null ? targetY : state.camsY;
      }
      state._earlyCamY = dampCamera(state._earlyCamY, targetY, dtMs, 0.45, 0.35);
      state.camsX = t.x;
      // Snap the scroll to a whole screen pixel. A fractional zoom would
      // otherwise shimmer while this ease is moving.
      state.camsY = Math.round(state._earlyCamY * zoom) / zoom;
    }

    // The oasis, from the end of the approach into the track, uses the same
    // vertical follow as the opening desert. Jungle and the city do not.
    function oasisStageCamera(p) {
      if (!p || state.desertRoom || state.enteredJungle || state.enteredCity) return false;
      if (typeof oasisOwns === 'function' && oasisOwns(p)) return true;
      if (typeof oasisOriginX !== 'function') return false;
      return p.x >= oasisOriginX() - 500;
    }

    // While his feet are off a surface, the vertical camera stays on the exact
    // value it had when he left the ground. Horizontal follow still runs.
    function holdJumpCamera(p) {
      if (!p || p.onGround || p.swimming || p.climbing || p.wading || p.onLedge) return false;
      const t = lockedCamTarget(p);
      if (state._airCamY == null) {
        state._airCamY = state.camsY;
        state._airFeet = state._standFeet != null ? state._standFeet : p.y + p.h;
      }
      state.camsX = t.x;
      state.camsY = state._airCamY;
      state._earlyCamY = state._airCamY;
      return true;
    }

    // Landing back on the same ground keeps the exact camera from takeoff.
    // A different surface is allowed to ease once his feet are on it.
    function releaseJumpHold(p) {
      const back = state._airCamY;
      const feet0 = state._airFeet;
      state._airCamY = null;
      if (!p || !p.onGround || back == null || feet0 == null) return;
      if (Math.abs(p.y + p.h - feet0) < 6) {
        // The city eases back onto the street lock. A snap here is the jerk
        // just before the sewer ramp.
        if (state.enteredCity && !state.desertRoom) {
          state._earlyCamY = state.camsY;
          return;
        }
        state.camsY = back;
        state._earlyCamY = back;
      }
    }

    function rememberStand(p) {
      if (p && p.onGround) state._standFeet = p.y + p.h;
    }

    // Photo 1's flat is where the hills before the waterfall jump begin.
    // From there until that jump lands, the riding surface eases to 1.5
    // character heights above the bottom of the view. The waterfall jump
    // then eases one more character above the lip, unless that would put
    // the bike through the top of the screen.
    function oasisHillCamActive(p) {
      if (!p || !state.oasisMounted || state._oasisHillCamDone) return false;
      if (typeof oasisTrackX !== 'function' || typeof oasisHeight !== 'function') return false;
      const xt = oasisTrackX(p.x + p.w * 0.5);
      if (xt < 6800) return false;
      if (state._oasisHillCamAir && !state.oasisAir && xt >= 10850) {
        state._oasisHillCamDone = true;
        return false;
      }
      return xt < 11680;
    }

    function applyOasisHillCamera(p, dt) {
      const xt = oasisTrackX(p.x + p.w * 0.5);
      const here = oasisHeight(xt);
      // Keep the highest ramp point he has reached, including the frame he leaves it.
      if (xt >= 10000 && xt <= 10316 && here != null) {
        if (state._oasisJump3Lip == null || here > state._oasisJump3Lip) state._oasisJump3Lip = here;
      }
      if (state.oasisAir && state._oasisJump3Lip != null && xt >= 10000) state._oasisHillCamAir = true;
      const jumpLift = state._oasisHillCamAir ? STAND_H : 0;
      const baseH = state._oasisHillCamAir && state._oasisJump3Lip != null ? state._oasisJump3Lip : here != null ? here : state.oasisH || 0;
      const surfaceY = oasisGroundY() - baseH;
      const view = worldViewH();
      const targetY = surfaceY - (view - STAND_H * 1.5) - jumpLift;
      const dtMs = dt == null ? state._camDt || 16.67 : dt;
      if (state._oasisHillCamY == null) state._oasisHillCamY = state.camsY == null ? targetY : state.camsY;
      state._oasisHillCamY = dampCamera(state._oasisHillCamY, targetY, dtMs, 0.45, 0.35);
      let y = state._oasisHillCamY;
      // Ride art peaks about 150px above the wheels. Keep that inside the view.
      const spriteTop = p.y + p.h - 156;
      const limit = spriteTop - 8;
      if (y > limit) {
        y = limit;
        state._oasisHillCamY = y;
      }
      const t = lockedCamTarget(p);
      const zoom = viewZoom() || 1;
      state.camsX = t.x;
      state.camsY = Math.round(y * zoom) / zoom;
      state._earlyCamY = state.camsY;
      state._airCamY = null;
    }

    // Peak lip is local 11080. The bottom flat starts at 12648.
    // While he is on the way down, his feet sit higher in the frame so the
    // steps ahead stay visible. The 80% lock eases back once he is on that flat.
    function jungleDescentZone(p) {
      if (!p || typeof JUNGLE_V2 === 'undefined' || !JUNGLE_V2) return false;
      if (state.desertRoom || state.enteredCity) return false;
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      if (lx < 11080 || lx > 12820) {
        state._descentCamY = null;
        return false;
      }
      if (p.onGround && typeof jungleV2FloorH === 'function' && jungleV2FloorH(lx) === 0 && lx >= 12648) {
        state._descentCamY = null;
        return false;
      }
      return true;
    }

    function applyJungleDescentCamera(p, dt) {
      const t = lockedCamTarget(p);
      const zoom = viewZoom() || 1;
      const view = worldViewH();
      const feet = p.y + p.h;
      const targetY = feet - (view * 0.46) / zoom;
      const dtMs = dt == null ? state._camDt || 16.67 : dt;
      if (state._descentCamY == null) state._descentCamY = state.camsY == null ? targetY : state.camsY;
      state._descentCamY = dampCamera(state._descentCamY, targetY, dtMs, 0.42, 0.35);
      state.camsX = t.x;
      state.camsY = Math.round(state._descentCamY * zoom) / zoom;
      state._earlyCamY = state.camsY;
      state._airCamY = null;
      state._earlyLift = 0;
    }

    // Upper city, before the sewer ramp: the opening-desert camera.
    function cityBeforeRamp(p) {
      if (!p || !state.enteredCity || !state.cityOrigin || typeof citySrcX !== 'function') return false;
      return citySrcX(p.x + p.w * 0.5) < (state.cityRampTopSrc || 7261);
    }

    // World px from the top of the view down to his standing feet in the sewer.
    // Leaves one character height of floor and dirt under those feet.
    function sewerFeetGap() {
      const zoom = viewZoom() || 1;
      return (viewH() - STAND_H * zoom) / zoom;
    }

    // From the ramp down through the sewer. Jumps from a floor hold the camera.
    // The slide tracks his feet one-for-one, and the framing line eases onto the
    // sewer gap so the bottom of the drop does not snap. X stays on the lock.
    function applyCityTunnelCamera(p, dt) {
      const lock = lockedCamTarget(p);
      const dtMs = dt == null ? state._camDt || 16.67 : dt;
      const zoom = viewZoom() || 1;
      state.camsX = lock.x;
      if (state.cityOrigin && state.cityPxWidth && typeof cityScale === 'function') {
        const maxX = state.cityOrigin + state.cityPxWidth * cityScale() - worldViewW() - 1 / zoom;
        if (state.camsX > maxX) state.camsX = maxX;
      }
      const sliding = !!state.citySlide;
      if (!sliding && !p.onGround) {
        state._earlyCamY = state.camsY;
        state._airCamY = null;
        return;
      }
      const feet = p.y + p.h;
      const wantGap = sewerFeetGap();
      if (sliding) {
        if (state._sewerGap == null) {
          const cam = state._cityCamY != null ? state._cityCamY : state.camsY;
          state._sewerGap = cam == null ? wantGap : feet - cam;
        }
        state._sewerGap = dampCamera(state._sewerGap, wantGap, dtMs, 0.16, 0.3);
        state._cityCamY = feet - state._sewerGap;
      } else {
        state._sewerGap = null;
        const aim = feet - wantGap;
        if (state._cityCamY == null) state._cityCamY = state.camsY == null ? aim : state.camsY;
        state._cityCamY = dampCamera(state._cityCamY, aim, dtMs, 0.4, 0.3);
      }
      if (typeof clampCityCam === 'function') state._cityCamY = clampCityCam(state._cityCamY);
      let y = Math.round(state._cityCamY * zoom) / zoom;
      if (typeof clampCityCam === 'function') y = clampCityCam(y);
      state.camsY = y;
      state._earlyCamY = state.camsY;
      state._airCamY = null;
    }

    // Yellow skate ramp onto the van. X stays on the lock. The air hold is low
    // enough that his head sits just inside the top of the screen at the peak,
    // so the van and the ground stay in view under him. Holds through the air,
    // then the street camera eases back on the landing. Only the city street.
    function applyCityYellowRampCamera(p, dt) {
      if (!cityBeforeRamp(p) || typeof citySrcX !== 'function' || typeof citySkateSurfaceRow !== 'function') return false;
      const src = citySrcX(p.x + p.w * 0.5);
      const onRamp = !!(p.onGround && citySkateSurfaceRow(src) != null);
      const cam = state._citySkateCam;
      if (onRamp) {
        const feet = p.y + p.h;
        const lip = cam && cam.phase === 'climb' && cam.lip < feet ? cam.lip : feet;
        const t = lockedCamTarget(p);
        const zoom = viewZoom() || 1;
        // Stay on the street lock while the board is on the ramp. The ease
        // starts only once he leaves the lip, so the climb height does not move.
        state._citySkateY = t.y;
        state._citySkateCam = { phase: 'climb', lip: lip, from: null, t: 0 };
        state.camsX = t.x;
        state.camsY = Math.round(t.y * zoom) / zoom;
        state._earlyCamY = t.y;
        state._airCamY = null;
        return true;
      }
      if (cam && cam.phase !== 'land' && !p.onGround) {
        const zoom = viewZoom() || 1;
        const dtMs = dt == null ? state._camDt || 16.67 : dt;
        const t = lockedCamTarget(p);
        // Same peak as before: head about 10 CSS px under the top of the view.
        // The climb lock sits above that hold, so the move eases downward.
        // Do not clamp a value that is still above the hold or the first
        // air frame snaps the whole way.
        const margin = 10 / zoom;
        const holdY = cam.lip - 290 - STAND_H - margin;
        if (cam.from == null) {
          cam.from = state._citySkateY != null ? state._citySkateY : state.camsY || holdY;
          cam.t = 0;
        }
        cam.t += dtMs;
        const u = Math.max(0, Math.min(1, cam.t / 320));
        const e = u * u * (3 - 2 * u);
        let next = cam.from + (holdY - cam.from) * e;
        // Past the apex the same damper that settles the landing is already
        // moving, so touchdown does not start the camera from a stop.
        if (cam.t >= 320 && p.vy > 1.5) {
          const restNow = typeof cityY === 'function' ? cityY(CITY_WALK_ROW) : p.y + p.h;
          const aimNow = restNow - lockScreenY() / zoom;
          next = dampCamera(state._citySkateY != null ? state._citySkateY : next, aimNow, dtMs, 0.9, 0.3);
        }
        state._citySkateY = next;
        state._citySkateCam = { phase: 'air', lip: cam.lip, from: cam.from, t: cam.t };
        state.camsX = t.x;
        state.camsY = next;
        state._earlyCamY = next;
        state._airCamY = null;
        return true;
      }
      if (cam && cam.phase === 'air') {
        state._citySkateCam = { phase: 'land', y: state._citySkateY != null ? state._citySkateY : state.camsY };
        cam.phase = 'land';
      }
      if (state._citySkateCam && state._citySkateCam.phase === 'land' && p.onGround) {
        const zoom = viewZoom() || 1;
        const dtMs = dt == null ? state._camDt || 16.67 : dt;
        const feet = p.y + p.h;
        const rest = typeof cityY === 'function' ? cityY(CITY_WALK_ROW) : feet;
        const restY = rest - lockScreenY() / zoom;
        const half = restY + worldViewH() * 0.5;
        const above = feet < half ? Math.min(STAND_H, half - feet) : 0;
        const aim = restY - above;
        const y0 = state._citySkateCam.y == null ? state.camsY || aim : state._citySkateCam.y;
        const y = dampCamera(y0, aim, dtMs, 0.9, 0.3);
        state._citySkateCam = { phase: 'land', y: y };
        state._citySkateY = y;
        state._earlyCamY = y;
        const t = lockedCamTarget(p);
        state.camsX = t.x;
        state.camsY = Math.round(y * zoom) / zoom;
        state._airCamY = null;
        if (Math.abs(y - aim) < 0.5) state._citySkateCam = null;
        return true;
      }
      if (cam) {
        state._citySkateCam = null;
        state._citySkateY = null;
        state._earlyCamY = state.camsY;
        state._airCamY = null;
      }
      return false;
    }

    function applyLockedCamera(p, dt) {
      if (!p) return;
      if (jungleDescentZone(p)) {
        applyJungleDescentCamera(p, dt);
        return;
      }
      if (state.enteredCity && state.cityOrigin && !cityBeforeRamp(p)) {
        applyCityTunnelCamera(p, dt);
        return;
      }
      if (cityBeforeRamp(p)) {
        state._cityCamY = null;
        if (applyCityYellowRampCamera(p, dt)) return;
      }
      if (oasisHillCamActive(p)) {
        applyOasisHillCamera(p, dt);
        return;
      }
      if (holdJumpCamera(p)) return;
      if (earlyStageVertical(p) || oasisStageCamera(p) || cityBeforeRamp(p)) {
        applyEarlyVerticalCamera(p, dt);
        releaseJumpHold(p);
        rememberStand(p);
        return;
      }
      state._earlyCamY = null;
      if (bikeAirborne(p) || state._bikeJumpRelock) {
        applyBikeJumpCamera(p, dt);
        return;
      }
      if ((state.oasisMounted && !state.oasisAir) || (state.power === 'bike' && p.onGround)) {
        state._bikeGroundFeet = p.y + p.h;
      }
      // A moving bike outruns the return ease and rides off the screen.
      if (state.oasisMounted || state.power === 'bike') state._camEase = null;
      if (state._camEase) easeLockedCamera(p, dt);
      else snapLockedCamera(p);
      releaseJumpHold(p);
      rememberStand(p);
    }

    function snapGroundCamera(p) {
      snapLockedCamera(p);
    }

    function onBikeCamera(p) {
      if (!p) return false;
      if (state.power === 'bike' || state.oasisMounted) return true;
      return !!(state.mount && state.mount.kind !== 'panther');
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
      if (state.cityCut) end = Math.max(end, state.cityCut + worldViewW());
      if (state.cityOrigin && state.cityPxWidth) {
        end = Math.max(end, state.cityOrigin + state.cityPxWidth * cityScale() + 160);
      }
      return end;
    }

    function camMaxX() {
      return Math.max(0, worldLen() - worldViewW());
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
      let speed;
      if (state.power === 'bike' || state.power === 'panther') speed = BIKE_SPEED;
      else if (state.power === 'skate') speed = SKATE_SPEED;
      else speed = isRunningMove() ? RUN_SPEED : WALK_SPEED;
      return speed * cityBodyK();
    }

    function jumpNow() {
      let jump;
      if (state.power === 'bike' || state.power === 'panther') jump = BIKE_JUMP;
      else if (state.power === 'skate') jump = SKATE_JUMP;
      else jump = JUMP;
      return jump * cityBodyK();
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

    // Open ground between the rock just left of the first mountain and that mountain.
    function desertRockMountainGap(solids) {
      const mountains = (solids || []).filter((s) => s.kind === 'mesa' && s.tier === 0);
      if (!mountains.length) return null;
      const mountain = mountains.reduce((a, b) => (a.x <= b.x ? a : b));
      const rocks = (solids || []).filter((s) => s.kind === 'rock' && s.x + s.w <= mountain.x);
      if (!rocks.length) return null;
      const rock = rocks.reduce((a, b) => (a.x + a.w >= b.x + b.w ? a : b));
      return {
        left: rock.x + rock.w,
        right: mountain.x,
        rockX: rock.x,
        rockRight: rock.x + rock.w,
        mountainX: mountain.x,
        mountainW: mountain.w,
      };
    }

    // Each desert cloud group becomes one row of headbutt blocks.
    function packDesertBlockRows(boxes, solids, groundY) {
      const clouds = boxes.filter((b) => b && b.kind === 'cloud');
      clouds.sort((a, b) => a.x - b.x || a.y - b.y);
      const clusters = [];
      for (const c of clouds) {
        const prev = clusters[clusters.length - 1];
        const gap = prev ? c.x - prev.right : 9999;
        if (prev && Math.abs(c.y - prev.y) < 8 && gap < 48) {
          prev.items.push(c);
          prev.right = c.x + c.w;
        } else clusters.push({ right: c.x + c.w, items: [c] });
      }
      const props = (solids || []).filter((s) => s.kind === 'barrel' || s.kind === 'rock');
      const firstMesa = (solids || []).filter((s) => s.kind === 'mesa' && s.tier === 0).reduce((a, b) => {
        if (!a || a.x < b.x) return a || b;
        return b;
      }, null);
      const under = Math.round((CITY_HEADBUTT_CLEAR * STAND_H) / 134);
      const bottom = groundY - under;
      const gap = DESERT_BLOCK_GAP;
      let designI = 0;
      let rowN = 0;
      const made = [];
      let shortLeft = null;
      let cliffPower = null;
      state._desertBlockRows = [];
      for (const cl of clusters) {
        const oldLeft = cl.items[0].x;
        const oldRight = cl.items[cl.items.length - 1].x + cl.items[cl.items.length - 1].w;
        const oldCenter = (oldLeft + oldRight) * 0.5;
        let left = null;
        let right = null;
        for (const s of props) {
          const mid = s.x + s.w * 0.5;
          if (mid < oldCenter && (!left || s.x + s.w > left.x + left.w)) left = s;
          if (mid > oldCenter && (!right || s.x < right.x)) right = s;
        }
        const center = left && right ? (left.x + left.w + right.x) / 2 : oldCenter;
        const rowId = 'd' + rowN;
        const shortRow = rowN === 1 ? desertRockMountainGap(solids) : null;
        rowN += 1;
        const designs = [];
        const count = shortRow ? 3 : 5;
        if (shortRow) {
          designs.push('stars', 'slashes', 'bullets');
        } else {
          for (let i = 0; i < count; i++) {
            designs.push(DESERT_BLOCK_DESIGNS[designI % DESERT_BLOCK_DESIGNS.length]);
            designI += 1;
          }
        }
        const widths = designs.map((id) => DESERT_BLOCK_W[id]);
        const rowW = widths.reduce((sum, w) => sum + w, 0) + gap * (count - 1);
        const spanMid = shortRow ? (shortRow.left + shortRow.right) / 2 : center;
        let x = Math.round(spanMid - rowW * 0.5);
        const reward = cl.items.find((it) => it.power);
        const rowLeft = x;
        const rowBlocks = [];
        for (let i = 0; i < count; i++) {
          const w = widths[i];
          rowBlocks.push({
            x,
            y: bottom - DESERT_BLOCK_H,
            w,
            h: DESERT_BLOCK_H,
            hit: false,
            lit: false,
            bounce: 0,
            platform: false,
            kind: 'desert-block',
            design: designs[i],
            rowId,
            power: shortRow ? (i === 1 ? 'chocolate' : null) : reward && i === 2 ? reward.power : null,
            bobPhase: 0,
            bobAmp: 0,
          });
          x += w + gap;
        }
        const rowRight = x - gap;
        const onCliff =
          !shortRow &&
          firstMesa &&
          rowLeft < firstMesa.x + firstMesa.w &&
          rowRight > firstMesa.x;
        if (onCliff) {
          const carried = rowBlocks.find((b) => b.power);
          if (carried && carried.power && !cliffPower) cliffPower = carried.power;
          state._desertBlockRows.push({
            left: rowLeft,
            right: rowRight,
            center: Math.round(spanMid),
            power: carried ? carried.power : null,
            count,
            dropped: 'cliff',
          });
          continue;
        }
        if (shortRow) shortLeft = rowLeft;
        rowBlocks.forEach((b) => made.push(b));
        if (shortRow) {
          state._desertAmmoGap = {
            rockX: shortRow.rockX,
            rockRight: shortRow.rockRight,
            mountainX: shortRow.mountainX,
            mountainRight: shortRow.mountainX + shortRow.mountainW,
            gapLeft: shortRow.left,
            gapRight: shortRow.right,
          };
        }
        state._desertBlockRows.push({
          left: rowLeft,
          right: rowRight,
          center: Math.round(spanMid),
          power: shortRow ? 'chocolate' : reward ? reward.power : null,
          count,
          bracket: left && right,
        });
      }
      if (shortLeft != null) {
        const tealW = DESERT_BLOCK_W.cactus;
        made.push({
          x: shortLeft - DESERT_BLOCK_GAP - tealW,
          y: bottom - DESERT_BLOCK_H,
          w: tealW,
          h: DESERT_BLOCK_H,
          hit: false,
          lit: false,
          bounce: 0,
          platform: false,
          kind: 'desert-block',
          design: 'cactus',
          rowId: 'd1-teal',
          power: cliffPower,
          bobPhase: 0,
          bobAmp: 0,
        });
      }
      for (let i = boxes.length - 1; i >= 0; i--) {
        if (boxes[i].kind === 'cloud') boxes.splice(i, 1);
      }
      // Two cloud groups between the same barrels were landing on one spot.
      // Keep one block and move the prize onto it.
      const kept = [];
      for (const b of made) {
        const under = kept.find(
          (k) => Math.abs(k.y - b.y) < 4 && k.x < b.x + b.w - 8 && b.x < k.x + k.w - 8
        );
        if (under) {
          if (b.power && !under.power) under.power = b.power;
          continue;
        }
        kept.push(b);
      }
      kept.forEach((b) => boxes.push(b));
    }

    function buildDesertLevel() {
      if (DESERT_LAYOUT === 'v2') {
        buildDesertTempleV2();
        return;
      }
      const L = LEVELS[0];
      const g = state.groundY;
      const solids = [];
      const scorpions = [];
      const props = [];
      const midgroundCacti = [];
      const boxes = [];
      const markers = [];
      const rnd = makeDesertRng(DESERT_SEED);
      const mesaZones = [];
      const climbs = [];
      const pushMidgroundCactus = (worldX, variant) => {
        midgroundCacti.push({
          x: worldX,
          w: CACTUS_MID_DRAW_W,
          h: CACTUS_MID_DRAW_H,
          variant: variant || 0,
        });
      };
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
            collected: !!state.tokenGot,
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
      pushMidgroundCactus(1520, 0);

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
          pushMidgroundCactus(x - Math.floor(CACTUS_W * 0.55) - 24, n % 3);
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
      state.midgroundCacti = midgroundCacti.filter(endsByCut);
      state.hazards = [];
      state.overheads = [];
      state.climbs = climbs;
      state.boxes = boxes.filter(endsByCut);
      packDesertBlockRows(state.boxes, state.solids, g);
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
    // Desert temple v2. Spec y 704 is the game ground line.
    // Interior x positions live only in this table. Shift a feature by editing its x.
    const DESERT_INTERIOR = {
      floorY: 537,
      // Underside of the ceiling. Clear height is floorY - ceiling.
      ceiling: -6,
      roomW: 5160,
      spawnX: 60,
      handoffX: 7494,
      slideLead: 40,
      rampRun: 1701,
      runY: 1509,
      rampSegs: 9,
      stopX: 6885,
      footX: 6861,
      walls: 'abcacbacb',
      door: { x: 9, y: 381, w: 69, h: 156 },
      blocks: [
        { id: 'plus63', x: 4020, w: 99, rise: 63, art: 'desert-int-block-plus63' },
        { id: 'plus87', x: 4740, w: 120, rise: 87, art: 'desert-int-block-plus87' },
      ],
      pits: [
        { x: 480, w: 147 },
        { x: 1650, w: 147 },
        { x: 2520, w: 147 },
        { x: 4440, w: 147 },
      ],
      stepUp: { x: 2940, w: 90, rise: 39, art: 'desert-int-step-up' },
      dais: { x: 3030, w: 570, rise: 81, cap: 12 },
      stepDown: { x: 3600, w: 90, rise: 39, art: 'desert-int-step-down' },
      sarcophagus: { x: 3180, y: 294, w: 270, h: 162 },
      drifts: [
        { x: 60, size: 'l', w: 111, h: 15 },
        { x: 1110, size: 'm', w: 75, h: 12 },
        { x: 3910, size: 'l', w: 111, h: 15 },
        { x: 4660, size: 'm', w: 75, h: 12 },
        { x: 4860, size: 's', w: 45, h: 9 },
      ],
      treasure: [
        { id: 'a', x: 3060, y: 378, w: 105, h: 78 },
        { id: 'b', x: 3465, y: 378, w: 105, h: 78 },
        { id: 'c', x: 2865, y: 495, w: 72, h: 42 },
      ],
      missing: [
        { x: 390, y: 387 },
        { x: 1170, y: 222 },
        { x: 3990, y: 453 },
        { x: 4770, y: 288 },
      ],
      pillars: [300, 990, 2775, 3840, 4290, 4965],
      torches: [645, 1254, 3045, 3585, 4065, 4635],
      braziers: [2700, 3780],
      goldGlow: { x: 3110, y: 170, w: 411, h: 411 },
      endWall: { x: 5160, w: 132, h: 537, capY: -525 },
      // x0 and x1 are the body ends. Centre of the 96 px snake moves 1005..1165.
      // { kind, x0, x1, y, w, h, speed, art }
      patrols: [],
    };

    function interiorBlock(id) {
      return DESERT_INTERIOR.blocks.find((b) => b.id === id);
    }

    function interiorTop(row) {
      return DESERT_INTERIOR.floorY - row.rise;
    }

    const TEMPLE_FADE_MS = 320;

    // local x0, x1, and how far that tread sits above the desert floor.
    const TEMPLE_STAIRS = [
      [-1860, -1710, 81],
      [-1710, -1560, 162],
      [-1560, -1020, 243],
      [424, 616, 81],
      [616, 808, 162],
      [808, 1000, 243],
      [1000, 1800, 324],
      [1800, 1992, 243],
      [1992, 2184, 162],
      [2184, 2376, 81],
    ];
    const TEMPLE_APPROACH_LIFT = 240;

    // How far the camera rises while he is standing on a temple stair.
    // The top terrace asks for 240px, about twice the old one-character cap,
    // and the lower treads take a share of that so the rise starts on the way up.
    function desertTempleApproachLift(p) {
      if (!p || state.desertRoom || typeof DESERT_V2_ORIGIN_X === 'undefined') return 0;
      const local = p.x + p.w * 0.5 - DESERT_V2_ORIGIN_X;
      const feet = p.y + p.h;
      let rise = 0;
      for (let i = 0; i < TEMPLE_STAIRS.length; i++) {
        const s = TEMPLE_STAIRS[i];
        if (local < s[0] || local > s[1]) continue;
        if (Math.abs(feet - (state.groundY - s[2])) < 20) rise = s[2];
      }
      if (rise <= 0) return 0;
      let lift = TEMPLE_APPROACH_LIFT * (rise / 324);
      const zoom = viewZoom() || 1;
      const view = worldViewH();
      const restGap = feet - (state.groundY - lockScreenY() / zoom);
      const maxLift = Math.max(0, view * 0.88 - restGap);
      if (lift > maxLift) lift = maxLift;
      return lift;
    }

    function desertV2X(localX) {
      return DESERT_V2_ORIGIN_X + localX;
    }

    function desertV2Y(specY) {
      return state.groundY + (specY - 704);
    }

    function templeArt(name) {
      state._templeArt = state._templeArt || {};
      const file = 'cc-ps1-' + name + '.png';
      if (!state._templeArt[file]) state._templeArt[file] = loadExactPng(file);
      return state._templeArt[file];
    }

    function templeReady(img) {
      return !!(img && img.complete && img.naturalWidth > 2);
    }

    function drawTemplePillar(cx) {
      const L = DESERT_INTERIOR;
      const img = templeArt('desert-int-pillar');
      const ready = templeReady(img);
      const w = ready ? img.naturalWidth : 69;
      const h = ready ? img.naturalHeight : 537;
      const cam = state.camsX || 0;
      const left = Math.round(cx - Math.floor(w / 2) - cam);
      const bottom = L.floorY;
      ctx.imageSmoothingEnabled = false;
      if (!ready) {
        ctx.fillStyle = '#5c4a3a';
        ctx.fillRect(left, L.ceiling, w, bottom - L.ceiling);
        return;
      }
      const top = bottom - h;
      ctx.drawImage(img, left, top, w, h);
      const shaftSrc = Math.floor(h * 0.22);
      const shaftH = Math.max(8, Math.floor(h * 0.56));
      let y = top;
      while (y > L.ceiling + 0.5) {
        const rows = Math.min(shaftH, y - L.ceiling);
        ctx.drawImage(img, 0, shaftSrc, w, rows, left, Math.round(y - rows), w, rows);
        y -= rows;
      }
    }

    function drawInteriorWalls() {
      const L = DESERT_INTERIOR;
      const cam = state.camsX || 0;
      const ids = String(L.walls || 'abcacbacb').split('');
      ids.forEach((id, i) => {
        const img = templeArt('desert-int-wall-tile-' + id);
        const tw = templeReady(img) ? img.naturalWidth : 624;
        const th = templeReady(img) ? img.naturalHeight : 384;
        const x = i * tw;
        if (x >= L.endWall.x) return;
        const drawW = Math.min(tw, L.endWall.x - x);
        let y = L.ceiling;
        while (y < L.floorY - 0.5) {
          const rows = Math.min(th, L.floorY - y);
          if (templeReady(img)) {
            ctx.drawImage(img, 0, 0, drawW, rows, Math.round(x - cam), Math.round(y), drawW, rows);
          } else {
            ctx.fillStyle = '#6a5470';
            ctx.fillRect(Math.round(x - cam), Math.round(y), drawW, rows);
          }
          y += rows;
        }
      });
      const strip = templeArt('desert-int-ceiling-strip');
      const sh = templeReady(strip) ? strip.naturalHeight : 153;
      const sw = templeReady(strip) ? strip.naturalWidth : 624;
      const sy = L.ceiling - sh;
      for (let x = 0; x < L.endWall.x; x += sw) {
        const cols = Math.min(sw, L.endWall.x - x);
        if (templeReady(strip)) {
          ctx.drawImage(strip, 0, 0, cols, sh, Math.round(x - cam), Math.round(sy), cols, sh);
        } else {
          ctx.fillStyle = '#4a3828';
          ctx.fillRect(Math.round(x - cam), Math.round(sy), cols, sh);
        }
      }
    }

    function drawInteriorEntryWall() {
      const L = DESERT_INTERIOR;
      const cam = state.camsX || 0;
      const img = templeArt('desert-int-wall-tile-c');
      const w = 48;
      const top = L.ceiling;
      const bottom = L.floorY;
      ctx.imageSmoothingEnabled = false;
      if (templeReady(img)) {
        const th = img.naturalHeight;
        const sw = Math.min(w, img.naturalWidth);
        let y = top;
        while (y < bottom - 0.5) {
          const rows = Math.min(th, bottom - y);
          ctx.drawImage(img, 0, 0, sw, rows, Math.round(-cam), Math.round(y), sw, rows);
          y += rows;
        }
      } else {
        ctx.fillStyle = '#3a2a24';
        ctx.fillRect(Math.round(-cam), top, w, bottom - top);
      }
      const cap = templeArt('desert-int-temple-end-cap');
      if (!templeReady(cap)) return;
      const cw = Math.min(cap.naturalWidth, 21);
      const ch = cap.naturalHeight;
      let y = top;
      while (y < bottom - 0.5) {
        const rows = Math.min(ch, bottom - y);
        ctx.drawImage(cap, 0, 0, cw, rows, Math.round(w - cw - cam), Math.round(y), cw, rows);
        y += rows;
      }
    }

    function drawTemple(name, x, y, w, h, color) {
      const img = templeArt(name);
      const sx = Math.round(x - (state.camsX || 0));
      const sy = Math.round(y);
      ctx.imageSmoothingEnabled = false;
      if (templeReady(img)) {
        ctx.drawImage(img, sx, sy, w || img.naturalWidth, h || img.naturalHeight);
        return;
      }
      const dw = w || 16;
      const dh = h || 16;
      ctx.fillStyle = color || '#8a6244';
      ctx.fillRect(sx, sy, dw, dh);
      ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
      ctx.fillRect(sx, sy, dw, Math.max(2, Math.min(4, dh * 0.18)));
      ctx.fillStyle = 'rgba(40, 24, 16, 0.35)';
      for (let row = 6; row < dh; row += 8) ctx.fillRect(sx, sy + row, dw, 1);
    }

    function drawTempleSheet(name, x, y, frames, fw, fh, fps, phase, additive) {
      const img = templeArt(name);
      const fi = Math.floor(Date.now() / (1000 / fps) + (phase || 0)) % frames;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (additive) ctx.globalCompositeOperation = 'lighter';
      const sx = Math.round(x - (state.camsX || 0));
      if (templeReady(img)) {
        const sw = Math.floor(img.naturalWidth / frames) || fw;
        const sh = img.naturalHeight || fh;
        ctx.drawImage(img, fi * sw, 0, sw, sh, sx, Math.round(y), fw, fh);
      } else if (!additive) {
        ctx.fillStyle = '#e6c36a';
        ctx.fillRect(sx, Math.round(y), fw, fh);
      }
      ctx.restore();
    }

    function addTempleStep(solids, localX0, localX1, topSpec) {
      const top = desertV2Y(topSpec);
      const h = Math.max(8, state.groundY - top);
      solids.push({
        x: desertV2X(localX0),
        y: top,
        w: localX1 - localX0,
        h: h,
        kind: 'temple-step',
        oneWay: false,
      });
    }

    function buildDesertTempleV2() {
      const g = state.groundY;
      const solids = [];
      addTempleStep(solids, -1860, -1710, 623);
      addTempleStep(solids, -1710, -1560, 542);
      addTempleStep(solids, -1560, -1020, 461);
      addTempleStep(solids, 424, 616, 623);
      addTempleStep(solids, 616, 808, 542);
      addTempleStep(solids, 808, 1000, 461);
      addTempleStep(solids, 1000, 1800, 380);
      addTempleStep(solids, 1800, 1992, 461);
      addTempleStep(solids, 1992, 2184, 542);
      addTempleStep(solids, 2184, 2376, 623);
      const sc = makeScorpion({
        x: desertV2X(-1290) - 36,
        y: desertV2Y(461) - 42,
        vx: 1.2,
        left: desertV2X(-1560),
        right: desertV2X(-1020),
      });
      const blockW = STAND_W;
      const blockH = STAND_H;
      const placeSafety = (worldX) => {
        const b = { x: worldX, y: g - blockH, w: blockW, h: blockH };
        solids.push({ x: b.x, y: b.y, w: b.w, h: b.h, kind: 'temple-step' });
        return b;
      };
      // About 1.5 iPhone screens from the spawn, before the first stacks.
      const early = placeSafety(Math.round(70 + 1.5 * (390 / 0.85)));
      const mid = placeSafety(desertV2X(-298 - blockW / 2));
      state.desertSafetyBlocks = [early, mid];
      state.desertSafetyBlock = mid;
      const earlyRight = early.x + early.w;
      const stacksLeft = desertV2X(-1860);
      const opener = makeScorpion({
        x: earlyRight + 40,
        y: g - 42,
        vx: 1.2,
        left: earlyRight,
        right: stacksLeft,
      });
      const leftFace = -298 - blockW / 2;
      const rightFace = -298 + blockW / 2;
      const groundBugs = [
        { a: -1020, b: leftFace, frac: 0.25, vx: 1.2 },
        { a: rightFace, b: 424, frac: 0.75, vx: -1.2 },
      ].map((spec) => {
        const span = spec.b - spec.a;
        return makeScorpion({
          x: desertV2X(spec.a + span * spec.frac) - SCORPION_W / 2,
          y: g - 42,
          vx: spec.vx,
          left: desertV2X(spec.a),
          right: desertV2X(spec.b),
        });
      });
      // Pillar just right of the temple door. Taller than a spring jump.
      const pillarW = 69;
      const pillarLocal = 1560;
      const pathTop = desertV2Y(380);
      const pillarH = 760;
      state.doorPillar = {
        x: desertV2X(pillarLocal - pillarW / 2),
        y: pathTop - pillarH,
        w: pillarW,
        h: pillarH,
      };
      state.solids = solids;
      state.scorpions = [sc, opener].concat(groundBugs);
      const tokenPick = Math.floor(Math.random() * 3);
      // Three blocks, same spacing as before, centered on the floor between
      // the spike pits so both end gaps match.
      const pitBefore = DESERT_INTERIOR.pits[1];
      const pitAfter = DESERT_INTERIOR.pits[2];
      const ankhW = 72;
      const ankhSpan = 447;
      const floorLeft = pitBefore.x + pitBefore.w;
      const floorRight = pitAfter.x;
      const ankhGap = (floorRight - floorLeft - ankhSpan - ankhW) / 2;
      const ankhFirst = floorLeft + ankhGap;
      const ankhStep = ankhSpan / 2;
      const secondXs = [0, 1, 2].map((i) => Math.round(ankhFirst + i * ankhStep));
      state.templeBlocks = [
        { x: 900, power: '' },
        { x: 1300, power: 'chocolate' },
      ].concat(secondXs.map((x, i) => ({ x: x, power: i === tokenPick ? 'token' : '' }))).map((b) => ({
        x: b.x, power: b.power, gave: false,
        lit: false, used: false, glowT: 0, glowDone: false, bumpTick: 0, drawLift: 0,
      }));
      state.templeTokenPick = tokenPick;
      // Sprite extends 30px left and 42px right of x. Bounds keep that sprite
      // inside a clear floor span, touching the solids and never crossing them.
      const snakeSpan = (x0, x1, dir) => {
        const left = x0 + 30;
        const right = x1 - 42;
        return {
          x: dir < 0 ? right : left,
          dir: dir,
          left: left,
          right: right,
          mode: 'idle',
          t: 0,
          w: 40,
          h: 28,
        };
      };
      state.templeSnakes = [
        snakeSpan(627, 956, 1),
        snakeSpan(1185, 1650, -1),
        snakeSpan(1797, 2520, 1),
        // Pit edge, through the pillar, just past the floor gold, stopping at the step.
        snakeSpan(2667, 2940, 1),
        // Right edge of the raised block, through the pillar, to the spike pit.
        snakeSpan(4119, 4440, 1),
        snakeSpan(5000, 5160, -1),
      ];
      state.templeCobra = null;
      state._templeFlames = templeFlames();
      state.props = [];
      state.midgroundCacti = [];
      state.hazards = [];
      state.overheads = [];
      state.climbs = [];
      state.boxes = [];
      state.pickups = [];
      state.cheetahs = [];
      state.frogs = [];
      state.fossils = [];
      state.plane = null;
      state.cutscene = null;
      state.skyShip = null;
      state.deckCoin = null;
      state.desertRoom = null;
      const flagX = DESERT_OASIS ? oasisFlagWorldX() : desertV2X(DESERT_INTERIOR.handoffX);
      state._desertV2Flag = flagX;
      state._desertCut = flagX + 160;
      if (DESERT_ONLY) {
        state.runway = { x: flagX - 40, w: 400, y: g };
        state.finish = { x: flagX, y: g, w: 52, h: Math.round(STAND_H * 1.15) };
        state.blend = null;
        state.jungleOrigin = 0;
      } else {
        const join = DESERT_OASIS ? oasisWorldX(OASIS_JOIN_X) : state._desertCut;
        if (DESERT_OASIS) state._desertCut = join;
        const blendStart = DESERT_OASIS ? join - 220 : state._desertCut;
        const blendEnd = DESERT_OASIS ? join + 40 : blendStart + Math.max(WORLD_BLEND_W_MIN, Math.round((viewW() || 390) * WORLD_BLEND_SCREENS));
        const blendW = Math.max(1, blendEnd - blendStart);
        state.blend = { start: blendStart, mid: DESERT_OASIS ? join - 16 : blendStart + Math.floor(blendW * 0.48), end: blendEnd, w: blendW };
        state.jungleOrigin = DESERT_OASIS ? join : blendEnd;
        state.runway = null;
        state.finish = null;
        state.cityCut = 0;
        state.enteredJungle = false;
        appendJungleWorld(state.jungleOrigin);
        state.cheetahs = (state.cheetahs || []).filter((ch) => ch.x >= state.jungleOrigin);
        state.frogs = (state.frogs || []).filter((fr) => fr.x >= state.jungleOrigin);
      }
      if (DESERT_OASIS) oasisPrepare();
    }

    function blockTempleDoorPillar(p) {
      const s = state.doorPillar;
      if (!s || !p || state.desertRoom) return;
      if (p.x + p.w <= s.x || p.x >= s.x + s.w) return;
      if (p.y + p.h <= s.y + 2) return;
      const mid = s.x + s.w * 0.5;
      if (p.x + p.w * 0.5 < mid) p.x = s.x - p.w;
      else p.x = s.x + s.w;
      if (p.vx) p.vx = 0;
    }

    // Door mouth is local 1352. vx is pixels per frame, so 1.35s of approach
    // is where the 2.7s clip should already be halfway through.
    function cueTemplePortal(p, local, feet, summit) {
      const door = 1352;
      const far = door - 420;
      if (local < far || Math.abs(feet - summit) > 100) {
        if (state._portalCue && !state._portalPlaying) state._portalCue = false;
      }
      if (state._portalCue || local >= door) return;
      if (Math.abs(feet - summit) > 100) return;
      const vx = p.vx || 0;
      if (vx < 0.35) return;
      const eta = (door - local) / (vx * 60);
      if (eta > 1.35) return;
      if (typeof playPortalSfx === 'function' && playPortalSfx()) state._portalCue = true;
    }

    function desertTempleWatchDoor(p) {
      blockTempleDoorPillar(p);
      if (DESERT_LAYOUT !== 'v2' || !p || state.desertRoom || p.swimming) return;
      const local = p.x + p.w * 0.5 - DESERT_V2_ORIGIN_X;
      const feet = p.y + p.h;
      const summit = desertV2Y(380);
      if (p.onGround) cueTemplePortal(p, local, feet, summit);
      if (p.onGround && local >= 1352 && local <= 1451 && Math.abs(feet - summit) < 8) {
        state.attackSlide = null;
        p.vx = 0;
        p.vy = 0;
        state.desertRoom = { fade: 0, phase: 'in', latched: false, t: 0, input: false };
        state.desertPatrols = null;
        clearKeys();
        placeTempleSpawn(p);
      }
    }

    function desertRoomSolids() {
      const L = DESERT_INTERIOR;
      const blocks = [
        { x: 0, y: L.ceiling, w: 48, h: L.floorY - L.ceiling },
        { x: 0, y: L.ceiling - 160, w: L.roomW, h: 160 },
      ];
      L.blocks.forEach((b) => blocks.push({ x: b.x, y: interiorTop(b), w: b.w, h: b.rise }));
      blocks.push({ x: L.stepUp.x, y: interiorTop(L.stepUp), w: L.stepUp.w, h: L.stepUp.rise });
      blocks.push({ x: L.dais.x, y: interiorTop(L.dais), w: L.dais.w, h: L.dais.rise });
      blocks.push({ x: L.stepDown.x, y: interiorTop(L.stepDown), w: L.stepDown.w, h: L.stepDown.rise });
      blocks.push({ x: L.sarcophagus.x, y: L.sarcophagus.y, w: L.sarcophagus.w, h: L.sarcophagus.h });
      const room = state.desertRoom;
      const wall = L.endWall;
      if (!room || !room.latched) blocks.push({ x: wall.x, y: 0, w: wall.w, h: wall.h });
      else if (room.lift < 180) blocks.push({ x: wall.x, y: 0, w: wall.w, h: wall.h - (room.lift || 0) });
      return blocks;
    }

    function ensureDesertPatrols() {
      if (state.desertPatrols) return state.desertPatrols;
      state.desertPatrols = (DESERT_INTERIOR.patrols || []).map((row) => ({
        kind: row.kind || 'patrol',
        x: row.x0,
        y: row.y,
        w: row.w || 72,
        h: row.h || 24,
        x0: row.x0,
        x1: row.x1,
        dir: row.dir || 1,
        speed: row.speed || 1.1,
        art: row.art || '',
        hazard: true,
      }));
      return state.desertPatrols;
    }

    function tickDesertPatrols(scale) {
      const step = scale || 1;
      for (const e of ensureDesertPatrols()) {
        if (e.dead) continue;
        if (e.kind === 'snake') {
          const span = Math.max(0, e.x1 - e.w - e.x0);
          const period = 8000;
          const phase = (Date.now() / period) * Math.PI * 2;
          const u = (Math.sin(phase) + 1) * 0.5;
          e.x = e.x0 + span * u;
          e.dir = Math.cos(phase) >= 0 ? 1 : -1;
          continue;
        }
        e.x += e.dir * e.speed * step;
        if (e.x < e.x0) {
          e.x = e.x0;
          e.dir = 1;
        }
        if (e.x > e.x1 - e.w) {
          e.x = e.x1 - e.w;
          e.dir = -1;
        }
      }
    }

    function desertPatrolHits(p) {
      if (ENEMIES_PAUSED || !p) return false;
      const list = ensureDesertPatrols();
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (e.dead || !aabb(p, e)) continue;
        const feet = p.y + p.h;
        const stompCap = e.y + Math.max(10, Math.floor(e.h * 0.45));
        if (p.vy > 0 && feet <= stompCap + 8) {
          p.vy = JUMP * 0.62;
          p.onGround = false;
          list.splice(i, 1);
          continue;
        }
        loseTry(e.kind || 'patrol');
        return true;
      }
      return false;
    }

    // Raised interior blocks. The snake sprite hangs 30px left and 42px right
    // of its anchor, so the anchor stops that far before the block, plus a gap.
    function rebindTempleSnakes() {
      const L = DESERT_INTERIOR;
      if (!L) return;
      const gap = 4;
      const blocks = [];
      const push = (x, w) => {
        if (w > 0) blocks.push({ x: x, r: x + w });
      };
      (L.blocks || []).forEach((b) => push(b.x, b.w));
      (L.pits || []).forEach((pit) => push(pit.x, pit.w));
      push(L.stepUp.x, L.stepUp.w);
      push(L.dais.x, L.dais.w);
      push(L.stepDown.x, L.stepDown.w);
      push(L.sarcophagus.x, L.sarcophagus.w);
      (state.templeSnakes || []).forEach((c) => {
        if (c._homeL == null) {
          c._homeL = c.left;
          c._homeR = c.right;
        }
        let left = c._homeL;
        let right = c._homeR;
        const mid = c.x;
        for (const b of blocks) {
          if (b.r <= mid) left = Math.max(left, b.r + 30 + gap);
          else if (b.x >= mid) right = Math.min(right, b.x - 42 - gap);
        }
        if (right > left + 8) {
          c.left = left;
          c.right = right;
        }
        if (c.x < c.left) {
          c.x = c.left;
          c.dir = 1;
        }
        if (c.x > c.right) {
          c.x = c.right;
          c.dir = -1;
        }
      });
    }

    function tickTempleExtras(p, dt, prevY) {
      const floor = DESERT_INTERIOR.floorY;
      (state.templeBlocks || []).forEach((b) => {
        if (b.bumpTick > 0 && b.bumpTick < 13) {
          b.bumpTick += Math.min(2, dt / 16.67);
          const u = Math.min(1, b.bumpTick / 13);
          b.drawLift = 12 * Math.sin(u * Math.PI);
        } else b.drawLift = 0;
        if (b.lit) b.glowT = (b.glowT || 0) + dt;
      });
      if (p && prevY != null) {
        (state.templeBlocks || []).forEach((b) => {
          const bottom = floor - 188 - (b.drawLift || 0);
          if (p.x + p.w < b.x || p.x > b.x + 72) return;
          if (!(prevY >= bottom - 6 && p.y <= bottom + 2 && p.vy < 0)) return;
          b.lit = true;
          b.used = true;
          b.glowT = b.glowDone ? b.glowT : 0;
          b.bumpTick = 0.01;
          p.vy = 0;
          p.y = bottom;
          if (!b.gave && b.power === 'chocolate' && typeof spawnWorldChocolate === 'function') {
            b.gave = true;
            spawnWorldChocolate({ x: b.x, y: floor - 260, w: 72, h: 72 });
          }
          if (!b.gave && b.power === 'token') {
            b.gave = true;
            state.templeTokenCoin = {
              x: b.x + 6,
              y: floor - 248,
              restY: floor - 260 - 68,
              w: 60,
              h: 60,
              collected: false,
              spin: 0,
              blockTop: floor - 260,
            };
          }
        });
      }
      const token = state.templeTokenCoin;
      if (token && !token.collected && token.restY != null && token.y > token.restY) {
        token.y = Math.max(token.restY, token.y - 2.4 * Math.min(2, dt / 16.67));
      }
      // takeTokenCoin lives in the overworld step, which does not run in this room.
      if (token && !token.collected && p && !p.climbing) {
        const hit =
          p.x + p.w > token.x &&
          p.x < token.x + token.w &&
          p.y + p.h > token.y &&
          p.y < token.y + token.h;
        if (hit) {
          token.collected = true;
          state.tokenGot = true;
          state.percentOff = Math.min(15, ((state.tokensGot | 0) + 1) * 5);
          state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
          pushInput('token_coin');
          beginCoinCollect(token);
        }
      }
      if (typeof stepCityChocolate === 'function') stepCityChocolate(dt);
      const step = Math.min(2, dt / 16.67);
      rebindTempleSnakes();
      const snakes = state.templeSnakes || [];
      for (let si = snakes.length - 1; si >= 0; si--) {
        const c = snakes[si];
        // Drawn cell is 72×60, hung 30px left of the anchor, feet on the floor.
        const box = { x: c.x - 30, y: (c.dead && c.y != null ? c.y : floor - 60), w: 72, h: 60 };
        if (c.dead) {
          c.vy = (c.vy || 0) + GRAV * 1.05 * step;
          c.y = box.y + c.vy * step;
          c.flip = (c.flip || 0) + dt * 0.025;
          if (c.y > floor + 420) snakes.splice(si, 1);
          continue;
        }
        c.t += dt;
        c.x += c.dir * 0.9 * step;
        if (c.x < c.left) { c.x = c.left; c.dir = 1; }
        if (c.x > c.right) { c.x = c.right; c.dir = -1; }
        c.x = Math.round(c.x);
        box.x = c.x - 30;
        const near = p && Math.abs(p.x + p.w * 0.5 - c.x) < 36 && Math.abs(p.y + p.h - floor) < 20;
        if (c.mode !== 'attack' && near) { c.mode = 'attack'; c.t = 0; }
        if (c.mode === 'attack' && c.t > 520) { c.mode = 'idle'; c.t = 0; }
        if (p && aabb(p, box) && (typeof enemiesHarm !== 'function' || enemiesHarm())) {
          const feet = p.y + p.h;
          const prevFeet = prevY == null ? feet : prevY + p.h;
          const fromAbove = prevFeet <= box.y + 14;
          const descending = p.vy > 0.2 || (fromAbove && p._stompVy != null && p._stompVy > 0.2);
          if (fromAbove && descending) {
            p.vy = JUMP * 0.62;
            p.onGround = false;
            p._stompVy = 0;
            c.dead = true;
            c.vy = -3.2;
            c.y = box.y;
            c.flip = 0;
            c.mode = 'idle';
            pushInput('stomp');
            playSfx('stomp');
            continue;
          }
        }
        if (c.mode === 'attack' && near && p && typeof enemiesHarm === 'function' && enemiesHarm() && c.t > 90 && c.t < 280) {
          loseTry('cobra');
        }
      }
    }

    function drawTempleSnakes() {
      const img = templeArt('temple-cobra-sheet-half');
      if (!templeReady(img)) return;
      const cellW = 72;
      const cellH = 60;
      const pivotX = 30;
      (state.templeSnakes || []).forEach((c) => {
        const frames = c.mode === 'attack' ? [2, 3, 4, 5] : [0, 1, 5];
        const cuts = c.mode === 'attack' ? [0, 90, 230, 320] : [0, 300, 600];
        let i = 0;
        if (c.dead) i = 0;
        else if (c.mode === 'attack') {
          for (let k = 0; k < cuts.length; k++) if (c.t >= cuts[k]) i = k;
        } else i = Math.floor(c.t / 300) % 3;
        const fi = frames[Math.min(frames.length - 1, i)];
        const pivot = Math.round(c.x - (state.camsX || 0));
        const sy = Math.round(c.dead && c.y != null ? c.y : DESERT_INTERIOR.floorY - cellH);
        const dx = pivot - pivotX;
        c.drawFacing = c.dead ? 1 : c.dir < 0 ? -1 : 1;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (c.dead && c.flip) {
          ctx.translate(dx + cellW * 0.5, sy + cellH * 0.5);
          ctx.rotate(Math.min(2.4, c.flip));
          ctx.translate(-(dx + cellW * 0.5), -(sy + cellH * 0.5));
        }
        // The sheet faces right. Mirror on whole pixels when heading left. Size stays 1:1.
        if (!c.dead && c.dir < 0) {
          ctx.translate(dx + cellW, sy);
          ctx.scale(-1, 1);
          ctx.drawImage(img, fi * cellW, 0, cellW, cellH, 0, 0, cellW, cellH);
        } else ctx.drawImage(img, fi * cellW, 0, cellW, cellH, dx, sy, cellW, cellH);
        ctx.restore();
      });
    }

    function drawDesertPatrol(e) {
      if (e.art) {
        const img = templeArt(e.art);
        const sx = Math.round(e.x - (state.camsX || 0));
        const sy = Math.round(e.y);
        if (templeReady(img)) {
          ctx.imageSmoothingEnabled = false;
          if (e.dir < 0) ctx.drawImage(img, sx + e.w, sy, -e.w, e.h);
          else ctx.drawImage(img, sx, sy, e.w, e.h);
          return;
        }
        drawTemple(e.art, e.x, e.y, e.w, e.h, '#e07090');
        return;
      }
      const sx = Math.round(e.x - (state.camsX || 0));
      ctx.fillStyle = '#e07090';
      ctx.fillRect(sx, Math.round(e.y), e.w, e.h);
      ctx.fillStyle = '#fff4ea';
      ctx.fillRect(sx + (e.dir > 0 ? e.w - 8 : 4), Math.round(e.y) + 6, 4, 4);
    }

    function beginTempleLeave() {
      const room = state.desertRoom;
      if (!room || room.phase === 'leave' || room.phase === 'arrive') return;
      room.phase = 'leave';
      room.fade = 0;
      room.input = false;
      room.slide = false;
      state.attackSlide = null;
      clearKeys();
    }

    function placeTempleOutside(p) {
      const lay = DESERT_INTERIOR;
      p.h = STAND_H;
      p.x = desertV2X(lay.endWall.x + lay.rampRun + 120);
      p.y = state.groundY - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.visible = true;
      state.attackSlide = null;
      state.jumpAnim = null;
      state.power = null;
      state._camFloor = p.y + p.h;
      state._standFloor = state._camFloor;
      state._standCamY = state._camFloor;
      snapLockedCamera(p);
      clearKeys();
    }

    function placeTempleSpawn(p) {
      const L = DESERT_INTERIOR;
      p.h = STAND_H;
      p.x = L.spawnX;
      p.y = L.floorY - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.facing = 1;
      state.attackSlide = null;
      state.jumpAnim = null;
      state._camFloor = L.floorY;
      state._standFloor = L.floorY;
      snapLockedCamera(p);
    }

    function placeTempleRespawn(p, room) {
      p.h = STAND_H;
      p.x = DESERT_INTERIOR.spawnX;
      p.y = DESERT_INTERIOR.floorY - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.visible = true;
      state.power = null;
      state.mount = null;
      state.desertPatrols = null;
      state.attackSlide = null;
      state.jumpAnim = null;
      clearKeys();
      if (room) {
        room.fade = 0;
        room.phase = 'play';
        room.slide = false;
        room.input = true;
      }
      state._camFloor = DESERT_INTERIOR.floorY;
      snapLockedCamera(p);
    }

    function templeDoorRect() {
      const L = DESERT_INTERIOR;
      return { x: L.endWall.x, y: 357, w: L.endWall.w, h: L.floorY - 357 };
    }

    function templeDoorCam() {
      const door = templeDoorRect();
      const viewW = worldViewW();
      const viewH = worldViewH();
      let camX = door.x + door.w * 0.5 - viewW * 0.5;
      let camY = door.y + door.h * 0.5 - viewH * 0.5;
      const margin = 8;
      if (viewW > door.w + margin * 2) {
        camX = Math.min(camX, door.x - margin);
        camX = Math.max(camX, door.x + door.w + margin - viewW);
      }
      if (viewH > door.h + margin * 2) {
        camY = Math.min(camY, door.y - margin);
        camY = Math.max(camY, door.y + door.h + margin - viewH);
      }
      if (camX < 0) camX = 0;
      return { x: camX, y: camY };
    }

    function tunnelSlideCamera(p) {
      const aim = lockedCamTarget(p);
      const dtMs = state._camDt || 16.67;
      if (state._slideLockT == null) {
        state._slideLockT = 0;
        state._slideCamFrom = { x: state.camsX || aim.x, y: state.camsY || aim.y };
      }
      state._slideLockT += dtMs;
      const blend = 140;
      if (state._slideLockT >= blend) {
        state.camsX = aim.x;
        state.camsY = aim.y;
        return;
      }
      const u = state._slideLockT / blend;
      const e = u * u * (3 - 2 * u);
      const from = state._slideCamFrom;
      state.camsX = from.x + (aim.x - from.x) * e;
      state.camsY = from.y + (aim.y - from.y) * e;
    }

    function finishTempleReveal(room) {
      room.reveal = 'done';
      room.input = true;
    }

    function frameInteriorCamera(p) {
      const room = state.desertRoom;
      const dt = state._camDt || 16.67;
      if (room && room.slide) {
        tunnelSlideCamera(p);
        return;
      }
      state._slideLockT = null;
      state._slideCamFrom = null;
      if (room && (room.reveal === 'go' || room.reveal === 'hold')) {
        const aim = templeDoorCam();
        state.camsX = dampCamera(state.camsX || 0, aim.x, dt, 0.28);
        state.camsY = dampCamera(state.camsY || 0, aim.y, dt, 0.28);
        return;
      }
      if (room && room.reveal === 'back') {
        const aim = lockedCamTarget(p);
        state.camsX = dampCamera(state.camsX || 0, aim.x, dt, CAM_LOCK_TAU);
        state.camsY = dampCamera(state.camsY || 0, aim.y, dt, CAM_LOCK_TAU);
        const arrived = Math.abs((state.camsX || 0) - aim.x) < 3 && Math.abs((state.camsY || 0) - aim.y) < 3;
        if (arrived) finishTempleReveal(room);
        return;
      }
      if (room && room.slide) {
        tunnelSlideCamera(p);
        return;
      }
      if (holdJumpCamera(p)) return;
      applyEarlyVerticalCamera(p, dt);
      releaseJumpHold(p);
      rememberStand(p);
    }

    // The ramp landing is the outside ground. Shift into desert coordinates
    // by the same amount as the camera so the picture does not cut.
    function seamTempleExit(p) {
      const lay = DESERT_INTERIOR;
      const dx = DESERT_V2_ORIGIN_X;
      const dy = state.groundY - lay.runY;
      p.x += dx;
      p.y += dy;
      p.h = STAND_H;
      p.vx = 0;
      p.vy = 0;
      const feet = p.y + p.h;
      if (feet >= state.groundY - 6) {
        p.y = state.groundY - p.h;
        p.onGround = true;
        p._standSurfaceY = state.groundY;
      }
      state.camsX = (state.camsX || 0) + dx;
      state.camsY = (state.camsY || 0) + dy;
      state._camEase = 'lock';
      if (state._camFloor != null) state._camFloor += dy;
      if (state._standFloor != null) state._standFloor += dy;
      state.attackSlide = null;
      state.jumpAnim = null;
      state._templeTombCam = false;
      state.desertRoom = null;
      clearKeys();
    }

    function desertTempleStep(dt, scale) {
      const room = state.desertRoom;
      const p = state.player;
      if (!room || !p) return;
      if (room.phase === 'out' || room.phase === 'in' || room.phase === 'leave' || room.phase === 'arrive') {
        room.fade = (room.fade || 0) + dt;
      }
      if (room.phase === 'out') {
        p.vx = 0;
        p.vy = 0;
        if (room.fade >= TEMPLE_FADE_MS) {
          room.phase = 'in';
          room.fade = 0;
          placeTempleSpawn(p);
        }
        return;
      }
      if (room.phase === 'in' && room.fade < TEMPLE_FADE_MS) {
        placeTempleSpawn(p);
        return;
      }
      if (room.phase === 'leave') {
        frameInteriorCamera(p);
        if (room.fade >= TEMPLE_FADE_MS) {
          room.phase = 'arrive';
          room.fade = 0;
          placeTempleOutside(p);
        }
        return;
      }
      if (room.phase === 'arrive') {
        if (room.fade >= TEMPLE_FADE_MS) {
          state.desertRoom = null;
          clearKeys();
        }
        return;
      }
      if (room.phase === 'in') {
        room.phase = 'play';
        room.input = true;
        state.attackSlide = null;
        state.animDist = 0;
        state.walkStopT = 0;
        state.jumpAnim = null;
        clearKeys();
      }
      const lay = DESERT_INTERIOR;
      p._templePrevY = p.y;
      const slideX = lay.endWall.x - lay.slideLead;
      const rampEnd = lay.endWall.x + lay.rampRun;
      if (room.latched) {
        room.liftT = (room.liftT || 0) + Math.min(dt, 50);
        const t = room.liftT / 1000;
        room.lift = Math.min(180, Math.max(0, (t - 0.15) * 90));
        if (room.lift >= 180 && room.reveal !== 'done' && room.reveal !== 'back') {
          room.input = true;
          room.reveal = 'back';
        }
      }
      if (room.slide) {
        p.h = STAND_H;
        const placeOnSlide = () => {
          const onRamp = p.x >= lay.endWall.x && p.x < rampEnd;
          const surface = onRamp
            ? lay.floorY + (p.x - lay.endWall.x) * (4 / 7)
            : p.x >= rampEnd
              ? lay.runY
              : lay.floorY;
          p.y = surface - p.h;
          p.onGround = true;
          p._standSurfaceY = surface;
          return onRamp;
        };
        if (!room.decel && !room.stand) {
          const u = Math.max(0, Math.min(1, (p.x - slideX) / Math.max(1, rampEnd - slideX)));
          p.vx = (360 + (660 - 360) * u) / 60;
          p.x += p.vx * scale;
          if (p.x >= rampEnd) {
            p.x = rampEnd;
            room.decel = true;
            room.decelT = 0;
          }
        } else if (room.decel && !room.stand) {
          room.decelT += dt;
          p.vx *= 0.82;
          p.x += p.vx * scale;
          if (room.decelT > 250) {
            room.stand = true;
            room.standT = 0;
            p.vx = 0.8;
            state.attackSlide = { phase: 'stand', t: 0, ramp: false };
          }
        } else if (room.stand) {
          room.standT = (room.standT || 0) + dt;
          p.vx *= 0.9;
          p.x += p.vx * scale;
          state.attackSlide = { phase: 'stand', t: room.standT, ramp: false };
            if (room.standT >= 500) {
            state.attackSlide = null;
            p.vx = 0;
            placeOnSlide();
            frameInteriorCamera(p);
            seamTempleExit(p);
            return;
          }
        }
        const onRamp = placeOnSlide();
        state.facing = 1;
        if (!room.stand) {
          state.attackSlide = state.attackSlide || { phase: 'slide', t: 0, ramp: onRamp };
          state.attackSlide.phase = 'slide';
          state.attackSlide.t = (state.attackSlide.t || 0) + dt;
          state.attackSlide.ramp = onRamp && !room.decel;
        }
      } else if (room.input !== false) {
        const movingHeld = !!(state.keys.left || state.keys.right);
        if (movingHeld) {
          if (!state.holdMoveSince) state.holdMoveSince = Date.now();
        } else state.holdMoveSince = 0;
        const spd = speedNow();
        p.vx = state.keys.left ? -spd : state.keys.right ? spd : 0;
        if (p.vx > 0.2) state.facing = 1;
        if (p.vx < -0.2) state.facing = -1;
        if (state.keys.jump && p.onGround && !state.jumpLatch) {
          p.vy = jumpNow();
          p.onGround = false;
          state.jumpLatch = true;
          state.walkStopT = 0;
          state.jumpAnim = { t: 0, landedT: null, started: true, frame: 4, launched: true };
          playSfx('jump');
        }
        if (!state.keys.jump) state.jumpLatch = false;
        if (state.jumpAnim && state.jumpAnim.landedT == null && !p.onGround) advanceJumpAnim(dt);
        if (state.jumpAnim && state.jumpAnim.landedT != null) {
          state.jumpAnim.landedT += dt;
          state.jumpAnim.frame = 7;
          if (state.jumpAnim.landedT >= JUMP_LAND_MS) state.jumpAnim = null;
        }
        const movingNow = !!(state.keys.left || state.keys.right);
        if (p.onGround && !state.jumpAnim) {
          if (movingNow && p.vx !== 0) {
            state.animDist = (state.animDist || 0) + Math.abs(p.vx) * scale;
            state.walkStopT = 0;
            state.walkStopFrame = walkFrameIndex(isRunningMove());
          } else if (state.walkStopT > 0) {
            state.walkStopT = Math.max(0, state.walkStopT - dt);
          } else if ((state.animDist || 0) > 0 && !movingNow) {
            const cur = Math.floor((state.animDist || 0) / WALK_PX_PER_FRAME) % 8;
            state.walkStopFrame = cur <= 3 ? 0 : 4;
            state.walkStopT = WALK_STOP_MS;
            state.animDist = 0;
          }
        }
        p.vy += GRAV * scale;
        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx * scale;
        if (p.x < 48) {
          p.x = 48;
          p.vx = 0;
        }
        p.y += p.vy * scale;
        if (desertRoomResolve(p, prevX, prevY)) return;
        const plate = interiorBlock('plus87');
        if (plate && !room.latched && p.onGround) {
          const top = interiorTop(plate);
          const feet = p.y + p.h;
          if (
            Math.abs(feet - top) <= 4 &&
            p.x + p.w > plate.x + 4 &&
            p.x < plate.x + plate.w - 4
          ) {
            room.latched = true;
            room.t0 = Date.now();
            room.reveal = 'go';
            room.input = false;
            p.vx = 0;
            p.vy = 0;
          }
        }
        if (desertPatrolHits(p)) return;
      }
      if ((room.reveal === 'go' || room.reveal === 'hold') && (room.lift || 0) < 180) {
        p.vx = 0;
        p.vy = 0;
      }
      tickDesertPatrols(scale);
      tickTempleExtras(p, dt, p._templePrevY);
      holdTempleStop(p);
      if (room.input && p.x >= lay.handoffX) {
        frameInteriorCamera(p);
        seamTempleExit(p);
        return;
      }
      frameInteriorCamera(p);
      if (p.x >= slideX && room.latched && room.lift >= 180 && !room.slide && room.input) {
        room.slide = true;
        room.input = false;
        state.attackSlide = { phase: 'slide', t: 0, ramp: false };
      }
    }

    function drawExitBack(L) {
      const x0 = L.endWall.x;
      for (let k = 0; k < L.rampSegs; k++) {
        drawTemple('desert-exit3-backwall-seg', x0 + 189 * k, 276 + 108 * k, 189, 366, '#4a3828');
      }
      drawTemple('desert-exit3-mouth-jamb', 6852, 1254, 9, 255, '#4a3828');
    }

    function drawExitRamp(L) {
      const x0 = L.endWall.x;
      for (let k = 0; k < L.rampSegs; k++) {
        const x = x0 + 189 * k;
        drawTemple('desert-ext-ramp-body-segment', x, 525 + 108 * k, 189, 336, '#a88455');
        for (let j = 0; j < 16; j++) {
          const uy = 861 + 108 * k + 108 * j;
          if (uy >= L.runY + 900) break;
          drawTemple('desert-int-floor-strip', x, uy, 189, 63, '#c4a574');
          drawTemple('desert-int-floor-strip', x, uy + 63, 189, 63, '#c4a574');
        }
      }
      for (let gx = x0; gx < x0 + 4400; gx += 1100) {
        const x = Math.max(gx, L.footX);
        const w = gx + 1100 - x;
        if (w > 0) drawTemple('desert-int-floor-strip', x, L.runY, w, 63, '#c4a574');
      }
      for (let k = 0; k < L.rampSegs; k++) {
        drawTemple('desert-ext-slide-ramp-segment', x0 + 189 * k, 525 + 108 * k, 189, 162, '#d7b07a');
      }
    }

    function drawExitRoof(L) {
      const x0 = L.endWall.x;
      drawTemple('desert-exit3-roof-seg-entry', x0, 123, 189, 264, '#6a5040');
      for (let k = 1; k < L.rampSegs; k++) {
        drawTemple('desert-exit3-roof-seg', x0 + 189 * k, 123 + 108 * k, 189, 264, '#6a5040');
      }
      drawTemple('desert-exit3-mouth-cap', L.footX, 1095, 24, 159, '#d8b483');
    }

    function templeBackLimit(p) {
      if (!p || state.enteredJungle || state.enteredCity) return null;
      const inRoom = !!state.desertRoom;
      const local = inRoom ? p.x + p.w * 0.5 : p.x + p.w * 0.5 - DESERT_V2_ORIGIN_X;
      if (local <= DESERT_INTERIOR.footX) return null;
      return inRoom ? DESERT_INTERIOR.stopX : DESERT_V2_ORIGIN_X + DESERT_INTERIOR.stopX;
    }

    function holdTempleStop(p) {
      const limit = templeBackLimit(p);
      if (limit == null || p.vx >= 0) return;
      if (p.x < limit) {
        p.x = limit;
        p.vx = 0;
      }
    }

    function interiorPlatforms() {
      const L = DESERT_INTERIOR;
      const list = [];
      L.blocks.forEach((b) => list.push({ x: b.x, y: interiorTop(b), w: b.w, h: b.rise }));
      list.push({ x: L.stepUp.x, y: interiorTop(L.stepUp), w: L.stepUp.w, h: L.stepUp.rise });
      list.push({ x: L.dais.x, y: interiorTop(L.dais), w: L.dais.w, h: L.dais.rise });
      list.push({ x: L.stepDown.x, y: interiorTop(L.stepDown), w: L.stepDown.w, h: L.stepDown.rise });
      list.push({ x: L.sarcophagus.x, y: L.sarcophagus.y, w: L.sarcophagus.w, h: L.sarcophagus.h });
      (state.templeBlocks || []).forEach((b) => {
        list.push({ x: b.x, y: L.floorY - 260, w: 72, h: 72 });
      });
      list.push({ x: 0, y: L.ceiling, w: 48, h: L.floorY - L.ceiling, wall: true });
      const room = state.desertRoom;
      const wall = L.endWall;
      const lift = room && room.latched ? room.lift || 0 : 0;
      const bottom = wall.h - lift;
      if (bottom > L.ceiling) {
        list.push({ x: wall.x, y: L.ceiling, w: wall.w, h: bottom - L.ceiling, wall: true });
      }
      return list;
    }

    function overInteriorPit(p) {
      const L = DESERT_INTERIOR;
      const mid = p.x + p.w * 0.5;
      for (const pit of L.pits) {
        if (mid > pit.x && mid < pit.x + pit.w) return pit;
      }
      return null;
    }

    // Returns true when the player died and the step should stop.
    function desertRoomResolve(p, prevX, prevY) {
      const L = DESERT_INTERIOR;
      const prevFeet = prevY + p.h;
      if (p.y < L.ceiling) {
        p.y = L.ceiling;
        if (p.vy < 0) p.vy = 0;
      }
      const boxes = interiorPlatforms();
      let landY = null;
      if (p.vy >= 0) {
        for (const s of boxes) {
          if (s.wall) continue;
          if (p.x + p.w <= s.x + 2 || p.x >= s.x + s.w - 2) continue;
          const top = s.y;
          const feet = p.y + p.h;
          if (prevFeet <= top + 6 && feet >= top - 1 && feet <= top + 20 + Math.abs(p.vy)) {
            if (landY == null || top < landY) landY = top;
          }
        }
      }
      if (landY != null) {
        const wasAir = !p.onGround;
        p.y = landY - p.h;
        p.vy = 0;
        p.onGround = true;
        p._standSurfaceY = landY;
        if (wasAir && state.jumpAnim && state.jumpAnim.launched && state.jumpAnim.landedT == null) {
          state.jumpAnim.landedT = 0;
          state.jumpAnim.frame = 7;
        }
      }
      let best = null;
      for (const s of boxes) {
        const feet = p.y + p.h;
        if (feet <= s.y + 8) continue;
        if (p.y >= s.y + s.h - 1) continue;
        // Rising into the underside is a bonk, not a side shove.
        if (!s.wall && s.h <= 80 && prevY >= s.y + s.h - 8) continue;
        if (p.x + p.w <= s.x || p.x >= s.x + s.w) continue;
        const penL = p.x + p.w - s.x;
        const penR = s.x + s.w - p.x;
        const pen = Math.min(penL, penR);
        if (pen <= 0) continue;
        const vert = Math.min(feet - s.y, s.y + s.h - p.y);
        if (!s.wall && vert < pen && feet - s.y < 14) continue;
        const nx = penL <= penR ? s.x - p.w : s.x + s.w;
        if (!best || pen < best.pen) best = { pen: pen, nx: nx };
      }
      if (best) {
        p.x = best.nx;
        p.vx = 0;
      }
      const pit = overInteriorPit(p);
      const pitBottom = L.floorY + 63;
      const spikeTop = pitBottom - 30;
      const feetNow = p.y + p.h;
      if (pit && feetNow > L.floorY && feetNow >= spikeTop) {
        loseTry('pit');
        return true;
      }
      const chuteX = p.x + p.w * 0.5;
      const chuteEnd = L.endWall.x + L.rampRun;
      const chuteSlope = (L.runY - L.floorY) / L.rampRun;
      let chuteFloor = L.floorY;
      if (chuteX >= chuteEnd) chuteFloor = L.runY;
      else if (chuteX >= L.endWall.x) chuteFloor = L.floorY + (chuteX - L.endWall.x) * chuteSlope;
      if (feetNow > chuteFloor + 160) {
        loseTry('fall');
        return true;
      }
      const footX = p.x + p.w * 0.5;
      const rampEnd = L.endWall.x + L.rampRun;
      const slope = (L.runY - L.floorY) / L.rampRun;
      let floor = L.floorY;
      if (footX >= rampEnd) floor = L.runY;
      else if (footX >= L.endWall.x) floor = L.floorY + (footX - L.endWall.x) * slope;
      if (pit) {
        if (p.vy >= 0 && feetNow >= pitBottom) {
          p.y = pitBottom - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (landY == null) p.onGround = false;
        return false;
      }
      if (landY != null) return false;
      if (p.vy >= 0 && feetNow >= floor && prevFeet <= floor + 8) {
        const wasAir = !p.onGround;
        p.y = floor - p.h;
        p.vy = 0;
        p.onGround = true;
        if (wasAir && state.jumpAnim && state.jumpAnim.launched && state.jumpAnim.landedT == null) {
          state.jumpAnim.landedT = 0;
          state.jumpAnim.frame = 7;
        }
      } else if (feetNow < floor - 1) p.onGround = false;
      return false;
    }

    function templeFlames() {
      const L = DESERT_INTERIOR;
      const half = 40;
      const pillars = L.pillars.slice().sort((a, b) => a - b);
      const posts = [48].concat(pillars);
      const flames = [];
      const push = (x, y) => flames.push({ x: Math.round(x), y: y || 324 });
      push((48 + (pillars[0] - half)) / 2, 324);
      for (let i = 0; i < pillars.length - 1; i++) {
        const a = pillars[i] + half;
        const b = pillars[i + 1] - half;
        const span = b - a;
        if (pillars[i] === 2775) {
          push(3045, 324);
          push(3585, 324);
          continue;
        }
        if (span > 1380) {
          push(a + span * 0.25);
          // The midpoint flame moves left, onto the marked open brick.
          push(1770);
          // The flame beside the ankh row moves right, above the open wall.
          push(2596);
        } else push((a + b) / 2);
      }
      push(3315, 120);
      return flames;
    }

    // One glow for the game. Colour is the only difference. An ellipse keeps
    // the approved flame oval. A sprite mask follows that object's outline.
    function softGlowEllipse(key, w, h, stops) {
      state._softGlow = state._softGlow || {};
      if (state._softGlow[key]) return state._softGlow[key];
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      if (!g) return null;
      g.translate(w / 2, h / 2);
      g.scale(1, h / w);
      const rad = w / 2;
      const grad = g.createRadialGradient(0, 0, rad * 0.04, 0, 0, rad);
      stops.forEach((stop) => grad.addColorStop(stop[0], stop[1]));
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fill();
      c._pad = 0;
      state._softGlow[key] = c;
      return c;
    }

    // Three box passes. Out-of-range samples stay zero so the fade dies
    // inside the padding instead of being cut into a box.
    function boxBlurAlpha(src, w, h, radius) {
      const r = Math.max(1, radius | 0);
      const win = r * 2 + 1;
      const tmp = new Float32Array(w * h);
      const out = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        let sum = 0;
        const row = y * w;
        for (let k = -r; k <= r; k++) if (k >= 0 && k < w) sum += src[row + k];
        for (let x = 0; x < w; x++) {
          tmp[row + x] = sum / win;
          const drop = x - r;
          const add = x + r + 1;
          if (drop >= 0) sum -= src[row + drop];
          if (add < w) sum += src[row + add];
        }
      }
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) if (k >= 0 && k < h) sum += tmp[k * w + x];
        for (let y = 0; y < h; y++) {
          out[y * w + x] = sum / win;
          const drop = y - r;
          const add = y + r + 1;
          if (drop >= 0) sum -= tmp[drop * w + x];
          if (add < h) sum += tmp[add * w + x];
        }
      }
      return out;
    }

    function smoothAlpha(src, w, h, radius) {
      let a = src;
      for (let i = 0; i < 3; i++) a = boxBlurAlpha(a, w, h, radius);
      return a;
    }

    function paintGlowLayer(dest, alpha, rgb, gain) {
      for (let i = 0; i < alpha.length; i++) {
        const sa = Math.min(1, (alpha[i] / 255) * gain);
        if (sa <= 0.004) continue;
        const p = i * 4;
        const da = dest[p + 3] / 255;
        const outA = sa + da * (1 - sa);
        dest[p] = (rgb[0] * sa + dest[p] * da * (1 - sa)) / outA;
        dest[p + 1] = (rgb[1] * sa + dest[p + 1] * da * (1 - sa)) / outA;
        dest[p + 2] = (rgb[2] * sa + dest[p + 2] * da * (1 - sa)) / outA;
        dest[p + 3] = outA * 255;
      }
    }

    function softGlowSprite(key, img, sx, sy, sw, sh, dw, dh) {
      if (!img || !img.complete || img.naturalWidth < 2 || dw < 2 || dh < 2) return null;
      state._softGlow = state._softGlow || {};
      if (state._softGlow[key]) return state._softGlow[key];
      const spriteW = Math.max(1, Math.round(dw));
      const spriteH = Math.max(1, Math.round(dh));
      // Three passes of radius 12 reach about 36px. Pad past that.
      const spread = 36;
      const pad = spread + 20;
      const mask = document.createElement('canvas');
      mask.width = spriteW;
      mask.height = spriteH;
      const mg = mask.getContext('2d', { willReadFrequently: true });
      if (!mg) return null;
      mg.imageSmoothingEnabled = false;
      mg.drawImage(img, sx, sy, sw, sh, 0, 0, spriteW, spriteH);
      const pixels = mg.getImageData(0, 0, spriteW, spriteH).data;
      const W = spriteW + pad * 2;
      const H = spriteH + pad * 2;
      const alpha = new Float32Array(W * H);
      for (let y = 0; y < spriteH; y++) {
        for (let x = 0; x < spriteW; x++) {
          alpha[(y + pad) * W + (x + pad)] = pixels[(y * spriteW + x) * 4 + 3];
        }
      }
      const wide = smoothAlpha(alpha, W, H, 12);
      const tight = smoothAlpha(alpha, W, H, 4);
      const image = new ImageData(W, H);
      const dest = image.data;
      paintGlowLayer(dest, wide, [214, 156, 58], 0.5);
      paintGlowLayer(dest, tight, [255, 228, 150], 0.78);
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      if (!g) return null;
      g.putImageData(image, 0, 0);
      c._pad = pad;
      state._softGlow[key] = c;
      return c;
    }

    function drawGoldOutline(name, x, y, w, h) {
      const img = templeArt(name);
      if (!templeReady(img)) return;
      const glow = softGlowSprite(
        'gold:' + name + ':' + w + 'x' + h,
        img,
        0,
        0,
        img.naturalWidth,
        img.naturalHeight,
        w,
        h,
        '#ffd56a'
      );
      if (!glow) return;
      const pad = glow._pad || 0;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(glow, Math.round(x - pad - (state.camsX || 0)), Math.round(y - pad));
      ctx.restore();
    }

    function safetyBlockArt() {
      if (!state._safetyBlockArt) state._safetyBlockArt = loadExactPng('cc-desert-safety-block-v2.png');
      return state._safetyBlockArt;
    }

    function drawDesertSafetyBlock() {
      const list = state.desertSafetyBlocks || [];
      const img = safetyBlockArt();
      const ready = img && img.complete && img.naturalWidth > 2;
      list.forEach((b) => {
        const sx = Math.round(b.x - (state.camsX || 0));
        const sy = Math.round(b.y);
        ctx.imageSmoothingEnabled = false;
        if (ready) ctx.drawImage(img, sx, sy);
        else return;
      });
    }

    function flameSheetName(k) {
      return k % 2 ? 'desert-int-flame-small-sheet' : 'desert-int-flame-big-sheet';
    }

    function flameArtReady(k) {
      return templeReady(templeArt(flameSheetName(k)));
    }

    // One oval per flame size. A radial gradient stretched taller than wide,
    // fading to nothing so the light follows the flame instead of a box.
    function flameGlowCanvas(small) {
      const w = small ? 96 : 132;
      const h = small ? 140 : 188;
      return softGlowEllipse(small ? 'flame-s' : 'flame-b', w, h, [
        [0, 'rgba(214, 238, 255, 0.86)'],
        [0.26, 'rgba(156, 208, 255, 0.62)'],
        [0.52, 'rgba(96, 170, 232, 0.32)'],
        [0.78, 'rgba(72, 146, 214, 0.14)'],
        [1, 'rgba(72, 146, 214, 0)'],
      ]);
    }

    function drawFlameHalo(cx, flameY, k) {
      const small = k % 2 === 1;
      const glow = flameGlowCanvas(small);
      if (!glow) return;
      // Visible flame sits low in the 39x57 frame, above the sconce.
      const ox = small ? 18.9 : 18.6;
      const oy = small ? 46.9 : 43.4;
      const sx = Math.round(cx - 19 + ox - glow.width / 2 - (state.camsX || 0));
      const sy = Math.round(flameY + oy - glow.height / 2);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(glow, sx, sy);
      ctx.restore();
    }

    function drawPersistentExit() {
      if (state.desertRoom || typeof DESERT_V2_ORIGIN_X === 'undefined') return;
      const saved = state.camsX;
      const dy = state.groundY - DESERT_INTERIOR.runY;
      state.camsX = (saved || 0) - DESERT_V2_ORIGIN_X;
      ctx.save();
      ctx.translate(0, dy);
      drawExitBack(DESERT_INTERIOR);
      drawExitRamp(DESERT_INTERIOR);
      drawExitRoof(DESERT_INTERIOR);
      ctx.restore();
      state.camsX = saved;
    }

    function drawDoorPillar() {
      const s = state.doorPillar;
      if (!s) return;
      const img = templeArt('desert-int-pillar');
      const sx = Math.round(s.x - (state.camsX || 0));
      const bottom = Math.round(s.y + s.h);
      ctx.imageSmoothingEnabled = false;
      if (!templeReady(img)) {
        ctx.fillStyle = '#5c4a3a';
        ctx.fillRect(sx, Math.round(s.y), s.w, s.h);
        return;
      }
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      let y = bottom;
      while (y > s.y + 0.5) {
        const rows = Math.min(h, y - s.y);
        const srcY = Math.max(0, h - rows);
        ctx.drawImage(img, 0, srcY, w, rows, sx, Math.round(y - rows), w, rows);
        y -= rows;
      }
    }

    const BOULDER_ROW_TOP = { file: 'cc-desert-boulder-row-top-seam.png', h: 96 };
    const BOULDER_ROW_A = { file: 'cc-desert-boulder-row-a-seam.png', h: 93 };
    const BOULDER_ROW_B = { file: 'cc-desert-boulder-row-b-seam.png', h: 93 };
    const BOULDER_ROW_SMALL = 57;
    const BOULDER_BACK = '#230D18';

    function boulderArt(file) {
      state._boulderArt = state._boulderArt || {};
      if (!state._boulderArt[file]) state._boulderArt[file] = loadExactPng(file);
      return state._boulderArt[file];
    }

    function drawBoulderSlice(img, worldX, worldY, width, srcY, srcH) {
      if (!templeReady(img) || srcH <= 0 || width <= 0) return;
      const tile = img.naturalWidth;
      const x0 = Math.round(worldX);
      const x1 = x0 + Math.round(width);
      const y = Math.round(worldY);
      const cam = state.camsX || 0;
      ctx.imageSmoothingEnabled = false;
      let x = x0;
      while (x < x1) {
        const phase = ((x % tile) + tile) % tile;
        const span = Math.min(tile - phase, x1 - x);
        blitDevice(
          ctx,
          img,
          phase,
          srcY,
          span,
          srcH,
          x - cam,
          y,
          span,
          srcH,
          x + span < x1
        );
        x += span;
      }
    }

    // The walkable lip on the lowest step: rows 72-95 of the big top boulder
    // row. The same slice is the top of every step and of the mountain.
    const BOULDER_LIP = { srcY: 72, h: 24 };

    function drawBoulderBand(file, worldX, worldY, width, srcY, srcH) {
      drawBoulderSlice(boulderArt(file), worldX, worldY, width, srcY, srcH);
    }

    function drawBoulderStack(worldX, topY, width, height, kind) {
      const x = Math.round(worldX);
      const y = Math.round(topY);
      const w = Math.round(width);
      const h = Math.round(height);
      if (w <= 0 || h <= 0) return;
      const sx = Math.round(x - (state.camsX || 0));
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = BOULDER_BACK;
      ctx.fillRect(sx - 1, y, w + 2, h);
      const topFile = BOULDER_ROW_TOP.file;
      const lipH = Math.min(BOULDER_LIP.h, h);
      drawBoulderBand(topFile, x, y, w, BOULDER_LIP.srcY, lipH);
      const cursor = y + lipH;
      const bottom = y + h;
      if (kind === 'low') {
        const smallH = bottom - cursor;
        if (smallH > 0) {
          drawBoulderBand(
            'cc-desert-boulder-row-small-seam.png',
            x,
            cursor,
            w,
            Math.max(0, BOULDER_ROW_SMALL - smallH),
            smallH
          );
        }
        return;
      }
      if (kind === 'mid') {
        // The thin small row is gone. That 57px is the big top boulder row.
        const bigH = BOULDER_ROW_SMALL;
        const midH = bottom - cursor - bigH;
        if (midH > 0) drawBoulderBand(BOULDER_ROW_A.file, x, cursor, w, 0, midH);
        if (bigH > 0) drawBoulderBand(topFile, x, bottom - bigH, w, 9, bigH);
        return;
      }
      const smallH = Math.min(BOULDER_ROW_SMALL, bottom - cursor);
      let fillH = bottom - cursor - smallH;
      let at = cursor;
      const aH = Math.min(fillH, BOULDER_ROW_A.h);
      if (aH > 0) {
        drawBoulderBand(BOULDER_ROW_A.file, x, at, w, 0, aH);
        at += aH;
        fillH -= aH;
      }
      if (fillH > 0) drawBoulderBand(topFile, x, at, w, 9, fillH);
      if (smallH > 0) {
        drawBoulderBand(
          'cc-desert-boulder-row-small-seam.png',
          x,
          bottom - smallH,
          w,
          0,
          smallH
        );
      }
    }

    function drawDesertTempleExterior() {
      if (state.desertRoom) return;
      const gy = Math.round(state.groundY);
      const tiers = [
        [-1860, -1710, 623],
        [-1710, -1560, 542],
        [-1560, -1020, 461],
      ];
      tiers.forEach((t, i) => {
        const x = Math.round(desertV2X(t[0]));
        const y = Math.round(desertV2Y(t[2]));
        const w = t[1] - t[0];
        const kind = i === 0 ? 'low' : i === tiers.length - 1 ? 'high' : 'mid';
        drawBoulderStack(x, y, w, gy - y, kind);
      });
      const steps = [
        [424, 616, 623, 2376],
        [616, 808, 542, 2184],
        [808, 1000, 461, 1992],
        [1000, 1800, 380, 1800],
      ];
      for (let k = steps.length - 1; k >= 0; k--) {
        const s = steps[k];
        const x = Math.round(desertV2X(s[0]));
        const y = Math.round(desertV2Y(s[2]));
        const topH = 81;
        drawTemple('desert-ext-step-tile', x, y, s[1] - s[0], topH, '#d7b07a');
        const fillH = gy - (y + topH);
        if (fillH > 0) drawTemple('desert-ext-step-fill-tile', x, y + topH, s[3] - s[0], fillH, '#a88455');
        drawTemple('desert-ext-step-cap-left', x, y, 24, topH, '#7a5a38');
        drawTemple('desert-ext-step-cap-right', Math.round(desertV2X(s[3] - 24)), y, 24, topH, '#7a5a38');
      }
      const ex = desertV2X(1115);
      const ey = desertV2Y(44);
      drawTempleSheet('desert-ext-entrance-door-glow-sheet', desertV2X(1352), desertV2Y(194), 4, 99, 156, 8, 0, false);
      drawTemple('desert-ext-entrance', ex, ey, 573, 336, '#e6d2a4');
      drawTemple('desert-int-brazier-stand', desertV2X(1232 - 19), desertV2Y(314), 39, 51, '#6a5030');
      drawTemple('desert-int-brazier-stand', desertV2X(1568 - 19), desertV2Y(314), 39, 51, '#6a5030');
      drawTempleSheet('desert-ext-entrance-spill-sheet', ex, ey, 4, 573, 336, 8, 0, false);
      drawDesertSafetyBlock();
      drawDoorPillar();
    }

    function drawTempleExitWorld() {
      const L = DESERT_INTERIOR;
      const cam = state.camsX || 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(L.endWall.x - cam, -4000, 5200, 9000);
      ctx.clip();
      ctx.save();
      ctx.translate(-DESERT_V2_ORIGIN_X, L.runY - state.groundY);
      drawDesertBg();
      if (typeof drawDesertStrata === 'function') drawDesertStrata(state.camsX || 0);
      ctx.restore();
      const savedCam = state.camsX;
      const savedGround = state.groundY;
      state._oasisExitPlates = true;
      state.camsX = (savedCam || 0) + DESERT_V2_ORIGIN_X;
      state.groundY = L.runY;
      if (typeof drawOasisBands === 'function') drawOasisBands();
      state.camsX = savedCam;
      state.groundY = savedGround;
      state._oasisExitPlates = false;
      ctx.restore();
    }

    function templeLiftFrame(lift) {
      const steps = [0, 27, 63, 102, 141, 180];
      let fi = 0;
      for (let i = 0; i < steps.length; i++) if ((lift || 0) >= steps[i]) fi = i;
      return fi;
    }

    function drawTempleSheetIndex(name, x, y, frames, fw, fh, fi) {
      const img = templeArt(name);
      const frame = Math.max(0, Math.min(frames - 1, fi | 0));
      const sx = Math.round(x - (state.camsX || 0));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (templeReady(img)) {
        const sw = Math.floor(img.naturalWidth / frames) || fw;
        const sh = img.naturalHeight || fh;
        ctx.drawImage(img, frame * sw, 0, sw, sh, sx, Math.round(y), fw, fh);
      }
      ctx.restore();
    }

    function drawDoorwayBrick(L) {
      const img = templeArt('desert-int-wall-tile-b');
      const x = L.endWall.x;
      const w = L.endWall.w;
      const cam = state.camsX || 0;
      const top = 0;
      const bottom = L.floorY;
      ctx.imageSmoothingEnabled = false;
      if (templeReady(img)) {
        const th = img.naturalHeight || 384;
        const sw = Math.min(w, img.naturalWidth || w);
        let y = top;
        while (y < bottom - 0.5) {
          const rows = Math.min(th, bottom - y);
          ctx.drawImage(img, 0, 0, sw, rows, Math.round(x - cam), Math.round(y), w, rows);
          y += rows;
        }
      } else {
        ctx.fillStyle = '#6a5470';
        ctx.fillRect(Math.round(x - cam), top, w, bottom - top);
      }
    }

    function drawEndWall(room) {
      const L = DESERT_INTERIOR;
      const x = L.endWall.x;
      const w = L.endWall.w;
      const h = L.endWall.h;
      const cam = state.camsX || 0;
      const lift = room && room.latched ? room.lift || 0 : 0;
      if (lift <= 0) {
        state._templeLiftFrame = 0;
        state._templeDoor = 'closed';
        drawTemple('desert-int-endwall-closed', x, 0, w, h, '#4a3828');
        return;
      }
      drawDoorwayBrick(L);
      state._templeDoor = lift >= 180 ? 'open' : 'lift';
      state._templeLiftFrame = Math.round((lift / 180) * 5);
      const closed = templeArt('desert-int-endwall-closed');
      if (lift < 180 && templeReady(closed)) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.round(x - cam), 357, w, L.floorY - 357);
        ctx.clip();
        drawTemple('desert-int-endwall-closed', x, -lift, w, h, '#4a3828');
        ctx.restore();
      }
      const upper = templeArt('desert-int-endwall-upper');
      if (templeReady(upper)) {
        drawTemple('desert-int-endwall-upper', x, 0, w, h, '#4a3828');
      } else {
        ctx.fillStyle = '#4a3828';
        ctx.fillRect(Math.round(x - cam), 0, w, 357);
      }
    }

    function goldButtonSheet(file) {
      state._goldBtn = state._goldBtn || {};
      if (!state._goldBtn[file]) state._goldBtn[file] = loadExactPng(file);
      const img = state._goldBtn[file];
      return img && img.complete && img.naturalWidth > 2 ? img : null;
    }

    function drawGoldBarButton(plate, room) {
      state._goldButtonBands = 0;
      state._goldButtonArcs = 0;
      const t = room && room.latched ? (Date.now() - (room.t0 || Date.now())) / 1000 : 0;
      let file = 'int-gold-button2-idle-glow-sheet.png';
      let fi = Math.floor(Date.now() / 125) % 8;
      let phase = 'idle';
      if (room && room.latched && t < 0.3) {
        file = 'int-gold-button2-press-sheet.png';
        fi = Math.min(5, Math.floor(t * 20));
        phase = 'press';
      } else if (room && room.latched) {
        file = 'int-gold-button2-pressed-idle-sheet.png';
        fi = Math.floor((t - 0.3) * 6) % 4;
        phase = 'pressed';
      }
      state._goldButtonPhase = phase;
      state._goldButtonFrame = fi;
      state._goldButtonFile = file;
      const img = goldButtonSheet(file);
      if (!img) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        fi * 120,
        0,
        120,
        54,
        Math.round(plate.x - (state.camsX || 0)),
        414,
        120,
        54
      );
      ctx.restore();
    }

    function drawGoldButtonHalo(plate, pressed) {
      const cam = state.camsX || 0;
      const top = interiorTop(plate);
      const snap = (n) => Math.round(n / 3) * 3;
      const bands = pressed
        ? [
            { pad: 18, rise: 27, tone: 'rgb(110, 76, 28)' },
            { pad: 12, rise: 18, tone: 'rgb(150, 106, 36)' },
            { pad: 6, rise: 12, tone: 'rgb(196, 140, 48)' },
            { pad: 3, rise: 6, tone: 'rgb(255, 230, 140)' },
          ]
        : [
            { pad: 9, rise: 12, tone: 'rgb(110, 76, 28)' },
            { pad: 6, rise: 9, tone: 'rgb(150, 106, 36)' },
            { pad: 3, rise: 6, tone: 'rgb(196, 140, 48)' },
          ];
      state._goldButtonBands = bands.length;
      state._goldButtonArcs = 0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = false;
      const x0 = snap(plate.x - cam);
      const x1 = snap(plate.x + plate.w - cam);
      const y0 = snap(top);
      for (let i = 0; i < bands.length; i++) {
        const band = bands[i];
        const left = snap(x0 - band.pad);
        const right = snap(x1 + band.pad);
        const gy = snap(y0 - band.rise);
        ctx.fillStyle = band.tone;
        ctx.fillRect(left + 3, gy, Math.max(3, right - left - 6), Math.max(3, snap(band.rise) - 3));
        ctx.fillRect(left, gy + 3, snap(band.pad), snap(9));
        ctx.fillRect(right - snap(band.pad), gy + 3, snap(band.pad), snap(9));
      }
      ctx.restore();
    }

    function templeSlideTilt() {
      const drop = DESERT_INTERIOR.runY - DESERT_INTERIOR.floorY;
      const run = DESERT_INTERIOR.rampRun;
      const tunnel = Math.atan2(drop, run);
      const art = (7 * Math.PI) / 180;
      return tunnel - art;
    }

    function templeTiltedSlide(sheet) {
      if (!sheet || !sheet.complete || sheet.naturalWidth <= 2) return null;
      state._templeTilt = state._templeTilt || {};
      const key = sheet.src || 'slide';
      if (state._templeTilt[key]) return state._templeTilt[key];
      const fw = 176;
      const fh = 128;
      const pivotX = 84;
      const pivotY = 120;
      const frames = Math.max(1, Math.floor(sheet.naturalWidth / fw));
      const theta = templeSlideTilt();
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const corners = [
        [-pivotX, -pivotY],
        [fw - pivotX, -pivotY],
        [-pivotX, fh - pivotY],
        [fw - pivotX, fh - pivotY],
      ];
      let minX = 0;
      let minY = 0;
      let maxX = 0;
      let maxY = 0;
      corners.forEach((pt) => {
        const rx = pt[0] * c - pt[1] * s;
        const ry = pt[0] * s + pt[1] * c;
        if (rx < minX) minX = rx;
        if (ry < minY) minY = ry;
        if (rx > maxX) maxX = rx;
        if (ry > maxY) maxY = ry;
      });
      const pad = 2;
      const left = Math.floor(minX) - pad;
      const top = Math.floor(minY) - pad;
      const cw = Math.ceil(maxX) + pad - left;
      const ch = Math.ceil(maxY) + pad - top;
      const cells = [];
      for (let i = 0; i < frames; i++) {
        const tile = document.createElement('canvas');
        tile.width = cw;
        tile.height = ch;
        const g = tile.getContext('2d');
        if (!g) return null;
        g.imageSmoothingEnabled = false;
        g.translate(-left, -top);
        g.rotate(theta);
        g.imageSmoothingEnabled = false;
        g.drawImage(sheet, i * fw, 0, fw, fh, -pivotX, -pivotY, fw, fh);
        cells.push(tile);
      }
      const pack = { cells: cells, pivotX: -left, pivotY: -top, theta: theta };
      state._templeTilt[key] = pack;
      return pack;
    }

    function drawTempleSlidePose(px, py, pw, ph) {
      const a = state.attackSlide;
      if (!a) return false;
      const navy = state.char !== 'b';
      const stand = a.phase === 'stand';
      const tilted = !stand && !!a.ramp;
      const t = a.t || 0;
      let fi = 2;
      if (stand) fi = Math.min(4, Math.floor(t / 100));
      else if (!a.flat) fi = t < 100 ? 0 : t < 200 ? 1 : 2;
      const sheet = stand
        ? navy
          ? state.rockSlideV2StandNavy
          : state.rockSlideV2Stand
        : navy
          ? state.rockSlideV2Navy
          : state.rockSlideV2;
      state._templeSlideArt = stand ? 'stand' : 'rock-v2';
      state._templeSlideFrame = fi;
      state._templeSlideRotated = tilted;
      state._templeSlideTilt = tilted ? templeSlideTilt() : 0;
      if (!sheet || !sheet.complete || sheet.naturalWidth <= 2) return true;
      const feetX = px + pw * 0.5;
      const feetY = py + ph;
      ctx.imageSmoothingEnabled = false;
      if (tilted) {
        const pack = templeTiltedSlide(sheet);
        if (!pack || !pack.cells[fi]) return true;
        ctx.drawImage(pack.cells[fi], Math.round(feetX - pack.pivotX), Math.round(feetY - pack.pivotY));
        return true;
      }
      ctx.drawImage(sheet, fi * 176, 0, 176, 128, Math.round(feetX - 84), Math.round(feetY - 120), 176, 128);
      return true;
    }

    function templeCoinFrame(coin, dw, dh, back) {
      const sprReady = !!(state.deckCoinSprite && state.deckCoinSprite.complete && state.deckCoinSprite.naturalWidth > 8);
      const key = dw + 'x' + dh + (back ? 'b' : 'f');
      state._tokenCoinFrames = state._tokenCoinFrames || {};
      if (sprReady && state._tokenCoinFrames[key]) return state._tokenCoinFrames[key];
      const pad = 5;
      const c = document.createElement('canvas');
      c.width = dw + pad * 2;
      c.height = dh + pad * 2;
      const g = c.getContext('2d');
      if (!g) return null;
      g.imageSmoothingEnabled = false;
      const spr = (typeof coinKeyedSprite === 'function' && coinKeyedSprite()) || state.deckCoinSprite;
      if (spr && (spr.complete || spr.width > 8) && (spr.naturalWidth || spr.width) > 8) {
        g.drawImage(spr, 0, 0, spr.naturalWidth || spr.width, spr.naturalHeight || spr.height, pad, pad, dw, dh);
      } else {
        g.fillStyle = '#e8b028';
        g.fillRect(pad + Math.floor(dw * 0.12), pad + Math.floor(dh * 0.08), Math.max(1, dw - Math.floor(dw * 0.24)), dh - Math.floor(dh * 0.16));
      }
      const data = g.getImageData(0, 0, c.width, c.height);
      const src = data.data;
      const glow = g.createImageData(c.width, c.height);
      const o = glow.data;
      const bands = [
        [255, 246, 208, 230],
        [255, 214, 120, 200],
        [226, 168, 48, 160],
        [184, 124, 32, 110],
      ];
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (src[(y * c.width + x) * 4 + 3] > 40) continue;
          let band = 0;
          for (let k = 1; k <= 4 && !band; k++) {
            for (let yy = y - k; yy <= y + k && !band; yy++) {
              for (let xx = x - k; xx <= x + k; xx++) {
                if (Math.max(Math.abs(xx - x), Math.abs(yy - y)) !== k) continue;
                if (xx < 0 || yy < 0 || xx >= c.width || yy >= c.height) continue;
                if (src[(yy * c.width + xx) * 4 + 3] > 40) band = k;
              }
            }
          }
          if (!band) continue;
          const col = bands[band - 1];
          const i = (y * c.width + x) * 4;
          o[i] = col[0];
          o[i + 1] = col[1];
          o[i + 2] = col[2];
          o[i + 3] = col[3];
        }
      }
      const coinLayer = document.createElement('canvas');
      coinLayer.width = c.width;
      coinLayer.height = c.height;
      const cg = coinLayer.getContext('2d');
      cg.imageSmoothingEnabled = false;
      cg.putImageData(data, 0, 0);
      const glowLayer = document.createElement('canvas');
      glowLayer.width = c.width;
      glowLayer.height = c.height;
      const gg = glowLayer.getContext('2d');
      gg.putImageData(glow, 0, 0);
      const pack = { coin: coinLayer, glow: glowLayer, pad: pad };
      if (sprReady) state._tokenCoinFrames[key] = pack;
      return pack;
    }

    function drawTempleTokenCoin(coin) {
      if (!coin || coin.collected) return;
      const squash = coin.spinHold != null
        ? coin.spinHold
        : Math.cos((Date.now() / 1000) * ((Math.PI * 2) / 1.7));
      const dw = Math.max(2, Math.round((coin.w || 60) * Math.max(0.08, Math.abs(squash))));
      const dh = Math.round(coin.h || 60);
      const pack = templeCoinFrame(coin, dw, dh, squash < 0);
      const dx = Math.round(coin.x - (state.camsX || 0) + (coin.w - dw) * 0.5);
      const dy = Math.round(coin.y);
      const spr = (typeof coinKeyedSprite === 'function' && coinKeyedSprite()) || state.deckCoinSprite;
      const glow = spr && softGlowSprite('token-coin', spr, 0, 0, spr.naturalWidth || spr.width, spr.naturalHeight || spr.height, coin.w || 60, coin.h || 60, '#ffd56a');
      // Temple clips once the coin top clears the block. The jungle coin also
      // clips while it is still entirely inside, so it never draws in front.
      const coinH = coin.h || 60;
      const emerging = coin.blockTop != null && (
        coin.jungle ? coin.y + coinH > coin.blockTop + 0.5 : dy < coin.blockTop
      );
      ctx.save();
      if (emerging) {
        ctx.beginPath();
        ctx.rect(-8000, -8000, 24000, coin.blockTop + 8000);
        ctx.clip();
      }
      ctx.imageSmoothingEnabled = false;
      if (glow) {
        const pad = glow._pad || 0;
        const gw = Math.max(2, Math.round(((coin.w || 60) + pad * 2) * Math.max(0.08, Math.abs(squash))));
        const gh = Math.round((coin.h || 60) + pad * 2);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          glow,
          Math.round(coin.x - (state.camsX || 0) + (coin.w || 60) * 0.5 - gw * 0.5),
          Math.round(coin.y - pad),
          gw,
          gh
        );
      }
      ctx.imageSmoothingEnabled = false;
      if (pack) {
        ctx.drawImage(pack.coin, dx - pack.pad, dy - pack.pad);
        ctx.restore();
        return;
      }
      ctx.fillStyle = '#e8b028';
      ctx.beginPath();
      ctx.ellipse(dx + dw * 0.5, dy + dh * 0.5, dw * 0.5, dh * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawDesertTempleFrame() {
      const cssW = viewW();
      const cssH = viewH();
      const dpr = state.dpr || 1;
      const camX = Math.round(state.camsX || 0);
      const camY = Math.round(state.camsY || 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#4a3828';
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cssW, cssH);
      ctx.clip();
      ctx.scale(viewZoom(), viewZoom());
      ctx.imageSmoothingEnabled = false;
      ctx.translate(0, -camY);
      const room = state.desertRoom;
      const L = DESERT_INTERIOR;
      const savedCamX = state.camsX;
      const savedCamY = state.camsY;
      state.camsX = camX;
      state.camsY = camY;
      ctx.fillStyle = '#4a3828';
      ctx.fillRect(camX - 80, camY - 80, worldViewW() + 160, worldViewH() + 160);
      drawTempleExitWorld();
      let x = 0;
      while (x < L.endWall.x) {
        drawTemple('desert-ext-step-fill-tile', x, -200, 192, 78, '#5a4630');
        x += 192;
      }
      drawInteriorWalls();
      drawInteriorEntryWall();
      L.missing.forEach((d) => drawTemple('desert-int-missing-block', d.x, d.y, 78, 33, '#3a2a22'));
      L.pillars.forEach(drawTemplePillar);
      state._drawnGlows = [];
      templeFlames().forEach((f, k) => {
        if (!flameArtReady(k)) return;
        state._drawnGlows.push({ x: f.x, y: f.y - 56 });
        drawFlameHalo(f.x, f.y - 56, k);
        drawTemple('desert-int-torch-sconce', f.x - 13, f.y, 27, 21, '#c4a060');
      });
      for (let row = 0; row < 14; row++) {
        const y = L.floorY + row * 63;
        for (let fx = 0; fx < L.endWall.x; fx += 624) {
          const cols = Math.min(624, L.endWall.x - fx);
          drawTemple('desert-int-floor-strip', fx, y, cols, 63, '#c4a574');
        }
      }
      L.pits.forEach((pit) => drawTemple('desert-int-spike-pit', pit.x, L.floorY, pit.w, 63, '#4a3038'));
      L.blocks.forEach((b) => drawTemple(b.art, b.x, interiorTop(b), b.w, b.rise, '#c4a574'));
      L.drifts.forEach((d) => drawTemple('desert-int-sand-drift-' + d.size, d.x, L.floorY - d.h, d.w, d.h, '#e6d2a8'));
      drawTemple(L.stepUp.art, L.stepUp.x, interiorTop(L.stepUp), L.stepUp.w, L.stepUp.rise, '#c4a574');
      drawTemple('desert-int-dais-cap-left', L.dais.x, interiorTop(L.dais), L.dais.cap, L.dais.rise, '#b89258');
      drawTemple('desert-int-dais-tile', L.dais.x + L.dais.cap, interiorTop(L.dais), L.dais.w - L.dais.cap * 2, L.dais.rise, '#d8b483');
      drawTemple('desert-int-dais-cap-right', L.dais.x + L.dais.w - L.dais.cap, interiorTop(L.dais), L.dais.cap, L.dais.rise, '#b89258');
      drawTemple(L.stepDown.art, L.stepDown.x, interiorTop(L.stepDown), L.stepDown.w, L.stepDown.rise, '#c4a574');
      drawGoldOutline('desert-int-sarcophagus', L.sarcophagus.x, L.sarcophagus.y, L.sarcophagus.w, L.sarcophagus.h);
      drawTemple('desert-int-sarcophagus', L.sarcophagus.x, L.sarcophagus.y, L.sarcophagus.w, L.sarcophagus.h, '#e6d7a4');
      L.treasure.forEach((t) => {
        drawGoldOutline('desert-int-treasure-' + t.id, t.x, t.y, t.w, t.h);
        drawTemple('desert-int-treasure-' + t.id, t.x, t.y, t.w, t.h, '#e2b43a');
      });
      const plate = interiorBlock('plus87');
      if (plate) drawGoldBarButton(plate, room);
      drawTempleSnakes();
      const camNow = state.camsX || 0;
      (state.templeBlocks || []).forEach((b) => {
        if (typeof drawAnkhBlock === 'function') drawAnkhBlock(b, camNow, DESERT_INTERIOR.floorY - 188);
      });
      if (typeof drawCityChocolate === 'function') drawCityChocolate();
      if (state.templeTokenCoin) drawTempleTokenCoin(state.templeTokenCoin);
      drawExitBack(L);
      drawEndWall(room);
      drawExitRamp(L);
      ensureDesertPatrols().forEach(drawDesertPatrol);
      const p = state.player;
      if (p && p.visible !== false) {
        const px = p.x - state.camsX;
        if (!(state.attackSlide && drawTempleSlidePose(px, p.y, p.w, p.h))) {
          state._templeSlideArt = '';
          drawSideCharacter(px, p.y, p.w, p.h);
        }
      }
      drawExitRoof(L);
      state._drawnFlames = [];
      templeFlames().forEach((f, k) => {
        if (!flameArtReady(k)) return;
        state._drawnFlames.push({ x: f.x, y: f.y - 56 });
        drawTempleSheet(flameSheetName(k), f.x - 19, f.y - 56, 4, 39, 57, 10, k, false);
      });
      state.camsX = savedCamX;
      state.camsY = savedCamY;
      ctx.restore();
      if (room && (room.phase === 'in' || room.phase === 'leave')) {
        const u = Math.max(0, Math.min(1, (room.fade || 0) / TEMPLE_FADE_MS));
        const alpha = room.phase === 'leave' ? u : 1 - u;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      if (typeof drawCoinFly === 'function') drawCoinFly();
      if (typeof drawBacktrackMsg === 'function') drawBacktrackMsg();
      drawPixelHud();
    }
    // Desert oasis bike track. v2 only, after the temple stand-up.
    // Track x 0 is the start barrier. Heights are px above the run-out ground.

    const OASIS_SPAWN_X = -2600;
    const OASIS_FLAG_X = 14820;
    const OASIS_END_X = 14900;
    // The landing settles here. Everything after it was a flat runout, then a blend with no floor.
    const OASIS_RUNOUT_X = 11680;
    // Last authored oasis foreground tile ends here. The join floor tucks under it.
    const OASIS_FG_END = 11632;
    // The ramp reaches the jungle ground line here, then stays flat so the two
    // foregrounds share one whole-pixel row where they meet.
    const OASIS_FLAT_X = 11920;
    const OASIS_JOIN_X = 12160;
    // Full cruise eases off across the flat. 44 ticks is about 220px, so a
    // full-speed bike is stopped before the jungle art starts.
    const OASIS_BRAKE_TICKS = 44;
    const OASIS_ART = {
      'item-block-active': { scale: 1, w: 72, h: 72 },
      'item-block-used': { scale: 1, w: 72, h: 72 },
      'band-far': { scale: 4, w: 1680, h: 188 },
      'band-mid1': { scale: 4, w: 1680, h: 256 },
      'band-mid2': { scale: 4, w: 1680, h: 448 },
      'waterfall-cliff': { scale: 4, w: 500, h: 584 },
      'bike-riderless': { scale: 1, w: 130, h: 70 },
      'bike-rider': { scale: 1, w: 130, h: 120 },
      'bike-rider-navy': { scale: 1, w: 130, h: 120 },
      scorpion: { scale: 1, w: 80, h: 40 },
    };
    function whipSheetUrl(file) {
      const listed = listedArtUrl(file);
      if (listed) return listed;
      const scripts = document.querySelectorAll('script[src*="cc-ps1-game"]');
      for (const s of scripts) {
        if (!s.src) continue;
        return s.src.replace(/cc-ps1-game[^/?#]*/, file);
      }
      return '';
    }

    function bikeArt(file) {
      state._bikeArt = state._bikeArt || {};
      if (!state._bikeArt[file]) {
        if (String(file).indexOf('whip-rider-bike-sheet') >= 0) {
          const img = new Image();
          img.decoding = 'async';
          const url = whipSheetUrl(file);
          if (url && url.indexOf('data:') !== 0) img.crossOrigin = 'anonymous';
          img.src = url;
          state._bikeArt[file] = img;
        } else {
          state._bikeArt[file] = loadExactPng(file);
        }
      }
      const img = state._bikeArt[file];
      return img && img.complete && img.naturalWidth > 2 ? img : null;
    }
    const OASIS_BAYER = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];
    const OASIS6_X0 = -2704;

    const OASIS7_PIECES = [["oasis7-deco-00.png", -656, -120, 1024, 72, 2, 1, 0, 1, 0], ["oasis7-deco-01.png", 368, -112, 1024, 56, 2, 1, 0, 1, 0], ["oasis7-deco-02.png", 3440, -112, 1024, 56, 2, 1, 0, 1, 0], ["oasis7-waterfall-0.png", 10332, -572, 500, 584, 3, 1, 0, 6, 6], ["oasis7-waterfall-1.png", 10332, -572, 500, 584, 3, 1, 1, 6, 6], ["oasis7-waterfall-2.png", 10332, -572, 500, 584, 3, 1, 2, 6, 6], ["oasis7-waterfall-3.png", 10332, -572, 500, 584, 3, 1, 3, 6, 6], ["oasis7-waterfall-4.png", 10332, -572, 500, 584, 3, 1, 4, 6, 6], ["oasis7-waterfall-5.png", 10332, -572, 500, 584, 3, 1, 5, 6, 6], ["oasis7-water-jump1-0.png", 1692, -68, 504, 548, 4, 1, 0, 6, 6], ["oasis7-water-jump1-1.png", 1692, -68, 504, 548, 4, 1, 1, 6, 6], ["oasis7-water-jump1-2.png", 1692, -68, 504, 548, 4, 1, 2, 6, 6], ["oasis7-water-jump1-3.png", 1692, -68, 504, 548, 4, 1, 3, 6, 6], ["oasis7-water-jump1-4.png", 1692, -68, 504, 548, 4, 1, 4, 6, 6], ["oasis7-water-jump1-5.png", 1692, -68, 504, 548, 4, 1, 5, 6, 6], ["oasis7-water-jump2-0.png", 4052, -68, 504, 548, 4, 1, 0, 6, 6], ["oasis7-water-jump2-1.png", 4052, -68, 504, 548, 4, 1, 1, 6, 6], ["oasis7-water-jump2-2.png", 4052, -68, 504, 548, 4, 1, 2, 6, 6], ["oasis7-water-jump2-3.png", 4052, -68, 504, 548, 4, 1, 3, 6, 6], ["oasis7-water-jump2-4.png", 4052, -68, 504, 548, 4, 1, 4, 6, 6], ["oasis7-water-jump2-5.png", 4052, -68, 504, 548, 4, 1, 5, 6, 6], ["oasis7-water-stepup-0.png", 5956, -68, 480, 548, 4, 1, 0, 6, 6], ["oasis7-water-stepup-1.png", 5956, -68, 480, 548, 4, 1, 1, 6, 6], ["oasis7-water-stepup-2.png", 5956, -68, 480, 548, 4, 1, 2, 6, 6], ["oasis7-water-stepup-3.png", 5956, -68, 480, 548, 4, 1, 3, 6, 6], ["oasis7-water-stepup-4.png", 5956, -68, 480, 548, 4, 1, 4, 6, 6], ["oasis7-water-stepup-5.png", 5956, -68, 480, 548, 4, 1, 5, 6, 6], ["oasis7-water-stepdown-0.png", 7780, -248, 420, 728, 4, 1, 0, 6, 6], ["oasis7-water-stepdown-1.png", 7780, -248, 420, 728, 4, 1, 1, 6, 6], ["oasis7-water-stepdown-2.png", 7780, -248, 420, 728, 4, 1, 2, 6, 6], ["oasis7-water-stepdown-3.png", 7780, -248, 420, 728, 4, 1, 3, 6, 6], ["oasis7-water-stepdown-4.png", 7780, -248, 420, 728, 4, 1, 4, 6, 6], ["oasis7-water-stepdown-5.png", 7780, -248, 420, 728, 4, 1, 5, 6, 6], ["oasis7-water-jump3-0.png", 10300, -164, 560, 644, 4, 1, 0, 6, 6], ["oasis7-water-jump3-1.png", 10300, -164, 560, 644, 4, 1, 1, 6, 6], ["oasis7-water-jump3-2.png", 10300, -164, 560, 644, 4, 1, 2, 6, 6], ["oasis7-water-jump3-3.png", 10300, -164, 560, 644, 4, 1, 3, 6, 6], ["oasis7-water-jump3-4.png", 10300, -164, 560, 644, 4, 1, 4, 6, 6], ["oasis7-water-jump3-5.png", 10300, -164, 560, 644, 4, 1, 5, 6, 6], ["oasis7-fg-00.png", -2704, 0, 1024, 480, 5, 1, 0, 1, 0], ["oasis7-fg-01.png", -1680, 0, 1024, 480, 5, 1, 0, 1, 0], ["oasis7-fg-02.png", -656, -60, 1024, 540, 5, 1, 0, 1, 0], ["oasis7-fg-03.png", 368, -80, 1024, 560, 5, 1, 0, 1, 0], ["oasis7-fg-04.png", 1392, -160, 1024, 640, 5, 1, 0, 1, 0], ["oasis7-fg-05.png", 2416, -108, 1024, 588, 5, 1, 0, 1, 0], ["oasis7-fg-06.png", 3440, -160, 1024, 640, 5, 1, 0, 1, 0], ["oasis7-fg-07.png", 4464, -136, 1024, 616, 5, 1, 0, 1, 0], ["oasis7-fg-08.png", 5488, -260, 1024, 740, 5, 1, 0, 1, 0], ["oasis7-fg-09.png", 6512, -256, 1024, 560, 5, 1, 0, 1, 0], ["oasis7-fg-10.png", 7536, -300, 1024, 716, 5, 1, 0, 1, 0], ["oasis7-fg-11.png", 8560, -260, 1024, 740, 5, 1, 0, 1, 0], ["oasis7-fg-12.png", 9584, -428, 1024, 712, 5, 1, 0, 1, 0], ["oasis7-fg-13.png", 10608, -360, 1024, 768, 5, 1, 0, 1, 0], ["oasis7-fg-14.png", 11632, -136, 1024, 548, 5, 1, 0, 1, 0], ["oasis7-fg-15.png", 12656, -132, 1024, 544, 5, 1, 0, 1, 0], ["oasis7-fg-16.png", 13680, -132, 204, 544, 5, 1, 0, 1, 0], ["oasis7-ramp-chevrons-jump1.png", 1132, -164, 575, 172, 6, 1, 0, 1, 0], ["oasis7-ramp-chevrons-jump2.png", 3492, -164, 575, 172, 6, 1, 0, 1, 0], ["oasis7-ramp-chevrons-stepup.png", 5478, -164, 495, 172, 6, 1, 0, 1, 0], ["oasis7-ramp-chevrons-stepdown.png", 7422, -304, 375, 132, 6, 1, 0, 1, 0], ["oasis7-ramp-chevrons-jump3.png", 9622, -432, 693, 240, 6, 1, 0, 1, 0]];

    function oasis7Pieces() {
      return OASIS7_PIECES.map((q) => ({
        file: q[0], x: q[1], y: q[2], w: q[3], h: q[4],
        draw_order: q[5], parallax: q[6], frame: q[7], frames: q[8], fps: q[9],
      }));
    }

    function oasis6Ensure() {
      if (!state._oasis6Pieces) {
        state._oasis6Pieces = oasis7Pieces();
        state._oasis6Pieces.forEach((q) => oasis6Img(q.file));
        oasis6Img('oasis7-bg-far.png');
        oasis6Img('oasis7-bg-mid.png');
        oasis6Img('int-ankh-block-dark-idle.png');
        oasis6Img('int-ankh-block-glow-on-sheet.png');
        oasis6Img('int-ankh-block-lit-idle-sheet.png');
        oasis6Img('int-ankh-block-lit.png');
      }
      if (state._oasis6Ready || state._oasis6Loading) return;
      const rideUrl = listedArtUrl('oasis7-profile.json');
      if (!rideUrl || typeof fetch !== 'function') return;
      state._oasis6Loading = true;
      fetch(rideUrl).then((res) => res.json()).then((profile) => {
        if (!profile || !profile.ride) {
          state._oasis6Loading = false;
          return;
        }
        state._oasis6Ride = oasisSmoothRide(profile.ride);
        state._oasis6X0 = profile.x0;
        state._oasis6Death = profile.death;
        state._oasis6Ready = true;
      }).catch(() => {
        state._oasis6Loading = false;
      });
    }

    function oasisOn() {
      return DESERT_OASIS && DESERT_LAYOUT === 'v2';
    }

    function oasisCoveringView() {
      if (!oasisOn() || state.desertRoom) return false;
      const left = oasisTrackX(state.camsX || 0);
      const right = left + worldViewW();
      return left > -3200 && left < OASIS_JOIN_X;
    }

    function oasisOriginX() {
      return DESERT_V2_ORIGIN_X + 9562;
    }

    function oasisGroundY() {
      return state.groundY;
    }

    function oasisWorldX(trackX) {
      return oasisOriginX() + trackX;
    }

    function oasisTrackX(worldX) {
      return worldX - oasisOriginX();
    }

    function oasisFlagWorldX() {
      return oasisWorldX(OASIS_FLAG_X);
    }

    function oasisSegs() {
      return [
        { kind: 'flat', x0: -4000, x1: 412, h: 0 },
        { kind: 'kicker', x0: 412, x1: 1780, base: 0, kh: 360 },
        { kind: 'notch', x0: 1780, x1: 2061, floor: 0, wall: 360 },
        { kind: 'landing', x0: 2061, x1: 2680, base: 0, lh: 360 },
        { kind: 'flat', x0: 2680, x1: 3140, h: 0 },
        { kind: 'kicker', x0: 3140, x1: 4280, base: 0, kh: 360 },
        { kind: 'water', x0: 4280, x1: 4637, surface: -45, wall: 360 },
        { kind: 'landing', x0: 4637, x1: 5280, base: 0, lh: 360 },
        { kind: 'flat', x0: 5280, x1: 6500, h: 0 },
        { kind: 'hill', x0: 6500, x1: 7300, base: 0, rise: 120 },
        { kind: 'flat', x0: 7300, x1: 8700, h: 120 },
        { kind: 'hill', x0: 8700, x1: 9600, base: 120, rise: 160 },
        { kind: 'flat', x0: 9600, x1: 9836, h: 280 },
        { kind: 'kicker', x0: 9836, x1: 11080, base: 280, kh: 360 },
        { kind: 'water', x0: 11080, x1: 11399, surface: 235, wall: 640 },
        { kind: 'landing', x0: 11399, x1: 12040, base: 280, lh: 360 },
        { kind: 'flat', x0: 12040, x1: 13100, h: 280 },
        { kind: 'hill', x0: 13100, x1: 14100, base: 280, rise: 220 },
        { kind: 'flat', x0: 14100, x1: OASIS_END_X, h: 500 },
      ];
    }

    function oasisSeg(xt) {
      const segs = oasisSegs();
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (xt >= s.x0 && xt < s.x1) return s;
      }
      return segs[segs.length - 1];
    }

    // The authored ride is flat runs with 4px steps. Connect those steps into
    // the slope they came from. Real lips and gaps stay discontinuous.
    function oasisSmoothRide(ride) {
      const n = ride.length;
      const out = new Array(n);
      for (let i = 0; i < n; i++) out[i] = ride[i];
      const knots = [0];
      for (let i = 1; i < n; i++) {
        if (ride[i] !== ride[i - 1]) knots.push(i);
      }
      if (knots[knots.length - 1] !== n - 1) knots.push(n - 1);
      for (let k = 0; k < knots.length - 1; k++) {
        const a = knots[k];
        const b = knots[k + 1];
        const ha = ride[a];
        const hb = ride[b];
        if (ha == null || hb == null) continue;
        if (Math.abs(hb - ha) > 4) continue;
        const span = b - a;
        if (span <= 0) continue;
        for (let i = a; i <= b; i++) {
          const u = (i - a) / span;
          out[i] = ha + (hb - ha) * u;
        }
      }
      return out;
    }

    function oasisRideY(xt) {
      const ride = state._oasis6Ride;
      if (!ride) return null;
      const x0 = state._oasis6X0 == null ? OASIS6_X0 : state._oasis6X0;
      const f = xt - x0;
      const i = Math.floor(f);
      if (i < 0 || i >= ride.length) return null;
      const a = ride[i];
      if (a == null) return null;
      const b = i + 1 < ride.length ? ride[i + 1] : a;
      if (b == null) return a;
      const u = f - i;
      return a + (b - a) * u;
    }

    function oasisJoinStartH() {
      if (state._oasisJoinH0 != null) return state._oasisJoinH0;
      if (!state._oasis6Ready) return 97;
      const y = oasisRideY(OASIS_RUNOUT_X - 2);
      if (y == null) return 97;
      const h = Math.max(0, -y);
      state._oasisJoinH0 = h;
      return h;
    }

    function oasisJoinHeight(xt) {
      if (xt < OASIS_RUNOUT_X) return null;
      if (xt >= OASIS_FLAT_X) return 0;
      const u = (xt - OASIS_RUNOUT_X) / (OASIS_FLAT_X - OASIS_RUNOUT_X);
      const s = u * u * (3 - 2 * u);
      return oasisJoinStartH() * (1 - s);
    }

    function oasisHeight(xt) {
      const joined = oasisJoinHeight(xt);
      if (joined != null) return joined;
      const y = oasisRideY(xt);
      if (y == null && !state._oasis6Ready && xt < 1220) return 0;
      if (y == null) return null;
      return -y;
    }

    function oasisRideable(xt) {
      if (xt >= OASIS_RUNOUT_X && xt <= OASIS_JOIN_X + 32) return true;
      if (oasisRideY(xt) != null) return true;
      return !state._oasis6Ready && xt < 1220;
    }

    function oasisOwns(p) {
      if (!oasisOn() || !p || state.desertRoom || p.swimming) return false;
      if (state.enteredCity) return false;
      const xt = oasisTrackX(p.x + p.w * 0.5);
      // After the dismount he is on foot, still on the oasis ground, until the
      // jungle floor is the same row. Walking past the join hands him over.
      if (state._oasisDismount) return xt >= OASIS_RUNOUT_X - 80 && xt < OASIS_JOIN_X;
      return xt >= -3200 && xt < OASIS_JOIN_X + 24;
    }

    function oasisImg() {
      return null;
    }

    function oasisPrepare() {
      if (!oasisOn()) return;
      const gy = oasisGroundY();
      const xs = [-2000, -1640, -1280, -920];
      state.oasisBlocks = xs.map((x, i) => ({
        i,
        x: oasisWorldX(x),
        track: x,
        used: i === 0,
        lit: i === 0,
        glowDone: i === 0,
        glowT: i === 0 ? 1000 : 0,
        bumpTick: 0,
        bumpT: 0,
      }));
      state.oasisScorpion = null;
      state.oasisParked = null;
      state.oasisMounted = false;
      state.oasisTrick = null;
      state.oasisTrickIndex = 0;
      state.oasisSpeed = 0;
      state.oasisVy = 0;
      state.oasisAir = false;
      state.oasisTilt = 0;
      state.oasisH = 0;
      state.oasisVyPrev = 0;
      state._bikeLook = 0;
      state.oasis = { deathTrack: null, crossed: false };
      oasisBuildDecor();
      oasisParkedImg();
      oasisPointerCursor();
    }

    function oasisRand(n) {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    function oasisBuildDecor() {
      const decor = [];
      const push = (kind, xt, edge) => {
        const s = oasisSeg(xt);
        if (!s || s.kind === 'water' || s.kind === 'notch') return;
        const h = oasisHeight(xt);
        if (h == null) return;
        const ahead = oasisHeight(xt + 8);
        if (ahead != null && Math.abs(ahead - h) / 8 > 0.14) return;
        decor.push({ kind, xt, edge });
      };
      for (let x = -250; x < 7200; x += 96) {
        const g = Math.max(0, Math.min(1, (x - 1600) / 9400));
        if (oasisRand(x) < 1 - g * 1.1) push('fence', x, 'far');
      }
      for (let x = -250; x < 11000; x += 180 + Math.floor(oasisRand(x + 3) * 150)) {
        const g = Math.max(0, Math.min(1, (x - 1600) / 9400));
        if (oasisRand(x + 9) < 0.55 * (1 - 0.6 * g)) push(oasisRand(x + 4) < 0.5 ? 'hay' : 'tyre', x, 'far');
      }
      for (let x = 200; x < OASIS_END_X; x += 140) {
        const g = Math.max(0, Math.min(1, (x - 1600) / 9400));
        if (x > 1500 && oasisRand(x + 1) < 0.05 + 0.62 * g && x % 300 < 140) push('palm', x, 'far');
        if (oasisRand(x + 2) < 0.12 + 0.7 * g) push('plant', x, 'band');
        if (oasisRand(x + 8) < 0.4 * g) push('tuft', x, 'near');
      }
      [4280, 4637, 11080, 11399].forEach((lip) => {
        const dir = lip > 8000 ? -1 : 1;
        push('palm', lip + dir * 150, 'far');
      });
      state.oasisDecor = decor;
    }

    function oasisEnterFromTemple(p) {
      state.desertRoom = null;
      state.attackSlide = null;
      p.h = STAND_H;
      p.x = oasisWorldX(OASIS_SPAWN_X);
      p.y = oasisGroundY() - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.facing = 1;
      state._camFloor = p.y + p.h;
      state._standFloor = state._camFloor;
      if (!state.oasisBlocks) oasisPrepare();
    }

    function demoPlaceAtOasis() {
      if (!DEMO_STAGE_SKIPS || !oasisOn()) return;
      const p = state.player;
      if (!p) return;
      oasisEnterFromTemple(p);
      snapLockedCamera(p);
    }

    const BIKE_TRICKS = ['trick01-whip', 'trick02-whip'];
    const WHIP_AIR = [
      [1, 0, 0.0327],
      [2, 0.0327, 0.0653],
      [3, 0.0653, 0.1],
      [4, 0.1, 0.1429],
      [5, 0.1429, 0.1918],
      [6, 0.1918, 0.2388],
      [7, 0.2388, 0.2837],
      [8, 0.2837, 0.3347],
      [9, 0.3347, 0.4],
      [10, 0.4, 0.4694],
      [11, 0.4694, 0.5265],
      [12, 0.5265, 0.5796],
      [13, 0.5796, 0.6612],
      [14, 0.6612, 0.7898],
      [15, 0.7898, 0.9204],
      [16, 0.9204, 1],
    ];
    const WHIP_LAND_TICKS = [3, 4, 5, 6, 4];

    function bikeAir() {
      return BIKE_PRESETS[BIKE_PHYSICS_PRESET] || BIKE_PRESETS.default;
    }

    function bikeSlope(xt) {
      if (!oasisRideable(xt)) return 0;
      const a = oasisHeight(xt - 4);
      const b = oasisHeight(xt + 4);
      if (a == null || b == null) return 0;
      return (b - a) / 8;
    }

    function bikePredict(x, h, vy) {
      const air = bikeAir();
      let xx = x;
      let hh = h;
      let v = vy;
      for (let n = 1; n <= 400; n++) {
        xx += OASIS_BIKE.SPEED;
        v += air.grav;
        hh -= v;
        if (!oasisRideable(xx)) continue;
        const g = oasisHeight(xx);
        if (g != null && v > 0 && hh <= g) return { ticks: n, ang: Math.atan(bikeSlope(xx)) };
      }
      return { ticks: 120, ang: 0 };
    }

    function whipFrame(u, shortHop) {
      if (shortHop) {
        if (u < 0.25) return 1;
        if (u < 0.7) return 15;
        return 16;
      }
      if (u >= 1) return 16;
      for (let i = 0; i < WHIP_AIR.length; i++) {
        const row = WHIP_AIR[i];
        if (u >= row[1] && u < row[2]) return row[0];
      }
      return 16;
    }

    function whipAirFrame(u) {
      if (u <= 0) return 0;
      if (u >= 1) return 49;
      const clip = 0.33 + u * 2.45;
      return Math.max(1, Math.min(49, Math.round((clip - 0.3) / 0.05)));
    }

    function startBikeHop() {
      state.bikeTrick = { kind: 'hop', frame: 1, phase: 'air', ticks: 0, u: 0, landTick: 0 };
    }

    function oasisCountAir(x, h, up, speed) {
      let hh = h;
      let rise = up;
      let xx = x;
      for (let t = 1; t < 120; t++) {
        hh += rise;
        rise -= 0.62;
        xx += speed;
        const g = oasisHeight(xx);
        if (g != null && rise < 0 && hh <= g) return t;
      }
      return 65;
    }

    // Original whip: launch 19.15, gravity 0.62, air speed stays the cruise.
    // Trick02 only changes which cells play. The arc does not.
    function startBikeWhip(up, speed) {
      const p = state.player;
      const xt = oasisTrackX(p.x + p.w * 0.5);
      const ticks = oasisCountAir(xt, state.oasisH || 0, up, Math.abs(speed) || 10);
      const sheetI = state.oasisTrickIndex || 0;
      const sheet = BIKE_TRICKS[sheetI % BIKE_TRICKS.length];
      state.oasisTrickIndex = (sheetI + 1) % BIKE_TRICKS.length;
      const trick02 = sheet === 'trick02-whip';
      state.bikeTrick = {
        kind: 'whip',
        sheet: sheet,
        frame: 0,
        phase: 'air',
        ticks: 0,
        predicted: Math.max(2, ticks),
        touch: trick02 ? 72 : 50,
        last: trick02 ? 77 : 55,
        u: 0,
        landTick: 0,
      };
    }

    function oasis7Gap(nx) {
      const gaps = [
        [1700, 2188, false, 25],
        [4060, 4548, true, -44],
        [5966, 6426, false, 25],
        [7790, 8190, false, 205],
        [10308, 10848, true, 0],
      ];
      for (let i = 0; i < gaps.length; i++) {
        const g = gaps[i];
        if (nx >= g[0] && nx < g[1]) return { water: g[2], dieH: g[3] };
      }
      return null;
    }

    function oasisUnderBlock(xt) {
      const xs = [-2000, -1640, -1280, -920];
      for (let i = 0; i < xs.length; i++) {
        if (xt > xs[i] - 20 && xt < xs[i] + 92) return true;
      }
      return false;
    }

    function playBikeTrick(launchVy, takeoffAng) {
      const pred = bikePredict(oasisTrackX(state.player.x + state.player.w * 0.5), state.oasisH, launchVy);
      const shortHop = pred.ticks < 0.7 * 60;
      const list = BIKE_TRICKS;
      if (!shortHop && list.length) {
        const i = state.oasisTrickIndex || 0;
        state.oasisTrickIndex = (i + 1) % list.length;
      }
      state.bikeTrick = {
        ticks: 0,
        predicted: Math.max(1, pred.ticks),
        u: 0,
        launchAng: takeoffAng + (BIKE_POP_DEG * Math.PI) / 180,
        landAng: pred.ang,
        shortHop,
        phase: 'air',
        landTick: 0,
        crouch: 0,
      };
    }

    function beginOasisJungleDismount(p) {
      if (!p || state._oasisDismount) return;
      state._oasisDismount = true;
      state.oasisMounted = false;
      state.oasisAir = false;
      state.oasisSpeed = 0;
      state.oasisVy = 0;
      state.bikeTrick = null;
      state.oasisTrickIndex = 0;
      const xt = oasisTrackX(p.x + p.w * 0.5);
      const surf = oasisFeet(oasisHeight(xt) || 0);
      p.h = STAND_H;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.y = surf - p.h;
      p._standSurfaceY = surf;
      // One bike only: the dismount sheet draws it. The parked sprite is born
      // when that sheet finishes, then fades. A held d-pad is left held.
      const center = p.x + p.w * 0.5;
      const holdRight = !!state.keys.right;
      state.mount = {
        dir: -1,
        t: 0,
        dur: MOUNT_MS,
        facing: state.facing || 1,
        bikeX: center - 59,
        bikeY: surf - 56,
        bikeW: 118,
        bikeH: 56,
        surfaceY: surf,
        kind: 'bike',
        leaveBike: true,
        keepHold: holdRight,
      };
      state.power = null;
      state.pendingBike = false;
      pushInput('jungle_bike_off');
    }

    function oasisKill(reason) {
      const p = state.player;
      state.oasis = state.oasis || {};
      state.oasis.deathTrack = p ? oasisTrackX(p.x + p.w * 0.5) : 0;
      state.oasisMounted = false;
      state.oasisAir = false;
      state.bikeTrick = null;
      state.oasisTrickIndex = 0;
      state.oasisSplash = reason === 'water' ? { x: p.x, y: p.y, t: 0 } : null;
      loseTry(reason === 'water' ? 'pit' : reason || 'fall');
    }

    function oasisBlockTopY(block) {
      return oasisGroundY() - 260 - ((block && block.drawLift) || 0);
    }

    function oasisParkedFile() {
      return bikeOutfit('parked');
    }

    function oasisParkedImg() {
      const file = oasisParkedFile();
      bikeArt(file);
      return (state._bikeArt && state._bikeArt[file]) || null;
    }

    function oasisBikeMetrics(img) {
      if (!img || !img.complete || img.naturalWidth < 8) return null;
      const key = img.currentSrc || img.src || 'bike';
      state._oasisBikeMetrics = state._oasisBikeMetrics || {};
      if (state._oasisBikeMetrics[key]) return state._oasisBikeMetrics[key];
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      if (!g) return null;
      g.drawImage(img, 0, 0);
      let data;
      try {
        data = g.getImageData(0, 0, w, h).data;
      } catch (_) {
        return null;
      }
      let minX = w;
      let maxX = 0;
      let maxY = 0;
      const colBottom = new Array(w).fill(-1);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] < 40) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          colBottom[x] = y;
        }
      }
      if (maxX < minX) return null;
      let rear = minX;
      let front = maxX;
      for (let x = minX; x <= maxX; x++) {
        if (colBottom[x] >= maxY - 2) {
          rear = x;
          break;
        }
      }
      for (let x = maxX; x >= minX; x--) {
        if (colBottom[x] >= maxY - 2) {
          front = x;
          break;
        }
      }
      const metrics = { w: w, h: h, wheelRow: maxY, rear: rear, front: front };
      state._oasisBikeMetrics[key] = metrics;
      return metrics;
    }

    function oasisBikeSpan() {
      const img = oasisParkedImg();
      const m = oasisBikeMetrics(img);
      if (!m) return { w: 148, h: 97, wheelRow: 96, rearInset: 48 };
      return { w: m.w, h: m.h, wheelRow: m.wheelRow, rearInset: m.w * 0.5 - m.rear };
    }

    // The bike is born inside the block. It rises through the top, rolls right,
    // then falls once the rear wheel has left the block.
    function oasisGiveChocolate(block) {
      if (!block || block.gave || typeof spawnWorldChocolate !== 'function') return;
      block.gave = true;
      // A bar still sitting on an earlier block, or the glow from one already
      // eaten, was making this spawn return without drawing anything.
      const glow = !!state.chocolateGlow;
      const until = state.chocolateUntil;
      if (state.cityChocolate) state.cityChocolate = null;
      state.chocolateGlow = false;
      spawnWorldChocolate({ x: block.x, y: oasisBlockTopY(block), w: 72, h: 72 });
      state.chocolateGlow = glow;
      state.chocolateUntil = until;
    }

    function oasisMaybeDropBike(block) {
      const blocks = state.oasisBlocks || [];
      if (!blocks.length || block !== blocks[0]) return;
      if (state.oasisMounted || state.oasisParked || state.oasisMount) return;
      const top = oasisBlockTopY(block);
      const span = oasisBikeSpan();
      const h = 70;
      state.oasisParked = {
        x: block.x + 36,
        y: top + span.wheelRow - h,
        w: span.w,
        h: h,
        vy: 0,
        phase: 'rise',
        block: block,
        blockRight: block.x + 72,
      };
    }

    function oasisTickParked(bike, dt) {
      if (!bike || bike.phase === 'sit') return;
      const scale = Math.min(2, dt / 16.67);
      const block = bike.block;
      const top = block ? oasisBlockTopY(block) : bike.y + bike.h;
      // The tire's contact row sits a few pixels above the bitmap edge, so the
      // wheels meet the visible block top instead of floating over it.
      const sink = 6;
      if (bike.phase === 'rise') {
        const wheel = bike.y + bike.h - 192 * (dt / 1000);
        if (wheel <= top + sink) {
          bike.y = top + sink - bike.h;
          bike.phase = 'roll';
          bike.vy = 0;
        } else bike.y = wheel - bike.h;
        return;
      }
      if (bike.phase === 'roll') {
        bike.y = top + sink - bike.h;
        bike.x += 128 * (dt / 1000);
        const rear = bike.x - oasisBikeSpan().rearInset;
        if (rear >= bike.blockRight) {
          bike.phase = 'fall';
          bike.vy = 0;
        }
        return;
      }
      if (bike.phase === 'fall') {
        bike.vy += GRAV * 4 * scale;
        const wheel = bike.y + bike.h + bike.vy * scale;
        const ground = oasisGroundY();
        if (wheel >= ground) {
          bike.y = ground - bike.h;
          bike.vy = 0;
          bike.phase = 'sit';
        } else bike.y = wheel - bike.h;
      }
    }

    function parkedBikePromptAnchor(p) {
      if (!p || state.oasisMounted || state.oasisMount || state.mount || state.power === 'bike') return null;
      const parked = state.oasisParked;
      if (parked && parked.phase === 'sit' && !parked.stay && oasisNearParked(p, parked)) {
        const span = oasisBikeSpan();
        return { x: parked.x, top: parked.y + parked.h - (span.wheelRow || span.h || 0) };
      }
      const list = state.pickups || [];
      for (let i = 0; i < list.length; i++) {
        const pk = list[i];
        if (!pk || pk.power !== 'bike' || !pk.grounded) continue;
        if (pk.phase && pk.phase !== 'ground') continue;
        if (p.x + p.w < pk.x - 12 || p.x > pk.x + (pk.w || 0) + 12) continue;
        if (p.y + p.h < pk.y - 24 || p.y > pk.y + (pk.h || 0) + 8) continue;
        return { x: pk.x + (pk.w || 0) * 0.5, top: pk.y };
      }
      return null;
    }

    function oasisNearParked(p, bike) {
      if (!p || !bike || bike.phase !== 'sit') return false;
      const span = oasisBikeSpan();
      const left = bike.x - span.w * 0.5 - 12;
      const right = bike.x + span.w * 0.5 + 12;
      const wheel = bike.y + bike.h;
      return p.x < right && p.x + p.w > left && p.y + p.h > wheel - 90 && p.y < wheel + 8;
    }

    function oasisBeginMount(p, bike) {
      const wheel = bike.y + bike.h;
      const center = bike.x;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.x = Math.round(center - p.w * 0.5);
      p.y = Math.round(wheel - p.h);
      state.facing = 1;
      state.jumpAnim = null;
      state.oasisMount = { t: 0, center: center, wheel: wheel };
      state.oasisParked = null;
      state._camEase = 'lock';
    }

    function oasisAnkhRideLand(nx) {
      if (!(state.oasisVy > 0)) return false;
      for (const b of state.oasisBlocks || []) {
        const mid = oasisTrackX(b.x + 36);
        if (Math.abs(nx - mid) > 46) continue;
        if (state.oasisH <= 260 && state.oasisH >= 200) {
          state.oasisAir = false;
          state.oasisH = 260;
          state.oasisVy = 0;
          return true;
        }
      }
      return false;
    }

    function oasisAnkhLand(p, prevY) {
      if (!p || p.vy < 0) return false;
      const top = oasisGroundY() - 260;
      const feet = p.y + p.h;
      const prevFeet = prevY + p.h;
      for (const b of state.oasisBlocks || []) {
        if (p.x + p.w <= b.x + 2 || p.x >= b.x + 70) continue;
        if (prevFeet <= top + 8 && feet >= top - 2 && feet <= top + 18) {
          p.y = top - p.h;
          p.vy = 0;
          p.onGround = true;
          return true;
        }
      }
      return false;
    }

    function oasisAnkhSides(p) {
      if (!p || p.vy < 0) return;
      const top = oasisGroundY() - 260;
      const bot = top + 72;
      const feet = p.y + p.h;
      for (const b of state.oasisBlocks || []) {
        if (feet <= top + 6) continue;
        if (p.y >= bot - 1) continue;
        const mid = p.x + p.w * 0.5;
        if (mid > b.x && mid < b.x + 72 && p.y <= bot + 4) continue;
        if (p.x + p.w <= b.x || p.x >= b.x + 72) continue;
        const penL = p.x + p.w - b.x;
        const penR = b.x + 72 - p.x;
        p.x = penL < penR ? b.x - p.w : b.x + 72;
        p.vx = 0;
      }
    }

    function oasisBlockUnderside(b) {
      return 188 + (b.drawLift || 0);
    }

    function oasisMarkBlockHit(b) {
      if (!b.lit) {
        b.lit = true;
        b.glowT = 0;
      }
      b.used = true;
      if (!(b.bumpT > 0)) {
        b.bumpTick = 0;
        b.bumpT = 13 / 60;
        playSfx('headbutt');
      }
    }

    // Mounted head bonk. Stop the rise at the underside. Do not move him onto
    // the block, drop a second bike, or swap him into a trick pose.
    function oasisMountedHeadBonk() {
      if (!state.oasisMounted || !(state.oasisVy < 0)) return false;
      const p = state.player;
      if (!p) return false;
      const head = (state.oasisH || 0) + p.h;
      let hit = false;
      for (const b of state.oasisBlocks || []) {
        if (p.x + p.w < b.x || p.x > b.x + 72) continue;
        const underside = oasisBlockUnderside(b);
        if (head < underside) continue;
        state.oasisH = underside - p.h;
        state.oasisVy = 0;
        state.oasisAir = true;
        state.bikeTrick = null;
        oasisMarkBlockHit(b);
        oasisRewardBlock(b);
        hit = true;
      }
      return hit;
    }

    function oasisBonk(p, prevY) {
      if (state.oasisMounted) {
        if (oasisMountedHeadBonk()) oasisPlace(p, state.oasisH);
        return;
      }
      const gy = oasisGroundY();
      const blocks = state.oasisBlocks || [];
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const bottom = gy - 188 - (b.drawLift || 0);
        if (p.x + p.w < b.x || p.x > b.x + 72) continue;
        if (!(prevY >= bottom - 6 && p.y <= bottom + 2 && p.vy < 0)) continue;
        oasisMarkBlockHit(b);
        oasisRewardBlock(b);
        if (p.y < bottom) p.y = bottom;
        p.vy = 2.4;
        oasisMaybeDropBike(b);
        break;
      }
    }

    function oasisRewardBlock(b) {
      const blocks = state.oasisBlocks || [];
      if (blocks.length && b === blocks[blocks.length - 1]) oasisGiveChocolate(b);
    }

    // Blocks after the cursor block are solid on every side.
    function oasisResolveSolidBlocks(p, prevY) {
      if (!p) return;
      const blocks = state.oasisBlocks || [];
      for (let i = 1; i < blocks.length; i++) {
        const b = blocks[i];
        const top = oasisBlockTopY(b);
        const bot = top + 72;
        const head = p.y;
        const feet = p.y + p.h;
        const prevHead = prevY == null ? head : prevY;
        const prevFeet = prevY == null ? feet : prevY + p.h;
        const overlapX = p.x + p.w > b.x && p.x < b.x + 72;
        if (!overlapX) continue;
        if (p.vy >= 0 && prevFeet <= top + 10 && feet >= top - 4 && feet <= top + 24 + Math.abs(p.vy)) {
          p.y = top - p.h;
          p.vy = 0;
          p.onGround = true;
          p._standSurfaceY = top;
          continue;
        }
        if (p.vy < 0 && head < bot && prevHead >= bot - Math.max(10, Math.abs(p.vy) + 4)) {
          p.y = bot;
          p.vy = 2.4;
          oasisMarkBlockHit(b);
          oasisRewardBlock(b);
          continue;
        }
        if (head < bot - 2 && feet > top + 8) {
          const penL = p.x + p.w - b.x;
          const penR = b.x + 72 - p.x;
          p.x = penL < penR ? b.x - p.w : b.x + 72;
          p.vx = 0;
          if (state.oasisMounted) state.oasisSpeed = 0;
        }
      }
    }

    function oasisFeet(h) {
      return oasisGroundY() - h;
    }

    function oasisPlace(p, h) {
      p.y = oasisFeet(h) - p.h;
      p._standSurfaceY = oasisFeet(h);
    }

    function oasisIntegrate(p, dt) {
      const dtSec = Math.max(0.001, Math.min(0.05, dt / 1000));
      const xt = oasisTrackX(p.x + p.w * 0.5);
      state.oasis = state.oasis || { deathTrack: null, crossed: false };
      if (xt >= 0) state.oasis.crossed = true;
      (state.oasisBlocks || []).forEach((b) => {
        if (b.bumpT > 0) {
          b.bumpT = Math.max(0, b.bumpT - dtSec);
          b.bumpTick = (b.bumpTick || 0) + Math.min(2, dt / 16.67);
          const u = Math.min(1, b.bumpTick / 13);
          b.drawLift = 12 * Math.sin(u * Math.PI);
        } else b.drawLift = 0;
        if (b.lit) b.glowT = (b.glowT || 0) + dt;
      });
      if (state.bikeDust) {
        state.bikeDust.t += Math.min(2, dt / 16.67);
        if (state.bikeDust.t >= 18) state.bikeDust = null;
      }
      state._oasisMs = (state._oasisMs || 0) + dt;
      oasis6Ensure();
      if (!state._oasis6Ready && state.oasisMounted) {
        p.vx = 0;
        return;
      }
      if (state.oasisParked) oasisTickParked(state.oasisParked, dt);
      const mountB = !!state.keys.action && !state._oasisBWas;
      state._oasisBWas = !!state.keys.action;
      if (state.oasisMount) {
        const mounting = state.oasisMount;
        mounting.t += dt;
        p.x = Math.round(mounting.center - p.w * 0.5);
        p.y = Math.round(mounting.wheel - p.h);
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        if (mounting.t >= 420) {
          const seat = state.oasisMount;
          state.oasisMounted = true;
          state.oasisMount = null;
          state.oasisParked = null;
          state.oasisAir = false;
          state.oasisH = 0;
          state.oasisVy = 0;
          state.oasisSpeed = 0;
          state.oasisAccel = 0;
          state._bikeDist = 0;
          p.h = OASIS_BIKE.RIDER_HEIGHT;
          if (seat && seat.center != null) {
            p.x = Math.round(seat.center - p.w * 0.5);
            p.y = Math.round(seat.wheel - p.h);
          }
          state.facing = 1;
        }
      } else if (
        mountB &&
        !state.oasisMounted &&
        state.oasisParked &&
        state.oasisParked.phase === 'sit' &&
        !state.oasisParked.stay &&
        !(state._bikeRemount && state._bikeRemount > Date.now()) &&
        oasisNearParked(p, state.oasisParked)
      ) {
        oasisBeginMount(p, state.oasisParked);
      }
      if (state.oasisMounted) oasisRide(p, dt);
      else if (!state.oasisMount) oasisFoot(p, dt);
      const seg = oasisSeg(oasisTrackX(p.x + p.w * 0.5));
      if (p.onGround && seg && seg.kind !== 'kicker' && !state.oasisAir) {
        state._camFloor = p.y + p.h;
        state._standFloor = state._camFloor;
        state._standCamY = state._camFloor;
      }
    }

    function oasisFoot(p, dt) {
      const scale = Math.min(2, dt / 16.67);
      const prevY = p.y;
      const spd = speedNow();
      p.vx = state.keys.left ? -spd : state.keys.right ? spd : 0;
      if (p.vx > 0) state.facing = 1;
      if (p.vx < 0) state.facing = -1;
      if (state.keys.jump && p.onGround && !state.jumpLatch) {
        p.vy = jumpNow();
        p.onGround = false;
        state.jumpLatch = true;
        state.jumpAnim = { t: 0, landedT: null, started: true, frame: 4, launched: true };
        playSfx('jump');
      }
      if (p.onGround && !state.jumpAnim) {
        const movingNow = state.keys.left || state.keys.right;
        if (movingNow && p.vx !== 0) {
          state.animDist = (state.animDist || 0) + Math.abs(p.vx) * scale;
          state.walkStopT = 0;
          state.walkStopFrame = walkFrameIndex(isRunningMove());
        } else if (state.walkStopT > 0) {
          state.walkStopT = Math.max(0, state.walkStopT - dt);
        } else if ((state.animDist || 0) > 0 && !movingNow) {
          const cur = Math.floor((state.animDist || 0) / WALK_PX_PER_FRAME) % 8;
          state.walkStopFrame = cur <= 3 ? 0 : 4;
          state.walkStopT = WALK_STOP_MS;
          state.animDist = 0;
        }
      } else if (state.jumpAnim && state.jumpAnim.landedT == null && !p.onGround) {
        advanceJumpAnim(dt);
      }
      if (!state.keys.jump) state.jumpLatch = false;
      p.vy += GRAV * scale;
      p.x += p.vx * scale;
      p.y += p.vy * scale;
      const xt = oasisTrackX(p.x + p.w * 0.5);
      const seg = oasisSeg(xt);
      const h = oasisHeight(xt);
      if (seg && seg.kind === 'water' && oasisGroundY() - (p.y + p.h) < seg.surface) {
        oasisKill('water');
        return;
      }
      if (oasisAnkhLand(p, prevY)) {
        // standing on an ankh block
      } else if (h != null && oasisRideable(xt) && p.vy >= 0 && p.y + p.h >= oasisFeet(h)) {
        oasisPlace(p, h);
        p.vy = 0;
        p.onGround = true;
        if (state.jumpAnim && state.jumpAnim.landedT == null) {
          state.jumpAnim.landedT = 0;
          state.jumpAnim.frame = 7;
        }
      } else if (h != null && !oasisRideable(xt) && p.y + p.h >= oasisFeet(h)) {
        oasisKill(seg && seg.kind === 'water' ? 'water' : 'fall');
      } else p.onGround = false;
      oasisAnkhSides(p);
      oasisBonk(p, prevY);
      oasisResolveSolidBlocks(p, prevY);
      oasisScorpionHits(p);
    }

    function bikeDustAt(xt, h, ang) {
      const along = 46;
      const rx = oasisWorldX(xt) - Math.cos(ang) * along;
      const ry = oasisFeet(h) - Math.sin(ang) * along;
      state.bikeDust = { t: 0, x: rx, y: ry, ang };
    }

    // Gas reaches cruise in about 0.8 s. Coasting from cruise takes about 1.1 s.
    // Braking against your direction stops in about 0.4 s. Air keeps its speed.
    function rollBikeSpeed(speed, cruise, step, airborne) {
      const v = speed || 0;
      if (airborne) return v;
      const right = !!state.keys.right;
      const left = !!state.keys.left;
      const dir = right && !left ? 1 : left && !right ? -1 : 0;
      if (!dir) {
        const drag = 0.008 * cruise + 0.02 * Math.abs(v);
        const next = v - Math.sign(v) * Math.min(Math.abs(v), drag * step);
        return Math.abs(next) < 0.12 ? 0 : next;
      }
      if (v * dir < -0.12) {
        const sign = Math.sign(v);
        const next = v - sign * (cruise / 24) * step;
        return next * sign <= 0 ? 0 : next;
      }
      const target = dir * cruise;
      const rate = (cruise / 48) * step;
      if (Math.abs(target - v) <= rate) return target;
      return v + Math.sign(target - v) * rate;
    }

    function oasisRide(p, dt) {
      const B = OASIS_BIKE;
      const prevY = p.y;
      if (state.keys.down && !state.oasisAir) {
        state.oasisMounted = false;
        state._bikeRemount = Date.now() + 600;
        state.oasisParked = { x: p.x + p.w * 0.5, y: oasisFeet(state.oasisH) - 70, w: 148, h: 70, phase: 'sit', vy: 0 };
        p.h = STAND_H;
        p.x += 48;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        oasisPlace(p, state.oasisH);
        return;
      }
      oasis6Ensure();
      if (!state._oasis6Ready) {
        state.oasisSpeed = 0;
        p.vx = 0;
        return;
      }
      let left = Math.min(2.5, Math.max(0.25, dt / 16.67));
      while (left > 0 && state.oasisMounted) {
        const step = Math.min(1, left);
        left -= step;
        const xt = oasisTrackX(p.x + p.w * 0.5);
        if (xt >= OASIS_FLAT_X) {
          const prev = state.oasisSpeed || 0;
          const sign = prev < 0 ? -1 : 1;
          const decel = (B.SPEED / OASIS_BRAKE_TICKS) * step;
          const next = Math.max(0, Math.abs(prev) - decel);
          state.oasisSpeed = next < 0.05 ? 0 : sign * next;
        } else if (!state.oasisAir) {
          state.oasisSpeed = rollBikeSpeed(state.oasisSpeed, B.SPEED, step, false);
        }
        let speed = state.oasisSpeed || 0;
        if (speed > 0.2) state.facing = 1;
        else if (speed < -0.2) state.facing = -1;
        if (xt >= 14100) {
          const stopU = Math.max(0, Math.min(1, (xt - 14100) / Math.max(1, B.STOP_X - 14100)));
          speed *= 1 - stopU * stopU;
        }
        const pressing = state.keys.jump && !state.jumpLatch && !state.oasisAir;
        if (!state.keys.jump) state.jumpLatch = false;
        if (state.keys.jump && state.oasisAir) state._bikeJumpBuf = 4;
        else if (state.oasisAir && state._bikeJumpBuf) state._bikeJumpBuf = Math.max(0, state._bikeJumpBuf - step);
        if (!state.oasisAir) {
          const h = oasisHeight(xt);
          const nextX = xt + speed * step;
          const nextH = oasisHeight(nextX);
          const lip = h != null && (nextH == null || h - nextH > 24);
          if (pressing && h != null) {
            const hop = oasisUnderBlock(xt) || (xt >= 2770 && xt <= 3630);
            const up = hop ? 11 : 19.15;
            state.oasisAir = true;
            state.oasisH = h;
            state.oasisVy = -up;
            state.jumpLatch = true;
            state._bikeJumpBuf = 0;
            if (hop) startBikeHop();
            else startBikeWhip(up, speed);
          } else if (lip || h == null) {
            const back = oasisHeight(xt - 8);
            const slope = h == null || back == null ? 0 : (h - back) / 8;
            state.oasisAir = true;
            state.oasisH = h == null ? state.oasisH : h;
            state.oasisVy = -(slope * speed);
          } else {
            state.oasisH = nextH;
            state.oasisVy = 0;
          }
        }
        if (state.oasisAir) {
          state.oasisH -= state.oasisVy * step;
          state.oasisVy += 0.62 * step;
          if (oasisMountedHeadBonk()) state.bikeTrick = null;
          const trick = state.bikeTrick;
          if (trick && trick.kind === 'hop' && trick.phase === 'air') {
            const jump = 11;
            const u = Math.max(0, Math.min(1, ((state.oasisVy || 0) + jump) / (2 * jump)));
            trick.frame = 1 + Math.min(13, Math.floor(u * 14));
          } else if (trick && trick.kind === 'whip' && trick.phase === 'air') {
            trick.ticks += step;
            const T = Math.max(2, trick.predicted || 65);
            const t = trick.ticks;
            const airLast = (trick.touch || 50) - 1;
            if (t >= 1 && t < T) {
              const fi = 1 + Math.round(((airLast - 1) * (t - 1)) / (T - 2));
              trick.frame = Math.max(trick.frame || 0, Math.max(1, Math.min(airLast, fi)));
            }
          }
        }
        if (!state.oasisAir) state._bikeDist = (state._bikeDist || 0) + Math.abs(speed) * step;
        p.x += speed * step;
        const nx = oasisTrackX(p.x + p.w * 0.5);
        const gap = oasis7Gap(nx);
        if (gap && state.oasisH <= gap.dieH) {
          oasisKill(gap.water ? 'water' : 'fall');
          return;
        }
        if (state.oasisH < -480) {
          oasisKill('fall');
          return;
        }
        if (oasisAnkhRideLand(nx)) {
          bikeDustAt(nx, state.oasisH, 0);
          continue;
        }
        const ground = oasisRideable(nx) ? oasisHeight(nx) : null;
        if (state.oasisAir && ground != null && state.oasisVy > 0 && state.oasisH <= ground) {
          if (gap) {
            oasisKill(gap.water ? 'water' : 'fall');
            return;
          }
          state.oasisAir = false;
          state.oasisH = ground;
          state.oasisVy = 0;
          if (state.bikeTrick) {
            state.bikeTrick.phase = 'land';
            state.bikeTrick.landTick = 0;
            state.bikeTrick.frame = state.bikeTrick.kind === 'hop' ? 15 : state.bikeTrick.touch || 50;
          }
          if (state._bikeJumpBuf > 0) {
            const up = 19.15;
            state.oasisAir = true;
            state.oasisVy = -up;
            state._bikeJumpBuf = 0;
            state.jumpLatch = true;
            startBikeWhip(up, speed);
          }
          bikeDustAt(nx, ground, 0);
          state.bikeCamDip = 0;
        } else if (state.bikeTrick && state.bikeTrick.phase === 'land') {
          const trick = state.bikeTrick;
          trick.landTick += step;
          if (trick.kind === 'hop') {
            const n = trick.landTick;
            trick.frame = n < 3 ? 15 : n < 6 ? 16 : n < 9 ? 17 : 18;
            if (n >= 12) state.bikeTrick = null;
          } else if (trick.kind === 'whip') {
            const fi = (trick.touch || 50) + 1 + Math.floor((trick.landTick - 1) / 3);
            if (fi > (trick.last || 55)) state.bikeTrick = null;
            else trick.frame = fi;
          } else if (trick.landTick >= 22) state.bikeTrick = null;
        }
        if (!state.oasisAir && nx >= OASIS_FLAT_X && Math.abs(state.oasisSpeed || 0) < 0.05) {
          beginOasisJungleDismount(p);
          return;
        }
        if (nx >= OASIS_JOIN_X && !state.oasisAir) {
          state.oasisSpeed = 0;
          beginOasisJungleDismount(p);
          return;
        }
        if (nx >= B.STOP_X && !state.oasisAir) {
          state.oasisMounted = false;
          state.oasisTrickIndex = 0;
          state.bikeTrick = null;
          state.oasisParked = { x: p.x + p.w * 0.5, y: oasisFeet(state.oasisH) - 70, w: 148, h: 70, phase: 'sit', vy: 0 };
          p.h = STAND_H;
          p.x += 80;
          p.vx = 0;
          p.vy = 0;
          p.onGround = true;
          oasisPlace(p, state.oasisH);
          return;
        }
      }
      p.h = B.RIDER_HEIGHT;
      p.vx = state.oasisSpeed || 0;
      p.vy = state.oasisAir ? state.oasisVy : 0;
      p.onGround = !state.oasisAir;
      oasisPlace(p, state.oasisH);
      if (state.oasisAir) oasisBonk(p, prevY);
      oasisResolveSolidBlocks(p, prevY);
      oasisScorpionHits(p);
    }

    function oasisRespawn() {
      const track = state.oasis.deathTrack || 0;
      const p = state.player;
      state.death = null;
      state.oasisMounted = false;
      state.oasisAir = false;
      state.oasisParked = null;
      state.power = null;
      p.h = STAND_H;
      p.vx = 0;
      p.vy = 0;
      p.visible = true;
      if (track < 0) {
        (state.oasisBlocks || []).forEach((b) => {
          b.used = false;
          b.bumpT = 0;
        });
        p.x = oasisWorldX(OASIS_SPAWN_X);
        oasisPlace(p, 0);
        p.onGround = true;
      } else {
        state.oasisMounted = true;
        state.oasisSpeed = OASIS_BIKE.SPEED;
        state.oasisAccel = OASIS_BIKE.ACCEL_TICKS;
        state.oasisTrickIndex = 0;
        state.oasisH = 0;
        state.oasisVy = 0;
        p.h = OASIS_BIKE.RIDER_HEIGHT;
        p.x = oasisWorldX(-300);
        oasisPlace(p, 0);
        p.onGround = true;
      }
      state.oasis.deathTrack = null;
      state._oasisHillCamDone = false;
      state._oasisHillCamAir = false;
      state._oasisJump3Lip = null;
      state._oasisHillCamY = null;
      state._camFloor = p.y + p.h;
      snapLockedCamera(p);
    }

    function oasisScreenY(h) {
      return Math.round(oasisGroundY() - h);
    }

    function oasis6Img(file) {
      state._oasis6 = state._oasis6 || {};
      if (!state._oasis6[file]) state._oasis6[file] = loadExactPng(file);
      const img = state._oasis6[file];
      return img && img.complete && img.naturalWidth > 2 ? img : null;
    }

    function oasis6Mark(file) {
      state._oasis6Drawn = state._oasis6Drawn || {};
      state._oasis6Drawn[file] = 1;
    }

    function oasisPalmLift(file) {
      if (file === 'oasis6-deco-07.png') return 0;
      if (file === 'oasis6-deco-02.png') return 23;
      if (file === 'oasis6-deco-05.png' || file === 'oasis6-deco-13.png') return 21;
      if (String(file).indexOf('oasis6-deco-') === 0) return 17;
      return 0;
    }

    function oasis6Mix(track, a, b) {
      if (track <= a) return 0;
      if (track >= b) return 1;
      return (track - a) / (b - a);
    }

    function oasisBandStage(file, track) {
      if (file.indexOf('band-far') >= 0) return oasis6Mix(track, -2704, -2250);
      if (file.indexOf('band-mid2') >= 0) return oasis6Mix(track, 6500, 10500);
      const inn = oasis6Mix(track, -2704, -2250);
      const out = 1 - oasis6Mix(track, 6500, 10500);
      return Math.min(inn, out);
    }

    function oasis6Seen(file, sx, sy) {
      state._oasis6Blit = state._oasis6Blit || [];
      state._oasis6Blit.push(file + '@' + sx + ',' + sy);
    }

    // The painted ground line steps by 4px. Shift each column onto a short
    // average so the grass, the dark seam, and the sand stay one surface.
    function oasisStraightFg(img) {
      if (img._straight) return img._straight;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      if (!g) return img;
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0);
      let srcData;
      try {
        srcData = g.getImageData(0, 0, w, h);
      } catch (e) {
        img._straight = img;
        return img;
      }
      const src = srcData.data;
      const dark = new Array(w);
      const limitY = Math.min(160, h);
      for (let x = 0; x < w; x++) {
        let found = -1;
        for (let y = 24; y < limitY; y++) {
          const p = (y * w + x) * 4;
          if (src[p + 3] > 200 && src[p] < 48 && src[p + 1] < 48 && src[p + 2] < 48) {
            found = y;
            break;
          }
        }
        dark[x] = found;
      }
      let hold = -1;
      for (let x = w - 1; x >= 0; x--) {
        if (dark[x] > 20 && (hold < 0 || Math.abs(dark[x] - hold) <= 8)) hold = dark[x];
        else if (hold > 0) dark[x] = hold;
      }
      const smooth = new Array(w);
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let n = 0;
        for (let k = -20; k <= 20; k++) {
          const i = x + k;
          if (i < 0 || i >= w || dark[i] < 0) continue;
          sum += dark[i];
          n++;
        }
        smooth[x] = n ? Math.round(sum / n) : dark[x];
      }
      const out = g.getImageData(0, 0, w, h);
      const dst = out.data;
      dst.fill(0);
      for (let x = 0; x < w; x++) {
        const shift = dark[x] > 0 && smooth[x] > 0 ? smooth[x] - dark[x] : 0;
        const cut = dark[x] > 18 ? dark[x] - 18 : 0;
        for (let y = 0; y < h; y++) {
          let sy = y;
          if (shift !== 0 && y >= cut + shift) sy = y - shift;
          if (sy < 0) sy = 0;
          if (sy >= h) sy = h - 1;
          const sp = (sy * w + x) * 4;
          const dp = (y * w + x) * 4;
          dst[dp] = src[sp];
          dst[dp + 1] = src[sp + 1];
          dst[dp + 2] = src[sp + 2];
          dst[dp + 3] = src[sp + 3];
        }
      }
      g.putImageData(out, 0, 0);
      img._straight = c;
      return c;
    }

    function drawOasis6Piece(q) {
      if (q.x >= OASIS_RUNOUT_X - 48) return;
      const frames = q.frames || 1;
      if (frames > 1) {
        const fi = Math.floor((state._oasisMs || 0) / (1000 / (q.fps || 6))) % frames;
        if (q.frame !== fi) return;
      }
      oasis6Mark(q.file);
      const img = oasis6Img(q.file);
      if (!img) return;
      const cam = state.camsX || 0;
      const parallax = q.parallax || 1;
      const lift = q.draw_order === 2 ? oasisPalmLift(q.file) : 0;
      const sx = Math.round(oasisWorldX(q.x) - cam * parallax);
      let wy = oasisGroundY() + q.y - lift;
      if (parallax < 1) {
        const camH = oasisGroundY() - worldViewH() * CAM_LOCK_Y - (state.camsY || 0);
        wy -= camH * (parallax === 0.5 ? 0.08 : 0.14);
      }
      const sy = Math.round(wy);
      const margin = 64;
      const viewW = worldViewW();
      const viewTop = state.camsY || 0;
      const viewH = worldViewH();
      if (sx + img.naturalWidth < -margin || sx > viewW + margin) return;
      if (sy + img.naturalHeight < viewTop - margin || sy > viewTop + viewH + margin) return;
      ctx.imageSmoothingEnabled = false;
      let drawImg = img;
      if (String(q.file).indexOf('oasis7-fg-') === 0) drawImg = oasisStraightFg(img);
      const dw = drawImg.naturalWidth || drawImg.width;
      const dh = drawImg.naturalHeight || drawImg.height;
      blitSeamless(drawImg, 0, 0, dw, dh, sx, sy, dw, dh, false);
      oasis6Seen(q.file, sx, sy);
    }

    function oasis6TileBand(img, cam, parallax, top, view) {
      const tile = 1400;
      const shift = Math.round(cam * parallax);
      let x = -((shift % tile) + tile) % tile;
      ctx.imageSmoothingEnabled = false;
      while (x < view) {
        ctx.drawImage(img, x, top);
        oasis6Seen(img._oasisFile || 'band', x, top);
        x += tile;
      }
    }

    function drawOasis6OneBand(file, parallax, tileH, lift) {
      const img = oasis6Img(file);
      oasis6Mark(file);
      if (!img) return;
      img._oasisFile = file;
      const cam = state.camsX || 0;
      const view = Math.ceil(worldViewW());
      const g = Math.round(oasisGroundY());
      const camH = g - worldViewH() * CAM_LOCK_Y - (state.camsY || 0);
      const top = Math.round(g + 8 - camH * lift) - tileH;
      const left = oasisTrackX(cam);
      const right = left + view;
      let solid = null;
      let varies = false;
      for (let t = left; t <= right; t += 48) {
        const stage = oasisBandStage(file, t);
        if (solid == null) solid = stage;
        else if (Math.abs(stage - solid) > 0.001) {
          varies = true;
          break;
        }
      }
      if (!varies && solid != null && (solid <= 0 || solid >= 1)) {
        if (solid >= 1) oasis6TileBand(img, cam, parallax, top, view);
        return;
      }
      const step = 4;
      const origin = oasisOriginX();
      const base = Math.round(cam);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (let sx = 0; sx < view; sx += step) {
        const track = base - origin + sx;
        const stage = oasisBandStage(file, track);
        if (stage <= 0) continue;
        ctx.globalAlpha = stage >= 1 ? 1 : stage;
        const layerX = Math.round(cam * parallax) + sx;
        const src = ((layerX % 1400) + 1400) % 1400;
        const dw = Math.min(step, 1400 - src);
        ctx.drawImage(img, src, 0, dw, tileH, sx, top, dw, tileH);
        if (dw < step) ctx.drawImage(img, 0, 0, step - dw, tileH, sx + dw, top, step - dw, tileH);
      }
      ctx.restore();
      oasis6Seen(file, 0, top);
    }

    // Left of the temple face the opening sky stays. Right of this line the
    // view is either hidden inside the temple or already at the tunnel exit.
    function oasisPlateStartX() {
      return DESERT_V2_ORIGIN_X + 3430;
    }

    function drawOasis7Plate(file, parallax, srcW, srcH, vFactor) {
      const img = oasis6Img(file);
      oasis6Mark(file);
      if (!img) return;
      const view = Math.ceil(worldViewW());
      const g = Math.round(oasisGroundY());
      const cam = state.camsX || 0;
      const camH = g - worldViewH() * CAM_LOCK_Y - (state.camsY || 0);
      const destW = srcW * 2;
      const destH = srcH * 2;
      const top = Math.round(g + 4 - camH * vFactor) - destH;
      const shift = Math.round(cam * parallax);
      const seam = Math.round(oasisPlateStartX() - cam);
      let x = -((shift % destW) + destW) % destW;
      ctx.imageSmoothingEnabled = false;
      while (x < view) {
        const x0 = Math.round(x);
        const x1 = x0 + destW;
        if (x1 > seam) {
          let left = x0;
          let srcX = 0;
          let srcWdraw = img.naturalWidth;
          let dw = destW;
          if (left < seam) {
            const cutSrc = Math.ceil((seam - left) / 2);
            left += cutSrc * 2;
            srcX = cutSrc;
            srcWdraw -= cutSrc;
            dw = srcWdraw * 2;
          }
          if (dw > 0 && left < view) {
            blitSeamless(img, srcX, 0, srcWdraw, img.naturalHeight, left, top, dw, destH, false);
            oasis6Seen(file, left, top);
          }
        }
        x += destW;
      }
      if (state._oasisExitPlates && file.indexOf('bg-far') >= 0) {
        const skySrc = 48;
        const skyH = skySrc * 2;
        const viewTop = Math.round((state.camsY || 0) - 160);
        let y = top;
        while (y > viewTop) {
          y -= skyH;
          let sx = -((shift % destW) + destW) % destW;
          while (sx < view) {
            blitSeamless(img, 0, 0, img.naturalWidth, skySrc, sx, y, destW, skyH, false);
            sx += destW;
          }
        }
      }
    }

    // The map switch is the join. He is already on the jungle grass, with the
    // oasis sunset still behind him, until he reaches it. The backdrop then
    // fades across about one second of walking. Walking back reverses it.
    function oasisJungleBackdropFade() {
      if (!oasisOn() || state.desertRoom) return 0;
      const p = state.player;
      if (!p) return 0;
      const start = oasisWorldX(OASIS_JOIN_X);
      const span = Math.round(WALK_SPEED * 60);
      const u = (p.x + p.w * 0.5 - start) / Math.max(1, span);
      const t = Math.max(0, Math.min(1, u));
      return t * t * (3 - 2 * t);
    }

    function drawOasisJungleBackdrop() {
      if (typeof drawJungleBg !== 'function') return;
      const fade = oasisJungleBackdropFade();
      if (!(fade > 0.001)) return;
      ctx.save();
      ctx.globalAlpha = fade;
      drawJungleBg({ skipStrata: true });
      ctx.restore();
    }

    function drawOasisBands() {
      if (!oasisOn() || (state.desertRoom && !state._oasisExitPlates)) return;
      state._oasis6Blit = [];
      state._oasis6Layers = ['far', 'mid'];
      oasis6Ensure();
      drawOasis7Plate('oasis7-bg-far.png', 0.1, 1680, 405, 0.03);
      drawOasis7Plate('oasis7-bg-mid.png', 0.5, 840, 405, 0.1);
    }

    function enemiesHarm() {
      return state._enemiesPaused === false || !ENEMIES_PAUSED;
    }

    function drawOasisJoinFloor() {
      if (!oasisOn() || state.desertRoom) return;
      const cam = state.camsX || 0;
      const g = Math.round(oasisGroundY());
      const view = worldViewW();
      // The flat is the jungle strip itself, overlapped past the join so the
      // two foregrounds are one surface on the same whole-pixel row.
      if (typeof drawJungleV2Strip === 'function') {
        drawJungleV2Strip(oasisWorldX(OASIS_FLAT_X - 8), oasisWorldX(OASIS_JOIN_X) + 64, g, 520, cam);
      }
      const x0 = oasisWorldX(OASIS_FG_END - 16);
      const x1 = oasisWorldX(OASIS_FLAT_X) + 8;
      const img = state.jungleGround;
      const ready = !!(img && img.complete && img.naturalWidth > 8);
      const dw = ready ? img.naturalWidth : 16;
      const grassH = 40;
      const stoneH = ready ? Math.max(1, img.naturalHeight - grassH) : 40;
      ctx.imageSmoothingEnabled = false;
      for (let x = x0; x < x1; x += 4) {
        const drawX = x - cam;
        if (drawX > view + 8 || drawX + 8 < -8) continue;
        const h = oasisHeight(oasisTrackX(x + 2));
        const top = Math.round(g - (h || 0));
        const colW = 6;
        if (!ready) {
          ctx.fillStyle = '#3f6b32';
          ctx.fillRect(Math.round(drawX), top, colW, 16);
          ctx.fillStyle = '#5a4638';
          ctx.fillRect(Math.round(drawX), top + 16, colW, 400);
          continue;
        }
        let srcX = ((Math.floor(x) % dw) + dw) % dw;
        if (srcX < 2) srcX = 2;
        if (srcX > dw - 8) srcX = dw - 8;
        const srcW = Math.min(colW, dw - srcX);
        if (typeof drawSnappedTile === 'function') {
          drawSnappedTile(ctx, img, srcX, 0, srcW, grassH, drawX, top, srcW, grassH);
          let y = top + grassH;
          const bot = top + 480;
          while (y < bot) {
            const rows = Math.min(stoneH, bot - y);
            drawSnappedTile(ctx, img, srcX, grassH, srcW, rows, drawX, y, srcW, rows);
            y += rows;
          }
        }
      }
    }

    function drawOasisTrack() {
      if (!oasisOn() || state.desertRoom) return;
      oasis6Ensure();
      const list = (state._oasis6Pieces || []).slice().sort((a, b) => a.draw_order - b.draw_order);
      list.forEach((q) => {
        if (!q || q.draw_order < 2 || q.draw_order > 6) return;
        if (String(q.file).indexOf('oasis6-band-') === 0) return;
        drawOasis6Piece(q);
      });
      drawOasisJoinFloor();
    }

    function drawOasisProp() {
      return;
    }

    function drawAnkhBlock(b, cam, bottom) {
      let file = 'int-ankh-block-dark-idle.png';
      let fi = 0;
      let frames = 1;
      if (b.lit && !b.glowDone) {
        file = 'int-ankh-block-glow-on-sheet.png';
        frames = 7;
        fi = Math.min(6, Math.floor((b.glowT || 0) / (1000 / 12)));
        if (fi >= 6) b.glowDone = true;
      } else if (b.lit) {
        file = 'int-ankh-block-lit-idle-sheet.png';
        frames = 5;
        fi = Math.floor((b.glowT || 0) / (1000 / 6)) % 5;
      }
      const img = oasis6Img(file);
      oasis6Mark(file);
      if (!img) return;
      const sx = Math.round(b.x - cam);
      const sy = Math.round(bottom - 72 - (b.drawLift || 0));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, fi * 72, 0, 72, 72, sx, sy, 72, 72);
    }

    function oasisPointerCursor() {
      if (!state._oasisPointer) state._oasisPointer = loadThemeImage('oasis-pointer-cursor-sheet.webp');
      const img = state._oasisPointer;
      if (!img || !img.complete || img.naturalWidth < 160) return null;
      return img;
    }

    // Same sheet, bob, size, and timing as the oasis dirt-bike block cursor.
    function drawBobPointer(anchorX, topY) {
      const img = oasisPointerCursor();
      if (!img) return;
      const frame = Math.floor(Date.now() / (1000 / 6)) % 4;
      const bob = Math.round(Math.sin(Date.now() / 700) * 4);
      const tipX = Math.round(anchorX);
      const tipY = Math.round(topY - 4 + bob);
      const cam = state.camsX || 0;
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(img, frame * 40, 0, 40, 54, Math.round(tipX - 62 - cam), Math.round(tipY - 90), 80, 108);
    }

    function drawOasisPointer(cam) {
      if (state.oasisMounted || state.oasisMount || state.power === 'bike') return;
      const bike = state.oasisParked;
      if (bike) {
        const span = oasisBikeSpan();
        const top = bike.y + bike.h - (span.wheelRow || bike.h);
        drawBobPointer(bike.x, top);
        return;
      }
      const blocks = state.oasisBlocks;
      if (!blocks || !blocks.length) return;
      const b = blocks[0];
      drawBobPointer(b.x + 36, oasisBlockTopY(b));
      void cam;
    }

    function skateBoardAnchor(board) {
      if (!board) return null;
      if (board.x != null && board.ww) return { x: board.x + board.ww * 0.5, y: board.y };
      if (typeof cityY !== 'function' || typeof cityWorldX !== 'function') return null;
      const scale = cityScale();
      const bottom = cityY(board.srcY + board.h);
      const wh = board.h * scale;
      return { x: cityWorldX(board.srcX + board.w * 0.5), y: bottom - wh };
    }

    // Over each skateboard block until it is hit, then over the board until he takes it.
    // The dirt bike and the black panther use that same follow: the block, then the
    // item itself, until he is on it.
    function drawGuidePointers() {
      if (state.power !== 'skate') {
        for (const board of state.citySkateboards || []) {
          const at = skateBoardAnchor(board);
          if (at) drawBobPointer(at.x, at.y);
        }
        for (const block of state.cityHeadbuttBlocks || []) {
          if (!block || block.sewer || block.color !== 'yellow' || block.hit || block._bonked) continue;
          if (typeof cityY !== 'function') continue;
          drawBobPointer(cityWorldX(block.x + block.w * 0.5), cityY(block.bottomRow - block.h));
        }
      }
      const onBike = state.power === 'bike' || state.oasisMounted || state.oasisMount || (state.mount && state.mount.kind !== 'panther');
      if (!onBike) {
        let bikeOut = false;
        for (const pk of state.pickups || []) {
          if (!pk || pk.power !== 'bike') continue;
          bikeOut = true;
          drawBobPointer(pk.x + (pk.w || 0) * 0.5, pk.y);
        }
        if (!bikeOut) {
          for (const box of state.boxes || []) {
            if (!box || box.power !== 'bike' || box.hit || box._bonked) continue;
            drawBobPointer(box.x + box.w * 0.5, box.y);
          }
        }
      }
      if (state.power === 'panther' || (state.mount && state.mount.kind === 'panther')) return;
      let pantherOut = false;
      for (const pk of state.pickups || []) {
        if (!pk || pk.power !== 'panther') continue;
        pantherOut = true;
        drawBobPointer(pk.x + (pk.w || 0) * 0.5, pk.y);
      }
      if (!pantherOut) {
        for (const box of state.boxes || []) {
          if (!box || box.power !== 'panther' || box.hit || box._bonked) continue;
          drawBobPointer(box.x + box.w * 0.5, box.y);
        }
      }
    }

    function drawOasisActors() {
      if (!oasisOn() || state.desertRoom) return;
      const cam = state.camsX || 0;
      const gy = oasisGroundY();
      (state.oasisBlocks || []).forEach((b) => drawAnkhBlock(b, cam, gy - 188));
      drawOasisPointer(cam);
      const bike = state.oasisParked;
      if (bike && !(state.mount && state.mount.leaveBike)) drawOasisParkedBike(bike, cam);
    }

    function drawOasisParkedBike(bike, cam) {
      const img = oasisParkedImg();
      if (!img || !img.complete || img.naturalWidth < 8) return;
      let alpha = 1;
      if (bike.fadeStart) {
        alpha = 1 - (Date.now() - bike.fadeStart) / (bike.fadeMs || 1000);
        if (alpha <= 0) {
          state.oasisParked = null;
          return;
        }
      }
      const span = oasisBikeSpan();
      const dx = Math.round(bike.x - cam - span.w * 0.5);
      const dy = Math.round(bike.y + bike.h - span.wheelRow);
      const clipRise = bike.phase === 'rise' && bike.block;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = alpha;
      if (clipRise) {
        const top = oasisBlockTopY(bike.block);
        ctx.beginPath();
        ctx.rect(-8000, -8000, 20000, top + 8000);
        ctx.clip();
      }
      if (!bike.stay && typeof drawChocHalo === 'function') {
        drawChocHalo(img, 0, 0, img.naturalWidth, img.naturalHeight, dx, dy, span.w, span.h, 1);
      }
      ctx.drawImage(img, dx, dy);
      ctx.restore();
    }

    function whipSheetName() {
      const trick02 = state.bikeTrick && state.bikeTrick.sheet === 'trick02-whip';
      if (state.char === 'b') {
        return trick02
          ? 'bike-jump-trick02-whip-rider-bike-sheet-white-alpha-lined.png'
          : 'bike-jump-trick01-whip-rider-bike-sheet-white-alpha-lined.png';
      }
      return trick02
        ? 'bike-jump-trick02-whip-rider-bike-sheet-navy-alpha-lined.png'
        : 'bike-jump-trick01-whip-rider-bike-sheet-alpha-lined.png';
    }

    function bikeOutfit(kind) {
      const navy = state.char !== 'b';
      if (kind === 'ride') return navy ? 'cc-ps1-ride-sheet-navy-lined.png' : 'cc-ps1-ride-sheet-lined.png';
      if (kind === 'mount') return navy ? 'cc-ps1-mount-sheet-navy-lined.png' : 'cc-ps1-mount-sheet-lined.png';
      if (kind === 'hop') return navy ? 'cc-ps1-bike-hop-sheet-navy-lined.png' : 'cc-ps1-bike-hop-sheet-lined.png';
      if (kind === 'parked') return 'cc-ps1-bike-lined.png';
      return whipSheetName();
    }

    function preloadWhipSheets() {
      bikeArt('bike-jump-trick01-whip-rider-bike-sheet-alpha-lined.png');
      bikeArt('bike-jump-trick01-whip-rider-bike-sheet-white-alpha-lined.png');
      bikeArt('bike-jump-trick02-whip-rider-bike-sheet-navy-alpha-lined.png');
      bikeArt('bike-jump-trick02-whip-rider-bike-sheet-white-alpha-lined.png');
      bikeArt('cc-ps1-ride-sheet-navy-lined.png');
      bikeArt('cc-ps1-ride-sheet-lined.png');
      bikeArt('cc-ps1-bike-hop-sheet-navy-lined.png');
      bikeArt('cc-ps1-bike-hop-sheet-lined.png');
      bikeArt('cc-ps1-bike-lined.png');
    }

    // The ride sheet loads on its own. Until that image can draw, keep the
    // seated mount frame so the bike never drops out of the mount.
    function drawSeatedBike(pivotX, groundY) {
      ctx.save();
      ctx.translate(Math.round(pivotX), 0);
      const drew = drawMountSheetFrame(2, groundY, state.facing || 1, 0);
      if (!drew) {
        const parked = bikeArt(bikeOutfit('parked'));
        if (parked) {
          drawBikeCell(
            parked, 0, 0, parked.naturalWidth, parked.naturalHeight,
            parked.naturalWidth * 0.5, parked.naturalHeight, 0, groundY
          );
        }
      }
      ctx.restore();
    }

    function drawBikeCell(img, col, row, fw, fh, pivotX, pivotY, worldX, groundY) {
      if (!img) return false;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        col * fw,
        row * fh,
        fw,
        fh,
        Math.round(worldX - pivotX),
        Math.round(groundY - pivotY),
        fw,
        fh
      );
      ctx.restore();
      return true;
    }

    function bikePoseFrame() {
      const trick = state.bikeTrick;
      if (state.bikeCrouch && !state.oasisAir) return 0;
      if (!trick) return state.oasisAir ? 1 : 21;
      if (trick.phase === 'land') {
        let t = trick.landTick || 0;
        for (let i = 0; i < WHIP_LAND_TICKS.length; i++) {
          if (t < WHIP_LAND_TICKS[i]) return 17 + i;
          t -= WHIP_LAND_TICKS[i];
        }
        return 21;
      }
      if ((state.bikeCrouchTicks || 0) > 0) return 0;
      return whipFrame(trick.u || 0, trick.shortHop);
    }

    function bikeBaseAngle() {
      const trick = state.bikeTrick;
      if (!state.oasisAir || !trick || trick.phase === 'land') return state.oasisTilt || 0;
      const u = Math.max(0, Math.min(1, trick.u || 0));
      return trick.launchAng + (trick.landAng - trick.launchAng) * u;
    }

    function drawOasisRider(px, p) {
      const pivotX = px + p.w / 2;
      const groundY = p.y + p.h;
      const trick = state.bikeTrick;
      if (state.oasisMount) {
        const fi = Math.min(2, Math.floor((state.oasisMount.t || 0) / 140));
        const anchorX = state.oasisMount.center != null ? state.oasisMount.center - (state.camsX || 0) : pivotX;
        const anchorY = state.oasisMount.wheel != null ? state.oasisMount.wheel : groundY;
        const fade = Math.max(0, 1 - (state.oasisMount.t || 0) / 420);
        ctx.save();
        ctx.translate(Math.round(anchorX), 0);
        const atlas = state.mountSheet;
        if (atlas && atlas.complete && atlas.naturalWidth >= 16 && fade > 0 && typeof drawChocHalo === 'function') {
          const fw = Math.floor(atlas.naturalWidth / 3);
          const fh = atlas.naturalHeight;
          const destH = STAND_H;
          const destW = Math.round(Math.max(96, destH * (fw / Math.max(1, fh))));
          drawChocHalo(
            atlas,
            fi * fw,
            0,
            fw,
            fh,
            Math.round(-destW * 0.5),
            Math.round(anchorY - destH),
            destW,
            destH,
            fade
          );
        }
        if (!drawMountSheetFrame(fi, anchorY, 1, 0)) {
          const parked = bikeArt(bikeOutfit('parked'));
          if (parked) drawBikeCell(parked, 0, 0, parked.naturalWidth, parked.naturalHeight, parked.naturalWidth * 0.5, parked.naturalHeight, 0, anchorY);
        }
        ctx.restore();
        return;
      }
      let drew = false;
      if (trick && trick.kind === 'hop') {
        const img = bikeArt(bikeOutfit('hop'));
        if (img) {
          drawBikeCell(img, trick.frame || 0, 0, 160, 158, 80, 148, pivotX, groundY);
          drew = true;
        }
      } else if (trick && trick.kind === 'whip') {
        const img = bikeArt(bikeOutfit('whip'));
        const fi = trick.frame || 0;
        if (img) {
          drawBikeCell(img, fi % 8, Math.floor(fi / 8), 258, 200, 144, 133, pivotX, groundY);
          drew = true;
        }
      } else {
        const ride = bikeArt(bikeOutfit('ride'));
        const frame = Math.abs(state.oasisSpeed || 0) < 0.12 ? 0 : Math.floor((state._bikeDist || 0) / 6.15) % 8;
        if (ride) {
          drawBikeCell(ride, frame, 0, 148, 143, 74, 141, pivotX, groundY);
          drew = true;
        }
      }
      if (!drew) drawSeatedBike(pivotX, groundY);
    }

    function drawBikeShadow(pivotX, h) {
      const xt = oasisTrackX((state.player.x || 0) + 36);
      const seg = oasisSeg(xt);
      const floorH = seg && seg.kind === 'notch' ? seg.floor : seg && seg.kind === 'water' ? seg.surface : oasisHeight(xt);
      const gy = floorH == null ? oasisGroundY() : oasisFeet(floorH);
      const k = Math.max(0, Math.min(1, h / 400));
      const width = 104 * (1 - 0.55 * k);
      const alpha = (110 / 255) * (1 - 0.65 * k);
      ctx.save();
      ctx.translate(pivotX, gy);
      ctx.scale(1, 1 / 7);
      ctx.fillStyle = 'rgba(20,18,26,' + alpha + ')';
      ctx.beginPath();
      ctx.ellipse(0, 0, width / 2, width / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawBikeDust() {
      const d = state.bikeDust;
      if (!d) return;
      const img = bikeArt('cc-ps1-bike-dust-sheet.png');
      if (!img) return;
      const fi = Math.min(5, Math.floor(d.t / 3));
      const sx = d.x - (state.camsX || 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, fi * 132, 0, 132, 66, Math.round(sx - 96), Math.round(d.y - 63), 132, 66);
    }

    function drawOasisBike() {
      return;
    }

    function drawOasisNear() {
      return;
    }

    function oasisScorpionHits(p) {
      if (ENEMIES_PAUSED || !p || !state.oasisScorpion) return false;
      const s = state.oasisScorpion;
      if (p.x < s.x + s.w && p.x + p.w > s.x && p.y < s.y + s.h && p.y + p.h > s.y) {
        oasisKill('scorpion');
        return true;
      }
      return false;
    }
    // Jungle v2 layout. Coordinates are jungle-local. Add state.jungleOrigin to x.
    // Heights are above the main ground line (positive is up). Screen y is groundY - height.
    const JUNGLE_V2_LAYOUT = {
      length: 14268,
      flagX: 14128,
      water: { x0: 4300, x1: 7700, surface: -30, deepest: -990 },
      dry: [
        [0, 1200, 0], [1200, 1520, 96], [1520, 1900, 144], [1900, 2350, 200], [2350, 2950, 0], [3850, 4300, 0],
        [7700, 8820, 0],
        // Top flat after Rocky Ridge, cut by 560px (1700 → 1140).
        [8820, 9960, 1020],
        [9960, 10520, 1100],
        [10520, 11080, 1180],
        [11080, 11472, 1020],
        [11472, 11864, 720],
        [11864, 12256, 440],
        [12256, 12648, 180],
        // Bottom run before the city, cut by 800px (2420 → 1620).
        [12648, 14468, 0],
      ],
      spring: { x0: 8432, x1: 8528 },
      vine: { x: 8468, w: 24, bottom: 280, top: 1020, exit: 8860 },
      creek: { x0: 2950, x1: 3850, bed: -90 },
      logs: [[2980, 3200], [3290, 3510], [3600, 3830]],
      floor: [[4300, 4500, -100], [4500, 4700, -200], [4700, 4900, -330], [4900, 5700, -480], [5700, 6900, -990],
        [6900, 7050, -520], [7050, 7200, -400], [7200, 7350, -280], [7350, 7500, -160], [7500, 7700, -60]],
      chests: [[640, 0], [1640, 144], [8100, 0], [10680, 1180], [13424, 0]],
      heads: [[2150, 200], [3860, 0], [10160, 1100], [11640, 720]],
      frogs: [[4000, 4120], [4140, 4260]],
      rows: [
        { x0: 2420, id: 'j0', power: null },
        { x0: 3940, id: 'j1', power: 'chocolate' },
        { x0: 9300, id: 'j3', power: null, ground: 1020 },
      ],
      cheetahScale: 0.85,
      cheetahs: [
        [1, 240, 1160, 0], [2, 13866, 14040, 0], [3, 2390, 2910, 0], [4, 9080, 9900, 1020],
        [5, 7780, 8320, 0], [6, 12809, 13344, 0], [7, 13505, 13826, 0],
      ],
      // Empty until Mitch places them. The spawn loops below still read these lists.
      fish: [],
      eels: [],
      urchins: [],
      driftLogs: [[5240, -480], [6300, -990]],
      cove: { wreckLeft: 5920, floor: -990 },
    };

    const JUNGLE_V2_BUBBLES = [[4420, -80], [4430, -50], [5080, -330], [5120, -310], [6000, -260], [6020, -230], [7140, -180], [7560, -90]];
    const JUNGLE_V2_WEED = [4520, 4830, 5010, 5330, 7090, 5775, 5920, 6270, 6520, 6730, 6800];
    const JUNGLE_V2_WEED_KIND = ['a', 'b', 'c', 'a', 'b', 'c', 'd', 'a', 'b', 'c', 'e'];
    const JUNGLE_V2_CORAL = [
      { x: 5260, h: -480, kind: 'brain' },
      { x: 7320, h: -280, kind: 'fan' },
      { x: 4900, h: -480, kind: 'tube' },
      { x: 5850, h: -990, kind: 'branch' },
      { x: 6380, h: -990, kind: 'branch-b' },
      { x: 6700, h: -990, kind: 'brain' },
    ];
    const JUNGLE_SWIM_X = 3.6;
    const SWIM_FRAME_MS = 75;
    const SWIM_STROKE_FRAMES = 6;
    const SWIM_STROKE_MS = SWIM_FRAME_MS * SWIM_STROKE_FRAMES;
    const SWIM_BOOST_START = SWIM_FRAME_MS * 3;
    const SWIM_BOOST_PX = 40;
    const SWIM_FLOAT_MS = 180;
    // Water pull. Tuned in px/s so a tap is instant and the drop between taps is obvious.
    const SWIM_GRAV_PX_S2 = 640;
    const SWIM_TERMINAL_PX_S = 280;
    const SWIM_KICK_PX_S = -250;
    const DIVE_ZONE_PX = 72;
    const DIVE_HOLD_MS = 150;
    const JUNGLE_SPRING_VY = -28;
    const JUNGLE_SPRING_W = 96;
    const JUNGLE_SPRING_H = 64;
    const JUNGLE_SPRING_FRAMES = 4;
    const JUNGLE_SPRING_PLANK_Y = [18, 23, 29, 8];
    const JUNGLE_VINE_W = 24;
    const JUNGLE_VINE_TILE_H = 32;
    const JUNGLE_CLIFF_TILE = 32;
    // Pride-rock ledge. Wider than 320 so x=48 sits on the vine (local 8480) and the right edge meets the cliff at 8820.
    const JUNGLE_LEDGE_W = 388;
    const JUNGLE_LEDGE_H = 144;
    const JUNGLE_LEDGE_ATTACH = 48;
    const JUNGLE_LEDGE_TIP_Y = 16;
    const JUNGLE_LEDGE_ROOT_Y = 64;
    const JUNGLE_LEDGE_CLIFF = 8820;
    const JUNGLE_LEDGE_CLIFF_H = 1020;
    const JUNGLE_MANTLE_MS = 450;

    function jungleLedgeSpec() {
      return {
        left: JUNGLE_LEDGE_CLIFF - JUNGLE_LEDGE_W,
        right: JUNGLE_LEDGE_CLIFF,
        w: JUNGLE_LEDGE_W,
        h: JUNGLE_LEDGE_H,
        attach: JUNGLE_LEDGE_ATTACH,
        cliffH: JUNGLE_LEDGE_CLIFF_H,
      };
    }

    function jungleLedgeT(lx) {
      const r = jungleLedgeSpec();
      if (lx < r.left || lx > r.right) return null;
      return (lx - r.left) / r.w;
    }

    function jungleLedgeTopImg(t) {
      return JUNGLE_LEDGE_TIP_Y + (JUNGLE_LEDGE_ROOT_Y - JUNGLE_LEDGE_TIP_Y) * t;
    }

    function jungleLedgeBotImg(t) {
      if (t <= 0) return JUNGLE_LEDGE_TIP_Y;
      return JUNGLE_LEDGE_TIP_Y + (JUNGLE_LEDGE_H - JUNGLE_LEDGE_TIP_Y) * Math.pow(t, 0.55);
    }

    function jungleLedgeImgTopH() {
      return JUNGLE_LEDGE_CLIFF_H + JUNGLE_LEDGE_ROOT_Y;
    }

    function jungleLedgeTopHeight(lx) {
      const r = jungleLedgeSpec();
      if (lx < r.left || lx > r.right) return null;
      // Art top line: y = 16 + 48 x / 387, x = 0 at the tip and 387 at the cliff.
      const x = Math.min(387, Math.max(0, lx - r.left));
      const imgY = JUNGLE_LEDGE_TIP_Y + (JUNGLE_LEDGE_ROOT_Y - JUNGLE_LEDGE_TIP_Y) * (x / 387);
      return jungleLedgeImgTopH() - imgY;
    }

    function jungleLedgeBottomHeight(lx) {
      const t = jungleLedgeT(lx);
      if (t == null) return null;
      return jungleLedgeImgTopH() - jungleLedgeBotImg(t);
    }

    function jungleLedgeBeginMantle(p) {
      const o = state.jungleOrigin || 0;
      const r = jungleLedgeSpec();
      const landLx = r.left + 96;
      const landH = jungleLedgeTopHeight(landLx);
      state.ledgeMantle = {
        t: 0,
        dur: JUNGLE_MANTLE_MS,
        x0: p.x,
        y0: p.y,
        x1: o + landLx - p.w * 0.5,
        y1: state.groundY - landH - p.h,
      };
      p.climbing = true;
      p.onLedge = false;
      p.onGround = false;
      p.vx = 0;
      p.vy = 0;
      state.jumpAnim = null;
      state.facing = 1;
    }

    function jungleLedgeStepMantle(p, dt) {
      const m = state.ledgeMantle;
      if (!m) return false;
      m.t += dt;
      const u = Math.min(1, m.t / m.dur);
      const s = u * u * (3 - 2 * u);
      p.x = m.x0 + (m.x1 - m.x0) * s;
      p.y = m.y0 + (m.y1 - m.y0) * s;
      p.vx = 0;
      p.vy = 0;
      p.climbing = true;
      p.onGround = false;
      p.onLedge = false;
      state.facing = 1;
      m.frame = Math.min(5, Math.floor(u * 6));
      if (u >= 1) {
        p.x = m.x1;
        p.y = m.y1;
        p.climbing = false;
        p.onGround = true;
        p.onLedge = true;
        p.vx = 0;
        p.vy = 0;
        p._slideV = 0;
        p._standSurfaceY = p.y + p.h;
        state._ledgeSettle = 180;
        state.ledgeMantle = null;
        state.jumpAnim = null;
      }
      return true;
    }

    function beginAttackSlide() {
      if (state.attackSlide && state.attackSlide.flat) return;
      if (!state.attackSlide || state.attackSlide.phase !== 'slide') {
        state.attackSlide = { phase: 'slide', t: 0, ramp: false };
      }
      state._ledgeSlidePose = 'slope';
    }

    function finishAttackSlide(ontoFlat) {
      if (!state.attackSlide || state.attackSlide.phase !== 'slide') return;
      if (ontoFlat) {
        const surface = state.groundY - JUNGLE_LEDGE_CLIFF_H;
        const body = state.player;
        state.attackSlide.flat = true;
        state.attackSlide.ramp = false;
        state.attackSlide.decelT = 0;
        state.attackSlide.t = 0;
        state._ledgeSlidePose = 'flat';
        if (body) {
          body.y = surface - body.h;
          body.vy = 0;
          body.onGround = true;
          body._standSurfaceY = surface;
        }
        return;
      }
      state.attackSlide = null;
      state._ledgeSlidePose = '';
    }

    function tickAttackSlide(dt) {
      const a = state.attackSlide;
      if (!a || a.flat) return;
      a.t += dt;
      if (a.phase !== 'stand') return;
      const art = jungleArtReady(attackSlideImage('stand'));
      const dur = art ? (4 * 1000) / 10 : 300;
      if (a.t >= dur) state.attackSlide = null;
    }

    // Flat run-out after the rock: slow for a quarter second, then stand up.
    function jungleLedgeCoast(p, dt, scale) {
      const a = state.attackSlide;
      if (!a || !a.flat) return false;
      const surface = state.groundY - JUNGLE_LEDGE_CLIFF_H;
      p.h = STAND_H;
      p.onGround = true;
      p.onLedge = false;
      p.vy = 0;
      p.y = surface - p.h;
      p._standSurfaceY = surface;
      state.facing = 1;
      state.jumpAnim = null;
      if (a.phase !== 'stand') {
        a.decelT = (a.decelT || 0) + dt;
        p.vx *= 0.82;
        p.x += p.vx * scale;
        a.t = (a.t || 0) + dt;
        state._ledgeSlidePose = 'flat';
        if (a.decelT >= 250) {
          a.phase = 'stand';
          a.t = 0;
          p.vx = 0.8;
          state._ledgeSlidePose = 'stand';
        }
      } else {
        a.t = (a.t || 0) + dt;
        p.vx *= 0.9;
        p.x += p.vx * scale;
        state._ledgeSlidePose = 'stand';
        if (a.t >= 500) {
          state.attackSlide = null;
          state._ledgeSlidePose = '';
          state._postSlideCam = true;
          state._postSlideFeet = surface;
          p.vx = 0;
          p.y = surface - p.h;
          clearKeys();
          state.holdMoveSince = 0;
        }
      }
      return true;
    }

    function attackSlideImage(kind) {
      const navy = state.char !== 'b';
      if (kind === 'stand') return navy ? state.attackStandNavy : state.attackStandWhite;
      if (kind === 'ramp') return navy ? state.attackRampNavy : state.attackRampWhite;
      return navy ? state.attackSlideNavy : state.attackSlideWhite;
    }

    function attackSlideHits(p, box) {
      if (ENEMIES_PAUSED || !p || !box) return false;
      if (!state.attackSlide || state.attackSlide.phase !== 'slide') return false;
      return aabb(p, box);
    }

    function defeatBySlide(en) {
      en.dead = true;
      en.hazard = false;
      en.speed = 0;
      en.vy = -3.2;
      en.vx = 0;
      en.dir = 0;
      en.flip = 0;
      playSfx('stomp');
    }

    function jungleLedgeSlide(p, scale) {
      if (state._ledgeSettle > 0) {
        state._ledgeSettle = Math.max(0, state._ledgeSettle - (scale || 1) * (1000 / 60));
        p.vx = 0;
        p.vy = 0;
        p._slideV = 0;
        if (p._standSurfaceY != null) p.y = p._standSurfaceY - p.h;
        return;
      }
      if (!p.onLedge || !p.onGround) return;
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      if (jungleLedgeTopHeight(lx) == null) {
        const ontoFlat = lx >= jungleLedgeSpec().right && p.vy >= 0;
        p.onLedge = false;
        p._slideV = 0;
        finishAttackSlide(ontoFlat);
        return;
      }
      beginAttackSlide();
      const along = GRAV * (48 / Math.hypot(JUNGLE_LEDGE_W, 48)) + 0.05;
      let slide = (p._slideV || 0) + along * scale;
      if (slide > 4.4) slide = 4.4;
      if (state.keys.left) slide = Math.max(0, slide - 0.22 * scale);
      p._slideV = slide;
      p.vx += slide;
      if (p.vx > 7.4) p.vx = 7.4;
      if (p.vx > 0.2) state.facing = 1;
    }

    function jungleLedgeResolve(p, prevY) {
      if (!p || p.climbing || state.ledgeMantle) return false;
      const o = state.jungleOrigin || 0;
      const lx = p.x + p.w * 0.5 - o;
      const g = state.groundY;
      const topH = jungleLedgeTopHeight(lx);
      if (topH == null) {
        if (p.onLedge) {
          const ontoFlat = lx >= jungleLedgeSpec().right && p.vy >= 0;
          p.onLedge = false;
          p._slideV = 0;
          finishAttackSlide(ontoFlat);
        }
        return false;
      }
      const topY = g - topH;
      const botY = g - jungleLedgeBottomHeight(lx);
      const feet = p.y + p.h;
      const prevFeet = (prevY == null ? p.y : prevY) + p.h;
      if (p.onLedge && p.vy >= 0) {
        p.y = topY - p.h;
        p.vy = 0;
        p.onGround = true;
        p._standSurfaceY = topY;
        return true;
      }
      if (!p.onLedge && p.vy >= 0 && prevFeet <= topY + 4 && feet >= topY - 0.5 && feet <= topY + 48) {
        p.y = topY - p.h;
        p.vy = 0;
        p.onGround = true;
        p.onLedge = true;
        p._standSurfaceY = topY;
        return true;
      }
      const rock = jungleLedgeSpec();
      const rockL = o + rock.left;
      const rockR = o + rock.right;
      if (feet > topY + 8 && p.y < botY && p.x + p.w > rockL && p.x < rockR) {
        const penL = p.x + p.w - rockL;
        const penR = rockR - p.x;
        p.x = penL < penR ? rockL - p.w : rockR;
        p.vx = 0;
        return false;
      }
      const head = p.y;
      const prevHead = prevY == null ? head : prevY;
      const risingInto = p.vy < 0 && prevHead >= botY - 2 && head < botY && feet > topY + 4;
      const buried = head < botY && feet > topY + 8 && head > topY;
      if (risingInto || buried) {
        p.y = botY;
        p.vy = 0;
        p.onLedge = false;
        p.onGround = false;
        finishAttackSlide(false);
        return false;
      }
      return false;
    }

    function jungleV2Segments() {
      if (jungleV2Segments.rows) return jungleV2Segments.rows;
      const L = JUNGLE_V2_LAYOUT;
      const rows = L.dry.concat([[L.creek.x0, L.creek.x1, L.creek.bed]], L.floor);
      rows.sort((a, b) => a[0] - b[0]);
      jungleV2Segments.rows = rows;
      return rows;
    }

    // The walkable floor after the slide, in world y. The camera rests on this
    // the way the desert rests on the opening ground.
    function postSlideFloorFeet(p) {
      if (!p) return state.groundY;
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      const h = jungleV2FloorH(lx);
      if (h == null) return state._postSlideFeet != null ? state._postSlideFeet : state.groundY;
      return state.groundY - h;
    }

    function jungleV2FloorH(lx) {
      if (lx < 0 || lx >= 16800) return null;
      const rows = jungleV2Segments();
      for (let i = 0; i < rows.length; i++) {
        const s = rows[i];
        if (lx >= s[0] && lx < s[1]) return s[2];
      }
      return 0;
    }

    function jungleV2Claims(p) {
      if (!JUNGLE_V2 || !p) return false;
      if (state.cityOrigin && p.x + p.w * 0.5 >= state.cityOrigin - 2) return false;
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      return jungleV2FloorH(lx) != null;
    }

    function swimBodyBottom(p) {
      const sole = state.char !== 'b' ? 68 : 70;
      return p.y + p.h - (sole - 28);
    }

    function jungleV2ResolveWalls(p, prevX) {
      if (!JUNGLE_V2 || !p || (state.cityOrigin && p.x + p.w * 0.5 >= state.cityOrigin - 2)) return;
      const dir = p.x > prevX + 0.01 ? 1 : p.x < prevX - 0.01 ? -1 : 0;
      if (!dir) return;
      const origin = state.jungleOrigin || 0;
      const probe = dir > 0 ? p.x + p.w - 1 : p.x + 1;
      const lx = probe - origin;
      const h = jungleV2FloorH(lx);
      if (h == null) return;
      const floorY = state.groundY - h;
      const feet = p.swimming ? swimBodyBottom(p) : p.y + p.h;
      if (!(floorY < feet - 4)) return;
      const rows = jungleV2Segments();
      let face = origin + lx;
      for (let i = 0; i < rows.length; i++) {
        const s = rows[i];
        if (lx >= s[0] && lx < s[1]) {
          face = origin + (dir > 0 ? s[0] : s[1]);
          break;
        }
      }
      if (dir > 0) p.x = Math.min(p.x, face - p.w);
      else p.x = Math.max(p.x, face);
      p.vx = 0;
      p._blockedH = true;
    }

    function jungleV2TryLand(p, prevY) {
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      const h = jungleV2FloorH(lx);
      if (h == null) return false;
      const g = state.groundY;
      const floorY = g - h;
      const feet = p.y + p.h;
      const prevFeet = prevY == null ? feet : prevY + p.h;
      if (p.vy < 0 && feet < floorY) return false;
      // Already below a high top: drop to the main ground instead of snapping up.
      if (h > 80 && feet > floorY + 28 && prevFeet > floorY + 12) {
        if (feet >= g - 0.5) {
          p.y = g - p.h;
          p.vy = 0;
          p.onGround = true;
          p._standSurfaceY = g;
          return true;
        }
        return false;
      }
      if (p.vy >= 0 && feet >= floorY - 0.5) {
        p.y = floorY - p.h;
        p.vy = 0;
        p.onGround = true;
        p._standSurfaceY = floorY;
        return true;
      }
      return false;
    }

    function jungleV2SpringFrame(spr) {
      const comp = spr && spr.comp ? spr.comp : 0;
      const snap = spr && spr.snap ? spr.snap : 0;
      if (snap > 0.45) return 3;
      if (comp > 0.72) return 2;
      if (comp > 0.32) return 1;
      return 0;
    }

    function jungleV2SpringPlankY() {
      const frame = jungleV2SpringFrame(state._spring);
      return state.groundY - JUNGLE_SPRING_H + JUNGLE_SPRING_PLANK_Y[frame];
    }

    // Riding the black panther, within three character widths of the vine
    // that leads up to the springboard. On foot, or farther away, no hint.
    function pantherNearVine(p) {
      if (!JUNGLE_V2 || !p || state.power !== 'panther' || state.mount) return false;
      const vine = (state.climbs || []).find((item) => item && item.kind === 'vine');
      if (!vine) return false;
      const reach = STAND_W * 3;
      return p.x + p.w > vine.x - reach && p.x < vine.x + (vine.w || 24) + reach;
    }

    // Above the panther for the one emergence hint, or above him near the vine.
    function pantherPressBAnchor(p) {
      if (pantherNearVine(p)) return { x: p.x + p.w * 0.5, top: p.y };
      if (state.power === 'panther') return null;
      const now = Date.now();
      const list = state.pickups || [];
      for (let i = 0; i < list.length; i++) {
        const pk = list[i];
        if (!pk || pk.power !== 'panther' || !(pk.pressBUntil > now)) continue;
        return { x: pk.x + (pk.w || 150) * 0.5 + 108, top: pk.y + (pk.h || 70) * 0.35 };
      }
      return null;
    }

    function pantherAtSpringOrVine(p) {
      if (!JUNGLE_V2 || !p || !p.onGround || p.swimming) return false;
      if (jungleV2OverSpring(p)) return true;
      const vine = (state.climbs || []).find((item) => item && item.kind === 'vine');
      if (!vine) return false;
      const mid = p.x + p.w * 0.5;
      return Math.abs(mid - (vine.x + vine.w * 0.5)) <= (vine.w || 24) + 20;
    }

    function jungleV2OverSpring(p) {
      const s = JUNGLE_V2_LAYOUT.spring;
      if (!s || !p) return false;
      const o = state.jungleOrigin || 0;
      return p.x + p.w > o + s.x0 + 6 && p.x < o + s.x1 - 6;
    }

    function jungleV2OnSpring(p) {
      if (!JUNGLE_V2 || !p || !p.onGround) return false;
      if (!jungleV2OverSpring(p)) return false;
      const feet = p.y + p.h;
      if (Math.abs(feet - state.groundY) <= 10) return true;
      if (!jungleArtReady(state.jungleSpringSheet)) return false;
      return Math.abs(feet - jungleV2SpringPlankY()) <= 8;
    }

    function jungleV2StickSpring(p) {
      if (!jungleArtReady(state.jungleSpringSheet)) return false;
      if (!p || p.climbing || p.onLedge || p.swimming || state.ledgeMantle || p.vy < 0) return false;
      if (!jungleV2OverSpring(p)) return false;
      const plank = jungleV2SpringPlankY();
      const feet = p.y + p.h;
      if (feet < plank - 14 || feet > state.groundY + 6) return false;
      p.y = plank - p.h;
      p.vy = 0;
      p.onGround = true;
      p._standSurfaceY = plank;
      return true;
    }

    function jungleV2ClimbingVine(p) {
      if (state.ledgeMantle) return true;
      if (!p || !p.climbing) return false;
      const vine = (state.climbs || []).find((item) => item && item.kind === 'vine');
      if (!vine) return false;
      const mid = p.x + p.w * 0.5;
      return Math.abs(mid - (vine.x + vine.w * 0.5)) <= vine.w + 8;
    }

    function drawVineClimbFrame(frame, feetY) {
      const navy = state.char !== 'b';
      const atlas = navy ? state.vineClimbNavy : state.vineClimbWhite;
      if (!atlas || !atlas.complete || atlas.naturalWidth < 51) return false;
      const frames = 8;
      const fw = Math.floor(atlas.naturalWidth / frames) || 51;
      const fh = atlas.naturalHeight;
      if (fh < 8) return false;
      const fi = ((frame % frames) + frames) % frames;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(atlas, fi * fw, 0, fw, fh, Math.round(-fw * 0.5), Math.round(feetY - fh), fw, fh);
      return true;
    }

    function jungleV2Spring() {
      return state._spring || (state._spring = { t: 0, comp: 0, snap: 0 });
    }

    function jungleArtReady(img) {
      return !!(img && img.complete && img.naturalWidth > 8);
    }

    function jungleV2TickSpring(dt) {
      const s = jungleV2Spring();
      const p = state.player;
      const on = !!(p && jungleV2OnSpring(p));
      if (on) {
        s.t += dt;
        s.comp = 0.18 + 0.16 * Math.sin(s.t / 160);
      } else if (s.comp > 0) {
        s.comp = Math.max(0, s.comp - dt / 70);
      }
      if (s.snap > 0) s.snap = Math.max(0, s.snap - dt / 140);
    }

    function jungleV2JumpVy(p) {
      if (!jungleV2OnSpring(p)) return jumpNow();
      const s = jungleV2Spring();
      s.comp = 1;
      s.snap = 1;
      state._camRise = true;
      state._springCam = true;
      state._rockledgeCam = true;
      return JUNGLE_SPRING_VY;
    }

    function jungleSpringTracking(p) {
      return !!(
        state._springCam &&
        p &&
        !p.climbing &&
        !state.ledgeMantle &&
        !p.onGround &&
        !p.swimming
      );
    }

    // Fast follow, no speed cap, so the spring shot stays centered.
    function jungleSpringTrackStep(p) {
      const yRest = p.y + p.h * 0.5 - worldViewH() * 0.5;
      const xRest = Math.max(0, p.x + p.w * 0.5 - worldViewW() * 0.5);
      const dt = state._camDt || 16.67;
      applyVerticalCamera(dt / (1000 / 60), yRest, 0.5, 0);
      state.camsX = dampCamera(state.camsX || 0, xRest, dt, easeTau(0.5));
      state._springCamHandoff = true;
    }

    // Ease horizontal framing back to the shared 45% follow. Vertical easing
    // stays with the vine climb or the normal ground camera.
    function jungleSpringHandoffX(p) {
      if (!state._springCamHandoff || !p) return false;
      const xRest = Math.max(0, p.x + p.w * 0.5 - worldViewW() * 0.45);
      const nx = dampCamera(state.camsX || 0, xRest, state._camDt || 16.67, easeTau(0.35));
      if (nx === xRest) state._springCamHandoff = false;
      state.camsX = nx;
      return true;
    }

    function jungleV2InPit(lx) {
      const w = JUNGLE_V2_LAYOUT.water;
      return lx >= w.x0 && lx <= w.x1;
    }

    function jungleV2Splash(x, y) {
      const list = state.splashes || (state.splashes = []);
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const sp = 1.2 + Math.random() * 2.2;
        list.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(ang) * sp * (Math.random() < 0.5 ? -1 : 1),
          vy: -Math.abs(Math.sin(ang) * sp) - 0.4,
          life: 260 + Math.random() * 200,
        });
      }
    }

    function facingWaterEdge(p) {
      if (!p || p.swimming || state.power === 'panther' || !p.onGround) return false;
      const o = state.jungleOrigin || 0;
      const w = JUNGLE_V2_LAYOUT.water;
      const lx = p.x + p.w * 0.5 - o;
      const face = state.facing || 1;
      if (face > 0 && lx >= w.x0 - DIVE_ZONE_PX && lx < w.x0) return true;
      if (face < 0 && lx <= w.x1 + DIVE_ZONE_PX && lx > w.x1) return true;
      return false;
    }

    function startDiveIfReady(p) {
      if (!p || state.waterEntry || state.jumpLatch || !state.keys.jump) return false;
      if (!facingWaterEdge(p)) return false;
      beginDive(p);
      return true;
    }

    function beginDive(p) {
      state.waterEntry = { kind: 'dive', phase: 'hold', t: 0 };
      state.jumpLatch = true;
      state.jumpBufferUntil = 0;
      state.jumpAnim = null;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
    }

    function stepWaterEntry(p, dt) {
      const e = state.waterEntry;
      if (!e || e.kind !== 'dive' || state.power === 'panther') return false;
      if (e.phase !== 'fly') {
        e.t += dt;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        const g = state.groundY;
        if (p.y + p.h !== g) p.y = g - p.h;
        if (e.t >= DIVE_HOLD_MS) {
          e.phase = 'fly';
          e.t = 0;
          p.onGround = false;
          p.vy = 2;
          p.vx = (state.facing || 1) * 5.2;
        }
        return true;
      }
      e.t += dt;
      if (p.swimming || e.t >= 5 * (1000 / 12)) {
        state.waterEntry = null;
        p._swimLoopT = 0;
      }
      return false;
    }

    function jungleV2SyncWater(p) {
      if (!p || p.wading || state.enteredCity) return;
      const o = state.jungleOrigin || 0;
      const w = JUNGLE_V2_LAYOUT.water;
      const surfaceY = state.groundY - w.surface;
      const body = swimBodyBottom(p);
      const onLand = p.onGround && (p._standSurfaceY == null || p._standSurfaceY <= surfaceY);
      if (p.swimming && onLand && body <= surfaceY) {
        p.swimming = false;
        p._swimLoopT = 0;
        p._strokeT = null;
        p._floatT = 0;
        return;
      }
      if (p.swimming) return;
      if (body <= surfaceY || onLand) return;
      const lx0 = p.x - o;
      const lx1 = p.x + p.w - o;
      if (lx1 < w.x0 + 2 || lx0 > w.x1 - 2) return;
      const mid = (lx0 + lx1) * 0.5;
      if (!jungleV2InPit(mid)) return;
      p.swimming = true;
      p.vy *= 0.3;
      p.onGround = false;
      p._strokeT = null;
      p._floatT = 0;
      p._waterJumpHeld = !!state.keys.jump;
      if (state.power !== 'panther') {
        if (state.waterEntry && state.waterEntry.kind === 'dive') state.waterEntry = null;
        p._swimLoopT = 0;
      }
      state.lastGroundedAt = 0;
      state.jumpAnim = null;
      jungleV2Splash(p.x + p.w * 0.5, surfaceY);
    }

    function beginWaterExit(p, face) {
      const o = state.jungleOrigin || 0;
      const w = JUNGLE_V2_LAYOUT.water;
      const g = state.groundY;
      if (face > 0 && p.x + p.w > o + w.x1) p.x = o + w.x1 - p.w;
      if (face < 0 && p.x < o + w.x0) p.x = o + w.x0;
      state.waterExit = {
        t: 0,
        x0: p.x,
        y0: p.y,
        x1: face > 0 ? o + w.x1 + 2 : o + w.x0 - p.w - 2,
        y1: g - p.h,
        face,
      };
      state.facing = face;
      p.vx = 0;
      p.vy = 0;
    }

    function stepWaterExit(p, dt) {
      const e = state.waterExit;
      if (!e) return false;
      e.t += dt;
      const goalY = e.y0 + Math.min(1, e.t / 280) * (e.y1 - e.y0);
      const dy = Math.max(-12, Math.min(12, goalY - p.y));
      p.y += dy;
      p.vy = 0;
      p.vx = 0;
      const feet = p.y + p.h;
      if (feet <= state.groundY + 0.5) {
        const dx = Math.max(-8, Math.min(8, e.x1 - p.x));
        p.x += dx;
      }
      if (Math.abs(p.y - e.y1) <= 0.5 && Math.abs(p.x - e.x1) <= 1) {
        p.x = e.x1;
        p.y = e.y1;
        p.swimming = false;
        p.onGround = true;
        p.vy = 0;
        p.vx = 0;
        p._strokeT = null;
        p._floatT = 0;
        state.waterEntry = null;
        p._standSurfaceY = state.groundY;
        state.waterExit = null;
        state.jumpAnim = null;
        state.jumpLatch = false;
      } else {
        p.swimming = true;
        p.onGround = false;
      }
      return true;
    }

    function jungleV2TryExit(p) {
      if (!p || !p.swimming) return false;
      const o = state.jungleOrigin || 0;
      const w = JUNGLE_V2_LAYOUT.water;
      const g = state.groundY;
      const surfaceY = g - w.surface;
      const feet = p.y + p.h;
      const lx = p.x + p.w * 0.5 - o;
      const body = swimBodyBottom(p);
      const atSurface = body <= surfaceY + 8;
      const withinReach = body <= g + 24 && body >= g - 90;
      if (!state.keys.jump) p._waterJumpHeld = false;
      const freshJump = !!state.keys.jump && !p._waterJumpHeld;
      const nearRight = lx + p.w * 0.5 >= w.x1 - 24;
      const nearLeft = lx - p.w * 0.5 <= w.x0 + 24;
      if ((atSurface || withinReach) && nearRight && (state.keys.right || freshJump)) {
        beginWaterExit(p, 1);
        return true;
      }
      if ((atSurface || withinReach) && nearLeft && (state.keys.left || freshJump)) {
        beginWaterExit(p, -1);
        return true;
      }
      if (feet <= g + 1 && (lx <= w.x0 || lx >= w.x1) && !state.waterExit) {
        p.swimming = false;
        p._strokeT = null;
        p._floatT = 0;
        state.waterEntry = null;
        p.onGround = true;
        p.vy = 0;
        const drop = p.y + p.h - g;
        if (drop > 0 && drop <= 12) p.y = g - p.h;
        p._standSurfaceY = g;
        return true;
      }
      return false;
    }

    function swimEase(u) {
      const t = Math.max(0, Math.min(1, u));
      return t * t * (3 - 2 * t);
    }

    // +40px of rise, eased across stroke frames 4 to 6. Negative is up.
    function swimStrokeBoost(t0, t1) {
      const lo = Math.max(t0, SWIM_BOOST_START);
      const hi = Math.min(t1, SWIM_STROKE_MS);
      if (hi <= lo) return 0;
      const span = SWIM_STROKE_MS - SWIM_BOOST_START;
      return -SWIM_BOOST_PX * (swimEase((hi - SWIM_BOOST_START) / span) - swimEase((lo - SWIM_BOOST_START) / span));
    }

    function jungleV2IntegrateSwim(p, dt, scale) {
      if (state.waterExit) return;
      const left = !!state.keys.left;
      const right = !!state.keys.right;
      const target = right && !left ? JUNGLE_SWIM_X : left && !right ? -JUNGLE_SWIM_X : 0;
      const drag = JUNGLE_SWIM_X / 10;
      if (target === 0) {
        if (Math.abs(p.vx) <= drag * scale) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * drag * scale;
      } else if (p.vx < target) p.vx = Math.min(target, p.vx + (JUNGLE_SWIM_X / 5) * scale);
      else p.vx = Math.max(target, p.vx - (JUNGLE_SWIM_X / 5) * scale);
      if (p.vx > 0.2) state.facing = 1;
      if (p.vx < -0.2) state.facing = -1;

      const jump = !!state.keys.jump;
      const fresh = jump && !p._waterJumpHeld;
      p._waterJumpHeld = jump;
      if (fresh) {
        p._strokeT = 0;
        p._floatT = 0;
      }
      if (jungleV2TryExit(p)) return;

      if (p._strokeT != null) {
        const t1 = p._strokeT + dt;
        if (t1 >= SWIM_STROKE_MS) {
          p._strokeT = null;
          p._floatT = 0;
        } else p._strokeT = t1;
      } else p._floatT = (p._floatT || 0) + dt;
      if (state.power !== 'panther') p._swimLoopT = (p._swimLoopT || 0) + dt;
      if (fresh) {
        p.vy = SWIM_KICK_PX_S / 60;
        if (state.power !== 'panther') p._swimLoopT = 400;
      } else {
        p.vy += (SWIM_GRAV_PX_S2 / 3600) * scale;
        const terminal = SWIM_TERMINAL_PX_S / 60;
        if (p.vy > terminal) p.vy = terminal;
      }

      const prevX = p.x;
      p.x += p.vx * scale;
      if (p.x < 0) p.x = 0;
      resolveWallsX(p, prevX);
      jungleV2ResolveWalls(p, prevX);
      const prevFeet = p.y + p.h;
      p.y += p.vy * scale;
      const nest = state.coveNest;
      if (nest && p.vy >= 0 && prevFeet <= nest.y + 2 && p.y + p.h >= nest.y && p.x + p.w > nest.x && p.x < nest.x + nest.w) {
        p.y = nest.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.swimming = false;
        p._strokeT = null;
        p._floatT = 0;
        state.waterEntry = null;
        p._standSurfaceY = nest.y;
      }
      if (jungleV2TryExit(p)) return;
      const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
      const h = jungleV2FloorH(lx);
      const floorY = h == null ? state.groundY : state.groundY - h;
      if (p.vy >= 0 && p.y + p.h >= floorY) {
        p.y = floorY - p.h;
        p.vy = 0;
        p.onGround = true;
        p._standSurfaceY = floorY;
        if (state.power !== 'panther') {
          p.swimming = false;
          p.wading = true;
          p._swimLoopT = 0;
        }
      } else p.onGround = false;
      if (!p.swimming) return;
      const pit = JUNGLE_V2_LAYOUT.water;
      const surfaceY = state.groundY - pit.surface;
      const body = swimBodyBottom(p);
      if (lx > pit.x0 + 80 && lx < pit.x1 - 220 && body < surfaceY) {
        p.y += surfaceY - body;
        if (p.vy < 0) p.vy = 0;
      }
    }

    function jungleV2WaterCamRest(p) {
      if (!JUNGLE_V2 || !p || cityCameraActive()) return null;
      const o = state.jungleOrigin || 0;
      const lx = p.x + p.w * 0.5 - o;
      const water = JUNGLE_V2_LAYOUT.water;
      const inPit = lx >= water.x0 - 8 && lx <= water.x1 + 8;
      if (!inPit) return null;
      const surfaceY = state.groundY - water.surface;
      const feet = p.y + p.h;
      const below = feet > surfaceY + 8;
      if (!p.swimming && !p.wading && !(below && !p.onGround)) return null;
      if (!p.swimming && !p.wading && p.onGround && Math.abs(feet - state.groundY) <= 64) return null;
      const view = worldViewH();
      const anchor = p.y + p.h * 0.5;
      let target = anchor - view * 0.48;
      const floorY = state.groundY - water.deepest;
      const maxCam = floorY + 48 - view;
      if (target > maxCam) target = maxCam;
      return target;
    }

    function jungleV2KeepOnScreen(p) {
      if (!p) return;
      const view = worldViewH();
      const margin = 18;
      let cam = state.camsY || 0;
      const minCam = p.y + p.h + margin - view;
      const maxCam = p.y - margin;
      if (minCam > maxCam) return;
      if (cam < minCam) cam = minCam;
      if (cam > maxCam) cam = maxCam;
      state.camsY = cam;
    }

    function jungleV2StepWater(dt, scale) {
      const g = state.groundY;
      const t = Date.now() / 1000;
      for (const f of state.waterLife || []) {
        if (f.range && f.speed) {
          f.cx += (f.dir || 1) * f.speed * scale;
          const half = f.range * 0.5;
          if (f.cx > f.home + half) {
            f.cx = f.home + half;
            f.dir = -1;
          } else if (f.cx < f.home - half) {
            f.cx = f.home - half;
            f.dir = 1;
          }
        }
        let bob = 0;
        if (f.kind === 'eel') bob = Math.sin(t * 3 + (f.phase || 0)) * 12;
        else if (f.kind === 'drift') bob = 0;
        else if (f.kind === 'small' || f.kind === 'piranha') bob = Math.sin(t * 2 + (f.phase || 0)) * 2;
        let seat = f.hgt;
        if (f.kind === 'drift') {
          const fh = jungleV2FloorH(f.cx - (state.jungleOrigin || 0));
          if (fh != null) seat = fh;
        }
        f.cy = g - seat + bob - (f.kind === 'drift' ? 8 : 0);
      }
      const sparks = state.splashes || [];
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        s.x += (s.vx || 0) * scale;
        s.y += (s.vy || 0) * scale;
        s.vy = (s.vy || 0) + 0.08 * scale;
        if (s.life <= 0) sparks.splice(i, 1);
      }
      tickCoveFish(dt);
    }

    function jungleV2TouchHazards(p, invuln, scale) {
      jungleV2StepWater(state._stepDt || 16.67, scale || 1);
      if (!p) return false;
      for (const item of state.covePickups || []) {
        if (item.got || item.decor) continue;
        if (!aabb(p, item)) continue;
        item.got = true;
        jungleV2Splash(item.x + item.w * 0.5, item.y + item.h * 0.4);
      }
      if (COVE_FISH_ACTIVE && !invuln && !p.climbing && touchCoveFish(p)) return true;
      if (ENEMIES_PAUSED || invuln || p.climbing) return false;
      for (const f of state.waterLife || []) {
        if (!f.hazard) continue;
        const box = { x: f.cx - f.w / 2, y: f.cy - f.h / 2, w: f.w, h: f.h };
        if (attackSlideHits(p, box)) {
          defeatBySlide(f);
          continue;
        }
        if (!aabb(p, box)) continue;
        if (takeChocolateHit()) {
          p.vy = -4;
          return false;
        }
        if (state.power === 'bike' || state.power === 'panther') {
          bikeHitSurvive();
          return false;
        }
        if (state.power) {
          losePower();
          p.vy = -4;
          return false;
        }
        loseTry('fish');
        return true;
      }
      return false;
    }

    function jungleV2PushRow(boxes, origin, g, row, designI) {
      // Rows on the main ground keep the opening clearance. The post-slide
      // plateau row sits lower so a standing jump's head reaches the underside.
      // 200px is inside the measured jump (the hitbox head rises about 287px,
      // the drawn head a bit less).
      const under = row.ground ? 200 : Math.round((CITY_HEADBUTT_CLEAR * STAND_H) / 134);
      const bottom = g - (row.ground || 0) - under;
      let x = origin + row.x0;
      for (let i = 0; i < 5; i++) {
        const design = JUNGLE_BLOCK_DESIGNS[designI % JUNGLE_BLOCK_DESIGNS.length];
        designI += 1;
        const w = JUNGLE_BLOCK_W[design];
        boxes.push({
          x,
          y: bottom - JUNGLE_BLOCK_H,
          w,
          h: JUNGLE_BLOCK_H,
          hit: false,
          lit: false,
          bounce: 0,
          platform: false,
          kind: 'jungle-block',
          rain: false,
          design,
          rowId: row.id,
          power: null,
          bobPhase: 0,
          bobAmp: 0,
        });
        x += w + JUNGLE_BLOCK_GAP;
      }
      return designI;
    }

    function jungleV2AddMover(list, origin, kind, x, hgt, dir, w, h, range, speed, phase, hazard) {
      list.push({
        kind,
        hazard: !!hazard,
        home: origin + x,
        cx: origin + x,
        hgt,
        dir: dir || 1,
        w,
        h,
        range,
        speed,
        phase: phase || 0,
        bob: kind === 'drift' ? 8 : 0,
        cy: 0,
      });
    }

    function buildJungleLevelV2(opts) {
      const origin = (opts && opts.originX) || 0;
      const replace = !opts || opts.replace !== false;
      const g = state.groundY;
      const L = JUNGLE_V2_LAYOUT;
      const solids = [];
      const cheetahs = [];
      const frogs = [];
      const boxes = [];
      const ox = (v) => v + origin;

      if (replace) {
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
        state.sectionLen = L.flagX;
        state.enteredJungle = true;
      }

      const chestH = 96;
      const chestW = 118;
      const headH = 112;
      const headW = 100;
      L.chests.forEach((r, n) => {
        solids.push({
          x: ox(r[0]),
          y: g - r[1] - chestH,
          w: chestW,
          h: chestH,
          kind: 'treasure',
          variant: n % 3,
          solid: true,
          oneWay: false,
        });
      });
      L.heads.forEach((r, n) => {
        solids.push({
          x: ox(r[0]),
          y: g - r[1] - headH,
          w: headW,
          h: headH,
          kind: 'stone-head',
          variant: n % 3,
          solid: true,
          oneWay: false,
        });
      });
      L.logs.forEach((r, i) => {
        solids.push({
          x: ox(r[0]),
          y: g,
          restY: g,
          bobT: null,
          logIndex: i,
          w: r[1] - r[0],
          h: 34,
          kind: 'jungle-log',
          oneWay: true,
          solid: true,
        });
      });

      const scale = L.cheetahScale;
      const cw = Math.round(CHEETAH_W * scale);
      const chh = Math.round(CHEETAH_H * scale);
      L.cheetahs.forEach((r) => {
        const n = r[0];
        const left = ox(r[1]);
        const right = ox(r[2]);
        const floorH = r[3];
        const surfaceY = g - floorH;
        const speed = 2.86 + ((n - 1) % 4) * 0.293;
        cheetahs.push({
          x: Math.min(right - cw - 12, left + 36),
          y: surfaceY - chh,
          w: cw,
          h: chh,
          vx: n % 2 === 0 ? -speed : speed,
          left,
          right,
          walkT: n * 0.6,
          kind: 'cheetah',
          surfaceY,
          floorH,
          scale,
          v2: true,
          dead: false,
          vy: 0,
          flip: 0,
        });
      });

      L.frogs.forEach((r, fi) => {
        const left = ox(r[0]);
        const right = ox(r[1]);
        frogs.push({
          x: left + 8,
          y: g - FROG_H,
          w: FROG_W,
          h: FROG_H,
          baseY: g - FROG_H,
          left,
          right,
          facing: fi === 0 ? 1 : -1,
          phase: 'pause',
          phaseT: fi * 280,
          hopT: 0,
          hopDur: 420,
          fromX: left + 8,
          toX: left + 8,
          frame: 0,
          kind: 'frog',
          surfaceY: g,
        });
      });

      let designI = 0;
      L.rows.forEach((row) => {
        designI = jungleV2PushRow(boxes, origin, g, row, designI);
      });
      // Chocolate stays a random empty block in the frog row, same as v1.
      placeFrogRowChocolate(boxes, frogs);
      placeJungleBlockToken(boxes);
      state._droppedJungleBlocks = ['j0', 'j1'].map((rowId) => {
        const row = boxes
          .filter((b) => b && b.kind === 'jungle-block' && b.rowId === rowId)
          .sort((a, b) => a.x - b.x);
        if (!row.length) return { rowId, removed: false };
        const first = row[0];
        const next = row[1] || null;
        let moved = null;
        if (first.power && next && !next.power) {
          next.power = first.power;
          moved = first.power;
        }
        const at = boxes.indexOf(first);
        if (at >= 0) boxes.splice(at, 1);
        if (state._jungleFrogChocolate && state._jungleFrogChocolate.x === first.x && next) {
          state._jungleFrogChocolate.x = next.x;
          state._jungleFrogChocolate.design = next.design;
        }
        return {
          rowId,
          removed: true,
          x: Math.round(first.x - origin),
          moved,
          nextX: next ? Math.round(next.x - origin) : null,
        };
      });
      placeSeaRowChocolate(boxes);

      const water = [];
      L.fish.forEach((r, i) => {
        const piranha = r[0] === 'piranha';
        jungleV2AddMover(
          water, origin, r[0], r[1], r[2], r[3],
          piranha ? 90 : 40,
          piranha ? 40 : 18,
          r[4] || (piranha ? 100 : 70),
          piranha ? 1.7 + (i % 3) * 0.2 : 1.6 + (i % 3) * 0.2,
          i * 0.7,
          true
        );
      });
      L.eels.forEach((r, i) => {
        jungleV2AddMover(water, origin, 'eel', r[0], r[1], r[2], 220, 30, r[3] || 120, 1.2, i === 0 ? 0.5 : 1.4, true);
      });
      L.urchins.forEach((r) => {
        jungleV2AddMover(water, origin, 'urchin', r[0], r[1], 0, 44, 44, 0, 0, 0, true);
      });
      L.driftLogs.forEach((r, i) => {
        jungleV2AddMover(water, origin, 'drift', r[0], r[1], i === 0 ? 1 : -1, 160, 28, 60, 0.35, i, false);
      });
      state.waterLife = water;

      const floorY = g - L.cove.floor;
      const pickups = [];
      const addPickup = (kind, x, w, h, above) => {
        pickups.push({
          kind,
          x: ox(x),
          y: floorY - (above || 0) - h,
          w,
          h,
          got: false,
          decor: false,
        });
      };
      addPickup('idol', 5760, 28, 40, 0);
      addPickup('gold', 5800, 46, 28, 0);
      addPickup('urn', 5880, 26, 36, 0);
      addPickup('gold', 6320, 64, 36, 0);
      addPickup('urn', 6440, 20, 28, 0);
      addPickup('idol', 6490, 28, 40, 0);
      addPickup('gold', 6560, 30, 20, 0);
      addPickup('urn', 6650, 34, 48, 0);
      state.covePickups = pickups;
      state.coveCoin = {
        x: ox(L.cove.wreckLeft + 482) - COIN_H * 0.5,
        y: floorY - COIN_H,
        w: COIN_H,
        h: COIN_H,
        collected: false,
        spin: 0,
        cove: true,
      };
      state.coveNest = {
        x: ox(L.cove.wreckLeft + 504),
        y: g - -234,
        w: 80,
        h: 10,
        kind: 'cove-nest',
        oneWay: true,
      };
      solids.push(state.coveNest);
      state.splashes = [];

      const bones = buildJungleBones(origin, solids).filter((b) => {
        const lx = b.x - origin;
        if (lx >= L.creek.x0 && lx < L.creek.x1) return false;
        if (lx >= L.water.x0 && lx < L.water.x1) return false;
        return b.x < origin + L.length;
      });
      state._jungleEnd = origin + L.length;

      if (replace) {
        state.solids = solids;
        state.cheetahs = cheetahs;
        state.frogs = frogs;
        state.props = [];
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
        state.props = state.props || [];
        state.fossils = (state.fossils || []).concat(bones);
        state.boxes = (state.boxes || []).concat(boxes);
      }

      const vine = L.vine;
      const rock = jungleLedgeSpec();
      const vineTop = jungleLedgeBottomHeight(rock.left + rock.attach);
      const vineClimb = {
        x: ox(vine.x),
        w: vine.w,
        h: vineTop - vine.bottom,
        topY: g - vineTop,
        bottomY: g - vine.bottom,
        kind: 'vine',
      };
      if (replace) state.climbs = [vineClimb];
      else state.climbs = (state.climbs || []).filter((c) => c.kind !== 'vine').concat([vineClimb]);

      const jungleEnd = origin + L.length;
      const cityCut = jungleEnd + 96;
      state.cityCut = cityCut;
      state.runway = { x: jungleEnd - 36, w: cityCut - (jungleEnd - 36), y: g };
      state.finish = {
        x: origin + L.flagX,
        y: g,
        w: 16,
        h: Math.round(STAND_H * 1.15),
      };
      state.plane = null;
      state.cutscene = null;
      buildCityLevel(cityCut);
    }

    function jungleV2Mix(t, a, b) {
      return Math.round(a + (b - a) * t);
    }

    function jungleV2WaterRgb(t) {
      const u = Math.max(0, Math.min(1, t));
      return (
        jungleV2Mix(u, 64, 7) + ',' + jungleV2Mix(u, 186, 40) + ',' + jungleV2Mix(u, 184, 66)
      );
    }

    function drawJungleV2Band(x, y, w, h, t0, t1, alpha) {
      if (w <= 0 || h <= 0) return;
      const bands = 10;
      const step = h / bands;
      for (let i = 0; i < bands; i++) {
        const u0 = t0 + ((t1 - t0) * i) / bands;
        const u1 = t0 + ((t1 - t0) * (i + 1)) / bands;
        ctx.fillStyle = 'rgba(' + jungleV2WaterRgb((u0 + u1) * 0.5) + ',' + alpha + ')';
        ctx.fillRect(x, y + i * step, w, step + 1);
      }
    }

    function drawPitWallFace(worldX, topY, botY) {
      const h = botY - topY;
      if (h < 6) return;
      const cam = state.camsX || 0;
      const img = state.jungleGround;
      const x = worldX - cam - 8;
      const g = state.groundY;
      const cap = topY <= g + 2 ? Math.min(18, h) : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.rect(x, topY, 20, h);
      ctx.clip();
      if (img && img.complete && img.naturalWidth > 8) {
        if (cap > 0) ctx.drawImage(img, 0, 0, img.naturalWidth, cap, x, topY, 20, cap);
        const srcY = 40;
        const srcH = Math.max(1, (img.naturalHeight || 189) - srcY);
        let y = topY + cap;
        while (y < botY) {
          const rows = Math.min(srcH, botY - y);
          ctx.drawImage(img, 0, srcY, img.naturalWidth, rows, x, y, 20, rows);
          y += rows;
        }
      } else {
        ctx.fillStyle = cap > 0 ? '#3d6a38' : '#4a3428';
        ctx.fillRect(x, topY, 20, h);
      }
      ctx.fillStyle = 'rgba(18, 70, 78, 0.28)';
      ctx.fillRect(x, topY + cap, 20, Math.max(0, h - cap));
      ctx.restore();
    }

    // The ground art has a one-pixel dark streak. Copy the neighbor over it
    // once so the strip does not grow a tick wherever that column lands.
    function cleanJungleGround(img) {
      if (!img || !(img.naturalWidth > 8 || img.width > 8)) return img;
      if (img._clean) return img._clean;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      if (!g) return img;
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0);
      try {
        const data = g.getImageData(0, 0, w, h);
        const d = data.data;
        for (const x of [559, 1036]) {
          if (x <= 0 || x >= w) continue;
          const from = x - 1;
          for (let y = 0; y < h; y++) {
            const p = (y * w + x) * 4;
            const s = (y * w + from) * 4;
            d[p] = d[s];
            d[p + 1] = d[s + 1];
            d[p + 2] = d[s + 2];
            d[p + 3] = d[s + 3];
          }
        }
        g.putImageData(data, 0, 0);
      } catch (e) {
        return img;
      }
      img._clean = c;
      return c;
    }

    function drawJungleV2Strip(worldX0, worldX1, topY, depth, cam) {
      const img = cleanJungleGround(state.jungleGround);
      const artW = img && (img.naturalWidth || img.width);
      const artH = img && (img.naturalHeight || img.height);
      const ready = artW > 8;
      const x0 = worldX0 - cam;
      const x1 = worldX1 - cam;
      const w = x1 - x0;
      if (w <= 0) return;
      const pad = GRASS_ROCK_OVERLAP_PX / (VIEW_ZOOM || 1);
      ctx.save();
      ctx.beginPath();
      const clip = snapDrawRect(x0, topY, w, Math.max(8, depth));
      ctx.rect(clip.x, clip.y, clip.w, clip.h + pad);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      if (!ready) {
        drawGrassOnRock(
          ctx,
          { fill: '#3d6a38', x: x0, y: topY, w: w, h: 16 },
          { fill: '#4a3428', x: x0, y: topY + 16, w: w, h: Math.max(8, depth - 16) }
        );
        ctx.restore();
        return;
      }
      const dw = artW;
      const dh = artH;
      const grassH = 40;
      const stoneSrcH = Math.max(1, dh - grassH);
      // The painted tile has a dark column on each side. Skip those so a
      // tile boundary does not read as a cut in the ground.
      const inset = 2;
      const tile = Math.max(8, dw - inset * 2);
      const scroll = wrapScroll(worldX0, tile);
      let x = x0 - scroll;
      while (x < x1) {
        drawGrassOnRock(
          ctx,
          { img: img, sx: inset, sy: 0, sw: tile, sh: grassH, x: x, y: topY, w: tile, h: grassH },
          { img: img, sx: inset, sy: grassH, sw: tile, sh: stoneSrcH, x: x, y: topY + grassH, w: tile, h: stoneSrcH }
        );
        let y = topY + dh;
        const limit = topY + depth;
        while (y < limit) {
          const rows = Math.max(1, Math.min(stoneSrcH, limit - y));
          drawSnappedTile(ctx, img, inset, grassH, tile, rows, x, y, tile, rows);
          y += rows;
        }
        x += tile;
      }
      ctx.restore();
    }

    function drawJungleWaterTile(img, worldX0, worldX1, top, tileW, tileH) {
      if (!jungleArtReady(img) || tileW <= 0 || tileH <= 0 || worldX1 <= worldX0) return false;
      const cam = state.camsX || 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(worldX0 - cam, top, worldX1 - worldX0, tileH);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      let x = worldX0 - wrapScroll(worldX0, tileW);
      while (x < worldX1) {
        ctx.drawImage(img, Math.round(x - cam), top, tileW, tileH);
        x += tileW;
      }
      ctx.restore();
      return true;
    }

    function jungleWaterSurfaceReady() {
      const frames = state.waterSurface;
      return !!(frames && frames.length === 6 && frames.every(jungleArtReady));
    }

    function drawJungleWaterFill(worldX0, worldX1, surfaceY, deepY) {
      const fill = state.waterFill;
      if (!drawJungleWaterTile(fill, worldX0, worldX1, surfaceY + 2, 1120, 640)) return false;
      const cover = surfaceY + 642;
      const bottom = state.waterFillBottom;
      if (jungleArtReady(bottom)) {
        const o = state.jungleOrigin || 0;
        const g = state.groundY;
        JUNGLE_V2_LAYOUT.floor.forEach((s) => {
          const floorY = g - s[2];
          if (floorY <= cover) return;
          for (let y = cover; y < floorY + 64; y += 64) {
            drawJungleWaterTile(bottom, o + s[0], o + s[1], y, 1120, 64);
          }
        });
      }
      const shafts = state.waterShafts;
      if (shafts && shafts.length === 3 && shafts.every(jungleArtReady)) {
        const order = [0, 1, 2, 1];
        const frame = shafts[order[Math.floor(Date.now() / 400) % 4]];
        drawJungleWaterTile(frame, worldX0, worldX1, surfaceY + 48, 1120, 640);
      }
      return true;
    }

    function drawJungleWaterSurface() {
      if (!JUNGLE_V2) return;
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const surfaceY = state.groundY - L.water.surface;
      const cam = state.camsX || 0;
      const x0 = o + L.water.x0 - 4 - cam;
      const w = L.water.x1 - L.water.x0 + 8;
      const line = snapDrawRect(x0, surfaceY, w, 2);
      ctx.fillStyle = '#e7fffb';
      ctx.fillRect(line.x, line.y, line.w, line.h);
      const creek = L.creek;
      const creekLine = snapDrawRect(o + creek.x0 - cam, surfaceY, creek.x1 - creek.x0, 2);
      ctx.fillRect(creekLine.x, creekLine.y, creekLine.w, creekLine.h);
      state._waterLineH = 2;
    }

    function coveArt(name) {
      state._coveArt = state._coveArt || {};
      if (!state._coveArt[name]) state._coveArt[name] = loadExactPng('cc-ps1-' + name + '.png');
      return state._coveArt[name];
    }

    function coveFrames(prefix, count) {
      state._coveFrames = state._coveFrames || {};
      if (!state._coveFrames[prefix]) {
        const frames = [];
        for (let i = 1; i <= count; i++) {
          const n = prefix + (i < 10 ? '0' : '') + i;
          frames.push(loadExactPng('cc-ps1-' + n + '.png'));
        }
        state._coveFrames[prefix] = frames;
      }
      return state._coveFrames[prefix];
    }

    function coveFrame(prefix, count, ms, phase) {
      const frames = coveFrames(prefix, count);
      const ready = frames.every(jungleArtReady);
      const img = ready ? frames[Math.floor(((Date.now() + (phase || 0)) / ms) % count)] : frames[0];
      return jungleArtReady(img) ? img : null;
    }

    function ensureCoveArt() {
      if (state._coveArtReady) return;
      const p = state.player;
      const o = state.jungleOrigin || 0;
      if (!p || p.x + p.w * 0.5 < o + 2800) return;
      state._coveArtReady = true;
      coveArt('jungle-seabed-ground');
      coveArt('jungle-seabed-rocks-back');
      coveArt('jungle-wreck-back');
      coveArt('jungle-wreck-front');
      coveArt('jungle-skeleton-sitting');
      coveArt('jungle-skeleton-lying-a');
      coveArt('jungle-skeleton-lying-b');
      coveArt('jungle-coral-brain');
      coveArt('jungle-coral-branch');
      coveArt('jungle-coral-branch-b');
      coveArt('jungle-coral-fan');
      coveArt('jungle-coral-tube');
      coveArt('jungle-anglerfish-sheet');
      coveArt('jungle-anglerfish-sheet-left');
      coveArt('jungle-piranha-sheet');
      coveArt('jungle-piranha-sheet-left');
      coveArt('jungle-anglerfish-glow');
      coveArt('jungle-anglerfish-light');
      ['jungle-seaweed-a-', 'jungle-seaweed-b-', 'jungle-seaweed-c-', 'jungle-seaweed-d-', 'jungle-seaweed-e-'].forEach((k) => coveFrames(k, 8));
      ['jungle-wreck-sail-main-', 'jungle-wreck-sail-fore-', 'jungle-wreck-flag-'].forEach((k) => coveFrames(k, 8));
    }

    function weedSpec(kind) {
      if (kind === 'b') return { w: 120, h: 204, key: 'jungle-seaweed-b-' };
      if (kind === 'c') return { w: 96, h: 172, key: 'jungle-seaweed-c-' };
      if (kind === 'd') return { w: 100, h: 132, key: 'jungle-seaweed-d-' };
      if (kind === 'e') return { w: 92, h: 100, key: 'jungle-seaweed-e-' };
      return { w: 128, h: 224, key: 'jungle-seaweed-a-' };
    }

    function coralSpec(kind) {
      if (kind === 'branch') return { w: 124, h: 132, name: 'jungle-coral-branch' };
      if (kind === 'branch-b') return { w: 112, h: 128, name: 'jungle-coral-branch-b' };
      if (kind === 'fan') return { w: 112, h: 96, name: 'jungle-coral-fan' };
      if (kind === 'tube') return { w: 80, h: 96, name: 'jungle-coral-tube' };
      return { w: 88, h: 52, name: 'jungle-coral-brain' };
    }

    function drawCovePlants(cam, coveOnly) {
      if (!coveOnly) state._coveDecor = [];
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      ctx.imageSmoothingEnabled = false;
      JUNGLE_V2_WEED.forEach((lx, i) => {
        const inCove = lx >= 5700 && lx <= 6900;
        if (coveOnly !== inCove) return;
        const fh = jungleV2FloorH(lx);
        if (fh == null) return;
        const kind = JUNGLE_V2_WEED_KIND[i] || 'a';
        const spec = weedSpec(kind);
        const fy = g - fh;
        const img = coveFrame(spec.key, 8, 160, lx * 17);
        const x = Math.round(o + lx - cam - spec.w / 2);
        const y = Math.round(fy - spec.h);
        if (img) ctx.drawImage(img, x, y, spec.w, spec.h);
        else {
          ctx.fillStyle = '#5a4a30';
          ctx.fillRect(x + spec.w / 2, y, 4, spec.h);
        }
      });
      JUNGLE_V2_CORAL.forEach((c) => {
        const inCove = c.x >= 5700 && c.x <= 6900;
        if (coveOnly !== inCove) return;
        const fh = jungleV2FloorH(c.x);
        if (fh == null) return;
        const spec = coralSpec(c.kind);
        const fy = g - fh;
        const img = coveArt(spec.name);
        const x = Math.round(o + c.x - cam - spec.w / 2);
        const y = Math.round(fy - spec.h);
        const decor = state._coveDecor || (state._coveDecor = []);
        decor.push({ kind: c.kind, x: c.x, bottom: y + spec.h, floor: fy });
        if (jungleArtReady(img)) ctx.drawImage(img, x, y, spec.w, spec.h);
        else {
          ctx.fillStyle = '#c45a6a';
          ctx.fillRect(x, y + spec.h * 0.4, spec.w, spec.h * 0.6);
        }
      });
    }

    function drawCoveSand(cam) {
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const x0 = o + 5700;
      const x1 = o + 6900;
      const top = g - L.cove.floor;
      const img = coveArt('jungle-seabed-ground');
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(img)) {
        const dw = img.naturalWidth || 1118;
        const dh = img.naturalHeight || 189;
        const limit = Math.max(top + dh + 64, (state.camsY || 0) + worldViewH() + 220);
        let x = x0 - wrapScroll(x0, dw);
        while (x < x1) {
          ctx.drawImage(img, Math.round(x - cam), top, dw, dh);
          let y = top + dh;
          while (y < limit) {
            const rows = Math.min(149, limit - y);
            ctx.drawImage(img, 0, 40, dw, rows, Math.round(x - cam), y, dw, rows);
            y += rows;
          }
          x += dw;
        }
      } else {
        const depth = Math.max(80, (state.camsY || 0) + worldViewH() + 220 - top);
        ctx.fillStyle = '#c2a15a';
        ctx.fillRect(x0 - cam, top, x1 - x0, depth);
      }
      ctx.restore();
    }

    function drawWreckPart(img, worldX, top, w, h) {
      if (!jungleArtReady(img)) return false;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(worldX - (state.camsX || 0)), Math.round(top), w, h);
      ctx.restore();
      return true;
    }

    function drawCoveRocks() {
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const rocks = coveArt('jungle-seabed-rocks-back');
      if (!jungleArtReady(rocks)) return;
      let rx = o + 5700;
      const ry = g + 898;
      while (rx < o + 6900) {
        ctx.drawImage(rocks, Math.round(rx - state.camsX), Math.round(ry), 1120, 100);
        rx += 1120;
      }
    }

    function markDraw(name) {
      state._drawSeq = (state._drawSeq || 0) + 1;
      state[name] = state._drawSeq;
    }

    function drawCoveWreckBack() {
      markDraw('_drewWreck');
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const x = o + L.cove.wreckLeft;
      const top = g + 94;
      const back = coveArt('jungle-wreck-back');
      if (!drawWreckPart(back, x, top, 964, 904)) {
        ctx.fillStyle = '#6a4a2c';
        ctx.fillRect(x - state.camsX, top + 400, 700, 200);
      }
    }

    function drawCoveSails() {
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const left = L.cove.wreckLeft;
      const sail = coveFrame('jungle-wreck-sail-main-', 8, 200, 0);
      const fore = coveFrame('jungle-wreck-sail-fore-', 8, 200, 0);
      const flag = coveFrame('jungle-wreck-flag-', 8, 200, 0);
      ctx.imageSmoothingEnabled = false;
      if (sail) ctx.drawImage(sail, Math.round(o + left + 168 - state.camsX), Math.round(g + 362), 272, 272);
      if (fore) ctx.drawImage(fore, Math.round(o + left + 424 - state.camsX), Math.round(g + 402), 288, 260);
      if (flag) ctx.drawImage(flag, Math.round(o + left + 560 - state.camsX), Math.round(g + 114), 116, 84);
    }

    function drawCoveSkeletons() {
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const cam = state.camsX || 0;
      const sit = coveArt('jungle-skeleton-sitting');
      const a = coveArt('jungle-skeleton-lying-a');
      const b = coveArt('jungle-skeleton-lying-b');
      const left = JUNGLE_V2_LAYOUT.cove.wreckLeft;
      const sand = g + 990;
      const breach = g + 886;
      const sitX = left + 528;
      const lieA = 6170;
      const lieB = 6590;
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(sit)) ctx.drawImage(sit, Math.round(o + sitX - 36 - cam), Math.round(breach - 88), 72, 88);
      else { ctx.fillStyle = '#efe6d2'; ctx.fillRect(o + sitX - 20 - cam, breach - 40, 24, 40); }
      if (jungleArtReady(a)) ctx.drawImage(a, Math.round(o + lieA - 76 - cam), Math.round(sand - 36), 152, 36);
      if (jungleArtReady(b)) ctx.drawImage(b, Math.round(o + lieB - 76 - cam), Math.round(sand - 40), 152, 40);
    }

    function drawCoveWreckFront() {
      markDraw('_drewWreck');
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const img = coveArt('jungle-wreck-front');
      drawWreckPart(img, o + JUNGLE_V2_LAYOUT.cove.wreckLeft, g + 94, 964, 904);
    }

    // Bulb centre of the right-facing angler, offset from the cell's centre-bottom.
    // Facing left mirrors x. The stalk and lure stay outside the hitbox.
    const ANGLER_LURE = [
      [59.86, 57.91],
      [59.65, 57.98],
      [60.39, 57.74],
      [59.64, 57.61],
      [59.61, 57.72],
      [60.36, 57.61],
    ];

    const COVE_FISH = [
      { id: 'anglerfish-1', type: 'anglerfish', x0: 5776, x1: 5848, y: -840, speed: 30, phase: 0.23, frameMs: 120, anim: 0, fw: 138, fh: 81, wave: null },
      { id: 'anglerfish-2', type: 'anglerfish', x0: 6960, x1: 7120, y: -280, speed: 24, phase: 0.79, frameMs: 120, anim: 360, fw: 138, fh: 81, wave: null },
      { id: 'piranha-1', type: 'piranha', x0: 4540, x1: 5880, y: -140, speed: 95, phase: 0.15, frameMs: 100, anim: 0, fw: 70, fh: 50, wave: null },
      { id: 'piranha-2', type: 'piranha', x0: 4940, x1: 5880, y: -290, speed: 70, phase: 0.35, frameMs: 100, anim: 200, fw: 70, fh: 50, wave: { amp: 20, length: 520, phase: 0 } },
      { id: 'piranha-3', type: 'piranha', x0: 4940, x1: 5880, y: -400, speed: 58, phase: 0.18, frameMs: 100, anim: 500, fw: 70, fh: 50, wave: null },
      { id: 'piranha-4', type: 'piranha', x0: 6960, x1: 7120, y: -240, speed: 85, phase: 0.34, frameMs: 100, anim: 100, fw: 70, fh: 50, wave: { amp: 12, length: 380, phase: 1.2 } },
      { id: 'piranha-5', type: 'piranha', x0: 5740, x1: 5880, y: -730, speed: 48, phase: 0.41, frameMs: 100, anim: 300, fw: 70, fh: 50, wave: { amp: 20, length: 450, phase: 0.6 } },
    ];

    function coveFishPose(def, tMs) {
      const span = Math.abs(def.x1 - def.x0);
      const trip = (2 * span / def.speed) * 1000;
      let u = (tMs / trip + def.phase) % 1;
      if (u < 0) u += 1;
      const right = u < 0.5;
      const s = right ? 2 * u * span : (2 - 2 * u) * span;
      let y = def.y;
      if (def.wave) y += def.wave.amp * Math.sin((2 * Math.PI * s) / def.wave.length + def.wave.phase);
      const frame = Math.floor((tMs + def.anim) / def.frameMs) % 6;
      return { x: def.x0 + s, y, dir: right ? 1 : -1, frame, u };
    }

    // Body only, measured from each sheet frame. The longest thick run of
    // opaque columns drops the tail, and the thick rows drop fins and the
    // angler lure. Two pixels in from that outline. Left sheets are mirrors.
    const PIRANHA_BODY = [
      [26, 13, 35, 26],
      [27, 13, 35, 26],
      [26, 13, 35, 30],
      [26, 13, 36, 29],
      [26, 12, 36, 27],
      [27, 12, 34, 26],
    ];
    const ANGLER_BODY = [
      [50, 22, 62, 47],
      [50, 22, 62, 47],
      [51, 21, 61, 48],
      [51, 20, 61, 49],
      [50, 19, 62, 50],
      [50, 22, 63, 47],
    ];
    // Swim-loop sheet, same frames the stroke pose draws. Inset from the
    // opaque swimmer so the tall standing box is not the hurt box.
    const SWIM_HURT = [
      [6, 7, 135, 27],
      [7, 7, 127, 36],
      [8, 6, 119, 39],
      [19, 6, 94, 40],
      [4, 6, 109, 36],
      [5, 6, 137, 28],
    ];

    function coveFishBody(def, pose, cx, cy) {
      const left = cx - def.fw / 2;
      const top = cy - def.fh / 2;
      const table = def.type === 'anglerfish' ? ANGLER_BODY : PIRANHA_BODY;
      const b = table[(pose.frame | 0) % table.length];
      const x = pose.dir > 0 ? left + b[0] : left + def.fw - b[0] - b[2];
      return { x: x, y: top + b[1], w: b[2], h: b[3] };
    }

    function swimStrikeBox(p) {
      if (!p || !p.swimming || state.power === 'panther') return p;
      const b = SWIM_HURT[Math.floor((p._swimLoopT || 0) / 100) % SWIM_HURT.length];
      const torso = footTorso(p.x, p.y, p.w, p.h);
      const y = torso.y - 24 + b[1];
      let x = torso.x - 84 + b[0];
      if ((state.facing || 1) < 0) x = torso.x + 84 - b[0] - b[2];
      return { x: x, y: y, w: b[2], h: b[3] };
    }

    function ensureCoveFish() {
      if (state.coveFish && state.coveFish.length === COVE_FISH.length) return;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      state.coveFish = COVE_FISH.map((def) => {
        const pose = coveFishPose(def, state.coveFishT || 0);
        const cx = o + pose.x;
        const cy = g - pose.y;
        return {
          id: def.id,
          type: def.type,
          x0: def.x0,
          x1: def.x1,
          def,
          localX: pose.x,
          dir: pose.dir,
          u: pose.u,
          frame: pose.frame,
          cx,
          cy,
          box: coveFishBody(def, pose, cx, cy),
          lure: null,
        };
      });
    }

    function placeCoveFish(tMs) {
      ensureCoveFish();
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      for (const fish of state.coveFish) {
        const pose = coveFishPose(fish.def, tMs);
        fish.localX = pose.x;
        fish.dir = pose.dir;
        fish.u = pose.u;
        fish.frame = pose.frame;
        fish.cx = o + pose.x;
        fish.cy = g - pose.y;
        fish.box = coveFishBody(fish.def, pose, fish.cx, fish.cy);
        if (fish.type === 'anglerfish') {
          const lure = ANGLER_LURE[pose.frame] || ANGLER_LURE[0];
          fish.lure = {
            x: fish.cx + lure[0] * pose.dir,
            y: fish.cy + fish.def.fh / 2 - lure[1],
          };
        } else fish.lure = null;
      }
    }

    function tickCoveFish(dt) {
      if (!COVE_FISH_ACTIVE) return;
      state.coveFishT = (state.coveFishT || 0) + (dt || 0);
      placeCoveFish(state.coveFishT);
    }

    function touchCoveFish(p) {
      const hurt = swimStrikeBox(p);
      for (const fish of state.coveFish || []) {
        if (!fish.box || !aabb(hurt, fish.box)) continue;
        loseTry('fish');
        return true;
      }
      return false;
    }

    function drawCoveFish() {
      markDraw('_drewFish');
      if (!COVE_FISH_ACTIVE) return;
      if (!state.coveFish) placeCoveFish(state.coveFishT || 0);
      const cam = state.camsX || 0;
      const glow = coveArt('jungle-anglerfish-glow');
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const fish of state.coveFish) {
        const def = fish.def;
        // Right-hand sheets face right. The -left sheets face left.
        const sheetName = fish.dir < 0
          ? (def.type === 'anglerfish' ? 'jungle-anglerfish-sheet-left' : 'jungle-piranha-sheet-left')
          : (def.type === 'anglerfish' ? 'jungle-anglerfish-sheet' : 'jungle-piranha-sheet');
        const sheet = coveArt(sheetName);
        const dx = Math.round(fish.cx - def.fw / 2 - cam);
        const dy = Math.round(fish.cy - def.fh / 2);
        if (jungleArtReady(sheet)) {
          const fw = Math.floor(sheet.naturalWidth / 6) || def.fw;
          const fh = sheet.naturalHeight || def.fh;
          ctx.drawImage(sheet, fish.frame * fw, 0, fw, fh, dx, dy, def.fw, def.fh);
        } else {
          ctx.fillStyle = def.type === 'anglerfish' ? '#1a2430' : '#8a3038';
          ctx.fillRect(fish.box.x - cam, fish.box.y, fish.box.w, fish.box.h);
        }
        if (fish.lure && jungleArtReady(glow)) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(glow, Math.round(fish.lure.x - 32 - cam), Math.round(fish.lure.y - 32), 64, 64);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function drawCoveDarkness() {
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const cssW = Math.max(2, Math.round(viewW() || 0));
      const cssH = Math.max(2, Math.round(viewH() || 0));
      const zoom = VIEW_ZOOM || 1;
      const camX = state.camsX || 0;
      const camY = state.camsY || 0;
      const cnv = state._coveDark || (state._coveDark = document.createElement('canvas'));
      if (cnv.width !== cssW || cnv.height !== cssH) {
        cnv.width = cssW;
        cnv.height = cssH;
      }
      const gx = cnv.getContext('2d');
      if (!gx) return;
      gx.setTransform(1, 0, 0, 1, 0, 0);
      gx.clearRect(0, 0, cssW, cssH);
      const sx = (worldX) => (worldX - camX) * zoom;
      const sy = (worldY) => (worldY - camY) * zoom;
      const x0 = sx(o + L.water.x0);
      const x1 = sx(o + L.water.x1);
      const top = sy(g - L.water.surface);
      const bot = sy(g - L.cove.floor);
      if (!(x1 > x0) || !(bot > top + 4)) return;
      const grad = gx.createLinearGradient(0, top, 0, bot);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,' + COVE_DARK_FLOOR + ')');
      gx.fillStyle = grad;
      gx.fillRect(x0, top, x1 - x0, bot - top + cssH);
      if (!state.coveFish) placeCoveFish(state.coveFishT || 0);
      const anglers = (state.coveFish || []).filter((fish) => fish.lure);
      gx.globalCompositeOperation = 'destination-out';
      for (const fish of anglers) {
        const lx = sx(fish.lure.x);
        const ly = sy(fish.lure.y);
        const r = Math.max(8, COVE_LURE_LIGHT_R * zoom);
        const light = gx.createRadialGradient(lx, ly, r * 0.15, lx, ly, r);
        light.addColorStop(0, 'rgba(0,0,0,1)');
        light.addColorStop(1, 'rgba(0,0,0,0)');
        gx.fillStyle = light;
        gx.beginPath();
        gx.arc(lx, ly, r, 0, Math.PI * 2);
        gx.fill();
      }
      gx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.setTransform(state.dpr || 1, 0, 0, state.dpr || 1, 0, 0);
      ctx.drawImage(cnv, 0, 0, cssW, cssH);
      ctx.globalCompositeOperation = 'lighter';
      for (const fish of anglers) {
        const lx = sx(fish.lure.x);
        const ly = sy(fish.lure.y);
        const r = Math.max(8, COVE_LURE_LIGHT_R * zoom);
        const warm = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
        warm.addColorStop(0, 'rgba(255, 186, 80, 0.42)');
        warm.addColorStop(1, 'rgba(255, 186, 80, 0)');
        ctx.fillStyle = warm;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawJungleWaterLife(cam, art) {
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      ctx.imageSmoothingEnabled = false;
      const bubbles = [
        { img: state.bubbleSmall, s: 20 },
        { img: state.bubbleMedium, s: 28 },
        { img: state.bubbleLarge, s: 36 },
      ];
      const bobT = Date.now() / 500;
      JUNGLE_V2_BUBBLES.forEach((b, i) => {
        const rise = (bobT * 18 + i * 13) % 46;
        const spec = bubbles[i % 3];
        const cx = o + b[0] - cam;
        const cy = g - b[1] - rise;
        if (art && jungleArtReady(spec.img)) {
          ctx.drawImage(spec.img, Math.round(cx - spec.s / 2), Math.round(cy - spec.s / 2), spec.s, spec.s);
        } else {
          ctx.fillStyle = 'rgba(210, 244, 242, 0.8)';
          ctx.fillRect(cx, cy, 3, 3);
          ctx.fillRect(cx + 8, cy + rise * 0.2, 2, 2);
        }
      });
    }

    function drawWaterBankLips(cam, o, g, L, surfaceY) {
      state._bankJoins = [];
      const img = state.jungleGround;
      const lips = [
        { x: o + L.creek.x0 - 40, water: g },
        { x: o + L.creek.x1 - 2, water: g },
        { x: o + L.water.x0 - 40, water: surfaceY },
        { x: o + L.water.x1 - 2, water: surfaceY },
      ];
      for (const lip of lips) {
        const h = Math.max(4, lip.water - g + 2);
        const r = snapDrawRect(lip.x - cam, g, 42, h);
        if (jungleArtReady(img)) {
          const sh = Math.min(40, img.naturalHeight || 40);
          drawSnappedTile(ctx, img, 0, 0, img.naturalWidth, sh, lip.x - cam, g, 42, h);
        } else {
          ctx.fillStyle = '#3d8a3a';
          ctx.fillRect(r.x, r.y, r.w, r.h);
        }
        state._bankJoins.push({ overlap: 2, color: '#3d8a3a', h: r.h });
      }
    }

    function drawJungleV2Ground(cam) {
      state._grassRockSeams = [];
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const h = worldViewH();
      const camY = state.camsY || 0;
      const viewBot = Math.max(camY + h + 120, g + 80);
      const surfaceY = g - L.water.surface;
      const deepY = g - L.water.deepest;
      const pitX0 = o + L.water.x0 - cam;
      const pitX1 = o + L.water.x1 - cam;
      const pitW = pitX1 - pitX0;
      const pitArt = jungleArtReady(state.waterFill);
      const filled = pitW > 0 && drawJungleWaterFill(o + L.water.x0 - 4, o + L.water.x1 + 4, surfaceY, deepY);
      if (pitW > 0 && !filled) drawJungleV2Band(pitX0 - 4, surfaceY, pitW + 8, Math.max(8, viewBot - surfaceY), 0.15, 1, 0.45);
      const creek = L.creek;
      const creekBedY = g - creek.bed;
      const creekTopY = surfaceY;
      drawJungleV2Band(o + creek.x0 - cam, creekTopY, creek.x1 - creek.x0, Math.max(8, creekBedY - creekTopY), 0.12, 0.42, 0.9);

      const rows = jungleV2Segments();
      for (let i = 0; i < rows.length; i++) {
        const s = rows[i];
        const topY = g - s[2];
        const depth = Math.max(48, viewBot - topY);
        const cliff = s[2] >= 400;
        const prevH = i > 0 ? rows[i - 1][2] : 0;
        const nextH = i + 1 < rows.length ? rows[i + 1][2] : 0;
        if (cliff && jungleArtReady(state.jungleCliffStack)) {
          drawJungleGrayCliff(o + s[0], o + s[1], topY, depth, prevH < s[2] - 24, nextH < s[2] - 24);
        } else {
          // The first flat starts a little before the oasis join so the clip
          // edge is not a line in the grass under his feet.
          const xStart = i === 0 && s[0] === 0 ? o + s[0] - 48 : o + s[0];
          drawJungleV2Strip(xStart, o + s[1], topY, cliff ? Math.min(depth, 189) : depth, cam);
          if (cliff && depth > 189) {
            drawJungleCliff(o + s[0], topY + 189, s[1] - s[0], depth - 189);
          }
        }
        if (i > 0) {
          const prev = rows[i - 1];
          if (prev[2] !== s[2]) {
            const hi = Math.max(prev[2], s[2]);
            const lo = Math.min(prev[2], s[2]);
            const faceX = o + s[0];
            if (cliff && !jungleArtReady(state.jungleCliffStack)) {
              drawJungleCliff(faceX - 16, g - hi, JUNGLE_CLIFF_TILE, hi - lo);
            } else if (!cliff) drawPitWallFace(faceX, g - hi, g - lo);
          }
        }
        if (s[2] < L.water.surface) {
          ctx.fillStyle = 'rgba(16, 92, 104, 0.28)';
          ctx.fillRect(o + s[0] - cam, topY, s[1] - s[0], Math.min(48, depth));
        }
      }

      drawJungleV2Band(o + creek.x0 - cam, creekTopY, creek.x1 - creek.x0, Math.max(8, creekBedY - creekTopY), 0.08, 0.36, 0.28);

      const shaftsReady = state.waterShafts && state.waterShafts.length === 3 && state.waterShafts.every(jungleArtReady);
      if (!shaftsReady) {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = 'rgba(186, 236, 232, 0.9)';
        const shaftX = [o + 4680, o + 5520, o + 6400, o + 7240];
        for (let i = 0; i < shaftX.length; i++) {
          const sx = shaftX[i] - cam;
          ctx.beginPath();
          ctx.moveTo(sx, surfaceY);
          ctx.lineTo(sx + 36, surfaceY);
          ctx.lineTo(sx + 90, deepY);
          ctx.lineTo(sx + 40, deepY);
          ctx.fill();
        }
        ctx.restore();
      }

      const ripple = (x0, x1, y) => {
        const t = Date.now() / 260;
        for (let x = x0; x < x1; x += 8) {
          const yy = y + Math.sin(x * 0.05 + t) * 2;
          const sx = x - cam;
          ctx.fillStyle = '#c8f4f0';
          ctx.fillRect(sx, yy, 5, 2);
          ctx.fillStyle = '#1c6e72';
          ctx.fillRect(sx, yy + 3, 5, 1);
        }
      };
      if (!jungleWaterSurfaceReady()) ripple(o + L.water.x0, o + L.water.x1, surfaceY);
      ripple(o + creek.x0, o + creek.x1, creekTopY);
      drawWaterBankLips(cam, o, g, L, surfaceY);
      drawJungleWaterLife(cam, true);
    }

    function iCoral(x) {
      return x % 2 === 0 ? '#c47a62' : '#2f8c90';
    }

    function drawJungleV2Fish(f, sx, sy) {
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      if ((f.dir || 1) < 0) ctx.scale(-1, 1);
      if (f.kind === 'piranha') {
        ctx.fillStyle = '#d24a28';
        ctx.fillRect(-40, -12, 62, 22);
        ctx.fillRect(18, -4, 18, 10);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(-28, 2, 16, 3);
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(8, -6, 4, 4);
      } else if (f.kind === 'eel') {
        ctx.fillStyle = '#2a3a55';
        const ph = f.phase || 0;
        for (let i = 0; i < 8; i++) {
          const yy = Math.sin(Date.now() / 180 + ph + i) * 4;
          ctx.fillRect(-100 + i * 24, -6 + yy, 26, 12);
        }
        ctx.fillStyle = '#e2c84a';
        ctx.fillRect(78, -4, 4, 4);
      } else if (f.kind === 'urchin') {
        ctx.fillStyle = '#6a3a78';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.fillStyle = '#3a1848';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.fillRect(Math.cos(a) * 14, Math.sin(a) * 14, 4, 4);
        }
      } else if (f.kind === 'drift') {
        ctx.fillStyle = '#6a4328';
        ctx.fillRect(-76, -10, 152, 18);
        ctx.fillStyle = '#8a5a34';
        ctx.fillRect(-76, -10, 8, 18);
        ctx.fillRect(68, -10, 8, 18);
        ctx.fillStyle = '#3a2414';
        ctx.fillRect(-40, -2, 80, 2);
      } else {
        ctx.fillStyle = '#3a8a9a';
        ctx.fillRect(-16, -6, 26, 12);
        ctx.fillRect(8, -2, 8, 6);
        ctx.fillStyle = '#102028';
        ctx.fillRect(2, -3, 3, 3);
      }
      ctx.restore();
    }

    function drawJungleV2Pickup(item) {
      if (item.got) return;
      const fh = jungleV2FloorH(item.x + item.w * 0.5 - (state.jungleOrigin || 0));
      if (fh != null) item.y = state.groundY - fh - item.h;
      const sx = item.x - state.camsX;
      const y = item.y;
      if (isOffScreen(item.x, y, item.w, item.h)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (item.kind === 'gold') {
        ctx.fillStyle = '#e2b43a';
        ctx.fillRect(sx, y + item.h * 0.45, item.w, item.h * 0.55);
        ctx.fillStyle = '#f0d878';
        ctx.fillRect(sx + 4, y + item.h * 0.2, item.w * 0.55, item.h * 0.4);
        ctx.fillRect(sx + item.w * 0.35, y, item.w * 0.4, item.h * 0.45);
      } else if (item.kind === 'urn') {
        ctx.fillStyle = '#a85a3a';
        ctx.fillRect(sx + item.w * 0.2, y, item.w * 0.6, item.h * 0.22);
        ctx.fillRect(sx, y + item.h * 0.18, item.w, item.h * 0.82);
        ctx.fillStyle = '#6a3020';
        ctx.fillRect(sx + 3, y + item.h * 0.55, item.w - 6, 3);
      } else if (item.kind === 'idol') {
        ctx.fillStyle = '#d4b44a';
        ctx.fillRect(sx + item.w * 0.28, y, item.w * 0.44, item.h * 0.28);
        ctx.fillRect(sx + item.w * 0.12, y + item.h * 0.24, item.w * 0.76, item.h * 0.76);
      } else if (item.kind === 'bones') {
        ctx.fillStyle = '#efe6d2';
        if (item.pose === 'sit') {
          ctx.fillRect(sx + 8, y, 12, 12);
          ctx.fillRect(sx + 10, y + 12, 8, 16);
          ctx.fillRect(sx, y + 26, 12, 4);
          ctx.fillRect(sx + 16, y + 26, 12, 4);
        } else {
          ctx.fillRect(sx, y + 4, item.w, 6);
          ctx.fillRect(sx + item.w - 12, y, 12, 12);
        }
      }
      ctx.restore();
    }

    function drawJungleV2Wreck() {
      const L = JUNGLE_V2_LAYOUT;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const x = o + L.cove.wreckLeft;
      const yb = g - L.cove.floor;
      const sx = x - state.camsX;
      if (isOffScreen(x, yb - 340, 700, 360)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#6a4a2c';
      ctx.beginPath();
      ctx.moveTo(sx, yb);
      ctx.lineTo(sx + 690, yb - 24);
      ctx.lineTo(sx + 620, yb - 250);
      ctx.lineTo(sx + 80, yb - 310);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a3018';
      ctx.fillRect(sx + 180, yb - 230, 150, 90);
      ctx.fillStyle = '#2a1a10';
      ctx.fillRect(sx + 200, yb - 210, 110, 60);
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(sx + 300, yb - 330, 14, 90);
      ctx.fillRect(sx + 250, yb - 40, 300, 10);
      ctx.restore();
    }

    function drawCliffRepeat(img, x, topY, w, depth, tileW, tileH) {
      const cam = state.camsX || 0;
      const stoneY = 40;
      const stoneH = Math.max(1, tileH - stoneY);
      const pad = GRASS_ROCK_OVERLAP_PX / (VIEW_ZOOM || 1);
      ctx.save();
      ctx.beginPath();
      const clip = snapDrawRect(x - cam, topY, w, depth);
      ctx.rect(clip.x, clip.y, clip.w, clip.h + pad);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      drawSnappedTile(ctx, img, 0, 0, tileW, tileH, x - cam, topY, tileW, tileH);
      let y = topY + tileH;
      const limit = topY + depth;
      while (y < limit) {
        const rows = Math.min(stoneH, limit - y);
        drawSnappedTile(ctx, img, 0, stoneY, tileW, rows, x - cam, y, tileW, rows);
        y += rows;
      }
      ctx.restore();
    }

    function drawJungleGrayCliff(worldX0, worldX1, topY, depth, openLeft, openRight) {
      const stack = state.jungleCliffStack;
      if (!jungleArtReady(stack) || worldX1 <= worldX0) return;
      const cam = state.camsX || 0;
      const dw = stack.naturalWidth || 1118;
      const dh = stack.naturalHeight || 189;
      const grass = state.jungleCliffLedgeTop;
      const ground = state.jungleGround;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const stoneY = 40;
      const stoneH = Math.max(1, dh - stoneY);
      const pad = GRASS_ROCK_OVERLAP_PX / (VIEW_ZOOM || 1);
      ctx.save();
      ctx.beginPath();
      const stackClip = snapDrawRect(worldX0 - cam, topY, worldX1 - worldX0, depth);
      ctx.rect(stackClip.x, stackClip.y, stackClip.w, stackClip.h + pad);
      ctx.clip();
      let x = worldX0 - wrapScroll(worldX0, dw);
      while (x < worldX1) {
        drawSnappedTile(ctx, stack, 0, 0, dw, dh, x - cam, topY, dw, dh);
        let y = topY + dh;
        const limit = topY + depth;
        while (y < limit) {
          const rows = Math.min(stoneH, limit - y);
          drawSnappedTile(ctx, stack, 0, stoneY, dw, rows, x - cam, y, dw, rows);
          y += rows;
        }
        x += dw;
      }
      ctx.restore();
      if (jungleArtReady(grass)) {
        const gw = grass.naturalWidth || 1112;
        const gh = grass.naturalHeight || 48;
        for (let gx = worldX0; gx < worldX1; gx += gw) {
          const cols = Math.min(gw, worldX1 - gx);
          drawGrassOnRock(
            ctx,
            { img: grass, sx: 0, sy: 0, sw: cols, sh: gh, x: gx - cam, y: topY, w: cols, h: gh },
            { x: gx - cam, y: topY + gh, w: cols, h: 4 }
          );
        }
      } else if (ground && ground.complete && ground.naturalWidth > 8) {
        const gw = ground.naturalWidth;
        const gh = 38;
        let gx = worldX0 - wrapScroll(worldX0, gw);
        while (gx < worldX1) {
          drawGrassOnRock(
            ctx,
            { img: ground, sx: 0, sy: 0, sw: gw, sh: gh, x: gx - cam, y: topY, w: gw, h: gh },
            { x: gx - cam, y: topY + gh, w: gw, h: 4 }
          );
          gx += gw;
        }
      }
      const edgeL = state.jungleCliffEdgeLeft;
      const edgeR = state.jungleCliffEdgeRight;
      const line = state.jungleCliffHardline;
      const capL = state.jungleCliffCapLeft;
      const capR = state.jungleCliffCapRight;
      if (openLeft && jungleArtReady(edgeL)) drawCliffRepeat(edgeL, worldX0 - 28, topY, 28, depth, 28, edgeL.naturalHeight || 189);
      if (openRight && jungleArtReady(edgeR)) drawCliffRepeat(edgeR, worldX1, topY, 28, depth, 28, edgeR.naturalHeight || 189);
      if (openLeft && jungleArtReady(line)) drawCliffRepeat(line, worldX0 - 2, topY, 2, depth, 2, line.naturalHeight || 189);
      if (openRight && jungleArtReady(line)) drawCliffRepeat(line, worldX1, topY, 2, depth, 2, line.naturalHeight || 189);
      if (openLeft && jungleArtReady(capL)) {
        drawSnappedTile(ctx, capL, 0, 0, capL.naturalWidth || 28, capL.naturalHeight || 48, worldX0 - 28 - cam, topY, 28, capL.naturalHeight || 48);
      }
      if (openRight && jungleArtReady(capR)) {
        drawSnappedTile(ctx, capR, 0, 0, capR.naturalWidth || 28, capR.naturalHeight || 48, worldX1 - cam, topY, 28, capR.naturalHeight || 48);
      }
      ctx.restore();
    }

    function drawJungleCliff(worldX, worldY, w, h) {
      if (w <= 0 || h <= 0) return;
      const cam = state.camsX || 0;
      const tile = state.jungleCliffTile;
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(tile)) {
        const tw = tile.naturalWidth || JUNGLE_CLIFF_TILE;
        const th = tile.naturalHeight || JUNGLE_CLIFF_TILE;
        for (let yy = 0; yy < h; yy += th) {
          for (let xx = 0; xx < w; xx += tw) {
            const dw = Math.min(tw, w - xx);
            const dh = Math.min(th, h - yy);
            ctx.drawImage(tile, 0, 0, dw, dh, worldX - cam + xx, worldY + yy, dw, dh);
          }
        }
        return;
      }
      const tones = ['#b4b8bc', '#8a9096', '#5c636a', '#3c4248', '#d0d4d8', '#6e767c'];
      const step = JUNGLE_CLIFF_TILE;
      const x0 = Math.floor(worldX / step) * step;
      const y0 = Math.floor(worldY / step) * step;
      for (let yy = y0; yy < worldY + h; yy += step) {
        for (let xx = x0; xx < worldX + w; xx += step) {
          const n = Math.abs((xx * 17 + yy * 11) | 0);
          const ix = Math.max(xx, worldX);
          const iy = Math.max(yy, worldY);
          const iw = Math.min(xx + step, worldX + w) - ix;
          const ih = Math.min(yy + step, worldY + h) - iy;
          if (iw < 2 || ih < 2) continue;
          const jag = (n % 7) - 3;
          ctx.fillStyle = tones[n % tones.length];
          ctx.fillRect(ix - cam, iy, Math.max(2, iw + jag), ih);
          ctx.fillStyle = '#2a3034';
          ctx.fillRect(ix - cam + (n % 20), iy + 2, 1, Math.min(ih - 2, 8 + (n % 10)));
          ctx.fillRect(ix - cam + 2, iy + (n % 16), Math.min(iw - 2, 6 + (n % 8)), 1);
          ctx.fillStyle = tones[(n + 3) % tones.length];
          ctx.fillRect(ix - cam + 3, iy + 4, Math.max(3, (n % 11)), Math.max(3, (n % 9)));
        }
      }
    }

    function drawJungleLedgeRock() {
      if (!JUNGLE_V2) return;
      const r = jungleLedgeSpec();
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const imgTop = g - jungleLedgeImgTopH();
      const x = o + r.left;
      if (isOffScreen(x, imgTop, r.w, r.h)) return;
      const cam = state.camsX || 0;
      const img = state.jungleLedgeRock;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(img) && img.naturalWidth === 388 && img.naturalHeight === 144) {
        const dw = img.naturalWidth;
        const dh = img.naturalHeight;
        const destX = o + r.right - dw;
        const destY = g - r.cliffH - JUNGLE_LEDGE_ROOT_Y;
        ctx.drawImage(img, Math.round(destX - cam), Math.round(destY), dw, dh);
        ctx.restore();
        return;
      }
      const outline = 'rgb(10, 8, 12)';
      const step = 4;
      const sx = x - cam;
      for (let ix = 0; ix < r.w; ix += step) {
        const t0 = ix / r.w;
        const t1 = Math.min(1, (ix + step) / r.w);
        let top = Math.min(jungleLedgeTopImg(t0), jungleLedgeTopImg(t1));
        let bot = Math.max(jungleLedgeBotImg(t0), jungleLedgeBotImg(Math.max(t0, 0.001)));
        if (bot < top + step) bot = top + step;
        const y0 = Math.floor(top / step) * step;
        const y1 = Math.ceil(bot / step) * step;
        for (let iy = y0; iy < y1; iy += step) {
          const edge = iy <= top + step || iy + step >= bot - 1 || ix < step;
          const n = Math.abs((ix * 13 + iy * 7) | 0);
          let fill = '#c5ccd1';
          if (n % 5 === 0) fill = '#e4e8eb';
          else if (n % 3 === 0) fill = '#8d959b';
          else if (n % 7 === 0) fill = '#6c747a';
          if (iy > top + (bot - top) * 0.62) fill = n % 2 === 0 ? '#5e666c' : '#3e464c';
          ctx.fillStyle = edge ? outline : fill;
          ctx.fillRect(Math.round(sx + ix), Math.round(imgTop + iy), step, step);
          if (!edge && n % 19 === 0) {
            ctx.fillStyle = outline;
            ctx.fillRect(Math.round(sx + ix), Math.round(imgTop + iy + 1), step, 1);
          }
        }
      }
      ctx.restore();
    }

    function drawJungleVine(c) {
      const top = Math.round(c.topY != null ? c.topY : c.y);
      const bot = Math.round(c.bottomY != null ? c.bottomY : top + (c.h || 600));
      const sx = Math.round(c.x - (state.camsX || 0));
      const tile = state.jungleVineTile;
      const spans = [];
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(tile)) {
        const tw = Math.min(JUNGLE_VINE_W, tile.naturalWidth);
        const th = Math.min(JUNGLE_VINE_TILE_H, tile.naturalHeight) || 1;
        for (let y = top; y < bot; ) {
          const rows = Math.min(th, bot - y);
          ctx.drawImage(tile, 0, 0, tw, rows, sx, y, tw, rows);
          spans.push([y, y + rows]);
          y += rows;
        }
        state._vineSpans = spans;
        ctx.restore();
        return;
      }
      const h = Math.max(8, bot - top);
      ctx.fillStyle = '#241c14';
      ctx.fillRect(sx + 4, top, 16, h);
      ctx.fillStyle = '#3a4a28';
      ctx.fillRect(sx + 7, top, 8, h);
      spans.push([top, bot]);
      ctx.fillStyle = '#1e2a18';
      for (let y = top; y < bot; y += JUNGLE_VINE_TILE_H) {
        const side = ((y / JUNGLE_VINE_TILE_H) | 0) % 2 === 0 ? 0 : 14;
        ctx.fillRect(sx + side, y + 6, 10, 6);
        ctx.fillStyle = '#4a3828';
        ctx.fillRect(sx + 6, y, 12, 3);
        ctx.fillStyle = '#1e2a18';
      }
      state._vineSpans = spans;
      ctx.restore();
    }

    function drawJungleCoil(sx, top, coilW, coilH) {
      ctx.fillStyle = '#9aa0a6';
      const turns = 6;
      for (let i = 0; i < turns; i++) {
        const yy = top + Math.round((coilH * i) / turns);
        const thick = 3;
        if (i % 2 === 0) ctx.fillRect(sx, yy, coilW, thick);
        else ctx.fillRect(sx + 4, yy, coilW - 8, thick);
        ctx.fillStyle = i % 2 === 0 ? '#6a7076' : '#c6ccd0';
      }
    }

    function drawJungleSpring() {
      const pad = JUNGLE_V2_LAYOUT.spring;
      if (!pad) return;
      const o = state.jungleOrigin || 0;
      const g = state.groundY;
      const spr = state._spring;
      const comp = spr && spr.comp ? spr.comp : 0;
      const snap = spr && spr.snap ? spr.snap : 0;
      const x = o + pad.x0;
      const w = pad.x1 - pad.x0;
      const fh = JUNGLE_SPRING_H;
      if (isOffScreen(x, g - fh, w, fh + 8)) return;
      const sx = x - state.camsX;
      const frame = jungleV2SpringFrame(spr);
      const sheet = state.jungleSpringSheet;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (jungleArtReady(sheet)) {
        const fw = Math.floor(sheet.naturalWidth / JUNGLE_SPRING_FRAMES) || JUNGLE_SPRING_W;
        const fhSrc = sheet.naturalHeight || fh;
        ctx.drawImage(sheet, frame * fw, 0, fw, fhSrc, sx, g - fh, JUNGLE_SPRING_W, fh);
        ctx.restore();
        return;
      }
      const coilH = Math.max(10, Math.round(48 * (1 - 0.55 * comp) + snap * 6));
      const plankY = g - coilH - 16;
      drawJungleCoil(sx + 10, g - coilH, 28, coilH);
      drawJungleCoil(sx + w - 38, g - coilH, 28, coilH);
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(sx, plankY + 6, w, 8);
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(sx + 2, plankY, w - 4, 8);
      ctx.fillStyle = '#6a4428';
      ctx.fillRect(sx + 8, plankY + 2, 2, 5);
      ctx.fillRect(sx + w / 2, plankY + 2, 2, 5);
      ctx.fillRect(sx + w - 12, plankY + 2, 2, 5);
      ctx.restore();
    }

    function jungleLogDip(t) {
      if (t < 90) return 3;
      if (t < 180) return 2;
      if (t < 270) return -1;
      return 0;
    }

    function jungleV2TickLogs(dt) {
      const p = state.player;
      for (const s of state.solids || []) {
        if (!s || s.kind !== 'jungle-log') continue;
        if (s.restY == null) s.restY = s.y;
        if (s.bobT == null) {
          s.y = s.restY;
          continue;
        }
        s.bobT += dt || 0;
        if (s.bobT >= 350) {
          s.bobT = null;
          s.y = s.restY;
        } else s.y = s.restY + jungleLogDip(s.bobT);
      }
      if (!p || !p._logRide) return;
      const s = p._logRide;
      const over = p.x + p.w > s.x + 4 && p.x < s.x + s.w - 4 && !state.keys.down;
      if (over && p.vy >= 0) {
        p.y = s.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p._standSurfaceY = s.y;
      } else p._logRide = null;
    }

    function drawJungleV2Actors() {
      if (!JUNGLE_V2) return;
      drawJungleSpring();
      state._logDraw = [];
      const logImgs = [state.jungleLogA, state.jungleLogB, state.jungleLogC];
      for (const s of state.solids || []) {
        if (!s || s.kind !== 'jungle-log') continue;
        if (isOffScreen(s.x, s.y, s.w, s.h)) continue;
        const img = logImgs[s.logIndex] || null;
        if (jungleArtReady(img)) {
          ctx.drawImage(img, Math.round(s.x - state.camsX), Math.round(s.y));
          state._logDraw[s.logIndex] = 'image';
        } else state._logDraw[s.logIndex] = 'hidden';
      }
      drawCoveRocks();
      drawCoveWreckBack();
      drawCoveSails();
      drawCoveSkeletons();
      for (const f of state.waterLife || []) {
        if (isOffScreen(f.cx - f.w / 2, f.cy - f.h / 2, f.w, f.h)) continue;
        drawJungleV2Fish(f, f.cx - state.camsX, f.cy);
      }
      for (const item of state.covePickups || []) drawJungleV2Pickup(item);
      ctx.fillStyle = '#f4f8f8';
      for (const s of state.splashes || []) {
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life / 280));
        ctx.fillRect(s.x - state.camsX, s.y, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    function drawLedgePullup(px, p) {
      const m = state.ledgeMantle;
      if (!m) return false;
      const navy = state.char !== 'b';
      const sheet = navy ? state.ledgePullupNavy : state.ledgePullupWhite;
      if (!jungleArtReady(sheet)) return false;
      const frames = 6;
      const fw = Math.floor(sheet.naturalWidth / frames) || 51;
      const fh = sheet.naturalHeight || (navy ? 128 : 129);
      const fi = m.frame != null ? m.frame : Math.min(frames - 1, Math.floor(m.t / 75));
      const ledgeRow = (navy ? [12, 37, 70, 83, 76, 70] : [11, 37, 70, 83, 76, 70])[fi];
      const o = state.jungleOrigin || 0;
      const lx = p.x + p.w * 0.5 - o;
      const topH = jungleLedgeTopHeight(lx);
      const rockY = topH == null ? p.y + 11 : state.groundY - topH;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(px + p.w * 0.5, rockY);
      ctx.scale(state.facing || 1, 1);
      ctx.drawImage(sheet, fi * fw, 0, fw, fh, -25, -ledgeRow, fw, fh);
      ctx.restore();
      return true;
    }

    function rockSlideV2Image(stand) {
      const navy = state.char !== 'b';
      if (stand) return navy ? state.rockSlideV2StandNavy : state.rockSlideV2Stand;
      return navy ? state.rockSlideV2Navy : state.rockSlideV2;
    }

    // Pre-angled frames. Pivot (84, 120) sits on the surface. No rotation or scale.
    function drawRockledgeV2(px, py, pw, ph) {
      const a = state.attackSlide;
      if (!a) return false;
      const stand = a.phase === 'stand';
      const t = a.t || 0;
      let fi = 2;
      if (stand) fi = Math.min(4, Math.floor(t / 100));
      else if (!a.flat) fi = t < 100 ? 0 : t < 200 ? 1 : 2;
      state._ledgeSlidePose = stand ? 'stand' : a.flat ? 'flat' : 'slope';
      state._ledgeSlideFrame = fi;
      state._ledgeSlideRotated = false;
      state._ledgeSlideArt = 'rock-v2';
      const sheet = rockSlideV2Image(stand);
      const x = Math.round(px + pw * 0.5);
      const y = Math.round(py + ph);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(x, y);
      if ((state.facing || 1) < 0) ctx.scale(-1, 1);
      if (jungleArtReady(sheet)) {
        ctx.drawImage(sheet, fi * 176, 0, 176, 128, -84, -120, 176, 128);
      } else {
        ctx.fillStyle = stand ? '#204060' : '#8a5a28';
        ctx.fillRect(-84, -120, 176, 120);
      }
      ctx.restore();
      return true;
    }

    function drawJungleRockSlide(px, py, pw, ph) {
      const navy = state.char !== 'b';
      const img = navy ? state.rockSlideNavy : state.rockSlideWhite;
      if (!jungleArtReady(img)) return false;
      const feetX = px + pw * 0.5;
      const feetY = py + ph;
      const anchorX = navy ? 29.5 : 30;
      const anchorY = navy ? 126 : 127;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(feetX, feetY);
      ctx.rotate(-Math.atan2(48, JUNGLE_LEDGE_W));
      ctx.drawImage(img, -anchorX, -anchorY);
      ctx.restore();
      return true;
    }

    function drawAttackSlidePose(px, py, pw, ph) {
      const a = state.attackSlide;
      if (!a) return false;
      const feetX = px + pw / 2;
      const feetY = py + ph;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(feetX, feetY);
      if (a.phase === 'slide') {
        const onSlope = !a.ramp && !a.flat;
        state._ledgeSlideRotated = onSlope;
        if (onSlope) ctx.rotate(-Math.atan2(48, 387));
        const sheet = a.ramp ? attackSlideImage('ramp') : attackSlideImage('slide');
        if (jungleArtReady(sheet)) {
          const frames = 3;
          const fw = Math.floor(sheet.naturalWidth / frames) || (a.ramp ? 216 : 192);
          const fh = sheet.naturalHeight || (a.ramp ? 183 : 102);
          const fi = Math.floor(a.t / (1000 / 12)) % frames;
          const px0 = a.ramp ? 67 : 70;
          const py0 = a.ramp ? 109 : 88;
          ctx.drawImage(sheet, fi * fw, 0, fw, fh, -px0, -py0, fw, fh);
        } else {
          ctx.rotate(-0.6);
          ctx.fillStyle = '#142038';
          ctx.fillRect(-86, -22, 92, 18);
          ctx.fillStyle = '#1a2a48';
          ctx.fillRect(-78, -34, 22, 16);
          ctx.fillStyle = '#c8ccd0';
          ctx.fillRect(4, -12, 18, 7);
        }
      } else {
        const sheet = attackSlideImage('stand');
        if (jungleArtReady(sheet)) {
          const frames = 4;
          const fw = Math.floor(sheet.naturalWidth / frames) || 168;
          const fh = sheet.naturalHeight || 138;
          const fi = Math.min(frames - 1, Math.floor(a.t / (1000 / 10)));
          ctx.drawImage(sheet, fi * fw, 0, fw, fh, -81, -129, fw, fh);
        } else {
          const u = Math.min(1, a.t / 300);
          const h = ph * (0.62 + 0.38 * u);
          ctx.rotate(-0.65 * (1 - u));
          ctx.translate(-feetX, -feetY);
          drawSideCharacter(px, py + ph - h, pw, h);
        }
      }
      ctx.restore();
      return true;
    }

    function swimSheet(panther, stroke) {
      const navy = state.char !== 'b';
      if (panther && stroke) return navy ? state.pantherStrokeNavy : state.pantherStroke;
      if (panther) return navy ? state.pantherFloatNavy : state.pantherFloat;
      if (stroke) return navy ? state.swimStrokeNavy : state.swimStroke;
      return navy ? state.swimFloatNavy : state.swimFloat;
    }

    // Stroke and float sheets replace the tilted walk-frame swimmer.
    // cc-ps1-swim-sheet and cc-ps1-tread-sheet stay on disk and are not used here.
    function drawPivotedSheet(sheet, fi, fw, fh, pivotX, pivotY, worldX, worldY, facing) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(worldX), Math.round(worldY));
      if ((facing || 1) < 0) ctx.scale(-1, 1);
      if (jungleArtReady(sheet)) {
        ctx.drawImage(sheet, fi * fw, 0, fw, fh, -pivotX, -pivotY, fw, fh);
      } else {
        ctx.fillStyle = '#1a2a6a';
        ctx.fillRect(-pivotX, -pivotY, fw, fh);
      }
      ctx.restore();
    }

    function footTorso(px, py, pw, ph) {
      const navy = state.char !== 'b';
      return { x: px + pw * 0.5, y: py + ph - (navy ? 68 : 70) };
    }

    function drawDivePose(px, py, pw, ph) {
      const e = state.waterEntry;
      if (!e || e.kind !== 'dive') return false;
      const navy = state.char !== 'b';
      const sheet = navy ? state.diveNavy : state.diveSheet;
      const fi = e.phase === 'fly' ? Math.min(5, 1 + Math.floor((e.t || 0) / (1000 / 12))) : 0;
      state._waterPose = 'dive';
      state._waterFrame = fi;
      const torso = footTorso(px, py, pw, ph);
      drawPivotedSheet(sheet, fi, 150, 118, 80, 43, torso.x, torso.y, state.facing || 1);
      return true;
    }

    function drawJungleV2Swimmer(px, py, pw, ph) {
      const p = state.player;
      const facing = state.facing || 1;
      const panther = state.power === 'panther';
      if (!panther) {
        const torso = footTorso(px, py, pw, ph);
        const navy = state.char !== 'b';
        const fi = Math.floor(((p && p._swimLoopT) || 0) / 100) % 6;
        const frame = Math.floor(fi);
        state._waterPose = 'loop';
        state._waterFrame = frame;
        drawPivotedSheet(navy ? state.swimLoopNavy : state.swimLoop, frame, 147, 52, 84, 24, torso.x, torso.y, facing);
        return;
      }
      const stroking = !!(p && p._strokeT != null);
      const atlas = swimSheet(panther, stroking);
      const frames = stroking ? SWIM_STROKE_FRAMES : 4;
      const ms = stroking ? SWIM_FRAME_MS : SWIM_FLOAT_MS;
      const t = stroking ? p._strokeT : (p && p._floatT) || 0;
      const fi = stroking ? Math.min(frames - 1, Math.floor(t / ms)) : Math.floor(t / ms) % frames;
      const fw = 218;
      const fh = 145;
      const scale = pantherRideDrawWidth() / 204;
      const dw = fw * scale;
      const dh = fh * scale;
      const cx = px + pw * 0.5;
      const feet = py + ph;
      const left = cx - dw * 0.5;
      const top = feet - 138 * scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (facing < 0) {
        ctx.translate(cx, 0);
        ctx.scale(-1, 1);
        ctx.translate(-cx, 0);
      }
      if (atlas && atlas.complete && atlas.naturalWidth >= fw) {
        const cellW = Math.floor(atlas.naturalWidth / frames) || fw;
        const cellH = atlas.naturalHeight || fh;
        ctx.drawImage(atlas, fi * cellW, 0, cellW, cellH, left, top, dw, dh);
      } else {
        ctx.fillStyle = '#c4a060';
        ctx.fillRect(left, top, dw, dh);
      }
      ctx.restore();
    }
    // Each cloud cluster becomes a row of five blocks, centered in the gap
    // between the chest or stone head on either side.
    function packJungleBlockRows(boxes, solids, groundY) {
      const clouds = boxes.filter((b) => b.kind === 'cloud' && b.rain);
      clouds.sort((a, b) => a.x - b.x);
      const clusters = [];
      for (const c of clouds) {
        const prev = clusters[clusters.length - 1];
        const gap = prev ? c.x - prev.right : 9999;
        if (prev && Math.abs(c.y - prev.y) < 2 && gap < 48) {
          prev.items.push(c);
          prev.right = c.x + c.w;
        } else {
          clusters.push({ right: c.x + c.w, items: [c] });
        }
      }
      const props = (solids || []).filter((s) => s.kind === 'treasure' || s.kind === 'stone-head');
      const under = Math.round((CITY_HEADBUTT_CLEAR * STAND_H) / 134);
      const bottom = groundY - under;
      const gap = JUNGLE_BLOCK_GAP;
      let designI = 0;
      let rowN = 0;
      const made = [];
      for (const cl of clusters) {
        const oldLeft = cl.items[0].x;
        const oldRight = cl.items[cl.items.length - 1].x + cl.items[cl.items.length - 1].w;
        const oldCenter = (oldLeft + oldRight) * 0.5;
        let left = null;
        let right = null;
        for (const s of props) {
          const mid = s.x + s.w * 0.5;
          if (mid < oldCenter && (!left || s.x + s.w > left.x + left.w)) left = s;
          if (mid > oldCenter && (!right || s.x < right.x)) right = s;
        }
        const center = left && right ? (left.x + left.w + right.x) / 2 : oldCenter;
        const designs = [];
        for (let i = 0; i < 5; i++) {
          designs.push(JUNGLE_BLOCK_DESIGNS[designI % JUNGLE_BLOCK_DESIGNS.length]);
          designI += 1;
        }
        const widths = designs.map((id) => JUNGLE_BLOCK_W[id]);
        const rowW = widths.reduce((sum, w) => sum + w, 0) + gap * 4;
        let x = Math.round(center - rowW * 0.5);
        const panther = cl.items.some((it) => it.power === 'panther');
        const rowId = 'j' + rowN;
        rowN += 1;
        for (let i = 0; i < 5; i++) {
          const w = widths[i];
          made.push({
            x,
            y: bottom - JUNGLE_BLOCK_H,
            w,
            h: JUNGLE_BLOCK_H,
            hit: false,
            lit: false,
            bounce: 0,
            platform: false,
            kind: 'jungle-block',
            rain: false,
            design: designs[i],
            rowId,
            power: panther && i === 2 ? 'panther' : null,
            bobPhase: 0,
            bobAmp: 0,
          });
          x += w + gap;
        }
      }
      for (let i = boxes.length - 1; i >= 0; i--) {
        if (boxes[i].kind === 'cloud' && boxes[i].rain) boxes.splice(i, 1);
      }
      // Two cloud lines between the same landmarks were stacked. Keep one
      // block and move the panther onto it.
      const kept = [];
      for (const b of made) {
        const under = kept.find(
          (k) => Math.abs(k.y - b.y) < 4 && k.x < b.x + b.w - 8 && b.x < k.x + k.w - 8
        );
        if (under) {
          if (b.power && !under.power) under.power = b.power;
          continue;
        }
        kept.push(b);
      }
      kept.forEach((b) => boxes.push(b));
    }

    // One empty block in the row above a frog pair becomes a chocolate bar.
    function placeFrogRowChocolate(boxes, frogs) {
      const list = (frogs || []).slice().sort((a, b) => a.x - b.x);
      const pairs = [];
      for (let i = 0; i < list.length - 1; i++) {
        if (list[i + 1].x - list[i].x < 480) {
          pairs.push([list[i], list[i + 1]]);
          i += 1;
        }
      }
      const rows = new Map();
      for (const b of boxes || []) {
        if (!b || b.kind !== 'jungle-block' || !b.rowId) continue;
        if (!rows.has(b.rowId)) rows.set(b.rowId, []);
        rows.get(b.rowId).push(b);
      }
      let best = null;
      for (const pair of pairs) {
        const mid = (pair[0].x + pair[1].x) * 0.5;
        for (const [id, row] of rows) {
          const left = Math.min.apply(null, row.map((b) => b.x));
          const right = Math.max.apply(null, row.map((b) => b.x + b.w));
          if (mid < left - 80 || mid > right + 80) continue;
          const dist = Math.abs(mid - (left + right) * 0.5);
          if (!best || dist < best.dist) {
            best = {
              id,
              row,
              dist,
              frogs: pair.map((f) => Math.round(f.x)),
            };
          }
        }
      }
      if (!best) return;
      const open = best.row.filter((b) => !b.power);
      if (!open.length) return;
      const pick = open[Math.floor(Math.random() * open.length)];
      pick.power = 'chocolate';
      state._jungleFrogChocolate = {
        rowId: best.id,
        x: pick.x,
        design: pick.design,
        frogX: best.frogs,
        choices: open.map((b) => ({ x: Math.round(b.x), design: b.design })),
      };
    }

    // One of the four blocks before the water hides the chocolate. Fresh each build.
    function placeSeaRowChocolate(boxes) {
      const row = (boxes || [])
        .filter((b) => b && b.kind === 'jungle-block' && b.rowId === 'j1')
        .sort((a, b) => a.x - b.x);
      if (!row.length) return;
      row.forEach((b) => {
        if (b.power === 'chocolate') b.power = null;
      });
      const pick = row[Math.floor(Math.random() * row.length)];
      pick.power = 'chocolate';
      state._jungleFrogChocolate = {
        rowId: 'j1',
        x: pick.x,
        design: pick.design,
        choices: row.map((b) => Math.round(b.x)),
      };
    }

    // The cliff coin between the sea and the city is not a token.
    function placeJungleBlockToken() {
      state._jungleBlockToken = null;
      if (!state.jungleTokenGot) state.jungleBlockCoin = null;
    }

    function spawnJungleToken(box) {
      if (!box || state.jungleTokenGot) return;
      if (state.jungleBlockCoin && !state.jungleBlockCoin.collected) return;
      // Same rise as the temple coin: start inside the block, settle one
      // coin above its top, 60px and round. The draw clips it to the top.
      const size = 60;
      const top = box.y;
      state.jungleBlockCoin = {
        x: box.x + (box.w - size) / 2,
        y: top + 12,
        restY: top - 68,
        w: size,
        h: size,
        collected: false,
        spin: 0,
        onStern: false,
        jungle: true,
        blockTop: top,
      };
    }

    function stepJungleTokenCoin(dt) {
      const token = state.jungleBlockCoin;
      if (!token || token.collected || token.restY == null) return;
      if (token.y > token.restY) {
        token.y = Math.max(token.restY, token.y - 2.4 * Math.min(2, dt / 16.67));
      }
    }

    function buildJungleLevelV1(opts) {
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
          const speed = 2.86 + (i % 4) * 0.293; // full speed at the end of the jungle; see jungleCheetahPace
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

      // The jungle 5% coin comes out of a j3 block. Leave the desert ship coin alone.

      // Rain clouds: same art as desert, but ONLY in open gaps between solids
      // (never above chest/head — jump-bonk trap). First panther cloud gets a
      // cheetah/frog-free safe zone underneath.
      const cloudY = Math.max(8, g - CLOUD_TOP_OFFSET);
      const jPads = markers.map((m) => ({ left: m.x - 28, right: m.x + m.w + 28 }));
      const jOverlap = (x0, x1) => jPads.some((o) => x0 < o.right && x1 > o.left);
      let firstPantherCloud = null;
      let pantherPlaced = true;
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
      packJungleBlockRows(boxes, solids, g);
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
      placeFrogRowChocolate(boxes, frogs);
      placeJungleBlockToken(boxes);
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
      // City continues past the jungle gate. The win pole moves when the city is entered.
      buildCityLevel(cityCut);
    }

    function buildJungleLevel(opts) {
      if (JUNGLE_V2) return buildJungleLevelV2(opts);
      return buildJungleLevelV1(opts);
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

    // 0.85 at the jungle gate, 1 at the city gate. Multiplies the spawned vx; does not change placement.
    function jungleCheetahPace() {
      const start = state.jungleOrigin || 0;
      const end = state.cityOrigin || start + LEVEL_LEN;
      const x = state.player ? state.player.x : start;
      const t = Math.max(0, Math.min(1, (x - start) / Math.max(1, end - start)));
      return 0.85 + 0.15 * t;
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
        swimming: false,
        visible: true,
      };
      state.camsX = 0;
      state.camsY = 0;
      state._camEase = null;
      state._rockledgeCam = false;
      state._postSlideCam = false;
      state._postSlideFeet = null;
      state._waterCamOn = false;
      state._camBaseY = state.groundY;
      state._standCamY = state.groundY;
      state._camFloor = state.groundY;
      state._standFloor = state.groundY;
      snapLockedCamera(state.player);
      state._shipCamHold = null;
      state._shipCamEase = false;
      state._shipCamOnDeck = false;
      state.camFloorY = state.groundY;
      state._camFromLow = true;
      state.jumpLatch = false;
      state.jumpBufferUntil = 0;
      state.lastGroundedAt = Date.now();
      state.holdMoveSince = 0;
      state.facing = 1;
      state.power = null;
      state.chocolateGlow = false;
      state.chocolateUntil = 0;
      state.cityChocolate = null;
      state.skateRide = null;
      state.mount = null;
      state.pendingBike = false;
      state.pendingPanther = false;
      state.bikePoof = null;
      state.jumpAnim = null;
      state.oasisTrickIndex = 0;
      state.ledgeMantle = null;
      state.attackSlide = null;
      state._camRise = false;
      state._springCam = false;
      state._rockledgeCam = false;
      state._postSlideCam = false;
      state._postSlideFeet = null;
      state._waterCamOn = false;
      state._camEase = null;
      state._templeStop = false;
      state._springCamHandoff = false;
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
        state.sewerTokenGot = false;
        if (state.deckCoin) state.deckCoin.collected = false;
        if (state.jungleBlockCoin) state.jungleBlockCoin.collected = false;
        if (state.sewerBlockCoin) state.sewerBlockCoin.collected = false;
        state.coveTokenGot = false;
        if (state.coveCoin) state.coveCoin.collected = false;
        state.cityTokenGot = false;
        if (state.cityStreetCoin) state.cityStreetCoin.collected = false;
        state.coinFly = null;
        state._resetClearsTokens = false;
      } else if (state.deckCoin || state.sewerBlockCoin) {
        // Death / mid-run respawn: keep tokens; hide coin if already banked
        if (state.deckCoin) {
          if (state.deckCoin.jungle) {
            state.deckCoin.collected = !!state.jungleTokenGot;
          } else {
            state.deckCoin.collected = !!state.tokenGot;
          }
        }
        if (state.jungleBlockCoin) state.jungleBlockCoin.collected = !!state.jungleTokenGot;
        if (state.sewerBlockCoin) state.sewerBlockCoin.collected = !!state.sewerTokenGot;
        if (state.coveCoin) state.coveCoin.collected = !!state.coveTokenGot;
        if (state.cityStreetCoin) state.cityStreetCoin.collected = !!state.cityTokenGot;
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
      if (JUNGLE_V2 && state.enteredJungle && !state.enteredCity && !state.jungleTimeBonus) {
        state.jungleTimeBonus = true;
        state.levelStartedAt += 30000;
      }
    }

    function levelLeftMs() {
      if (TIMER_PAUSED) return LEVEL_TIME_MS;
      const frozen = state.doorPhase && state.doorClockAt;
      const now = frozen ? state.doorClockAt : Date.now();
      return Math.max(0, LEVEL_TIME_MS - (now - state.levelStartedAt));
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
      B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
      C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
      G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
      H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
      D: [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
      O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
      P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
      R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
      S: [0x0e, 0x11, 0x10, 0x0e, 0x01, 0x11, 0x0e],
      T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
      U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
      V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
      W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
      Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
      X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
      '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x13, 0x03],
      '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
      ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
      ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
      "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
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

    function drawWorldText(context, text, x, y, scale, color) {
      drawHudText(context, text, x, y, scale, color);
    }

    // Same prompt as the sewer exit door. centerWorldX and topWorldY are the
    // object the label sits over: centered, 22px above its top, pulsing.
    function drawPressBPrompt(centerWorldX, topWorldY) {
      const label = 'PRESS B';
      const zoomNow = typeof viewZoom === 'function' ? viewZoom() : VIEW_ZOOM;
      const scale = 2 * (VIEW_ZOOM / Math.max(0.5, zoomNow));
      const tw = hudTextWidth(label, scale);
      const tx = Math.round(centerWorldX - (state.camsX || 0) - tw * 0.5);
      const ty = Math.round(topWorldY - 22);
      const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(Date.now() / 220));
      ctx.save();
      ctx.globalAlpha = pulse;
      drawWorldText(ctx, label, tx, ty, scale, '#fff4ea');
      ctx.restore();
    }

    function drawBacktrackMsg() {
      if (!state.backtrackMsgUntil || Date.now() > state.backtrackMsgUntil) return;
      const text = "CAN'T GO BACK THAT WAY";
      const scale = 2;
      const tw = hudTextWidth(text, scale);
      const x = Math.round((viewW() - tw) * 0.5);
      const y = Math.round(viewH() * 0.16);
      ctx.save();
      drawHudText(ctx, text, x, y, scale, '#fff4ea');
      ctx.restore();
    }

    function drawCenteredPressB() {
      const label = 'PRESS B';
      const scale = 3;
      const tw = hudTextWidth(label, scale);
      const tx = Math.round((viewW() - tw) * 0.5);
      const ty = Math.round(viewH() * 0.4);
      const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(Date.now() / 220));
      ctx.save();
      ctx.shadowColor = 'rgba(255, 244, 210, 0.9)';
      ctx.shadowBlur = 12;
      ctx.globalAlpha = pulse;
      drawHudText(ctx, label, tx, ty, scale, '#fff4ea');
      ctx.restore();
    }

    // Screen prompt while a skateboard or dirt bike is sitting there to mount.
    function drawRidePressB() {
      if (state.power === 'skate' || state.power === 'bike' || state.oasisMounted || state.oasisMount || state.mount) return;
      let waiting = false;
      for (const b of state.citySkateboards || []) {
        if (b && (b.phase === 'ground' || b.phase === 'sit')) waiting = true;
      }
      if (!waiting && state.oasisParked && state.oasisParked.phase === 'sit' && !state.oasisParked.stay) waiting = true;
      if (!waiting) {
        for (const pk of state.pickups || []) {
          if (pk && pk.grounded && (pk.power === 'bike' || pk.power === 'skate')) waiting = true;
        }
      }
      if (!waiting) return;
      drawCenteredPressB();
    }

    function drawIntroHowTo() {
      const node = overlay.querySelector('[data-ccg-howto]');
      if (!node || !state.intro) return;
      const cssW = Math.max(280, Math.round(node.clientWidth || 360));
      const cssH = 250;
      const dpr = state.dpr || window.devicePixelRatio || 1;
      const bw = Math.max(1, Math.round(cssW * dpr));
      const bh = Math.max(1, Math.round(cssH * dpr));
      if (node.width !== bw || node.height !== bh) {
        node.width = bw;
        node.height = bh;
      }
      const hctx = node.getContext('2d');
      if (!hctx) return;
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hctx.clearRect(0, 0, cssW, cssH);
      hctx.imageSmoothingEnabled = false;
      hctx.fillStyle = 'rgba(8, 10, 16, 0.86)';
      hctx.fillRect(8, 6, cssW - 16, cssH - 12);
      hctx.strokeStyle = 'rgba(255, 244, 234, 0.85)';
      hctx.lineWidth = 2;
      hctx.strokeRect(8, 6, cssW - 16, cssH - 12);
      const scale = cssW >= 390 ? 3 : 2;
      const token = 'COLLECT ' + TOKEN_TOTAL + ' TOKENS';
      const lineA = 'EXTRA LIFE';
      const lineB = 'FOR 15 SECONDS';
      const coin = state.deckCoinSprite;
      const bar = state.cityChocolateSprite;
      const icon = Math.round(scale * 16);
      let y = 22;
      if (coin && coin.complete && coin.naturalWidth > 8) {
        const side = icon + 8;
        hctx.drawImage(coin, Math.round((cssW - side) / 2), y, side, side);
        y += side + 8;
      }
      drawHudText(hctx, token, Math.round((cssW - hudTextWidth(token, scale)) / 2), y, scale, '#fff4ea');
      y += scale * 7 + 16;
      if (bar && bar.complete && bar.naturalWidth > 8) {
        const bh = icon + 10;
        const bw = Math.max(8, Math.round((bh * bar.naturalWidth) / bar.naturalHeight));
        hctx.drawImage(bar, Math.round((cssW - bw) / 2), y, bw, bh);
        y += bh + 8;
      }
      drawHudText(hctx, lineA, Math.round((cssW - hudTextWidth(lineA, scale)) / 2), y, scale, '#fff4ea');
      y += scale * 7 + 6;
      drawHudText(hctx, lineB, Math.round((cssW - hudTextWidth(lineB, scale)) / 2), y, scale, '#fff4ea');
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
      state.enteredJungle = true;
      startSectionClock();
      state.sectionOrigin = state.jungleOrigin || blend.end;
      state.sectionLen = state.finish && state.finish.x
        ? state.finish.x - (state.jungleOrigin || blend.end)
        : RUNWAY_X + 48;
      if (!state.jungleLifeGranted) {
        state.jungleLifeGranted = true;
        if ((state.lives | 0) < MAX_LIVES) state.lives = (state.lives | 0) + 1;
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
      if (state.mount && (state.mount.junglePoof || state.mount.leaveBike)) return;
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
      if (m && (m.junglePoof || m.leaveBike)) return;
      const onBike = state.power === 'bike' || state.pendingBike || (m && m.kind !== 'panther');
      if (onBike) beginJungleBikeKick();
    }

    // Same reverse-mount exit as the jungle bike, then the panther is gone.
    function beginCityPantherDismount() {
      const p = state.player;
      if (!p) return;
      if (state.mount && state.mount.cityDrop) return;
      const facing = (state.mount && state.mount.facing) || state.facing || 1;
      const surf = p._standSurfaceY != null ? p._standSurfaceY : p.y + p.h;
      const pw = 118;
      const ph = 56;
      state.mount = {
        dir: -1,
        t: 0,
        dur: PANTHER_MOUNT_MS,
        facing,
        bikeX: p.x + Math.floor(p.w / 2) - Math.floor(pw / 2),
        bikeY: surf - ph,
        bikeW: pw,
        bikeH: ph,
        surfaceY: surf,
        kind: 'panther',
        frames: 3,
        cityDrop: true,
      };
      state.power = null;
      state.pendingPanther = false;
      state.pendingBike = false;
      state.keys.left = false;
      state.keys.right = false;
      state.keys.jump = false;
      p.vx = 0;
      p.vy = 0;
      p.h = STAND_H;
      pushInput('city_panther_off');
      updateHud();
    }

    function enforceNoCityPanther() {
      if (!state.cityOrigin || !state.player) return;
      const line = state.cityOrigin;
      state.pickups = (state.pickups || []).filter(
        (pk) => !(pk.power === 'panther' && pk.x + (pk.w || 0) > line - 8)
      );
      const inCity = state.player.x + state.player.w * 0.5 >= line;
      if (!inCity) return;
      if (state.mount && state.mount.cityDrop) return;
      const riding = state.power === 'panther' || (state.mount && state.mount.kind === 'panther');
      if (riding) beginCityPantherDismount();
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
      const lives = Math.max(0, Math.min(MAX_LIVES, state.lives | 0));
      const tokenStr = 'TOKENS ' + tokens + '/' + TOKEN_TOTAL;
      const coin = state.deckCoinSprite;
      const coinReady = !!(coin && coin.complete && coin.naturalWidth > 8);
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
      const coinSize = () => (coinReady ? sideScale * 7 + 3 : 0);
      let tokenW = coinSize() + hudTextWidth(tokenStr, sideScale);
      let livesW = hudTextWidth(livesStr, sideScale);
      let livesX = Math.max(pad, w - livesW - closePad);
      let leftBound = pad + tokenW + gap;
      let rightBound = livesX - gap;
      let band = rightBound - leftBound;
      let clockW = hudTextWidth(clock, timerScale);
      // Prefer a big timer; if the band is too tight, drop side scale first, then timer.
      if (clockW > band && sideScale > 1) {
        sideScale = 1;
        tokenW = coinSize() + hudTextWidth(tokenStr, sideScale);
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

      if (coinReady) hudCtx.drawImage(coin, pad, sideY, sideScale * 7, sideScale * 7);
      drawHudText(hudCtx, tokenStr, pad + coinSize(), sideY, sideScale, '#f2d56b');
      if (!TIMER_PAUSED) {
        drawHudText(hudCtx, clock, clockX, timerY, timerScale, low ? '#ff6b4a' : '#ffffff');
        if (state.timeBonusUntil && Date.now() < state.timeBonusUntil) {
          drawHudText(hudCtx, '+60', clockX + clockW + 4, timerY, Math.max(2, timerScale - 1), '#ffe08a');
        }
      }
      {
        const pulse = state.livesPulseUntil && Date.now() < state.livesPulseUntil;
        drawHudText(hudCtx, livesStr, livesX, sideY, sideScale, pulse ? '#ffe08a' : '#9fd0ff');
      }

      const progress = stageProgress();
      drawHudProgress(hudCtx, pad, 30, Math.max(40, w - closePad - pad), 12, progress);
    }

    function updateHud() {
      const levelEl = overlay.querySelector('[data-ccg-level]');
      if (levelEl) {
        levelEl.textContent = state.enteredCity ? 'CITY' : LEVELS[state.levelIndex].name;
      }
      const tokens = Math.max(0, Math.min(TOKEN_TOTAL, state.tokensGot | 0));
      const livesShown = Math.max(0, Math.min(MAX_LIVES, state.lives | 0));
      if (livesEl) livesEl.textContent = 'LIVES ' + livesShown + '/' + MAX_LIVES;
      if (tokenEl) tokenEl.textContent = 'TOKENS ' + tokens + '/' + TOKEN_TOTAL;
      const left = levelLeftMs();
      const s = Math.ceil(left / 1000);
      const clock =
        'TIME ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (clockEl) {
        clockEl.textContent = TIMER_PAUSED ? '' : clock;
        clockEl.classList.toggle('is-low', !TIMER_PAUSED && left < 10000);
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
        codeEl.textContent = 'CODE COMING SOON';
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
      syncPadLights();
    }

    function syncPadLights() {
      if (!overlay || !overlay.querySelector) return;
      const map = [
        ['left', '[data-ccg-left]'],
        ['right', '[data-ccg-right]'],
        ['up', '[data-ccg-up]'],
        ['down', '[data-ccg-down]'],
        ['jump', '[data-ccg-jump]'],
        ['action', '[data-ccg-action]'],
      ];
      for (let i = 0; i < map.length; i++) {
        const node = overlay.querySelector(map[i][1]);
        if (node) node.classList.toggle('is-on', !!state.keys[map[i][0]]);
      }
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
      if (beat) beat.textContent = `BEAT THE LEVEL. WIN ${state.percentOff || offerPercent}% OFF.`;
      const triesEl = overlay.querySelector('[data-ccg-intro-tries]');
      if (triesEl) triesEl.textContent = `YOU HAVE ${state.lives > 0 ? state.lives : MAX_LIVES} TRIES`;
      state.tokenGot = false;
      state.tokensGot = 0;
      state.jungleTokenGot = false;
      state._resetClearsTokens = true;
      state.jungleLifeGranted = false;
      state.jungleTimeBonus = false;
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
        const res = await fetch(apiBase + '/start', {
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
        const n = Math.max(0, Math.min(TOKEN_TOTAL, state.tokensGot | 0));
        if (n) setOffer(n * 5);
        state.canReplay = false;
        if (!silent) showIntro();
        return;
      }
      try {
        const res = await fetch(apiBase + '/replay', {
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

    /** TEMPORARY TEST. Drop the fresh run at the jungle start. Remove with DEMO_STAGE_SKIPS. */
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
      snapGroundCamera(p);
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
      state.jungleBlockCoin = null;
      state.sewerTokenGot = false;
      state.sewerBlockCoin = null;
      state._resetClearsTokens = true;
      state.jungleLifeGranted = false;
      state.jungleTimeBonus = false;
      state.cityLifeGranted = false;
      state.enteredJungle = false;
      state.enteredCity = false;
      state.cityTimeBonus = false;
      state.cityDown = false;
      state.citySlide = null;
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
          if (stageQ === '3' || stageQ === 'city') state._bootCity = true;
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
      // TEMPORARY TEST: Skip to Jungle sets this. Normal START leaves it unset.
      if (DEMO_STAGE_SKIPS && state._demoSkipJungle) {
        state._demoSkipJungle = false;
        demoPlaceAtJungle();
      }
      if (DEMO_STAGE_SKIPS && state._demoSkipOasis) {
        state._demoSkipOasis = false;
        demoPlaceAtOasis();
      }
      if (state._bootCity) {
        state._bootCity = false;
        // Same entry as walking through the jungle gate: jungle already counted, fresh city clock.
        state.enteredJungle = true;
        state.jungleLifeGranted = true;
        state.cityLifeGranted = true;
        placePlayerOnCityStreet();
      }
      // Remove before going live. ?start=sewer or ?start=sewer-door.
      try {
        const startQ = new URLSearchParams(window.location.search || '').get('start');
        const start = startQ ? String(startQ).toLowerCase() : '';
        if (start === 'sewer' || start === 'sewer-door') {
          placePlayerAtSewerArt(sewerBootArtX(start));
        }
        if (DEMO_STAGE_SKIPS && start === 'oasis') demoPlaceAtOasis();
      } catch (_) {}
      audioBeginRun();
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
        const res = await fetch(apiBase + '/complete', {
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
        tokens: Math.max(0, Math.min(TOKEN_TOTAL, state.tokensGot | 0)),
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
        toY: state.enteredCity ? p.y : state.groundY - p.h,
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

    const ENDW_MS = [200,180,105,105,105,105,105,105,105,105,105,105,105,105,130,110,260,150,130,110,220,130,160,420,220,130,260,120,220,130,300,150,150,110,300,110,220,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110];
    const ZOOMW_MS = [130,120,110,100,100,100,100,100,100,110,120,140,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,110,70,70,60,60,80,80,100,1800];
    const ENDER_FADE_MS = 400;

    function enderTotal() {
      let n = 0;
      for (let i = 0; i < ENDW_MS.length; i++) n += ENDW_MS[i];
      for (let i = 0; i < ZOOMW_MS.length; i++) n += ZOOMW_MS[i];
      return n;
    }

    function enderFrameAt(t) {
      let acc = 0;
      for (let i = 0; i < ENDW_MS.length; i++) {
        if (t < acc + ENDW_MS[i]) return { set: 'endw', i };
        acc += ENDW_MS[i];
      }
      for (let i = 0; i < ZOOMW_MS.length; i++) {
        if (t < acc + ZOOMW_MS[i]) return { set: 'zoomw', i };
        acc += ZOOMW_MS[i];
      }
      return { set: 'zoomw', i: ZOOMW_MS.length - 1 };
    }

    function enderFramesReady() {
      const lists = [state.enderFrames, state.zoomFrames];
      for (let li = 0; li < lists.length; li++) {
        const list = lists[li];
        if (!list || !list.length) return false;
        for (let i = 0; i < list.length; i++) {
          const img = list[i];
          if (!img || img._enderFail) continue;
          if (!img.complete || !img.naturalWidth) return false;
        }
      }
      return true;
    }

    // Wide man-cave plates. Start fetching at the city gate so they are decoded
    // before the door. The scene stays black until every frame has settled.
    function preloadEnderFrames() {
      if (state._enderPreload) return;
      state._enderPreload = true;
      state.enderFrames = [];
      state.zoomFrames = [];
      const take = (file) => {
        const img = loadThemeImage(file, '');
        img.addEventListener('error', () => {
          img._enderFail = true;
        });
        return img;
      };
      for (let i = 1; i <= ENDW_MS.length; i++) {
        state.enderFrames.push(take(`cc-ps1-endw-${String(i).padStart(2, '0')}.webp`));
      }
      for (let i = 1; i <= ZOOMW_MS.length; i++) {
        state.zoomFrames.push(take(`cc-ps1-zoomw-${String(i).padStart(2, '0')}.webp`));
      }
    }

    // Door fade is already black. Cover the window with the wide cutscene, then the win panel.
    function playEnderScene() {
      if (state.ender || state._won) return;
      preloadEnderFrames();
      stopMapMusicNow();
      state.ender = { t: 0, prev: 0, done: false, ready: false };
    }

    function updateEnder(dt) {
      const en = state.ender;
      if (!en || en.done) return;
      if (!en.ready) {
        if (!enderFramesReady()) return;
        en.ready = true;
      }
      en.prev = en.t;
      en.t += dt || 0;
      if (en.t > enderTotal()) en.t = enderTotal();
      syncEndingAudio(en.prev, en.t);
      if (en.t < enderTotal()) return;
      en.done = true;
      stopEndingAudio();
      state._won = true;
      onWin();
    }

    function drawEnder() {
      const en = state.ender;
      if (!en) return;
      const w = viewW();
      const h = viewH();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      if (!en.ready) {
        ctx.restore();
        return;
      }
      const frame = enderFrameAt(en.t);
      const list = frame && (frame.set === 'zoomw' ? state.zoomFrames : state.enderFrames);
      const img = list && list[frame.i];
      ctx.globalAlpha = Math.max(0, Math.min(1, en.t / ENDER_FADE_MS));
      if (img && img.complete && img.naturalWidth) {
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      ctx.restore();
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
      const wonPct = Math.max(0, Math.min(15, (state.tokensGot | 0) * 5));
      const winMsg = wonPct ? wonPct + '% OFF' : 'NEXT LEVEL COMING SOON';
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
        const res = await fetch(apiBase + '/complete', {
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
          showPanel(winTitle, wonPct ? wonPct + '% OFF' : winMsg, {
            code: data.code,
            checkoutUrl: data.checkoutUrl,
            hideRetry: true,
            backToSelect: true,
            smallMsg: true,
          });
        } else if (data.percentOff === 0 && !data.error) {
          showPanel(winTitle, 'NEXT LEVEL COMING SOON', {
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
      state.chocolateGlow = false;
      state.chocolateUntil = 0;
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
      duckMusic(playSfx('death'));
      updateHud();
    }

    function updatePlayerDeath(dt, scale) {
      const d = state.death;
      if (!d || d.finishing) return;
      d.vy += GRAV * 1.05 * scale;
      d.y += d.vy * scale;
      d.flip = (d.flip || 0) + dt * 0.025;
      // Keep camera roughly on the fall
      state.camsX = Math.max(0, Math.min(camMaxX(), d.x - worldViewW() * 0.35));
      if (d.y > worldViewH() + (state.camsY || 0) + 100) {
        d.finishing = true;
        finishPlayerDeath(d.reason);
      }
    }

    async function finishPlayerDeath(reason) {
      pushInput(reason || 'die');
      state.lives -= 1;
      updateHud();
      if (state.desertRoom && state.player) placeTempleRespawn(state.player, state.desertRoom);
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
      if (DESERT_OASIS && state.oasis && state.oasis.deathTrack != null && !state.enteredJungle && !state.enteredCity) {
        oasisRespawn();
        state.running = true;
        await beginSession();
        const n = state.lives > 0 ? state.lives : left;
        await showBanner(triesBannerCopy(n), 1500);
        return;
      }
      if (state.desertRoom) {
        placeTempleRespawn(state.player, state.desertRoom);
        state.running = true;
        await beginSession();
        const n = state.lives > 0 ? state.lives : left;
        await showBanner(triesBannerCopy(n), 1500);
        return;
      }
      const diedInCity = !DESERT_ONLY && !!state.enteredCity;
      const diedInJungle = !DESERT_ONLY && !!state.enteredJungle;
      if (diedInCity) {
        buildDesertLevel();
        resetPlayer();
        placePlayerOnCityStreet({ freshClock: false });
        state.enteredJungle = true;
        state.power = null;
        state.mount = null;
        state.pendingBike = false;
      } else if (diedInJungle) {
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
          state.player.y = state.groundY - state.player.h;
          snapGroundCamera(state.player);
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
        state.player.y = state.groundY - state.player.h;
        snapGroundCamera(state.player);
      }
      state.running = true;
      await beginSession();
      const n = state.lives > 0 ? state.lives : left;
      await showBanner(triesBannerCopy(n), 1500);
    }

    function loseTry(reason) {
      if (state.cutscene || state.death || state.banner) return;
      if (reason !== 'timeout' && takeChocolateHit()) return;
      beginPlayerDeath(reason);
    }

    // The 15s chocolate glow runs out without a hit. The bonus life leaves with it.
    function expireChocolate() {
      if (!state.chocolateGlow) return;
      if (Date.now() < (state.chocolateUntil || 0)) return;
      state.chocolateGlow = false;
      state.chocolateUntil = 0;
      state.lives = Math.max(1, (state.lives | 0) - 1);
      notePowerLoss();
      pushInput('chocolate_expired');
      updateHud();
    }

    // One extra hit. The glow and the bonus life go; the skateboard stays.
    function takeChocolateHit() {
      if (!state.chocolateGlow) return false;
      if (state.cutscene || state.death || state.banner) return false;
      state.chocolateGlow = false;
      state.chocolateUntil = 0;
      state.lives = Math.max(0, (state.lives | 0) - 1);
      state.invulnUntil = Date.now() + INVULN_MS;
      pushInput('chocolate_lost');
      updateHud();
      return true;
    }

    function losePower() {
      const wasBike = state.power === 'bike';
      const wasPanther = state.power === 'panther';
      const wasSkate = state.power === 'skate';
      const p = state.player;
      state.power = null;
      state.skateRide = null;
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
      if (wasBike || wasPanther || wasSkate) notePowerLoss();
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
      notePowerLoss();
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
      const fromBlock = isHeadbuttBox(box);
      const player = state.player;
      let dir = 1;
      if (player && player.x + player.w * 0.5 > box.x + box.w * 0.5) dir = -1;
      state.pickups.push({
        x: box.x + (box.w - pw) / 2,
        y: fromBlock ? box.y : cloudBobY(box) - 16,
        w: pw,
        h: ph,
        vx: fromBlock ? dir * 1.25 : 2.6,
        vy: fromBlock ? 0 : -7.2,
        power: box.power,
        life: 0,
        grounded: false,
        glow: true,
        slide: fromBlock ? 0 : 1,
        surfaceY: state.groundY,
        phase: fromBlock ? 'rise' : 'loose',
        riseT: 0,
        blockTop: box.y,
        rowId: box.rowId || null,
        // One hint for this emergence. Mounting or the two seconds ends it.
        pressBUntil: fromBlock && isPanther ? Date.now() + 2000 : 0,
      });
    }

    function headbuttRowTopAt(rowId, x, w) {
      if (!rowId) return null;
      const cx = x + w * 0.5;
      let top = null;
      for (const b of state.boxes || []) {
        if (!b || b.rowId !== rowId) continue;
        if (cx >= b.x - 6 && cx <= b.x + b.w + 6) top = b.y;
      }
      return top;
    }

    function pickupHitsWall(pk, nx) {
      const feet = pk.y + pk.h;
      const head = pk.y + pk.h * 0.35;
      // A stopped pickup is not walking into anything. Treating vx 0 as
      // "right" was shoving a wide body back and forth between block faces.
      const dir = pk.vx > 0.01 ? 1 : pk.vx < -0.01 ? -1 : 0;
      if (!dir) return nx < 0 ? 0 : null;
      let stop = null;
      const note = (at) => {
        if (at == null) return;
        if (stop == null) stop = at;
        else if (dir > 0) stop = Math.min(stop, at);
        else stop = Math.max(stop, at);
      };
      // Only the face the leading edge actually crosses. The panther is wider
      // than a block, so his trailing side still overlaps the row he is
      // leaving; that must not throw him back onto the row.
      const blocks = (s) => {
        if (!s) return;
        if (feet <= s.y + 6) return;
        if (head >= s.y + s.h) return;
        if (dir > 0) {
          if (pk.x + pk.w > s.x + 0.5) return;
          if (nx + pk.w <= s.x) return;
          note(s.x - pk.w);
        } else {
          if (pk.x < s.x + s.w - 0.5) return;
          if (nx >= s.x + s.w) return;
          note(s.x + s.w);
        }
      };
      for (const s of state.solids || []) {
        if (!s) continue;
        if (s.kind === 'jungle-log' || s.kind === 'vine' || s.kind === 'cove-nest') continue;
        const face =
          s.kind === 'rock' ||
          s.kind === 'barrel' ||
          s.kind === 'treasure' ||
          s.kind === 'stone-head' ||
          s.kind === 'mesa' ||
          s.kind === 'ship-wall' ||
          s.kind === 'temple-step';
        if (!face) continue;
        blocks(s);
      }
      for (const b of state.boxes || []) {
        if (!b || b.kind === 'cloud') continue;
        blocks(b);
      }
      if (typeof jungleV2Segments === 'function' && typeof JUNGLE_V2 !== 'undefined' && JUNGLE_V2) {
        const origin = state.jungleOrigin || 0;
        const g = state.groundY;
        const stand = pk.surfaceY != null ? pk.surfaceY : feet;
        const lead = dir > 0 ? nx + pk.w + 2 : nx - 2;
        const h = jungleV2FloorH(lead - origin);
        if (h != null && g - h < stand - 10) {
          const rows = jungleV2Segments();
          const lx = lead - origin;
          for (let i = 0; i < rows.length; i++) {
            const s = rows[i];
            if (lx < s[0] || lx >= s[1]) continue;
            // The short dirt face is drawn 12px onto the low ground. Stop past
            // that paint so the sprite sits against it, not inside it.
            const lip = s[2] >= 400 ? 28 : 14;
            const face = dir > 0 ? origin + s[0] - lip : origin + s[1] + lip;
            note(dir > 0 ? face - pk.w : face);
            break;
          }
        }
      }
      if (stop != null) return stop;
      if (nx < 0) return 0;
      return null;
    }

    // Highest walkable top under the pickup. Ground if nothing else holds it.
    function pickupJungleFloorY(pk) {
      if (typeof jungleV2FloorH !== 'function' || typeof JUNGLE_V2 === 'undefined' || !JUNGLE_V2) return null;
      const h = jungleV2FloorH(pk.x + pk.w * 0.5 - (state.jungleOrigin || 0));
      if (h == null) return null;
      return state.groundY - h;
    }

    function pickupGroundAt(pk) {
      const feet = pk.y + pk.h;
      const jungleFloor = pickupJungleFloorY(pk);
      let best = jungleFloor != null ? jungleFloor : state.groundY;
      for (const s of state.solids || []) {
        if (!s) continue;
        const top =
          s.kind === 'rock' ||
          s.kind === 'barrel' ||
          s.kind === 'treasure' ||
          s.kind === 'stone-head' ||
          s.kind === 'mesa' ||
          s.kind === 'ship-deck' ||
          s.kind === 'ship-stern-deck';
        if (!top) continue;
        if (pk.x + pk.w <= s.x + 2 || pk.x >= s.x + s.w - 2) continue;
        if (s.y > feet + 6) continue;
        if (s.y < feet - pk.h * 0.5) continue;
        if (s.y < best) best = s.y;
      }
      return best;
    }

    function pickupLandSurface(pk, scale, ground) {
      const feet = pk.y + pk.h;
      const prevFeet = feet - pk.vy * (scale || 1);
      let best = null;
      const consider = (y, x0, x1) => {
        if (pk.x + pk.w <= x0 + 2 || pk.x >= x1 - 2) return;
        if (prevFeet <= y + 10 && feet >= y - 2 && (best == null || y < best)) best = y;
      };
      consider(ground, -1e9, 1e9);
      const jungleFloor = pickupJungleFloorY(pk);
      if (jungleFloor != null) consider(jungleFloor, -1e9, 1e9);
      for (const s of state.solids || []) {
        if (!s) continue;
        if (
          s.kind !== 'rock' &&
          s.kind !== 'barrel' &&
          s.kind !== 'treasure' &&
          s.kind !== 'stone-head' &&
          s.kind !== 'mesa'
        ) {
          continue;
        }
        consider(s.y, s.x, s.x + s.w);
      }
      return best;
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
        state.camsX = Math.max(0, Math.min(camMaxX(), p.x - worldViewW() * 0.4));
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
        state.camsX = Math.max(0, Math.min(camMaxX(), cs.planeX - worldViewW() * 0.45));
        if (cs.t > 700) {
          cs.phase = 'fly';
          cs.t = 0;
        }
      } else if (cs.phase === 'fly') {
        cs.planeX += (3.2 + cs.t / 400) * scale;
        cs.planeY -= (1.1 + cs.t / 900) * scale;
        cs.angle = Math.min(0.35, cs.t / 1800);
        state.camsX = Math.max(0, Math.min(camMaxX(), cs.planeX - worldViewW() * 0.5));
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

    // The coin sheet carries a flat dark plate. Drop those pixels so the spin
    // never draws a rectangle, then the shared gold ellipse follows the coin.
    function coinKeyedSprite() {
      const spr = state.deckCoinSprite;
      if (!spr || !spr.complete || spr.naturalWidth < 8) return null;
      if (state._coinKeyed) return state._coinKeyed;
      const c = document.createElement('canvas');
      c.width = spr.naturalWidth;
      c.height = spr.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) return spr;
      g.drawImage(spr, 0, 0);
      const img = g.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const gg = d[i + 1];
        const b = d[i + 2];
        const max = Math.max(r, gg, b);
        const min = Math.min(r, gg, b);
        if (d[i + 3] > 8 && max < 96 && max - min < 22) d[i + 3] = 0;
      }
      g.putImageData(img, 0, 0);
      c.naturalWidth = c.width;
      c.naturalHeight = c.height;
      c.complete = true;
      state._coinKeyed = c;
      return c;
    }

    function drawDeckCoin(coin) {
      if (!coin || coin.collected || coin.cove) return;
      // World coords  -  parent draw() already translates by -camsY
      const cx = coin.x - state.camsX + coin.w * 0.5;
      const cy = coin.y + coin.h * 0.5;
      const t = Date.now() / 1000;
      coin.spin = t * ((Math.PI * 2) / 1.7);
      const squash = Math.cos(coin.spin);
      const absSq = Math.max(0.12, Math.abs(squash));
      const spr = coinKeyedSprite() || state.deckCoinSprite;
      const glow = typeof softGlowEllipse === 'function'
        ? softGlowEllipse('coin-gold', 168, 168, [
          [0, 'rgba(255, 236, 176, 0.5)'],
          [0.22, 'rgba(255, 214, 110, 0.34)'],
          [0.5, 'rgba(214, 156, 58, 0.16)'],
          [0.78, 'rgba(184, 124, 32, 0.05)'],
          [1, 'rgba(184, 124, 32, 0)'],
        ])
        : null;
      if (glow) {
        const gw = Math.round(Math.max(coin.w * 0.72, coin.w * absSq + coin.w * 0.95));
        const gh = Math.round(coin.h * 1.9);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(glow, Math.round(cx - gw * 0.5), Math.round(cy - gh * 0.5), gw, gh);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(absSq, 1);
      if (spr && (spr.complete || spr.width > 8)) {
        ctx.imageSmoothingEnabled = false;
        const sw = spr.naturalWidth || spr.width;
        const sh = spr.naturalHeight || spr.height;
        ctx.drawImage(spr, 0, 0, sw, sh, -coin.w * 0.5, -coin.h * 0.5, coin.w, coin.h);
        if (squash < 0) {
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = 'rgba(90, 48, 8, 0.28)';
          ctx.fillRect(-coin.w, -coin.h, coin.w * 2, coin.h * 2);
          ctx.globalCompositeOperation = 'source-over';
        }
      } else {
        ctx.fillStyle = '#e8b028';
        ctx.beginPath();
        ctx.arc(0, 0, coin.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Sea-floor token. The deep-water sheet is already on screen, so the coin
    // and its glow stay at full brightness. The pool is wider than a fish light.
    function drawCoveCoinAboveDark() {
      const coin = state.coveCoin;
      if (!coin || coin.collected) return;
      const zoom = typeof viewZoom === 'function' ? viewZoom() : VIEW_ZOOM || 1;
      const cx = (coin.x + coin.w * 0.5 - (state.camsX || 0)) * zoom;
      const cy = (coin.y + coin.h * 0.5 - (state.camsY || 0)) * zoom;
      const t = Date.now() / 1000;
      coin.spin = t * ((Math.PI * 2) / 1.7);
      const squash = Math.cos(coin.spin);
      const spr = coinKeyedSprite() || state.deckCoinSprite;
      const gw = Math.round(COVE_LURE_LIGHT_R * 2.6 * zoom);
      const glow = typeof softGlowEllipse === 'function'
        ? softGlowEllipse('coin-cove', 360, 360, [
          [0, 'rgba(255, 236, 170, 0.96)'],
          [0.14, 'rgba(255, 206, 80, 0.78)'],
          [0.38, 'rgba(255, 160, 40, 0.42)'],
          [0.7, 'rgba(255, 130, 24, 0.14)'],
          [1, 'rgba(255, 130, 24, 0)'],
        ])
        : null;
      const dw = Math.round(coin.w * zoom);
      const dh = Math.round(coin.h * zoom);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if (glow) ctx.drawImage(glow, Math.round(cx - gw * 0.5), Math.round(cy - gw * 0.5), gw, gw);
      ctx.translate(cx, cy);
      ctx.scale(Math.max(0.12, Math.abs(squash)), 1);
      if (spr && (spr.complete || spr.width > 8)) {
        ctx.imageSmoothingEnabled = false;
        const sw = spr.naturalWidth || spr.width;
        const sh = spr.naturalHeight || spr.height;
        ctx.drawImage(spr, 0, 0, sw, sh, -dw * 0.5, -dh * 0.5, dw, dh);
      } else {
        ctx.fillStyle = '#e8b028';
        ctx.beginPath();
        ctx.arc(0, 0, dw * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // The HUD count waits until the coin arrives. A second pickup finishes the
    // one already in the air so neither token is lost.
    function grantCoinFly() {
      state.tokensGot = Math.min(TOKEN_TOTAL, Math.max(1, (state.tokensGot | 0) + 1));
      state.percentOff = Math.min(15, (state.tokensGot | 0) * 5);
      updateHud();
    }

    function beginCoinCollect(c) {
      if (!c) return;
      if (state.coinFly) grantCoinFly();
      const zoom = typeof viewZoom === 'function' ? viewZoom() : VIEW_ZOOM || 1;
      state.coinFly = {
        t: 0,
        dur: 1100,
        sx: ((c.x + c.w * 0.5) - (state.camsX || 0)) * zoom,
        sy: ((c.y + c.h * 0.5) - (state.camsY || 0)) * zoom,
      };
      if (typeof playSfx === 'function') playSfx('coin');
    }

    function stepCoinFly(dt) {
      const fly = state.coinFly;
      if (!fly) return;
      fly.t += dt;
      if (fly.t < fly.dur) return;
      state.coinFly = null;
      grantCoinFly();
    }

    function drawCoinFly() {
      const fly = state.coinFly;
      if (!fly) return;
      const u = Math.max(0, Math.min(1, fly.t / fly.dur));
      const popEnd = 0.28;
      const spinEnd = 0.62;
      const cx = viewW() * 0.5;
      const cy = viewH() * 0.5;
      const hx = 18;
      const hy = 6;
      let x;
      let y;
      let scale;
      let spin;
      if (u < popEnd) {
        const e = smoothstep01(u / popEnd);
        x = fly.sx + (cx - fly.sx) * e;
        y = fly.sy + (cy - fly.sy) * e;
        scale = 1 + 1.6 * e;
        spin = 0;
      } else if (u < spinEnd) {
        const e = (u - popEnd) / (spinEnd - popEnd);
        x = cx;
        y = cy;
        scale = 2.6;
        spin = e * Math.PI * 2;
      } else {
        const e = smoothstep01((u - spinEnd) / (1 - spinEnd));
        x = cx + (hx - cx) * e;
        y = cy + (hy - cy) * e;
        scale = 2.6 + (0.28 - 2.6) * e;
        spin = Math.PI * 2;
      }
      const squash = Math.max(0.12, Math.abs(Math.cos(spin)));
      const size = Math.round((COIN_H || 60) * scale);
      const spr = coinKeyedSprite() || state.deckCoinSprite;
      const glow = typeof softGlowEllipse === 'function'
        ? softGlowEllipse('coin-fly', 220, 220, [
          [0, 'rgba(255, 244, 190, 0.7)'],
          [0.2, 'rgba(255, 214, 96, 0.4)'],
          [0.55, 'rgba(214, 156, 48, 0.14)'],
          [1, 'rgba(214, 156, 48, 0)'],
        ])
        : null;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if (glow) {
        const gw = Math.round(size * (1.15 + squash));
        ctx.drawImage(glow, Math.round(x - gw * 0.5), Math.round(y - gw * 0.5), gw, gw);
      }
      ctx.translate(x, y);
      ctx.scale(squash, 1);
      if (spr && (spr.complete || spr.width > 8)) {
        ctx.imageSmoothingEnabled = false;
        const sw = spr.naturalWidth || spr.width;
        const sh = spr.naturalHeight || spr.height;
        ctx.drawImage(spr, 0, 0, sw, sh, -size * 0.5, -size * 0.5, size, size);
      } else {
        ctx.fillStyle = '#e8b028';
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function isHeadbuttBox(box) {
      return !!box && (box.kind === 'jungle-block' || box.kind === 'desert-block');
    }

    function hitBox(box, p) {
      if (!box || isHeadbuttBox(box) || box.kind === 'cloud' || box.hit) return;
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
        p.vy = 2.4;
        if (box.power) spawnPickup(box);
        pushInput('box');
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
          s.kind !== 'ship-wall' &&
          s.kind !== 'temple-step'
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
      resolveJungleBlockWalls(p, prevX);
    }

    function solidTopY(box) {
      return box.kind === 'cloud' ? cloudBobY(box) : box.y;
    }

    function solidNeighbor(box, side) {
      const by = solidTopY(box);
      for (const o of state.boxes || []) {
        if (!o || o === box) continue;
        if (!isHeadbuttBox(o) && o.kind !== 'cloud') continue;
        if (Math.abs(solidTopY(o) - by) > 12) continue;
        if (side === 'left' && Math.abs(o.x + o.w - box.x) <= 22) return true;
        if (side === 'right' && Math.abs(o.x - (box.x + box.w)) <= 22) return true;
      }
      return false;
    }

    function resolveJungleBlockWalls(p, prevX) {
      const feet = p.y + p.h;
      const head = p.y;
      const prevL = prevX;
      const prevR = prevX + p.w;
      for (const box of state.boxes || []) {
        if (!box || (!isHeadbuttBox(box) && box.kind !== 'cloud')) continue;
        const top = solidTopY(box);
        const bottom = top + box.h;
        // Standing on the top, or meeting the underside: not a side.
        if (feet <= top + 16) continue;
        if (head >= bottom - 12) continue;
        if (p.x + p.w <= box.x || p.x >= box.x + box.w) continue;
        if (prevR <= box.x + 1.5 && !solidNeighbor(box, 'left')) {
          p.x = box.x - p.w;
          p.vx = 0;
          p._blockedH = true;
        } else if (prevL >= box.x + box.w - 1.5 && !solidNeighbor(box, 'right')) {
          p.x = box.x + box.w;
          p.vx = 0;
          p._blockedH = true;
        }
      }
    }

    // One underside hit. Greatest horizontal overlap wins; a tie goes to the
    // block whose center is closer to his. Does not move him sideways.
    function chooseHeadbutt(p, prevY, rects) {
      if (!p || p.vy >= 0 || !rects || !rects.length) return null;
      const center = p.x + p.w * 0.5;
      const headPad = Math.max(28, Math.floor((p.h || STAND_H) * 0.28));
      let best = null;
      for (const r of rects) {
        if (!r) continue;
        const overlap = Math.min(p.x + p.w, r.x + r.w) - Math.max(p.x, r.x);
        if (overlap <= 0) continue;
        const bottom = r.y + r.h;
        // Any rise that reaches the underside, including a step that jumps the thin band.
        const reached = p.y <= bottom + headPad && p.y + p.h > r.y && prevY >= bottom - headPad && prevY > p.y;
        if (!reached) continue;
        const dist = Math.abs(center - (r.x + r.w * 0.5));
        if (
          !best ||
          overlap > best.overlap + 0.25 ||
          (overlap >= best.overlap - 0.25 && dist < best.dist)
        ) {
          best = { r, overlap, dist };
        }
      }
      if (!best) return null;
      p.y = best.r.y + best.r.h;
      p.vy = 2.4 * cityBodyK();
      // A stacked duplicate occupies the same underside. Mark every one of
      // them, and let the one that holds the prize release it.
      for (const r of rects) {
        if (!r) continue;
        const overlap = Math.min(p.x + p.w, r.x + r.w) - Math.max(p.x, r.x);
        if (overlap < best.overlap - 1) continue;
        const bottom = r.y + r.h;
        if (Math.abs(bottom - (best.r.y + best.r.h)) > 6) continue;
        const owner = r.box || r.block;
        if (!owner || owner._bonked) continue;
        owner._bonked = true;
        owner.hit = true;
        owner.lit = true;
        playSfx('headbutt');
        owner.bounce = 8;
        if (r.block) r.block.bump = CITY_HEADBUTT_BUMP;
        if (r.onReward) r.onReward(owner);
      }
      return best.r;
    }

    function bonkJungleBlocks(p, prevY) {
      const rects = [];
      for (const box of state.boxes || []) {
        if (!box || (!isHeadbuttBox(box) && box.kind !== 'cloud')) continue;
        const top = solidTopY(box);
        rects.push({
          x: box.x,
          y: top,
          w: box.w,
          h: box.h,
          box,
          onReward(owner) {
            if (owner.power === 'chocolate') spawnWorldChocolate(owner);
            else if (owner.power === 'token') spawnJungleToken(owner);
            else if (owner.power) spawnPickup(owner);
            pushInput(owner.kind === 'cloud' ? 'cloud' : 'box');
          },
        });
      }
      chooseHeadbutt(p, prevY, rects);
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
          s.kind === 'ship-stern-deck' ||
          s.kind === 'jungle-log' ||
          s.kind === 'cove-nest' ||
          s.kind === 'temple-step'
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
          s.kind === 'ship-stern-deck' ||
          s.kind === 'jungle-log' ||
          s.kind === 'cove-nest';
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
          if (s.kind === 'jungle-log') {
            if (p._logRide !== s) {
              if (s.restY == null) s.restY = s.y;
              s.bobT = 0;
              s.y = s.restY + 3;
              p.y = s.y - p.h;
              p._standSurfaceY = s.y;
            }
            p._logRide = s;
          }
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
      // Cloud tops are solid floors. Down does not drop through them.
      if (p.vy >= 0) {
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
      // Stone headbutt blocks: standable tops, no crouch drop-through.
      if (p.vy >= 0) {
        const feet = p.y + p.h;
        const prevFeet = feet - p.vy * (scale || 1);
        for (const box of state.boxes || []) {
          if (!isHeadbuttBox(box)) continue;
          if (p.x + p.w <= box.x + 1 || p.x >= box.x + box.w - 1) continue;
          const top = box.y;
          const slop = 18 + Math.abs(p.vy) * (scale || 1);
          if (prevFeet <= top + 8 && feet >= top - 2 && feet <= top + slop) {
            p.y = top - p.h;
            p.vy = 0;
            p.onGround = true;
            landed = true;
            p._standSurfaceY = top;
            break;
          }
        }
      }
      return landed;
    }

    function tickFinale(dt) {
      if (state.flagSlide) updateFlagSlide(dt);
      if (state.fireworks) updateFireworks(dt);
      if (state.ender) updateEnder(dt);
    }

    // Ease toward the shared standing rest. The rate comes from the shared damper.
    function applyVerticalCamera(scale, restCam, easePerFrame, speedCap) {
      const dt = state._camDt != null ? state._camDt : (scale == null ? 16.67 : scale * (1000 / 60));
      const tau = state._camTau != null ? state._camTau : easeTau(easePerFrame);
      state._camTau = null;
      state.camsY = dampCamera(state.camsY || 0, restCam, dt, tau);
    }

    // Water keeps the pit camera. The spring, Rockledge, and the slide down keep
    // their set-piece camera. Both ease back to the lock once, over CAM_LOCK_TAU.
    function applyWaterCamera(p, dt) {
      const view = worldViewW();
      let x = p.x - view * 0.35;
      if (x < 0) x = 0;
      const maxX = camMaxX();
      if (x > maxX) x = maxX;
      state.camsX = x;
      applyVerticalCamera(dt / (1000 / 60), jungleV2WaterCamRest(p), 0.08, 5);
      jungleV2KeepOnScreen(p);
    }

    function rockledgeStillGoing(p) {
      if (!p) return false;
      // The slide stand-up is the handoff. Until then the spring, vine, and
      // slide keep this camera. After he is standing, it lets go.
      if (state._postSlideCam) return false;
      if (state._springCam || state._springCamHandoff) return true;
      if (p.climbing || state.ledgeMantle || p.onLedge) return true;
      if (state.attackSlide) return true;
      if (!p.onGround && !p.swimming && !p.wading) return true;
      return false;
    }

    // Set-piece framing only. The spring stays centered. The vine eases the body
    // to 58% down. The slide holds a body band. Nothing else calls this.
    function applyRockledgeCamera(p, dt) {
      if (jungleSpringTracking(p)) {
        jungleSpringTrackStep(p);
        return;
      }
      const viewX = worldViewW();
      if (state._springCamHandoff) jungleSpringHandoffX(p);
      else {
        let x = p.x - viewX * 0.35;
        if (x < 0) x = 0;
        const maxX = camMaxX();
        if (x > maxX) x = maxX;
        state.camsX = x;
      }
      const view = worldViewH();
      let yRest;
      if ((typeof jungleV2ClimbingVine === 'function' && jungleV2ClimbingVine(p)) || state.ledgeMantle) {
        yRest = p.y + p.h * 0.5 - view * 0.58;
        state._camTau = 0.16;
      } else if (p.onLedge || state.attackSlide) {
        const cam = state.camsY || 0;
        const mid = p.y + p.h * 0.5;
        const frac = (mid - cam) / view;
        if (frac < 1 / 3) yRest = mid - view / 3;
        else if (frac > 0.5) yRest = mid - view * 0.5;
        else yRest = cam;
        state._camTau = 0.2;
      } else {
        yRest = p.y + p.h * 0.5 - view * 0.5;
        state._camTau = 0.12;
      }
      applyVerticalCamera(1, yRest, CAM_LERP, 0);
    }

    function applyPlayCamera(p, dt) {
      if (!p || state.desertRoom) return;
      const water = typeof jungleV2WaterCamRest === 'function' && jungleV2WaterCamRest(p) != null;
      if (water) {
        state._waterCamOn = true;
        applyWaterCamera(p, dt);
        return;
      }
      if (state._waterCamOn) {
        state._waterCamOn = false;
        state._camEase = 'lock';
      }
      if (state._rockledgeCam) {
        if (rockledgeStillGoing(p)) {
          applyRockledgeCamera(p, dt);
          return;
        }
        state._rockledgeCam = false;
        state._springCam = false;
        state._springCamHandoff = false;
        state._camEase = 'lock';
      }
      applyLockedCamera(p, dt);
    }

    function updateSkateRide(p, dt) {
      let r = state.skateRide;
      if (!r) r = state.skateRide = { phase: 'coast', frame: 0, t: 0, speed: p.vx || 0, wasPressing: false };
      const left = !!state.keys.left;
      const right = !!state.keys.right;
      const pressing = left !== right;
      const dir = right ? 1 : left ? -1 : 0;
      const frameMs = 75;
      if (r.phase === 'pickup') {
        r.t += dt;
        r.frame = Math.min(5, Math.floor(r.t / frameMs));
        p.vx = 0;
        r.speed = 0;
        if (r.t >= frameMs * 6) {
          r.phase = 'coast';
          r.frame = 0;
          r.t = 0;
        }
        return;
      }
      if (r.phase === 'land') {
        // Kickflip already played. A direction that is still held coasts. It does not push again.
        r.phase = 'coast';
        r.frame = 0;
        r.t = 0;
        r.wasPressing = pressing;
        if (pressing) {
          r.pushDir = dir;
          r.speed = dir * SKATE_SPEED * cityBodyK();
          state.facing = dir > 0 ? 1 : -1;
        }
        p.vx = r.speed || 0;
        return;
      }
      if (r.phase === 'grind') {
        const onBar = !!(p._onGrindBar && typeof grindBarAt === 'function' && grindBarAt(p.x + p.w * 0.5) != null);
        if (!p.onGround && p.vy < 0) {
          r.phase = 'kick';
          r.t = 0;
          r.frame = 0;
          r.airMs = 1020;
          return;
        }
        if (!onBar && p.onGround) {
          r.phase = 'coast';
          r.frame = 0;
          r.t = 0;
          return;
        }
        if (!r.speed) r.speed = p.vx || SKATE_SPEED * cityBodyK();
        if (pressing) r.speed = dir * SKATE_SPEED * cityBodyK();
        p.vx = r.speed;
        r.t += dt;
        r.frame = Math.floor(r.t / 100) % 6;
        return;
      }
      if (!p.onGround) {
        if (r.phase !== 'kick') {
          r.phase = 'kick';
          r.t = 0;
          r.airMs = 1020;
        }
        r.t += dt;
        const u = Math.max(0, Math.min(0.999, r.t / (r.airMs || 1020)));
        r.frame = Math.min(10, Math.floor(u * 11));
        return;
      }
      if (r.phase === 'kick') {
        if (p._onGrindBar && typeof grindBarAt === 'function' && grindBarAt(p.x + p.w * 0.5) != null) {
          r.phase = 'grind';
          r.t = 0;
          r.frame = 0;
          r.speed = r.speed || p.vx || 0;
          return;
        }
        r.phase = 'land';
        r.frame = 11;
        p.vx = r.speed || 0;
        return;
      }
      const full = SKATE_SPEED * cityBodyK();
      const pushFrames = 8;
      const pushMs = frameMs * pushFrames;
      if (pressing) {
        const turned = r.wasPressing && r.pushDir !== dir;
        const fresh = !r.wasPressing || turned;
        if (fresh) {
          r.phase = 'push';
          r.frame = 0;
          r.t = 0;
          r.pushDir = dir;
          r.pushFrom = r.speed || 0;
        }
        r.wasPressing = true;
        if (r.phase === 'push') {
          r.t += dt;
          if (r.t >= pushMs) {
            r.phase = 'coast';
            r.frame = 0;
            r.t = 0;
            r.speed = dir * full;
          } else {
            r.frame = Math.min(pushFrames - 1, Math.floor(r.t / frameMs));
            const u = r.t / pushMs;
            const from = r.pushFrom || 0;
            r.speed = from + (dir * full - from) * u;
          }
        } else {
          r.phase = 'coast';
          r.frame = 0;
          r.speed = dir * full;
        }
        p.vx = r.speed;
        state.facing = dir > 0 ? 1 : -1;
        return;
      }
      r.wasPressing = false;
      r.phase = 'coast';
      r.frame = 0;
      // Full skate speed reaches 0 in 0.2s. Shorter leftovers stop sooner.
      const stopMs = 200;
      const decel = (full * dt) / stopMs;
      const speed = r.speed || 0;
      if (Math.abs(speed) <= decel) r.speed = 0;
      else r.speed = speed - Math.sign(speed) * decel;
      p.vx = r.speed;
      if (r.speed > 0.2) state.facing = 1;
      else if (r.speed < -0.2) state.facing = -1;
    }

    function step(dt) {
      state._camDt = dt;
      state._viewZoom = null;
      if (typeof stepCoinFly === 'function') stepCoinFly(dt);
      // Ending keeps moving even if a later return pauses the rest of the step.
      if (state.flagSlide || state.fireworks || state.ender) tickFinale(dt);
      updateGameAudio(dt);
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
      state._stepDt = dt;
      if (JUNGLE_V2) ensureCoveArt();
      if (state.desertRoom) {
        if (state.death) {
          clearKeys();
          updatePlayerDeath(dt, scale);
          updateHud();
          return;
        }
        desertTempleStep(dt, scale);
        if (!state.doorPhase && levelLeftMs() <= 0) loseTry('timeout');
        return;
      }
      desertTempleWatchDoor(state.player);
      if (state.desertRoom) {
        desertTempleStep(dt, scale);
        if (!state.doorPhase && levelLeftMs() <= 0) loseTry('timeout');
        return;
      }

      // Player death: bounce, flip, fall; freeze enemies and input
      if (state.death) {
        clearKeys();
        updatePlayerDeath(dt, scale);
        updateHud();
        return;
      }

      if (!state.doorPhase && levelLeftMs() <= 0) {
        loseTry('timeout');
        return;
      }
      updateHud();
      state.animT += dt;

      const p = state.player;
      if (!p) return;
      const g = state.groundY;

      if (state.bikePoof) {
        state.bikePoof.t += dt;
        if (state.bikePoof.t >= state.bikePoof.dur) state.bikePoof = null;
      }
      if (state.enteredJungle) enforceNoJungleBike();
      enforceNoCityPanther();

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
        if (!m.keepHold) {
          state.keys.left = false;
          state.keys.right = false;
        }
        if (!state.debugFreezePlayer && !state.debugMountHold && m.t >= m.dur) {
          if (m.dir > 0) {
            const kind = m.kind === 'panther' ? 'panther' : 'bike';
            state.power = kind;
            state.pendingBike = false;
            state.pendingPanther = false;
            if (!state.usedPowers.includes(kind)) state.usedPowers.push(kind);
            pushInput('power_' + kind);
            updateHud();
          } else if (m.leaveBike) {
            state.power = null;
            state.pendingBike = false;
            p.h = STAND_H;
            const surf = m.surfaceY != null ? m.surfaceY : g;
            p.y = surf - p.h;
            p._standSurfaceY = surf;
            p.onGround = true;
            p.vx = 0;
            p.vy = 0;
            if (!m.keepHold) {
              clearKeys();
              state.holdMoveSince = 0;
            }
            state.oasisParked = {
              x: p.x + p.w * 0.5,
              y: surf - 70,
              w: 130,
              h: 70,
              phase: 'sit',
              stay: true,
              fadeStart: Date.now(),
              fadeMs: 1000,
            };
          } else if (m.junglePoof || m.cityDrop) {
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
            state.pendingPanther = false;
            p.h = STAND_H;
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
        applyLockedCamera(p, dt);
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
      // B, same as the on-screen action button. The oasis dirt bike gets off
      // with Down at any speed while its wheels are on the ground, so this
      // does too, including while he is still moving. Not in the air. One
      // press does not get him straight back on.
      const pantherB = !!state.keys.action && !state._pantherBWas;
      state._pantherBWas = !!state.keys.action;
      // One press mounts a ride he is already touching. Contact and landing do not.
      state._ridePress = pantherB;
      if (state.power === 'panther' && !state.mount && pantherB && (p.onGround || p.swimming)) {
        beginPantherDismount();
        return;
      }
      if (state.power === 'panther' && !state.mount && pantherAtSpringOrVine(p)) {
        beginPantherDismount();
        return;
      }

      // Screenshot / debug poses: keep mid-stride facing + legs without physics drift
      if (state.debugFreezePlayer) {
        if (typeof rebindGroundPatrols === 'function') rebindGroundPatrols();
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
      if (JUNGLE_V2 && state.ledgeMantle) {
        jungleLedgeStepMantle(p, dt);
        didClimb = true;
      } else if (onClimb && !state.power && !(p.onLedge && onClimb.kind === 'vine')) {
        const bot = onClimb.bottomY != null ? onClimb.bottomY : g;
        const top = onClimb.topY != null ? onClimb.topY : onClimb.y;
        const atFoot = p.onGround && p.y + p.h >= bot - 10;
        const canStart = state.keys.up && (atFoot || p.y + p.h < bot - 4);
        if (p.climbing || canStart) {
          didClimb = true;
          const startClimb = !p.climbing && state.keys.up;
          if (startClimb) state.jumpAnim = null;
          const movingClimb = !!(state.keys.up || state.keys.down);
          p.climbing = true;
          p.ducking = false;
          p.h = STAND_H;
          p.vx = 0;
          const cx = onClimb.baseX != null ? onClimb.baseX : onClimb.x;
          p.x = cx + (onClimb.w - p.w) * 0.5;
          if (startClimb && atFoot) p.y = bot - p.h - 2;
          const climbStep = 2.6 * scale;
          let climbed = 0;
          if (state.keys.up) climbed = -climbStep;
          else if (state.keys.down) climbed = climbStep;
          p.y += climbed;
          p.vy = 0;
          if (onClimb.kind === 'vine') {
            if (climbed !== 0) state._vineClimbPx = (state._vineClimbPx || 0) + Math.abs(climbed);
          } else if (movingClimb) state.climbAnimT = (state.climbAnimT || 0) + 16.67 * scale;
          if (p.y + p.h >= bot - 2 && !state.keys.up) {
            p.y = bot - p.h;
            p.climbing = false;
            p.onGround = true;
            p._standSurfaceY = bot;
            p._shipDeck = false;
            state.jumpAnim = null;
          } else if (p.y <= top - 2 && state.keys.up) {
            if (JUNGLE_V2 && onClimb.kind === 'vine') {
              jungleLedgeBeginMantle(p);
            } else {
              p.y = top - p.h;
              p.climbing = false;
              p.onGround = true;
              p._shipDeck = onClimb.kind === 'ship-ladder';
              p._standSurfaceY = top;
              state.jumpAnim = null;
              if (onClimb.exitX != null) p.x = onClimb.exitX;
            }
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
        applyCityBody(p);
        let wasGrounded = p.onGround;
        let jungleSwam = false;
        if (JUNGLE_V2) {
          jungleV2SyncWater(p);
          if (p.swimming) {
            wasGrounded = p.onGround;
            jungleV2IntegrateSwim(p, dt, scale);
            jungleSwam = true;
          }
        }
        if (JUNGLE_V2 && stepWaterExit(p, dt)) {
          // Climbing onto the bank. No teleport.
        } else if (JUNGLE_V2 && jungleLedgeCoast(p, dt, scale)) {
          // The rock run-out owns this frame: slow, then stand, feet on the cliff.
        } else if (JUNGLE_V2 && (stepWaterEntry(p, dt) || startDiveIfReady(p))) {
          // Dive hold stays on the bank. The launch frame leaves the rest to gravity.
        } else if (!jungleSwam && oasisOwns(p)) oasisIntegrate(p, dt);
        else if (!jungleSwam) {
        const spd = speedNow() * (p.wading && state.power !== 'panther' ? 0.6 : 1);
        if (state.flagSlide || (state.doorPhase && state.doorPhase !== 'prompt')) {
          p.vx = 0;
          p.vy = 0;
        } else {
          if (state.power === 'bike' && !state.mount) p.vx = rollBikeSpeed(p.vx, BIKE_SPEED, scale, !p.onGround);
          else p.vx = state.keys.left ? -spd : state.keys.right ? spd : 0;
          if (JUNGLE_V2) jungleLedgeSlide(p, scale);
        }
        if (p.vx > 0) state.facing = 1;
        if (p.vx < 0) state.facing = -1;
        wasGrounded = p.onGround;
        if (p.onGround) state.lastGroundedAt = Date.now();
        if (JUNGLE_V2) jungleV2TickSpring(dt);

        // Instant jump on press (same frame): coyote + buffer, foot and bike.
        // On the yellow skate ramp a press before the lip waits, then fires there.
        const skateHold =
          state.power === 'skate' &&
          p.onGround &&
          cityBoardTilt(p) != null &&
          !citySkateNearLip(p);
        if (skateHold && state.keys.jump) state.jumpBufferUntil = Date.now() + 120;
        const wantJump = !skateHold && (state.keys.jump || hasJumpBuffer());
        const canJumpNow =
          (p.onGround || canCoyoteJump()) &&
          !state.jumpLatch &&
          !(state.jumpAnim && state.jumpAnim.landedT == null && state.jumpAnim.launched);
        let floorKick = false;
        if (wantJump && p.wading && state.power !== 'panther' && !state.jumpLatch) {
          floorKick = true;
          p.wading = false;
          p.swimming = true;
          p.onGround = false;
          p._waterJumpHeld = false;
          state.jumpLatch = true;
          state.jumpAnim = null;
          jungleV2IntegrateSwim(p, dt, scale);
        } else if (wantJump && canJumpNow) {
          if (p._standSurfaceY == null || !Number.isFinite(p._standSurfaceY)) {
            p._standSurfaceY = p.y + p.h;
          }
          p.vy = JUNGLE_V2 ? jungleV2JumpVy(p) : jumpNow();
          p.onGround = false;
          if (p.onLedge) {
            p.onLedge = false;
            p._slideV = 0;
            finishAttackSlide(false);
          }
          state.jumpLatch = true;
          state.jumpBufferUntil = 0;
          state.lastGroundedAt = 0; // consume coyote  -  no mid-air double jump
          state.walkStopT = 0;
          if (!state.power) {
            // Start at takeoff/airborne frame  -  no ground crouch delay
            state.jumpAnim = { t: 0, landedT: null, started: true, frame: 4, launched: true };
            playSfx('jump');
            pushInput('jump');
          } else {
            state.jumpAnim = null; // bike/skate: seated / board air draw
            if (state.power === 'skate') {
              playSfx('skate-jump');
              state._skateJumped = true;
              state._skateAir = false;
            }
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
        if (state.power === 'skate') updateSkateRide(p, dt);
        else state.skateRide = null;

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

        if (!floorKick) {
          if (state._ledgeSettle > 0) p.vy = 0;
          else p.vy += GRAV * scale * cityBodyK();
          // Axis-separated: X + walls, then Y + landings (no side-push jitter)
          const prevX = p.x;
          const prevY = p.y;
          if (state.citySlide) {
            p.vx = 0;
            p.vy = 0;
          }
          stepCityVan(dt, scale);
          if (typeof blockBacktrack === 'function') blockBacktrack(p);
          state._backtrackCamX = state.camsX;
          state._backtrackFreeze = !!state._backtrackHold;
          p.x += p.vx * scale;
          if (p.x < 0) p.x = 0;
          resolveWallsX(p, prevX);
          resolveCityWalls(p, prevX);
          if (JUNGLE_V2) jungleV2ResolveWalls(p, prevX);
          p.y += p.vy * scale;
          bonkJungleBlocks(p, prevY);
          const vyBeforeLand = p.vy;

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
          if (!landed && state.cityOrigin && p.x + p.w * 0.5 >= state.cityOrigin - 8) {
            landed = resolveCityLand(p, prevY);
          }
          if (!landed && jungleV2Claims(p)) {
            if (jungleLedgeResolve(p, prevY)) landed = true;
            else if (jungleV2TryLand(p, prevY)) landed = true;
            else p.onGround = false;
          } else if (!landed) {
            if (p.y + p.h >= g) {
              p.y = g - p.h;
              p.vy = 0;
              p.onGround = true;
              p._standSurfaceY = g;
            } else p.onGround = false;
          }
          if (JUNGLE_V2 && jungleV2StickSpring(p)) landed = true;
          if (state.power === 'skate') updateSkateTilt(p, dt);
          if (state._skateJumped && !p.onGround) state._skateAir = true;
          if (state._skateJumped && state._skateAir && p.onGround) {
            playSfx('skate-land');
            state._skateJumped = false;
            state._skateAir = false;
          }
          // Stomp checks run after landing resolves vy to 0; keep approach vy for one frame.
          if (vyBeforeLand > 0.2) p._stompVy = vyBeforeLand;
          else if (p.vy > 0.2) p._stompVy = p.vy;
          else if (!p.onGround) p._stompVy = 0;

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

      if (JUNGLE_V2) jungleV2TickLogs(dt);
      if (p.wading && state.power !== 'panther' && JUNGLE_V2) {
        const lx = p.x + p.w * 0.5 - (state.jungleOrigin || 0);
        const h = jungleV2FloorH(lx);
        const floorY = h == null ? state.groundY : state.groundY - h;
        if (p.y + p.h < floorY - 8) {
          p.wading = false;
          p.swimming = true;
          p.onGround = false;
          if (p.vy < 0.4) p.vy = 0.4;
        }
      }
      if (typeof holdTempleStop === 'function') holdTempleStop(p);
      if (!state.cityOrigin && !state.fireworks && state.cityCut && p.x + p.w > state.cityCut - 4) {
        p.x = state.cityCut - 4 - p.w;
        p.vx = 0;
      }
      if (typeof blockBacktrack === 'function') blockBacktrack(p);
      state._camDt = dt;
      applyPlayCamera(p, dt);
      if (state._backtrackFreeze && state._backtrackCamX != null) state.camsX = state._backtrackCamX;
      if (JUNGLE_V2) tickAttackSlide(dt);

      state.boxes.forEach((box) => {
        if (box.bounce > 0) box.bounce -= 1;
        hitBox(box, p);
      });

      state.pickups.forEach((pk) => {
        pk.life = (pk.life || 0) + dt;
        if (pk.phase === 'rise') {
          pk.riseT = (pk.riseT || 0) + dt;
          const u = Math.max(0, Math.min(1, pk.riseT / 480));
          const e = u * u * (3 - 2 * u);
          pk.y = pk.blockTop - pk.h * e;
          pk.vy = 0;
          pk.grounded = false;
          if (u >= 1) {
            pk.phase = 'row';
            pk.y = pk.blockTop - pk.h;
          }
          return;
        }
        if (pk.phase === 'row') {
          const nx = pk.x + pk.vx * scale;
          const top = headbuttRowTopAt(pk.rowId, nx, pk.w);
          pk.grounded = false;
          pk.vy = 0;
          if (top == null) {
            pk.phase = 'fall';
            pk.x = nx;
          } else {
            pk.x = nx;
            pk.y = top - pk.h;
          }
          return;
        }
        if (pk.phase === 'fall') {
          pk.vy += GRAV * 0.55 * scale;
          const nx = pk.x + pk.vx * scale;
          const wall = pickupHitsWall(pk, nx);
          pk.x = wall == null ? nx : wall;
          if (wall != null) pk.vx = 0;
          pk.y += pk.vy * scale;
          const surface = pickupLandSurface(pk, scale, g);
          if (surface != null) {
            pk.y = surface - pk.h;
            pk.vy = 0;
            pk.grounded = true;
            pk.surfaceY = surface;
            pk.phase = 'ground';
          }
          return;
        }
        if (pk.phase === 'ground') {
          const nx = pk.x + pk.vx * scale;
          const wall = pickupHitsWall(pk, nx);
          if (wall != null) {
            pk.x = wall;
            pk.vx = 0;
          } else pk.x = nx;
          const surface = pickupGroundAt(pk);
          if (surface > (pk.surfaceY == null ? g : pk.surfaceY) + 4) {
            pk.phase = 'fall';
            pk.grounded = false;
            pk.y = (pk.surfaceY == null ? g : pk.surfaceY) - pk.h;
            return;
          }
          pk.surfaceY = surface;
          pk.y = surface - pk.h;
          pk.grounded = true;
          pk.vy = 0;
          return;
        }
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
          const nx = pk.x + pk.vx * scale;
          const wall = pickupHitsWall(pk, nx);
          if (wall != null) {
            pk.x = wall;
            pk.vx = 0;
            pk.slide = 0;
          } else pk.x = nx;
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
          if (pk.phase && pk.phase !== 'ground') continue;
          if (!pk.grounded) continue;
          if (state.enteredJungle) {
            state.pickups.splice(i, 1);
            continue;
          }
          if (state.mount || state.power === 'bike' || state.power === 'panther') continue;
          // Never remount while climbing, or the same-frame ladder UP park.
          if (p.climbing) continue;
          if (pk.parkedAtLadder && state.keys.up) continue;
          if (!state._ridePress) continue;
          beginBikeMount(pk);
          if (!state.usedPowers.includes('bike')) state.usedPowers.push('bike');
          p.ducking = false;
          p.h = STAND_H;
          updateHud();
          continue;
        }
        if (pk.power === 'panther') {
          if (pk.phase && pk.phase !== 'ground') continue;
          if (!pk.grounded) continue;
          if (state.cityOrigin && pk.x + (pk.w || 0) > state.cityOrigin - 8) {
            state.pickups.splice(i, 1);
            continue;
          }
          if (state.mount || state.power === 'panther' || state.power === 'bike') continue;
          if (p.climbing) continue;
          if (!state._ridePress) continue;
          beginPantherMount(pk);
          if (!state.usedPowers.includes('panther')) state.usedPowers.push('panther');
          p.ducking = false;
          p.h = STAND_H;
          updateHud();
          continue;
        }
        if ((pk.power === 'skate' || pk.power === 'bike' || pk.power === 'panther') && !state._ridePress) continue;
        state.power = pk.power;
        pk.glow = false;
        if (!state.usedPowers.includes(pk.power)) state.usedPowers.push(pk.power);
        state.pickups.splice(i, 1);
        p.ducking = false;
        p.h = STAND_H;
        applyCityBody(p);
        pushInput('power_' + pk.power);
        updateHud();
      }

      // Temple, sea, and the sewer coin. 5% each, 15% for all three.
      function takeTokenCoin(c) {
        if (!c || c.collected || p.climbing) return;
        if (p.x + p.w <= c.x || p.x >= c.x + c.w || p.y + p.h <= c.y || p.y >= c.y + c.h) return;
        c.collected = true;
        if (c.jungle || c.city) {
          if (c.jungle) state.jungleTokenGot = true;
          if (c.city) state.cityTokenGot = true;
          return;
        }
        if (!(c.cove || c.sewer)) {
          state.tokenGot = true;
          return;
        }
        if (c.cove) state.coveTokenGot = true;
        else state.sewerTokenGot = true;
        state.percentOff = Math.min(15, ((state.tokensGot | 0) + 1) * 5);
        state.pickupGlowUntil = Date.now() + PICKUP_GLOW_MS;
        pushInput('token_coin');
        beginCoinCollect(c);
      }
      takeTokenCoin(state.deckCoin);
      if (typeof stepJungleTokenCoin === 'function') stepJungleTokenCoin(dt);
      takeTokenCoin(state.jungleBlockCoin);
      takeTokenCoin(state.sewerBlockCoin);
      takeTokenCoin(state.coveCoin);
      takeTokenCoin(state.cityStreetCoin);

      // Dust while riding (same for navy + white)
      if (state.power === 'bike' && !state.mount) {
        const movingBike =
          Math.abs(p.vx) > 0.4 || !!(state.keys.left || state.keys.right) || !!state.debugSpray;
        updateBikeDust(dt, movingBike && p.onGround);
      } else if (state.bikeDust && state.bikeDust.phase !== 'off' && state.power !== 'bike') {
        state.bikeDust = { phase: 'off', t: 0, frame: 0 };
      }

      // Scorpions: full-span patrol; stomp kills (flip + fall); side touch hurts
      if (typeof rebindGroundPatrols === 'function') rebindGroundPatrols();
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
        ch.x += ch.vx * scale * jungleCheetahPace();
        ch.walkT = (ch.walkT || 0) + dt * 0.016;
        if (ch.x <= ch.left) {
          ch.x = ch.left;
          ch.vx = Math.abs(ch.vx);
        } else if (ch.x + ch.w >= ch.right) {
          ch.x = ch.right - ch.w;
          ch.vx = -Math.abs(ch.vx);
        }
        if (JUNGLE_V2 && ch.v2 && typeof enemySpritePads === 'function') {
          const pads = enemySpritePads(ch);
          const lead = ch.vx >= 0 ? ch.x + ch.w + pads.padR : ch.x - pads.padL;
          const fh = jungleV2FloorH(lead - (state.jungleOrigin || 0));
          if (fh != null && Math.abs(fh - (ch.floorH || 0)) > 8) {
            if (ch.vx >= 0) {
              ch.vx = -Math.abs(ch.vx);
              ch.x = Math.min(ch.x, ch.right - ch.w);
            } else {
              ch.vx = Math.abs(ch.vx);
              ch.x = Math.max(ch.x, ch.left);
            }
          }
        }
        ch.y = (ch.surfaceY != null ? ch.surfaceY : state.groundY) - ch.h;
        noteCheetahHeard(ch);
      }
      stepCityPatrol(dt, scale);
      stepCityHeadbutt(dt);
      stepCitySkateboards(dt, scale);
      stepCityChocolate(dt);
      expireChocolate();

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
          if (takeChocolateHit()) {
            p.vy = -6;
          } else if (state.power) {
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
        if (ENEMIES_PAUSED) break;
        if (sc.dead || invuln || p.climbing) continue;
        if (attackSlideHits(p, sc)) {
          defeatBySlide(sc);
          continue;
        }
        if (!aabb(p, sc)) continue;
        // Stomp from above: bounce, flip, fall off screen (same hitbox for every scorpion)
        const feet = p.y + p.h;
        const stompCap = sc.y + Math.max(16, Math.floor(sc.h * 0.52));
        const descending = p.vy > 0 || (p._stompVy != null && p._stompVy > 0.2);
        if (descending && feet <= stompCap + 10) {
          p.vy = JUMP * 0.62;
          p._stompVy = 0;
          sc.dead = true;
          sc.vy = -3.2;
          sc.vx = 0;
          sc.flip = 0;
          pushInput('stomp');
          playSfx('stomp');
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
        if (takeChocolateHit()) {
          p.vy = -7;
          continue;
        }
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
      // bike and panther are a lifesaver. The panther's body is wider than his
      // standing box and centered on him, so a landing uses that box.
      for (const ch of state.cheetahs || []) {
        if (ENEMIES_PAUSED) break;
        if (ch.dead || invuln || p.climbing) continue;
        if (attackSlideHits(p, ch)) {
          defeatBySlide(ch);
          continue;
        }
        const onPanther = state.power === 'panther';
        const stompBox = onPanther ? pantherStompBox(p) : p;
        const stompZone = Math.max(14, Math.floor(ch.h * 0.45));
        const descending = onPanther
          ? p.vy > 0 || (p._stompVy != null && p._stompVy > 0.2)
          : p.vy > 0;
        if (descending && stompBox.y + stompBox.h <= ch.y + stompZone && aabb(stompBox, ch)) {
          p.vy = JUMP * 0.62;
          p._stompVy = 0;
          ch.dead = true;
          ch.vy = -3.2;
          ch.vx = 0;
          ch.flip = 0;
          pushInput('stomp');
          playSfx('stomp');
          continue;
        }
        if (!aabb(p, ch)) continue;
        const chSurface = ch.surfaceY != null ? ch.surfaceY : ch.y + ch.h;
        const pSurface = p.onGround
          ? p.y + p.h
          : p._mesaSurface != null
            ? p._mesaSurface
            : p.y + p.h;
        if (Math.abs(pSurface - chSurface) > 14) continue;
        if (takeChocolateHit()) {
          p.vy = -7;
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
          loseTry('cheetah');
          return;
        }
      }

      // Frogs: landing on top kills them with the same bounce as a cheetah.
      // A side touch still hurts. Hop speed and placement stay as they are.
      for (const fr of state.frogs || []) {
        if (ENEMIES_PAUSED) break;
        if (fr.dead || invuln || p.climbing) continue;
        if (attackSlideHits(p, fr)) {
          defeatBySlide(fr);
          continue;
        }
        if (!aabb(p, fr)) continue;
        const stompZone = Math.max(14, Math.floor(fr.h * 0.45));
        if (p.vy > 0 && p.y + p.h <= fr.y + stompZone) {
          p.vy = JUMP * 0.62;
          fr.dead = true;
          fr.vy = -3.2;
          fr.vx = 0;
          fr.flip = 0;
          pushInput('stomp');
          playSfx('stomp');
          continue;
        }
        if (takeChocolateHit()) {
          p.vy = -7;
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

      touchCityEnemies(p, invuln);
      if (JUNGLE_V2 && jungleV2TouchHazards(p, invuln, scale)) return;

      for (const o of state.overheads) {
        if (o.solidTop) continue;
        if (invuln || p.climbing) continue;
        if (aabb(p, o)) {
          if (takeChocolateHit()) continue;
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
      maybeEnterCity();
      if (cityCameraActive()) state.camsX = clampCityCamX(state.camsX || 0);

      if (tryCityDoor(p, dt)) return;

      if (
        !state.cityOrigin &&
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
      {
        const inCity = !!(state.cityOrigin && p.x + p.w * 0.5 >= state.cityOrigin);
        let fatalFall = p.y > state.groundY + 220;
        if (JUNGLE_V2) {
          const px = p.x + p.w * 0.5;
          const pit = JUNGLE_V2_LAYOUT.water;
          const o = state.jungleOrigin || 0;
          const inWaterPit = px >= o + pit.x0 && px <= o + pit.x1;
          const onCliff = px >= o + 8480 && px <= o + 14000;
          if (inWaterPit || p.swimming || onCliff) fatalFall = false;
        }
        if (!inCity && fatalFall) loseTry('fall');
      }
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
      const vw = worldViewW();
      const vh = worldViewH();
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
      const x = Math.round(dx);
      const y = Math.round(dy);
      const w = Math.round(dw);
      const h = Math.round(dh);
      // Mirror about the sprite's own centre. Negative width is not used:
      // the box stays on the same whole pixels either way.
      if (flipX) {
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, fw, fh, 0, 0, w, h);
      } else ctx.drawImage(img, sx, sy, fw, fh, x, y, w, h);
      ctx.restore();
      return true;
    }

    function drawCheetah(ch) {
      const sc = ch.scale || 1;
      const drawW = Math.round(CHEETAH_DRAW_W * sc);
      const drawH = Math.round(CHEETAH_DRAW_H * sc);
      if (isOffScreen(ch.x - 40, ch.y - 20, drawW + 40, drawH + 20)) return;
      const ground = ch.dead
        ? ch.y + ch.h
        : ch.surfaceY != null
          ? ch.surfaceY
          : ch.y + ch.h;
      const sx = ch.x - state.camsX + ch.w * 0.5 - drawW * 0.5;
      const drawY = Math.round(ground - drawH);
      const facing = ch.vx >= 0 ? 1 : -1;
      ch.drawFacing = facing;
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
      fr.drawFacing = facing;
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
      // cc-ps1-scorpion faces right: the raised tail is on the left, the claws on the right.
      // Mirror on whole pixels when he walks left. Size stays the native draw box.
      const facing = sc.dead ? 1 : sc.vx >= 0 ? 1 : -1;
      sc.drawFacing = facing;
      const walkFrame = Math.floor(sc.walkT || 0) % 4;
      const bob = sc.dead ? 0 : walkFrame === 1 || walkFrame === 3 ? 2 : 1;
      const drawX = Math.round(sx - ox);
      const drawY = Math.round(sc.y - oy + bob);
      const dw = Math.round(drawW);
      const dh = Math.round(drawH);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (img && img.complete && img.naturalWidth > 0) {
        if (facing < 0) {
          ctx.translate(drawX + dw, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0, dw, dh);
        } else {
          ctx.drawImage(img, drawX, drawY, dw, dh);
        }
      } else {
        // Fallback block while the sprite loads
        ctx.fillStyle = '#c45a18';
        ctx.fillRect(sx, sc.y, sc.w, sc.h);
      }
      ctx.restore();
    }

    // How far the drawn sprite hangs past the hit box, and how tall it is
    // above the feet. These sheets are drawn facing right.
    function enemySpritePads(e) {
      if (e.kind === 'cheetah') {
        const sc = e.scale || 1;
        const drawW = Math.round(CHEETAH_DRAW_W * sc);
        const drawH = Math.round(CHEETAH_DRAW_H * sc);
        const pad = Math.max(0, Math.round((drawW - e.w) / 2));
        return { padL: pad, padR: pad, rise: Math.max(e.h, drawH) };
      }
      if (e.kind === 'frog') {
        const pad = Math.max(0, Math.round((FROG_DRAW_W - e.w) / 2));
        return { padL: pad, padR: pad, rise: Math.max(e.h, FROG_DRAW_H) };
      }
      const ox = e.ox != null ? e.ox : SCORPION_OX;
      const drawW = e.drawW || SCORPION_DRAW_W;
      const oy = e.oy != null ? e.oy : SCORPION_OY;
      return {
        padL: ox,
        padR: Math.max(0, drawW - ox - e.w),
        rise: e.h + oy,
      };
    }

    // Safety blocks, raised steps, chests, heads, and terrain the sprite would
    // walk through. The floor under the feet is not a wall. A higher floor is
    // a wall in both directions, including the cliff lip that hangs onto this
    // floor. The open edge of the floor he is standing on is a ledge.
    function patrolBlockersFor(feet, rise) {
      const top = feet - rise;
      const rects = [];
      const add = (x, y, w, h) => {
        if (x == null || w == null || h == null || w <= 0 || h <= 0) return;
        if (y >= feet - 6) return;
        if (y + h <= top + 4) return;
        rects.push({ x: x, r: x + w });
      };
      for (const s of state.solids || []) {
        if (!s || s.oneWay) continue;
        if (s.kind === 'jungle-log' || s.kind === 'vine' || s.kind === 'cove-nest') continue;
        add(s.x, s.y, s.w, s.h);
      }
      for (const b of state.boxes || []) {
        if (!b || b.kind === 'cloud') continue;
        add(b.x, b.y, b.w, b.h);
      }
      if (state.doorPillar) {
        const d = state.doorPillar;
        add(d.x, d.y, d.w, d.h);
      }
      if (typeof jungleV2Segments === 'function' && typeof JUNGLE_V2 !== 'undefined' && JUNGLE_V2) {
        const origin = state.jungleOrigin || 0;
        const g = state.groundY;
        const rows = jungleV2Segments();
        const standing = [];
        for (let i = 0; i < rows.length; i++) {
          const s = rows[i];
          const floorY = g - s[2];
          if (Math.abs(floorY - feet) <= 10) standing.push(i);
          if (!(floorY < feet - 10)) continue;
          const prev = i > 0 ? rows[i - 1] : null;
          const next = i + 1 < rows.length ? rows[i + 1] : null;
          // Tall cliffs draw a 28px edge onto the lower floor. Shorter faces
          // draw about 8px past the step.
          const lip = s[2] >= 400 ? 28 : 8;
          let x0 = origin + s[0];
          let x1 = origin + s[1];
          if (!prev || prev[2] < s[2] - 4) x0 -= lip;
          if (!next || next[2] < s[2] - 4) x1 += lip;
          rects.push({ x: x0, r: x1 });
        }
        for (let n = 0; n < standing.length; n++) {
          const i = standing[n];
          const s = rows[i];
          const prev = i > 0 ? rows[i - 1] : null;
          const next = i + 1 < rows.length ? rows[i + 1] : null;
          if (!prev || prev[1] < s[0] - 1 || prev[2] < s[2] - 4) {
            rects.push({ x: origin + s[0] - 2, r: origin + s[0] });
          }
          if (!next || next[0] > s[1] + 1 || next[2] < s[2] - 4) {
            rects.push({ x: origin + s[1], r: origin + s[1] + 2 });
          }
        }
      }
      return rects;
    }

    function fitPatrol(homeL, homeR, mid, rects, padL, padR) {
      const gap = 4;
      let left = homeL;
      let right = homeR;
      for (const b of rects) {
        if (b.r <= mid) left = Math.max(left, b.r + padL + gap);
        else if (b.x >= mid) right = Math.min(right, b.x - padR - gap);
        else if (mid - b.x < b.r - mid) right = Math.min(right, b.x - padR - gap);
        else left = Math.max(left, b.r + padL + gap);
      }
      if (!(right > left + 8)) return { left: homeL, right: homeR };
      return { left: left, right: right };
    }

    // Shrink every ground patrol so the drawn sprite stops before a block.
    // The authored span is kept and refit, so a block in the middle cuts the
    // side the enemy is actually on.
    function rebindGroundPatrols() {
      const fitOne = (e, feet) => {
        if (!e || e.dead) return;
        if (e._homeL == null) {
          e._homeL = e.left;
          e._homeR = e.right;
        }
        const pads = enemySpritePads(e);
        const mid = e.x + e.w * 0.5;
        const fit = fitPatrol(e._homeL, e._homeR, mid, patrolBlockersFor(feet, pads.rise), pads.padL, pads.padR);
        e.left = fit.left;
        e.right = fit.right;
        if (e.x < e.left) e.x = e.left;
        if (e.x + e.w > e.right) e.x = e.right - e.w;
      };
      for (const sc of state.scorpions || []) {
        const feet = sc.surfaceY != null ? sc.surfaceY : sc.y + sc.h;
        fitOne(sc, feet);
      }
      for (const ch of state.cheetahs || []) {
        const feet = ch.surfaceY != null ? ch.surfaceY : ch.y + ch.h;
        fitOne(ch, feet);
      }
      for (const fr of state.frogs || []) {
        const feet = fr.surfaceY != null ? fr.surfaceY : (fr.baseY || fr.y) + fr.h;
        fitOne(fr, feet);
      }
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

    function drawStoneBlock(box, pack) {
      const img = pack ? (box.hit || box.lit ? pack.lit : pack.unlit) : null;
      const lift = box.bounce > 0 ? box.bounce * 0.5 : 0;
      const ih = img && img.naturalHeight ? img.naturalHeight : box.h;
      const iw = img && img.naturalWidth ? img.naturalWidth : box.w;
      const x = box.x + box.w * 0.5 - iw * 0.5 - state.camsX;
      const y = box.y + box.h - ih - lift;
      if (isOffScreen(box.x, box.y - lift, Math.max(box.w, iw), ih)) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, Math.round(x), Math.round(y), iw, ih);
      } else {
        ctx.fillStyle = box.hit ? '#8a8a78' : '#5c5c4e';
        ctx.fillRect(Math.round(box.x - state.camsX), Math.round(box.y - lift), box.w, box.h);
      }
      ctx.restore();
    }

    function drawJungleBlock(box) {
      drawStoneBlock(box, state.jungleBlocks && state.jungleBlocks[box.design]);
    }

    function drawDesertBlock(box) {
      drawStoneBlock(box, state.desertBlocks && state.desertBlocks[box.design]);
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

    /** Decorative mid-layer cacti: parallax between BG and main ground, no collision. */
    function drawMidgroundCacti() {
      const list = state.midgroundCacti;
      if (!list || !list.length || state.levelIndex !== 0) return;
      const img = state.cactusMidSprite;
      const groundTop = Math.round(state.groundY);
      const scroll = state.camsX * DESERT_MID_PARALLAX;
      const w = worldViewW();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
      for (const mc of list) {
        const sx = mc.x - scroll;
        if (sx + mc.w < -48 || sx > w + 48) continue;
        const y = groundTop - mc.h;
        if (drawPropSprite(img, sx, y, mc.w, mc.h)) continue;
        ctx.fillStyle = '#3a6a3a';
        ctx.fillRect(Math.round(sx), y, mc.w, mc.h);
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

    // Draw in device pixels so a fractional zoom cannot open a seam between copies.
    // overlapX adds one device pixel past the right edge, where the next tile begins.
    function blitDevice(target, img, sx, sy, sw, sh, dx, dy, dw, dh, overlapX) {
      const c = target || ctx;
      let m = null;
      try {
        m = c.getTransform();
      } catch (e) {
        m = null;
      }
      if (!m || typeof m.transformPoint !== 'function' || typeof DOMPoint === 'undefined') {
        c.imageSmoothingEnabled = false;
        c.drawImage(img, sx, sy, sw, sh, dx, dy, dw + (overlapX ? 1 : 0), dh);
        return;
      }
      const p0 = m.transformPoint(new DOMPoint(dx, dy));
      const p1 = m.transformPoint(new DOMPoint(dx + dw, dy + dh));
      const x0 = Math.round(p0.x);
      const x1 = Math.round(p1.x) + (overlapX ? 1 : 0);
      const y0 = Math.round(p0.y);
      const y1 = Math.round(p1.y);
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.imageSmoothingEnabled = false;
      c.drawImage(img, sx, sy, sw, sh, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
      c.restore();
    }

    // One plate copy, snapped to device pixels, with a 1px overlap so a
    // fractional zoom cannot open a light line between tiles.
    function blitSeamless(img, sx, sy, sw, sh, dx, dy, dw, dh, flip) {
      const m = ctx.getTransform();
      let x0;
      let y0;
      let rw;
      let rh;
      if (m && typeof m.transformPoint === 'function' && typeof DOMPoint !== 'undefined') {
        const p0 = m.transformPoint(new DOMPoint(dx, dy));
        const p1 = m.transformPoint(new DOMPoint(dx + dw, dy + dh));
        x0 = Math.round(Math.min(p0.x, p1.x));
        const x1 = Math.round(Math.max(p0.x, p1.x)) + 1;
        y0 = Math.round(Math.min(p0.y, p1.y));
        const y1 = Math.round(Math.max(p0.y, p1.y));
        rw = Math.max(1, x1 - x0);
        rh = Math.max(1, y1 - y0);
      } else {
        x0 = Math.round(dx);
        y0 = Math.round(dy);
        rw = Math.max(1, Math.round(dw) + 1);
        rh = Math.max(1, Math.round(dh));
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      if (flip) {
        ctx.translate(x0 + rw, y0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, rw, rh);
      } else {
        ctx.drawImage(img, sx, sy, sw, sh, x0, y0, rw, rh);
      }
      ctx.restore();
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

    // One sky color from the painting's top rows. Pixels far from the median
    // (trees, clouds, roofs) are left out so they are not smeared upward.
    function skyColorFromArt(img) {
      if (!img || !img.complete || !img.naturalWidth) return null;
      const key = img.src || String(img.naturalWidth);
      const cache = state._skyColor || (state._skyColor = {});
      if (cache[key]) return cache[key];
      const rows = Math.max(1, Math.min(12, img.naturalHeight));
      const cols = Math.max(1, Math.min(120, img.naturalWidth));
      const c = document.createElement('canvas');
      c.width = cols;
      c.height = rows;
      const x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return null;
      let data;
      try {
        x.drawImage(img, 0, 0, img.naturalWidth, rows, 0, 0, cols, rows);
        data = x.getImageData(0, 0, cols, rows).data;
      } catch (e) {
        return null;
      }
      const px = [];
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 180) continue;
        px.push([data[i], data[i + 1], data[i + 2]]);
      }
      if (!px.length) return null;
      const mid = (k) => {
        const vals = px.map((p) => p[k]).sort((a, b) => a - b);
        return vals[Math.floor(vals.length / 2)];
      };
      const med = [mid(0), mid(1), mid(2)];
      const near = px.filter(
        (p) => Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]) < 72
      );
      const use = near.length >= 8 ? near : px;
      const color = {
        r: Math.round(use.reduce((s, p) => s + p[0], 0) / use.length),
        g: Math.round(use.reduce((s, p) => s + p[1], 0) / use.length),
        b: Math.round(use.reduce((s, p) => s + p[2], 0) / use.length),
      };
      cache[key] = color;
      return color;
    }

    function fillSmoothSky(x, y0, width, plateTop, rgb) {
      if (!rgb || width <= 0) return;
      const top = Math.min(y0, plateTop);
      const deep = `rgb(${Math.round(rgb.r * 0.7)},${Math.round(rgb.g * 0.7)},${Math.round(rgb.b * 0.76)})`;
      const lip = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
      if (plateTop > top) {
        const grad = ctx.createLinearGradient(0, top, 0, plateTop);
        grad.addColorStop(0, deep);
        grad.addColorStop(1, lip);
        ctx.fillStyle = grad;
        ctx.fillRect(x, top, width, plateTop - top);
      }
    }

    function blendSkyEdge(x, plateTop, width, rgb) {
      if (!rgb || width <= 0) return;
      const feather = 36;
      const grad = ctx.createLinearGradient(0, plateTop - 1, 0, plateTop + feather);
      grad.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},0.85)`);
      grad.addColorStop(0.4, `rgba(${rgb.r},${rgb.g},${rgb.b},0.35)`);
      grad.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, plateTop - 1, width, feather + 1);
    }

    /**
     * One desert parallax plate. Bottom sits 4px under the ground line.
     * Copies repeat forward only. No mirrored tile.
     */
    function drawDesertLayer(img, parallax, cam, g, w) {
      if (!img || !img.complete || !img.naturalWidth) return null;
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      const scale = Math.max(viewW() / imgW, (g + 8) / imgH);
      const dw = imgW * scale;
      const dh = imgH * scale;
      if (!(dw > 0) || !(dh > 0)) return null;
      const top = g + 4 - dh;
      const scroll = wrapScroll(cam * parallax, dw);
      ctx.imageSmoothingEnabled = false;
      let x = -scroll;
      while (x < w) {
        blitSeamless(img, 0, 0, imgW, imgH, x, top, dw, dh, false);
        x += dw;
      }
      return top;
    }

    function drawDesertBg(opts) {
      const w = worldViewW();
      const h = worldViewH();
      const g = state.groundY;
      const cam = state.camsX;
      const camY = state.camsY || 0;
      const viewTop = camY - 80;
      const viewBot = camY + h + 80;
      const skyImg = state.desertSky;
      const skyReady = skyImg && skyImg.complete && skyImg.naturalWidth;

      if (skyReady) {
        const imgW = skyImg.naturalWidth;
        const imgH = skyImg.naturalHeight;
        const scale = Math.max(viewW() / imgW, (g + 8) / imgH);
        const dh = imgH * scale;
        const top = g + 4 - dh;
        const sample = ensureDesertBgTopSample(skyImg);
        const skyTop = Math.min(viewTop, top) - 8000;
        const sky = skyColorFromArt(skyImg) || (sample && { r: sample.r, g: sample.g, b: sample.b });
        if (sky) fillSmoothSky(0, skyTop, w, top, sky);
        else fillDesertSkyFallback(skyTop, g, w, g);
        drawDesertLayer(skyImg, 0.1, cam, g, w);
        if (sky) blendSkyEdge(0, top, w, sky);
        if (viewTop < top + 8) drawHighSkyClouds(viewTop, top + 24, w, cam, sample);
      } else {
        fillDesertSkyFallback(Math.min(viewTop, 0), g, w, g);
        drawHighSkyClouds(Math.min(viewTop, 0), Math.min(g * 0.45, g - 80), w, cam, null);
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(w * 0.7 - cam * 0.22, g * 0.38, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      drawDesertLayer(state.desertPyramids, 0.5, cam, g, w);
      drawDesertLayer(state.desertDunes, 0.75, cam, g, w);

      if (!(opts && opts.skipStrata)) drawDesertStrata(cam, viewBot);
    }

    function jungleWaterLineY() {
      const g = state.groundY;
      if (typeof JUNGLE_V2 === 'undefined' || !JUNGLE_V2 || !state.enteredJungle || state.desertRoom) return g;
      const water = JUNGLE_V2_LAYOUT.water;
      return water ? g - water.surface : g;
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
      const w = worldViewW();
      const h = worldViewH();
      const g = state.groundY;
      const bg = state.jungleBg;
      const cam = state.camsX;
      const camY = state.camsY || 0;
      const viewTop = camY - 80;
      const viewBot = camY + h + 80;
      const BG = 0.22;
      // The tall plate keeps the original scene's on-screen width (the old
      // 900-wide plate, grass at row 934) and pins its own grass line to the
      // ground, so the finished canopy and extra sky extend upward. The grass
      // row is the bottom of the bright grass; the few rows under it tuck
      // behind the ground strip.
      const BASE_W = 900;
      const BASE_GRASS = 934;
      const GRASS_ROW = 1446;

      if (bg && bg.complete && bg.naturalWidth) {
        const imgW = bg.naturalWidth;
        const srcH = bg.naturalHeight;
        const baseScale = Math.max(viewW() / BASE_W, (g + 16) / BASE_GRASS);
        const scale = baseScale * (BASE_W / imgW);
        const dw = imgW * scale;
        const dh = srcH * scale;
        // The painted grass row sits on the water line. The whole plate moves
        // with it. No second copy, no fill, no stretch.
        const waterLine = jungleWaterLineY();
        const top = Math.round(waterLine - GRASS_ROW * scale);
        state._junglePlateTop = top;
        state._jungleGrassY = top + GRASS_ROW * scale;
        state._jungleWaterLine = waterLine;
        const period = dw * 2;
        const scroll = wrapScroll(cam * BG, period);
        const skyTop = Math.min(viewTop, top) - 8000;
        let sky = skyColorFromArt(bg);
        if (sky && sky.r + sky.g + sky.b < 90) sky = null;
        if (sky) fillSmoothSky(0, skyTop, w, top, sky);
        else fillJungleSkyFallback(skyTop, top + 4, w, g);

        ctx.imageSmoothingEnabled = false;
        let x = -scroll;
        let flip = false;
        while (x < w + dw) {
          blitSeamless(bg, 0, 0, imgW, srcH, x, top, dw, dh, flip);
          x += dw;
          flip = !flip;
        }
        if (sky) blendSkyEdge(0, top, w, sky);
      } else {
        fillJungleSkyFallback(Math.min(viewTop, 0), g, w, g);
      }

      if (!(opts && opts.skipStrata)) drawJungleStrata(cam, viewBot);
    }

    const GRASS_ROCK_OVERLAP_PX = 2;

    function jungleGroundReady() {
      const img = state.jungleGround;
      return !!(img && img.complete && img.naturalWidth);
    }

    // World draw x is already camera-x offset. World y still has the frame's
    // camsY translate. Round the final screen pixel, then convert back so the
    // current transform lands on that pixel.
    function snapDrawRect(drawX, worldY, w, h, space) {
      const zoom = VIEW_ZOOM || 1;
      const camY = space === 'local' ? 0 : state.camsY || 0;
      const x0 = Math.round(drawX * zoom);
      const y0 = Math.round((worldY - camY) * zoom);
      const x1 = Math.round((drawX + w) * zoom);
      const y1 = Math.round((worldY + h - camY) * zoom);
      const rw = Math.max(1, x1 - x0);
      const rh = Math.max(1, y1 - y0);
      return {
        x: x0 / zoom,
        y: y0 / zoom + camY,
        w: rw / zoom,
        h: rh / zoom,
      };
    }

    function drawSnappedTile(c, img, sx, sy, sw, sh, x, y, w, h, space) {
      const target = c || ctx;
      const r = snapDrawRect(x, y, w, h, space);
      target.imageSmoothingEnabled = false;
      target.drawImage(img, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
    }

    // Rock first, then the grass strip, then 2 screen pixels of grass over the rock.
    function drawGrassOnRock(c, grass, rock, space) {
      const target = c || ctx;
      target.imageSmoothingEnabled = false;
      const overlap = GRASS_ROCK_OVERLAP_PX / (VIEW_ZOOM || 1);
      let rockRect = null;
      if (rock) {
        rockRect = snapDrawRect(rock.x, rock.y, rock.w, rock.h, space);
        if (rock.img) {
          target.drawImage(
            rock.img,
            rock.sx || 0,
            rock.sy || 0,
            rock.sw,
            rock.sh,
            rockRect.x,
            rockRect.y,
            rockRect.w,
            rockRect.h
          );
        } else if (rock.fill) {
          target.fillStyle = rock.fill;
          target.fillRect(rockRect.x, rockRect.y, rockRect.w, rockRect.h);
        }
      }
      if (!grass) return;
      const grassRect = snapDrawRect(grass.x, grass.y, grass.w, grass.h, space);
      if (grass.img) {
        target.drawImage(
          grass.img,
          grass.sx || 0,
          grass.sy || 0,
          grass.sw,
          grass.sh,
          grassRect.x,
          grassRect.y,
          grassRect.w,
          grassRect.h
        );
        const srcRows = Math.max(1, Math.min(2, grass.sh));
        target.drawImage(
          grass.img,
          grass.sx || 0,
          (grass.sy || 0) + grass.sh - srcRows,
          grass.sw,
          srcRows,
          grassRect.x,
          grassRect.y + grassRect.h,
          grassRect.w,
          overlap
        );
      } else if (grass.fill) {
        const covered = snapDrawRect(grass.x, grass.y, grass.w, grass.h + overlap, space);
        target.fillStyle = grass.fill;
        target.fillRect(covered.x, covered.y, covered.w, covered.h);
      }
      if (rockRect) {
        const list = state._grassRockSeams || (state._grassRockSeams = []);
        list.push({
          grassY: grassRect.y,
          grassH: grassRect.h,
          rockY: rockRect.y,
          overlap: overlap,
          space: space || 'world',
        });
      }
    }

    /**
     * Jungle ground strip. Grass top is the collision line. Art pixels are 1:1
     * with the character sheet. Stones repeat under the strip if the band is taller.
     */
    function drawJungleGroundTile(cam, viewBot, target, topY) {
      const img = state.jungleGround;
      const c = target || ctx;
      const w = worldViewW();
      const h = worldViewH();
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
      const space = c === ctx ? 'world' : 'local';
      const grassH = 40;
      const stoneSrcH = Math.max(1, dh - grassH);
      let x = -scroll;
      while (x < w) {
        drawGrassOnRock(
          c,
          { img: img, sx: 0, sy: 0, sw: dw, sh: grassH, x: x, y: y0, w: dw, h: grassH },
          { img: img, sx: 0, sy: grassH, sw: dw, sh: stoneSrcH, x: x, y: y0 + grassH, w: dw, h: stoneSrcH },
          space
        );
        let y = y0 + dh;
        const limit = y0 + depth;
        while (y < limit) {
          const rows = Math.max(1, Math.min(stoneSrcH, limit - y));
          drawSnappedTile(c, img, 0, grassH, dw, rows, x, y, dw, rows, space);
          y += rows;
        }
        x += dw;
      }
    }

    /** Desert sand under a jungle-ground wipe. Same ease as the sky crossfade. */
    function drawJungleGroundFade(cam, viewBot, blend) {
      const w = worldViewW();
      const h = worldViewH();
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
      const w = worldViewW();
      const h = worldViewH();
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
      if (JUNGLE_V2) {
        drawJungleV2Ground(cam, viewBot);
        return;
      }
      if (jungleGroundReady()) {
        drawJungleGroundTile(cam, viewBot);
        return;
      }
      const w = worldViewW();
      const h = worldViewH();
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
      const grassY = snapDrawRect(0, g, w, grassH).y;
      const dirtY = snapDrawRect(0, g + grassH, w, dirtH).y;
      const rockY = snapDrawRect(0, g + grassH + dirtH, w, rockH).y;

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

      drawGrassOnRock(
        ctx,
        { fill: '#3d8a3a', x: 0, y: g, w: w, h: grassH },
        { x: 0, y: g + grassH, w: w, h: dirtH }
      );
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

    function desertGroundReady() {
      const img = state.desertGround;
      return !!(img && img.complete && img.naturalWidth);
    }

    /**
     * Desert ground strip. Art top (y=0) is the collision line, 1:1 like the
     * jungle strip. Rows 121-188 repeat under the 189px plate when the view is deeper.
     */
    function drawDesertGroundTile(cam, viewBot, target, topY) {
      const img = state.desertGround;
      const c = target || ctx;
      const w = worldViewW();
      const h = worldViewH();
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
      const bandSrcY = 121;
      const bandSrcH = 68;
      // One backing so a seam between copies cannot show the sky.
      c.fillStyle = '#230D18';
      c.fillRect(0, y0, Math.ceil(w) + 2, depth);
      let x = -scroll;
      while (x < w) {
        blitDevice(c, img, 0, 0, dw, dh, x, y0, dw, dh, true);
        let y = y0 + dh;
        const limit = y0 + depth;
        while (y < limit) {
          const rows = Math.max(1, Math.min(bandSrcH, limit - y));
          blitDevice(c, img, 0, bandSrcY, img.naturalWidth, rows, x, y, dw, rows, true);
          y += rows;
        }
        x += dw;
      }
    }

    /**
     * Cross-section ground: sand → dirt → rocky dirt, with sparse fossils.
     * All scroll at 1x with the camera (decorative, no collision).
     * Depth always reaches viewBot so scrolled-up mesa/cloud shots never show
     * a solid purple void under the dirt.
     */
    function drawDesertStrata(cam, viewBot) {
      if (typeof oasisCoveringView === 'function' && oasisCoveringView()) {
        if (desertGroundReady()) {
          const seam = Math.round(oasisWorldX(-2704) - (state.camsX || 0));
          if (seam > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, (state.camsY || 0) - 400, seam + 8, worldViewH() + 1200);
            ctx.clip();
            drawDesertGroundTile(cam, viewBot);
            ctx.restore();
          }
        }
        drawOasisBands();
        if (typeof drawOasisJungleBackdrop === 'function') drawOasisJungleBackdrop();
        drawOasisTrack();
        return;
      }
      const w = worldViewW();
      const h = worldViewH();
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

      if (desertGroundReady()) {
        drawDesertGroundTile(cam, viewBot);
      } else {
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
      drawOasisBands();
      if (typeof drawOasisJungleBackdrop === 'function') drawOasisJungleBackdrop();
      drawOasisTrack();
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

    function drawSkateRider(feetY, bodyH) {
      const tone = state.char === 'b' ? 'white' : 'navy';
      const pack = state.skateSheets && state.skateSheets[tone];
      const ride = state.skateRide || { phase: 'coast', frame: 0 };
      const phase = ride.phase === 'land' || ride.phase === 'kick' ? 'kick' : ride.phase;
      const counts = { pickup: 6, push: 8, kick: 12, coast: 1 };
      const key = counts[phase] ? phase : 'coast';
      const img = pack && pack[key];
      const n = counts[key];
      const frame = Math.max(0, Math.min(n - 1, ride.frame | 0));
      const s = bodyH / 120;
      if (ride.phase === 'grind') {
        const img = state.char === 'b' ? state.grindWhite : state.grindNavy;
        const frame = Math.max(0, Math.min(5, ride.frame | 0));
        ctx.imageSmoothingEnabled = false;
        if (state.chocolateGlow && img && img.naturalWidth) {
          const fw = Math.floor(img.naturalWidth / 6);
          drawChocHalo(img, frame * fw, 0, fw, img.naturalHeight, -75 * s, feetY - 142 * s, 145 * s, 147 * s);
        }
        if (!drawSheetFrame(img, 6, 1, frame, -75 * s, feetY - 142 * s, 145 * s, 147 * s, false)) {
          drawWalkSheetFrame(0, bodyH, feetY - bodyH);
        }
        return;
      }
      const tilt = (ride.tilt || 0) * (state.facing || 1);
      const tilted = Math.abs(tilt) > 0.0005;
      if (tilted) {
        const pivotX = (SKATE_WHEEL_MID_X - SKATE_ANCHOR_X) * s;
        ctx.save();
        ctx.translate(pivotX, feetY);
        ctx.rotate(tilt);
        ctx.translate(-pivotX, -feetY);
        ctx.imageSmoothingEnabled = true;
        if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
      } else {
        ctx.imageSmoothingEnabled = false;
      }
      if (state.chocolateGlow && img && img.naturalWidth) {
        const fw = Math.floor(img.naturalWidth / n);
        drawChocHalo(img, frame * fw, 0, fw, img.naturalHeight, -SKATE_ANCHOR_X * s, feetY - SKATE_BASELINE_Y * s, 145 * s, 147 * s);
      }
      if (!drawSheetFrame(img, n, 1, frame, -SKATE_ANCHOR_X * s, feetY - SKATE_BASELINE_Y * s, 145 * s, 147 * s, false)) {
        drawWalkSheetFrame(0, bodyH, feetY - bodyH);
      }
      if (tilted) ctx.restore();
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
      const cx = Math.round(px + pw / 2);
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
        } else if (!drawMountSheetFrame(fi, groundY + (state.mount.leaveBike ? 2 : 0), facing)) {
          drawParkedBikeSprite(-58, groundY - 70, facing, false);
        }
        ctx.restore();
        return;
      }
      if (state.power === 'panther' && !(opts && opts.gait)) {
        state.pantherGroundShadow = false;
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
        drawSkateRider(py + ph, ph);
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
      // The continuous world's only runway is the jungle-to-city seam strip.
      // The city blend covers that ground now, so the asphalt bar is not drawn.
      if (state.cityOrigin) return;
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
      if (!f || state.cityOrigin) return;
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
      const w = worldViewW();
      const h = worldViewH();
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
      syncPadLights();
      if (state.desertRoom && state.desertRoom.phase !== 'out' && state.desertRoom.phase !== 'arrive') {
        drawDesertTempleFrame();
        return;
      }
      const L = LEVELS[state.levelIndex];
      const cssW = viewW();
      const cssH = viewH();
      const zoom = viewZoom();
      const w = cssW / zoom;
      const h = cssH / zoom;
      const camY = state.camsY || 0;

      const dpr = state.dpr || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // World layer scrolls with camsY (mesa climbs)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cssW, cssH);
      ctx.clip();
      ctx.scale(zoom, zoom);
      ctx.imageSmoothingEnabled = false;
      ctx.translate(0, -camY);
      const cityOnly = cityCameraActive();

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
      if (cityOnly) {
        if ((state.camsX || 0) < (state.cityOrigin || 0) + worldViewW()) drawJungleBg();
        else {
          ctx.fillStyle = '#6eadd0';
          ctx.fillRect(-4000, -4000, 12000, 12000);
        }
        drawCityWorld();
      } else if (bgMode === 'desert') {
        drawDesertBg();
      } else if (bgMode === 'jungle') {
        const fade = typeof oasisJungleBackdropFade === 'function' ? oasisJungleBackdropFade() : 1;
        if (oasisOn() && !state.desertRoom && fade < 0.999 && typeof drawOasisBands === 'function') {
          drawOasisBands();
          ctx.save();
          ctx.globalAlpha = fade;
          drawJungleBg({ skipStrata: true });
          ctx.restore();
          drawJungleStrata(state.camsX, (state.camsY || 0) + h + 80);
        } else {
          drawJungleBg();
        }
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

      if (!cityOnly && (bgMode === 'desert' || bgMode === 'blend')) {
        drawMidgroundCacti();
      }

      if (!cityOnly) {
        if (state.cityOrigin) drawCityWorld();
        else drawCityPeek();
        drawRunway();
        drawFinishFlag();
      }

      // Mesa bodies first (behind the player) so he rides past tier faces
      if (!cityOnly) state.solids.forEach((s) => {
        if (s.kind === 'mesa') drawMesa(s);
      });

      if (!cityOnly) {
      state.props.forEach((pr) => {
        if (pr.kind === 'cactus') drawCactus(pr); // scenery / mesa-route decor only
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
        if (s.kind === 'mesa' || s.kind === 'mesa-wall' || s.kind === 'jungle-log' || s.kind === 'temple-step' || s.kind === 'cove-nest') return;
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

      if (JUNGLE_V2) drawJungleLedgeRock();

      for (const c of state.climbs) {
        const bot = c.bottomY != null ? c.bottomY : c.y + c.h;
        const top = c.topY != null ? c.topY : c.y;
        const h = Math.max(8, bot - top);
        if (isOffScreen(c.x, top, c.w || 18, h)) continue;
        if (c.kind === 'vine') drawJungleVine(c);
        else if (c.kind === 'ship-ladder') drawShipLadder(c);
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

      if (DESERT_LAYOUT !== 'v2') state.scorpions.forEach(drawScorpion);
      (state.cheetahs || []).forEach(drawCheetah);
      (state.frogs || []).forEach(drawFrog);
      if (JUNGLE_V2) drawJungleV2Actors();

      state.boxes.forEach((box) => {
        if (box.kind === 'cloud') drawCloud(box);
        else if (box.kind === 'jungle-block') drawJungleBlock(box);
        else if (box.kind === 'desert-block') drawDesertBlock(box);
        else drawQuestionBox(box.x - state.camsX, box.y, box.w, box.h, box.hit, box.bounce);
      });

      state.pickups.forEach((pk) => {
        const sx = pk.x - state.camsX;
        const clipRise = pk.power === 'panther' && pk.phase === 'rise' && pk.blockTop != null;
        if (clipRise) {
          ctx.save();
          ctx.beginPath();
          // Same clip as the chocolate bar and the dirt bike: only the part above the block top.
          ctx.rect(-8000, -8000, 24000, pk.blockTop + 8000);
          ctx.clip();
        }
        if (pk.power === 'bike') drawParkedBikeSprite(sx, pk.y, 1, !!pk.glow);
        else if (pk.power === 'panther') drawParkedPantherSprite(sx, pk.y, 1, !!pk.glow);
        else drawPixelSkate(sx, pk.y, 1, !!pk.glow);
        if (clipRise) ctx.restore();
      });

      drawDeckCoin(state.deckCoin);
      if (typeof drawTempleTokenCoin === 'function') drawTempleTokenCoin(state.jungleBlockCoin);
      else drawDeckCoin(state.jungleBlockCoin);

      if (state.plane) {
        const pl = state.plane;
        const cs = state.cutscene;
        drawPlane(pl.x - state.camsX, pl.y, pl.angle || 0, cs ? cs.prop : Date.now() / 40);
      }
      }

      if (DESERT_LAYOUT === 'v2') {
        drawDesertTempleExterior();
        state.scorpions.forEach(drawScorpion);
      }
      (state.dogs || []).forEach(drawCityActor);
      (state.rats || []).forEach(drawCityActor);
      if (state.cityOrigin) drawCityProps();
      // The city camera skips the jungle pass above, which is where the other
      // coins are drawn. The sewer coin has to be painted here, in front of the
      // sewer panels, or a headbutt looks like it gave nothing.
      if (typeof drawTempleTokenCoin === 'function') drawTempleTokenCoin(state.sewerBlockCoin);
      else drawDeckCoin(state.sewerBlockCoin);
      if (!(state.cityChocolate && state.cityChocolate.world === false) || !state.cityOrigin) drawCityChocolate();

      if (JUNGLE_V2) {
        drawCoveWreckFront();
        drawCovePlants(state.camsX || 0, false);
        drawCovePlants(state.camsX || 0, true);
        drawCoveSand(state.camsX || 0);
        drawJungleWaterSurface();
        drawCoveFish();
      }

      if (DESERT_LAYOUT === 'v2' && typeof drawPersistentExit === 'function') drawPersistentExit();
      if (typeof drawOasisJoinFloor === 'function') drawOasisJoinFloor();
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
        if (JUNGLE_V2) markDraw('_drewPlayer');
        const px = Math.round(p.x - state.camsX);
        // Debug poses can force a visible flash frame so screenshots catch the character
        const forceFlash = !!state.debugFlashVisible;
        const flash =
          !forceFlash &&
          Date.now() < state.invulnUntil &&
          Math.floor(Date.now() / 80) % 2 === 0;
        if (!flash) {
          const doorA = state.doorPlayerAlpha;
          if (typeof doorA === 'number') ctx.globalAlpha = Math.max(0, Math.min(1, doorA));
          if (forceFlash) ctx.globalAlpha = 0.55;
          const glowRemain = (state.pickupGlowUntil || 0) - Date.now();
          const choc = !!state.chocolateGlow;
          const glow = glowRemain > 0 || choc;
          const drawBody = () => {
            if (state.oasisMounted || state.oasisMount) {
              drawOasisRider(px, p);
              return;
            }
            if (JUNGLE_V2 && state.waterEntry && state.waterEntry.kind === 'dive' && drawDivePose(px, p.y, p.w, p.h)) return;
            if (JUNGLE_V2 && p.swimming) {
              drawJungleV2Swimmer(px, p.y, p.w, p.h);
              return;
            }
            if (state.ledgeMantle && drawLedgePullup(px, p)) return;
            if (state.attackSlide && (state.attackSlide.phase === 'stand' || state.attackSlide.flat || (p.onLedge && p.onGround))) {
              if (drawRockledgeV2(px, p.y, p.w, p.h)) return;
            }
            if (p.climbing) {
              const onVine = jungleV2ClimbingVine(p);
              const fi = onVine
                ? Math.floor((state._vineClimbPx || 0) / 8) % 8
                : Math.floor((state.climbAnimT || 0) / 90) % 8;
              const facing = state.facing || 1;
              const vine = onVine ? (state.climbs || []).find((item) => item && item.kind === 'vine') : null;
              const anchorX = vine ? vine.x + vine.w * 0.5 - state.camsX : px + p.w / 2;
              ctx.save();
              ctx.translate(Math.round(anchorX), 0);
              if (!onVine) ctx.scale(facing, 1);
              if (onVine && drawVineClimbFrame(fi, p.y + p.h)) {
                state._vineDraw = 'sheet';
                ctx.restore();
              } else if (onVine) {
                state._vineDraw = 'body';
                ctx.restore();
                drawSideCharacter(px, p.y, p.w, p.h);
              } else if (!drawClimbSheetFrame(fi, p.h, p.y)) {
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
            const fade = choc
              ? 1
              : glowRemain < PICKUP_GLOW_FADE_MS
                ? Math.max(0, glowRemain / PICKUP_GLOW_FADE_MS)
                : 1;
            const pulse = 0.55 + 0.45 * Math.sin(Date.now() / (choc ? 280 : 170));
            const strength = fade * pulse;
            ctx.save();
            ctx.shadowColor = 'rgba(255, 205, 70, ' + (0.9 * strength) + ')';
            ctx.shadowBlur = 16 + 14 * pulse;
            drawBody();
            ctx.restore();
          } else {
            drawBody();
          }
          if (forceFlash) ctx.globalAlpha = 1;
          ctx.globalAlpha = 1;
        }
      }
      if (state.doorPhase !== 'prompt' && p && p.visible !== false) {
        const pantherPrompt = typeof pantherPressBAnchor === 'function' ? pantherPressBAnchor(p) : null;
        if (pantherPrompt) drawPressBPrompt(pantherPrompt.x, pantherPrompt.top);
      }

      // Walk-cycle strip overlay (debug / screenshot)
      if (state.debugWalkStrip) {
        drawWalkCycleStrip();
      }

      if (typeof drawGuidePointers === 'function') drawGuidePointers();
      drawOasisActors();
      drawOasisNear();
      drawBikePoof();
      ctx.restore(); // end world camsY layer
      if (JUNGLE_V2) drawCoveDarkness();
      if (JUNGLE_V2 && typeof drawCoveCoinAboveDark === 'function') drawCoveCoinAboveDark();
      if (typeof drawBacktrackMsg === 'function') drawBacktrackMsg();
      if (typeof drawRidePressB === 'function') drawRidePressB();
      if (state.doorPhase === 'prompt' && typeof drawCenteredPressB === 'function') drawCenteredPressB();

      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < cssH; y += 3) ctx.fillRect(0, y, cssW, 1);

      if (state.stageFx) drawStageFx();
      if (state.doorPhase === 'fade' || state.doorPhase === 'done') {
        const t = state.doorPhase === 'done' ? 1100 : state.doorT || 0;
        const white = Math.max(0, Math.min(1, t / 420));
        const black = Math.max(0, Math.min(1, (t - 420) / 480));
        if (white > 0) {
          ctx.fillStyle = `rgba(255,255,255,${white})`;
          ctx.fillRect(0, 0, cssW, cssH);
        }
        if (black > 0) {
          ctx.fillStyle = `rgba(0,0,0,${black})`;
          ctx.fillRect(0, 0, cssW, cssH);
        }
      }
      if (state.desertRoom && (state.desertRoom.phase === 'out' || state.desertRoom.phase === 'arrive')) {
        const u = Math.max(0, Math.min(1, (state.desertRoom.fade || 0) / TEMPLE_FADE_MS));
        const alpha = state.desertRoom.phase === 'arrive' ? 1 - u : u;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      drawFireworks();
      if (state.ender) drawEnder();
      if (typeof drawCoinFly === 'function') drawCoinFly();
      if (state.intro) drawIntroHowTo();
    }

    // City stage. Art is drawn at STAND_H/134 CSS px per art px so he is 120 CSS px
    // and exactly 134 art px on every canvas. Collision matches city-layout-v9.json.
    const CITY_WALK_ROW = 832;
    const CITY_STREET1_LOW_ROW = 861;
    const CITY_STREET1_STEP_X = 1605;
    const CITY_RAMP_TOP_X = 745;
    const CITY_RAMP_TOP_Y = 840;
    const CITY_RAMP_BOT_X = 1512;
    const CITY_RAMP_BOT_Y = 1505;
    const CITY_FLOOR_ROW = 1535;
    // Last 1200px of under-3, drawn from the door plates. The closed frame
    // already shares row 1535 and the slime pit with the collision, so it is
    // not shifted. The open plate only replaces this door rectangle.
    const SEWER_END_W = 1200;
    // Open-art swap for the vault door only. The headbutt row over the last
    // rat ends at frame x 1076, so the prompt waits just past those boxes.
    const SEWER_DOOR_X = 748;
    const SEWER_DOOR_Y = 886;
    const SEWER_DOOR_W = 440;
    const SEWER_DOOR_H = 626;
    const SEWER_DOOR_NEAR = 90;
    const SEWER_DOOR_ENTER = 1040;
    const CITY_CEILING_ROW = 864;
    const CITY_SLUDGE_ROW = 1543;
    const CITY_STEP_ROWS = 36;
    const CITY_ART_ROWS = 1770;
    const CITY_CHOCOLATE_W = 43;
    const CITY_CHOCOLATE_H = 72;
    const CITY_CHOCOLATE_RISE_MS = 600;
    // Zoom is 1. The art scale itself is 120/134, so a second zoom would shrink him.
    const CITY_ZOOM = 1;
    const CITY_CSS_PER_ART = STAND_H / 134;
    const DOG_DRAW_W = Math.round(76 * (167 / 92));
    const DOG_DRAW_H = 76;
    const DOG_FRAME_W = 167;
    const DOG_FRAME_H = 92;
    const DOG_FOOT_ROW = 88;
    const DOG_W = 72;
    const DOG_H = 40;
    // Frame is 216×87. Keep the old 70px height and widen to that ratio.
    const RAT_FRAME_W = 216;
    const RAT_FRAME_H = 87;
    const RAT_SCALE = 0.85;
    const RAT_DRAW_H = Math.round(SCORPION_DRAW_H * RAT_SCALE);
    const RAT_DRAW_W = Math.round(RAT_DRAW_H * (RAT_FRAME_W / RAT_FRAME_H));
    const RAT_FOOT_ROW = 83;
    const RAT_W = Math.round(RAT_DRAW_W * (203 / 216));
    const RAT_H = Math.round(SCORPION_H * RAT_SCALE);
    const CITY_PANEL_DEF = [
      { id: 'street1', w: 2172, h: 1770, key: 'cityStreet1' },
      { id: 'street2', w: 2172, h: 1770, key: 'cityStreet2' },
      { id: 'street3', w: 2172, h: 1770, key: 'cityStreet3' },
      { id: 'transition', w: 2550, h: 1770, key: 'cityTransition' },
      { id: 'under1', w: 3132, h: 1770, key: 'cityUnder1' },
      { id: 'under3', w: 3972, h: 1770, key: 'cityUnder3' },
    ];
    // Surfaces and pits copied from game-src/city-layout-v9.json. Standing y is the
    // surface value. sewer_cap_rows is the painted slab, not an extra collision row.
    const CITY_UNDER_SURFACES = {
      transition: [
        [1512, 1649, 1500, 'ramp_foot'],
        [1512, 1649, 1535, 'floor'],
        [1649, 1735, 1493, 'block'],
        [1996, 2146, 1493, 'block'],
        [2244, 2336, 1493, 'block'],
        [2476, 2550, 1493, 'block'],
      ],
      under1: [
        [0, 250, 1493, 'block'],
        [250, 560, 1535, 'floor'],
        [560, 680, 1493, 'block'],
        [680, 770, 1466, 'block'],
        [980, 1080, 1466, 'block'],
        [1080, 1200, 1493, 'block'],
        [1200, 1520, 1535, 'floor'],
        [1520, 1640, 1493, 'block'],
        [1640, 1760, 1466, 'block'],
        [1760, 2060, 1439, 'block'],
        [2060, 2120, 1466, 'block'],
        [2330, 2440, 1466, 'block'],
        [2440, 2560, 1493, 'block'],
        [2560, 3132, 1535, 'floor'],
      ],
      under3: [
        [0, 500, 1535, 'floor'],
        [500, 640, 1466, 'block'],
        [640, 760, 1439, 'block'],
        [930, 1050, 1439, 'block'],
        [1050, 1170, 1466, 'block'],
        [1170, 1290, 1493, 'block'],
        [1290, 1700, 1535, 'floor'],
        [1700, 1890, 1493, 'block'],
        [2060, 2200, 1493, 'block'],
        [2200, 2330, 1466, 'block'],
        [2330, 2700, 1412, 'block'],
        [2700, 2830, 1466, 'block'],
        [2830, 2960, 1535, 'floor'],
        [2960, 3080, 1493, 'block'],
        [3270, 3400, 1493, 'block'],
        [3400, 3972, 1535, 'floor'],
      ],
    };
    const CITY_UNDER_PITS = {
      transition: [
        [1735, 1996],
        [2146, 2244],
        [2336, 2476],
      ],
      under1: [
        [770, 980],
        [2120, 2330],
      ],
      under3: [
        [760, 930],
        [1890, 2060],
        [3080, 3270],
      ],
    };

    function cityScale() {
      return CITY_CSS_PER_ART;
    }

    // 1 everywhere. His CSS size stays STAND_H; the art scale makes that 134 art px.
    function cityBodyK() {
      return 1;
    }

    function applyCityBody(p) {
      if (!p) return;
      const k = cityBodyK();
      if (k === 1) return;
      const h = STAND_H * k;
      const w = STAND_W * k;
      if (Math.abs(p.h - h) < 0.25 && Math.abs(p.w - w) < 0.25) return;
      const cx = p.x + p.w * 0.5;
      const feet = p.y + p.h;
      p.h = h;
      p.w = w;
      p.x = cx - w * 0.5;
      p.y = feet - h;
    }

    // Street 1's low sidewalk (the jungle handoff) sits on the jungle ground line.
    function cityY(row) {
      return state.groundY + (row - CITY_STREET1_LOW_ROW) * cityScale();
    }

    function cityArtRow(worldY) {
      return CITY_STREET1_LOW_ROW + (worldY - state.groundY) / cityScale();
    }

    function citySrcX(worldX) {
      return (worldX - (state.cityOrigin || 0)) / cityScale();
    }

    function cityWorldX(srcX) {
      return (state.cityOrigin || 0) + srcX * cityScale();
    }

    function cityWalkRowAt(srcX) {
      return srcX < CITY_STREET1_STEP_X ? CITY_STREET1_LOW_ROW : CITY_WALK_ROW;
    }

    // Expands CITY_STREET_OBSTACLES with sprite, size, and standable top. A dog fills
    // each gap that stays on one walkway height.
    function cityPlaceStreetObstacles() {
      const obstacles = CITY_STREET_OBSTACLES.map((o) => {
        const kind = CITY_OBSTACLE_KINDS[o.type];
        return {
          x: o.x,
          type: o.type,
          sprite: kind.sprite,
          w: kind.w,
          h: kind.h,
          top: kind.top,
          row: cityWalkRowAt(o.x),
        };
      });
      const dogs = [];
      const pushDog = (x0, x1, row) => {
        const gate = CITY_DOG_SPEEDS[dogs.length % CITY_DOG_SPEEDS.length];
        const speed = Math.round(gate * 0.9 * 1000) / 1000;
        dogs.push({
          panel: 'street',
          x0,
          x1,
          row,
          speed,
          dir: dogs.length % 2 === 0 ? 1 : -1,
        });
      };
      for (let i = 0; i < obstacles.length - 1; i++) {
        const a = obstacles[i];
        const b = obstacles[i + 1];
        if (a.row !== b.row) {
          // The step splits this opening. The dog stays on the low walkway and stops at the step.
          if (a.row === CITY_STREET1_LOW_ROW && a.x + a.w < CITY_STREET1_STEP_X) {
            pushDog(a.x + a.w, CITY_STREET1_STEP_X, a.row);
          }
          continue;
        }
        pushDog(a.x + a.w, b.x, a.row);
      }
      // One crate on the low street still gets its dog up to the step. Later obstacles
      // on that walkway create their own dogs in the loop above.
      const hasLowDog = dogs.some((d) => d.row === CITY_STREET1_LOW_ROW);
      if (!hasLowDog) {
        const low = obstacles.filter((o) => o.row === CITY_STREET1_LOW_ROW);
        const last = low.length ? low[low.length - 1] : null;
        if (last && last.x + last.w < CITY_STREET1_STEP_X) {
          pushDog(last.x + last.w, CITY_STREET1_STEP_X, CITY_STREET1_LOW_ROW);
        }
      }
      return { obstacles, dogs };
    }

    function cityHeadbuttWidth(color) {
      return color === 'red' || color === 'pink' ? CITY_HEADBUTT_WIDE : CITY_HEADBUTT_NARROW;
    }

    // One solid row. x0 is the left edge. The walkway under the centre sets the height.
    function cityHeadbuttSet(x0, walkRow) {
      const blocks = [];
      let x = x0;
      for (const color of CITY_HEADBUTT_ORDER) {
        const w = cityHeadbuttWidth(color);
        blocks.push({
          x,
          w,
          h: CITY_HEADBUTT_H,
          color,
          row: walkRow,
          bottomRow: walkRow - CITY_HEADBUTT_CLEAR,
          lit: false,
          bump: 0,
          setX0: x0,
        });
        x += w;
      }
      for (const b of blocks) b.setX1 = x;
      return blocks;
    }

    function cityBuildHeadbuttBlocks() {
      const setW = CITY_HEADBUTT_ORDER.reduce((sum, color) => sum + cityHeadbuttWidth(color), 0);
      const place = (gapL, gapR) => {
        const x0 = gapL + Math.floor((gapR - gapL - setW) / 2);
        const mid = x0 + setW * 0.5;
        return cityHeadbuttSet(x0, cityWalkRowAt(mid));
      };
      const crateRight = 794 + CITY_CRATE_W;
      const dumpsterRight = 3865 + CITY_DUMPSTER_W;
      return place(crateRight, 1792).concat(place(dumpsterRight, 4761)).concat(cityBuildSewerBlocks());
    }

    function cityPanelOrigin(id) {
      let acc = 0;
      for (const panel of CITY_PANEL_DEF) {
        if (panel.id === id) return acc;
        acc += panel.w;
      }
      return acc;
    }

    // Sewer boxes match the street headbutt blocks: 72px tall, underside 320
    // above the floor, edge to edge. The art is squarer than the street blocks,
    // so the width follows its aspect at that height. Two different boxes,
    // chosen fresh each run, release the 5% token and the chocolate bar.
    const SEWER_BOX_ORDER = ['cc', 'radiation', 'biohazard', 'skull'];
    const SEWER_BOX_W = 84;
    // One block lower than the street row, so a floor jump reaches the top
    // and the underside is still a head-butt.
    const SEWER_HEADBUTT_CLEAR = CITY_HEADBUTT_CLEAR - CITY_HEADBUTT_H;

    function cityBuildSewerBlocks() {
      const setW = SEWER_BOX_W * SEWER_BOX_ORDER.length;
      const make = (origin, patrolL, patrolR) => {
        const center = (patrolL + patrolR) / 2;
        const x0 = origin + Math.round(center - setW / 2);
        const blocks = [];
        let x = x0;
        for (const design of SEWER_BOX_ORDER) {
          blocks.push({
            x,
            w: SEWER_BOX_W,
            h: CITY_HEADBUTT_H,
            design,
            sewer: true,
            row: CITY_FLOOR_ROW,
            bottomRow: CITY_FLOOR_ROW - SEWER_HEADBUTT_CLEAR,
            lit: false,
            bump: 0,
            setX0: x0,
          });
          x += SEWER_BOX_W;
        }
        for (const b of blocks) b.setX1 = x;
        return blocks;
      };
      // Both rows sit on the low floor that starts under the first rat and
      // continues across the under-1 edge onto the first 500px of under-3.
      // That slab is the only one long enough for two 336px rows. The first
      // row stays over its rat. The second ends 2px before the next wall.
      const blocks = make(cityPanelOrigin('under1'), 2600, 3080);
      const row2x0 = cityPanelOrigin('under3') + 500 - 2 - setW;
      const row2 = [];
      let x = row2x0;
      for (const design of SEWER_BOX_ORDER) {
        row2.push({
          x,
          w: SEWER_BOX_W,
          h: CITY_HEADBUTT_H,
          design,
          sewer: true,
          row: CITY_FLOOR_ROW,
          bottomRow: CITY_FLOOR_ROW - SEWER_HEADBUTT_CLEAR,
          lit: false,
          bump: 0,
          setX0: row2x0,
        });
        x += SEWER_BOX_W;
      }
      for (const b of row2) b.setX1 = x;
      blocks.push(...row2);
      if (blocks.length) {
        const tokenAt = Math.floor(Math.random() * blocks.length);
        let barAt = Math.floor(Math.random() * (blocks.length - 1));
        if (barAt >= tokenAt) barAt += 1;
        blocks[tokenAt].power = 'token';
        if (blocks[barAt]) blocks[barAt].power = 'chocolate';
      }
      return blocks;
    }

    function citySkateOpaqueRow(col) {
      const pts = CITY_SKATE_RAMP_LIP;
      if (col <= pts[0][0]) return pts[0][1];
      const last = pts[pts.length - 1];
      if (col >= last[0]) return last[1];
      for (let i = 1; i < pts.length; i++) {
        if (col > pts[i][0]) continue;
        const a = pts[i - 1];
        const b = pts[i];
        const t = (col - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
      return last[1];
    }

    function citySkateSurfaceRow(srcX) {
      const col = srcX - CITY_SKATE_RAMP_X;
      if (col < 0 || col > CITY_SKATE_RAMP_W) return null;
      const opaque = citySkateOpaqueRow(Math.min(CITY_SKATE_RAMP_W, Math.max(0, col)));
      return CITY_WALK_ROW - (CITY_SKATE_RAMP_H - opaque);
    }

    // Piecewise tangent of the yellow ramp. Negative means the nose rises to the right.
    function citySkateSlope(srcX) {
      const col = srcX - CITY_SKATE_RAMP_X;
      const pts = CITY_SKATE_RAMP_LIP;
      let a = pts[0];
      let b = pts[1];
      if (col >= pts[pts.length - 1][0]) {
        a = pts[pts.length - 2];
        b = pts[pts.length - 1];
      } else {
        for (let i = 1; i < pts.length; i++) {
          if (col > pts[i][0]) continue;
          a = pts[i - 1];
          b = pts[i];
          break;
        }
      }
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    }

    function citySewerRampAngle() {
      return Math.atan2(CITY_RAMP_BOT_Y - CITY_RAMP_TOP_Y, CITY_RAMP_BOT_X - CITY_RAMP_TOP_X);
    }

    // World tilt while the wheels are on the yellow skate ramp or the sewer ramp.
    // Null on flat ground, other props, and in the air.
    function cityBoardTilt(p) {
      if (!p || !state.cityOrigin) return null;
      if (state.citySlide) return citySewerRampAngle();
      if (!p.onGround) return null;
      const mid = citySrcX(p.x + p.w * 0.5);
      const row = citySkateSurfaceRow(mid);
      if (row == null) return null;
      if (Math.abs(cityArtRow(p.y + p.h) - row) > 8) return null;
      const s = p.h / 120;
      const contact = citySrcX(p.x + p.w * 0.5 + (state.facing || 1) * (SKATE_WHEEL_MID_X - SKATE_ANCHOR_X) * s);
      const slopeX = Math.max(CITY_SKATE_RAMP_X, Math.min(CITY_SKATE_RAMP_X + CITY_SKATE_RAMP_W, contact));
      return citySkateSlope(slopeX);
    }

    function citySkateNearLip(p) {
      if (!p) return false;
      const src = citySrcX(p.x + p.w * 0.5);
      const lip = CITY_SKATE_RAMP_X + CITY_SKATE_RAMP_W;
      const lead = SKATE_SPEED * (120 / (1000 / 60));
      return src >= lip - lead;
    }

    function updateSkateTilt(p, dt) {
      const r = state.skateRide;
      if (!r || state.power !== 'skate') return;
      const target = cityBoardTilt(p);
      if (target != null) {
        r.tilt = target;
        r.tiltEase = null;
        state._skateRampUntil = Date.now() + 100;
        return;
      }
      const cur = r.tilt || 0;
      if (Math.abs(cur) < 0.0008) {
        r.tilt = 0;
        r.tiltEase = null;
        return;
      }
      if (!r.tiltEase) r.tiltEase = { from: cur, t: 0 };
      r.tiltEase.t += dt;
      const u = Math.max(0, Math.min(1, r.tiltEase.t / SKATE_TILT_EASE_MS));
      const e = u * u * (3 - 2 * u);
      r.tilt = r.tiltEase.from * (1 - e);
      if (u >= 1) {
        r.tilt = 0;
        r.tiltEase = null;
      }
    }

    // Last street crate ends at 4890. Yellow ramp starts at 6150. The rail is
    // centered in that gap. Drawn 680x120 CSS, so its art width is 680*134/120.
    const GRIND_CRATE_RIGHT = 4761 + CITY_CRATE_W;
    const GRIND_RAIL_CSS_W = 680;
    const GRIND_RAIL_CSS_H = 120;
    const GRIND_RAIL_ART_W = GRIND_RAIL_CSS_W * 134 / STAND_H;
    const GRIND_GAP_MID = (GRIND_CRATE_RIGHT + CITY_SKATE_RAMP_X) / 2;
    const GRIND_RAIL_X = Math.round(GRIND_GAP_MID - GRIND_RAIL_ART_W / 2);

    function grindRailLeft() {
      return cityWorldX(GRIND_RAIL_X);
    }

    function grindRailTop() {
      return cityY(CITY_WALK_ROW) - GRIND_RAIL_CSS_H;
    }

    function grindSpriteX(worldX) {
      return worldX - grindRailLeft();
    }

    // Sprite y of the standable top. Null off the crate and off the bar.
    function grindTopSpriteY(sx) {
      if (sx >= 106 && sx <= 524) return 0;
      if (sx > 524 && sx <= 616) return ((sx - 524) / (616 - 524)) * 50;
      if (sx >= 80 && sx <= 99) return 38;
      if (sx >= 0 && sx < 80) return 107 + (38 - 107) * (sx / 80);
      return null;
    }

    function grindBarAt(worldX) {
      const sx = grindSpriteX(worldX);
      if (sx >= 106 && sx <= 524) return 0;
      if (sx > 524 && sx <= 616) return ((sx - 524) / (616 - 524)) * 50;
      return null;
    }

    function grindSurfaceRow(srcX) {
      const sy = grindTopSpriteY(grindSpriteX(cityWorldX(srcX)));
      if (sy == null) return null;
      return CITY_WALK_ROW - (GRIND_RAIL_CSS_H - sy) / cityScale();
    }

    function grindCratePush(p, prevX) {
      if (!state.cityOrigin || !p) return;
      const left = grindRailLeft();
      const boxL = left;
      const boxR = left + 99;
      if (p.x + p.w <= boxL || p.x >= boxR) return;
      const mid = Math.max(boxL, Math.min(boxR - 1, p.x + p.w * 0.5));
      const sy = grindTopSpriteY(mid - left);
      const top = grindRailTop() + (sy == null ? GRIND_RAIL_CSS_H : sy);
      const feet = p.y + p.h;
      // Left face is a ramp. Feet on the street can step up onto it.
      if (feet <= top + 24) return;
      const prevR = prevX + p.w;
      if (prevR <= boxL + 1) p.x = boxL - p.w - 0.5;
      else if (prevX >= boxR - 1) p.x = boxR + 0.5;
      else p.x = p.x + p.w * 0.5 < (boxL + boxR) * 0.5 ? boxL - p.w - 0.5 : boxR + 0.5;
      p.vx = 0;
    }

    function drawGrindRail() {
      if (!state.cityOrigin) return;
      const img = state.grindRail;
      if (!img || !img.complete || img.naturalWidth < 8) return;
      const x = Math.round(grindRailLeft() - state.camsX);
      const y = Math.round(grindRailTop());
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x, y, GRIND_RAIL_CSS_W, GRIND_RAIL_CSS_H);
    }

    function cityVanRoofRow() {
      const bob = state.cityVan ? state.cityVan.bob : 0;
      return CITY_WALK_ROW - CITY_VAN_TOP - bob;
    }

    function cityDynamicSurface(srcX) {
      const grindRow = grindSurfaceRow(srcX);
      if (grindRow != null) {
        const sx = grindSpriteX(cityWorldX(srcX));
        return {
          x0: srcX - 0.2,
          x1: srcX + 0.2,
          row: grindRow,
          kind: sx >= 106 && sx <= 616 ? 'grind' : 'grind-crate',
          street: true,
          bottomRow: CITY_WALK_ROW,
        };
      }
      const rampRow = citySkateSurfaceRow(srcX);
      if (rampRow != null) {
        return {
          x0: srcX - 0.2,
          x1: srcX + 0.2,
          row: rampRow,
          kind: 'skate',
          street: true,
          bottomRow: CITY_WALK_ROW,
        };
      }
      const van = state.cityVan;
      if (van && srcX >= van.x && srcX <= van.x + CITY_VAN_W) {
        return {
          x0: van.x,
          x1: van.x + CITY_VAN_W,
          row: cityVanRoofRow(),
          kind: 'van',
          street: true,
          bottomRow: CITY_WALK_ROW,
        };
      }
      return null;
    }

    function stepCityVan(dt, dtScale) {
      if (!state.cityOrigin) return;
      if (!state.cityVan) {
        state.cityVan = {
          x: CITY_VAN_LEFT_MIN,
          prevX: CITY_VAN_LEFT_MIN,
          facing: 1,
          phase: 0,
          bobPhase: 0,
          bob: 0,
        };
      }
      const v = state.cityVan;
      v.prevX = v.x;
      const span = Math.max(1, CITY_VAN_LEFT_MAX - CITY_VAN_LEFT_MIN);
      const spanWorld = span * cityScale();
      const omega = (CITY_VAN_SPEED * Math.PI) / Math.max(1, spanWorld);
      v.phase += omega * dtScale;
      const u = 0.5 - 0.5 * Math.cos(v.phase);
      v.x = CITY_VAN_LEFT_MIN + span * u;
      const dx = v.x - v.prevX;
      if (dx < -0.02) v.facing = -1;
      else if (dx > 0.02) v.facing = 1;
      v.bobPhase += Math.PI * 2 * CITY_VAN_BOB_HZ * ((dt || 16.67) / 1000);
      v.bob = Math.sin(v.bobPhase) * CITY_VAN_BOB;
      const p = state.player;
      if (p && p._cityVanRide) p.x += dx * cityScale();
    }

    function buildCityLevel(originWorldX) {
      const keepLife = !!state.cityLifeGranted;
      const surfaces = [];
      const pits = [];
      let acc = 0;
      const addSurf = (x0, x1, row, kind) => {
        surfaces.push({ x0: acc + x0, x1: acc + x1, row, kind });
      };
      const addPit = (x0, x1) => {
        pits.push({ x0: acc + x0, x1: acc + x1 });
      };
      addSurf(0, CITY_STREET1_STEP_X, CITY_STREET1_LOW_ROW, 'floor');
      addSurf(CITY_STREET1_STEP_X, 2172, CITY_WALK_ROW, 'floor');
      acc += 2172;
      addSurf(0, 2172, CITY_WALK_ROW, 'floor');
      acc += 2172;
      addSurf(0, 2172, CITY_WALK_ROW, 'floor');
      acc += 2172;
      const rampTopSrc = acc + CITY_RAMP_TOP_X;
      const rampBotSrc = acc + CITY_RAMP_BOT_X;
      addSurf(0, CITY_RAMP_TOP_X, CITY_WALK_ROW, 'floor');
      (CITY_UNDER_SURFACES.transition || []).forEach((s) => addSurf(s[0], s[1], s[2], s[3]));
      (CITY_UNDER_PITS.transition || []).forEach((s) => addPit(s[0], s[1]));
      acc += 2550;
      ['under1', 'under3'].forEach((id) => {
        const panel = CITY_PANEL_DEF.find((p) => p.id === id);
        (CITY_UNDER_SURFACES[id] || []).forEach((s) => addSurf(s[0], s[1], s[2], s[3]));
        (CITY_UNDER_PITS[id] || []).forEach((s) => addPit(s[0], s[1]));
        acc += panel.w;
      });
      state.cityOrigin = originWorldX;
      state.cityPxWidth = acc;
      state.citySurfaces = surfaces;
      state.cityPits = pits;
      state.cityRampTopSrc = rampTopSrc;
      state.cityRampBotSrc = rampBotSrc;
      state.cityStreetCoin = null;
      state.citySlide = null;
      state.cityDown = false;
      state._camBaseY = null;
      state._standCamY = null;
      state.enteredCity = false;
      state.doorPhase = null;
      state.doorT = 0;
      state.doorClockAt = 0;
      state.doorPlayerAlpha = 1;
      state._doorBWas = false;
      state.cityLifeGranted = keepLife;
      const placed = cityPlaceStreetObstacles();
      state.cityObstacles = placed.obstacles;
      state.dogs = placed.dogs.map(makeCityDog);
      state.cityHeadbuttBlocks = cityBuildHeadbuttBlocks();
      state.citySkateboards = [];
      state.cityChocolate = null;
      state.cityHeadbuttBlocks.forEach((b) => {
        surfaces.push({
          x0: b.x,
          x1: b.x + b.w,
          row: b.bottomRow - b.h,
          bottomRow: b.bottomRow,
          kind: 'headbutt',
          street: true,
        });
      });
      placed.obstacles.forEach((c) => {
        surfaces.push({
          x0: c.x,
          x1: c.x + c.w,
          row: c.row - c.top,
          bottomRow: c.row,
          kind: c.type,
          street: true,
        });
      });
      state.citySurfaces = surfaces;
      state.rats = [
        { x0: 270, x1: 540, row: 1535, speed: 2.7, dir: 1, base: 'under1' },
        { x0: 1220, x1: 1480, row: 1535, speed: 3.0, dir: -1, base: 'under1' },
        { x0: 1780, x1: 2040, row: 1439, speed: 2.6, dir: 1, base: 'under1' },
        { x0: 2568, x1: 3624, row: 1535, speed: 2.8, dir: 1, base: 'under1' },
        { x0: 2568, x1: 3624, row: 1535, speed: 2.8, dir: -1, base: 'under1' },
        { x0: 1320, x1: 1660, row: 1535, speed: 2.9, dir: -1, base: 'under3' },
        { x0: 2380, x1: 2660, row: 1412, speed: 2.55, dir: 1, base: 'under3' },
      ].map(makeCityRat);
      syncCityActors();
    }

    function cityPanelOrigin(id) {
      let acc = 0;
      for (const panel of CITY_PANEL_DEF) {
        if (panel.id === id) return acc;
        acc += panel.w;
      }
      return 0;
    }

    function makeCityDog(spec) {
      // x0/x1 above are cumulative source pixels from street 1 (street + transition walk).
      return {
        kind: 'dog',
        x0: spec.x0,
        x1: spec.x1,
        row: spec.row,
        speed: spec.speed,
        dir: spec.dir,
        px: spec.dir > 0 ? spec.x0 + 24 : spec.x1 - 24,
        w: DOG_W,
        h: DOG_H,
        walkT: 0,
        dead: false,
        vy: 0,
        flip: 0,
      };
    }

    function makeCityRat(spec) {
      const origin = cityPanelOrigin(spec.base);
      const x0 = origin + spec.x0;
      const x1 = origin + spec.x1;
      return {
        kind: 'rat',
        x0,
        x1,
        row: spec.row,
        speed: spec.speed * RAT_SCALE,
        dir: spec.dir,
        px: spec.dir > 0 ? x0 + 16 : x1 - 16,
        w: RAT_W,
        h: RAT_H,
        walkT: 0,
        dead: false,
        vy: 0,
        flip: 0,
      };
    }

    function syncCityActors() {
      const place = (a) => {
        const span = Math.max(8, a.x1 - a.x0 - a.w / cityScale());
        if (a.px < a.x0) a.px = a.x0;
        if (a.px > a.x0 + span) a.px = a.x0 + span;
        a.x = cityWorldX(a.px);
        a.left = cityWorldX(a.x0);
        a.right = cityWorldX(a.x1);
        a.surfaceY = cityY(a.row);
        if (!a.dead) a.y = a.surfaceY - a.h;
      };
      (state.dogs || []).forEach(place);
      (state.rats || []).forEach(place);
      (state.dogs || []).forEach(noteDogHeard);
      if (state.enteredCity && state.cityPxWidth) {
        const end = sewerDoorWorldX();
        state.finish = state.finish || { w: 16, h: Math.round(STAND_H * 1.15) };
        state.finish.x = end;
        state.finish.y = cityY(CITY_FLOOR_ROW);
        state.sectionLen = Math.max(1, end - state.cityOrigin);
      }
    }

    function stepCityPatrol(dt, dtScale) {
      if (!state.cityOrigin) return;
      const move = (a) => {
        if (a.dead) {
          a.vy = (a.vy || 0) + GRAV * 1.05 * dtScale;
          a.y += a.vy * dtScale;
          a.flip = (a.flip || 0) + dt * 0.02;
          return;
        }
        const span = Math.max(8, a.x1 - a.x0 - a.w / cityScale());
        a.px += a.dir * (a.speed / cityScale()) * dtScale;
        if (a.px <= a.x0) {
          a.px = a.x0;
          a.dir = 1;
        } else if (a.px >= a.x0 + span) {
          a.px = a.x0 + span;
          a.dir = -1;
        }
        a.walkT = (a.walkT || 0) + dt * 0.02;
      };
      (state.dogs || []).forEach(move);
      (state.rats || []).forEach(move);
      const keep = (a) => !a.dead || a.y < cityY(CITY_ART_ROWS + 80);
      state.dogs = (state.dogs || []).filter(keep);
      state.rats = (state.rats || []).filter(keep);
      syncCityActors();
    }

    // 14 art px of body still on a ledge counts. Either foot is enough.
    function cityFootColumns(p) {
      const forgive = 14;
      const left = citySrcX(p.x) + forgive;
      const right = citySrcX(p.x + p.w) - forgive;
      if (!(right > left)) return [citySrcX(p.x + p.w * 0.5)];
      return [left, right];
    }

    function citySurfaceHits(srcX, feetRow, above, below) {
      let best = null;
      const extra = cityDynamicSurface(srcX);
      const list = extra ? (state.citySurfaces || []).concat(extra) : state.citySurfaces || [];
      for (const s of list) {
        if (srcX < s.x0 || srcX > s.x1) continue;
        if (s.bottomRow != null && feetRow > s.bottomRow + 6) continue;
        if (s.row < feetRow - above) continue;
        if (s.row > feetRow + below) continue;
        if (best == null || s.row < best.row) best = s;
      }
      return best;
    }

    function citySupportAt(srcX, feetRow) {
      // Ramp landing and other single-point checks. Wide enough for the 42-row blocks.
      return citySurfaceHits(srcX, feetRow, 48, 48);
    }

    function cityCrossedAt(srcX, prevRow, feetRow) {
      if (feetRow + 1 < prevRow) return null;
      let best = null;
      const extra = cityDynamicSurface(srcX);
      const list = extra ? (state.citySurfaces || []).concat(extra) : state.citySurfaces || [];
      for (const s of list) {
        if (srcX < s.x0 || srcX > s.x1) continue;
        if (s.bottomRow != null && feetRow > s.bottomRow + 6) continue;
        if (s.row < prevRow - 1) continue;
        if (s.row > feetRow + 1) continue;
        if (best == null || s.row < best.row) best = s;
      }
      return best;
    }

    function cityColumnSupport(srcX, feetRow, prevRow, falling) {
      const stand = citySurfaceHits(srcX, feetRow, 48, 10);
      const crossed = falling ? cityCrossedAt(srcX, prevRow, feetRow) : null;
      if (stand && crossed) return stand.row <= crossed.row ? stand : crossed;
      return stand || crossed;
    }

    function cityFeetSupport(p, feetRow, prevRow, falling) {
      const cols = cityFootColumns(p);
      const center = cityColumnSupport(citySrcX(p.x + p.w * 0.5), feetRow, prevRow, falling);
      // Feet only hold a ledge once the centre has left it, so a toe on a tall
      // obstacle does not steal a landing on the dog beside it.
      let foot = null;
      if (!center) {
        for (const x of cols) {
          const s = cityColumnSupport(x, feetRow, prevRow, falling);
          if (s && (foot == null || s.row < foot.row)) foot = s;
        }
      }
      const overPit = cols.every((x) => cityPitAt(x));
      return { stand: center || foot, crossed: null, overPit };
    }

    function cityPitAt(srcX) {
      for (const pit of state.cityPits || []) {
        if (srcX >= pit.x0 && srcX <= pit.x1) return pit;
      }
      return null;
    }

    function cityRampSurfaceRow(srcX) {
      const top = state.cityRampTopSrc;
      const bot = state.cityRampBotSrc;
      if (top == null || bot == null || srcX < top || srcX > bot) return null;
      const u = (srcX - top) / Math.max(1, bot - top);
      return CITY_RAMP_TOP_Y + (CITY_RAMP_BOT_Y - CITY_RAMP_TOP_Y) * u;
    }

    function beginCitySlide(fromU) {
      if (state.citySlide || state.cityDown) return;
      const u = Math.max(0, Math.min(0.98, fromU || 0));
      state.citySlide = { t: u * 1100, dur: 1100 };
      pushInput('city_slide');
    }

    // Left edge of the street, and the foot of the sewer ramp. Pushing left
    // there holds him still so the camera has nothing to follow.
    function cityBackLimitX(p) {
      if (!state.enteredCity || !state.cityOrigin || !p || state.citySlide) return null;
      if (state.cityDown && state.cityRampBotSrc != null) {
        return cityWorldX(state.cityRampBotSrc) - p.w * 0.5;
      }
      if (!state.cityDown) return state.cityOrigin - p.w * 0.5;
      return null;
    }

    function noteCantGoBack() {
      state.backtrackMsgUntil = Date.now() + 800;
    }

    function blockBacktrack(p) {
      state._backtrackHold = false;
      if (!p) return;
      const limits = [];
      const cityLimit = typeof cityBackLimitX === 'function' ? cityBackLimitX(p) : null;
      if (cityLimit != null) limits.push(cityLimit);
      if (typeof templeBackLimit === 'function') {
        const temple = templeBackLimit(p);
        if (temple != null) limits.push(temple);
      }
      if (!limits.length) return;
      const limit = Math.max.apply(null, limits);
      const pushing = !!state.keys.left || p.vx < -0.05;
      if (p.x > limit + 0.4) return;
      p.x = limit;
      if (p.vx < 0) p.vx = 0;
      if (state.skateRide && state.skateRide.speed < 0) state.skateRide.speed = 0;
      if (pushing) {
        state._backtrackHold = true;
        noteCantGoBack();
      }
    }

    function updateCitySlide(p) {
      const s = state.citySlide;
      if (!s || !p) return;
      s.t += state._stepDt || 16.67;
      const u = Math.max(0, Math.min(1, s.t / s.dur));
      const e = u * u * (3 - 2 * u);
      const srcX = CITY_RAMP_TOP_X + (CITY_RAMP_BOT_X - CITY_RAMP_TOP_X) * e;
      const row = CITY_RAMP_TOP_Y + (CITY_RAMP_BOT_Y - CITY_RAMP_TOP_Y) * e;
      const abs = state.cityRampTopSrc - CITY_RAMP_TOP_X + srcX;
      p.x = cityWorldX(abs) - p.w * 0.45;
      p.y = cityY(row) - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      if (u >= 1) {
        state.citySlide = null;
        state.cityDown = true;
        const land = citySupportAt(state.cityRampBotSrc + 8, CITY_RAMP_BOT_Y + 4);
        const landRow = land ? land.row : CITY_FLOOR_ROW;
        p.x = cityWorldX(state.cityRampBotSrc + 8);
        p.y = cityY(landRow) - p.h;
        p._standSurfaceY = cityY(landRow);
        pushInput('city_down');
      }
    }

    function resolveCityLand(p, prevY) {
      if (!state.cityOrigin || !p) return false;
      const mid = p.x + p.w * 0.5;
      if (mid < state.cityOrigin - 4) return false;
      if (state.citySlide) {
        updateCitySlide(p);
        return true;
      }
      let srcX = citySrcX(mid);
      const feet = p.y + p.h;
      const prevFeet = prevY + p.h;
      const feetRow = cityArtRow(feet);
      const prevRow = cityArtRow(prevFeet);

      if (!state.cityDown && srcX >= state.cityRampTopSrc - 6 && srcX <= state.cityRampBotSrc + 4) {
        const rampX = Math.max(state.cityRampTopSrc, Math.min(state.cityRampBotSrc, srcX));
        const rampRow = cityRampSurfaceRow(rampX);
        const feetRow = cityArtRow(p.y + p.h);
        const walkingOn = !!p.onGround && srcX <= state.cityRampTopSrc + 18;
        const landed = p.vy >= 0 && rampRow != null && feetRow >= rampRow - 4;
        if (walkingOn || landed) {
          const span = Math.max(1, state.cityRampBotSrc - state.cityRampTopSrc);
          const u = (rampX - state.cityRampTopSrc) / span;
          beginCitySlide(Math.max(0, Math.min(0.98, u)));
          updateCitySlide(p);
          return true;
        }
      }
      if (state.cityDown && srcX < state.cityRampBotSrc) {
        p.x = cityWorldX(state.cityRampBotSrc) - p.w * 0.5;
        if (p.vx < 0) p.vx = 0;
        if (state.skateRide && state.skateRide.speed < 0) state.skateRide.speed = 0;
        srcX = state.cityRampBotSrc;
      }

      if (p.vy < 0) {
        cityHeadbutt(p, prevY);
        p._cityVanRide = false;
        if (p.vy < 0 && state.cityDown && p.y < cityY(CITY_CEILING_ROW)) {
          p.y = cityY(CITY_CEILING_ROW);
          p.vy = 0;
        }
        p.onGround = false;
        p._onGrindBar = false;
        return true;
      }
      const hold = cityFeetSupport(p, feetRow, prevRow, true);
      // A foot still on a ledge wins over the pit under the other foot.
      if (state.cityDown && hold.overPit && !hold.stand) {
        if (feetRow >= CITY_SLUDGE_ROW - 2) {
          loseTry('pit');
          return true;
        }
        p.onGround = false;
        p._onGrindBar = false;
        return true;
      }
      let surf = hold.stand;
      if (hold.crossed && (!surf || hold.crossed.row < surf.row)) surf = hold.crossed;
      if (!surf) {
        if (state.cityDown && p.y < cityY(CITY_CEILING_ROW)) {
          p.y = cityY(CITY_CEILING_ROW);
          if (p.vy < 0) p.vy = 0;
        }
        p.onGround = false;
        p._onGrindBar = false;
        return true;
      }
      const top = cityY(surf.row);
      p.y = top - p.h;
      p.vy = 0;
      p.onGround = true;
      p._standSurfaceY = top;
      p._cityVanRide = surf.kind === 'van';
      p._onGrindBar = surf.kind === 'grind';
      return true;
    }

    function cityKeepOnWalkway(p, srcX) {
      if (srcX >= state.cityRampTopSrc - 8) return false;
      if (srcX >= CITY_SKATE_RAMP_X && srcX <= CITY_SKATE_RAMP_X + CITY_SKATE_RAMP_W) return false;
      return true;
    }

    function resolveCityWalls(p, prevX) {
      if (!state.cityOrigin || !p) return;
      const scale = cityScale();
      const srcL = citySrcX(p.x);
      const srcR = citySrcX(p.x + p.w);
      const prevL = citySrcX(prevX);
      const prevR = citySrcX(prevX + p.w);
      const feetRow = cityArtRow(p.y + p.h);
      const headRow = cityArtRow(p.y);
      for (const s of state.citySurfaces || []) {
        if (s.kind !== 'block' && s.kind !== 'crate' && s.kind !== 'dumpster' && s.kind !== 'headbutt') continue;
        if (s.street) {
          // Sprite only. A body below the walkway (the sewer) does not hit the stack.
          if (headRow >= s.bottomRow - 1) continue;
        } else if (!state.cityDown) {
          continue;
        }
        if (srcR <= s.x0 || srcL >= s.x1) continue;
        // A headbutt is a ceiling hit. The seam between neighbours is not a wall,
        // and a foot on the top is not a side.
        if (s.kind === 'headbutt' && headRow >= s.bottomRow - 12) continue;
        if (s.kind === 'headbutt' && cityHeadbuttSeam(s, prevR <= s.x0 + 1.5 ? 'left' : 'right')) {
          if (prevR <= s.x0 + 1.5 || prevL >= s.x1 - 1.5) continue;
        }
        const stepUp = s.kind === 'headbutt' ? 14 : 48;
        if (feetRow <= s.row + stepUp) continue;
        if (headRow >= CITY_ART_ROWS - 2) continue;
        if (prevR <= s.x0 + 1.5) {
          p.x = cityWorldX(s.x0) - p.w - 0.5;
          p.vx = 0;
        } else if (prevL >= s.x1 - 1.5) {
          p.x = cityWorldX(s.x1) + 0.5;
          p.vx = 0;
        } else if (s.kind !== 'headbutt' && feetRow > s.row + stepUp) {
          const mid = (srcL + srcR) * 0.5;
          if (mid < (s.x0 + s.x1) * 0.5) {
            p.x = cityWorldX(s.x0) - p.w - 0.5;
          } else {
            p.x = cityWorldX(s.x1) + 0.5;
          }
          p.vx = 0;
        }
      }
      grindCratePush(p, prevX);
      citySkateRightWall(p, prevX);
      cityVanSides(p, prevX);
      if (state.cityDown && p.y < cityY(CITY_CEILING_ROW)) {
        p.y = cityY(CITY_CEILING_ROW);
        if (p.vy < 0) p.vy = 0;
      }
    }

    function citySkateRightWall(p, prevX) {
      const right = CITY_SKATE_RAMP_X + CITY_SKATE_RAMP_W;
      const lip = citySkateSurfaceRow(right - 0.5);
      if (lip == null) return;
      const srcL = citySrcX(p.x);
      const srcR = citySrcX(p.x + p.w);
      const prevR = citySrcX(prevX + p.w);
      const feetRow = cityArtRow(p.y + p.h);
      if (feetRow <= lip + 6) return;
      if (srcL < right && srcR > right && prevR >= right - 4) {
        p.x = cityWorldX(right) + 0.6;
        if (p.vx < 0) p.vx = 0;
      }
    }

    function cityVanSides(p, prevX) {
      const van = state.cityVan;
      if (!van || p._cityVanRide) return;
      const roof = cityVanRoofRow();
      const feetRow = cityArtRow(p.y + p.h);
      if (feetRow <= roof + 6) return;
      const srcL = citySrcX(p.x);
      const srcR = citySrcX(p.x + p.w);
      const prevL = citySrcX(prevX);
      const prevR = citySrcX(prevX + p.w);
      const vanL = van.x;
      const vanR = van.x + CITY_VAN_W;
      if (srcR <= vanL || srcL >= vanR) return;
      let place = null;
      if (prevR <= vanL + 2) place = vanL;
      else if (prevL >= vanR - 2) place = vanR;
      else place = (srcL + srcR) * 0.5 < (vanL + vanR) * 0.5 ? vanL : vanR;
      const nextX = place <= vanL ? cityWorldX(vanL) - p.w - 0.6 : cityWorldX(vanR) + 0.6;
      const nextMid = citySrcX(nextX + p.w * 0.5);
      if (!cityKeepOnWalkway(p, nextMid)) {
        // No safe spot beside the van. Yield the van instead of pushing him off the street.
        if (place <= vanL) van.x = Math.min(CITY_VAN_LEFT_MAX, srcR + 1);
        else van.x = Math.max(CITY_VAN_LEFT_MIN, srcL - CITY_VAN_W - 1);
        return;
      }
      p.x = nextX;
      if (place <= vanL && p.vx > 0) p.vx = 0;
      if (place > vanL && p.vx < 0) p.vx = 0;
    }

    function maybeEnterCity() {
      if (state.enteredCity || !state.cityOrigin || !state.player) return;
      const p = state.player;
      if (p.x + p.w * 0.5 < state.cityOrigin) return;
      state.enteredCity = true;
      if (state.player) state.player.swimming = false;
      preloadEnderFrames();
      state.sectionOrigin = state.cityOrigin;
      if (!state.cityTimeBonus) {
        state.cityTimeBonus = true;
        state.levelStartedAt += 60000;
        state.timeBonusUntil = Date.now() + 1200;
        pushInput('city_time_bonus');
      }
      if (!state.cityLifeGranted) {
        state.cityLifeGranted = true;
        if ((state.lives | 0) < MAX_LIVES) state.lives = (state.lives | 0) + 1;
        state.livesPulseUntil = Date.now() + 900;
        pushInput('city_life_bonus');
      }
      const end = sewerDoorWorldX();
      state.finish = {
        x: end,
        y: cityY(CITY_FLOOR_ROW),
        w: 16,
        h: Math.round(STAND_H * 1.15),
      };
      state.sectionLen = Math.max(1, end - state.cityOrigin);
      updateHud();
      pushInput('city_enter');
      enforceNoCityPanther();
    }

    // The camera keeps scrolling through the jungle into the city. The first
    // painting's left edge fades over the jungle, so nothing snaps camsX.
    function clampCityCamX(x) {
      return x;
    }

    function cityCameraActive() {
      const p = state.player;
      return !!(
        state.enteredCity &&
        state.cityOrigin &&
        p &&
        p.x + p.w * 0.5 >= state.cityOrigin - 8
      );
    }

    // The painted panels end at CITY_ART_ROWS. Keep the view bottom on that
    // paint, including the sewer lock, so no empty strip shows under the ground.
    function clampCityCam(y) {
      if (!state.cityOrigin) return y;
      const top = cityY(0);
      const zoom = viewZoom() || 1;
      const drawnBottom = Math.round(top) + CITY_ART_ROWS * cityScale();
      const limit = Math.max(top, drawnBottom - worldViewH() - 1 / zoom);
      if (y < top) return top;
      if (y > limit) return limit;
      return y;
    }

    function touchCityEnemies(p, invuln) {
      if (ENEMIES_PAUSED || state.doorPhase) return;
      const lists = [
        [state.dogs, 'dog'],
        [state.rats, 'rat'],
      ];
      for (const pair of lists) {
        const list = pair[0] || [];
        const label = pair[1];
        for (const en of list) {
          if (en.dead || invuln || p.climbing) continue;
          if (attackSlideHits(p, en)) {
            defeatBySlide(en);
            continue;
          }
          if (!aabb(p, en)) continue;
          const stompZone = Math.max(16, Math.floor(en.h * 0.52));
          const feet = p.y + p.h;
          // 0.62 is just the one-frame gravity bob while walking. A real landing is faster.
          const descending = p.vy > 1.5 || (p._stompVy != null && p._stompVy > 1.5);
          const onTop = feet <= en.y + stompZone + 10;
          // Landing snaps the feet onto the walkway, which is the dog's foot line.
          const landedOnHim = en.kind === 'dog' && feet <= en.y + en.h + 6 && feet >= en.y - 4;
          if (descending && (onTop || landedOnHim)) {
            p.vy = JUMP * 0.62 * cityBodyK();
            p._stompVy = 0;
            en.dead = true;
            en.vy = -3.2;
            en.dir = 0;
            en.flip = 0;
            pushInput('stomp');
            playSfx('stomp');
            continue;
          }
          if (takeChocolateHit()) {
            p.vy = -7;
            return;
          }
          if (state.power === 'bike' || state.power === 'panther') {
            bikeHitSurvive();
            return;
          }
          if (state.power) {
            losePower();
            p.vy = -7;
            return;
          }
          loseTry(label);
          return;
        }
      }
    }

    function sewerEndArtX() {
      return cityPanelOrigin('under3') + 3972 - SEWER_END_W;
    }

    function sewerDoorCenterArt() {
      return sewerEndArtX() + SEWER_DOOR_X + Math.round(SEWER_DOOR_W / 2);
    }

    function sewerDoorArtX() {
      return sewerDoorCenterArt();
    }

    function sewerDoorWorldX() {
      return cityWorldX(sewerDoorArtX());
    }

    function sewerDoorCenterDelta(p) {
      return citySrcX(p.x + p.w * 0.5) - sewerDoorCenterArt();
    }

    function sewerDoorFeetOk(p) {
      return p.onGround && cityArtRow(p.y + p.h) >= CITY_FLOOR_ROW - 30;
    }

    function releaseDoorClock() {
      if (!state.doorClockAt) return;
      state.levelStartedAt += Date.now() - state.doorClockAt;
      state.doorClockAt = 0;
    }

    function beginDoorOpen(p) {
      state.doorPhase = 'open';
      state.doorT = 0;
      state.doorPlayerAlpha = 1;
      state.facing = 1;
      p.vx = 0;
      p.vy = 0;
      pushInput('door_open');
    }

    // He can walk through the doorway. PRESS B shows at the door's center.
    // B from nearby walks him to that center, then he turns and walks in.
    function tryCityDoor(p, dt) {
      if (!p || !state.enteredCity || !state.cityDown || state._won) return false;
      const stepPx = 2.2 * Math.min(2, (dt || 16.67) / 16.67);
      if (!state.doorPhase) {
        if (Math.abs(sewerDoorCenterDelta(p)) <= SEWER_DOOR_NEAR && sewerDoorFeetOk(p)) {
          state.doorPhase = 'prompt';
          state.doorT = 0;
          state.doorPlayerAlpha = 1;
          if (!state.doorClockAt) state.doorClockAt = Date.now();
          preloadEnderFrames();
          pushInput('door_prompt');
        }
        return false;
      }
      if (state.doorPhase === 'prompt') {
        if (!(Math.abs(sewerDoorCenterDelta(p)) <= SEWER_DOOR_NEAR && sewerDoorFeetOk(p))) {
          releaseDoorClock();
          state.doorPhase = null;
          return false;
        }
        if (!state.doorClockAt) state.doorClockAt = Date.now();
        const pressed = !!state.keys.action && !state._doorBWas;
        state._doorBWas = !!state.keys.action;
        if (pressed) {
          if (Math.abs(sewerDoorCenterDelta(p)) > 10) {
            state.doorPhase = 'align';
            state.doorT = 0;
            pushInput('door_align');
          } else {
            const centerX = cityWorldX(sewerDoorCenterArt()) - p.w * 0.5;
            p.x = centerX;
            beginDoorOpen(p);
          }
        }
        return false;
      }
      if (!state.doorClockAt) state.doorClockAt = Date.now();
      state._doorBWas = !!state.keys.action;
      state.doorT += dt || 16.67;
      if (state.doorPhase === 'align') {
        const centerX = cityWorldX(sewerDoorCenterArt()) - p.w * 0.5;
        const dx = centerX - p.x;
        if (Math.abs(dx) > 1.2) {
          p.x += Math.sign(dx) * Math.min(Math.abs(dx), stepPx);
          state.facing = dx > 0 ? 1 : -1;
          return true;
        }
        p.x = centerX;
        beginDoorOpen(p);
        state.doorT = 0;
        return true;
      }
      state.facing = 1;
      if (state.doorPhase === 'open') {
        if (state.doorT > 420) {
          state.doorPhase = 'enter';
          state.doorT = 0;
        }
        return true;
      }
      if (state.doorPhase === 'enter') {
        const target = cityWorldX(sewerEndArtX() + SEWER_DOOR_ENTER) - p.w * 0.5;
        if (p.x < target) p.x = Math.min(target, p.x + stepPx);
        const u = Math.max(0, Math.min(1, (state.doorT - 200) / 420));
        state.doorPlayerAlpha = 1 - u;
        if (state.doorT > 700) {
          p.visible = false;
          state.doorPlayerAlpha = 0;
          state.doorPhase = 'fade';
          state.doorT = 0;
        }
        return true;
      }
      if (state.doorPhase === 'fade' && state.doorT > 1100) {
        state.doorPhase = 'done';
        playEnderScene();
      }
      return true;
    }

    function drawCityActor(a) {
      const img = a.kind === 'dog' ? state.cityDogSheet : state.cityRatSheet;
      const drawW = a.kind === 'dog' ? DOG_DRAW_W : RAT_DRAW_W;
      const drawH = a.kind === 'dog' ? DOG_DRAW_H : RAT_DRAW_H;
      const cols = 12;
      const frameH = a.kind === 'dog' ? DOG_FRAME_H : RAT_FRAME_H;
      const foot = a.kind === 'dog' ? DOG_FOOT_ROW : RAT_FOOT_ROW;
      if (isOffScreen(a.x - 20, a.y - 20, drawW + 20, drawH + 30)) return;
      const ground = a.dead ? a.y + a.h : a.surfaceY != null ? a.surfaceY : a.y + a.h;
      const sx = a.x - state.camsX + a.w * 0.5 - drawW * 0.5;
      const sy = Math.round(ground - drawH * (foot / frameH));
      const frame = Math.floor(a.walkT || 0) % cols;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (a.dead && a.flip) {
        ctx.translate(sx + drawW * 0.5, sy + drawH * 0.5);
        ctx.rotate(Math.min(2.4, a.flip));
        ctx.translate(-(sx + drawW * 0.5), -(sy + drawH * 0.5));
      }
      if (!drawSheetFrame(img, cols, 1, frame, sx, sy, drawW, drawH, a.dir < 0)) {
        ctx.fillStyle = a.kind === 'dog' ? '#c45a18' : '#8a8a8a';
        ctx.fillRect(a.x - state.camsX, a.y, a.w, a.h);
      }
      ctx.restore();
    }

    function cityHeadbuttSeam(s, side) {
      for (const o of state.citySurfaces || []) {
        if (!o || o === s || o.kind !== 'headbutt') continue;
        if (Math.abs(o.row - s.row) > 4) continue;
        if (side === 'left' && Math.abs(o.x1 - s.x0) <= 6) return true;
        if (side === 'right' && Math.abs(o.x0 - s.x1) <= 6) return true;
      }
      return false;
    }

    function cityHeadbutt(p, prevY) {
      const rects = [];
      for (const b of state.cityHeadbuttBlocks || []) {
        const top = cityY(b.bottomRow - b.h);
        const underside = cityY(b.bottomRow);
        rects.push({
          x: cityWorldX(b.x),
          y: top,
          w: b.w * cityScale(),
          h: underside - top,
          block: b,
          onReward(block) {
            pushInput('box');
            if (block.color === 'yellow' && state.power !== 'skate') spawnCitySkateboard(block);
            if (block.color === 'pink' && block.row === CITY_WALK_ROW) spawnCityChocolate(block);
            if (block.sewer && block.power === 'token') spawnSewerToken(block);
            if (block.sewer && block.power === 'chocolate') spawnCityChocolate(block);
          },
        });
      }
      chooseHeadbutt(p, prevY, rects);
    }

    function spawnCitySkateboard(block) {
      const boards = state.citySkateboards || (state.citySkateboards = []);
      if (boards.some((s) => s.fromX === block.x)) return;
      const top = block.bottomRow - block.h;
      boards.push({
        phase: 'rise',
        srcX: block.x + (block.w - CITY_SKATE_SPIN_W) / 2,
        srcY: top,
        w: CITY_SKATE_SPIN_W,
        h: CITY_SKATE_SPIN_H,
        t: 0,
        spinT: 0,
        frame: 0,
        fromX: block.x,
        setX1: block.setX1,
        groundRow: block.row,
        topRow: top,
        vy: 0,
      });
    }

    function spawnWorldChocolate(box) {
      if (state.chocolateGlow || state.cityChocolate || !box) return;
      const scale = cityScale();
      const w = CITY_CHOCOLATE_W * scale;
      const h = CITY_CHOCOLATE_H * scale;
      state.cityChocolate = {
        phase: 'rise',
        world: true,
        x: box.x + (box.w - w) / 2,
        y: box.y + 1,
        w,
        h,
        ww: w,
        wh: h,
        t: 0,
        blockTop: box.y,
        fromX: box.x,
      };
    }

    function spawnCityChocolate(block) {
      if (state.chocolateGlow || state.cityChocolate) return;
      const top = block.bottomRow - block.h;
      state.cityChocolate = {
        phase: 'rise',
        srcX: block.x + (block.w - CITY_CHOCOLATE_W) / 2,
        srcY: top,
        w: CITY_CHOCOLATE_W,
        h: CITY_CHOCOLATE_H,
        t: 0,
        fromX: block.x,
        topRow: top,
      };
    }

    function spawnSewerToken(block) {
      if (!block || state.sewerTokenGot) return;
      if (state.sewerBlockCoin && !state.sewerBlockCoin.collected) return;
      const h = COIN_H;
      const top = cityY(block.bottomRow - block.h);
      state.sewerBlockCoin = {
        x: cityWorldX(block.x) + (block.w * cityScale() - h) / 2,
        y: top - h,
        w: h,
        h: h,
        collected: false,
        spin: 0,
        sewer: true,
      };
    }

    function eatCityChocolate() {
      if (state.chocolateGlow) {
        state.cityChocolate = null;
        return;
      }
      state.chocolateGlow = true;
      state.chocolateUntil = Date.now() + CHOCOLATE_DURATION_MS;
      playSfx('chocolate');
      state.lives = Math.min(MAX_LIVES + 1, (state.lives | 0) + 1);
      state.livesPulseUntil = Date.now() + 900;
      state.cityChocolate = null;
      pushInput('chocolate');
      updateHud();
    }

    function stepCityChocolate(dt) {
      const c = state.cityChocolate;
      if (!c) return;
      if (c.world) {
        c.t += dt;
        const u = Math.max(0, Math.min(1, c.t / CITY_CHOCOLATE_RISE_MS));
        const e = u * u * (3 - 2 * u);
        c.y = c.blockTop + 1 - (c.h + 1) * e;
        if (u >= 1) {
          c.phase = 'sit';
          c.y = c.blockTop - c.h;
        }
        c.ww = c.w;
        c.wh = c.h;
        const visibleH = Math.min(c.y + c.h, c.blockTop) - c.y;
        const p = state.player;
        if (visibleH > 2 && p && aabb(p, { x: c.x, y: c.y, w: c.w, h: visibleH })) eatCityChocolate();
        return;
      }
      const src = (state.cityHeadbuttBlocks || []).find((b) => b.x === c.fromX);
      if (src) c.topRow = src.bottomRow - src.h;
      if (c.phase === 'rise') {
        c.t += dt;
        const u = Math.max(0, Math.min(1, c.t / CITY_CHOCOLATE_RISE_MS));
        const e = u * u * (3 - 2 * u);
        // Starts one art px inside the block, ends fully above the top edge.
        c.srcY = c.topRow + 1 - (c.h + 1) * e;
        if (u >= 1) {
          c.phase = 'sit';
          c.srcY = c.topRow - c.h;
        }
      } else {
        c.srcY = c.topRow - c.h;
      }
      const scale = cityScale();
      const bottom = cityY(c.srcY + c.h);
      c.ww = c.w * scale;
      c.wh = c.h * scale;
      c.x = cityWorldX(c.srcX);
      c.y = bottom - c.wh;
      const topWorld = cityY(c.topRow);
      const visibleH = Math.min(c.y + c.wh, topWorld) - c.y;
      const p = state.player;
      if (visibleH > 2 && p && aabb(p, { x: c.x, y: c.y, w: c.ww, h: visibleH })) eatCityChocolate();
    }

    function citySyncHeadbuttRows() {
      const blocks = state.cityHeadbuttBlocks || [];
      for (const b of blocks) {
        const clear = b.sewer ? SEWER_HEADBUTT_CLEAR : CITY_HEADBUTT_CLEAR;
        b.bottomRow = b.row - clear;
      }
      for (const s of state.citySurfaces || []) {
        if (s.kind !== 'headbutt') continue;
        const b = blocks.find((x) => x.x === s.x0 && x.x + x.w === s.x1);
        if (!b) continue;
        s.bottomRow = b.bottomRow;
        s.row = b.bottomRow - b.h;
      }
    }

    function stepCityHeadbutt(dt) {
      citySyncHeadbuttRows();
      for (const b of state.cityHeadbuttBlocks || []) {
        if (b.bump > 0) b.bump = Math.max(0, b.bump - dt / 22);
      }
    }

    // Floor under an art x. A shared edge keeps the higher deck.
    function cityDeckRowAt(srcX) {
      let row = null;
      for (const s of state.citySurfaces || []) {
        if (!s || s.kind !== 'floor') continue;
        if (srcX < s.x0 || srcX > s.x1) continue;
        if (row == null || s.row < row) row = s.row;
      }
      return row;
    }

    // Keep the whole board on its deck. A higher floor ahead is a wall.
    function citySkateDeckX(srcX, w) {
      const mid = srcX + w * 0.5;
      const deck = cityDeckRowAt(mid);
      if (deck == null) return srcX;
      const nose = srcX + w;
      const noseRow = cityDeckRowAt(nose - 0.01);
      if (noseRow == null || noseRow >= deck) return srcX;
      let edge = nose;
      for (const s of state.citySurfaces || []) {
        if (!s || s.kind !== 'floor' || s.row !== noseRow) continue;
        if (s.x0 <= mid || s.x0 >= nose) continue;
        if (s.x0 < edge) edge = s.x0;
      }
      return edge < nose ? edge - w : srcX;
    }

    function citySkateObstacleX(srcX, w, deckRow) {
      let x = srcX;
      for (const o of state.cityObstacles || []) {
        if (!o) continue;
        const onDeck = o.row === deckRow || Math.abs((o.row || 0) - deckRow) <= 2;
        if (!onDeck) continue;
        const left = x;
        const right = x + w;
        if (right <= o.x || left >= o.x + o.w) continue;
        x = o.x - w;
      }
      return x;
    }

    function stepCitySkateboards(dt, dtScale) {
      const boards = state.citySkateboards;
      if (!boards || !boards.length) return;
      const scale = cityScale();
      const p = state.player;
      for (let i = boards.length - 1; i >= 0; i--) {
        const b = boards[i];
        const src = (state.cityHeadbuttBlocks || []).find((x) => x.x === b.fromX);
        if (src && b.phase !== 'sit') {
          b.topRow = src.bottomRow - src.h;
          b.groundRow = src.row;
        }
        b.spinT = (b.spinT || 0) + dt;
        if (b.phase !== 'sit' && b.phase !== 'ground') b.frame = Math.floor(b.spinT / 90) % CITY_SKATE_SPIN_FRAMES;
        if (b.phase === 'rise') {
          b.t += dt;
          const u = Math.max(0, Math.min(1, b.t / CITY_SKATE_RISE_MS));
          const e = u * u * (3 - 2 * u);
          b.srcY = b.topRow + (b.topRow - b.h - b.topRow) * e;
          if (u >= 1) {
            b.phase = 'slide';
            b.srcY = b.topRow - b.h;
          }
        } else if (b.phase === 'slide') {
          b.srcX += CITY_SKATE_SLIDE_ART * (dt / 1000);
          b.srcY = b.topRow - b.h;
          if (b.srcX + b.w * 0.5 >= b.setX1) {
            b.phase = 'fall';
            b.vy = 0;
          }
        } else if (b.phase === 'fall') {
          b.vy = (b.vy || 0) + (GRAV * cityBodyK() * dtScale) / scale;
          b.srcY += b.vy * dtScale;
          const deck = cityDeckRowAt(b.srcX + b.w * 0.5);
          const floor = deck == null ? b.groundRow : deck;
          if (b.srcY + b.h >= floor) {
            b.phase = 'ground';
            b.w = CITY_SKATE_RIDE_W;
            b.h = CITY_SKATE_RIDE_H;
            b.groundRow = floor;
            b.srcY = floor - b.h;
            b.vy = 0;
            b.frame = 0;
          }
        } else if (b.phase === 'ground' || b.phase === 'sit') {
          b.phase = 'ground';
          const want = b.srcX + CITY_SKATE_SLIDE_ART * (dt / 1000);
          let next = citySkateDeckX(want, b.w);
          const deck = cityDeckRowAt(next + b.w * 0.5);
          const floor = deck == null ? b.groundRow : deck;
          next = citySkateObstacleX(next, b.w, floor);
          b.held = next < want - 0.01;
          b.srcX = next;
          b.groundRow = cityDeckRowAt(b.srcX + b.w * 0.5);
          if (b.groundRow == null) b.groundRow = floor;
          b.srcY = b.groundRow - b.h;
        }
        const grow = CITY_SKATE_PICKUP_SCALE;
        const bottom = cityY(b.srcY + b.h);
        b.ww = b.w * scale * grow;
        b.wh = b.h * scale * grow;
        b.x = cityWorldX(b.srcX + b.w * 0.5) - b.ww * 0.5;
        b.y = bottom - b.wh;
        if ((b.phase === 'ground' || b.phase === 'sit') && p && state._ridePress && !state.mount && !state.power && aabb(p, { x: b.x, y: b.y, w: b.ww, h: b.wh })) {
          state.power = 'skate';
          state.skateRide = { phase: 'pickup', frame: 0, t: 0, speed: 0, wasPressing: false };
          if (!state.usedPowers.includes('skate')) state.usedPowers.push('skate');
          p.ducking = false;
          applyCityBody(p);
          pushInput('power_skate');
          updateHud();
          boards.splice(i, 1);
        }
      }
    }

    function citySkateBlocked(b, nextSrcX) {
      const left = nextSrcX;
      const right = nextSrcX + b.w;
      for (const o of state.cityObstacles || []) {
        if (Math.abs((o.row || 0) - b.groundRow) > 40) continue;
        if (right > o.x + 4 && left < o.x + o.w - 4) return true;
      }
      return false;
    }

    // The city edge fades in over the jungle across one continuous ramp.
    // Cached per size: the plate and the gradient are both static.
    let cityFadeBuf = null;
    let cityFadeKey = '';
    function cityEdgeFade(img, fadeSrc, sh, fadeW, dh) {
      const w = Math.max(1, Math.round(fadeW));
      const h = Math.max(1, Math.round(dh));
      const key = fadeSrc + 'x' + w + 'x' + h;
      if (cityFadeKey !== key) {
        const buf = document.createElement('canvas');
        buf.width = w;
        buf.height = h;
        const b = buf.getContext('2d');
        b.imageSmoothingEnabled = false;
        b.clearRect(0, 0, w, h);
        b.drawImage(img, 0, 0, fadeSrc, sh, 0, 0, w, h);
        b.globalCompositeOperation = 'destination-in';
        const grad = b.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,1)');
        b.fillStyle = grad;
        b.fillRect(0, 0, w, h);
        cityFadeBuf = buf;
        cityFadeKey = key;
      }
      return cityFadeBuf;
    }

    function drawCityWorld() {
      if (!state.cityOrigin) return;
      const scale = cityScale();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      let acc = 0;
      for (const panel of CITY_PANEL_DEF) {
        const img = state[panel.key];
        const dx = cityWorldX(acc) - state.camsX;
        const dw = panel.w * scale;
        const dh = panel.h * scale;
        if (img && img.complete && img.naturalWidth) {
          const top = cityY(0);
          if (!isOffScreen(cityWorldX(acc), top - 8000, dw, dh + 8000)) {
            const sky = skyColorFromArt(img);
            const dxr = Math.round(dx);
            const topR = Math.round(top);
            // Cover a subpixel gap at the left edge so the city clear color cannot flash.
            const seam = acc === 0 ? 0 : 2;
            const fadeW = acc === 0
              ? Math.min(dw, Math.max(WORLD_BLEND_W_MIN, Math.round((viewW() || 390) * WORLD_BLEND_SCREENS)))
              : 0;
            if (sky && fadeW <= 0) {
              fillSmoothSky(dxr - seam, Math.min(state.camsY || 0, top) - 8000, dw + seam, top, sky);
            }
            if (fadeW > 0) {
              const sw = img.naturalWidth;
              const sh = img.naturalHeight;
              const fadeSrc = Math.max(1, Math.min(sw - 1, Math.round(sw * (fadeW / dw))));
              // One continuous per-pixel alpha ramp, 0 at the jungle edge to 1
              // at fadeW. The panel carries both the painting and the ground,
              // so the same ramp blends both over the jungle behind it.
              const masked = cityEdgeFade(img, fadeSrc, sh, fadeW, dh);
              ctx.drawImage(masked, dxr, topR);
              ctx.drawImage(img, fadeSrc, 0, sw - fadeSrc, sh, dxr + fadeW, topR, Math.max(1, dw - fadeW), dh);
            } else {
              ctx.drawImage(img, dxr - seam, topR, dw + seam, dh);
            }
            if (sky) blendSkyEdge(dxr, top, dw, sky);
          }
        }
        acc += panel.w;
      }
      drawSewerDoorPlate();
      drawGrindRail();
      ctx.restore();
    }

    function drawSewerDoorPlate() {
      const closed = state.sewerDoorClosed;
      if (!state.cityOrigin || !closed || !closed.complete || !closed.naturalWidth) return;
      const scale = cityScale();
      const origin = sewerEndArtX();
      const left = Math.round(cityWorldX(origin) - state.camsX);
      const top = Math.round(cityY(0));
      const dw = SEWER_END_W * scale;
      // The door plates are still 1610 tall. The panels below that row are the new dirt.
      const dh = 1610 * scale;
      if (isOffScreen(cityWorldX(origin), top, dw, dh)) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(closed, left, top, dw, dh);
      const dx = left + SEWER_DOOR_X * scale;
      const dy = top + SEWER_DOOR_Y * scale;
      const doorW = SEWER_DOOR_W * scale;
      const doorH = SEWER_DOOR_H * scale;
      let openU = 0;
      if (state.doorPhase === 'open') openU = Math.max(0, Math.min(1, (state.doorT || 0) / 400));
      else if (state.doorPhase === 'enter' || state.doorPhase === 'fade' || state.doorPhase === 'done') openU = 1;
      if (openU > 0) {
        const feathered = sewerDoorFeathered();
        if (feathered) {
          ctx.save();
          ctx.globalAlpha = openU;
          ctx.drawImage(feathered, dx, dy, doorW, doorH);
          ctx.restore();
        }
      }
      drawSewerDoorGlow(dx, dy, doorW, doorH, openU);
    }

    // Edge alpha falls off over 32 source px so the open plate does not cut a box.
    function sewerDoorFeathered() {
      const open = state.sewerDoorOpen;
      if (!open || !open.complete || !open.naturalWidth) return null;
      if (state._doorFeather) return state._doorFeather;
      const fade = 32;
      const w = SEWER_DOOR_W;
      const h = SEWER_DOOR_H;
      const buf = document.createElement('canvas');
      buf.width = w;
      buf.height = h;
      const b = buf.getContext('2d');
      b.imageSmoothingEnabled = false;
      b.drawImage(open, SEWER_DOOR_X, SEWER_DOOR_Y, w, h, 0, 0, w, h);
      b.globalCompositeOperation = 'destination-in';
      const hx = b.createLinearGradient(0, 0, w, 0);
      hx.addColorStop(0, 'rgba(0,0,0,0)');
      hx.addColorStop(fade / w, '#000');
      hx.addColorStop(1 - fade / w, '#000');
      hx.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = hx;
      b.fillRect(0, 0, w, h);
      const hy = b.createLinearGradient(0, 0, 0, h);
      hy.addColorStop(0, 'rgba(0,0,0,0)');
      hy.addColorStop(fade / h, '#000');
      hy.addColorStop(1 - fade / h, '#000');
      hy.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = hy;
      b.fillRect(0, 0, w, h);
      state._doorFeather = buf;
      return buf;
    }

    function drawSewerDoorGlow(x, y, w, h, openU) {
      const pulse = 0.55 + 0.45 * Math.sin(Date.now() / 280);
      ctx.save();
      if (openU < 0.98) {
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        const rad = Math.max(w, h) * 0.78;
        const g = ctx.createRadialGradient(cx, cy, rad * 0.38, cx, cy, rad);
        const a = (1 - openU) * (0.22 + 0.2 * pulse);
        g.addColorStop(0, 'rgba(255, 70, 170, 0)');
        g.addColorStop(0.62, `rgba(255, 48, 160, ${a})`);
        g.addColorStop(1, 'rgba(255, 40, 150, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
      if (openU > 0.02) {
        const gx = x + w * 0.42;
        const gy = y + h * 0.58;
        const rad = h * 1.05;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
        g.addColorStop(0, `rgba(255, 250, 240, ${0.62 * openU})`);
        g.addColorStop(0.34, `rgba(255, 130, 206, ${0.3 * openU})`);
        g.addColorStop(1, 'rgba(255, 60, 160, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
      }
      ctx.restore();
    }

    function drawCityProps() {
      if (!state.cityOrigin) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      drawCityCrates();
      drawCityHeadbuttBlocks();
      drawCityChocolate();
      drawCitySkateboards();
      drawCitySkateRamp();
      drawCityVan();
      ctx.restore();
    }

    function drawCityCrates() {
      const scale = cityScale();
      for (const c of state.cityObstacles || []) {
        const img = state[c.sprite];
        const dw = c.w * scale;
        const dh = c.h * scale;
        const wx = cityWorldX(c.x);
        const wy = cityY(c.row) - dh;
        if (isOffScreen(wx, wy, dw, dh)) continue;
        const dx = Math.round(wx - state.camsX);
        const dy = Math.round(wy);
        if (img && img.complete && img.naturalWidth) {
          ctx.drawImage(img, dx, dy, dw, dh);
        } else {
          ctx.fillStyle = c.type === 'dumpster' ? '#3a4a44' : '#8a5a32';
          ctx.fillRect(dx, dy, dw, dh);
        }
      }
    }

    function drawCityHeadbuttBlocks() {
      const scale = cityScale();
      for (const b of state.cityHeadbuttBlocks || []) {
        const pack = b.sewer
          ? state.sewerBoxSprites && state.sewerBoxSprites[b.design]
          : state.cityHeadbuttSprites && state.cityHeadbuttSprites[b.color];
        const img = pack ? (b.lit ? pack.on || pack.lit : pack.off || pack.unlit) : null;
        const dw = b.w * scale;
        const dh = b.h * scale;
        const wx = cityWorldX(b.x);
        const wy = cityY(b.bottomRow - (b.bump || 0)) - dh;
        if (isOffScreen(wx, wy, dw, dh)) continue;
        const dx = Math.round(wx - state.camsX);
        const dy = Math.round(wy);
        if (img && img.complete && img.naturalWidth) ctx.drawImage(img, dx, dy, dw, dh);
        else {
          ctx.fillStyle = b.lit ? '#f0d060' : '#6a6458';
          ctx.fillRect(dx, dy, dw, dh);
        }
      }
    }

    // Steady yellow halo, the same light the spin sheet bakes in. No landing fade.
    function drawLooseSkateGlow(img, dx, dy, dw, dh, pulse) {
      const cw = Math.max(1, Math.round(dw));
      const ch = Math.max(1, Math.round(dh));
      if (!state._skateRideBuf) state._skateRideBuf = document.createElement('canvas');
      const buf = state._skateRideBuf;
      if (buf.width !== cw || buf.height !== ch) {
        buf.width = cw;
        buf.height = ch;
      }
      const bx = buf.getContext('2d');
      bx.setTransform(1, 0, 0, 1, 0, 0);
      bx.clearRect(0, 0, cw, ch);
      bx.imageSmoothingEnabled = false;
      bx.drawImage(img, 0, 0, cw, ch);
      stampSilhouetteGlow(buf, dx, dy, pulse == null ? 1 : pulse);
    }

    function drawCityChocolate() {
      const c = state.cityChocolate;
      if (!c || c.x == null) return;
      const topWorld = c.world ? c.blockTop : cityY(c.topRow);
      if (c.y >= topWorld - 0.5) return;
      if (isOffScreen(c.x, c.y, c.ww, Math.min(c.wh, topWorld - c.y))) return;
      const img = state.cityChocolateSprite;
      const dx = Math.round(c.x - state.camsX);
      const dy = Math.round(c.y);
      const dw = c.ww;
      const dh = c.wh;
      ctx.save();
      ctx.beginPath();
      // rect height is a length, not the bottom edge. Keep only the part above the block.
      ctx.rect(-8000, -8000, 24000, topWorld + 8000);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      if (img && img.complete && img.naturalWidth) {
        const glow = typeof softGlowSprite === 'function'
          ? softGlowSprite('choc-bar:' + dw + 'x' + dh, img, 0, 0, img.naturalWidth, img.naturalHeight, dw, dh, '#ffd56a')
          : null;
        if (glow) {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(glow, dx - (glow._pad || 0), dy - (glow._pad || 0));
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#6b3a22';
        ctx.fillRect(dx, dy, dw, dh);
      }
      ctx.restore();
    }

    function drawCitySkateboards() {
      const boards = state.citySkateboards;
      if (!boards) return;
      for (const b of boards) {
        if (b.x == null) continue;
        const dw = b.ww;
        const dh = b.wh;
        if (isOffScreen(b.x, b.y, dw, dh)) continue;
        const dx = Math.round(b.x - state.camsX);
        const dy = Math.round(b.y);
        if (b.phase === 'sit' || b.phase === 'ground') {
          const img = state.citySkateRide;
          if (img && img.complete && img.naturalWidth) {
            drawLooseSkateGlow(img, dx, dy, dw, dh);
            ctx.drawImage(img, dx, dy, dw, dh);
          } else drawPixelSkate(dx, dy, 1, true);
        } else if (!drawSheetFrame(state.citySkateSpin, CITY_SKATE_SPIN_FRAMES, 1, b.frame || 0, dx, dy, dw, dh, false)) {
          drawPixelSkate(dx, dy, 1, true);
        }
      }
    }

    function drawCitySkateRamp() {
      const scale = cityScale();
      const img = state.citySkateRampSprite;
      const dw = CITY_SKATE_RAMP_W * scale;
      const dh = CITY_SKATE_RAMP_H * scale;
      const wx = cityWorldX(CITY_SKATE_RAMP_X);
      const wy = cityY(CITY_WALK_ROW) - dh;
      if (isOffScreen(wx, wy, dw, dh)) return;
      const dx = Math.round(wx - state.camsX);
      const dy = Math.round(wy);
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, dx, dy, dw, dh);
      else {
        ctx.fillStyle = '#e2c15a';
        ctx.fillRect(dx, dy, dw, dh);
      }
    }

    function drawCityVan() {
      const van = state.cityVan;
      if (!van) return;
      const scale = cityScale();
      const img = state.cityVanSprite;
      const dw = CITY_VAN_W * scale;
      const dh = CITY_VAN_H * scale;
      const wx = cityWorldX(van.x);
      const wy = cityY(CITY_WALK_ROW) - dh - van.bob * scale;
      if (isOffScreen(wx, wy, dw, dh)) return;
      const dx = Math.round(wx - state.camsX);
      const dy = Math.round(wy);
      ctx.save();
      if (van.facing < 0) {
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        if (img && img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, dw, dh);
        else {
          ctx.fillStyle = '#6a7a72';
          ctx.fillRect(0, 0, dw, dh);
        }
      } else if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#6a7a72';
        ctx.fillRect(dx, dy, dw, dh);
      }
      ctx.restore();
    }

    function sewerBootArtX(which) {
      if (which === 'sewer') return cityPanelOrigin('under1') + 300;
      return cityPanelOrigin('under3') + 3416;
    }

    // Test warp. Fresh 1:20, sewer camera, city already entered. Remove before going live.
    function placePlayerAtSewerArt(artX) {
      const p = state.player;
      if (!p || !state.cityOrigin) return;
      state.enteredCity = true;
      state.enteredJungle = true;
      state.cityDown = true;
      state.citySlide = null;
      state.cityLifeGranted = true;
      state.jungleLifeGranted = true;
      state.cityTimeBonus = true;
      state.sectionOrigin = state.cityOrigin;
      const end = sewerDoorWorldX();
      state.finish = {
        x: end,
        y: cityY(CITY_FLOOR_ROW),
        w: 16,
        h: Math.round(STAND_H * 1.15),
      };
      state.sectionLen = Math.max(1, end - state.cityOrigin);
      const floorY = cityY(CITY_FLOOR_ROW);
      applyCityBody(p);
      p.x = cityWorldX(artX);
      p.y = floorY - p.h;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.visible = true;
      state.power = null;
      state.mount = null;
      state._camBaseY = floorY;
      state._standCamY = floorY;
      snapGroundCamera(p);
      startSectionClock();
      updateHud();
    }

    function placePlayerOnCityStreet(opts) {
      const p = state.player;
      if (!p || !state.cityOrigin) return;
      state.enteredCity = true;
      state.cityDown = false;
      state.citySlide = null;
      state.sectionOrigin = state.cityOrigin;
      const end = sewerDoorWorldX();
      state.finish = {
        x: end,
        y: cityY(CITY_FLOOR_ROW),
        w: 16,
        h: Math.round(STAND_H * 1.15),
      };
      state.sectionLen = Math.max(1, end - state.cityOrigin);
      p.x = state.cityOrigin + 70;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      state.power = null;
      state.mount = null;
      applyCityBody(p);
      p.y = cityY(CITY_STREET1_LOW_ROW) - p.h;
      snapGroundCamera(p);
      if (!opts || opts.freshClock !== false) startSectionClock();
      updateHud();
    }
    function loop(ts) {
      if (!state.open) return;
      if (state.pageHidden) {
        state.lastTs = 0;
        state.raf = requestAnimationFrame(loop);
        return;
      }
      const dt = state.lastTs ? Math.min(34, ts - state.lastTs) : 16.7;
      state.lastTs = ts;
      const finaleOn = !!(state.flagSlide || state.fireworks || state.ender);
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
      audioStopAll();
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
        if (key === 'jump' || key === 'action') unlockAudio();
        e.preventDefault();
        state.keys[key] = false;
      };
      // pointerdown (not click/touchend)  -  no 300ms delay; CSS touch-action:manipulation too
      ['pointerdown', 'pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture'].forEach((ev) => {
        node.addEventListener(ev, ev === 'pointerdown' ? on : off, { passive: false });
      });
      node.addEventListener('touchend', off, { passive: false });
      node.addEventListener('touchcancel', off, { passive: false });
    };
    bindHold('[data-ccg-left]', 'left');
    bindHold('[data-ccg-right]', 'right');
    bindHold('[data-ccg-up]', 'up');
    bindHold('[data-ccg-down]', 'down');
    bindHold('[data-ccg-action]', 'action');
    bindHold('[data-ccg-jump]', 'jump');
    ['[data-ccg-action]', '[data-ccg-jump]'].forEach((selector) => {
      const node = overlay.querySelector(selector);
      if (!node) return;
      node.addEventListener('touchend', unlockAudio, { passive: true });
    });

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
      if (['b', 'B', 'z', 'Z', 'j', 'J', 'x', 'X', 'k', 'K'].includes(e.key)) {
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
      if (['b', 'B', 'z', 'Z', 'j', 'J', 'x', 'X', 'k', 'K'].includes(e.key)) state.keys.action = false;
    });
    window.addEventListener('resize', () => {
      if (state.open) resize();
    });
    window.addEventListener('blur', () => {
      clearKeys();
    });

    btn.addEventListener('pointerup', unlockAudio, { passive: true });
    btn.addEventListener('touchend', unlockAudio, { passive: true });
    btn.addEventListener('click', () => {
      unlockAudio();
      open();
    });
    overlay.querySelector('[data-ccg-close]').addEventListener('click', () => close());
    overlay.querySelector('[data-ccg-done]').addEventListener('click', () => close());
    const startBtn = overlay.querySelector('[data-ccg-start]');
    startBtn.addEventListener('pointerup', unlockAudio, { passive: true });
    startBtn.addEventListener('touchend', unlockAudio, { passive: true });
    startBtn.addEventListener('click', () => {
      unlockAudio();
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
    // TEMPORARY TEST BUTTONS. Set DEMO_STAGE_SKIPS false (or delete this block) to remove both.
    if (DEMO_STAGE_SKIPS) {
      const startBtn = overlay.querySelector('[data-ccg-start]');
      const skipRow = document.createElement('div');
      skipRow.className = 'ccps1-demo-skip-row';
      const addSkip = (label, attr, arm) => {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'ccps1-demo-skip';
        skipBtn.setAttribute(attr, '');
        skipBtn.textContent = label;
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
          arm();
          startRun(true);
        });
        skipRow.appendChild(skipBtn);
      };
      addSkip('Skip to Jungle', 'data-ccg-skip-jungle', () => {
        state._demoSkipJungle = true;
      });
      addSkip('Skip to City', 'data-ccg-skip-city', () => {
        state._bootCity = true;
      });
      addSkip('Skip to Oasis', 'data-ccg-skip-oasis', () => {
        state._demoSkipOasis = true;
      });
      if (startBtn) startBtn.insertAdjacentElement('afterend', skipRow);
      if (!document.getElementById('ccps1-demo-skip-css')) {
        const skipCss = document.createElement('style');
        skipCss.id = 'ccps1-demo-skip-css';
        skipCss.textContent = `
.ccps1-demo-skip-row{display:flex;gap:.4rem;justify-content:center;flex-wrap:wrap;margin-top:.35rem;max-width:22rem;}
.ccps1-demo-skip{
  flex:1 1 8rem;border:3px solid #ffd34d;background:transparent;color:#ffd34d;
  font-family:"Press Start 2P",ui-monospace,monospace;font-size:.42rem;line-height:1.55;
  padding:.65rem .7rem;cursor:pointer;text-align:center;
}`;
        document.head.appendChild(skipCss);
      }
    }
    overlay.querySelector('[data-ccg-retry]').addEventListener('click', () => {
      if (state.lives <= 0) return showOutOfTries();
      showIntro();
    });

    refreshOffer();

    // One context. Loops are BufferSources. Per-sound gain is the recorded volume.
    const AUDIO_MUSIC = {
      desert: 'cc-ps1-music-desert.mp3',
      jungle: 'cc-ps1-music-jungle.mp3',
      city: 'cc-ps1-music-city.mp3',
    };
    const AUDIO_SFX = {
      jump: ['cc-ps1-sfx-jump.mp3', 0.85],
      'skate-jump': ['cc-ps1-sfx-skate-jump.mp3', 1],
      'skate-land': ['cc-ps1-sfx-skate-land.mp3', 1],
      stomp: ['cc-ps1-sfx-stomp.mp3', 0.9],
      headbutt: ['cc-ps1-sfx-headbutt.mp3', 1],
      death: ['cc-ps1-sfx-death.mp3', 1],
      'power-loss': ['cc-ps1-sfx-powerup-loss.mp3', 1],
      cheetah: ['cc-ps1-sfx-cheetah.mp3', 0.9],
      dog: ['cc-ps1-sfx-dog-growl.mp3', 0.9],
      chocolate: ['cc-ps1-sfx-chocolate-powerup.mp3', 1],
      coin: ['cc-ps1-coin-pickup-v1.mp3', 1],
      portal: ['cc-ps1-temple-portal-v1.mp3', 1],
      'coffee-sip': ['cc-ps1-sfx-coffee-sip.mp3', 1],
      'remote-on': ['cc-ps1-sfx-remote-on.mp3', 1],
      'tv-off': ['cc-ps1-sfx-tv-off.mp3', 1],
    };
    const BIKE_LOOP_START = 4.605714;
    const BIKE_LOOP_END = 6.112653;
    const MUSIC_FADE_S = 1.5;

    function audioCtxOk() {
      return window.AudioContext || window.webkitAudioContext;
    }

    function armAudioSession() {
      const session = navigator.audioSession;
      if (!session) return;
      try {
        session.type = 'playback';
      } catch (_) {}
    }

    function silentUnlock(ctx) {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }

    function ensureAudio() {
      const AC = audioCtxOk();
      if (!AC) return null;
      if (state.audio && state.audio.ctx) {
        if (state.audio.ctx.state === 'suspended') state.audio.ctx.resume();
        return state.audio;
      }
      armAudioSession();
      const ctx = new AC();
      const master = ctx.createGain();
      const music = ctx.createGain();
      const sfx = ctx.createGain();
      music.gain.value = 1;
      sfx.gain.value = 1;
      master.gain.value = 1;
      music.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);
      state.audio = {
        ctx,
        master,
        music,
        sfx,
        bufs: {},
        pending: {},
        current: null,
        bike: null,
        skate: null,
        bikeOn: false,
        skateOn: false,
        blurred: false,
      };
      if (ctx.state === 'suspended') ctx.resume();
      preloadAudio();
      return state.audio;
    }


    function fetchGameAudio(url) {
      let resolved;
      try { resolved = new URL(url, location.href); }
      catch (_) { return Promise.reject(new Error('audio url')); }
      const path = resolved.pathname || '';
      const at = path.lastIndexOf('/assets/');
      const name = at >= 0 ? path.slice(at + '/assets/'.length) : '';
      if (resolved.origin !== location.origin || !name || name.indexOf('/') >= 0 || !name.endsWith('.mp3')) {
        return Promise.reject(new Error('audio url'));
      }
      return window.fetch(resolved.href);
    }

    function preloadAudio() {
      const a = state.audio;
      if (!a) return;
      const names = Object.keys(AUDIO_MUSIC)
        .map((k) => AUDIO_MUSIC[k])
        .concat(Object.keys(AUDIO_SFX).map((k) => AUDIO_SFX[k][0]))
        .concat([
          'cc-ps1-sfx-dirtbike.mp3',
          'cc-ps1-sfx-skate-roll.mp3',
          'cc-ps1-music-ending.mp3',
          'cc-ps1-sfx-tv-static.mp3',
        ]);
      names.forEach((name) => {
        if (a.bufs[name] || a.pending[name]) return;
        const url = themeAssetUrl(name);
        if (!url) return;
        a.pending[name] = true;
        fetchGameAudio(url)
          .then((res) => {
            if (!res.ok) throw new Error('missing');
            return res.arrayBuffer();
          })
          .then((raw) => a.ctx.decodeAudioData(raw))
          .then((buf) => {
            a.bufs[name] = buf;
            maybeStartMapMusic();
          })
          .catch(() => {})
          .finally(() => {
            a.pending[name] = false;
          });
      });
    }

    let audioUnlockRows = null;

    function dropAudioUnlock() {
      const a = state.audio;
      if (!a || !audioUnlockRows || a.ctx.state !== 'running') return;
      audioUnlockRows.forEach((row) => window.removeEventListener(row[0], row[1], row[2]));
      audioUnlockRows = null;
    }

    function maybeStartMapMusic() {
      const a = state.audio;
      if (!a || a.ctx.state !== 'running') return;
      const want = musicWanted();
      if (!want) return;
      if (a.current && a.current.id === want && !a.outgoing) return;
      playMusic(want, !!(a.current && a.current.id !== want));
    }

    function unlockAudio() {
      state.audioBlurred = false;
      if (state.audio) {
        state.audio.blurred = false;
        state.audio.resumeOnTap = false;
      }
      armAudioSession();
      const a = ensureAudio();
      if (!a) return;
      try {
        a.ctx.resume();
      } catch (_) {}
      try {
        silentUnlock(a.ctx);
      } catch (_) {}
      if (a.ctx.state === 'running') {
        dropAudioUnlock();
        maybeStartMapMusic();
        return;
      }
      const pending = a.ctx.resume();
      if (pending && pending.then) {
        pending.then(() => {
          if (!state.audio || state.audio.ctx.state !== 'running') return;
          dropAudioUnlock();
          maybeStartMapMusic();
        }).catch(() => {});
      }
    }

    function stopSource(node, when) {
      if (!node) return;
      try {
        node.stop(when || 0);
      } catch (_) {}
    }

    function playSfx(id) {
      if (state.pageHidden) return 0;
      const a = ensureAudio();
      const spec = AUDIO_SFX[id];
      if (!a || !spec) return 0;
      const buf = a.bufs[spec[0]];
      if (!buf) return 0;
      const src = a.ctx.createBufferSource();
      const gain = a.ctx.createGain();
      src.buffer = buf;
      gain.gain.value = spec[1];
      src.connect(gain);
      gain.connect(a.sfx);
      src.start(0);
      return buf.duration || 0;
    }

    // Portal clip is ~2.7s. GainNode ramps because iOS Safari ignores HTMLAudio.volume.
    // Fade in from silence, full by the doorway, fade out at the end of the clip.
    function playPortalSfx() {
      if (state.pageHidden || state._portalPlaying) return false;
      const a = ensureAudio();
      const spec = AUDIO_SFX.portal;
      if (!a || !spec) return false;
      const buf = a.bufs[spec[0]];
      if (!buf) return false;
      const src = a.ctx.createBufferSource();
      const gain = a.ctx.createGain();
      src.buffer = buf;
      const now = a.ctx.currentTime;
      const dur = buf.duration > 0.2 ? buf.duration : 2.7;
      const peak = spec[1];
      const fadeIn = Math.min(1.15, dur * 0.43);
      const fadeOut = Math.min(0.5, dur * 0.18);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + fadeIn);
      gain.gain.linearRampToValueAtTime(peak, now + Math.max(fadeIn + 0.05, dur - fadeOut));
      gain.gain.linearRampToValueAtTime(0.0001, now + dur);
      src.connect(gain);
      gain.connect(a.sfx);
      state._portalPlaying = true;
      src.onended = () => {
        state._portalPlaying = false;
      };
      src.start(now);
      try { src.stop(now + dur + 0.02); } catch (_) {}
      return true;
    }

    function duckMusic() {
      const a = state.audio;
      if (!a) return;
      const now = a.ctx.currentTime;
      const g = a.music.gain;
      const hold = arguments[0] || 0.4;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.6, now + 0.15);
      g.setValueAtTime(0.6, now + 0.15 + hold);
      g.linearRampToValueAtTime(1, now + 0.15 + hold + 0.4);
    }

    function notePowerLoss() {
      const dur = playSfx('power-loss');
      duckMusic(dur);
    }

    function spawnLoop(file, vol, loopStart, loopEnd, offset) {
      const a = ensureAudio();
      if (!a) return null;
      const buf = a.bufs[file];
      if (!buf) return null;
      const src = a.ctx.createBufferSource();
      const gain = a.ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      const end = Math.min(loopEnd || buf.duration, buf.duration);
      const startAt = Math.min(loopStart || 0, Math.max(0, end - 0.05));
      src.loopStart = startAt;
      src.loopEnd = Math.max(startAt + 0.05, end);
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(a.sfx);
      src.start(0, offset || 0);
      return { src, gain };
    }

    function fadeStop(entry, ms) {
      if (!entry) return;
      const a = state.audio;
      const now = a.ctx.currentTime;
      const sec = Math.max(0.005, (ms || 8) / 1000);
      try {
        entry.gain.gain.cancelScheduledValues(now);
        entry.gain.gain.setValueAtTime(Math.max(0.0001, entry.gain.gain.value), now);
        entry.gain.gain.linearRampToValueAtTime(0.0001, now + sec);
      } catch (_) {}
      stopSource(entry.src, now + sec + 0.01);
    }

    function updateRideLoops() {
      const a = state.audio;
      if (!a) return;
      const p = state.player;
      const holding = !!(state.keys.left || state.keys.right);
      const alive = state.running && !state.death && !state.ender && !a.blurred && p;
      const bikeOn = !!(alive && state.power === 'bike' && !state.mount && holding);
      if (bikeOn && !a.bikeOn) {
        a.bike = spawnLoop('cc-ps1-sfx-dirtbike.mp3', 0.85, BIKE_LOOP_START, BIKE_LOOP_END, 0);
        a.bikeOn = !!a.bike;
      } else if (!bikeOn && a.bikeOn) {
        fadeStop(a.bike, 8);
        a.bike = null;
        a.bikeOn = false;
      }
      const skateOn = !!(
        alive &&
        state.power === 'skate' &&
        !state.mount &&
        p.onGround &&
        holding
      );
      if (skateOn && !a.skateOn) {
        const buf = a.bufs['cc-ps1-sfx-skate-roll.mp3'];
        a.skate = buf ? spawnLoop('cc-ps1-sfx-skate-roll.mp3', 0.85, 0, buf.duration, 0) : null;
        a.skateOn = !!a.skate;
      } else if (!skateOn && a.skateOn) {
        stopSource(a.skate && a.skate.src);
        a.skate = null;
        a.skateOn = false;
      }
    }

    function equalRamp(fromNode, toNode) {
      const a = state.audio;
      const now = a.ctx.currentTime;
      const n = 24;
      const out = new Float32Array(n);
      const inn = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const th = t * (Math.PI / 2);
        out[i] = Math.max(0.0001, Math.cos(th));
        inn[i] = Math.max(0.0001, Math.sin(th));
      }
      try {
        fromNode.gain.cancelScheduledValues(now);
        toNode.gain.cancelScheduledValues(now);
        fromNode.gain.setValueCurveAtTime(out, now, MUSIC_FADE_S);
        toNode.gain.setValueCurveAtTime(inn, now, MUSIC_FADE_S);
      } catch (_) {}
    }

    function startMusicNode(id, gainValue) {
      const a = state.audio;
      if (!a || state.pageHidden || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return null;
      const file = AUDIO_MUSIC[id];
      const buf = file && a.bufs[file];
      if (!buf) return null;
      const src = a.ctx.createBufferSource();
      const gain = a.ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = buf.duration;
      gain.gain.value = gainValue;
      src.connect(gain);
      gain.connect(a.music);
      src.start(0);
      return { id, src, gain };
    }

    function stopMusicEntry(entry, delay) {
      if (!entry) return;
      stopSource(entry.src, state.audio.ctx.currentTime + (delay || 0));
    }

    function playMusic(id, fadeIn) {
      const a = ensureAudio();
      if (!a || !id || a.ctx.state !== 'running') return;
      if (a.current && a.current.id === id && !a.outgoing) return;
      if (a.outgoing) {
        stopMusicEntry(a.outgoing, 0);
        a.outgoing = null;
      }
      const next = startMusicNode(id, fadeIn ? 0.0001 : 1);
      if (!next) return;
      if (fadeIn && a.current) {
        equalRamp(a.current.gain, next.gain);
        const old = a.current;
        a.outgoing = old;
        stopMusicEntry(old, MUSIC_FADE_S + 0.03);
        a.ctx.setTimeout = a.ctx.setTimeout;
        const doneAt = a.ctx.currentTime + MUSIC_FADE_S + 0.05;
        old.stopAt = doneAt;
      } else if (a.current) {
        stopMusicEntry(a.current, 0);
      }
      a.current = next;
    }

    function stopMapMusicNow() {
      const a = state.audio;
      if (!a) return;
      stopMusicEntry(a.current, 0);
      stopMusicEntry(a.outgoing, 0);
      a.current = null;
      a.outgoing = null;
    }

    function endingBufSource(file, vol, loop) {
      const a = state.audio;
      const buf = a && a.bufs[file];
      if (!a || !buf || a.ctx.state !== 'running') return null;
      const src = a.ctx.createBufferSource();
      const gain = a.ctx.createGain();
      src.buffer = buf;
      if (loop) {
        src.loop = true;
        src.loopStart = 0;
        src.loopEnd = buf.duration;
      }
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(loop ? a.sfx : a.music);
      src.start(0);
      return { src, gain, stopped: false };
    }

    function endingGain(node, value) {
      if (!node || node.stopped) return;
      try {
        node.gain.gain.value = Math.max(0.0001, value);
      } catch (_) {}
    }

    function endingStop(node) {
      if (!node || node.stopped) return;
      node.stopped = true;
      stopSource(node.src, 0);
    }

    function stopEndingAudio() {
      const snd = state.ender && state.ender.snd;
      if (!snd) return;
      endingStop(snd.music);
      endingStop(snd.static);
      state.ender.snd = null;
    }

    function syncEndingAudio(prev, t) {
      const a = ensureAudio();
      if (!a || a.ctx.state !== 'running') return;
      const en = state.ender;
      if (!en) return;
      if (!en.snd) en.snd = {};
      const snd = en.snd;
      if (!snd.music) snd.music = endingBufSource('cc-ps1-music-ending.mp3', 0.0001, false);
      if (snd.music && !snd.music.stopped) {
        let g = 1;
        if (t < 1500) g = Math.sin((t / 1500) * (Math.PI / 2));
        else if (t >= 13120) g = 0;
        else if (t >= 9290) g = Math.cos(((t - 9290) / (13120 - 9290)) * (Math.PI / 2));
        endingGain(snd.music, g);
        if (t >= 13120) endingStop(snd.music);
      }
      if (prev < 2880 && t >= 2880) playSfx('coffee-sip');
      if (prev < 5880 && t >= 5880) playSfx('remote-on');
      if (prev < 12600 && t >= 12600) playSfx('tv-off');
      if (t >= 5880 && !snd.static) snd.static = endingBufSource('cc-ps1-sfx-tv-static.mp3', 0.0001, true);
      if (snd.static && !snd.static.stopped) {
        let g = 0.85;
        if (t < 5910) g = 0.85 * ((t - 5880) / 30);
        else if (t >= 12650) g = 0;
        else if (t >= 12600) g = 0.85 * (1 - (t - 12600) / 50);
        endingGain(snd.static, g);
        if (t >= 12650) endingStop(snd.static);
      }
    }

    function fadeMusicOut() {
      const a = state.audio;
      if (!a || !a.current) return;
      const now = a.ctx.currentTime;
      try {
        a.current.gain.gain.cancelScheduledValues(now);
        a.current.gain.gain.setValueAtTime(Math.max(0.0001, a.current.gain.gain.value), now);
        a.current.gain.gain.linearRampToValueAtTime(0.0001, now + MUSIC_FADE_S);
      } catch (_) {}
      stopMusicEntry(a.current, MUSIC_FADE_S + 0.03);
      a.outgoing = a.current;
      a.current = null;
    }

    function musicWanted() {
      if (!state.running || state.intro || state.ender || state._won) return null;
      const p = state.player;
      const mid = p ? p.x + p.w * 0.5 : 0;
      if (state.cityOrigin) {
        const fadeW = Math.max(WORLD_BLEND_W_MIN, Math.round((viewW() || 390) * WORLD_BLEND_SCREENS));
        if (state.enteredCity || mid >= state.cityOrigin - fadeW) return 'city';
      }
      if (state.enteredJungle || (state.blend && mid >= state.blend.start)) return 'jungle';
      return 'desert';
    }

    function updateGameAudio() {
      if (state.pageHidden) return;
      const a = state.audio;
      if (!a || a.resumeOnTap) return;
      if (a.ctx.state === 'suspended') a.ctx.resume();
      const want = musicWanted();
      if (!want) {
        if (a.current) fadeMusicOut();
      } else if (!a.current || a.current.id !== want) {
        playMusic(want, !!a.current);
      }
      if (a.outgoing && a.outgoing.stopAt && a.ctx.currentTime >= a.outgoing.stopAt) {
        a.outgoing = null;
      }
      updateRideLoops();
    }

    function audioBeginRun() {
      unlockAudio();
      const a = state.audio;
      if (!a) return;
      stopMusicEntry(a.current, 0);
      stopMusicEntry(a.outgoing, 0);
      fadeStop(a.bike, 5);
      stopSource(a.skate && a.skate.src);
      a.current = null;
      a.outgoing = null;
      a.bike = null;
      a.bikeOn = false;
      a.skate = null;
      a.skateOn = false;
      a.music.gain.cancelScheduledValues(a.ctx.currentTime);
      a.music.gain.value = 1;
      if (a.ctx.state === 'running') {
        const forced = state.enteredCity ? 'city' : state.enteredJungle ? 'jungle' : 'desert';
        const node = startMusicNode(forced, 1);
        if (node) a.current = node;
      }
    }

    function audioStopAll() {
      const a = state.audio;
      if (!a) return;
      stopEndingAudio();
      stopMusicEntry(a.current, 0);
      stopMusicEntry(a.outgoing, 0);
      fadeStop(a.bike, 5);
      stopSource(a.skate && a.skate.src);
      a.current = null;
      a.outgoing = null;
      a.bike = null;
      a.bikeOn = false;
      a.skate = null;
      a.skateOn = false;
    }

    function audioOnScreen(actor) {
      if (!actor) return false;
      const camX = state.camsX || 0;
      const camY = state.camsY || 0;
      const vw = worldViewW();
      const vh = worldViewH();
      const left = actor.x - camX;
      const top = actor.y - camY;
      const w = actor.w || 8;
      const h = actor.h || 8;
      return left + w > 0 && left < vw && top + h > 0 && top < vh;
    }

    function noteCheetahHeard(ch) {
      if (!ch || ch.dead || ch._heard || !audioOnScreen(ch)) return;
      ch._heard = true;
      playSfx('cheetah');
    }

    function noteDogHeard(dog) {
      if (!dog || dog.dead || dog._heard || !audioOnScreen(dog)) return;
      dog._heard = true;
      playSfx('dog');
    }

    audioUnlockRows = [
      ['pointerdown', unlockAudio, { passive: true }],
      ['touchstart', unlockAudio, { passive: true }],
      ['keydown', unlockAudio, undefined],
      ['touchend', unlockAudio, { capture: true, passive: true }],
      ['pointerup', unlockAudio, { capture: true, passive: true }],
      ['click', unlockAudio, { capture: true, passive: true }],
      ['keydown', unlockAudio, { capture: true }],
    ];
    audioUnlockRows.forEach((row) => window.addEventListener(row[0], row[1], row[2]));
    function shiftHiddenClocks(gap) {
      if (!gap || gap < 0) return;
      if (state.levelStartedAt) state.levelStartedAt += gap;
      if (state.doorClockAt) state.doorClockAt += gap;
      if (state.startedAt) state.startedAt += gap;
      if (state.invulnUntil) state.invulnUntil += gap;
      if (state.chocolateUntil) state.chocolateUntil += gap;
      if (state.pickupGlowUntil) state.pickupGlowUntil += gap;
      if (state.jumpBufferUntil) state.jumpBufferUntil += gap;
      if (state.lastGroundedAt) state.lastGroundedAt += gap;
      if (state.hintUntil) state.hintUntil += gap;
      if (state.livesPulseUntil) state.livesPulseUntil += gap;
      if (state.banner && state.banner.until) state.banner.until += gap;
    }

    function pauseForPageHide() {
      if (state.pageHidden) return;
      state.pageHidden = true;
      state._hiddenAt = Date.now();
      const a = state.audio;
      if (!a || !a.ctx) return;
      a.wasPlaying = !!(a.current);
      a.blurred = true;
      if (a.master && a._hideGain == null) a._hideGain = a.master.gain.value;
      if (a.master) a.master.gain.value = 0;
      try {
        a.ctx.suspend();
      } catch (_) {}
    }

    function resumeFromPageHide() {
      if (!state.pageHidden) return;
      const gap = Date.now() - (state._hiddenAt || Date.now());
      state.pageHidden = false;
      state.lastTs = 0;
      shiftHiddenClocks(gap);
      const a = state.audio;
      if (!a || !a.ctx) return;
      a.blurred = false;
      if (a.master && a._hideGain != null) {
        a.master.gain.value = a._hideGain;
        a._hideGain = null;
      }
      const done = () => {
        a.resumeOnTap = a.ctx.state !== 'running';
        if (!a.resumeOnTap && a.wasPlaying) maybeStartMapMusic();
      };
      let pending = null;
      try {
        pending = a.ctx.resume();
      } catch (_) {
        a.resumeOnTap = true;
        return;
      }
      if (pending && pending.then) pending.then(done).catch(() => { a.resumeOnTap = true; });
      else done();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') pauseForPageHide();
      else resumeFromPageHide();
    });
    window.addEventListener('pagehide', pauseForPageHide);
    window.addEventListener('pageshow', resumeFromPageHide);
    window.addEventListener('blur', pauseForPageHide);
    window.addEventListener('focus', resumeFromPageHide);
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
          showPanel('YOU WIN', 'CODE COMING SOON', {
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
          state.desertSky,
          state.desertPyramids,
          state.desertDunes,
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
