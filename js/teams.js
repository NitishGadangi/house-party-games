const sketchTeams = (() => {
  const {escape,button,shuffle} = party
  const defaults = ['Team A','Team B']
  const label = (s,i) => escape(s.teamNames[i].trim() || defaults[i])
  const badge = (s,i) => `<strong class="team-badge side-${i}">${label(s,i)}</strong>`
  const active = (s,round=s.round) => (s.starter+round)%2
  function drawer(s,round=s.round) {
    const team = s.teams[active(s,round)]
    return escape(team[Math.floor(round/2)%team.length])
  }
  function split(s) {
    s.customTeams=false
    const players = shuffle([...s.names])
    const middle = Math.ceil(players.length/2)
    s.teams = [players.slice(0,middle),players.slice(middle)]
  }
  function prepare(s) {
    if (!s.battle || s.screen!=='lobby') return
    s.teamNames ??= [...defaults]
    if (!s.teams) return split(s)
    const present = new Set(s.names)
    const members = s.teams.flat()
    for (const name of members) present.delete(name)
    if (!present.size && members.length===s.names.length) return
    if (!s.customTeams || present.size===s.names.length) return split(s)
    s.teams = s.teams.map(team=>team.filter(name=>s.names.includes(name)))
    for (const name of shuffle([...present])) {
      const [a,b] = s.teams
      const smaller = a.length===b.length ? s.teams[Math.floor(Math.random()*2)] : a.length<b.length ? a : b
      smaller.push(name)
    }
  }
  function transfer(s,index) {
    s.customTeams=true
    const name = s.names[index]
    const from = s.teams[0].includes(name)?0:1
    const team = s.teams[from]
    team.splice(team.indexOf(name),1)
    s.teams[1-from].push(name)
  }
  function validation(s) {
    if (s.teams.some(team=>team.length<2)) return 'Each team needs at least two players.'
    if (label(s,0).toLowerCase()===label(s,1).toLowerCase()) return 'Choose different team names.'
    return ''
  }
  function rename(s,field) {
    s.teamNames[Number(field.dataset.side)] = field.value
    const message = validation(s)
    main.querySelector('.team-warning').textContent=message
    main.querySelector('[data-action=start]').disabled=!!message
    save()
  }
  function setup(s) {
    const columns = s.teams.map((team,i)=>`
      <section class="team-box side-${i}">
        <label>${defaults[i]} name<input maxlength="24" name="team" data-side="${i}" placeholder="${defaults[i]}" value="${escape(s.teamNames[i]).replaceAll('"','&quot;')}"></label>
        ${team.map(name=>{
          const index = s.names.indexOf(name)
          return `<div class="team-member"><span>${escape(name)}</span>
            ${button('transfer',i?'←':'→',index,'transfer','aria-label="Move player '+(index+1)+' to '+defaults[1-i]+'"')}
            ${button('remove','×',index,'remove','aria-label="Remove player '+(index+1)+'"')}</div>`
        }).join('')}
      </section>`)
    return `${button('shuffle','Shuffle teams','','option',s.names.length<2?'disabled':'')}
      <div class="teams">${columns.join('')}</div>
      <p class="team-warning" role="status">${validation(s)}</p>`
  }
  function scoreboard(s,final) {
    const [a,b] = s.scores
    const result = a===b ? 'It’s a draw!' : label(s,a>b?0:1)+' wins!'
    const next = active(s,s.round+1)
    return `<h1>${final?result:'Scoreboard'}</h1>
      <div class="teams">${s.teams.map((team,i)=>`<section class="team-box side-${i}">
        <h3>${label(s,i)}</h3><strong class="team-score">${s.scores[i]}</strong>
        ${team.map(name=>'<div>'+escape(name)+'</div>').join('')}</section>`).join('')}</div>
      ${final?'':`<p>Up next, <strong>${drawer(s,s.round+1)}</strong> draws for ${badge(s,next)}. ${badge(s,1-next)} chooses the word.</p>`}`
  }
  function award(s,guessed) {
    const winner = guessed ? active(s) : 1-active(s)
    s.scores[winner]++
    s.screen=guessed?'success':'timeout'
  }
  return {prepare,split,transfer,validation,rename,setup,active,drawer,badge,scoreboard,award}
})()
