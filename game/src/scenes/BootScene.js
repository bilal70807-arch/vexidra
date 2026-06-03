import Phaser from 'phaser'

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload() {
    this.cameras.main.setBackgroundColor('#08080f')
    const W = this.scale.width
    const H = this.scale.height
    this.add.text(W / 2, H / 2 - 40, 'THE VEXIDRA', {
      fontSize: '22px', color: '#e8e0ff', fontFamily: 'sans-serif', fontStyle: 'bold'
    }).setOrigin(0.5)
    this.add.text(W / 2, H / 2, 'Echoes of the Psyche', {
      fontSize: '12px', color: '#5F5E5A', fontFamily: 'sans-serif'
    }).setOrigin(0.5)
    this.add.text(W / 2, H / 2 + 30, 'Loading...', {
      fontSize: '10px', color: '#333333', fontFamily: 'sans-serif'
    }).setOrigin(0.5)
  }

  create() {
    this.time.delayedCall(1500, () => {
      this.scene.start('GameScene')
    })
  }
}