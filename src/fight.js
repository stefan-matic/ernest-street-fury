'use strict';

// Positions are in stage units. y is the lane on the street and z is height above it.
const STAGES = [
  {
    name: 'Old Town',
    art: 'old-town',
    waves: [
      [0, 0],
      [1, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 1, 0],
    ],
    prize: 'wrench',
  },
  {
    name: 'Garage 78',
    art: 'garage',
    waves: [
      [1, 0, 1],
      [0, 1, 0],
      [0, 1, 0, 1],
      [1, 1, 0],
      [1, 0, 1, 1],
    ],
    prize: 'ratchet',
  },
  {
    name: 'Main Stage',
    art: 'encore',
    waves: [[1, 0, 1], [1, 1, 0, 0], [0, 1, 0, 1], [1, 1, 1, 0], [2], [3]],
    prize: 'wrench',
  },
];
const ITEMS = {
  wrench: { label: 'Wrench', uses: 8, damage: 1.55, reach: 82, color: '#ffc72b' },
  ratchet: { label: 'Ratchet', uses: 6, damage: 1.95, reach: 93, color: '#58edff' },
  food: { label: 'Burek', color: '#80fc95' },
  coffee: { label: 'Coffee', color: '#53e9ff' },
};
const PERKS = [
  {
    name: 'Heavy hands',
    text: '+30% attack damage',
    icon: 'fist',
    apply(p) {
      p.power += 0.3;
    },
  },
  {
    name: 'Iron heart',
    text: '+35 max HP and full heal',
    icon: 'heart',
    apply(p) {
      p.maxHp += 35;
      p.hp = p.maxHp;
    },
  },
  {
    name: 'Live wire',
    text: '+50% Fury gain and full bar',
    icon: 'bolt',
    apply(p) {
      p.charge += 0.5;
      p.fury = 100;
    },
  },
];
const LEFT = 60,
  BACK = 492,
  FRONT = 667;
const RIDE = 5200,
  RAGE_TIME = 7,
  RAGE_COOL = 20,
  RAGE_BOOST = 1.75,
  RAGE_LINE = 'Da li želiš da te nabodem šakom?';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5);
function actor(x, y, hp) {
  return {
    x,
    y,
    hp,
    maxHp: hp,
    z: 0,
    vz: 0,
    vx: 0,
    dir: 1,
    stride: 0,
    moving: false,
    stun: 0,
    inv: 0,
    flash: 0,
    attack: null,
    death: 0,
  };
}

class Fight {
  constructor(sound = () => {}, width = 1280) {
    this.sound = sound;
    this.time = this.combo = this.comboTime = this.score = this.bestCombo = this.kos = this.plowed = 0;
    this.freeze = this.shake = this.red = 0;
    this.width = width;
    this.player = {
      ...actor(0, 0, 100),
      fury: 0,
      power: 1,
      charge: 1,
      weapon: '',
      uses: 0,
      chain: 0,
      chainTime: 0,
      rage: 0,
      rageCool: 0,
    };
    this.startStage(0);
  }

  startStage(index, ride = false) {
    this.stage = index;
    this.level = STAGES[index];
    this.wave = this.camera = this.lock = this.shake = this.red = this.freeze = 0;
    this.phase = 'fight';
    this.enemies = [];
    this.drops = [];
    this.effects = [];
    this.shots = [];
    this.say = this.bike = this.ride = null;
    this.combo = this.comboTime = 0;
    const p = this.player;
    const spawn = clamp(this.width * 0.22, 120, 330);
    Object.assign(p, actor(spawn, 576, p.maxHp), { hp: Math.min(p.maxHp, p.hp + 25), chain: 0, chainTime: 0 });
    if (ride) this.startRide(spawn);
    else this.spawnWave();
    this.drop(this.level.prize, spawn + Math.min(202, this.width * 0.28), 568);
    this.sound('start');
  }

  startRide(goal) {
    const p = this.player;
    this.phase = 'ride';
    this.banner = 1.6;
    this.ride = { goal, speed: 0, hum: 0 };
    p.x = goal - RIDE;
    this.camera = p.x - goal;
    for (let i = 0; i < 10; i++) {
      const e = actor(p.x + 1000 + i * 400 + (i % 2) * 90, [560, 610, 520, 650, 585][i % 5], 1);
      Object.assign(e, { type: i % 3 === 2 ? 1 : 0, dir: -1, cooldown: 0, delay: 0, lane: i % 4, speed: 0, specials: 0 });
      this.enemies.push(e);
    }
    this.sound('rev');
  }

  rideStep(dt, input) {
    const p = this.player,
      r = this.ride;
    r.speed = Math.min(r.speed + 1300 * dt, 1080, 150 + (r.goal - p.x) * 2.4);
    p.x = Math.min(r.goal, p.x + r.speed * dt);
    p.y = clamp(p.y + input.y * 270 * dt, BACK, FRONT);
    p.dir = 1;
    p.stride += (dt * r.speed) / 60;
    r.hum -= dt;
    if (r.hum <= 0) {
      r.hum = 0.11;
      this.sound('engine');
      this.effect('dust', p.x - 120, p.y, 0.22);
    }
    for (const e of this.enemies) {
      if (!e.hp) continue;
      const dx = e.x - p.x;
      if (dx < 760) {
        e.moving = true;
        e.stride += dt * 10;
        e.x -= 95 * dt;
        e.y += clamp((p.y - e.y) / 30, -1, 1) * 70 * dt;
      }
      if (dx < -500) e.hp = 0;
      else if (dx < 150 && dx > -70 && Math.abs(e.y - p.y) < 62) this.plow(e);
    }
    if (p.x < r.goal) return;
    this.bike = { x: p.x - 36, y: p.y };
    this.ride = null;
    this.enemies = this.enemies.filter((e) => !e.hp);
    p.z = 1;
    p.vz = 430;
    p.vx = 170;
    this.spawnWave();
  }

  plow(e) {
    e.hp = 0;
    e.death = 0.7;
    e.flash = 0.105;
    e.vx = 760 + this.ride.speed * 0.3;
    e.vz = 560;
    this.kos++;
    this.plowed++;
    this.comboTime = 2.06;
    this.bestCombo = Math.max(this.bestCombo, ++this.combo);
    this.score += 300 + Math.min(this.combo, 10) * 25;
    this.shake = 12;
    this.freeze = 0.03;
    this.burst(e.x - 30, e.y - 128, '#ffb420', 16);
    this.sound('smash');
  }

  powerUp() {
    const p = this.player;
    p.rage = RAGE_TIME;
    p.rageCool = RAGE_COOL;
    this.say = { text: RAGE_LINE, t: 2.8 };
    this.effect('pulse', p.x, p.y - p.z - 103, 0.42, { color: '#ff7a1f', radius: 250 });
    this.burst(p.x, p.y - p.z - 130, '#ff7a1f', 16);
    this.shake = 8;
    this.sound('power');
  }

  upgrade(index) {
    if (this.phase !== 'upgrade' || !PERKS[index]) return;
    PERKS[index].apply(this.player);
    this.startStage(this.stage + 1, true);
  }

  spawnWave() {
    this.banner = 1.6;
    this.phase = 'fight';
    const lineup = this.level.waves[this.wave];
    lineup.forEach((type, i) => {
      const boss = type >= 2,
        god = type === 3;
      const side = i === 2 || (this.wave && i === 1) ? -1 : 1;
      const pos =
        this.player.x + side * (Math.min(410, this.width * 0.57) + (i % 2) * 190 + (i === 3 ? 165 : 0));
      const e = actor(
        clamp(pos, LEFT, this.end - LEFT),
        [542, 632, 506, 586][i],
        god ? 1150 : boss ? 740 : (type === 0 ? 62 : 107) + this.stage * 13
      );
      Object.assign(e, {
        type,
        dir: -side,
        cooldown: 0.72 + i * 0.36,
        delay: i * 0.38,
        lane: i,
        speed: (god ? 112 : boss ? 154 : type === 0 ? 150 : 105) + 10 * this.stage,
        specials: 0,
      });
      if (god) e.z = 640;
      this.enemies.push(e);
    });
    if (this.wave) this.sound('wave');
  }

  get gate() {
    return 1330 + this.wave * 990;
  }
  get length() {
    return 1330 + (this.level.waves.length - 1) * 990;
  }
  get left() {
    return this.ride ? this.ride.goal - RIDE - 400 : LEFT;
  }
  get end() {
    return this.phase === 'walk' ? this.gate + 990 : this.gate;
  }
  get boss() {
    return this.enemies.find((e) => e.type >= 2 && e.hp > 0);
  }
  drop(type, x, y) {
    this.drops.push({ type, x: clamp(x, 80, this.end - 80), y: clamp(y, BACK, FRONT), t: 0 });
  }
  effect(kind, x, y, life, options = {}) {
    this.effects.push({ kind, x, y, life, total: life, ...options });
  }
  pop(x, y, text, color = '#fff3db') {
    this.effect('word', x, y, 0.91, { text, color, vy: -66 });
  }
  burst(x, y, color = '#ffb11a', count = 10) {
    this.effect('impact', x, y, 0.165, { color, angle: Math.random() * 6 });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 100 + Math.random() * 440;
      this.effect('spark', x, y, 0.15 + Math.random() * 0.25, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        color: i % 3 ? color : '#fff',
      });
    }
  }

  collect() {
    const p = this.player;
    if (p.z > 42) return;
    this.drops = this.drops.filter((d) => {
      if (Math.abs(p.x - d.x) > 71 || Math.abs(p.y - d.y) > 54) return true;
      const item = ITEMS[d.type];
      let label = item.label;
      if (d.type === 'food') {
        if (p.hp >= p.maxHp) return true;
        label += ' +' + Math.min(30, p.maxHp - p.hp) + ' HP';
        p.hp = Math.min(p.maxHp, p.hp + 30);
      } else if (d.type === 'coffee') {
        if (p.fury >= 100) return true;
        this.gain(55);
        label += ' +Fury';
      } else {
        p.weapon = d.type;
        p.uses = item.uses;
      }
      this.score += 100;
      this.pop(p.x, p.y - 280, label, item.color);
      this.burst(d.x, d.y - 45, item.color, 14);
      this.sound('pickup');
      return false;
    });
  }

  gain(amount) {
    const p = this.player,
      prev = p.fury;
    p.fury = Math.min(100, prev + amount * p.charge);
    if (prev < 100 && p.fury >= 100) this.sound('charged');
  }

  strike(e, damage, heavy, dir) {
    const p = this.player,
      boss = e.type >= 2;
    e.hp = Math.max(0, e.hp - damage);
    const armor = e.attack && (boss || e.attack.charge) && p.attack.kind !== 'fury';
    if (!armor || e.hp === 0) {
      e.attack = null;
      e.stun = boss ? 0.12 : heavy ? 0.46 : 0.28;
      e.vx = dir * (heavy ? (boss ? 280 : 620) : 108);
      if (heavy && !boss) e.vz = 250;
    }
    e.flash = 0.105;
    if (!e.hp) {
      e.death = 0.7;
      e.vx = dir * 570;
      e.vz = 410;
      this.kos++;
      this.score += e.type === 3 ? 12000 : boss ? 5000 : e.type ? 550 : 350;
      if (e.type === 3) {
        this.shots = [];
        for (let i = 0; i < 5; i++) this.burst(e.x + (i - 2) * 70, e.y - 120 - ((i * 37) % 5) / 5 * 190, i % 2 ? '#ffd34a' : '#ff59aa', 14);
      }
      if (!boss && this.kos % 4 === 1) this.drop('food', e.x + dir * 84, e.y);
      if (!boss && this.kos % 4 === 2) this.drop('coffee', e.x + dir * 70, e.y);
    }
    this.comboTime = 2.06;
    this.bestCombo = Math.max(this.bestCombo, ++this.combo);
    this.score += Math.min(this.combo, 10) * 25 + 25;
    if (p.attack.kind !== 'fury') this.gain(11);
    this.shake = heavy ? 11 : 5;
    this.freeze = heavy ? 0.066 : 0.034;
    this.burst(
      e.x - dir * 30,
      e.y - e.z - 128,
      p.attack.kind === 'fury' ? '#58f5ff' : p.rage > 0 ? '#ff5a1f' : '#ffb420',
      heavy ? 18 : 9
    );
    this.sound(heavy ? 'smash' : 'hit');
  }

  hurt(dir, damage) {
    const p = this.player;
    if (p.inv > 0 || p.hp <= 0) return;
    p.hp = Math.max(0, p.hp - damage);
    p.inv = 0.89;
    p.flash = 0.15;
    p.stun = 0.27;
    p.attack = null;
    p.vx = dir * 425;
    p.vz = 125;
    p.chainTime = 0;
    this.gain(9);
    this.combo = this.comboTime = 0;
    this.shake = 9;
    this.red = 0.27;
    this.freeze = 0.055;
    this.burst(p.x - dir * 30, p.y - 134, '#ff5020');
    this.sound('hurt');
    if (!p.hp) {
      this.phase = 'down';
      this.lock = 1.05;
      p.death = 1.05;
      p.vz = 370;
    }
  }

  // Attack frames are timed independently from the rendering frame rate.
  beginAttack(special) {
    const p = this.player;
    const aerial = p.z > 0;
    const weapon = !special && !aerial && p.weapon;
    const chain = p.chainTime > 0 ? p.chain % 3 : 0;
    const kind = special ? 'fury' : aerial ? 'fly' : weapon ? 'swing' : ['jab', 'cross', 'kick'][chain];
    const [duration, wind, reach, damage, push] = {
      jab: [0.245, 0.065, 155, 17, 23],
      cross: [0.28, 0.085, 182, 19, 28],
      kick: [0.42, 0.11, 205, 29, 40],
      fly: [0.36, 0.035, 198, 34, 68],
      swing: [0.37, 0.1, 158 + (ITEMS[weapon]?.reach || 0), 21 * (ITEMS[weapon]?.damage || 1), 30],
      fury: [0.61, 0.13, 395, 78, 0],
    }[kind];
    const target = this.enemies
      .filter((e) => e.hp && Math.abs(e.y - p.y) < 85 && Math.abs(e.x - p.x) < reach + 60)
      .sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (target) p.dir = Math.sign(target.x - p.x) || p.dir;
    p.attack = { kind, t: 0, duration, wind, reach, damage, push, weapon, hit: new Set() };
    p.chain = chain + 1;
    p.chainTime = duration + 0.38;
    if (special) {
      p.fury = 0;
      p.inv = 0.85;
      this.sound('fury');
    } else this.sound(weapon ? 'swing' : 'whoosh');
  }

  playerStep(dt, input) {
    const p = this.player;
    p.moving = false;
    p.chainTime -= dt;
    p.rage = Math.max(0, p.rage - dt);
    p.rageCool = Math.max(0, p.rageCool - dt);
    if (p.stun > 0 || !p.hp) return;
    if (input.power && !p.rageCool) this.powerUp();
    const special = input.fury && p.fury >= 100;
    if (input.jump && !p.z && !p.vz && (!p.attack || p.attack.t > p.attack.wind + 0.05) && !special) {
      p.vz = 665;
      p.z = 1;
      p.attack = null;
      this.sound('jump');
      this.effect('dust', p.x, p.y, 0.27);
    }
    if (special && p.attack?.kind !== 'fury') this.beginAttack(true);
    else if (input.attack && !p.attack) this.beginAttack(false);
    const a = p.attack;
    let mx = input.x,
      my = input.y;
    const speed = p.z ? 382 : a ? 152 : 345;
    if (
      (!a || (a.t === 0 && !this.enemies.some((e) => e.hp && dist(e, p) < a.reach + 70))) &&
      Math.abs(mx) > 0.12
    )
      p.dir = Math.sign(mx);
    if (mx || my) {
      p.moving = true;
      p.stride += dt * 14;
    }
    p.x += mx * speed * dt;
    p.y += my * (a ? 145 : 232) * dt;
    if (!a) return;
    a.t += dt;
    if (a.t < a.wind + 0.055 && this.enemies.some((e) => e.hp && Math.abs(e.x - p.x) < a.reach + 80))
      p.x += (p.dir * dt * a.push) / (a.wind + 0.055);
    const fury = a.kind === 'fury';
    if (a.t >= a.wind && !a.fired) {
      a.fired = true;
      if (fury) {
        this.effect('pulse', p.x, p.y - p.z - 103, 0.46, { color: '#54faff', radius: 410 });
        this.shake = 12;
      } else
        this.effect('arc', p.x, p.y - p.z - (a.kind === 'kick' ? 138 : 118), 0.145, {
          dir: p.dir,
          radius: a.reach - 26,
          color: ITEMS[a.weapon]?.color || '#fff1ba',
        });
    }
    if (a.fired && a.t < a.wind + (fury ? 0.26 : a.kind === 'fly' ? 0.22 : 0.108)) {
      for (const e of this.enemies) {
        if (a.hit.has(e) || !e.hp) continue;
        const dx = (e.x - p.x) * p.dir;
        if (
          dx > a.reach ||
          dx < (fury ? -a.reach : -48) ||
          Math.abs(e.y - p.y) > (fury ? 240 : a.weapon ? 77 : 62)
        )
          continue;
        a.hit.add(e);
        this.strike(
          e,
          Math.round(a.damage * p.power * (p.rage > 0 ? RAGE_BOOST : 1)),
          ['kick', 'fly', 'fury'].includes(a.kind) || a.weapon === 'ratchet',
          Math.sign(e.x - p.x) || p.dir
        );
      }
    }
    if (a.weapon && !a.used && a.hit.size && a.weapon === p.weapon) {
      a.used = true;
      if (--p.uses === 0) {
        p.weapon = '';
        this.effect('dust', p.x + p.dir * 60, p.y - 90, 0.25);
      }
    }
    if (a.t >= a.duration) p.attack = null;
  }

  enemyStep(e, dt) {
    const p = this.player;
    const boss = e.type >= 2,
      god = e.type === 3;
    e.moving = false;
    e.cooldown -= dt;
    e.delay -= dt;
    if (!e.hp || e.stun > 0 || e.delay > 0 || !p.hp || (god && e.z > 0)) return;
    if (e.attack) {
      const a = e.attack;
      a.t += dt;
      if (a.t >= a.wind && !a.fired) {
        a.fired = true;
        if (a.special) {
          this.sound('boom');
          this.shake = 10;
          this.effect('pulse', e.x, e.y, 0.55, { color: '#ff3786', radius: 345, flat: true });
        } else if (a.volley) {
          this.sound('boom');
          for (const lane of [-1, 0, 1])
            this.shots.push({
              x: e.x + e.dir * 110,
              y: clamp(e.y + lane * 80, BACK, FRONT),
              vx: e.dir * (e.hp < 520 ? 690 : 540),
              life: 2.6,
            });
        } else {
          this.sound('whoosh');
          e.x += e.dir * (a.charge ? 93 : 28);
          this.effect('arc', e.x, e.y - 125, 0.13, { dir: e.dir, radius: 124, color: '#ff6b55' });
        }
      }
      if (a.fired && !a.spent) {
        const dx = (p.x - e.x) * e.dir;
        if (a.special) {
          const radius = 345 * Math.sqrt(clamp((a.t - a.wind) / 0.55, 0, 1));
          const d = dist(e, p);
          if (d <= radius + 32 && d > radius - 105 && p.z < 35) {
            this.hurt(Math.sign(p.x - e.x) || e.dir, god ? 34 : 28);
            a.spent = true;
          }
        } else if (
          !a.volley &&
          a.t < a.wind + 0.12 &&
          dx >= -20 &&
          dx <= (god ? 215 : 160) &&
          Math.abs(e.y - p.y) < 48 &&
          p.z < 82
        ) {
          this.hurt(e.dir, god ? 30 : boss ? 25 : e.type ? 17 : 13);
          a.spent = true;
        }
      }
      if (a.t > a.wind + (a.special ? 0.94 : 0.33)) {
        e.attack = null;
        e.cooldown = (god ? (e.hp < 520 ? 0.4 : 0.62) : boss ? 0.33 : e.type ? 0.84 : 1.05) + e.lane * 0.08;
      }
      return;
    }

    const dx = p.x - e.x,
      dy = p.y - e.y;
    e.dir = Math.sign(dx) || e.dir;
    const volley = god && e.specials % 3 === 0;
    const special = god ? e.specials % 3 === 1 : boss && e.specials % 2 === 0;
    const charge = e.type === 1 && e.specials % 2 === 0;
    const slots = this.enemies.filter((other) => other.attack).length;
    if (
      e.cooldown <= 0 &&
      (volley
        ? Math.abs(dx) < 720
        : special
          ? dist(p, e) < 310
          : Math.abs(dx) < (charge ? 223 : god ? 190 : 140) && Math.abs(dy) < 39) &&
      slots < (this.stage === 0 ? 1 : 2)
    ) {
      e.attack = {
        t: 0,
        wind: special ? 0.78 : volley ? 0.72 : god ? 0.4 : boss ? 0.33 : charge ? 0.65 : e.type ? 0.46 : 0.53,
        special,
        charge,
        volley,
      };
      e.specials++;
      if (special || volley) this.sound('warning');
      return;
    }
    // Fan out in separate lanes until there's an opening to approach.
    const wait = slots > 0 && !boss && e.cooldown <= 0;
    const stop = wait ? 179 : (god ? 132 : 98) + e.lane * 5;
    let vx = Math.sign(dx) * (Math.abs(dx) > stop ? 1 : Math.abs(dx) < 72 ? -1 : 0);
    let vy = clamp((dy + (wait ? (e.lane % 2 ? 66 : -66) : 0)) / 28, -1, 1);
    for (const other of this.enemies) {
      if (other === e || !other.hp) continue;
      const gap = dist(e, other);
      if (gap < 98) {
        vx += Math.sign(e.x - other.x) * (1 - gap / 98);
        vy += (Math.sign(e.y - other.y) || Math.sign(e.lane - other.lane)) * (1 - gap / 98) * 1.65;
      }
    }
    const speed = e.speed * (Math.abs(dx) > 420 ? 1.46 : 1) * (boss && e.hp < (god ? 520 : 220) ? 1.3 : 1);
    if (Math.abs(vx) + Math.abs(vy) > 0.18) {
      e.moving = true;
      e.x += clamp(vx, -1, 1) * dt * speed;
      e.y += clamp(vy, -1, 1) * dt * speed * 0.79;
      e.stride += dt * 10;
    }
  }

  separate(e) {
    const p = this.player;
    if (!e.hp || !p.hp || p.z > 36 || e.z > 36) return;
    const gap = Math.abs(p.x - e.x),
      dy = Math.abs(p.y - e.y);
    if (dy > 66) return;
    const width = (e.type === 3 ? 135 : e.type === 2 ? 115 : 95) * Math.min(1, (66 - dy) / 28);
    if (gap >= width) return;
    const dir = Math.sign(e.x - p.x) || p.dir;
    const share = e.attack?.fired ? 0.12 : 0.62;
    e.x = clamp(e.x + dir * (width - gap) * share, LEFT, this.end - LEFT);
    p.x = clamp(e.x - dir * width, LEFT, this.end - LEFT);
  }

  physics(a, dt) {
    a.inv -= dt;
    a.flash -= dt;
    a.stun -= dt;
    a.x += a.vx * dt;
    a.vx *= Math.exp(-5.6 * dt);
    if (a.z > 0 || a.vz > 0) {
      a.vz -= 1680 * dt;
      a.z = Math.max(0, a.z + a.vz * dt);
      if (!a.z) {
        a.vz = 0;
        this.effect('dust', a.x, a.y, 0.23);
      }
    }
    a.x = clamp(a.x, this.left, this.end - LEFT);
    a.y = clamp(a.y, BACK, FRONT);
    if (!a.hp) a.death = Math.max(0, a.death - dt);
  }

  tick(dt, input, width) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    this.banner -= dt;
    this.lock -= dt;
    this.comboTime -= dt;
    this.shake = Math.max(0, this.shake - 48 * dt);
    this.red = Math.max(0, this.red - dt);
    if (this.comboTime <= 0) this.combo = 0;
    this.width = width;
    const p = this.player;
    if (this.say && (this.say.t -= dt) <= 0) this.say = null;
    if (this.ride) this.rideStep(dt, input);
    else this.playerStep(dt, input);
    this.physics(p, dt);
    for (const e of this.enemies) {
      if (this.ride) {
        this.physics(e, dt);
        continue;
      }
      this.enemyStep(e, dt);
      this.physics(e, dt);
      this.separate(e);
    }
    this.enemies = this.enemies.filter((e) => e.hp || e.death > 0);
    for (const s of this.shots) {
      s.x += s.vx * dt;
      s.life -= dt;
      if (p.hp && p.inv <= 0 && p.z < 60 && Math.abs(s.x - p.x) < 48 && Math.abs(s.y - p.y) < 34) {
        s.life = 0;
        this.hurt(Math.sign(s.vx), 22);
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const d of this.drops) d.t += dt;
    if (p.hp && !this.ride) this.collect();
    for (const f of this.effects) {
      f.life -= dt;
      if (f.vx) f.x += f.vx * dt;
      if (f.vy) f.y += f.vy * dt;
      if (f.kind === 'spark') f.vy += 720 * dt;
    }
    this.effects = this.effects.filter((f) => f.life > 0);
    if (this.phase === 'fight' && !this.enemies.length) {
      this.comboTime = 0;
      if (this.wave + 1 < this.level.waves.length) {
        this.phase = 'walk';
        this.drop(this.wave === 0 ? 'coffee' : this.stage === 1 ? 'wrench' : 'ratchet', this.gate + 30, 570);
        if (this.level.waves[this.wave + 1][0] >= 2) this.drop('food', this.gate + 150, 570);
      } else {
        this.phase = 'clear';
        this.lock = 1.1;
        this.score += 1000 * (this.stage + 1);
        this.sound('clear');
      }
    } else if (this.phase === 'walk' && p.x >= this.gate + 120) {
      this.wave++;
      this.spawnWave();
    } else if (this.phase === 'clear' && this.lock <= 0) {
      this.phase = this.stage === STAGES.length - 1 ? 'won' : 'upgrade';
    } else if (this.phase === 'down' && this.lock <= 0) {
      this.phase = 'lost';
    }
    const target = this.ride ? p.x - this.ride.goal : clamp(p.x - width * 0.42, 0, Math.max(0, this.end - width));
    this.camera = clamp(
      this.camera + (target - this.camera) * (1 - Math.exp(-dt * 7)),
      this.ride ? p.x - width : 0,
      Math.max(0, this.end - width)
    );
  }
}
if (typeof module !== 'undefined') module.exports = { Fight, STAGES, PERKS, ITEMS, RAGE_LINE };
