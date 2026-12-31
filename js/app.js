const games = [sketch, imposter, truth]
const main = document.querySelector('main')
const sound = document.querySelector('#sound')
const vibration = document.querySelector('#vibration')
const canVibrate = typeof navigator.vibrate === 'function'
const key = 'houseparty.v1'
let saved
try {
  saved = JSON.parse(localStorage.getItem(key))
  if (saved?.id && !saved.state) saved.state = JSON.parse(localStorage.getItem(key+'.'+saved.id))
} catch {}
let game = saved?.state && games.find(item => item.id === saved.id)
let state = game ? saved.state : null
let muted = saved?.muted || false
let vibrationEnabled = saved?.vibrationEnabled ?? true
let audio, wake, pending
const tones = new Set()
const arrow = '<svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
function save() {
  try {
    if (game) localStorage.setItem(key+'.'+game.id, JSON.stringify(state))
    localStorage.setItem(key, JSON.stringify({id:game?.id,muted,vibrationEnabled}))
  } catch {}
}
function updateSound() {
  sound.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 10l5 5m0-5-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')+'"/></svg>'
  sound.title = muted ? 'Unmute' : 'Mute'
  sound.setAttribute('aria-label', sound.title)
}
function updateVibration() {
  vibration.hidden = !canVibrate
  vibration.title = vibrationEnabled ? 'Disable vibration' : 'Enable vibration'
  vibration.setAttribute('aria-pressed', String(vibrationEnabled))
}
function stopSounds() {
  for (const tone of tones) tone.stop()
  tones.clear()
}
function quiet() {
  stopSounds()
  if (canVibrate && vibrationEnabled) navigator.vibrate(0)
}
function playSound(source, duration, volume, delay) {
  const gain = audio.createGain()
  const t = audio.currentTime + delay
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.004)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  source.connect(gain).connect(audio.destination)
  tones.add(source)
  source.onended = () => tones.delete(source)
  source.start(t)
  source.stop(t+duration)
}
function pulse(hz, duration, volume, delay=0, target=hz, type='sine') {
  const tone = audio.createOscillator()
  tone.type = type
  const t = audio.currentTime + delay
  tone.frequency.setValueAtTime(hz,t)
  if (target!==hz) tone.frequency.exponentialRampToValueAtTime(target,t+duration*.65)
  playSound(tone,duration,volume,delay)
}
function shuffleSound() {
  const buffer = audio.createBuffer(1,Math.floor(audio.sampleRate*.09),audio.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  for (const delay of [0,.055,.11]) {
    const card = audio.createBufferSource()
    card.buffer = buffer
    card.playbackRate.value = .8+delay*4
    playSound(card,.09,.11,delay)
  }
}
function feedback(action) {
  if (canVibrate && vibrationEnabled) navigator.vibrate(action==='got' ? [18,45,25] : 9)
  if (muted || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state!=='running') audio.resume().catch(()=>{})
  } catch { return }
  switch(action) {
    case 'truth': pulse(580,.23,.2,0,880); break
    case 'dare': pulse(380,.18,.24,0,160,'triangle'); break
    case 'add': pulse(420,.14,.2,0,920); break
    case 'remove': pulse(610,.15,.2,0,210); break
    case 'level': pulse(1250,.05,.15,0,650,'triangle'); break
    case 'deal': shuffleSound(); break
    case 'pick':
      pulse(660,.23,.18,0,640,'triangle')
      pulse(1320,.09,.08)
      break
    case 'play':
      pulse(520,.19,.16)
      pulse(780,.24,.18,.085)
      break
    case 'got':
      pulse(1040,.45,.19)
      pulse(1560,.35,.1,.06)
      break
    case 'end':
      pulse(530,.24,.16)
      pulse(795,.24,.15,.095)
      pulse(1060,.55,.18,.19)
      break
    default: pulse(480,.09,.18,0,240)
  }
}
function spinTick() {
  if (audio && !muted) pulse(1080,.045,.085,0,540,'triangle')
}
function countdown(seconds) {
  if (!audio || muted) return
  if (!seconds) pulse(155,.72,.13,0,155,'sawtooth')
  else if (seconds<=5) pulse(940,.13,.35)
  else if (seconds<=10) pulse(620,.11,.16)
}
vibration.onclick = () => {
  vibrationEnabled = !vibrationEnabled
  updateVibration()
  if (canVibrate) navigator.vibrate(vibrationEnabled ? 9 : 0)
  save()
}
sound.onclick = () => {
  muted = !muted
  if (muted) stopSounds()
  else feedback('unmute')
  updateSound()
  save()
}
async function keepAwake() {
  const needed = () => game?.running(state) && !document.hidden
  if (!needed()) {
    wake?.release().catch(()=>{})
    wake = null
  } else if (navigator.wakeLock && !wake && !pending) {
    pending = true
    try {
      const lock = await navigator.wakeLock.request('screen')
      wake = lock
      lock.onrelease = () => { if (wake === lock) wake = null }
      if (!needed()) keepAwake()
    } catch {} finally { pending = false }
  }
}
function render() {
  game?.prepare?.(state)
  save()
  keepAwake()
  main.innerHTML = game ? game.view(state) : `
    <section class="home">
      <h1>Pick a <span>game<svg viewBox="0 0 200 22" aria-hidden="true"><path d="M5 15Q95-2 195 9M38 19Q110 9 165 16" stroke="#8053f9" fill="none" stroke-width="6" stroke-linecap="round"/></svg></span></h1>
      <button class="manage" data-roster="manage">
        <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20q0-6 7-6t7 6M16 5a3 3 0 0 1 0 6m2 4q4 1 4 5"/></svg>Manage players
      </button>
      <div class="cards">${games.map(item=>`
        <article class="${item.id}"><div class="art"><img src="./${item.image}" alt=""></div>
        <div class="details">
          <div class="players"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20q0-6 7-6t7 6M16 5a3 3 0 0 1 0 6m2 4q4 1 4 5"/></svg>${item.players}${item.max ? '–'+item.max : '+'} players</div>
          <h2>${item.name}</h2><p>${item.description}</p>
          <button class="primary" aria-label="Play ${item.name}" data-game="${item.id}">Play game ${arrow}</button>
        </div></article>`).join('')}</div>
    </section>`
  if (state?.screen==='lobby') roster.bindOrder(state)
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}
document.querySelector('#home').onclick = () => {
  if (!game || (game.active(state) && !confirm('Leave this game? Saved players and groups will stay.'))) return
  quiet()
  feedback('home')
  try { localStorage.removeItem(key+'.'+game.id) } catch {}
  game = state = null
  render()
}
main.onclick = event => {
  const b = event.target.closest('button')
  if (!b) return
  if (b.dataset.roster) {
    feedback('open')
    roster.open(b.dataset.roster,state,game?.max)
  } else if (b.dataset.game) {
    game = games.find(item=>item.id===b.dataset.game)
    feedback('open')
    state = game.create()
    roster.load(state)
    render()
  } else if (b.dataset.action) game.action(state,b.dataset.action,Number(b.value))
}
main.onsubmit = e => { e.preventDefault(); roster.add(state,e.target,game.max) }
main.oninput = e => {
  if (e.target.name!=='group') return game.input(state,e.target)
  roster.load(state,Number(e.target.value))
  feedback('level')
  render()
}
setInterval(()=>game?.tick?.(state),100)
document.addEventListener('visibilitychange',()=>{ game?.tick?.(state); keepAwake() })
window.addEventListener('pagehide',()=>{
  const running = game?.running(state)
  game?.restore(state)
  quiet()
  if (running) {
    try { if (localStorage.getItem(key)) save() } catch {}
  }
})
window.addEventListener('pageshow',e=>{ if(e.persisted) render() })
game?.restore(state)
updateSound()
updateVibration()
render()
