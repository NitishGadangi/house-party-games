const games = [sketch]
const main = document.querySelector('main')
const sound = document.querySelector('#sound')
const key = 'houseparty.v1'
let saved
try { saved = JSON.parse(localStorage.getItem(key)) } catch {}
let game = games.find(item => item.id === saved?.id)
let state = game ? saved.state : null
let muted = saved?.muted || false
let audio, wake, pending
const tones = new Set()
const arrow = '<svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
function save() {
  try { localStorage.setItem(key, JSON.stringify({id:game?.id,state,muted})) } catch {}
}
function updateSound() {
  sound.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 10l5 5m0-5-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')+'"/></svg>'
  sound.title = muted ? 'Unmute' : 'Mute'
  sound.setAttribute('aria-label', sound.title)
}
function unlock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  audio.resume().catch(()=>{})
}
function quiet() {
  for (const tone of tones) tone.stop()
  tones.clear()
}
function beep(end) {
  if (!audio || muted) return
  const tone = audio.createOscillator(), gain = audio.createGain()
  const t = audio.currentTime, duration = end ? .72 : .12
  tone.type = end ? 'sawtooth' : 'sine'
  tone.frequency.value = end ? 155 : 940
  gain.gain.value = end ? .13 : .35
  gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  tone.connect(gain).connect(audio.destination)
  tones.add(tone)
  tone.onended = () => tones.delete(tone)
  tone.start()
  tone.stop(t+duration)
}
sound.onclick = () => {
  muted = !muted
  if (muted) quiet()
  else unlock()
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
  save()
  keepAwake()
  main.innerHTML = game ? game.view(state) : `
    <section class="home">
      <h1>Pick a <span>game<svg viewBox="0 0 200 22" aria-hidden="true"><path d="M5 15Q95-2 195 9M38 19Q110 9 165 16" stroke="#8053f9" fill="none" stroke-width="6" stroke-linecap="round"/></svg></span></h1>
      <div class="cards">${games.map(item=>`
        <article><div class="art"><img src="./${item.image}" alt=""></div>
        <div class="details">
          <div class="players"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20q0-6 7-6t7 6M16 5a3 3 0 0 1 0 6m2 4q4 1 4 5"/></svg>${item.players}+ players</div>
          <h2>${item.name}</h2><p>${item.description}</p>
          <button class="primary" data-game="${item.id}">Play game ${arrow}</button>
        </div></article>`).join('')}</div>
    </section>`
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}
document.querySelector('#home').onclick = () => {
  if (!game || (game.active(state) && !confirm('Leave this game and clear all progress?'))) return
  quiet()
  game = state = null
  render()
}
main.onclick = event => {
  const b = event.target.closest('button')
  if (!b) return
  if (b.dataset.game) {
    game = games.find(item=>item.id===b.dataset.game)
    state = game.create()
    render()
  } else if (b.dataset.action) game.action(state,b.dataset.action,Number(b.value))
}
main.onsubmit = e => { e.preventDefault(); game.add(state,e.target) }
main.oninput = e => game.input(state,e.target)
setInterval(()=>game?.tick(state),100)
document.addEventListener('visibilitychange',()=>{ game?.tick(state); keepAwake() })
window.addEventListener('pagehide',()=>{game?.restore(state); quiet(); save()})
window.addEventListener('pageshow',e=>{ if(e.persisted) render() })
game?.restore(state)
updateSound()
render()
