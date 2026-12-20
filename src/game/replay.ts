import { Run, gap } from './run'
export class Replay {
  private distances = new Float64Array(180)
  private pickups = new Int32Array(180)
  private speeds = new Float32Array(180)
  end = 0
  cursor = 0
  record(run: Run) {
    const index = run.ticks % 180
    this.distances[index] = run.distance
    this.pickups[index] = run.pickup
    this.speeds[index] = run.speed
    this.end = run.ticks
    this.cursor = Math.max(1, this.end - 120)
  }
  advance(run: Run) {
    this.cursor = Math.min(this.end, this.cursor + 0.5)
    run.ticks = Math.ceil(this.cursor)
    const i = run.ticks % 180
    run.previous = run.history[(i + 179) % 180]
    run.y = run.history[i]
    run.distance = this.distances[i]
    run.pickup = this.pickups[i]
    run.speed = this.speeds[i]
    return this.cursor === this.end
  }
}
export function pilot(run: Run) {
  const i = Math.max(0, Math.ceil((run.distance - 40) / gap))
  const target = run.mask(i) & 1 ? 1 : -1
  if (42 + i * gap - run.distance < run.speed * 0.49 && run.target !== target) run.flip()
  run.step()
}
