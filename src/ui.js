'use strict';
const RESULT_LINES = {
  lost: "Je l' ti neugodno?",
  won: 'UBIO SI DINU MERLINA!',
};

class Renderer extends StageArt {
  draw(w, h, ui) {
    this.ui = ui;
    this.w = w;
    this.h = h;
    this.buttons = [];
    if (!ui.run) this.menu();
    else {
      this.drawStage(ui.run);
      if (ui.screen === 'play') this.hud(ui.run);
    }
    if (ui.screen !== 'menu' && ui.screen !== 'play') {
      this.buttons = [];
      this.box(0, 0, w, h, '#040914de');
      this.panel(ui.screen);
    }
    return this.buttons;
  }

  meter(x, y, width, h, frac, col) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.23, 1, 0, 0);
    this.box(-3, -3, width + 6, h + 6, INK);
    this.box(0, 0, width, h, '#3a3643');
    this.box(0, 0, width * frac, h, col);
    this.box(0, 0, width * frac, h * 0.2, '#ffffff70');
    for (let i = 1; i < 10; i++) this.box(width * i * 0.1, 0, 1.5, h, '#00000b66');
    c.restore();
  }

  hud(g) {
    const { c, w, h, ui } = this,
      p = g.player;
    const v = this.viewport(w, h, ui.touch);
    const top = Math.max(ui.safeY + 7, Math.min(26, h * 0.033));
    const margin = Math.max(ui.safeX + 8, w * 0.024);
    const small = w < 650,
      s = clamp(Math.min(h / 780, w / 1170), small ? 0.53 : 0.62, 1.45);
    const size = clamp(h * 0.066, 40, 60);
    this.box(0, 0, w, top + s * 153, this.grad(0, 0, 0, top + s * 153, '#030915ec', '#050a14ac', '#040a1700'));
    const left = { align: 'left', stroke: 4 };
    c.save();
    c.translate(margin, top);
    c.scale(s, s);
    this.shape([4, 0, 90, 0, 74, 91, 0, 91, 0, 4], GOLD, INK, 4);
    c.save();
    this.shape([7, 4, 85, 4, 71, 87, 4, 87, 4, 7], INK);
    c.clip();
    this.box(0, 0, 90, 91, this.grad(0, 0, 79, 80, '#116486', '#09223a', '#ef6027'));
    c.imageSmoothingQuality = 'medium';
    c.drawImage(this.images.portrait, -0.5, -1, 84, 101);
    c.restore();
    this.label('ERNEST', 99, 15, 31, PAPER, left);
    const length = small ? 202 : 251;
    this.label(p.hp + ' / ' + p.maxHp, 98 + length, 18, 18, PAPER, { align: 'right', stroke: 3 });
    this.meter(98, 37, length, 20, p.hp / p.maxHp, p.hp < 30 ? '#ff4036' : GOLD);
    this.meter(144, 68, length - 52, 12, p.fury / 100, BLUE);
    this.label('FURY', 87, 75, 19, BLUE, left);
    if (p.fury === 100) this.label('READY', 100 + length * 0.57, 75, 19, PAPER, { stroke: 3 });
    this.meter(
      144,
      93,
      length - 52,
      8,
      p.rage > 0 ? p.rage / RAGE_TIME : 1 - p.rageCool / RAGE_COOL,
      p.rage > 0 ? '#ff4a12' : p.rageCool ? '#8d5b45' : '#ff9a3a'
    );
    this.label('POWER', 87, 98, 15, '#ff9a3a', left);
    if (p.weapon) {
      this.label(ITEMS[p.weapon].label.toUpperCase() + '  ×' + p.uses, 3, 121, 22, ITEMS[p.weapon].color, left);
    }
    c.restore();

    const toolCount = ui.touch || w < 820 ? 1 : 2.22;
    const scoreX = w - margin - size * toolCount - 13;
    this.label('SCORE', scoreX, top + size * 0.21, clamp(s * 15, 10, 21), GOLD, {
      align: 'right',
      upright: true,
      space: 1.8,
      stroke: 3,
    });
    this.label(String(g.score).padStart(6, '0'), scoreX, top + size * 0.75, clamp(s * 32, 18, 44), PAPER, {
      align: 'right',
      space: 1,
      stroke: 4,
    });
    this.utility(top, margin, size, true);

    const stageY = small ? top + 81 : top + 15 * s;
    const unit = clamp(Math.min(w / 980, h / 636), 0.62, 1.5);
    this.label(
      'STAGE 0' + (g.stage + 1) + '   /   ' + g.level.name.toUpperCase(),
      w / 2,
      stageY,
      23 * unit,
      PAPER,
      { stroke: 4 }
    );
    if (g.boss) {
      const width = 226 * unit;
      const god = g.boss.type === 3;
      this.label(god ? 'DIO MERLIN' : 'THE MAESTRO', w / 2, stageY + 27 * unit, 18 * unit, god ? GOLD : '#ff6095', {
        stroke: 4,
        space: 1,
      });
      this.meter(
        (w - width) * 0.5,
        stageY + 43 * unit,
        width,
        11 * unit,
        g.boss.hp / g.boss.maxHp,
        god ? '#ffb11a' : '#ff346b'
      );
    } else {
      this.label(
        'WAVE  0' + (g.wave + 1) + ' / 0' + g.level.waves.length,
        w / 2,
        stageY + 25 * unit,
        16 * unit,
        GOLD,
        { stroke: 4, space: 1.8 }
      );
    }
    if (g.combo > 1) {
      const x = margin + 55 * unit,
        y = top + Math.max(103, 164 * s);
      c.save();
      c.translate(x, y);
      c.rotate(-0.1);
      this.label('×' + g.combo, 0, 0, 53 * unit, GOLD, { stroke: 6 });
      this.label('HITS', 0, 32 * unit, 20 * unit, PAPER, { stroke: 3, space: 1 });
      c.restore();
    }
    const mid = v.top + 169 * v.scale;
    if (g.phase === 'walk') {
      const x = w - margin - 78 * unit + Math.sin(ui.clock * 6) * 6;
      this.brush(x, mid, 143 * unit, 52 * unit, GOLD);
      this.label('GO', x - 19 * unit, mid, 34 * unit, INK);
      this.icon('arrow', x + 28 * unit, mid, 33 * unit, INK, true);
    } else if (g.banner > 0.01 || g.phase === 'clear') {
      const title =
        g.phase === 'clear'
          ? 'STAGE CLEAR'
          : g.ride
            ? 'FULL THROTTLE'
            : g.boss
              ? g.boss.type === 3
                ? 'FINAL BOSS'
                : 'BOSS FIGHT'
              : g.wave
              ? 'WAVE 0' + (g.wave + 1)
              : 'FIGHT!';
      const y = Math.max(mid, stageY + unit * (g.boss ? 112 : 92));
      c.save();
      c.translate(w * 0.5, y);
      c.rotate(-0.05);
      c.globalAlpha = g.phase === 'clear' ? 1 : clamp(g.banner * 3, 0, 1);
      const m = unit * (1 + Math.max(0, g.banner - 1.4) * 0.8);
      this.brush(0, 0, (title.length * 31 + 60) * m, 64 * m, INK);
      this.label(title, 0, 3 * m, 52 * m, GOLD);
      c.restore();
    }

    if (ui.touch) this.pad(g);
    else if (g.time < 9 && g.stage === 0 && w >= 650) {
      c.save();
      c.globalAlpha = clamp(9 - g.time, 0, 1);
      const k = clamp(w / 1260, 0.72, 1.4);
      c.translate(w / 2, h - 25 * k);
      c.scale(k, k);
      this.box(-385, -19, 770, 38, '#070a149c');
      this.label('WASD  Move      J  Attack      K  Jump      L  Fury      I  Power      ESC  Pause', 0, 0, 17, PAPER, {
        upright: true,
        space: 0.85,
      });
      c.restore();
    }
  }

  pad(g) {
    const { w, h, c, ui } = this;
    const portrait = w / h < 0.94;
    const r = Math.min(w * 0.157, portrait ? h * 0.091 : h * 0.151, 91);
    const y = h - r * (portrait ? 1.85 : 1.38) - ui.safeBottom,
      x = ui.safeX + r * 1.42;
    this.target('move', 'Move', x, y, r * 2.68, r * 2.68);
    this.ellipse(x, y, r, r, '#080f20a8', '#e0eaf7aa', 2);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(x, y);
      c.rotate((i * TAU) / 4);
      this.shape([-r * 0.12, -r * 0.69, 0, -r * 0.84, r * 0.12, -r * 0.69], '#f0f9ffd4');
      c.restore();
    }
    const ax = x + ui.stick.x * r * 0.57,
      ay = y + ui.stick.y * r * 0.57;
    this.ellipse(ax, ay, r * 0.46, r * 0.46, '#f1f3fa47', '#f1faffdb', 2);
    const right = w - ui.safeX - r * 1.02;
    const attackY = y + 0.32 * r;
    for (const [id, icon, xx, yy, f, col] of [
      ['attack', 'fist', right, attackY, 0.703, GOLD],
      ['jump', 'jump', right - 1.42 * r, attackY + 0.035 * r, 0.541, PAPER],
      ['fury', 'bolt', right - 0.5 * r, attackY - 1.29 * r, 0.5, BLUE],
      ['power', 'flame', right - 1.68 * r, attackY - 1.1 * r, 0.44, '#ff8a2a'],
    ]) {
      const rr = r * f;
      const level =
        id === 'fury' ? g.player.fury / 100 : id === 'power' ? 1 - g.player.rageCool / RAGE_COOL : 1;
      const held = ui.held[id],
        lit = level >= 1;
      this.target(
        id,
        { fury: 'Fury', jump: 'Jump', power: 'Power up', attack: 'Attack' }[id],
        xx,
        yy,
        rr * 2.12,
        rr * 2.12
      );
      this.ellipse(xx, yy, rr, rr, held ? col : '#071122cf', lit ? col : '#aaa9', 2.4);
      this.ellipse(xx, yy, rr * 0.87, rr * 0.87, lit ? col + '38' : '#adadde1a');
      if (!lit) {
        c.beginPath();
        c.arc(xx, yy, rr, -Math.PI / 2, TAU * level - Math.PI / 2);
        c.strokeStyle = col;
        c.lineWidth = 4;
        c.stroke();
      }
      this.icon(icon, xx, yy, rr * 1.04, held ? INK : lit ? col : '#cbe1e6ab', true);
    }
  }

  panel(screen) {
    const { w, h, ui, c } = this,
      g = ui.run;
    const touch = ui.touch;
    const paused = screen === 'pause',
      help = screen === 'help',
      upgrade = screen === 'upgrade';
    const cx = w * 0.5,
      cy = h * 0.5;
    const u = Math.min(
      (w - 24) / (help ? 564 : 524),
      (h - ui.safeY - ui.safeBottom - 20) / (help ? 516 : 496),
      1.5
    );
    const title = {
      pause: 'Paused',
      help: 'How to play',
      upgrade: 'Power up',
      lost: 'Knocked out',
      won: 'Victory!',
    }[screen];
    const x = (n) => cx + n * u,
      y = (n) => cy + n * u;
    const text = (str, dy, size, color = PAPER, opts = {}) =>
      this.label(str, x(0), y(dy), size * u, color, opts);
    const head = paused ? -152 : -195;
    this.brush(cx, y(head), u * (title.length * 29 + 104), u * 71, GOLD);
    c.save();
    c.translate(cx, y(head));
    c.rotate(-0.04);
    this.label(title.toUpperCase(), 0, 2 * u, u * 54, INK);
    c.restore();
    const button = (id, str, dy, important, icon) =>
      this.action(id, str, cx, y(dy), u * (important ? 320 : 294), u * (important ? 73 : 47), important, icon);
    if (help) {
      const rows = touch
        ? [
            ['Left stick', 'Move along and across the street'],
            ['Fist', 'Hold to chain attacks'],
            ['Arrow', 'Jump or dodge a shockwave'],
            ['Jump + fist', 'Flying kick'],
            ['Bolt', 'Unleash Fury when fully charged'],
            ['Flame', 'Power up for harder hits'],
          ]
        : [
            ['WASD / Arrows', 'Move in four directions'],
            ['J', 'Hold to chain attacks'],
            ['K / Space', 'Jump or dodge a shockwave'],
            ['Jump + J', 'Flying kick'],
            ['L', 'Unleash Fury when fully charged'],
            ['I', 'Power up for harder hits'],
          ];
      rows.forEach(([key, label], i) => {
        const yy = y(-108 + i * 36);
        this.label(key.toUpperCase(), x(-245), yy, u * 19, GOLD, { align: 'left' });
        this.label(label, x(-78), yy, u * 19, PAPER, { align: 'left', upright: true, sx: 0.94 });
        this.box(x(-246), yy + 18 * u, 492 * u, 1, '#efeeff36');
      });
      text('Walk over weapons, burek and coffee to collect them.', 124, 18, BLUE, { upright: true });
      text('Clear each wave, then follow the arrow to advance.', 151, 18, BLUE, { upright: true });
      button('back', 'Got it', 215, true);
    } else if (paused) {
      text(g.level.name.toUpperCase() + '   /   WAVE 0' + (g.wave + 1), -79, 19, PAPER, { space: 2 });
      button('resume', 'Resume', 8, true, 'play');
      button('help', 'How to play', 89, false, 'gamepad');
      button('home', 'End run', 157, false);
      const size = clamp(u * 45, 40, 62);
      this.utility(Math.max(10, ui.safeY + 5), Math.max(ui.safeX + 12, w * 0.03), size);
    } else if (upgrade) {
      text('CHOOSE AN UPGRADE FOR THE REST OF YOUR RUN', -121, 17, PAPER, { space: 0.55 });
      PERKS.forEach(({ name, text, icon }, i) => {
        const yy = y(-51 + i * 97);
        const hot = this.target('perk' + i, name + ' · ' + text, cx, yy, 460 * u, 84 * u);
        const left = x(-226);
        this.shape(
          [left + 12 * u, yy - 41 * u, x(230), yy - 41 * u, x(217), yy + 41 * u, left - 4 * u, yy + 41 * u],
          hot ? '#402910' : '#101c2a',
          hot ? GOLD : '#627085',
          2
        );
        this.icon(icon, x(-177), yy, 43 * u, GOLD, true);
        this.label(name.toUpperCase(), x(-135), yy - u * 12, u * 26, PAPER, { align: 'left' });
        this.label(text, x(-135), yy + u * 15, u * 17, BLUE, { align: 'left', upright: true, sx: 0.98 });
        this.icon('chevron', x(180), yy, 24 * u, hot ? GOLD : PAPER);
      });
      text('NEXT   /   ' + STAGES[g.stage + 1].name.toUpperCase(), 224, 19, GOLD, { space: 1.3 });
    } else {
      text(RESULT_LINES[screen], -125, 34, PAPER, { stroke: 4 });
      text(ui.newBest ? 'NEW BEST SCORE' : 'SCORE', -76, 20, GOLD, { space: 3 });
      text(String(g.score).padStart(6, '0'), -25, 59);
      text(g.kos + ' KOs      /      ' + g.bestCombo + ' HIT COMBO', 34, 20, BLUE, { space: 1 });
      button('start', 'Play again', 119, true, 'play');
      button('home', 'Main menu', 198, false);
    }
  }
}
