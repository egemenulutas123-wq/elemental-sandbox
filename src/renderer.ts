import { E, elements, World } from './engine'

function rgb(color: number, factor: number): number {
  const r = Math.min(255, ((color >> 16) & 255) * factor) | 0
  const g = Math.min(255, ((color >> 8) & 255) * factor) | 0
  const b = Math.min(255, (color & 255) * factor) | 0
  return (255 << 24) | (b << 16) | (g << 8) | r
}

const colors = new Uint32Array(elements.length * 16)
for (let i = 0; i < elements.length; i++) {
  for (let shade = 0; shade < 16; shade++) {
    const material = i === E.Stone ? 0x505666 : i === E.Metal ? 0x687383 : parseInt(elements[i][1].slice(1), 16)
    colors[i * 16 + shade] = rgb(material, 0.71 + shade * 0.031)
  }
}
const stops = [0x183b72, 0x1d1c37, 0x702452, 0xc73849, 0xfa803a, 0xffd767, 0xfff5dd]
const thermalColors = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  const t = i / 255 * (stops.length - 1)
  const index = Math.min(stops.length - 2, t | 0)
  let mixed = 0
  for (let shift = 0; shift <= 16; shift += 8) {
    const a = (stops[index] >> shift) & 255
    const b = (stops[index + 1] >> shift) & 255
    mixed |= (a + (b - a) * (t - index)) << shift
  }
  thermalColors[i] = rgb(mixed, 1)
}

export class Renderer {
  private readonly context: CanvasRenderingContext2D
  private readonly frame: ImageData
  private readonly pixels: Uint32Array
  private readonly background: Uint32Array

  constructor(canvas: HTMLCanvasElement, private readonly world: World) {
    canvas.width = world.width
    canvas.height = world.height
    this.context = canvas.getContext('2d', { alpha: false })!
    this.frame = this.context.createImageData(world.width, world.height)
    this.pixels = new Uint32Array(this.frame.data.buffer)
    this.background = new Uint32Array(world.size)
    for (let y = 0, i = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++, i++) {
        const grain = ((Math.imul(i + 19, 1597334677) >>> 19) & 7) / 60
        const grid = x % 16 === 0 || y % 16 === 0 ? .15 : 0
        this.background[i] = rgb(0x181d24, 0.78 + y / world.height * .28 + grain + grid)
      }
    }
  }

  draw(thermal: boolean): void {
    const { cells, shade, heat, charge, pressure, tick } = this.world
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      if (thermal) {
        const t = heat[i]
        const index = t < 20 ? 43 + (t - 20) * .78 : 43 + Math.sqrt(t - 20) * 6.15
        this.pixels[i] = thermalColors[Math.max(0, Math.min(255, index | 0))]
      } else if (charge[i] > 5 || cell === E.Spark) {
        this.pixels[i] = rgb(0xffef81, 0.65 + Math.max(charge[i], 16) / 230)
      } else if (cell === E.Empty) {
        this.pixels[i] = pressure[i] > .6 ? rgb(0xecd3ad, Math.min(.78, .2 + pressure[i] * .1)) : this.background[i]
      } else {
        const variant = (cell === E.Fire || cell === E.Lava) ? (shade[i] + (tick >> 1)) & 15 : shade[i]
        this.pixels[i] = colors[cell * 16 + variant]
      }
    }
    this.context.putImageData(this.frame, 0, 0)
  }
}

