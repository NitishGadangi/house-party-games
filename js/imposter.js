const imposter = (() => {
  const {escape,button,time,shuffle,timer,scoresView} = party
  const categories = Object.keys(imposterPairs)
  const randomIndex = size => Math.floor(Math.random()*size)
  const create = () => ({
    screen:'lobby', names:[], scores:[], seconds:120, category:'Random',
    undercover:false, hint:true, round:0, decks:{}
  })
  const option = (action,label) => button(action,label,'','option')
  const running = s => s.screen==='discussion' && !!s.end

  function chooseImposter(turns) {
    const first = randomIndex(turns.length)
    if (Math.random()<0.7) return first

    const draw = randomIndex(turns.length-1)
    const second = draw>=first ? draw+1 : draw
    return turns[second]<turns[first] ? second : first
  }

  function begin(s) {
    s.round++
    s.topic = s.category==='Random' ? categories[randomIndex(categories.length)] : s.category
    if (!s.decks[s.topic]?.length) s.decks[s.topic] = shuffle(Object.keys(imposterPairs[s.topic]))
    const base = s.decks[s.topic].pop()
    const partner = imposterPairs[s.topic][base]
    const swap = s.undercover && randomIndex(2)
    s.word = swap ? partner : base
    s.otherWord = s.undercover ? (swap ? base : partner) : null
    s.spy = chooseImposter(s.imposterTurns)
    s.imposterTurns[s.spy]++
    s.first = randomIndex(s.names.length)
    s.player = 0
    s.suspect = null
    s.screen = 'pass'
  }
  function categoryPicker(s,label) {
    const choices = ['Random',...categories].map(c=>`<option ${c===s.category?'selected':''}>${c}</option>`)
    return `<label>${label}<select name="category">${choices.join('')}</select></label>`
  }
  function settings(s) {
    return `<fieldset class="modes"><legend>Game mode</legend>
        <div class="row">
          <label><input type="radio" name="mode" value="classic" ${s.undercover?'':'checked'}>Classic</label>
          <label><input type="radio" name="mode" value="undercover" ${s.undercover?'checked':''}>Undercover</label>
        </div>
        <p class="classic-help">The Imposter knows their role and gets no word.</p>
        <p class="undercover-help">One player gets a different but related word. Nobody is told their role.</p>
      </fieldset>
      ${categoryPicker(s,'Category')}
      <label class="toggle"><input type="checkbox" name="hint" ${s.hint?'checked':''}>Imposter sees the category</label>
      ${timer(s,'Discussion time')}`
  }
  function revealWords(s) {
    if (!s.undercover) return `<p>The word was <strong>${s.word}</strong>.</p>`
    return `<div class="list"><div>Group word<strong>${s.word}</strong></div>
      <div>Imposter word<strong>${s.otherWord}</strong></div></div>`
  }
  function resolveVote(s) {
    const caught = s.suspect===s.spy
    s.scores = s.scores.map((points,i)=>points+Number(caught ? i!==s.spy : i===s.spy))
    s.screen = 'result'
  }
  function view(s) {
    const names = s.names.map(escape)
    let body
    switch (s.screen) {
      case 'lobby':
        body = `<h1>Find the Imposter</h1><p>Add 3–12 players. Spot the odd one out.</p>
          ${roster.players(s,12,true)}${settings(s)}${button('start','Start round','','primary',names.length<3||names.length>12?'disabled':'')}`
        break
      case 'settings':
        body = `<h1>Round settings</h1>${settings(s)}${button('board','Back to scores')}`
        break
      case 'pass':
        body = `<h1>Pass to ${names[s.player]}</h1><p>Player ${s.player+1} of ${names.length} · Keep the screen private.</p>
          ${button('show','Tap to see your word')}`
        break
      case 'card': {
        const secret = s.player===s.spy ? (s.otherWord || 'You are the Imposter') : s.word
        body = `<p>For ${names[s.player]} only</p><h1>${secret}</h1>
          <p>${s.undercover || s.hint?s.topic:'Keep it secret'}</p>${button('hide','Hide and pass')}`
        break
      }
      case 'clues':
        body = `<h1>${names[s.first]} starts</h1><p>Give one short clue each without saying the word. Try two laps in this order.</p>
          <ol>${names.map((_,i)=>'<li>'+names[(s.first+i)%names.length]+'</li>').join('')}</ol>
          ${button('play','Start discussion')}`
        break
      case 'discussion':
        body = `<h1>Discussion</h1><div id="clock">${time(s.left)}</div>
          <div class="row">${running(s)?option('pause','Pause'):option('resume','Resume')}${button('vote','Vote now')}</div>`
        break
      case 'vote':
        body = `<h1>${s.undercover?'Who had a different word?':'Who’s bluffing?'}</h1><p>Point together on three. If tied, discuss briefly and vote again. Select one suspect.</p>
          <div class="suspects">${names.map((n,i)=>button('select',n,i,'option','aria-pressed="'+(s.suspect===i)+'"')).join('')}</div>
          ${button('confirm','Confirm vote','','primary',s.suspect===null?'disabled':'')}`
        break
      case 'result': {
        const caught = s.suspect===s.spy
        const outcome = caught
          ? `${names[s.spy]} was the Imposter. Everyone else earns 1 point each.`
          : `You voted for ${names[s.suspect]}. ${names[s.spy]} was the Imposter and earns 1 point.`
        body = `<h1>${caught?'Imposter caught!':'The Imposter escaped!'}</h1>
          <p>${outcome}</p>${revealWords(s)}${button('score','Show scores')}`
        break
      }
      case 'board':
        body = scoresView(s)+categoryPicker(s,'Next round category')+button('next','Next round')+option('settings','Change settings')+option('end','End game')
        break
      case 'final':
        body = scoresView(s)+button('again','Play again')+option('home','Home')
    }
    const tag = s.screen==='final'?'Final results':s.round?'Round '+s.round:''
    return `<section class="panel imposter ${s.screen}">${tag?'<div class="tag">'+tag+'</div>':''}${body}</section>`
  }
  function action(s,id,i) {
    switch(id) {
      case 'remove': s.names.splice(i,1); break
      case 'start':
      case 'again':
        s.round=0
        s.decks={}
        s.scores=s.names.map(()=>0)
        s.imposterTurns=s.names.map(()=>0)
        begin(s)
        break
      case 'next': begin(s); break
      case 'show': s.screen='card'; break
      case 'hide':
        s.player++
        s.screen=s.player===s.names.length?'clues':'pass'
        break
      case 'play':
      case 'resume':
        if (id==='play') s.left=s.seconds*1000
        s.last=Math.ceil(s.left/1000)
        s.end=Date.now()+s.left
        s.screen='discussion'
        break
      case 'pause': party.restore(s); quiet(); break
      case 'vote': quiet(); s.end=null; s.screen='vote'; break
      case 'select': s.suspect=i; break
      case 'confirm': resolveVote(s); break
      case 'score': s.screen='board'; break
      case 'settings':
      case 'board': s.screen=id; break
      case 'end':
        if (!confirm('End the game and show final results?')) return
        s.screen='final'
        break
      case 'home': return document.querySelector('#home').click()
    }
    feedback(id)
    render()
  }
  function restore(s) {
    if (!s.imposterTurns && s.round>0) {
      s.imposterTurns=s.names.map((_,i)=>Number(i===s.spy))
    }
    if (['guessWord','caught','escaped'].includes(s.screen)) resolveVote(s)
    if (s.screen==='card') s.screen='pass'
    party.restore(s)
  }
  function input(s,field) {
    if (field.name==='mode') s.undercover=field.value==='undercover'
    else if (field.name==='category') s.category=field.value
    else if (field.name==='hint') s.hint=field.checked
    else return party.input(s,field)
    feedback('level')
    save()
  }
  return {id:'imposter',name:'Find the Imposter',image:'detective.svg',players:3,max:12,
    description:'Trade clues and spot the odd one out. Play Classic or Undercover!',
    create,view,action,input,restore,running,
    tick:s=>party.tick(s,'vote'),active:s=>s.screen!=='final' && s.names.length>0}
})()
