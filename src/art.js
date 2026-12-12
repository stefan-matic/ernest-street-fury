'use strict';
const INK = '#080e18',
  PAPER = '#fff6df',
  GOLD = '#ffbf18',
  BLUE = '#52edfa';
const TAU = 2 * Math.PI;
const icons = {
  trophy: 'M6 3H18V8C18 13 15 16 12 16S6 13 6 8Z M6 5H2V7Q2 12 7 12M18 5H22V7Q22 12 17 12 M12 16V21 M7 21H17',
  music: 'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 5.5Q25 12 19 18.5',
  mute: 'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M21 10L16 15',
  expand: 'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
  shrink: 'M4 9H9V4 M15 4V9H20 M20 15H15V20 M9 20V15H4',
  play: 'M5 3Q5 1.5 6.5 2.5L21 11Q22.6 12 21 13L6.5 21.5Q5 22.5 5 21Z',
  gamepad:
    'M7 5Q3.2 5 2.5 10L1 17Q1.5 21 5 19L8 16H16L19 19Q22.5 21 23 17L21.5 10Q20.8 5 17 5Z M5 10.5H10 M7.5 8V13 M15 12H15.2 M18 9H18.2',
  close: 'M5 5L19 19M19 5L5 19',
  pause: 'M5 4H10V20H5Z M14 4H19V20H14Z',
  bolt: 'M13 1L2 14H10L8 23L22 9H14L18 1Z',
  heart: 'M12 22C-9 8 6 -3 12 6C18 -3 33 8 12 22Z',
  fist: 'M4 14L2 8L3 6L5 5L7 10L8 10L6 4L9 3L11 9L12 9L11 2H15L16 9L17 9L17 3L20 4L21 11L19 15L16 21L8 22L6 18L1 16L1 13Z',
  jump: 'M12 1L23 11H16V20H8V11H1Z M8 22H16V24H8Z',
  arrow: 'M2 9H13L10 3H13L23 12L13 21H10L13 15H2Z',
  chevron: 'M6 4L16 12L6 20',
  flame: 'M12 1C13 6 19 8 19 15A7 7 0 0 1 5 15C5 12 7 10 8 8C9 11 11 11 11 9C11 6 11 4 12 1Z',
  pin: 'M12 22Q4 13 4 9A8 8 0 0 1 20 9Q20 13 12 22Z M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9',
};
const paths = {};
function hash(i) {
  const n = Math.sin(i * 132.17 + 1.3) * 12456;
  return n - Math.floor(n);
}

class Art {
  constructor(ctx, images) {
    this.c = ctx;
    this.images = images;
  }
  box(x, y, w, h, color) {
    this.c.fillStyle = color;
    this.c.fillRect(x, y, w, h);
  }
  shape(points, color, edge, line = 1) {
    const c = this.c;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = line;
      c.stroke();
    }
  }
  ellipse(x, y, w, h, color, edge, line = 1) {
    const c = this.c;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, TAU);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = line;
      c.stroke();
    }
  }
  grad(x, y, u, v, ...colors) {
    const g = this.c.createLinearGradient(x, y, u, v);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }
  label(str, x, y, size, color = PAPER, opts = {}) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.transform(opts.sx || 0.88, 0, opts.upright ? 0 : -0.16, 1, 0, 0);
    c.font = (opts.weight || 900) + ' ' + size + 'px Game, Arial, sans-serif';
    c.textAlign = opts.align || 'center';
    c.textBaseline = 'middle';
    if (opts.space) c.letterSpacing = opts.space + 'px';
    if (opts.stroke) {
      c.lineJoin = 'round';
      c.strokeStyle = INK;
      c.lineWidth = opts.stroke;
      c.strokeText(str, 0, 0);
    }
    c.fillStyle = color;
    c.fillText(str, 0, 0);
    c.restore();
  }
  icon(name, x, y, size, color = PAPER, filled = false, weight = 2.2) {
    const c = this.c;
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 24, size / 24);
    const path = (paths[name] ||= new Path2D(icons[name]));
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = weight;
    c.lineJoin = c.lineCap = 'round';
    if (filled) c.fill(path);
    else c.stroke(path);
    c.restore();
  }
  // A dry-brush border made of repeatable, tapered ink strokes.
  brush(x, y, w, h, color, seed = 0) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.transform(1, -0.022, -0.24, 1, 0, 0);
    this.box(-w * 0.45, -h * 0.46, w * 0.9, h * 0.92, color);
    for (let i = 0; i < 48; i++) {
      const v = hash(i + seed);
      const yy = (i / 47 - 0.5) * h * 0.94;
      const l = -w * (0.43 + v * 0.086),
        r = w * (0.43 + hash(i + seed + 123) * 0.09);
      this.shape(
        [
          l,
          yy,
          l + w * 0.09,
          yy - h * 0.037,
          r,
          yy - h * 0.01,
          r - w * 0.15,
          yy + h * 0.04,
          l + w * 0.05,
          yy + h * 0.023,
        ],
        color
      );
    }
    for (let i = 0; i < 26; i++) {
      const xx = (hash(i + seed + 57) - 0.5) * w;
      const yy = (i % 2 ? 1 : -1) * (0.48 + hash(i + seed + 69) * 0.08) * h;
      this.shape(
        [xx, yy, xx + w * hash(i + seed + 3) * 0.085, yy - h * 0.016, xx + w * 0.02, yy + h * 0.015],
        color
      );
    }
    c.restore();
  }
  target(id, name, x, y, w, h) {
    this.buttons.push({ id, name, x: x - w / 2, y: y - h / 2, w, h });
    return this.ui.hot === id;
  }
  action(id, name, x, y, w, h, primary = true, icon = '') {
    const hot = this.target(id, name, x, y, w, Math.max(44, h));
    const c = this.c;
    c.save();
    c.translate(x, y);
    if (hot) c.scale(1.045, 1.045);
    c.rotate(-0.017);
    if (primary) {
      this.brush(1, h * 0.062, w, h, INK, 74);
      c.save();
      c.transform(1, -0.022, -0.24, 1, 0, 0);
      const fill = this.grad(
        0,
        -h / 2,
        0,
        h / 2,
        hot ? '#fff18a' : '#ffdc3a',
        hot ? '#ffc029' : '#ffb211',
        '#ff8b08'
      );
      c.restore();
      this.brush(0, 0, w, h, fill, 27);
      for (let i = 0; i < 115; i++) {
        const px = (i % 2 ? 1 : -1) * w * (0.31 + 0.15 * hash(i));
        const py = (hash(i + 51) - 0.5) * h * 0.94;
        this.box(px, py, hash(i + 20) * h * 0.035, h * 0.016, '#53260068');
      }
    }
    const size = primary ? h * 0.456 : Math.max(14, h * 0.46);
    const offset = icon ? size * 0.61 : 0;
    const color = primary ? INK : hot ? GOLD : PAPER;
    c.rotate(-0.022);
    const width = name.length * size * (primary ? 0.545 : 0.57);
    if (icon)
      this.icon(
        icon,
        -width * 0.5 - (primary ? 0.03 : 0.48) * size,
        0,
        size * (primary ? 0.82 : 1.26),
        color,
        icon === 'play'
      );
    this.label(name.toUpperCase(), offset, size * 0.055, size, color, {
      sx: primary ? 0.81 : 0.86,
      space: primary ? -0.6 : 0.5,
      stroke: primary ? 0 : 3,
    });
    c.restore();
  }
  square(id, name, icon, x, y, size) {
    const hot = this.target(id, name, x, y, size, size);
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.scale(size / 48, size / 48);
    this.shape(
      [-22, -22, 22, -22, 22, 14, 14, 22, -22, 22],
      hot ? '#172943' : '#050d19df',
      hot ? GOLD : '#fff9e686',
      1.5
    );
    this.icon(icon, 0, 0, 25, hot ? GOLD : PAPER, icon === 'pause');
    c.restore();
  }
  utility(top, margin, size, playing = false) {
    const ui = this.ui;
    let x = this.w - margin - size / 2;
    const y = top + size / 2;
    if (playing) {
      this.square('pause', 'Pause', 'pause', x, y, size);
      if (ui.touch || this.w < 820) return;
    } else if (ui.fullAvailable) {
      this.square(
        'full',
        ui.full ? 'Exit fullscreen' : 'Fullscreen',
        ui.full ? 'shrink' : 'expand',
        x,
        y,
        size
      );
    } else x += size * 1.21;
    this.square(
      'sound',
      ui.muted ? 'Turn sound on' : 'Mute sound',
      ui.muted ? 'mute' : 'music',
      x - size * 1.21,
      y,
      size
    );
  }
  embers(count = 42) {
    if (this.ui.still) return;
    const c = this.c,
      t = this.ui.clock,
      w = this.w,
      h = this.h;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const k = (t * (0.04 + hash(i) * 0.15) + hash(i + 210)) % 1;
      const x = w * ((hash(i + 31) + 0.28 * k) % 1);
      const y = h * (1.06 - k * 0.82) + 5 * Math.cos(t + i);
      const s = (0.3 + hash(i + 84)) * Math.max(1, h / 710);
      c.globalAlpha = Math.sin(k * Math.PI) * 0.8;
      this.shape(
        [x - s * 3, y + 3 * s, x, y - s, x + s * 3, y - 4 * s, x + 1, y],
        i % 4 ? '#ff6d03' : '#ffd56a'
      );
    }
    c.restore();
  }
  menu() {
    const { w, h, ui, c } = this;
    const tall = w / h < 0.91,
      factor = w / h;
    const pic = this.images.cover;
    const ph = tall ? Math.min(h * 0.71, w * 1.35) : Math.max(h, w * 0.56);
    const pw = (ph * pic.width) / pic.height;
    const px = tall ? Math.min(0, w * 0.52 - pw * 0.727) : Math.min(0, w * 0.748 - pw * 0.728);
    this.box(0, 0, w, h, '#050c16');
    c.drawImage(pic, px, 0, pw, ph);
    if (tall) {
      this.box(0, ph * 0.45, w, ph * 0.56, this.grad(0, ph * 0.45, 0, ph, '#050c1600', '#050c1666', '#050c16'));
      this.box(0, 0, w, h * 0.17, this.grad(0, 0, 0, h * 0.17, '#050c1699', '#050c1600'));
    } else {
      this.box(0, 0, w * 0.62, h, this.grad(0, 0, w * 0.62, 0, '#040b1322', '#02091466', '#060c1300'));
    }
    this.box(0, h * 0.8, w, h * 0.2, this.grad(0, h * 0.8, 0, h, '#01071200', '#01071270'));
    this.embers(tall ? 23 : 53);

    const size = clamp(Math.min(w * 0.053, h * 0.066), 40, 62);
    const margin = Math.max(ui.safeX + 12, tall ? w * 0.048 : w * 0.033);
    const top = Math.max(ui.safeY + 8, tall ? h * 0.032 : h * 0.046);
    const sy = top + size / 2;
    this.icon('trophy', margin + size * 0.29, sy, size * 0.61, GOLD, false, 2);
    this.label('BEST SCORE', margin + size * 0.84, sy - size * 0.18, Math.max(10, size * 0.226), GOLD, {
      align: 'left',
      space: 1.55,
      upright: true,
      weight: 900,
      sx: 0.95,
      stroke: 2,
    });
    this.label(String(ui.best).padStart(6, '0'), margin + size * 0.81, sy + size * 0.225, size * 0.52, PAPER, {
      align: 'left',
      sx: 0.95,
      space: 1.2,
      stroke: 3,
    });
    this.utility(top, margin, size);

    const logoW = tall ? Math.min(w * 0.97, h * 0.62) : Math.min(w * (factor < 1.38 ? 0.54 : 0.485), h * 0.93);
    const center = tall ? w * 0.5 : w * (factor < 1.38 ? 0.293 : 0.278);
    const btnH = tall ? Math.min(w * 0.177, h * 0.091) : Math.min(w * 0.073, h * 0.111);
    const logoY = tall ? Math.min(h * 0.56, ph * 0.87) : h * 0.374;
    const btnY = tall ? logoY + logoW * 0.266 + btnH * 0.94 : logoY + logoW * 0.265 + btnH * 0.89;
    c.save();
    c.shadowColor = '#010815b0';
    c.shadowBlur = logoW * 0.018;
    c.shadowOffsetY = logoW * 0.01;
    c.drawImage(this.images.title, center - logoW * 0.5, logoY - logoW * 0.25, logoW, logoW * 0.5);
    c.restore();
    this.action('start', 'Start Fight', center, btnY, btnH * 4.38, btnH, true, 'play');
    this.action('help', 'How to Play', center, btnY + btnH * 1.14, btnH * 3.3, btnH * 0.534, false, 'gamepad');
  }
}
