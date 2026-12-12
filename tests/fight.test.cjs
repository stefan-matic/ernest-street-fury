const test = require('node:test');
const assert = require('node:assert/strict');
const { Fight, STAGES, ITEMS, RAGE_LINE } = require('../src/fight.js');

function advance(g, seconds, input = {}) {
  for (let i = 0; i < Math.round(seconds * 120); i++) g.tick(1 / 120, { x: 0, y: 0, ...input }, g.width);
}

test('first tool equips on contact and a miss does not cost durability', () => {
  const g = new Fight();
  advance(g, 0.42, { x: 1 });
  assert.equal(g.player.weapon, 'wrench');
  g.enemies = [];
  advance(g, 0.5, { attack: true });
  assert.equal(g.player.uses, ITEMS.wrench.uses);
});

test('ratchet has finite durability and one swing can hit several opponents', () => {
  const g = new Fight(),
    p = g.player;
  g.drop('ratchet', p.x, p.y);
  advance(g, 0.01);
  p.uses = 1;
  for (const e of g.enemies) {
    e.x = p.x + 115;
    e.y = p.y;
  }
  advance(g, 0.28, { attack: true });
  assert.equal(g.combo, 2);
  assert.equal(p.weapon, '');
  assert.equal(p.uses, 0);
});

test('burek and coffee restore only missing resources', () => {
  const g = new Fight(),
    p = g.player;
  g.drop('food', p.x, p.y);
  g.drop('coffee', p.x, p.y);
  p.fury = 100;
  advance(g, 0.01);
  assert.equal(g.drops.length, 3);
  p.hp = 88;
  p.fury = 70;
  advance(g, 0.01);
  assert.equal(p.hp, 100);
  assert.equal(p.fury, 100);
  assert.equal(g.drops.length, 1);
});

test('Fury spends a full bar and hits both sides across lanes', () => {
  const g = new Fight(),
    p = g.player;
  g.enemies[0].x = p.x - 125;
  g.enemies[1].x = p.x + 190;
  g.enemies[0].y = 495;
  g.enemies[1].y = 665;
  p.fury = 99;
  advance(g, 0.05, { fury: true });
  assert.equal(p.attack, null);
  p.fury = 100;
  advance(g, 0.26, { fury: true });
  assert.equal(g.kos, 2);
  assert.equal(p.fury, 0);
});

test('jump plus attack is a flying kick, followed by landing', () => {
  const g = new Fight();
  advance(g, 0.05, { jump: true, attack: true });
  assert.equal(g.player.attack.kind, 'fly');
  assert.ok(g.player.z > 0);
  advance(g, 1);
  assert.equal(g.player.z, 0);
});

test('jumping clears the final shockwave', () => {
  for (const jump of [false, true]) {
    const g = new Fight();
    g.startStage(2);
    g.wave = STAGES[2].waves.length - 2;
    g.enemies = [];
    g.spawnWave();
    const boss = g.boss;
    boss.x = g.player.x + 180;
    boss.attack = { t: 0.64, wind: 0.78, special: true };
    advance(g, 0.56, { jump });
    assert.equal(g.player.hp, jump ? 100 : 72);
  }
});

test('power-up speaks the line, boosts damage and then cools down', () => {
  const hit = (power) => {
    const g = new Fight(),
      p = g.player,
      e = g.enemies[0];
    e.x = p.x + 120;
    e.y = p.y;
    e.hp = e.maxHp = 500;
    advance(g, 0.2, { attack: true, power });
    return [g, 500 - e.hp];
  };
  const [, base] = hit(false);
  const [g, boosted] = hit(true);
  assert.ok(boosted > base);
  assert.equal(g.say.text, RAGE_LINE);
  advance(g, 8);
  assert.equal(g.player.rage, 0);
  assert.ok(g.player.rageCool > 0);
  g.say = null;
  advance(g, 0.05, { power: true });
  assert.equal(g.say, null);
});

test('motorcycle ride plows through enemies between stages', () => {
  const g = new Fight();
  g.phase = 'upgrade';
  g.enemies = [];
  g.upgrade(1);
  assert.equal(g.phase, 'ride');
  const hp = g.player.hp;
  for (let i = 0; i < 20 && g.ride; i++) advance(g, 1);
  assert.equal(g.phase, 'fight');
  assert.equal(g.plowed, 10);
  assert.equal(g.player.hp, hp);
  assert.ok(g.bike);
  assert.equal(g.enemies.filter((e) => e.hp).length, STAGES[1].waves[0].length);
});

test('Dio Merlin is the last opponent and his volley can be jumped', () => {
  assert.deepEqual(STAGES.at(-1).waves.at(-1), [3]);
  for (const jump of [false, true]) {
    const g = new Fight();
    g.startStage(2);
    g.wave = STAGES[2].waves.length - 1;
    g.enemies = [];
    g.spawnWave();
    const boss = g.boss;
    assert.equal(boss.type, 3);
    boss.z = 0;
    boss.x = g.player.x + 400;
    boss.y = g.player.y;
    boss.attack = { t: 0.7, wind: 0.72, volley: true };
    advance(g, 0.34);
    assert.equal(g.shots.length, 3);
    advance(g, 0.4, { jump });
    assert.equal(g.player.hp, jump ? 100 : 78);
  }
});

test('idle player can be defeated', () => {
  const g = new Fight();
  for (let i = 0; i < 50 && g.phase !== 'lost'; i++) advance(g, 1);
  assert.equal(g.phase, 'lost');
  assert.equal(g.player.hp, 0);
});

for (const [width, perk] of [
  [584, 0],
  [1280, 1],
  [1660, 2],
]) {
  test('clear the campaign at width ' + width + ' with perk ' + perk, () => {
    const g = new Fight(undefined, width);
    const waves = new Set();
    let upgrades = 0;
    for (let f = 0; f < 120 * 300 && !['lost', 'won'].includes(g.phase); f++) {
      if (g.phase === 'upgrade') {
        g.upgrade(perk);
        upgrades++;
      }
      const p = g.player;
      waves.add(g.stage + '-' + g.wave);
      const distance = (e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 0.45;
      const enemy = g.enemies.filter((e) => e.hp).sort((a, b) => distance(a) - distance(b))[0];
      const dx = enemy ? enemy.x - p.x : 0,
        dy = enemy ? enemy.y - p.y : 0;
      const walking = g.phase === 'walk';
      const shot = g.shots.some((s) => Math.abs(s.y - p.y) < 40 && (p.x - s.x) * s.vx > 0 && Math.abs(s.x - p.x) < 150);
      const jump =
        ((g.boss?.attack?.special && g.boss.attack.t > 0.57 && g.boss.attack.t < 0.64) || shot) && !p.z;
      const input = {
        x: walking ? 1 : Math.abs(dx) > 143 ? Math.sign(dx) : 0,
        y: walking ? Math.sign(570 - p.y) : Math.sign(dy),
        attack: !!enemy,
        jump,
        fury: p.fury >= 100 && Math.abs(dx) < 260,
        power: !!g.boss,
      };
      const len = Math.max(1, Math.hypot(input.x, input.y));
      input.x /= len;
      input.y /= len;
      g.tick(1 / 120, input, width);
      assert.ok((g.ride || p.x >= 0) && p.x <= g.length && p.z >= 0 && p.hp <= p.maxHp);
    }
    assert.equal(g.phase, 'won');
    assert.equal(g.kos - g.plowed, STAGES.flatMap((s) => s.waves).flat().length);
    assert.equal(g.plowed, 20);
    assert.equal(waves.size, 16);
    assert.equal(upgrades, 2);
    assert.ok(g.bestCombo > 1 && g.score > 0);
  });
}
