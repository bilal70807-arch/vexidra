export class PsychePendulum {
  constructor() {
    this.axes = { nomad: 25, ruler: 50, rebel: 15, caregiver: 10 }
    this.dominant = 'ruler'
    this.crisis = 0
    this.listeners = []
  }
  shift(archetype, amount) {
    this.axes[archetype] = Math.min(100, this.axes[archetype] + amount)
    this.normalize()
    this.updateDominant()
    this.crisis = Math.min(100, this.crisis + 5)
    this.emit()
  }
  normalize() {
    const total = Object.values(this.axes).reduce((a, b) => a + b, 0)
    for (const k of Object.keys(this.axes)) this.axes[k] = (this.axes[k] / total) * 100
  }
  updateDominant() {
    let max = 0
    for (const [k, v] of Object.entries(this.axes)) {
      if (v > max) { max = v; this.dominant = k }
    }
  }
  onChange(fn) { this.listeners.push(fn) }
  emit() { for (const fn of this.listeners) fn(this) }
  getColor() {
    return { nomad: 0x888780, ruler: 0xFAC775, rebel: 0xE24B4A, caregiver: 0x5DCAA5 }[this.dominant]
  }
  getColorHex() {
    return { nomad: '#888780', ruler: '#FAC775', rebel: '#E24B4A', caregiver: '#5DCAA5' }[this.dominant]
  }
  getName() {
    return { nomad: 'NOMAD', ruler: 'RULER', rebel: 'REBEL', caregiver: 'CAREGIVER' }[this.dominant]
  }
}