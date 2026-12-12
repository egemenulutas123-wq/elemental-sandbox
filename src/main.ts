import { E, elements, World } from './engine'
import { Renderer } from './renderer'
import { loadScene, scenes } from './scenes'
import { bindLocale } from './locale'
import { english } from './copy'
import './style.css'

const world = new World()
const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <header class="masthead">
    <div class="brand"><span class="brand-icon" aria-hidden="true">◈</span><span>ELEMENTAL<span class="brand-sub">SANDBOX</span></span></div>
    <div class="header-actions"><div class="header-right"><span><i></i> SİMÜLASYON ÇALIŞIYOR</span><span class="header-divider"></span><span>384 × 216</span></div>
      <div class="language-switch" role="group" aria-label="Dil seçimi"><button type="button" data-language="tr" lang="tr">Türkçe</button><button type="button" data-language="en" lang="en">English</button></div></div>
  </header>
  <main>
    <div class="intro"><div><h1>Elemental Sandbox</h1><p>Elementleri bir araya getir, fiziksel tepkimeleri izle.</p></div>
      <button class="button clear" id="clear" type="button"><span aria-hidden="true">↺</span> Sahneyi temizle</button></div>
    <div class="workspace">
      <section class="stage" aria-label="Simülasyon">
        <div class="stage-top"><div class="stage-label"><span class="live-dot"></span><strong id="scene-title">Yanardağ</strong></div>
          <div class="views" role="group" aria-label="Görünüm"><button id="normal" type="button" aria-pressed="true">Normal</button><button id="thermal" type="button" aria-pressed="false">Termal</button></div>
        </div>
        <div class="viewport"><canvas aria-label="Çizim alanı. Seçili elementi uygulamak için işaretçiyi sürükleyin."></canvas>
          <div class="cursor" hidden></div>
          <div class="heat-key" hidden><span>−35 °C</span><i></i><span>1.200 °C</span></div></div>
        <div class="stage-bottom">
          <div class="playback"><button class="button primary" id="pause" type="button">Ⅱ &nbsp; Duraklat</button><button class="button" id="step" type="button" title="Bir kare ilerle (.)">▷| &nbsp; Kare ilerlet</button></div>
          <div class="telemetry"><span><b id="fps">—</b> FPS</span><span><b id="count">0</b> PARÇACIK</span></div>
        </div>
      </section>
      <aside aria-label="Araçlar">
        <section class="panel"><div class="panel-title"><h2>Elementler</h2><span>14 MALZEME</span></div>
          <div class="materials" role="group" aria-label="Element seçimi">${elements.slice(1).map(([name, color], index) =>
            `<button type="button" data-element="${index + 1}" style="--swatch:${color}" aria-pressed="${index + 1 === E.Lava}"><i></i>${name}</button>`).join('')}</div>
        </section>
        <section class="panel brush"><div class="panel-title"><h2>Fırça</h2><button class="eraser" type="button" data-element="0" aria-pressed="false">◇ &nbsp; Silgi</button></div>
          <div class="brush-label"><label for="radius">Yarıçap</label><output for="radius" id="radius-value">7 px</output></div>
          <input id="radius" type="range" min="1" max="36" value="7">
        </section>
        <section class="panel"><div class="panel-title"><h2>Hazır sahneler</h2></div>
          <div class="scenes">${scenes.map((name, i) => `<button class="scene" data-scene="${i}" type="button" aria-pressed="${i === 0}"><span class="scene-icon" aria-hidden="true">${['△','≋','ϟ'][i]}</span>${name}<span class="scene-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>
        </section>
      </aside>
    </div>
    <footer><div class="shortcuts"><kbd>Space</kbd> Duraklat / oynat <kbd>.</kbd> Kare ilerlet <kbd>T</kbd> Termal</div>
      <div class="exports"><span id="export-status" role="status"></span><button class="button" id="json" type="button">↓ &nbsp; JSON</button><button class="button" id="png" type="button">↓ &nbsp; PNG</button></div></footer>
  </main>
`

const canvas = app.querySelector('canvas')!
const renderer = new Renderer(canvas, world)
const get = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T
const cursor = app.querySelector<HTMLDivElement>('.cursor')!
const heatKey = app.querySelector<HTMLDivElement>('.heat-key')!
const radiusInput = get<HTMLInputElement>('radius')
const pauseButton = get('pause')
const activity = app.querySelector<HTMLSpanElement>('.header-right > span')!
const translate = (label: string) => document.documentElement.lang === 'en' ? english[label] ?? label : label
const local = (tr: string, en: string) => document.documentElement.lang === 'en' ? en : tr
let formatter = new Intl.NumberFormat('tr-TR')
let sceneIndex = 0
let exportStatus: 'JSON' | 'PNG' | 'error' | null = null
let element = E.Lava
let radius = radiusInput.valueAsNumber
let paused = false
let thermal = false
let dirty = true
let pointer = -1
let lastX = 0
let lastY = 0

function selectElement(id: E) {
  element = id
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-element]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.element) === id))
  }
  cursor.style.setProperty('--ink', elements[id][1])
}

function chooseScene(index: number) {
  loadScene(world, index)
  sceneIndex = index
  updateSceneTitle()
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-scene]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.scene) === index))
  }
  dirty = true
}

function updateSceneTitle() {
  get('scene-title').textContent = scenes[sceneIndex] ? translate(scenes[sceneIndex]) : local('Boş sahne', 'Empty scene')
}

function updatePlaybackLabels() {
  pauseButton.textContent = paused ? local('▶   Oynat', '▶   Play') : local('Ⅱ   Duraklat', 'Ⅱ   Pause')
  activity.lastChild!.textContent = paused ? local(' SİMÜLASYON DURAKLATILDI', ' SIMULATION PAUSED') : local(' SİMÜLASYON ÇALIŞIYOR', ' SIMULATION RUNNING')
  activity.classList.toggle('is-paused', paused)
}

function setPaused(value: boolean) {
  paused = value
  accumulator = 0
  updatePlaybackLabels()
}

function step() {
  setPaused(true)
  world.step()
  dirty = true
}

function setThermal(value: boolean) {
  thermal = value
  get('normal').setAttribute('aria-pressed', String(!value))
  get('thermal').setAttribute('aria-pressed', String(value))
  heatKey.hidden = !value
  dirty = true
}

function paint(event: PointerEvent, first: boolean) {
  const bounds = canvas.getBoundingClientRect()
  const x = Math.max(0, Math.min(world.width - 1, Math.floor((event.clientX - bounds.left) * world.width / bounds.width)))
  const y = Math.max(0, Math.min(world.height - 1, Math.floor((event.clientY - bounds.top) * world.height / bounds.height)))
  cursor.hidden = false
  cursor.style.left = ((x + .5) / world.width * 100) + '%'
  cursor.style.top = ((y + .5) / world.height * 100) + '%'
  cursor.style.width = ((radius * 2 + 1) / world.width * 100) + '%'
  if (pointer !== event.pointerId) return
  if (first) {
    world.paint(x, y, radius, element)
  } else {
    const distance = Math.max(Math.abs(x - lastX), Math.abs(y - lastY))
    const samples = Math.ceil(distance / Math.max(1, radius >> 1))
    for (let i = 1; i <= samples; i++) {
      world.paint(Math.round(lastX + (x - lastX) * i / samples), Math.round(lastY + (y - lastY) * i / samples), radius, element)
    }
  }
  lastX = x
  lastY = y
  dirty = true
}

canvas.addEventListener('pointerdown', event => {
  if (pointer !== -1 || event.button !== 0) return
  pointer = event.pointerId
  canvas.setPointerCapture(pointer)
  paint(event, true)
})
canvas.addEventListener('pointermove', event => paint(event, false))
canvas.addEventListener('pointerleave', () => { cursor.hidden = true })
canvas.addEventListener('lostpointercapture', event => {
  if (pointer !== event.pointerId) return
  pointer = -1
  if (event.pointerType !== 'mouse') cursor.hidden = true
})
radiusInput.addEventListener('input', () => {
  radius = radiusInput.valueAsNumber
  get('radius-value').textContent = radius + ' px'
})
app.querySelectorAll<HTMLButtonElement>('[data-element]').forEach(button => {
  button.onclick = () => selectElement(Number(button.dataset.element))
})
app.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach(button => {
  button.onclick = () => chooseScene(Number(button.dataset.scene))
})
get('clear').onclick = () => chooseScene(-1)
pauseButton.onclick = () => setPaused(!paused)
get('step').onclick = step
get('normal').onclick = () => setThermal(false)
get('thermal').onclick = () => setThermal(true)
window.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.target instanceof HTMLElement && event.target.closest('input, button, select, textarea, [contenteditable]')) return
  if (event.code === 'Space') {
    event.preventDefault()
    setPaused(!paused)
  } else if (event.key === '.') step()
  else if (event.key.toLowerCase() === 't') setThermal(!thermal)
})

function updateExportStatus() {
  get('export-status').textContent = exportStatus === 'error'
    ? local('PNG oluşturulamadı', 'Could not create PNG')
    : exportStatus ? exportStatus + local(' hazır', ' ready') : ''
}

function download(blob: Blob, extension: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'elemental-sandbox-' + Date.now() + '.' + extension
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  exportStatus = extension === 'json' ? 'JSON' : 'PNG'
  updateExportStatus()
}
get('json').onclick = () => download(new Blob([world.serialize()], { type: 'application/json' }), 'json')
get('png').onclick = () => {
  renderer.draw(thermal)
  canvas.toBlob(blob => {
    if (blob) download(blob, 'png')
    else {
      exportStatus = 'error'
      updateExportStatus()
    }
  }, 'image/png')
}

const interval = 1000 / 60
let previous = 0
let accumulator = 0
let frames = 0
let reportTime = 0
function frame(time: number) {
  if (previous === 0) {
    previous = time
    reportTime = time
  }
  const elapsed = time - previous
  previous = time
  if (!paused) {
    accumulator = Math.min(interval * 2, accumulator + elapsed)
    while (accumulator + 0.02 >= interval) {
      world.step()
      accumulator -= interval
      dirty = true
    }
  }
  if (dirty) {
    renderer.draw(thermal)
    dirty = false
  }
  frames++
  if (time - reportTime >= 500) {
    get('fps').textContent = String(Math.round(frames * 1000 / (time - reportTime)))
    get('count').textContent = formatter.format(world.count)
    frames = 0
    reportTime = time
  }
  requestAnimationFrame(frame)
}

selectElement(E.Lava)
chooseScene(0)
bindLocale(app, english, 'elemental-sandbox:language', () => {
  formatter = new Intl.NumberFormat(local('tr-TR', 'en-US'))
  get('count').textContent = formatter.format(world.count)
  heatKey.lastElementChild!.textContent = formatter.format(1200) + ' °C'
  updateSceneTitle()
  updatePlaybackLabels()
  updateExportStatus()
})
requestAnimationFrame(frame)

