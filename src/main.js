'use strict';
(() => {
  const canvas = document.querySelector('#scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const controls = document.querySelector('#controls');
  const status = document.querySelector('#status');
  const loader = document.querySelector('#loading');
  const images = {},
    renderer = new Renderer(ctx, images),
    sound = new Sound();
  const held = {},
    keys = new Set(),
    pressed = new Map(),
    stick = { x: 0, y: 0 };
  function read(key) {
    try {
      return +localStorage.getItem('street-fury-' + key) || 0;
    } catch {
      return 0;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem('street-fury-' + key, value);
    } catch {}
  }
  const root = document.documentElement;
  const fullRequest = root.requestFullscreen || root.webkitRequestFullscreen;
  const ui = {
    clock: 0,
    screen: 'menu',
    best: read('best'),
    muted: !!read('muted'),
    run: null,
    touch: matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0,
    still: matchMedia('(prefers-reduced-motion:reduce)').matches,
    fullAvailable: !!fullRequest && document.fullscreenEnabled !== false,
    full: false,
    held,
    stick,
  };
  sound.mute(ui.muted);
  let w,
    h,
    ratio,
    ready = false,
    dirty = true,
    oldLayout = '',
    last = 0,
    painted = 0,
    lag = 0;
  let bufferJump = 0,
    bufferAttack = 0,
    bufferFury = 0,
    bufferPower = 0;

  function resize() {
    if (pressed.size) clearInput();
    const safe = getComputedStyle(controls);
    ui.safeY = parseFloat(safe.paddingTop) || 0;
    ui.safeX = parseFloat(safe.paddingLeft) || 0;
    ui.safeBottom = parseFloat(safe.paddingBottom) || 0;
    w = Math.max(1, controls.clientWidth);
    h = Math.max(1, controls.clientHeight);
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2900000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ui.full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    dirty = true;
    oldLayout = '';
    if (ready) render();
  }

  // Canvas handles the artwork. Native buttons provide focus, labels and hit targets.
  function render() {
    const buttons = renderer.draw(w, h, ui);
    const layout = ui.screen + ui.touch + ui.muted + ui.full;
    if (layout !== oldLayout) {
      controls.replaceChildren();
      for (const b of buttons) {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = b.name;
        el.dataset.id = b.id;
        el.setAttribute('aria-label', b.name);
        Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
        controls.append(el);
      }
      oldLayout = layout;
    }
    dirty = false;
  }

  function clearInput() {
    keys.clear();
    pressed.clear();
    stick.x = stick.y = bufferAttack = bufferJump = bufferFury = bufferPower = 0;
    for (const k of Object.keys(held)) held[k] = false;
  }
  function screen(name) {
    clearInput();
    ui.hot = '';
    ui.screen = name;
    sound.music(ui.run ? 'gameplay' : 'menu');
    dirty = true;
    status.textContent = {
      menu: 'Ernest Street Fury. Press Enter to start.',
      play: ui.run?.level.name + '. Move with arrow keys, hold J to attack, K to jump, L for Fury, I to power up.',
      pause: 'Game paused',
      help: 'Move in four directions. Hold J to attack, K to jump, L for Fury, I to power up. Walk over items to collect them.',
      upgrade: 'Choose an upgrade with keys 1 to 3.',
      lost: 'Knocked out. ' + RESULT_LINES.lost + ' Score ' + ui.run?.score,
      won: 'VICTORY! ' + RESULT_LINES.won + ' Score ' + ui.run?.score,
    }[name];
    render();
  }
  function pause() {
    if (ui.screen === 'play') screen('pause');
  }
  function perform(id) {
    sound.unlock();
    switch (id) {
      case 'start':
        ui.newBest = false;
        ui.run = new Fight((name) => sound.play(name), renderer.viewport(w, h, ui.touch).width);
        sound.music('gameplay', true);
        screen('play');
        return;
      case 'pause':
        pause();
        break;
      case 'resume':
        screen('play');
        break;
      case 'home':
        ui.run = null;
        screen('menu');
        break;
      case 'help':
        screen('help');
        break;
      case 'back':
        screen(ui.run ? 'pause' : 'menu');
        break;
      case 'sound':
        ui.muted = !ui.muted;
        sound.mute(ui.muted);
        save('muted', +ui.muted);
        dirty = true;
        break;
      case 'full':
        if (fullRequest) {
          const result = ui.full
            ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
            : fullRequest.call(root);
          result?.catch(() => {
            ui.fullAvailable = false;
            oldLayout = '';
            dirty = true;
          });
        }
        break;
      case 'perk0':
      case 'perk1':
      case 'perk2':
        ui.run.upgrade(+id.slice(-1));
        screen('play');
        break;
      default:
        return;
    }
    sound.play('select');
  }
  function action(id) {
    if (id === 'jump') bufferJump = 0.145;
    if (id === 'fury') bufferFury = 0.18;
    if (id === 'power') bufferPower = 0.18;
    if (id === 'attack') bufferAttack = 0.21;
  }

  function joystick(e) {
    const b = renderer.buttons.find((b) => b.id === 'move');
    if (!b) return;
    const dx = e.clientX - b.x - b.w / 2,
      dy = e.clientY - b.y - b.h / 2;
    const length = Math.hypot(dx, dy);
    const mult = length < b.w * 0.05 ? 0 : 1 / Math.max(length, b.w * 0.21);
    stick.x = dx * mult;
    stick.y = dy * mult;
  }
  controls.addEventListener('pointerdown', (e) => {
    if (!ready || e.button !== 0) return;
    sound.unlock();
    const id = e.target.dataset.id;
    if (e.pointerType === 'touch' && !ui.touch && ui.screen === 'play') {
      ui.touch = true;
      dirty = true;
    }
    if (!['move', 'jump', 'attack', 'fury', 'power'].includes(id)) return;
    e.preventDefault();
    e.target.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, id);
    if (id === 'move') joystick(e);
    else {
      held[id] = true;
      action(id);
    }
  });
  controls.addEventListener('pointermove', (e) => {
    if (pressed.get(e.pointerId) === 'move') joystick(e);
    else if (e.pointerType === 'mouse') {
      const hot = e.target.dataset.id || '';
      if (ui.hot !== hot) {
        ui.hot = hot;
        dirty = true;
      }
    }
  });
  function release(e) {
    const id = pressed.get(e.pointerId);
    if (!id) return;
    pressed.delete(e.pointerId);
    if (id === 'move') stick.x = stick.y = 0;
    else held[id] = false;
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    controls.addEventListener(type, release);
  controls.addEventListener('click', (e) => {
    const id = e.target.dataset.id;
    if (!id) return;
    if (['attack', 'jump', 'fury', 'power'].includes(id)) {
      if (!e.detail) action(id);
    } else perform(id);
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (!ready || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.code;
    if (e.target.tagName === 'BUTTON' && (k === 'Enter' || k === 'Space') && ui.screen !== 'play') return;
    if (!['Tab', 'ShiftLeft', 'ShiftRight'].includes(k) && !k.startsWith('F')) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'KeyM') return perform('sound');
    if (k === 'KeyF') return perform('full');
    if (ui.screen === 'play') {
      if (k === 'Escape' || k === 'KeyP') return perform('pause');
      if (k === 'KeyK' || k === 'Space') action('jump');
      if (k === 'KeyL') action('fury');
      if (k === 'KeyI') action('power');
      if (k === 'KeyJ') action('attack');
      if (ui.touch && ['KeyW', 'KeyA', 'KeyJ', 'ArrowLeft', 'ArrowRight', 'KeyD'].includes(k)) {
        ui.touch = false;
        dirty = true;
      }
    } else if (ui.screen === 'help' && ['Enter', 'Escape', 'Space'].includes(k)) perform('back');
    else if (ui.screen === 'pause' && ['Enter', 'Escape', 'KeyP', 'Space'].includes(k)) perform('resume');
    else if (ui.screen === 'upgrade' && /^Digit[123]$/.test(k)) perform('perk' + (Number(k[5]) - 1));
    else if (['menu', 'won', 'lost'].includes(ui.screen) && (k === 'Enter' || k === 'Space')) perform('start');
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    clearInput();
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    sound.away = document.hidden;
    sound.tune();
    if (document.hidden) pause();
  });
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  document.addEventListener('webkitfullscreenchange', resize);

  function step(dt) {
    const game = ui.run;
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    let x = stick.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
    let y = stick.y + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp');
    const magnitude = Math.max(1, Math.hypot(x, y));
    const command = {
      x: x / magnitude,
      y: y / magnitude,
      attack: held.attack || keys.has('KeyJ') || bufferAttack > 0,
      jump: bufferJump > 0,
      fury: bufferFury > 0,
      power: bufferPower > 0,
    };
    const prev = game.player.attack,
      canAct = game.freeze <= 0;
    game.tick(dt, command, renderer.viewport(w, h, ui.touch).width);
    if (canAct) {
      bufferJump = game.player.z > 0 ? 0 : bufferJump - dt;
      bufferAttack = game.player.attack !== prev && game.player.attack ? 0 : bufferAttack - dt;
      bufferFury = game.player.attack?.kind === 'fury' ? 0 : bufferFury - dt;
      bufferPower = game.player.rageCool ? 0 : bufferPower - dt;
    }
    if (game.score > ui.best) {
      ui.best = game.score;
      ui.newBest = true;
      save('best', ui.best);
    }
    if (['upgrade', 'lost', 'won'].includes(game.phase)) {
      if (game.phase === 'lost') sound.play('lost');
      screen(game.phase);
    }
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.075);
    ui.clock += dt;
    last = now;
    if (ui.screen === 'play') {
      lag += dt;
      while (lag >= 1 / 120 && ui.screen === 'play') {
        step(1 / 120);
        lag -= 1 / 120;
      }
      dirty = true;
    }
    if (dirty || (ui.screen === 'menu' && !ui.still && now - painted >= 33)) {
      render();
      painted = now;
    }
    requestAnimationFrame(loop);
  }

  async function boot() {
    await Promise.all(
      ['cover', 'title', 'old-town', 'garage', 'motion', 'items', 'encore', 'hero', 'portrait', 'rivals'].map(
        async (name) => {
          const image = (images[name] = new Image());
          await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = window.GAME_ART?.[name] || 'assets/' + name + '.webp';
          });
        }
      )
    );
    if (document.fonts) await document.fonts.load('900 36px Game').catch(() => {});
    resize();
    ready = true;
    loader.hidden = true;
    screen('menu');
    requestAnimationFrame(loop);
  }
  boot().catch((error) => {
    loader.textContent = 'Could not load the game. Check the assets folder and reload.';
    console.error(error);
  });
})();
