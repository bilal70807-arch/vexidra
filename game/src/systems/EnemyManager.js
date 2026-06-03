export class EnemyManager {
  constructor(scene, player, pendulum) {
    this.scene = scene
    this.player = player
    this.pendulum = pendulum
    this.enemies = []
    this.particles = []
    this.floatingTexts = []
    this.graphics = scene.add.graphics().setDepth(2)
    this.spawnEnemy('enforcer')
    this.spawnEnemy('enforcer')
    this.spawnEnemy('zealot')
    this.spawnEnemy('zealot')
    this.scene.time.addEvent({
      delay: 8000,
      callback: () => {
        if (this.enemies.filter(e => !e.dead).length < 6)
          this.spawnEnemy(Math.random() < 0.5 ? 'enforcer' : 'zealot')
      },
      loop: true
    })
  }
  spawnEnemy(type) {
    const W = this.scene.scale.width
    const H = this.scene.scale.height
    const side = Math.floor(Math.random() * 4)
    let x, y
    if (side === 0) { x = Math.random() * W; y = -30 }
    else if (side === 1) { x = W + 30; y = Math.random() * H }
    else if (side === 2) { x = Math.random() * W; y = H + 30 }
    else { x = -30; y = Math.random() * H }
    this.enemies.push({
      x, y,
      r: type === 'enforcer' ? 13 : 9,
      hp: type === 'enforcer' ? 3 : 2,
      maxHp: type === 'enforcer' ? 3 : 2,
      type,
      speed: type === 'zealot' ? 1.6 : 1.0,
      vx: 0, vy: 0,
      rot: Math.random() * Math.PI * 2,
      dead: false
    })
  }
  attackNearest(tx, ty) {
    let best = null, bd = 999
    for (const e of this.enemies) {
      if (e.dead) continue
      const d = Math.hypot(e.x - tx, e.y - ty)
      if (d < 90 && d < bd) { bd = d; best = e }
    }
    if (best) {
      best.hp--
      this.floatingTexts.push({ x: best.x, y: best.y - 12, text: 'HIT', color: this.pendulum.getColorHex(), life: 1, vy: -1.2 })
      this.pendulum.shift(this.pendulum.dominant, 2)
      this.player.triggerAura(1)
      for (let i = 0; i < 6; i++) {
        this.particles.push({ x: best.x, y: best.y, vx: (Math.random()-0.5)*6, vy: (Math.random()-0.5)*6, col: this.pendulum.getColorHex(), life: 0.8, size: 3 })
      }
      if (best.hp <= 0) this.killEnemy(best)
    }
  }
  killEnemy(e) {
    e.dead = true
    const col = e.type === 'enforcer' ? '#FAC775' : '#E24B4A'
    for (let i = 0; i < 16; i++) {
      this.particles.push({ x: e.x, y: e.y, vx: (Math.random()-0.5)*8, vy: (Math.random()-0.5)*8, col, life: 1, size: 3 })
    }
    this.floatingTexts.push({ x: e.x, y: e.y - 16, text: '+1 ◆', color: '#FAC775', life: 1.2, vy: -1.2 })
    this.scene.events.emit('enemyKilled')
  }
  useSkill(skillName) {
    const pos = this.player.getPosition()
    const col = this.pendulum.getColorHex()
    if (skillName === 'dash') {
      this.player.dash()
      this.floatingTexts.push({ x: pos.x, y: pos.y - 25, text: 'INERTIAL SNAP', color: '#888780', life: 1.2, vy: -1 })
    }
    if (skillName === 'main') {
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x-pos.x, e.y-pos.y) < 140) { e.hp--; if (e.hp <= 0) this.killEnemy(e) }
      }
      for (let i = 0; i < 20; i++) {
        this.particles.push({ x: pos.x, y: pos.y, vx: Math.cos(i/20*Math.PI*2)*6, vy: Math.sin(i/20*Math.PI*2)*6, col, life: 0.9, size: 3 })
      }
      this.floatingTexts.push({ x: pos.x, y: pos.y - 25, text: this.pendulum.getName() + ' SKILL', color: col, life: 1.2, vy: -1 })
      this.pendulum.shift(this.pendulum.dominant, 10)
      this.player.triggerAura(2)
      this.scene.cameras.main.shake(150, 0.006)
    }
    if (skillName === 'blast') {
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x-pos.x, e.y-pos.y) < 180) { e.hp -= 2; if (e.hp <= 0) this.killEnemy(e) }
      }
      for (let i = 0; i < 28; i++) {
        this.particles.push({ x: pos.x, y: pos.y, vx: (Math.random()-0.5)*14, vy: (Math.random()-0.5)*14, col: '#E24B4A', life: 1, size: 4 })
      }
      this.floatingTexts.push({ x: pos.x, y: pos.y - 25, text: 'CHAIN BLAST', color: '#E24B4A', life: 1.2, vy: -1 })
      this.pendulum.shift('rebel', 14)
      this.player.triggerAura(3)
      this.scene.cameras.main.shake(200, 0.01)
    }
  }
  update() {
    const pos = this.player.getPosition()
    this.graphics.clear()
    for (const e of this.enemies) {
      if (e.dead) continue
      const dx = pos.x - e.x, dy = pos.y - e.y, d = Math.hypot(dx, dy)
      if (d > 0) { e.vx += (dx/d)*e.speed*0.12; e.vy += (dy/d)*e.speed*0.12 }
      if (e.type === 'zealot') { e.vx += (Math.random()-0.5)*0.5; e.vy += (Math.random()-0.5)*0.5; e.rot += 0.1 }
      e.vx *= 0.87; e.vy *= 0.87; e.x += e.vx; e.y += e.vy
      const col = e.type === 'enforcer' ? 0xFAC775 : 0xE24B4A
      if (e.type === 'zealot') {
        for (let i = 0; i < 5; i++) {
          const a = e.rot + (i/5)*Math.PI*2
          this.graphics.lineStyle(1, col, 0.5)
          this.graphics.beginPath()
          this.graphics.moveTo(e.x, e.y)
          this.graphics.lineTo(e.x + Math.cos(a)*e.r*1.8, e.y + Math.sin(a)*e.r*1.8)
          this.graphics.strokePath()
        }
      }
      this.graphics.fillStyle(col, 0.2)
      this.graphics.fillCircle(e.x, e.y, e.r)
      this.graphics.lineStyle(1.5, col, 1)
      this.graphics.strokeCircle(e.x, e.y, e.r)
      const hw = e.r * 2.4
      this.graphics.fillStyle(0xffffff, 0.1)
      this.graphics.fillRect(e.x-hw/2, e.y-e.r-9, hw, 3)
      this.graphics.fillStyle(col, 1)
      this.graphics.fillRect(e.x-hw/2, e.y-e.r-9, hw*(e.hp/e.maxHp), 3)
    }
    for (let i = this.particles.length-1; i >= 0; i--) {
      const p = this.particles[i]
      p.x += p.vx; p.y += p.vy; p.life -= 0.04
      if (p.life <= 0) { this.particles.splice(i, 1); continue }
      this.graphics.fillStyle(parseInt(p.col.replace('#',''), 16), p.life)
      this.graphics.fillCircle(p.x, p.y, p.size * p.life)
    }
    for (let i = this.floatingTexts.length-1; i >= 0; i--) {
      const f = this.floatingTexts[i]
      f.y += f.vy; f.life -= 0.025
      if (f.life <= 0) { this.floatingTexts.splice(i, 1); continue }
      const t = this.scene.add.text(f.x, f.y, f.text, {
        fontSize: '11px', color: f.color, fontFamily: 'sans-serif', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(10).setAlpha(f.life)
      this.scene.time.delayedCall(50, () => t.destroy())
    }
    this.enemies = this.enemies.filter(e => !e.dead)
  }
}