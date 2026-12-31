const truth = (() => {
  const {escape,button,weightedPlayer} = party
  const create = () => ({screen:'lobby',names:[],randomGiver:false})
  const running = s => s.screen==='spinning'
  const angle = (s,i) => 360*i/s.names.length
  const total = counts => counts.reduce((a,b)=>a+b,0)
  const option = (id,text) => button(id,text,'','option')

  function settings(s) {
    return `<fieldset><legend>Who gives the dare?</legend><div class="row">
      ${['Everyone','Random player'].map((name,i)=>button('giver',name,i,'option','aria-pressed="'+(s.randomGiver===!!i)+'"')).join('')}
    </div></fieldset>`
  }
  function circle(s) {
    const ready = s.screen==='ready'
    const seats = s.names.map((name,i)=>{
      const a = angle(s,i)*Math.PI/180
      const x = 50+40*Math.sin(a), y = 50-40*Math.cos(a)
      const initials = name.split(' ').slice(0,2).map(part=>[...part][0]).join('').toUpperCase()
      const selected = !running(s) && (s.giver ?? s.player)===i
      const receiver = i===s.player && s.giver!=null
      return `<li style="left:${x}%;top:${y}%" class="${selected?'chosen':receiver?'receiver':''}">
        <b aria-hidden="true">${escape(initials)}</b><span>${escape(name)}</span></li>`
    }).join('')
    return `<div class="spin-table">
      <ol aria-label="Seating order">${seats}</ol>
      <button class="bottle" aria-label="Spin bottle" ${ready?'data-action="spin"':'disabled'}>
        <img src="./bottle.svg" alt="" draggable="false" style="transform:rotate(${s.angle}deg)">
      </button>
    </div>`
  }
  function summary(s) {
    const rounds = total(s.truths)+total(s.dares)
    return `<section class="panel recap"><h1>Game over!</h1>
      <p>${rounds} round${rounds===1?'':'s'} played</p>
      <table><thead><tr><th>Player</th><th>Truth</th><th>Dare</th></tr></thead>
      <tbody>${s.names.map((name,i)=>`<tr><th>${escape(name)}</th><td>${s.truths[i]}</td><td>${s.dares[i]}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th>Total</th><td>${total(s.truths)}</td><td>${total(s.dares)}</td></tr></tfoot></table>
      ${button('again','Play again')}${option('home','Home')}</section>`
  }
  function view(s) {
    if (s.screen==='lobby') return `<section class="panel lobby"><h1>Truth or Dare</h1>
      <p>Add 2–12 players in clockwise order. The first seat is at the top.</p>
      ${roster.players(s,12,true)}${settings(s)}
      ${button('start','Start game','','primary',s.names.length<2||s.names.length>12?'disabled':'')}</section>`
    if (s.screen==='final') return summary(s)
    const player = escape(s.names[s.player] || '')
    let controls
    switch (s.screen) {
      case 'ready':
        controls = `${settings(s)}${button('spin','Spin the bottle')}`
        break
      case 'spinning':
        controls = s.giver==null ? '<h1>Who’s up?</h1>' : `<h1>Who gives ${player} a dare?</h1>`
        break
      case 'choose':
        controls = `<h1>${player}’s turn!</h1><div class="row">
          ${button('truth','Truth','','truth-choice')}${button('dare','Dare','','dare-choice')}</div>`
        break
      case 'prompt': {
        const message = s.choice==='truth' ? `Anyone can ask ${player} a question.` :
          s.giver==null ? `Everyone decides on a dare for ${player}.` : `${escape(s.names[s.giver])} gives ${player} a dare.`
        controls = `<h1>${s.choice==='truth'?'Truth':'Dare'}</h1><p>${message}</p>${button('next','Next round')}`
        break
      }
    }
    return `<section class="panel spin-game">${circle(s)}
      <div class="spin-controls" aria-live="polite"><div class="tag">Round ${s.round}</div>
      ${controls}${!running(s)?button('end','End game','','link'):''}</div></section>`
  }

  function land(s) {
    if (!running(s)) return
    s.angle = angle(s,s.giver ?? s.player)
    s.screen = s.giver==null ? 'choose' : 'prompt'
  }
  function animate(s) {
    const bottle = main.querySelector('.bottle img')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduced ? 250 : 4200+Math.random()*1500
    const start = performance.now()
    const delta = (angle(s,s.giver ?? s.player)-s.angle+360)%360
    const travel = 360*(4+Math.floor(Math.random()*3))+delta
    const step = 360/s.names.length
    let crossed = Math.floor(s.angle/step)
    function frame(now) {
      if (!bottle.isConnected || !running(s)) return
      const t = Math.max(0,(now-start)/duration)
      if (t>=1) {
        land(s)
        feedback('got')
        render()
        return
      }
      if (!reduced) {
        const progress = t<.1 ? 100*t*t/7 : 1-(6/7)*((1-t)/.9)**3
        const rotation = s.angle+travel*progress
        bottle.style.transform='rotate('+rotation+'deg)'
        const seat = Math.floor(rotation/step)
        if (seat>crossed) spinTick()
        crossed=seat
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  function action(s,id,i) {
    switch (id) {
      case 'remove': s.names.splice(i,1); break
      case 'giver': s.randomGiver=!!i; break
      case 'start':
      case 'again':
        s.round=0
        s.angle=25
        s.turns=s.names.map(()=>0)
        s.given=s.names.map(()=>0)
        s.truths=s.names.map(()=>0)
        s.dares=s.names.map(()=>0)
        ready(s)
        break
      case 'spin':
        s.player=weightedPlayer(s.turns)
        s.turns[s.player]++
        s.screen='spinning'
        break
      case 'truth':
      case 'dare':
        s.choice=id
        if (id==='truth') s.truths[s.player]++
        else s.dares[s.player]++
        if (id==='dare' && s.randomGiver) {
          s.giver=weightedPlayer(s.given,s.player)
          s.given[s.giver]++
          s.screen='spinning'
        } else s.screen='prompt'
        break
      case 'next': ready(s); break
      case 'end':
        if (!confirm('End the game and show the recap?')) return
        s.screen='final'
        break
      case 'home': return document.querySelector('#home').click()
    }
    feedback(id)
    render()
    if (running(s)) animate(s)
  }
  function ready(s) {
    s.round++
    s.player=null
    s.giver=null
    s.choice=null
    s.screen='ready'
  }
  return {id:'truth',name:'Truth or Dare',image:'bottle-card.svg',players:2,max:12,
    description:'Spin the bottle, pick truth or dare, and let your friends do the rest!',
    create,view,action,input:party.input,restore:land,running,active:s=>s.screen!=='final' && s.names.length>0}
})()
