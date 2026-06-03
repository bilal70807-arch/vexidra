export class Player {
  constructor(scene, x, y, pendulum) {
    this.scene = scene
    this.pendulum = pendulum
    this.x = x
    this.y = y
    this.trail = []
    this.aura = 0
    this.trailGraphics = scene.add.graphics().setDepth(1)
    this.auraRing = scene.add.graphics().setDepth(2)
    this.body = scene.add.graphics().setDepth(3)
    this.zone = scene.add.zone(x, y, 28, 28)
    scene.physics.add.existing(this.zone)
    this.pendulum.onChange(() => { this.aura = 1.5 })
  }
  move(vx, vy) {
    const W = this.scene.scale.width
    const H = this.scene.scale.height
    this.x = Phaser.Math.Clamp(this.x + vx, 20, W - 20)
    this.y = Phaser.Math.Clamp(this.y + vy, 20, H - 20)
    this.zone.setPosition(this.x, this.y)
    if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) {
      this.trail.push({ x: this.x, y: this.y })
      if (this.trail.length > 12) this.trail.shift()
    }
    this.draw()
  }
  triggerAura(strength) { this.aura = strength }
  dash() {
    this.aura = 3
    this.pendulum.shift('nomad', 8)
    this.scene.cameras.main.shake(120, 0.004)
  }
  draw() {
    const col = this.pendulum.getColor()
    this.trailGraphics.clear()
    this.trail.forEach((t, i) => {
      this.trailGraphics.fillStyle(col, (i / this.trail.length) * 0.3)
      this.trailGraphics.fillCircle(t.x, t.y, 10)
    })
    this.auraRing.clear()
    if (this.aura > 0) {
      this.auraRing.lineStyle(1.5, col, this.aura * 0.4)
      this.auraRing.strokeCircle(this.x, this.y, 28 + this.aura * 8)
      this.aura *= 0.9
    }
    this.body.clear()
    this.body.lineStyle(2, col, 0.8)
    this.body.strokeCircle(this.x, this.y, 14)
    this.body.fillStyle(0xe8e0ff, 1)
    this.body.fillCircle(this.x, this.y, 12)
    this.body.fillStyle(col, 1)
    this.body.fillCircle(this.x, this.y - 8, 3)
  }
  getPosition() { return { x: this.x, y: this.y } }
}