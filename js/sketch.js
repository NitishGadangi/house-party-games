const sketch = (() => {
  const {escape,button,time,shuffle,timer,scoresView} = party
  const teams = sketchTeams
  const levels = ['Easy','Medium','Hard']
  const isLetter = c => /[a-z0-9]/i.test(c)
  const count = word => [...word].filter(isLetter).length
  const pools = [[],[],[]]
  for (const word of sketchWords) pools[count(word)<6 ? 0 : count(word)<9 ? 1 : 2].push(word)
  const create = () => ({screen:'lobby', names:[], seconds:90, level:1, round:0, decks:[[],[],[]]})
  const drawer = s => s.round % s.names.length
  const running = s => s.screen==='guess' && !!s.end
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
  function input(s,field) {
    if (field.name==='team') return teams.rename(s,field)
    party.input(s,field)
  }
  function restore(s) {
    party.restore(s)
    if (!s.battle) return
    if (s.screen==='choose') {
      s.resumeChoices=true
      s.screen='pass'
    }
    if (s.screen==='preview') s.screen='handoff'
  }
  function lobby(s) {
    const battle = !!s.battle
    const modes = ['Individual','Team Battle'].map((mode,i)=>
      button('mode',mode,i,'option','aria-pressed="'+(battle===!!i)+'"'))
    return `<h1>Sketch Relay</h1>
      <fieldset class="modes"><legend>Game mode</legend><div class="row">${modes.join('')}</div></fieldset>
      <p>${battle?'The other team picks the word. Draw for your teammates.':'Grab paper and a pen. Add at least two players.'}</p>
      ${roster.players(s,Infinity,false,battle?teams.setup(s):null)}`
  }
  function view(s) {
    const battle = s.battle
    const playing = battle && s.screen!=='lobby'
    const name = playing ? teams.drawer(s) : escape(s.names[drawer(s)]||'')
    const drawing = playing ? teams.badge(s,teams.active(s)) : ''
    const choosing = playing ? teams.badge(s,1-teams.active(s)) : ''
    const difficulty = `<fieldset><legend>Difficulty</legend><div class="row">${levels.map((level,i)=>button('level',level,i,'option','aria-pressed="'+(i===s.level)+'"')).join('')}</div></fieldset>`
    const blanks = () => `<div class="blanks" style="--size:${Math.min(11,102/s.mask.length)}">${s.mask.split(' ').map(part=>'<span>'+part+'</span>').join(' ')}</div><div>${count(s.word)} letters</div>`
    let body
    switch(s.screen) {
      case 'lobby': {
        const disabled = battle ? teams.validation(s) : s.names.length<2
        body = lobby(s)+timer(s,'Round time')+difficulty+
          button('start',battle?'Start game':'Select a word and start the game','','primary',disabled?'disabled':'')
        break
      }
      case 'pass':
        body = battle ? `<h1>${name} draws for ${drawing}</h1>
          <p>Pass to ${choosing} to pick the word. Everyone on ${drawing} looks away.</p>
          ${button('show','Choose word')}` :
          `<h1>Pass to ${name}</h1><p>Everyone else, look away!</p>${button('show','Show my words')}`
        break
      case 'choose':
        body = `<h1>Choose a word</h1><p>${levels[s.level]} · ${battle?choosing+' only':'Drawer only'}</p>${s.choices.map((word,i)=>button('pick',word,i,'choice')).join('')}${button('deal','New words')}`
        break
      case 'handoff':
        body = `<h1>Pass to ${name}</h1><p>Word selected. Keep it hidden from your teammates.</p>${button('preview','Show my word')}`
        break
      case 'preview':
        body = `${battle?'<p>For '+name+' only</p>':''}<h1>${s.word}</h1><p>Guessers will see</p>${blanks()}${button('play','Start timer')}${battle?'':timer(s,'Round time')}`
        break
      case 'guess':
        body = `${battle?'<p>'+name+' draws · '+drawing+' guesses</p>':''}
          ${blanks()}<div id="clock">${time(s.left)}</div><div class="row">${running(s)?button('pause','Pause','','option'):button('play','Resume','','option')}${button('got',battle?'Guessed it!':'Someone got it')}</div>`
        break
      case 'confirm':
        body = `<h1>Did ${drawing} guess it?</h1><p>The timer is paused.</p>
          ${button('confirm','Yes, award 1 point')}${button('cancel','Back to drawing','','option')}`
        break
      case 'success':
      case 'timeout':
        body = `<h1>${s.screen==='success'?'Guessed it!':'Time’s up!'}</h1>
          <p>${s.screen==='success'?drawing:choosing} earns 1 point.</p>
          <p>The word was <strong>${s.word}</strong>.</p>${button('board','Show scores')}`
        break
      case 'reveal':
        body = `<h1>${s.word}</h1><p>Who guessed it? Select everyone who did.</p>
        ${s.names.map((n,i)=>i===drawer(s)?'':button('win',escape(n),i,'option','aria-pressed="'+s.winners.includes(i)+'"')).join('')}
        ${button('win','Nobody guessed',-1,'option','aria-pressed="'+s.winners.includes(-1)+'"')}
        ${button('done','Done','','primary',s.winners.length?'':'disabled')}`
        break
      case 'board':
      case 'final': {
        const final = s.screen==='final'
        body = `${battle?teams.scoreboard(s,final):scoresView(s)}${final?button('again','Play again')+button('home','Home','','option'):difficulty+button('next','Next round')+button('end','End game','','option')}`
      }
    }
    return `<section class="panel ${s.screen}">${s.screen==='lobby'?'':'<div class="tag">'+(s.screen==='final'?'Final results':'Round '+(s.round+1))+'</div>'}${body}</section>`
  }
  function action(s,id,i) {
    const scroll = window.scrollY
    let cue = id
    if (id==='play' && s.screen==='guess') cue='resume'
    if (id==='got' && s.battle) cue='tap'
    if (id==='confirm') cue='got'
    if ((id==='pause' || id==='got') && running(s) && s.end<=Date.now()) return tick(s)
    switch(id) {
      case 'mode': s.battle=!!i; break
      case 'shuffle': teams.split(s); break
      case 'transfer': teams.transfer(s,i); break
      case 'remove': s.names.splice(i,1); break
      case 'level': s.level=i; break
      case 'again':
      case 'start':
        s.round=0
        s.decks=[[],[],[]]
        s.choices=null
        s.scores=s.battle?[0,0]:s.names.map(()=>0)
        if (s.battle) s.starter=Math.floor(Math.random()*2)
        s.screen='pass'
        break
      case 'next': s.round++; s.screen='pass'; break
      case 'show':
        if (!s.resumeChoices) deal(s)
        s.resumeChoices=false
        s.screen='choose'
        break
      case 'deal': deal(s); s.screen='choose'; break
      case 'pick':
        s.word=s.choices[i]
        s.mask=mask(s.word)
        s.winners=[]
        s.screen=s.battle?'handoff':'preview'
        break
      case 'preview': s.screen='preview'; break
      case 'play':
        if (s.screen==='preview') s.left=s.seconds*1000
        s.last=Math.ceil(s.left/1000)
        s.end=Date.now()+s.left
        s.screen='guess'
        break
      case 'pause': restore(s); quiet(); break
      case 'got':
        quiet()
        if (s.battle) {
          s.wasRunning=running(s)
          party.restore(s)
          s.screen='confirm'
        } else {
          s.end=null
          s.screen='reveal'
        }
        break
      case 'cancel':
        s.screen='guess'
        if (s.wasRunning) s.end=Date.now()+s.left
        break
      case 'confirm': teams.award(s,true); break
      case 'board': s.screen='board'; break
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
        const warning = s.battle && s.round%2===0 ? 'One team has drawn one more time than the other. End the game anyway?' : 'End the game and show final results?'
        if (!confirm(warning)) return
        s.screen='final'
        break
      case 'home': return document.querySelector('#home').click()
    }
    feedback(cue)
    render()
    if (id==='shuffle' || id==='transfer' || id==='level') window.scrollTo(0,scroll)
  }
  function tick(s) {
    party.tick(s,s.battle ? timeout : 'reveal')
  }
  function timeout(s) {
    teams.award(s,false)
  }
  return {id:'sketch',name:'Sketch Relay',image:'pencil.svg',players:2,
    description:'Draw on paper and race to guess the word. Play individually or in teams.',
    create,view,action,input,tick,restore,prepare:teams.prepare,running,active:s=>s.screen!=='final' && s.names.length>0}
})()
