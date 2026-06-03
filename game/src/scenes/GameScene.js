import Phaser from 'phaser'
import { PsychePendulum } from '../systems/PsychePendulum.js'
import { Player } from '../entities/Player.js'
import { EnemyManager } from '../systems/EnemyManager.js'

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
  }
  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.bg = this.add.rectangle(W/2, H/2, W, H, 0x08080f)
    this.gridGraphics = this.add.graphics()
    this.pendulum = new PsychePendulum()
    this.player = new Player(this, W/2, H/2, this.pendulum)
    this.enemyManager = new EnemyManager(this, this.player, this.pendulum)
    this.joyBase = { x: W*0.13, y: H*0.75, r: 55 }
    this.joyStick = { x: 0, y: 0, active: false, pointerId: -1 }
    this.input.on('pointerdown', (ptr) => {
      if (ptr.x < W*0.45) {
        this.joyStick.active = true
        this.joyStick.pointerId = ptr.id
        this.joyStick.x = 0
        this.joyStick.y = 0
      } else {
        this.enemyManager.attackNearest(ptr.x, ptr.y)
      }
    })
    this.input.on('pointermove', (ptr) => {
      if (this.joyStick.active && ptr.id === this.joyStick.pointerId) {
        let dx = ptr.x - this.joyBase.x
        let dy = ptr.y - this.joyBase.y
        const d = Math.sqrt(dx*dx + dy*dy)
        if (d > this.joyBase.r) { dx = dx/d*this.joyBase.r; dy = dy/d*this.joyBase.r }
        this.joyStick.x = dx
        this.joyStick.y = dy
      }
    })
    this.input.on('pointerup', (ptr) => {
      if (ptr.id === this.joyStick.pointerId) {
        this.joyStick.active = false
        this.joyStick.x = 0
        this.joyStick.y = 0
      }
    })
    this.scene.launch('UIScene', { pendulum: this.pendulum })
    this.cameras.main.fadeIn(500, 8, 8, 15)
    this.drawGrid()
  }
  drawGrid() {
    const W = this.scale.width
    const H = this.scale.height
    const colors = { nomad: 0x333330, ruler: 0x4a3800, rebel: 0x4a0000, caregiver: 0x004a30 }
    this.gridGraphics.clear()
    this.gridGraphics.lineStyle(0.5, colors[this.pendulum?.dominant || 'ruler'], 0.3)
    for (let x = 0; x < W; x += 55) { this.gridGraphics.moveTo(x,0); this.gridGraphics.lineTo(x,H) }
    for (let y = 0; y < H; y += 55) { this.gridGraphics.moveTo(0,y); this.gridGraphics.lineTo(W,y) }
    this.gridGraphics.strokePath()
  }
  update() {
    const spd = 3.5
    const jx = this.joyStick.x / this.joyBase.r
    const jy = this.joyStick.y / this.joyBase.r
    this.player.move(jx * spd, jy * spd)
    this.enemyManager.update()
    this.drawGrid()
  }
}