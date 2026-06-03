import Phaser from 'phaser'

class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }) }
  create() {
    const W = this.scale.width, H = this.scale.height
    this.cameras.main.setBackgroundColor('#08080f')
    this.add.text(W/2, H/2-40, 'THE VEXIDRA', { fontSize:'28px', color:'#e8e0ff', fontFamily:'sans-serif', fontStyle:'bold' }).setOrigin(0.5)
    this.add.text(W/2, H/2, 'Echoes of the Psyche', { fontSize:'13px', color:'#5F5E5A', fontFamily:'sans-serif' }).setOrigin(0.5)
    this.time.delayedCall(2000, () => this.scene.start('GameScene'))
  }
}

const ARCH = {
  nomad:     { color: 0x888780, hex: '#888780', name: 'NOMAD' },
  ruler:     { color: 0xFAC775, hex: '#FAC775', name: 'RULER' },
  rebel:     { color: 0xE24B4A, hex: '#E24B4A', name: 'REBEL' },
  caregiver: { color: 0x5DCAA5, hex: '#5DCAA5', name: 'CAREGIVER' }
}

class Pendulum {
  constructor() {
    this.axes = { nomad:25, ruler:50, rebel:15, caregiver:10 }
    this.dominant = 'ruler'
    this.crisis = 0
    this.listeners = []
  }
  shift(arch, amt) {
    this.axes[arch] = Math.min(100, this.axes[arch] + amt)
    const total = Object.values(this.axes).reduce((a,b)=>a+b,0)
    for (const k of Object.keys(this.axes)) this.axes[k] = this.axes[k]/total*100
    let max=0
    for (const [k,v] of Object.entries(this.axes)) if(v>max){max=v;this.dominant=k}
    this.crisis = Math.min(100, this.crisis+5)
    this.listeners.forEach(fn=>fn(this))
  }
  on(fn) { this.listeners.push(fn) }
  color() { return ARCH[this.dominant].color }
  hex() { return ARCH[this.dominant].hex }
  name() { return ARCH[this.dominant].name }
}

class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }) }

  create() {
    const W = this.scale.width, H = this.scale.height
    this.W = W; this.H = H
    this.pen = new Pendulum()
    this.enemies = []
    this.particles = []
    this.floats = []
    this.mem = 0

    // Background
    this.bg = this.add.rectangle(W/2, H/2, W, H, 0x08080f)
    this.grid = this.add.graphics()
    this.enmG = this.add.graphics().setDepth(2)

    // Player
    this.px = W/2; this.py = H/2
    this.trail = []
    this.paura = 0
    this.trailG = this.add.graphics().setDepth(1)
    this.auraG = this.add.graphics().setDepth(2)
    this.playerG = this.add.graphics().setDepth(3)

    // UI
    this.uiG = this.add.graphics().setDepth(10)
    this.memTxt = this.add.text(16, 12, '◆ 0', { fontSize:'13px', color:'#FAC775', fontFamily:'sans-serif' }).setDepth(10)
    this.add.text(W/2, 12, 'THE THRESHOLD', { fontSize:'9px', color:'#ffffff30', fontFamily:'sans-serif' }).setOrigin(0.5,0).setDepth(10)
    this.archTxt = this.add.text(W-16, 12, 'RULER', { fontSize:'11px', color:'#FAC775', fontFamily:'sans-serif', fontStyle:'bold' }).setOrigin(1,0).setDepth(10)
    this.add.text(W/2, 34, 'INTERNAL CRISIS', { fontSize:'8px', color:'#E24B4A70', fontFamily:'sans-serif' }).setOrigin(0.5,0).setDepth(10)
    this.crisisBg = this.add.rectangle(W/2, 48, 140, 3, 0x1e1e2e).setDepth(10)
    this.crisisBar = this.add.rectangle(W/2-70, 48, 0, 3, 0xE24B4A).setOrigin(0,0.5).setDepth(10)

    // Joystick
    this.joyBase = { x: W*0.13, y: H*0.75, r: 55 }
    this.joy = { x:0, y:0, active:false, pid:-1 }

    // Skills
    this.skills = [
      { x:W-130, y:H-65, r:30, label:'DASH',  key:'dash',  hex:'#888780', col:0x888780, cd:0, max:80 },
      { x:W-65,  y:H-95, r:38, label:'STOMP', key:'main',  hex:'#FAC775', col:0xFAC775, cd:0, max:60 },
      { x:W-55,  y:H-42, r:26, label:'BLAST', key:'blast', hex:'#E24B4A', col:0xE24B4A, cd:0, max:100 },
    ]
    this.skillLabels = this.skills.map(s =>
      this.add.text(s.x, s.y+4, s.label, { fontSize:s.r>35?'10px':'8px', color:s.hex, fontFamily:'sans-serif', fontStyle:'bold' }).setOrigin(0.5).setDepth(11)
    )

    // Hint
    const hint = this.add.text(W/2, H-18, 'drag left to move  ·  tap enemies  ·  use skills bottom right', { fontSize:'9px', color:'#ffffff30', fontFamily:'sans-serif' }).setOrigin(0.5,1).setDepth(10)
    this.time.delayedCall(4000, ()=>{ this.tweens.add({ targets:hint, alpha:0, duration:1000 }) })

    // Pendulum listener
    this.pen.on((p) => {
      this.archTxt.setText(p.name())
      this.archTxt.setColor(p.hex())
      this.crisisBar.width = (p.crisis/100)*140
      const labels = { nomad:'SNAP', ruler:'STOMP', rebel:'BLAST', caregiver:'MEND' }
      this.skills[1].label = labels[p.dominant]
      this.skills[1].hex = p.hex()
      this.skills[1].col = p.color()
      this.skillLabels[1].setText(labels[p.dominant])
      this.skillLabels[1].setColor(p.hex())
    })

    // Touch input
    this.input.on('pointerdown', (ptr) => {
      if (ptr.x < this.W*0.45) {
        this.joy.active=true; this.joy.pid=ptr.id; this.joy.x=0; this.joy.y=0
      } else {
        // check skills
        let hit=false
        for (const s of this.skills) {
          if (s.cd<=0 && Math.hypot(ptr.x-s.x,ptr.y-s.y)<s.r+10) { this.useSkill(s.key); hit=true; break }
        }
        if (!hit) this.attackNearest(ptr.x, ptr.y)
      }
    })
    this.input.on('pointermove', (ptr) => {
      if (this.joy.active && ptr.id===this.joy.pid) {
        let dx=ptr.x-this.joyBase.x, dy=ptr.y-this.joyBase.y
        const d=Math.sqrt(dx*dx+dy*dy)
        if(d>this.joyBase.r){dx=dx/d*this.joyBase.r;dy=dy/d*this.joyBase.r}
        this.joy.x=dx; this.joy.y=dy
      }
    })
    this.input.on('pointerup', (ptr) => {
      if(ptr.id===this.joy.pid){this.joy.active=false;this.joy.x=0;this.joy.y=0}
    })

    // Spawn enemies
    for(let i=0;i<2;i++) this.spawnEnemy('enforcer')
    for(let i=0;i<2;i++) this.spawnEnemy('zealot')
    this.time.addEvent({ delay:8000, loop:true, callback:()=>{
      if(this.enemies.filter(e=>!e.dead).length<6)
        this.spawnEnemy(Math.random()<0.5?'enforcer':'zealot')
    }})

    this.cameras.main.fadeIn(600, 8, 8, 15)
    this.drawGrid()
  }

  spawnEnemy(type) {
    const W=this.W, H=this.H
    const side=Math.floor(Math.random()*4)
    let x,y
    if(side===0){x=Math.random()*W;y=-30}
    else if(side===1){x=W+30;y=Math.random()*H}
    else if(side===2){x=Math.random()*W;y=H+30}
    else{x=-30;y=Math.random()*H}
    this.enemies.push({ x,y, r:type==='enforcer'?13:9, hp:type==='enforcer'?3:2, maxHp:type==='enforcer'?3:2, type, spd:type==='zealot'?1.6:1.0, vx:0,vy:0, rot:Math.random()*6.28, dead:false })
  }

  attackNearest(tx,ty) {
    let best=null,bd=999
    for(const e of this.enemies){
      if(e.dead) continue
      const d=Math.hypot(e.x-tx,e.y-ty)
      if(d<90&&d<bd){bd=d;best=e}
    }
    if(best){
      best.hp--
      this.floats.push({x:best.x,y:best.y-12,text:'HIT',col:this.pen.hex(),life:1,vy:-1.2})
      this.pen.shift(this.pen.dominant,2)
      this.paura=1
      for(let i=0;i<6;i++) this.particles.push({x:best.x,y:best.y,vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6,col:this.pen.color(),life:.8,size:3})
      if(best.hp<=0) this.killEnemy(best)
    }
  }

  killEnemy(e) {
    e.dead=true
    const col=e.type==='enforcer'?0xFAC775:0xE24B4A
    const hex=e.type==='enforcer'?'#FAC775':'#E24B4A'
    for(let i=0;i<16;i++) this.particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8,col,life:1,size:3})
    this.floats.push({x:e.x,y:e.y-16,text:'+1 ◆',col:hex,life:1.2,vy:-1.2})
    this.mem++
    this.memTxt.setText('◆ '+this.mem)
  }

  useSkill(key) {
    const s=this.skills.find(s=>s.key===key)
    if(!s||s.cd>0) return
    s.cd=s.max
    const pos={x:this.px,y:this.py}
    if(key==='dash'){
      this.paura=3
      this.pen.shift('nomad',8)
      this.cameras.main.shake(120,.004)
      this.floats.push({x:pos.x,y:pos.y-25,text:'INERTIAL SNAP',col:'#888780',life:1.2,vy:-1})
    }
    if(key==='main'){
      for(const e of this.enemies) if(!e.dead&&Math.hypot(e.x-pos.x,e.y-pos.y)<140){e.hp--;if(e.hp<=0)this.killEnemy(e)}
      for(let i=0;i<20;i++) this.particles.push({x:pos.x,y:pos.y,vx:Math.cos(i/20*6.28)*6,vy:Math.sin(i/20*6.28)*6,col:this.pen.color(),life:.9,size:3})
      this.pen.shift(this.pen.dominant,10)
      this.paura=2
      this.cameras.main.shake(150,.006)
      this.floats.push({x:pos.x,y:pos.y-25,text:this.pen.name()+' SKILL',col:this.pen.hex(),life:1.2,vy:-1})
    }
    if(key==='blast'){
      for(const e of this.enemies) if(!e.dead&&Math.hypot(e.x-pos.x,e.y-pos.y)<180){e.hp-=2;if(e.hp<=0)this.killEnemy(e)}
      for(let i=0;i<28;i++) this.particles.push({x:pos.x,y:pos.y,vx:(Math.random()-.5)*14,vy:(Math.random()-.5)*14,col:0xE24B4A,life:1,size:4})
      this.pen.shift('rebel',14)
      this.paura=3
      this.cameras.main.shake(200,.01)
      this.floats.push({x:pos.x,y:pos.y-25,text:'CHAIN BLAST',col:'#E24B4A',life:1.2,vy:-1})
    }
  }

  drawGrid() {
    const cols={nomad:0x333330,ruler:0x4a3800,rebel:0x4a0000,caregiver:0x004a30}
    this.grid.clear()
    this.grid.lineStyle(.5,cols[this.pen.dominant],.3)
    for(let x=0;x<this.W;x+=55){this.grid.moveTo(x,0);this.grid.lineTo(x,this.H)}
    for(let y=0;y<this.H;y+=55){this.grid.moveTo(0,y);this.grid.lineTo(this.W,y)}
    this.grid.strokePath()
  }

  drawPlayer() {
    const col=this.pen.color()
    this.trailG.clear()
    this.trail.forEach((t,i)=>{
      this.trailG.fillStyle(col,(i/this.trail.length)*.3)
      this.trailG.fillCircle(t.x,t.y,10)
    })
    this.auraG.clear()
    if(this.paura>0){
      this.auraG.lineStyle(1.5,col,this.paura*.4)
      this.auraG.strokeCircle(this.px,this.py,28+this.paura*8)
      this.paura*=.9
    }
    this.playerG.clear()
    this.playerG.lineStyle(2,col,.8)
    this.playerG.strokeCircle(this.px,this.py,14)
    this.playerG.fillStyle(0xe8e0ff,1)
    this.playerG.fillCircle(this.px,this.py,12)
    this.playerG.fillStyle(col,1)
    this.playerG.fillCircle(this.px,this.py-8,3)
  }

  drawEnemies() {
    this.enmG.clear()
    for(const e of this.enemies){
      if(e.dead) continue
      const col=e.type==='enforcer'?0xFAC775:0xE24B4A
      if(e.type==='zealot'){
        for(let i=0;i<5;i++){
          const a=e.rot+i/5*6.28
          this.enmG.lineStyle(1,col,.5)
          this.enmG.beginPath()
          this.enmG.moveTo(e.x,e.y)
          this.enmG.lineTo(e.x+Math.cos(a)*e.r*1.8,e.y+Math.sin(a)*e.r*1.8)
          this.enmG.strokePath()
        }
      }
      this.enmG.fillStyle(col,.2); this.enmG.fillCircle(e.x,e.y,e.r)
      this.enmG.lineStyle(1.5,col,1); this.enmG.strokeCircle(e.x,e.y,e.r)
      const hw=e.r*2.4
      this.enmG.fillStyle(0xffffff,.1); this.enmG.fillRect(e.x-hw/2,e.y-e.r-9,hw,3)
      this.enmG.fillStyle(col,1); this.enmG.fillRect(e.x-hw/2,e.y-e.r-9,hw*(e.hp/e.maxHp),3)
    }
  }

  drawUI() {
    const g=this.uiG
    g.clear()
    const jb=this.joyBase
    // Joystick base
    g.lineStyle(1.5,0xffffff,.1); g.strokeCircle(jb.x,jb.y,jb.r)
    g.fillStyle(0xffffff,.04); g.fillCircle(jb.x,jb.y,jb.r)
    // Joystick thumb
    const tx=jb.x+this.joy.x, ty=jb.y+this.joy.y
    g.fillStyle(this.pen.color(),.25); g.fillCircle(tx,ty,22)
    g.lineStyle(1.5,this.pen.color(),.6); g.strokeCircle(tx,ty,22)
    // Pendulum
    const px=jb.x, py=jb.y-85, pr=28
    g.fillStyle(0x000000,.6); g.fillCircle(px,py,pr)
    g.lineStyle(1,0xffffff,.1); g.strokeCircle(px,py,pr)
    const segs=[{s:-1.57,e:0,col:0xFAC775},{s:0,e:1.57,col:0x5DCAA5},{s:1.57,e:3.14,col:0xE24B4A},{s:3.14,e:4.71,col:0x888780}]
    segs.forEach(seg=>{ g.fillStyle(seg.col,.25); g.slice(px,py,pr-2,seg.s,seg.e,false); g.fillPath() })
    g.lineStyle(.5,0xffffff,.08)
    g.beginPath();g.moveTo(px,py-pr);g.lineTo(px,py+pr);g.strokePath()
    g.beginPath();g.moveTo(px-pr,py);g.lineTo(px+pr,py);g.strokePath()
    const nx=px+(this.pen.axes.ruler-this.pen.axes.nomad)*.25
    const ny=py+(this.pen.axes.caregiver-this.pen.axes.rebel)*.25
    g.lineStyle(2,this.pen.color(),1)
    g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.strokePath()
    g.fillStyle(0xe8e0ff,1);g.fillCircle(px,py,3)
    // Skills
    this.skills.forEach((s,i)=>{
      if(s.cd>0) s.cd--
      const frac=s.cd/s.max
      g.fillStyle(s.col,frac>.0?0.05:0.15); g.fillCircle(s.x,s.y,s.r)
      g.lineStyle(1.5,s.col,frac>0?.3:.7); g.strokeCircle(s.x,s.y,s.r)
      if(frac>0){ g.lineStyle(2.5,s.col,.8); g.beginPath(); g.arc(s.x,s.y,s.r,-1.57,-1.57+6.28*(1-frac)); g.strokePath() }
      if(this.skillLabels[i]){ this.skillLabels[i].setText(s.label); this.skillLabels[i].setColor(s.hex); this.skillLabels[i].setAlpha(frac>0?.4:1) }
    })
  }

  update() {
    // Move player
    const spd=3.5
    const jx=this.joy.x/this.joyBase.r
    const jy=this.joy.y/this.joyBase.r
    this.px=Phaser.Math.Clamp(this.px+jx*spd,20,this.W-20)
    this.py=Phaser.Math.Clamp(this.py+jy*spd,20,this.H-20)
    if(Math.abs(jx)>.05||Math.abs(jy)>.05){
      this.trail.push({x:this.px,y:this.py})
      if(this.trail.length>12) this.trail.shift()
    }
    // Move enemies
    for(const e of this.enemies){
      if(e.dead) continue
      const dx=this.px-e.x,dy=this.py-e.y,d=Math.hypot(dx,dy)
      if(d>0){e.vx+=(dx/d)*e.spd*.12;e.vy+=(dy/d)*e.spd*.12}
      if(e.type==='zealot'){e.vx+=(Math.random()-.5)*.5;e.vy+=(Math.random()-.5)*.5;e.rot+=.1}
      e.vx*=.87;e.vy*=.87;e.x+=e.vx;e.y+=e.vy
    }
    // Particles
    for(let i=this.particles.length-1;i>=0;i--){
      const p=this.particles[i]
      p.x+=p.vx;p.y+=p.vy;p.life-=.04
      if(p.life<=0){this.particles.splice(i,1);continue}
      this.enmG.fillStyle(typeof p.col==='string'?parseInt(p.col.replace('#',''),16):p.col,p.life)
      this.enmG.fillCircle(p.x,p.y,p.size*p.life)
    }
    // Floating texts
    for(let i=this.floats.length-1;i>=0;i--){
      const f=this.floats[i]
      f.y+=f.vy;f.life-=.025
      if(f.life<=0){this.floats.splice(i,1);continue}
      const t=this.add.text(f.x,f.y,f.text,{fontSize:'11px',color:f.col,fontFamily:'sans-serif',fontStyle:'bold'}).setOrigin(0.5).setDepth(10).setAlpha(f.life)
      this.time.delayedCall(50,()=>t.destroy())
    }
    this.enemies=this.enemies.filter(e=>!e.dead)
    this.drawGrid()
    this.drawPlayer()
    this.drawEnemies()
    this.drawUI()
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#08080f',
  scene: [BootScene, GameScene],
  physics: { default:'arcade', arcade:{ gravity:{y:0}, debug:false } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 }
})