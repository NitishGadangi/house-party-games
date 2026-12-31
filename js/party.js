const party = (() => {
  const escape = name => name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const button = (action,label,value='',style='primary',extra='') =>
    `<button data-action="${action}" value="${value}" class="${style}" ${extra}>${label}</button>`
  const time = ms => {
    const seconds = Math.ceil(ms/1000)
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  }
  function weightedPlayer(turns,excluded=-1) {
    const eligible = turns.map((_,i)=>i).filter(i=>i!==excluded)
    const first = Math.floor(Math.random()*eligible.length)
    if (eligible.length===1 || Math.random()<0.7) return eligible[first]

    const draw = Math.floor(Math.random()*(eligible.length-1))
    const second = eligible[draw>=first ? draw+1 : draw]
    return turns[second]<turns[eligible[first]] ? second : eligible[first]
  }
  function shuffle(items) {
    for (let i=items.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1))
      ;[items[i],items[j]] = [items[j],items[i]]
    }
    return items
  }
  function input(s,field) {
    if (field.type!=='range') return field.setCustomValidity('')
    s.seconds = Number(field.value)
    main.querySelector('output').textContent = s.seconds+' seconds'
    save()
  }
  function restore(s) {
    if (s.end) {
      s.left = Math.max(0,s.end-Date.now())
      s.end = null
    }
  }
  function timer(s,label) {
    return `<label>${label} <output>${s.seconds} seconds</output><input type="range" min="60" max="300" step="30" value="${s.seconds}"></label>`
  }
  function scoresView(s) {
    const scores = s.names.map((n,i)=>({name:escape(n),points:s.scores[i]})).sort((a,b)=>b.points-a.points)
    const winners = scores.filter(p=>p.points===scores[0].points).map(p=>p.name)
    const final = s.screen==='final'
    return `<h1>${final?winners.length>1?'Tie! '+winners.join(' & '):winners[0]+' wins!':'Scoreboard'}</h1>
        <div class="list">${scores.map(p=>`<div>${p.name}<strong>${p.points} pt${p.points===1?'':'s'}</strong></div>`).join('')}</div>
`
  }
  function tick(s,next) {
    if (!s.end) return
    const left = Math.max(0,s.end-Date.now())
    const seconds = Math.ceil(left/1000)
    if (!seconds) {
      countdown(0)
      s.end=null
      if (typeof next==='function') next(s)
      else s.screen=next
      render()
    } else if (seconds!==s.last) {
      s.last=seconds
      document.querySelector('#clock').textContent=time(left)
      countdown(seconds)
    }
  }
  return {weightedPlayer,tick,escape,button,time,shuffle,timer,scoresView,input,restore}
})()
