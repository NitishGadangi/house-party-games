const roster = (() => {
  const {escape} = party
  const dialog = document.querySelector('#roster')
  const key = 'houseparty.roster.v1'
  const empty = () => ({players:[],groups:[],lastGroupId:0,nextId:1})
  let data = empty()
  let temporary = false
  let page, editing, selected, lobby, limit

  try {
    data = JSON.parse(localStorage.getItem(key)) || empty()
  } catch { temporary = true }

  function persist() {
    try {
      localStorage.setItem(key,JSON.stringify(data))
      temporary = false
    } catch { temporary = true }
  }
  const warning = () => temporary ? '<p role="alert">Storage unavailable. Changes may be lost on refresh.</p>' : ''
  const normalize = value => value.trim().replace(/\s+/g,' ')
  const same = (a,b) => a.toLowerCase()===b.toLowerCase()
  const findName = name => data.players.find(p=>same(p.name,name))
  const group = id => data.groups.find(g=>g.id===id)
  const names = ids => ids.map(id=>data.players.find(p=>p.id===id)?.name).filter(Boolean)
  const invalid = (field,message) => {
    field.setCustomValidity(message)
    field.reportValidity()
  }
  function remember(name) {
    const existing = findName(name)
    if (existing) return existing
    const player = {id:data.nextId++,name}
    data.players.push(player)
    persist()
    return player
  }
  function load(s,id=data.lastGroupId) {
    const chosen = group(id)
    s.groupId = chosen?.id || 0
    s.names = chosen ? names(chosen.playerIds) : []
    if (data.lastGroupId!==s.groupId) {
      data.lastGroupId = s.groupId
      persist()
    }
  }
  function add(s,form,max=Infinity) {
    if (s.names.length>=max) return
    const field = form.elements.player
    const name = normalize(field.value)
    if (!name) return invalid(field,'Enter a name.')
    if (s.names.some(n=>same(n,name))) return invalid(field,'That name is already playing.')
    s.names.push(remember(name).name)
    feedback('add')
    render()
    main.querySelector('form input')?.focus()
  }
  const addForm = () => `<form><input name="player" placeholder="Player name" aria-label="Player name" maxlength="32" autocomplete="off" required><button class="primary">Add</button></form>`
  const control = (action,label,id=0,style='link') =>
    `<button type="button" class="${style}" data-roster="${action}" value="${id}">${label}</button>`

  function players(s,max=Infinity,reorderable=false,customList=null) {
    const count = s.names.length
    const chosen = group(s.groupId)
    const changed = chosen && JSON.stringify(names(chosen.playerIds))!==JSON.stringify(s.names)
    const options = data.groups.map(g=>`<option value="${g.id}" ${g===chosen?'selected':''}>${escape(g.name)} (${g.playerIds.length})</option>`)
    return `<div class="lineup">
      ${warning()}
      ${options.length?`<label>Choose a group<select name="group"><option value="0">No group</option>${options.join('')}</select></label>`:''}
      ${changed?control('reset','Restore saved group'):''}
      ${count<max?addForm():''}
      <div class="roster-heading">Playing today (${count}) ${data.players.length?control('pick','Select players'):''}</div>
      ${count>max?`<p role="alert">Remove ${count-max} to play with at most ${max}. Your saved group stays the same.</p>`:''}
      ${reorderable && count>1?'<p class="order-tip">Drag the handles to match your seating order.</p>':''}
      ${customList ?? `<div class="list ${reorderable && count>1?'sortable':''}">${s.names.map((n,i)=>`<div>
        ${reorderable && count>1?`<button class="grip" aria-label="Move player ${i+1}" aria-keyshortcuts="ArrowUp ArrowDown" title="Drag or use the up and down arrows">
          <svg width="18" height="24" viewBox="0 0 18 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="5" r="2"/><circle cx="13" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="13" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="13" cy="19" r="2"/>
          </svg></button>`:''}
        <span>${escape(n)}</span>${party.button('remove','×',i,'remove','aria-label="Remove player '+(i+1)+'"')}</div>`).join('')}</div>`}
      ${count?`<div class="roster-heading">${!chosen||changed?control('copy','Save as new group'):''}${control('clearLobby','Clear selection')}</div>`:''}
    </div>`
  }

  function bindOrder(s) {
    const list = main.querySelector('.sortable')
    if (!list) return
    const rows = [...list.children]
    const move = (from,to,keyboard=false) => {
      if (from===to || to<0 || to>=rows.length) return
      const y = rows[from].getBoundingClientRect().top
      const draft = main.querySelector('input[name=player]')?.value
      const [name] = s.names.splice(from,1)
      s.names.splice(to,0,name)
      feedback('level')
      render()
      if (draft) main.querySelector('input[name=player]').value=draft
      const handles = main.querySelectorAll('.grip')
      window.scrollBy(0,handles[from].parentElement.getBoundingClientRect().top-y)
      if (keyboard) handles[to].focus()
    }
    list.onkeydown = e => {
      if (!e.target.matches('.grip') || !['ArrowUp','ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const from = rows.indexOf(e.target.parentElement)
      move(from,from+(e.key==='ArrowUp'?-1:1),true)
    }
    list.onpointerdown = e => {
      const handle = e.target.closest('.grip')
      if (!handle || e.button!==0 || !e.isPrimary || list.onpointermove) return
      const row = handle.parentElement
      const from = rows.indexOf(row)
      const bounds = rows.map(item=>item.getBoundingClientRect())
      const centers = bounds.map(rect=>rect.top+rect.height/2)
      const stride = bounds[from].height+parseFloat(getComputedStyle(list).rowGap)
      const start = e.clientY+window.scrollY
      let pointer = e.clientY
      let frame
      let to = from
      handle.setPointerCapture(e.pointerId)
      row.classList.add('dragging')
      function position() {
        const dy = pointer+window.scrollY-start
        const center = centers[from]+dy
        to = from
        while (to>0 && center<centers[to-1]+stride/2) to--
        while (to<rows.length-1 && center>centers[to+1]-stride/2) to++
        rows.forEach((item,i)=>{
          const shift = i===from ? dy : i>=to && i<from ? stride : i<=to && i>from ? -stride : 0
          item.style.transform='translateY('+shift+'px)'
        })
      }
      function scroll() {
        const speed = pointer<54 ? -10 : pointer>innerHeight-54 ? 10 : 0
        if (!speed) return
        window.scrollBy(0,speed)
        position()
        frame=requestAnimationFrame(scroll)
      }
      list.onpointermove = event => {
        if (event.pointerId!==e.pointerId) return
        pointer=event.clientY
        position()
        cancelAnimationFrame(frame)
        frame=requestAnimationFrame(scroll)
      }
      list.onpointerup = list.onlostpointercapture = list.onpointercancel = event => {
        if (event.pointerId!==e.pointerId) return
        cancelAnimationFrame(frame)
        list.onpointermove=list.onpointerup=list.onpointercancel=list.onlostpointercapture=null
        row.classList.remove('dragging')
        rows.forEach(item=>item.style.transform='')
        if (event.type==='pointerup') move(from,to)
      }
    }
  }

  function directoryRows() {
    const picking = page==='editor' || page==='pick'
    const rows = data.players.map(p=>{
      const label = escape(p.name)
      if (picking) return `<label class="member" data-person="${p.id}"><input type="checkbox" value="${p.id}" ${selected.has(p.id)?'checked':''}>${label}</label>`
      if (p.id===editing) return `<form data-person="${p.id}" data-edit="${p.id}">
        <input name="player" aria-label="New player name" maxlength="32" required>
        <button class="primary">Save</button>${control('cancelRename','Cancel')}</form>`
      return `<div data-person="${p.id}"><span>${label}</span>${control('rename','Rename',p.id)}${control('deletePlayer','Delete',p.id,'link danger')}</div>`
    })
    return `${data.players.length?'<input type="search" placeholder="Search players" aria-label="Search players">':''}
      ${picking?`<div class="roster-heading"><span id="selection"></span>${control('all','Select all')}${control('none','Deselect all')}</div>`:''}
      <div class="directory">${rows.join('')}</div>
      <p class="empty" ${rows.length?'hidden':''}>${rows.length?'No matching players.':'Add your first player above.'}</p>`
  }
  function groupsView() {
    return control('create','Create group',0,'primary')+ (data.groups.length?data.groups.map(g=>`
      <section class="saved-group"><h3>${escape(g.name)}</h3>
      <p>${g.playerIds.length ? names(g.playerIds).map(escape).join(', ') : 'No players yet'}</p>
      <div class="roster-heading"><span>${g.playerIds.length} player${g.playerIds.length===1?'':'s'}</span>
      ${control('edit','Edit',g.id)}${control('deleteGroup','Delete',g.id,'link danger')}</div></section>`).join('') :
      '<p>Create a group to reuse the same lineup in every game.</p>')
  }
  function show() {
    const picking = page==='pick'
    const editor = page==='editor'
    const title = picking?'Select players':editor?(editing?'Edit group':'Create group'):'Players & groups'
    dialog.innerHTML = `<div class="roster-heading"><h2 id="roster-title">${title}</h2>${control('cancel','Close')}</div>
      ${warning()}
      ${editor||picking?`
        ${editor?'<label>Group name<input id="group-name" maxlength="48" placeholder="Saturday house party" required></label>':''}
        ${addForm()}${directoryRows()}
        <div class="roster-footer">${control('cancel','Cancel',0,'option')}${control('apply',editor?'Save group':'Use players',0,'primary')}</div>`:`
        <div class="row">${['players','groups'].map(tab=>`<button class="option" data-roster="${tab}" aria-pressed="${tab===page}">${tab==='players'?'Players':'Groups'}</button>`).join('')}</div>
        ${page==='players'?addForm()+directoryRows():groupsView()}
        ${data.players.length||data.groups.length?control('erase','Clear all players and groups',0,'link danger'):''}`}
    `
    if (!dialog.open) dialog.showModal()
    if (editor && editing) dialog.querySelector('#group-name').value=group(editing).name
    if (picking || editor) updateCount()
    if (page==='players' && editing) {
      const field = dialog.querySelector('[data-edit] input')
      field.value=data.players.find(p=>p.id===editing).name
      field.select()
    } else dialog.scrollTop=0
  }
  function updateCount() {
    const count = selected.size
    const over = page==='pick' && count>limit
    dialog.querySelector('#selection').textContent = over ? `${count} / ${limit} max` : `${count} selected`
    dialog.querySelector('[data-roster=apply]').disabled = over || (page==='editor' && !count)
  }
  function open(action,s,max=Infinity) {
    lobby = s
    limit = max
    editing = 0
    if (action==='clearLobby' || action==='reset') {
      load(s,action==='reset'?s.groupId:0)
      render()
      return
    }
    page = action==='manage'?'players':action==='copy'?'editor':'pick'
    selected = new Set(s?.names.map(name=>remember(name).id))
    show()
  }
  function apply() {
    if (page==='pick') {
      lobby.names=names([...selected])
    } else {
      const field = dialog.querySelector('#group-name')
      const name = normalize(field.value)
      if (!name) return invalid(field,'Enter a group name.')
      if (data.groups.some(g=>g.id!==editing && same(g.name,name))) return invalid(field,'That group name is already in use.')
      const item = {id:editing||data.nextId++,name,playerIds:[...selected]}
      if (editing) Object.assign(group(editing),item)
      else {
        data.groups.push(item)
        data.lastGroupId=item.id
      }
      persist()
      if (lobby) load(lobby,item.id)
      else {
        page='groups'
        editing=0
        return show()
      }
    }
    dialog.close()
    render()
  }
  dialog.onclose = () => {
    dialog.replaceChildren()
    lobby=null
  }
  dialog.onsubmit = event => {
    event.preventDefault()
    const form = event.target
    const field = form.elements.player
    const name = normalize(field.value)
    const id = Number(form.dataset.edit)
    if (!name) return invalid(field,'Enter a name.')
    const existing = findName(name)
    if (existing && existing.id!==id) return invalid(field,'That player already exists. Select them from the list.')
    if (id) {
      data.players.find(p=>p.id===id).name=name
      persist()
    } else {
      const player=remember(name)
      if (page!=='players') selected.add(player.id)
    }
    const draft = dialog.querySelector('#group-name')?.value
    if (page==='players') editing=0
    feedback('add')
    show()
    if (draft!==undefined) dialog.querySelector('#group-name').value=draft
    if (!id) dialog.querySelector('form input').focus()
  }
  dialog.oninput = event => {
    const field = event.target
    field.setCustomValidity('')
    if (field.type==='checkbox') {
      if (field.checked) selected.add(Number(field.value))
      else selected.delete(Number(field.value))
      updateCount()
    }
    if (field.type==='search') {
      const query = normalize(field.value).toLowerCase()
      const matches = new Set(data.players.filter(p=>p.name.toLowerCase().includes(query)).map(p=>p.id))
      for (const row of dialog.querySelectorAll('[data-person]')) row.hidden=!matches.has(Number(row.dataset.person))
      dialog.querySelector('.empty').hidden=matches.size>0
    }
  }
  dialog.onclick = event => {
    const btn = event.target.closest('[data-roster]')
    if (!btn) return
    const id = Number(btn.value)
    const action = btn.dataset.roster
    feedback('tap')
    switch(action) {
      case 'players':
      case 'groups': page=action; editing=0; break
      case 'create':
      case 'edit':
        page='editor'
        editing=id
        selected=new Set(group(id)?.playerIds)
        break
      case 'cancel':
        if (lobby || page!=='editor') return dialog.close()
        page='groups'
        editing=0
        break
      case 'apply': return apply()
      case 'rename': editing=id; break
      case 'cancelRename': editing=0; break
      case 'all':
      case 'none':
        for (const box of dialog.querySelectorAll('.member:not([hidden]) input')) {
          box.checked=action==='all'
          if (box.checked) selected.add(Number(box.value))
          else selected.delete(Number(box.value))
        }
        return updateCount()
      case 'deleteGroup':
        if (!confirm('Delete “'+group(id).name+'”? Its players will stay in the directory.')) return
        data.groups=data.groups.filter(g=>g.id!==id)
        if (data.lastGroupId===id) data.lastGroupId=0
        persist()
        break
      case 'deletePlayer':
        if (!confirm('Remove '+data.players.find(p=>p.id===id).name+' from the directory and all groups?')) return
        data.players=data.players.filter(p=>p.id!==id)
        for (const g of data.groups) g.playerIds=g.playerIds.filter(member=>member!==id)
        editing=0
        persist()
        break
      case 'erase':
        if (!confirm('Permanently clear all saved players and groups on this browser?')) return
        data=empty()
        editing=0
        persist()
        break
    }
    show()
  }
  return {open,load,add,players,bindOrder}
})()
