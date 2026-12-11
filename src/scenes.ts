import { E, World } from './engine'

export const scenes = ['Yanardağ', 'Baraj', 'Elektrik Devresi'] as const

function rect(world: World, x: number, y: number, width: number, height: number, element: E) {
  for (let row = y; row < y + height; row++) {
    for (let col = x; col < x + width; col++) world.put(row * world.width + col, element)
  }
}

export function loadScene(world: World, scene: number): void {
  world.clear()
  if (scene === 0) {
    const peaks = [[0,173],[28,161],[57,170],[91,156],[125,161],[151,123],[168,90],
      [180,87],[190,98],[206,97],[217,88],[228,92],[250,124],[280,157],[306,154],[342,165],[383,151]]
    let segment = 0
    for (let x = 0; x < world.width; x++) {
      if (x > peaks[segment + 1][0]) segment++
      const [ax, ay] = peaks[segment]
      const [bx, by] = peaks[segment + 1]
      const top = Math.round(ay + (by - ay) * (x - ax) / (bx - ax) + Math.sin(x * 0.6) * 1.5)
      for (let y = top; y < world.height; y++) {
        const depth = y - top
        const vein = Math.sin(x * .13 + y * .36) + Math.sin(y * .61 - x * .07)
        const material = (x < 123 || x > 273) && depth < 4 ? E.Sand : vein > 1.47 && depth > 5 ? E.Metal : E.Stone
        world.put(y * world.width + x, material)
      }
    }
    for (let y = 92; y < 178; y++) {
      const center = 201 + Math.sin(y * .086) * 10
      const width = 8 + (y - 92) * .13 + Math.sin(y * .21) * 3
      for (let x = Math.round(center - width); x <= center + width; x++) {
        world.put(y * world.width + x, E.Lava)
      }
    }
    world.paint(191, 83, 4, E.Fire)
    world.paint(196, 67, 9, E.Smoke)
    world.paint(214, 53, 8, E.Smoke)
    rect(world, 285, 148, 66, 7, E.Water)
    rect(world, 35, 149, 34, 9, E.Sand)
    for (let n = 0; n < 14; n++) {
      const x = (n < 7 ? 7 : 300) + (n % 7) * 11
      let y = 145
      while (!world.cells[y * world.width + x]) y++
      world.paint(x, y - 3, 2, E.Plant)
    }
  } else if (scene === 1) {
    rect(world, 0, 189, 384, 27, E.Stone)
    rect(world, 39, 62, 12, 127, E.Stone)
    rect(world, 51, 83, 132, 106, E.Water)
    rect(world, 183, 63, 11, 126, E.Wood)
    rect(world, 183, 63, 11, 58, E.Stone)
    rect(world, 227, 179, 124, 10, E.Sand)
    for (let x = 237; x < 350; x += 18) world.paint(x, 176, 3, E.Plant)
  } else {
    rect(world, 62, 147, 266, 13, E.Stone)
    rect(world, 191, 78, 140, 7, E.Stone)
    rect(world, 73, 121, 139, 7, E.Metal)
    rect(world, 205, 71, 7, 51, E.Metal)
    rect(world, 212, 71, 86, 7, E.Water)
    rect(world, 294, 71, 37, 7, E.Metal)
    rect(world, 324, 75, 7, 54, E.Metal)
    rect(world, 264, 140, 66, 7, E.Ice)
    world.paint(144, 124, 4, E.Spark)
  }
}


