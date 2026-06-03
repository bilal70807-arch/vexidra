export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' })
  }
  init(data) {
    this.pendulum = data.pendulum
    this.memFragments = 0
    this.skillButtons = [
      { x: 0, y: 0, r: 30, label: 'DASH',  key: 'dash',  color: '#888780', cd: 0, maxCd: 80 },
      { x: 0, y: 0, r: 38, label: 'STOMP', key: 'main',  color: '#FAC775', cd: 0, maxCd: 60 },
      { x: 0, y: 0, r: 26, label: 'BLAST', key: 'blast', color: '#E24B4A', cd: 0, maxCd: 100 },
    ]
  }
  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.skillButtons[0].x = W-130; this.skillButtons[0].y = H-65
    this.skillButtons[1].x = W-65;  this.skillButtons[1].y = H-95
    this.skillButtons[2].x = W-55;  this.skillButtons[2].y = H-42
    this.memText = this.add.text(16, 12, '◆ 0', { fontSize: '13px', color: '#FAC775', fontFamily: 'sans-serif' }).setDepth(10)
    this.add.text(W/2, 12, 'THE THRESHOLD', { fontSize: '9px', color: '#ffffff30', fontFamily: 'sans-serif' }).setOrigin(0.5, 0).setDepth(10)
    this.archText = this.add.text(W-16, 12, 'RULER', { fontSize: '11px', color: '#FAC775', fontFamily: 'sans-serif', fontStyle: 'bold' }).setOrigin(1, 0).setDepth(10)
    this.add.text(W/2, 34, 'INTERNAL CRISIS', { fontSize: '8px', color: '#E24B4A70', fontFamily: 'sans-serif' }).setOrigin(0.5, 0).setDepth(10)
    this.crisisBarBg = this.add.rectangle(W/2, 48, 140, 3, 0x1e1e2e).setDepth(10)
    this.crisisBar = this.add.rectangle(W/2-70, 48, 0, 3, 0xE24B4A).setOrigin(0, 0.5).setDepth(10)
    this.pendulumG = this.add.graphics().setDepth(10)
    this.joyG = this.add.graphics().setDepth(10)
    this.skillG = this.add.graphics().setDepth(10)
    this.skillLabels = this.skillButtons.map(s =>
      this.add.text(s.x, s.y+4, s.label, { fontSize: s.r>35?'10px':'8px', color: s.color, fontFamily: 'sans-serif', fontStyle: 'bold' }).setOrigin(0.5).setDepth(11)
    )
    this.input.on('pointerdown', (ptr) => {
      if (ptr.x > this.scale.width * 0.45) {
        for (const s of this.skillButtons) {
          if (s.cd <= 0 && Math.hypot(ptr.x-s.x, ptr.y-s.y) < s.r+10) {
            s.cd = s.maxCd
            this.scene.get('GameScene').enemyManager.useSkill(s.key)
            break
          }
        }
      }
    })
    this.scene.get('GameScene').events.on('enemyKilled', () => {
      this.memFragments++
      this.memText.setText('◆ ' + this.memFragments)
    })
    this.pendulum.onChange((p) => {
      this.archText.setText(p.getName())
      this.archText.setColor(p.getColorHex())
      this.crisisBar.width = (p.crisis/100)*140
      const labels = { nomad:'SNAP', ruler:'STOMP', rebel:'BLAST', caregiver:'MEND' }
      const colors = { nomad:'#888780', ruler:'#FAC775', rebel:'#E24B4A', caregiver:'#5DCAA5' }
      this.skillButtons[1].label = labels[p.dominant]
      this.skillButtons[1].color = colors[p.dominant]
    })
    const hint = this.add.text(W/2, H-18, 'drag left to move  ·  tap enemies  ·  use skills bottom right', { fontSize: '9px', color: '#ffffff25', fontFamily: 'sans-serif' }).setOrigin(0.5,1).setDepth(10)
    this.time.delayedCall(4000, () => { this.tweens.add({ targets: hint, alpha: 0, duration: 1000 }) })
  }
  drawPendulum() {
    const g = this.pendulumG
    const gs = this.scene.get('GameScene')
    if (!gs.joyBase) return
    const px = gs.joyBase.x, py = gs.joyBase.y - 85, pr = 28
    g.clear()
    g.fillStyle(0x000000, 0.6); g.fillCircle(px,py,pr)
    g.lineStyle(1,0xffffff,0.1); g.strokeCircle(px,py,pr)
    const segs = [{s:-Math.PI/2,e:0,col:0xFAC775},{s:0,e:Math.PI/2,col:0x5DCAA5},{s:Math.PI/2,e:Math.PI,col:0xE24B4A},{s:Math.PI,e:-Math.PI/2,col:0x888780}]
    segs.forEach(seg => { g.fillStyle(seg.col,0.25); g.slice(px,py,pr-2,seg.s,seg.e,false); g.fillPath() })
    g.lineStyle(0.5,0xffffff,0.08)
    g.beginPath(); g.moveTo(px,py-pr); g.lineTo(px,py+pr); g.strokePath()
    g.beginPath(); g.moveTo(px-pr,py); g.lineTo(px+pr,py); g.strokePath()
    const nx = px+(this.pendulum.axes.ruler-this.pendulum.axes.nomad)*0.25
    const ny = py+(this.pendulum.axes.caregiver-this.pendulum.axes.rebel)*0.25
    g.lineStyle(2,this.pendulum.getColor(),1)
    g.beginPath(); g.moveTo(px,py); g.lineTo(nx,ny); g.strokePath()
    g.fillStyle(0xe8e0ff,1); g.fillCircle(px,py,3)
  }
  drawJoystick() {
    const g = this.joyG
    const gs = this.scene.get('GameScene')
    if (!gs.joyBase) return
    const {x,y,r} = gs.joyBase
    const joy = gs.joyStick
    g.clear()
    g.lineStyle(1.5,0xffffff,0.1); g.strokeCircle(x,y,r)
    g.fillStyle(0xffffff,0.04); g.fillCircle(x,y,r)
    g.fillStyle(this.pendulum.getColor(),0.2); g.fillCircle(x+(joy?.x||0),y+(joy?.y||0),22)
    g.lineStyle(1.5,this.pendulum.getColor(),0.5); g.strokeCircle(x+(joy?.x||0),y+(joy?.y||0),22)
  }
  drawSkills() {
    const g = this.skillG
    g.clear()
    this.skillButtons.forEach((s,i) => {
      if (s.cd>0) s.cd--
      const frac = s.cd/s.maxCd
      const col = parseInt(s.color.replace('#',''),16)
      g.fillStyle(col, frac>0?0.05:0.15); g.fillCircle(s.x,s.y,s.r)
      g.lineStyle(1.5,col,frac>0?0.3:0.7); g.strokeCircle(s.x,s.y,s.r)
      if (frac>0) { g.lineStyle(2.5,col,0.8); g.beginPath(); g.arc(s.x,s.y,s.r,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-frac)); g.strokePath() }
      if (this.skillLabels[i]) { this.skillLabels[i].setText(s.label); this.skillLabels[i].setColor(s.color); this.skillLabels[i].setAlpha(frac>0?0.4:1) }
    })
  }
  update() {
    this.drawPendulum()
    this.drawJoystick()
    this.drawSkills()
  }
}