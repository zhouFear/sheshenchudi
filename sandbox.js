let brush = -1,
  chosen = -1,
  edits = {},
  undo = [],
  canvasArt,
  focusCell = 80
function gridPanel() {
  brush = -1
  chosen = -1
  edits = {}
  undo = []
  const a = state.core
  canvasArt = terrainArt(a.grid, now() % 4)
  show(
    'grid',
    '溪桥镇 · 县城核心区',
    `<div class="tools" id="brushes"></div><div class="boardwrap"><canvas width="864" height="480" id="board" tabindex="0" aria-label="18 乘 10 地块，使用方向键移动，回车选中"></canvas></div>
 <div id="quote"></div><details><summary>核心区运行与规划规则</summary><div id="flow"></div></details>`,
    true,
  )
  const canvas = el('board')
  const index = (e) => {
    const rect = canvas.getBoundingClientRect()
    return at(
      clamp(Math.floor(((e.clientX - rect.left) * GW) / rect.width), 0, 17),
      clamp(Math.floor(((e.clientY - rect.top) * GH) / rect.height), 0, 9),
    )
  }
  let last = -1
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    last = index(e)
    selectCell(last)
  }
  canvas.onpointermove = (e) => {
    if (brush >= 0 && brush <= 3 && canvas.hasPointerCapture(e.pointerId) && last !== index(e)) {
      last = index(e)
      selectCell(last)
    }
  }
  canvas.onkeydown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -18, ArrowDown: 18 }[e.key]
    if (step) {
      e.preventDefault()
      focusCell = clamp(focusCell + step, 0, GN - 1)
      paint()
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      selectCell(focusCell)
    }
  }
  paint()
}
function selectCell(i) {
  const g = state.core.grid
  focusCell = i
  if (brush >= 0 && brush <= 3) {
    const err = plotIssue(g, i, brush)
    if (err && !(i in edits)) return toast(err)
    undo.push({ ...edits })
    if (i in edits && (edits[i] === brush || g.use[i] === brush)) delete edits[i]
    else edits[i] = brush
  } else if (brush >= 10) {
    const err = siteIssue(g, brush - 10, i)
    if (err) return toast(err)
    chosen = i
  }
  paint()
}
function paint() {
  const s = state,
    a = s.core,
    g = a.grid,
    i = focusCell,
    b = brush - 10,
    j = g.site[i],
    fire = brush === 4 || b === 21
  const q = quotePlan({ ...a, cash: s.cash }, edits),
    extra = g.placed + q.count > 4 && !s.zoned
  el('board').style.touchAction = brush === -1 || brush === 4 ? 'pan-x pan-y' : 'none'
  const ctx = el('board').getContext('2d'),
    f = gridFlow(g),
    flow = report({ ...a, built: effectiveBuilt(a) }).flow
  ctx.drawImage(canvasArt, 0, 0)
  const label =
    j === 110
      ? '主干道'
      : j >= 100
        ? legacyNames[j - 100]
        : j >= 0
          ? builds[j][1]
          : g.use[i]
            ? district[g.use[i]]
            : ground[g.land[i]]
  el('board').setAttribute('aria-label', address(i) + ' ' + label + '，方向键移动，回车选择')
  for (let n = 0; n < GN; n++) {
    const x = (n % 18) * 48,
      y = Math.floor(n / 18) * 48
    ctx.strokeStyle = '#22382b55'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, 47, 47)
    if (b >= 0 && siteIssue(g, b, n)) {
      ctx.fillStyle = '#071e2f88'
      ctx.fillRect(x, y, 48, 48)
    }
    if (fire && f.used.includes(n)) {
      ctx.fillStyle = reachable(n, f.stations) ? '#0b764987' : '#be382980'
      ctx.fillRect(x, y, 48, 48)
    }
    if (n in edits) {
      ctx.fillStyle = ['#8e3c2d', '#278449', '#28618d', '#af6f1f'][edits[n]]
      ctx.fillRect(x + 3, y + 3, 42, 42)
      ctx.font = 'bold 20px sans-serif'
      ctx.fillStyle = '#fff'
      ctx.fillText('清住商工'[edits[n]], x + 14, y + 31)
    }
    if (n === i || n === chosen) {
      ctx.lineWidth = 4
      ctx.strokeStyle = '#fff6b4'
      ctx.strokeRect(x + 2, y + 2, 44, 44)
    }
  }
  el('brushes').innerHTML =
    ['查看', '清除', '生活区', '商业区', '工业区', '消防覆盖']
      .map((t, k) => button('brush:' + (k - 1), t, brush === k - 1 ? 'primary' : 'outline'))
      .join('') +
    `<select aria-label="建设设施" id="facilities"><option value="-1">选择设施 · 1 行动点</option>${builds.map((v, k) => `<option value="${k}" ${k === b ? 'selected' : ''}>${v[1]} · ${v[2]} 万</option>`).join('')}</select>`
  el('facilities').onchange = (e) => {
    if (q.count) {
      e.target.value = -1
      return toast('请先确认或撤销用地草案')
    }
    brush = e.target.value === '-1' ? -1 : +e.target.value + 10
    chosen = -1
    paint()
  }
  let hint = '点选地块查看，选择工具后可拖动画区。'
  if (b >= 0) {
    const v = builds[b],
      err = canBuild({ ...a, cash: s.cash }, b)
    hint =
      v[1] +
      ' · ' +
      v[2] +
      ' 万，季度收支 ' +
      signed(v[3]) +
      ' 万，岗位 +' +
      v[4] +
      '。' +
      (err ||
        { 10: '须临水', 15: '须临水', 18: '远离水域', 22: '矿区', 23: '林区' }[b] ||
        '请选择亮起的空地')
    hint += button(
      'construct',
      '确认建设' + (chosen >= 0 ? ' ' + address(chosen) : ''),
      'primary',
      !!err || chosen < 0 || s.ap < 1,
    )
  } else if (brush === 4)
    hint =
      '消防半径 4 格 · 红色盲区 ' +
      f.exposed.length +
      ' / ' +
      f.used.length +
      ' 格 · 应急支出 ' +
      f.fireCost +
      ' 万 / 季'
  else if (brush >= 0 || q.count) {
    const previewFlow = gridFlow({ ...g, use: q.use })
    hint =
      (q.error ||
        q.count +
          ' 格 · ' +
          q.cost +
          ' 万 · 岗位 ' +
          signed(previewFlow.jobs - f.jobs) +
          ' · 住房 ' +
          signed(previewFlow.homes - f.homes) +
          (extra ? ' · 1 次交办' : '')) +
      button('undo', '撤销', 'outline', !undo.length) +
      button('zone', '确认划区', 'primary', !!q.error || (extra && !s.orders))
  }
  if (brush === -1 && builds[j] && !q.count) {
    const level = a.levels[i] || 1,
      price = Math.ceil(builds[j][2] * 0.7)
    hint =
      '当前 ' +
      level +
      ' 级 · ' +
      (level === 3
        ? '已达上限'
        : '每级按一座设施增加容量和收支，另付 2 万维护费 / 季。' +
          button(
            'do:upgrade:' + i,
            '升级 · 1 行动点 / ' + price + ' 万',
            'primary',
            a.construction >= 0 || s.ap < 1 || s.cash < price,
          ))
  }
  el('quote').innerHTML =
    `<div class="row"><b>${address(i)} · ${label}${g.land[i] === 5 ? ' · 储量 ' + g.ore[i] + ' 季' : ''}</b><span>本季 ${g.placed} / 8 格 · 库款 ${fmt(s.cash)} 万</span></div><div class="tools">${hint}</div>`
  el('flow').innerHTML =
    para(
      '前 4 格亲自调整，第 5–8 格共需 1 次交办。生活、商业、工业每格分别 6、7、8 万，改划加 2 万，清除 2 万。每季可建一处设施。距离工业区两格内的住宅受污染。',
    ) +
    row('核心区人口 / 岗位', a.pop + ' / ' + flow.jobs) +
    row('工业邻避住宅', f.noise + ' 格') +
    row('期初库存 / 预计结余', a.city.stock + ' / ' + flow.stock) +
    serviceNames
      .map((v, k) => row(v + '容量 / 需求', flow.capacity[k] + ' / ' + flow.needs[k]))
      .join('') +
    departments.map(([name], k) => row(name, esc(officer(a.city, k).name))).join('')
}
