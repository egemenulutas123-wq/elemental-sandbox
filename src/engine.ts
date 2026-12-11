export enum E { Empty, Sand, Water, Stone, Wood, Fire, Lava, Powder, Acid, Ice, Steam, Smoke, Metal, Spark, Plant }

export const elements = [
  ['Silgi', '#25292b'], ['Kum', '#e4bb75'], ['Su', '#409fea'], ['Taş', '#858b9c'],
  ['Ahşap', '#ae7043'], ['Ateş', '#ffa337'], ['Lav', '#f45337'], ['Barut', '#626374'],
  ['Asit', '#b5eb53'], ['Buz', '#a3ddf2'], ['Buhar', '#bbd7e1'], ['Duman', '#656975'],
  ['Metal', '#a9b0bc'], ['Elektrik', '#f8e477'], ['Bitki', '#56bd77'],
] as const

const initialHeat = new Float32Array([20,20,20,20,20,720,1150,20,20,-45,130,80,20,100,20])
const lifespan = new Uint8Array([0,0,0,0,0,38,0,0,90,0,105,110,0,24,0])
const density = new Uint8Array([0,8,4,12,12,1,6,8,5,12,2,2,12,0,12])
const mobility = new Uint8Array([0,1,2,0,0,3,2,1,2,0,3,3,0,0,0])

export class World {
  readonly width = 384
  readonly height = 216
  readonly size = this.width * this.height
  readonly cells = new Uint8Array(this.size)
  readonly life = new Uint8Array(this.size)
  readonly charge = new Uint8Array(this.size)
  private nextCharge = new Uint8Array(this.size)
  readonly shade = new Uint8Array(this.size)
  private readonly visited = new Uint32Array(this.size)
  heat = new Float32Array(this.size).fill(20)
  private heatBuffer = new Float32Array(this.size)
  pressure = new Float32Array(this.size)
  private previousPressure = new Float32Array(this.size)
  count = 0
  tick = 0
  seed = 0x6143aa17

  private random(): number {
    let state = this.seed
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    this.seed = state
    return (state >>> 0) / 4294967296
  }

  clear(): void {
    this.cells.fill(0)
    this.life.fill(0)
    this.charge.fill(0)
    this.nextCharge.fill(0)
    this.shade.fill(0)
    this.visited.fill(0)
    this.heat.fill(20)
    this.pressure.fill(0)
    this.previousPressure.fill(0)
    this.count = 0
    this.tick = 0
    this.seed = 0x6143aa17
  }

  put(i: number, element: E): void {
    const old = this.cells[i]
    if (old === element) return
    this.count += Number(element !== E.Empty) - Number(old !== E.Empty)
    this.cells[i] = element
    this.heat[i] = initialHeat[element]
    this.life[i] = lifespan[element]
    this.shade[i] = (this.random() * 16) | 0
    this.charge[i] = 0
    this.visited[i] = this.tick
  }

  paint(x: number, y: number, radius: number, element: E): void {
    const w = this.width
    for (let row = Math.max(0, y - radius); row <= Math.min(this.height - 1, y + radius); row++) {
      for (let col = Math.max(0, x - radius); col <= Math.min(w - 1, x + radius); col++) {
        if ((row - y) ** 2 + (col - x) ** 2 > radius * radius) continue
        const i = row * w + col
        if (element === E.Spark && this.conductor(this.cells[i])) this.charge[i] = 240
        else this.put(i, element)
      }
    }
  }

  private conductor(element: number): boolean {
    return element === E.Water || element === E.Metal
  }

  private fields(): void {
    const w = this.width
    const heat = this.heat
    const pressure = this.pressure
    const previous = this.previousPressure
    const charge = this.charge
    for (let y = 0, i = 0; y < this.height; y++) {
      for (let x = 0; x < w; x++, i++) {
        const l = x > 0 ? i - 1 : i
        const r = x < w - 1 ? i + 1 : i
        const u = y > 0 ? i - w : i
        const d = y < this.height - 1 ? i + w : i
        const t = heat[i]
        const cell = this.cells[i]
        const diffusion = cell === E.Metal ? 0.22 : 0.095
        let next = t + diffusion * (heat[l] + heat[r] + heat[u] + heat[d] - 4 * t) + (20 - t) * 0.003
        if (cell === E.Fire) next = Math.max(460, next)
        this.heatBuffer[i] = next
        const p = pressure[i]
        const wave = (2 * p - previous[i] + 0.22 * (pressure[l] + pressure[r] + pressure[u] + pressure[d] - 4 * p)) * 0.91
        previous[i] = Math.abs(wave) > 0.025 ? wave : 0
        this.nextCharge[i] = this.conductor(cell)
          ? Math.max(0, charge[i] - 2, this.signal(l) - 1, this.signal(r) - 1, this.signal(u) - 1, this.signal(d) - 1)
          : 0
      }
    }
    this.pressure = previous
    this.previousPressure = pressure
    const oldHeat = this.heat
    this.heat = this.heatBuffer
    this.heatBuffer = oldHeat
    this.charge.set(this.nextCharge)
  }

  private signal(i: number): number {
    return this.cells[i] === E.Spark ? this.life[i] * 10 : this.charge[i]
  }

  private move(i: number, j: number, direction: number): boolean {
    if (j === i) return false
    const a = this.cells[i]
    const b = this.cells[j]
    if (b !== E.Empty && (!mobility[b] || !direction || direction * (density[a] - density[b]) <= 0)) return false
    this.cells[i] = b
    this.cells[j] = a
    let temp = this.life[i]
    this.life[i] = this.life[j]
    this.life[j] = temp
    temp = this.shade[i]
    this.shade[i] = this.shade[j]
    this.shade[j] = temp
    temp = this.charge[i]
    this.charge[i] = this.charge[j]
    this.charge[j] = temp
    temp = this.heat[i]
    this.heat[i] = this.heat[j]
    this.heat[j] = temp
    this.visited[i] = this.visited[j] = this.tick
    return true
  }

  private react(i: number, j: number, cell: E): boolean {
    if (j === i) return false
    const other = this.cells[j]
    if (cell === E.Water && (other === E.Lava || other === E.Fire)) return this.react(j, i, other)
    if (cell === E.Lava && other === E.Water) {
      this.put(i, E.Stone)
      this.heat[i] = 340
      this.put(j, E.Steam)
      return true
    }
    if (cell === E.Fire && other === E.Water) {
      this.put(i, E.Smoke)
      this.put(j, E.Steam)
      return true
    }
    if (cell === E.Acid && (other === E.Stone || other === E.Wood || other === E.Metal) && this.random() < (other === E.Metal ? 0.045 : 0.12)) {
      this.put(j, E.Empty)
      this.life[i] = Math.max(0, this.life[i] - 18)
      if (this.life[i] === 0) this.put(i, E.Water)
      return this.cells[i] !== cell
    }
    if (cell === E.Plant && other === E.Water && this.random() < 0.035) {
      this.put(j, E.Plant)
    }
    return false
  }

  private explode(i: number, x: number, y: number): void {
    const w = this.width
    this.put(i, E.Fire)
    for (let dy = -3; dy <= 3; dy++) {
      const row = y + dy
      if (row < 0 || row >= this.height) continue
      for (let dx = -3; dx <= 3; dx++) {
        const col = x + dx
        const distance = dx * dx + dy * dy
        if (col < 0 || col >= w || distance > 10) continue
        const j = row * w + col
        this.pressure[j] = Math.min(36, this.pressure[j] + 28 - distance * 1.8)
        if (this.cells[j] === E.Empty && this.random() < 0.25) this.put(j, E.Fire)
        this.heat[j] = Math.max(this.heat[j], 780 - distance * 34)
      }
    }
  }

  step(): void {
    if (this.tick === 0xffffffff) {
      this.visited.fill(0)
      this.tick = 0
    }
    this.tick++
    this.fields()
    const w = this.width
    const h = this.height
    const reverse = this.tick & 1
    for (let y = h - 1; y >= 0; y--) {
      for (let col = 0; col < w; col++) {
        const x = reverse ? w - 1 - col : col
        const i = y * w + x
        const cell = this.cells[i]
        if (cell === E.Empty || this.visited[i] === this.tick) continue
        const l = x > 0 ? i - 1 : i
        const r = x < w - 1 ? i + 1 : i
        const u = y > 0 ? i - w : i
        const d = y < h - 1 ? i + w : i
        const t = this.heat[i]
        if (cell === E.Powder && (t > 175 || this.pressure[i] > 3 ||
            this.cells[l] === E.Fire || this.cells[r] === E.Fire || this.cells[u] === E.Fire || this.cells[d] === E.Fire)) {
          this.explode(i, x, y)
          continue
        }
        if ((cell === E.Wood || cell === E.Plant) && t > 220 && this.random() < 0.14) {
          this.put(i, E.Fire)
          continue
        }
        if (cell === E.Lava || cell === E.Fire || cell === E.Water || cell === E.Acid || cell === E.Plant) {
          if (this.react(i, u, cell) || this.react(i, d, cell) || this.react(i, l, cell) || this.react(i, r, cell)) continue
        }
        if (cell === E.Ice && t > 3) this.put(i, E.Water)
        else if (cell === E.Water && t < -3) this.put(i, E.Ice)
        else if (cell === E.Water && t > 103) this.put(i, E.Steam)
        else if (cell === E.Lava && t < 370) this.put(i, E.Stone)
        else if (cell === E.Steam && t < 62 && this.life[i] < 55) this.put(i, E.Water)
        else if (this.life[i] > 0 && cell !== E.Acid && --this.life[i] === 0) {
          this.put(i, cell === E.Fire ? E.Smoke : E.Empty)
        }
        if (this.cells[i] !== cell) continue
        const mode = mobility[cell]
        if (!mode) continue
        const horizontal = this.pressure[l] - this.pressure[r]
        const vertical = this.pressure[u] - this.pressure[d]
        if (Math.abs(horizontal) + Math.abs(vertical) > 1.75) {
          const target = Math.abs(horizontal) > Math.abs(vertical)
            ? horizontal > 0 ? r : l
            : vertical > 0 ? d : u
          if (this.move(i, target, 0)) continue
        }
        const direction = mode === 3 ? -1 : 1
        const forward = direction < 0 ? u : d
        if (this.move(i, forward, direction)) continue
        const leftFirst = this.random() < 0.5
        const a = leftFirst ? l : r
        const b = leftFirst ? r : l
        if (forward !== i) {
          if (a !== i && this.move(i, forward + a - i, direction)) continue
          if (b !== i && this.move(i, forward + b - i, direction)) continue
        }
        if (mode >= 2 && !this.move(i, a, 0)) this.move(i, b, 0)
      }
    }
  }

  serialize(): string {
    return JSON.stringify({
      version: 1, width: this.width, height: this.height, tick: this.tick, seed: this.seed,
      cells: Array.from(this.cells), temperature: Array.from(this.heat), life: Array.from(this.life),
      charge: Array.from(this.charge), shade: Array.from(this.shade),
      pressure: Array.from(this.pressure), previousPressure: Array.from(this.previousPressure),
    })
  }
}



