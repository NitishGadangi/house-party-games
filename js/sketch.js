const sketch = (() => {
  const levels = ['Easy','Medium','Hard']
  const isLetter = c => /[a-z0-9]/i.test(c)
  const count = word => [...word].filter(isLetter).length
  const pools = [[],[],[]]
  for (const word of sketchWords) pools[count(word)<6 ? 0 : count(word)<9 ? 1 : 2].push(word)
  const create = () => ({screen:'lobby', names:[], seconds:90, level:1, round:0, decks:[[],[],[]]})
  const drawer = s => s.round % s.names.length
  const running = s => s.screen==='guess' && !!s.end
  const escape = name => name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const button = (action,label,value='',style='primary',extra='') =>
    `<button data-action="${action}" value="${value}" class="${style}" ${extra}>${label}</button>`
  const time = ms => {
    const seconds = Math.ceil(ms/1000)
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  }
  function shuffle(items) {
    for (let i=items.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1))
      ;[items[i],items[j]] = [items[j],items[i]]
    }
    return items
  }
  function deal(s) {
    const deck = s.decks[s.level]
    const next = []
    while(next.length<3) {
      if (!deck.length) {
        const avoid = [...(s.choices||[]),...next]
        deck.push(...shuffle([...pools[s.level]]).sort((a,b)=>Number(avoid.includes(b))-Number(avoid.includes(a))))
      }
      next.push(deck.pop())
    }
    s.choices = next
  }
  function mask(word) {
    const indexes = [...word].map((c,i)=>isLetter(c)?i:-1).filter(i=>i>=0)
    const shown = shuffle(indexes).slice(0,Math.max(1,Math.round(indexes.length/4)))
    return [...word].map((c,i)=>!isLetter(c)||shown.includes(i)?c:'_').join('')
  }
  function view(s) {
    const name = escape(s.names[drawer(s)]||'')
    const timer = `<label>Round time <output>${s.seconds} seconds</output><input type="range" min="60" max="300" step="30" value="${s.seconds}"></label>`
    const difficulty = `<fieldset><legend>Difficulty</legend><div class="row">${levels.map((level,i)=>button('level',level,i,'option','aria-pressed="'+(i===s.level)+'"')).join('')}</div></fieldset>`
    const blanks = () => `<div class="blanks" style="--size:${Math.min(11,102/s.mask.length)}">${s.mask.split(' ').map(part=>'<span>'+part+'</span>').join(' ')}</div><div>${count(s.word)} letters</div>`
    const ranking = () => s.names.map((n,i)=>({name:escape(n),points:s.scores[i]})).sort((a,b)=>b.points-a.points)
    let body
    switch(s.screen) {
      case 'lobby':
        body = `<h1>Sketch Relay</h1><p>Grab paper and a pen. Add at least two players.</p>
          <form><input placeholder="Player name" aria-label="Player name" maxlength="32" autocomplete="off" required><button class="primary">Add</button></form>
          <div class="list">${s.names.map((n,i)=>`<div>${escape(n)}${button('remove','×',i,'remove','aria-label="Remove player '+(i+1)+'"')}</div>`).join('')}</div>
          ${timer}${difficulty}${button('start','Select a word and start the game','', 'primary',s.names.length<2?'disabled':'')}`
        break
      case 'pass':
        body = `<h1>Pass to ${name}</h1><p>Everyone else, look away!</p>${button('show','Show my words')}`
        break
      case 'choose':
        body = `<h1>Choose a word</h1><p>${levels[s.level]} · Drawer only</p>${s.choices.map((word,i)=>button('pick',word,i,'choice')).join('')}${button('deal','New words')}`
        break
      case 'preview':
        body = `<h1>${s.word}</h1><p>Guessers will see</p>${blanks()}${button('play','Start timer')}${timer}`
        break
      case 'guess':
        body = `${blanks()}<div id="clock">${time(s.left)}</div><div class="row">${running(s)?button('pause','Pause','','option'):button('play','Resume','','option')}${button('got','Someone got it')}</div>`
        break
      case 'reveal':
        body = `<h1>${s.word}</h1><p>Who guessed it? Select everyone who did.</p>
        ${s.names.map((n,i)=>i===drawer(s)?'':button('win',escape(n),i,'option','aria-pressed="'+s.winners.includes(i)+'"')).join('')}
        ${button('win','Nobody guessed',-1,'option','aria-pressed="'+s.winners.includes(-1)+'"')}
        ${button('done','Done','','primary',s.winners.length?'':'disabled')}`
        break
      case 'board':
      case 'final': {
        const scores = ranking()
        const winners = scores.filter(p=>p.points===scores[0].points).map(p=>p.name)
        const final = s.screen==='final'
        body = `<h1>${final?winners.length>1?'Tie! '+winners.join(' & '):winners[0]+' wins!':'Scoreboard'}</h1>
        <div class="list">${scores.map(p=>`<div>${p.name}<strong>${p.points} pt${p.points===1?'':'s'}</strong></div>`).join('')}</div>
        ${final?button('again','Play again')+button('home','Home','','option'):difficulty+button('next','Next round')+button('end','End game','','option')}`
      }
    }
    return `<section class="panel ${s.screen}">${s.screen==='lobby'?'':'<div class="tag">'+(s.screen==='final'?'Final results':'Round '+(s.round+1))+'</div>'}${body}</section>`
  }
  function add(s,form) {
    const field = form.querySelector('input')
    const name = field.value.trim().replace(/\s+/g,' ')
    if (!name || s.names.some(n=>n.toLowerCase()===name.toLowerCase())) {
      field.setCustomValidity(name?'That name is already playing.':'Enter a name.')
      field.reportValidity()
      return
    }
    feedback('add')
    s.names.push(name)
    render()
    main.querySelector('form input').focus()
  }
  function input(s,field) {
    if (field.type!=='range') return field.setCustomValidity('')
    s.seconds = Number(field.value)
    main.querySelector('output').textContent = s.seconds+' seconds'
    save()
  }
  function restore(s) {
    if (running(s)) {
      s.left = Math.max(0,s.end-Date.now())
      s.end = null
    }
  }
  function action(s,id,i) {
    const cue = id==='play' && s.screen==='guess' ? 'resume' : id
    switch(id) {
      case 'remove': s.names.splice(i,1); break
      case 'level': s.level=i; break
      case 'again':
      case 'start':
        Object.assign(s,create(),{names:s.names,seconds:s.seconds,level:s.level,scores:s.names.map(()=>0),screen:'pass'})
        break
      case 'next': s.round++; s.screen='pass'; break
      case 'show':
      case 'deal': deal(s); s.screen='choose'; break
      case 'pick':
        s.word=s.choices[i]
        s.mask=mask(s.word)
        s.winners=[]
        s.screen='preview'
        break
      case 'play':
        if (s.screen==='preview') s.left=s.seconds*1000
        s.last=Math.ceil(s.left/1000)
        s.end=Date.now()+s.left
        s.screen='guess'
        break
      case 'pause': restore(s); quiet(); break
      case 'got': quiet(); s.end=null; s.screen='reveal'; break
      case 'win':
        if (i===-1) s.winners=[-1]
        else if (s.winners.includes(i)) s.winners=s.winners.filter(n=>n!==i)
        else s.winners=[...s.winners.filter(n=>n>=0),i]
        break
      case 'done':
        for(const n of s.winners) if(n>=0) s.scores[n]++
        s.screen='board'
        break
      case 'end':
        if (!confirm('End the game and show final results?')) return
        s.screen='final'
        break
      case 'home': return document.querySelector('#home').click()
    }
    feedback(cue)
    render()
  }
  function tick(s) {
    if (!running(s)) return
    const left = Math.max(0,s.end-Date.now())
    const seconds = Math.ceil(left/1000)
    if (!seconds) {
      countdown(0)
      s.end=null
      s.screen='reveal'
      render()
    } else if (seconds!==s.last) {
      s.last=seconds
      document.querySelector('#clock').textContent=time(left)
      countdown(seconds)
    }
  }
  return {id:'sketch',name:'Sketch Relay',image:'pencil.svg',players:2,
    description:'One person draws on paper. Everyone else races to guess the word!',
    create,view,action,add,input,tick,restore,running,active:s=>s.screen!=='final' && s.names.length>0}
})()
