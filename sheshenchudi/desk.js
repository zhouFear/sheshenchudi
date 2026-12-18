const el = (id) => document.getElementById(id)
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const button = (go, text, cls = '', disabled = false, title = '') =>
  `<button class="${cls}" data-go="${go}" ${disabled ? 'disabled' : ''} ${title ? 'aria-label="' + title + '" title="' + title + '"' : ''}>${text}</button>`
const iconBtn = (go, k, title) => button(go, ico(k), 'iconBtn', false, title)
const row = (label, v) => `<div class="row"><span>${label}</span><b>${v}</b></div>`
const card = (html) => `<div class="block">${html}</div>`
const money = (x) => Number((x / 10000).toFixed(2)) + ' 亿'
const section = (k, title, more = '') => `<h2>${ico(k, 21)}${title}${more}</h2>`
const chip = (txt, tone = '') => `<span class="chip ${tone}">${txt}</span>`
const bodies = [
  ['县委', '把握方向', 'flag', 'teal', 'party'],
  ['县政府', '组织实施', 'building', 'blue', 'gov'],
  ['县人大', '依法监督', 'bank', 'rust', 'npc'],
  ['县政协', '协商建言', 'chat', 'ochre', 'cppcc'],
]
const layers = [
  '县域总图',
  '人口分布',
  '财政自给',
  '乡镇风险',
  '民心指数',
  '县级在建',
  '产业分布',
  '乡镇工程',
  '人口流动',
]
let state,
  tab = 'overview',
  town = 0,
  layer = 0,
  scaleMap = 1,
  dx = 0,
  dy = 0,
  view = '',
  sound = false,
  guide = 0,
  storageOK = true
const now = () => Math.min(state.q, 19)
const todo = () => state.cards.filter((c) => !c.done).length
const year = () => Math.floor(now() / 4) + 1
function header() {
  const s = state
  const metrics = [
    ['coin', '库款', money(s.cash), '#f4cb7a', s.cash < 14000],
    ['debt', '债务率', ratio(s) + '%', '#e8b58c', ratio(s) > 100],
    ['heart', '民心', s.heart, '#f19d88', s.heart < 45],
    ['leaf', '生态', s.eco, '#9cca91', s.eco < 45],
    ['shield', '廉政', s.clean, '#91c6bd', s.clean < 60],
    ['star', '上级评价', s.trust, '#e9c879', s.trust < 45],
  ]
  el('top').innerHTML =
    button(
      'about',
      emblem + '<strong>设身处地</strong><span class="seal">溪桥<br>县志</span>',
      'brand',
    ) +
    button(
      'goals',
      `<b>${2025 + year()} 年 <em>${seasons[now() % 4]}</em></b><small>任期第 ${year()} 年 · ${now() + 1} / 20 季</small>`,
      'date',
    ) +
    '<div class="metrics">' +
    metrics
      .map(([k, key, v, color, warn], i) =>
        button(
          'metric:' + i,
          `<span style="color:${color}">${ico(k, 24)}</span><div><small>${key}</small><b class="${warn ? 'danger' : ''}">${v}</b></div>`,
          'metric',
        ),
      )
      .join('') +
    '</div>' +
    '<div class="options">' +
    button(
      'personal',
      ico('wallet') + (s.personal.offer ? '<i class="signal"></i>' : ''),
      'iconBtn',
      false,
      '个人与家庭',
    ) +
    iconBtn('discipline', 'shield', '县纪委监委') +
    iconBtn('saves', 'save', '存档与读档') +
    iconBtn('settings', 'gear', '游戏设置') +
    '</div>'
}
function desk() {
  const s = state
  el('desk').innerHTML =
    section('tray', '本季案头', `<small class="count">${todo()} 件待办</small>`) +
    '<div class="cards">' +
    s.cards
      .map((c, i) => {
        const e = dossier[c.id],
          k =
            e.from.includes('镇') || e.from.includes('乡') ? 'town' : e.kind === '人物' ? 'mail' : 'doc'
        return button(
          'event:' + i,
          `<div class="source">${ico(k, 16)}${e.from}${c.done ? chip(c.delegated ? '已交办' : '已办结', 'green') : chip(['紧急', '重要', e.kind === '人物' ? '民生' : '一般'][i], ['red', 'gold', 'green'][i])}</div>
 <h3>${e.title}${ico(c.done ? 'check' : 'next', 17)}</h3><p>${c.done ? c.done : e.story}</p>`,
          'case ' + (c.done ? 'done' : ''),
        )
      })
      .join('') +
    '</div>' +
    visitList() +
    `<div class="guide">${button('help', ico('book', 19) + '履职指南' + ico('next', 15), 'guideTitle')}
 <p>${s.end ? '任期已结束。翻开县治日志，回顾这几年的决定。' : s.q ? advice() : ['书记，先看看案头，谁在等你的答复？', '点开顶栏的库款，查看财政账本。', '从右侧认识四套班子，了解各自的职责。', '回到案头，亲自处理或交办一件事。', '别忘了春季县两会。准备好后，推进季度。'][guide]}</p>
 ${!s.q ? '<div class="steps">' + range(5, (i) => '<i class="' + (i <= guide ? 'on' : '') + '"></i>').join('') + button('skip', '跳过引导', 'skip') + '</div>' : button('goals', '查看任期目标 ' + ico('arrow', 16), 'skip')} </div>`
  if (guide === 5 && !s.q)
    el('desk').lastElementChild.innerHTML = button(
      'help',
      ico('book') + '履职指南' + ico('next', 15),
      'guideTitle',
    )
}
function advice() {
  const s = state,
    b = s.units.findIndex((u) => u.suspended || u.risk >= 60)
  if (s.personal.offer) return '有人托人递话，去“个人与家庭”看看。'
  if (s.personal.risk >= 60) return '个人廉政风险偏高，去县纪委监委说明情况。'
  if (s.migration.q >= 0 && s.migration.total < -30) return '人口净流出，优先稳住就业与公共服务。'
  return b >= 0
    ? bureaus[b][0] + '风险较高，建议到部门页进行专项审计。'
    : s.cash < 14000
      ? '库款偏紧，注意留足偿债和运转资金。'
      : s.safe < 48
        ? '安全指数偏低，优先排查隐患，留意汛期。'
        : annualDue(s)
          ? '春季请召开县两会，审议预算与民生实事。'
          : s.clean < 65
            ? '廉政已接近考核底线，可向人大报告或开展审计。'
            : '重点项目需要政府提报、常委会研究和人大审议，记得留出 2 个行动点。'
}
function pinText(i) {
  const s = state,
    t = s.towns[i]
  return [
    '',
    +(t.pop / 10000).toFixed(2) + ' 万人',
    t.self + '%',
    t.risk + ' 点',
    t.mood + ' 分',
    s.projects.filter((p) => schemes[p.id][1] === i && p.left).length + ' 项',
    atlas[i][3],
    s.local.sites[i].progress + '%',
    signed(s.migration.towns[i]?.move || 0) + '人',
  ][layer]
}
function mapView() {
  el('world').className = 'season' + (now() % 4)
  el('pins').innerHTML = atlas
    .map(
      (
        [name, , , , , x, y],
        i,
      ) => `<div style="left:${x}%;top:${y}%" class="marker ${!i ? 'capital' : ''} ${town === i && tab === 'town' ? 'chosen' : ''}">
 ${button('town:' + i, (!i ? ico('building', 20) : '') + name + (layer ? '<small>' + pinText(i) + '</small>' : ''), 'pin')}<i></i></div>`,
    )
    .join('')
  el('tools').innerHTML =
    button('layers', ico('layers', 19) + layers[layer] + ico('down', 15), 'float layer') +
    `<div class="weather float">${ico(['sun', 'drop', 'cloud', 'snow'][now() % 4], 17)}${weather[now() % 4]}</div>` +
    '<div class="zoom float">' +
    iconBtn('zoomIn', 'plus', '放大') +
    iconBtn('zoomOut', 'minus', '缩小') +
    iconBtn('resetMap', 'focus', '全图') +
    '</div>' +
    button(
      'countyPlan',
      ico('flag', 18) +
        '全县部署 <span>' +
        priorities[state.local.focus][0] +
        '</span>' +
        ico('next', 15),
      'float direction',
    ) +
    button('grid', ico('grid', 19) + '县城核心区' + ico('next', 16), 'float enter')
  transformMap()
}
Object.assign(paths, {
  drop: 'M12 2Q5 11 5 15a7 7 0 0 0 14 0q0-4-7-13',
  cloud: 'M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8Z',
  snow: 'M12 2v20M3 7l18 10M3 17 21 7M8 4l4 4 4-4M8 20l4-4 4 4',
})
function transformMap() {
  const m = el('map'),
    x = (m.clientWidth * (scaleMap - 1)) / 2,
    y = (m.clientHeight * (scaleMap - 1)) / 2
  m.style.touchAction = scaleMap > 1 ? 'none' : 'pan-y'
  dx = clamp(dx, -x, x)
  dy = clamp(dy, -y, y)
  el('world').style.transform = `translate(${dx}px,${dy}px) scale(${scaleMap})`
  el('world').style.setProperty('--inv', 1 / scaleMap)
}
const navRow = (cmd, label, value = '', k = '') =>
  button(
    cmd,
    (k ? ico(k, 18) : '') + `<span>${label}</span><b>${value}</b>` + ico('next', 15),
    'navrow',
  )
function overview() {
  const s = state
  return `<div class="landscape">${hills}<h1>溪桥县</h1><small>江州市 · 下辖 8 个乡镇</small></div>
 <div class="stats">
 ${navRow('families', '常住人口', +(population(s) / 10000).toFixed(2) + ' 万人', 'people')}
 ${navRow('migration', '人口流动', signed(s.migration.total || 0) + ' 人', 'people')}
 ${navRow('firms', '地区生产总值', s.gdp + ' 亿', 'trend')}
 ${navRow('economy', '人均收入', fmt(s.income) + ' 元', 'wallet')}
 ${navRow('finance', '财政与融资', '税率 ' + s.finance.taxRate + '% · 债务率 ' + ratio(s) + '%', 'bank')}
 ${navRow('coop', '班子协同', s.co + ' / 100', 'link')}
 ${navRow('countyPlan', '乡镇工程', '已竣工 ' + sum(s.local.totals) + ' 项', 'town')}
 </div>${section('bank', '四套班子')}
 <div class="bodies">${bodies.map(([title, sub, k, color, cmd], i) => button(cmd, `<span class="crest ${color}">${ico(k, 20)}</span><div><b>${title}</b><small>${sub}</small></div><span class="role">${[esc(s.name), '顾明', '周正平', '郑怀远'][i]}</span>${ico('next', 15)}`, 'bodyRow')).join('')}</div>
 ${button('goals', ico('target', 19) + '任期目标 <b>' + targets(s) + ' / 6</b>' + ico('next', 15), 'goalBtn')}<div class="quickLinks">${button('personal', '个人与家庭') + button('discipline', '纪检监察')}</div>`
}
function townDetails() {
  const i = town,
    [label, , head, type, problem, , , u] = atlas[i],
    t = state.towns[i],
    headName = t.head || head
  return (
    button('tab:towns', '‹ 全部乡镇', 'back') +
    `<h1>${label}</h1><p>党委书记 · ${headName}　${chip(type, 'green')}</p>
 ${workTile(i)}
 ${card(row('常住人口', fmt(t.pop) + ' 人') + row('财政自给率', t.self + '%') + row('存量债务', fmt(t.debt) + ' 万') + row('群众满意度', t.mood) + row('执行力', t.skill) + row('风险指数', t.risk) + row('信访待办', t.petitions + ' 件'))}
 <h3>班子成员</h3>
 ${t.team.map((m) => row(m.role + ' · ' + esc(m.name), m.skill + ' / ' + m.integrity)).join('')}
 ${button('team:' + packTeam('town', i), '考察与任免班子成员', 'wide outline')}
 <h3>属地难题</h3><p>${problem}。由${bureaus[u][0]}牵头协调。</p>${state.projects
   .filter((p) => schemes[p.id][1] === i)
   .map((p) => row(schemes[p.id][0], p.left ? '余 ' + p.left + ' 季' : '已完工'))
   .join('')}
 ${!i ? button('grid', '进入县城核心区', 'primary wide') : ''}
 ${button('confirm:visit:' + i, '下访包联 · 1 行动点', 'wide outline') + button('confirm:town:' + i, '交办专项 · 650 万', 'wide outline') + button('unit:' + u, '查看' + bureaus[u][0], 'wide outline')}`
  )
}
function inspector() {
  const s = state
  const body =
    tab === 'overview'
      ? overview()
      : tab === 'town'
        ? townDetails()
        : tab === 'towns'
          ? navRow('countyPlan', '全县部署', priorities[s.local.focus][0], 'flag') +
            atlas
              .map(([name], i) =>
                navRow('town:' + i, name, '工程 ' + s.local.sites[i].progress + '%', 'pin'),
              )
              .join('')
          : tab === 'cadres'
            ? '<h3>县级部门</h3>' +
              bureaus
                .map(([name], i) =>
                  navRow(
                    'team:' + packTeam('unit', i),
                    name,
                    s.units[i].head + ' · 班子 4 人',
                    'building',
                  ),
                )
                .join('') +
              '<h3>乡镇</h3>' +
              atlas
                .map(([name], i) =>
                  navRow(
                    'team:' + packTeam('town', i),
                    name,
                    (s.towns[i].head || atlas[i][2]) + ' · 班子 4 人',
                    'town',
                  ),
                )
                .join('')
            : bureaus
                .map(([name], i) =>
                  navRow(
                    'unit:' + i,
                    name,
                    s.units[i].suspended
                      ? '停职'
                      : s.units[i].risk >= 55
                        ? '风险 ' + s.units[i].risk
                        : s.units[i].head,
                    'building',
                  ),
                )
                .join('')
  el('inspector').innerHTML =
    '<div class="tabs">' +
    [
      ['overview', '县情'],
      ['towns', '乡镇'],
      ['units', '部门'],
      ['cadres', '干部'],
    ]
      .map(([v, l]) =>
        button('tab:' + v, l, tab === v || (tab === 'town' && v === 'towns') ? 'active' : ''),
      )
      .join('') +
    '</div><div class="detail">' +
    body +
    '</div>'
}
function footer() {
  const s = state
  const points = (k, label, n, max) =>
    `<div class="points">${ico(k, 17)}${label}<span>${range(max, (i) => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('')}</span><b>${n}/${max}</b></div>`
  el('bottom').innerHTML =
    `<div class="resources">${points('bolt', '行动点', s.ap, ACTIONS) + points('send', '交办', s.orders, ORDERS)}</div>
 <nav>${[
   ['party', 'bank', '县委常委会'],
   ['annual', 'flag', '县两会'],
   ['projects', 'folder', '政策项目'],
   ['logs', 'book', '县治日志'],
 ]
   .map(([go, k, text]) =>
     button(go, ico(k, 21) + text + (go === 'annual' && annualDue(s) ? '<i class="signal"></i>' : '')),
   )
   .join('')}</nav>` +
    button(s.end ? 'end' : 'next', (s.end ? '任期总结' : '推进季度') + ico('fast', 21), 'advance')
}
function render() {
  header()
  desk()
  mapView()
  inspector()
  footer()
}
