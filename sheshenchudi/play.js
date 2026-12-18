const KEY = 'xiqiao.v5'
let toastTimer, imported, ctxAudio, retrySnapshot
function toast(text) {
  const host = panel.open ? panel : document.body
  if (el('toast').parentElement !== host) host.append(el('toast'))
  el('toast').textContent = text
  el('toast').classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el('toast').classList.remove('visible'), 2900)
}
function beep() {
  if (!sound) return
  try {
    ctxAudio ??= new AudioContext()
    const o = ctxAudio.createOscillator(),
      g = ctxAudio.createGain()
    o.frequency.value = 540
    g.gain.value = 0.035
    g.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + 0.12)
    o.connect(g).connect(ctxAudio.destination)
    o.start()
    o.stop(ctxAudio.currentTime + 0.12)
  } catch {}
}
function save(suffix = '', data = state) {
  try {
    localStorage.setItem(KEY + suffix, JSON.stringify(data))
    storageOK = true
    return true
  } catch {
    storageOK = false
    toast('浏览器未能保存进度，请导出 JSON 备份。')
    return false
  }
}
function readSave(suffix = '') {
  const raw = localStorage.getItem(KEY + suffix)
  return raw ? restore(JSON.parse(raw)) : null
}
function install(s, fromRetry = false) {
  state = s
  tab = 'overview'
  guide = s.q ? 5 : 0
  scaleMap = 1
  dx = dy = 0
  layer = 0
  if (!fromRetry) {
    retrySnapshot = copy(s)
    save('.retry', s)
  }
  closeSheet()
  render()
  save()
}
function saves() {
  let html = para(
    storageOK
      ? '操作后自动保存到当前浏览器。更换设备或移动游戏文件前，请导出 JSON。'
      : '本地存储不可用，请使用 JSON 导出。',
  )
  for (let i = 1; i <= 3; i++) {
    let label = '空白'
    try {
      const slot = readSave('.' + i)
      if (slot) label = dates(Math.min(slot.q, 19)) + ' · ' + esc(slot.name)
    } catch {
      label = '不可读取'
    }
    html += `<div class="slot"><b>${i}　${label}</b>${button('store:' + i, '保存', 'outline')}${button('load:' + i, '读取', 'outline', label === '空白')}</div>`
  }
  show(
    'saves',
    '存档管理',
    html +
      action('export', '导出当前进度 · JSON') +
      action('import', '导入存档', '支持县域版或 3.0 镇域存档。') +
      action('retry', '重试本季', '回到本季开始时；结局后可重试最后一季。'),
  )
}
function preferences() {
  try {
    localStorage.setItem(
      KEY + '.prefs',
      JSON.stringify({ sound, large: document.body.classList.contains('largeText') }),
    )
  } catch {}
}
function settings() {
  show(
    'settings',
    '游戏设置',
    card(
      row('县委书记', esc(state.name)) +
        row('难度', difficulties[state.diff]) +
        row('地图种子', state.seed),
    ) +
      action('sound', '操作音效 · ' + (sound ? '已开启' : '已关闭')) +
      action(
        'font',
        '放大文字 · ' + (document.body.classList.contains('largeText') ? '已开启' : '已关闭'),
      ) +
      action('saves', '存档与导出') +
      action('help', '履职指南') +
      action('new', '开始新任期', '设置姓名、难度和地图种子。'),
  )
}
function newGame() {
  show(
    'new',
    '开始新任期',
    `<label>姓名<input id="name" maxlength="6" value="林知行"></label>
 <label>任期难度<select id="difficulty">${difficulties.map((d, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${d} · 启动库款 ${[6.2, 4.5, 3.65][i]} 亿，需 ${3 + i} 项达标</option>`).join('')}</select></label>
 <label>地图种子<input id="seed" type="number" min="0" max="4294967295" value="${crypto.getRandomValues(new Uint32Array(1))[0]}"></label>` +
      para('开始后将替换当前自动存档。手动存档保留。') +
      primary('start', '确认赴任'),
  )
}
function applyAction(op, i, j) {
  const s = state,
    err = act(s, op, i, j)
  if (err) return toast(err)
  if (op === 'promotion') {
    render()
    save()
    beep()
    return promotionPage()
  }
  if (['tax', 'financeBond', 'financeLoan', 'borrow', 'repay'].includes(op)) {
    render()
    save()
    beep()
    return financePage()
  }
  if (['investigateLead', 'signLead', 'declineLead'].includes(op)) {
    render()
    save()
    beep()
    const message = s.entries.at(-1)?.reason
    investPage()
    if (op === 'signLead' && message) toast(message)
    return
  }
  if (
    [
      'inspect',
      'appointCadre',
      'takeOffer',
      'declineOffer',
      'reportOffer',
      'buyHouse',
      'buyCar',
      'talk',
      'patrol',
      'confess',
    ].includes(op)
  ) {
    render()
    save()
    beep()
    if (op === 'inspect') return showCadreByPack(i)
    if (op === 'appointCadre') return showTeamByPack(teamPackFromTarget(i))
    if (['takeOffer', 'declineOffer', 'reportOffer', 'buyHouse', 'buyCar'].includes(op))
      return personalPage()
    return disciplinePage()
  }
  if (['answer', 'assign'].includes(op) && !s.q && guide < 5) guide = 4
  render()
  save()
  beep()
  if (op === 'direction') return localBoard()
  if (op === 'respond') {
    closeSheet()
    return toast('已批示 · ' + s.local.visits[i].decision)
  }
  if (['zone', 'build', 'upgrade'].includes(op)) return gridPanel()
  if (['file', 'vote', 'brief', 'nominate'].includes(op)) return governmentPage('party')
  if (op === 'appoint') return unitPage(s.meeting.unit)
  if (op === 'review') return governmentPage('gov')
  if (op === 'consult') return governmentPage('cppcc')
  if (op === 'policy' || op === 'launch') return projects()
  if (op === 'annual') return annualPage()
  if (['audit', 'fund'].includes(op)) return unitPage(i)
  closeSheet()
  toast(s.entries.at(-1).reason)
}
function route(cmd) {
  const [id, arg, b, c] = cmd.split(':'),
    i = Number(arg),
    s = state
  if (id === 'close') return closeSheet()
  if (id === 'team') return showTeamByPack(i)
  if (id === 'cadre') return showCadreByPack(i)
  if (id === 'tab' || id === 'town') {
    if (id === 'town') town = i
    tab = id === 'town' ? 'town' : arg
    inspector()
    el('inspector').scrollTop = 0
    if (innerWidth <= 900) el('inspector').scrollIntoView({ block: 'start' })
    return
  }
  if (id === 'skip') {
    guide = 5
    desk()
    return
  }
  if (id === 'zoomIn' || id === 'zoomOut' || id === 'resetMap') {
    scaleMap = id === 'resetMap' ? 1 : clamp(scaleMap + (id === 'zoomIn' ? 0.25 : -0.25), 1, 2.5)
    transformMap()
    return
  }
  if (id === 'layer') {
    layer = i
    mapView()
    return closeSheet()
  }
  if (id === 'grid') return gridPanel()
  if (id === 'brush') {
    if (Object.keys(edits).length && i === 4) return toast('请先确认或撤销用地草案')
    brush = i
    chosen = -1
    paint()
    return
  }
  if (id === 'undo') {
    edits = undo.pop() || {}
    paint()
    return
  }
  if (id === 'zone') return applyAction('zone', edits)
  if (id === 'construct') return applyAction('build', brush - 10, chosen)
  if (id === 'do') return applyAction(arg, Number(b), Number(c))
  if (id === 'confirm') {
    const [title, text] = {
      visit: ['下访包联', '消耗 1 行动点，民心 +2，压力 +3，减少信访，提升当地交办成功率。'],
      town: [
        '交办属地专项',
        '消耗 1 次交办，支出 650 万，协同 +1，乡镇工程进度额外 +5 个百分点。联合办理成功可降低风险，民心 +1，安全 +2。',
      ],
      borrow: ['借入周转债', '消耗 1 行动点，借入 1.5 亿元，四季到期，季息 0.8%，上级评价 −2。'],
      repay: ['提前偿债', '消耗 1 行动点，支付 1.5 亿元，上级评价 +2。'],
    }[arg]
    return show(
      id,
      title + (b !== undefined ? ' · ' + atlas[b][0] : ''),
      para(text) + primary('do:' + arg + ':' + b, '确认办理'),
    )
  }
  if (id === 'settle' && !s.end) {
    advance(s)
    if (!s.end) {
      retrySnapshot = copy(s)
      save('.retry', s)
    }
    guide = 5
    tab = 'overview'
    save()
    render()
    beep()
    return reportPanel(0)
  }
  if (id === 'settings') return settings()
  if (id === 'font') {
    document.body.classList.toggle('largeText')
    preferences()
    return settings()
  }
  if (id === 'sound') {
    sound = !sound
    preferences()
    beep()
    return settings()
  }
  if (id === 'saves') return saves()
  if (id === 'new') return newGame()
  if (id === 'start') {
    const seed = el('seed').valueAsNumber,
      name = el('name').value.trim()
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295 || !name || /[<>&]/.test(name))
      return toast('请填写有效姓名和 0 至 4294967295 之间的整数种子。')
    return install(start(seed, Number(el('difficulty').value), name))
  }
  if (id === 'store')
    return show(
      id,
      '保存至第 ' + i + ' 槽',
      para('此操作将覆盖该槽原有进度。') + primary('save:' + i, '确认保存'),
    )
  if (id === 'save') {
    if (save('.' + i)) saves()
    return
  }
  if (id === 'load' || id === 'retry') {
    try {
      imported = id === 'retry' ? retrySnapshot : readSave('.' + i)
      if (!imported) throw Error()
      return confirmLoad()
    } catch {
      return toast('无法读取该存档，当前进度已保留。')
    }
  }
  if (id === 'restore') return install(restore(copy(imported)), imported === retrySnapshot)
  if (id === 'export') {
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
    a.href = url
    a.download = '溪桥县-' + dates(now()) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return
  }
  if (id === 'import') {
    el('import').click()
    return
  }
  return general(id, i)
}
function confirmLoad() {
  show(
    'confirmLoad',
    '载入进度',
    para(
      esc(imported.name) +
        ' · ' +
        dates(Math.min(imported.q, 19)) +
        ' · ' +
        difficulties[imported.diff] +
        '。此操作将替换当前自动存档。',
    ) + primary('restore', '确认载入'),
  )
}
el('import').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  try {
    if (f.size > 3000000) throw Error()
    imported = restore(JSON.parse(await f.text()))
    confirmLoad()
  } catch {
    toast('文件不完整、超过 3 MB 或版本不兼容，当前进度已保留。')
  } finally {
    e.target.value = ''
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]')
  if (b && !b.disabled) route(b.dataset.go)
})
document.addEventListener('keydown', (e) => {
  if (panel.open || e.metaKey || e.ctrlKey || e.altKey) return
  if (['1', '2', '3'].includes(e.key)) showEvent(+e.key - 1)
  if (['4', '5', '6'].includes(e.key) && state.local.visits[+e.key - 4]) briefPanel(+e.key - 4)
  if (e.key.toLowerCase() === 'g') localBoard()
  if (e.key.toLowerCase() === 'l') route('logs')
})
let dragging = null
el('map').onpointerdown = (e) => {
  if (scaleMap <= 1 || e.target.closest('button')) return
  dragging = [e.clientX - dx, e.clientY - dy]
  el('map').setPointerCapture(e.pointerId)
}
el('map').onpointermove = (e) => {
  if (!dragging) return
  dx = e.clientX - dragging[0]
  dy = e.clientY - dragging[1]
  transformMap()
}
el('map').onlostpointercapture = () => (dragging = null)
window.addEventListener('resize', transformMap)
try {
  const prefs = JSON.parse(localStorage.getItem(KEY + '.prefs') || '{}')
  sound = !!prefs.sound
  document.body.classList.toggle('largeText', !!prefs.large)
  state = readSave()
  if (!state && localStorage.getItem('xiqiao.v3')) {
    state = restore(JSON.parse(localStorage.getItem('xiqiao.v3')))
    toast('已载入 3.0 核心区，旧档仍保留。')
  }
  retrySnapshot = readSave('.retry')
} catch {
  storageOK = false
  toast('自动存档无法读取，已开启临时新局，可手动导入备份。')
}
state ??= start(crypto.getRandomValues(new Uint32Array(1))[0])
retrySnapshot ??= copy(state)
if (storageOK) {
  save()
  save('.retry', retrySnapshot)
}
render()
