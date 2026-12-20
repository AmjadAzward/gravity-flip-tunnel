import { powerAt, feverDuration, extension } from './boosts'
import { Sprint, course, sprintTicks, penalty } from './sprint'
import { random, today, type Mode } from './rng'
import { chunks } from './chunks'
export const gap = 21,
  cap = 36,
  flipTicks = 20
export const fullCharge = 5
export class Run {
  previous = -4.5
  history = new Float32Array(180).fill(-4.5)
  ticks = 0
  distance = 0
  speed = 18
  y = -4.5
  target = -1
  score = 0
  combo = 1
  best = 1
  dead = false
  event = 0
  charge = 0
  saves = 0
  orbs = 0
  power = 0
  remaining = 0
  fever = 0
  fevers = 0
  streak = 0
  bonusXP = 0
  lastOrb = -2
  powerUps = 0
  closeCalls = 0
  shattered = -1
  burstTick = -100
  burstY = 0
  get shield() {
    return this.charge === fullCharge
  }
  private last = -500
  private points = 0
  pickup = -1
  readonly date = today()
  private order = new Uint8Array(chunks.length * 64)
  readonly sprint?: Sprint
  get finished() {
    return !!this.sprint && this.ticks >= sprintTicks
  }
  constructor(
    readonly mode: Mode = 'endless',
    ghost = '',
  ) {
    if (mode === 'sprint') this.sprint = new Sprint(ghost)
    const rng = random(mode === 'daily' ? this.date : this.sprint ? course : String(Math.random()))
    for (let i = 0; i < this.order.length; i++) {
      const j = i - Math.floor(rng() * ((i % chunks.length) + 1))
      this.order[i] = this.order[j]
      this.order[j] = i % chunks.length
    }
  }
  mask(i: number) {
    return chunks[this.order[Math.floor(i / 3) % this.order.length]][i % 3]
  }
  flip() {
    this.target *= -1
  }
  step() {
    if (this.finished) return
    this.ticks++
    if (this.fever) this.fever--
    if (this.remaining > 0) {
      this.remaining--
      if (!this.remaining) this.power = 0
    }
    this.speed = Math.min(cap, 18 + this.ticks / 180) * (this.power === 4 ? 0.67 : 1)
    if (this.power === 2 && this.ticks % 60 === 0) this.bonusXP++
    this.distance += this.speed / 60
    this.previous = this.y
    this.y +=
      Math.sign(this.target * 4.5 - this.y) *
      Math.min(9 / flipTicks, Math.abs(this.target * 4.5 - this.y))
    this.history[this.ticks % 180] = this.y
    this.event = 0
    if (this.ticks - this.last > 150) this.combo = 1
    this.points += (this.speed * this.combo) / 60
    const i = Math.round((this.distance - 42) / gap)
    if (i >= 0) {
      const dz = 42 + i * gap - this.distance
      const limit = 2.55 - extension(i, this.ticks)
      if (dz < -0.94 && this.lastOrb !== i) this.streak = 0
      const side = this.mask(i) & 1 ? -1 : 1
      // A broken shield removes the gate for every remaining collision tick.
      if (this.shattered === i) return this.finishTick()
      if (Math.abs(dz) < 1.15 && this.y * side > limit) {
        if (this.power === 3) {
          this.shattered = i
          this.burstTick = this.ticks
          this.burstY = this.y
          this.event = 5
        } else if (!this.shield && this.sprint) {
          this.sprint.lost = Math.min(this.score, penalty)
          this.points -= this.sprint.lost
          this.sprint.hits++
          this.combo = 1
          this.shattered = i
          this.burstTick = this.ticks
          this.burstY = this.y
          this.event = 4
        } else if (!this.shield) this.dead = true
        else {
          this.shattered = i
          this.saves++
          this.charge = 0
          this.combo = 1
          this.burstTick = this.ticks
          this.burstY = this.y
          this.event = 3
        }
        return this.finishTick()
      }
      if (
        this.pickup !== i &&
        ((Math.abs(dz) < 0.94 && this.y * side < (this.power === 1 ? 0 : -3.38)) ||
          (dz <= -1.15 && dz > -1.15 - this.speed / 60 && this.y * side > limit - 0.85))
      ) {
        this.pickup = i
        this.event = this.y * side < 0 ? 1 : 2
        if (this.event === 1) {
          this.points += 50
          this.orbs++
          if (this.power === 2) this.bonusXP += 3
          this.streak = this.lastOrb === i - 1 ? this.streak + 1 : 1
          this.lastOrb = i
          if (this.streak % 10 === 0) {
            this.fever = feverDuration
            this.fevers++
            this.bonusXP += 25
          }
          const power = powerAt(i, !!this.sprint)
          if (power) {
            this.power = power
            this.powerUps++
            this.remaining = power === 3 ? 150 : 240
          }
        } else this.closeCalls++
        this.charge = Math.min(fullCharge, this.charge + this.event)
        this.last = this.ticks
        this.combo = Math.min(5, this.combo + 1)
        this.best = Math.max(this.best, this.combo)
      }
    }
    this.finishTick()
  }
  private finishTick() {
    this.sprint?.record(this.ticks, this.y)
    this.score = Math.floor(this.points)
  }
  collected(i: number) {
    return this.pickup === i
  }
}
