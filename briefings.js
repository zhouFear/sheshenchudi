function visitList() {
  const s = state,
    visits = s.local.visits
  if (!visits.length) return ''
  return (
    '<section class="visits">' +
    section(
      'chat',
      '负责人述职',
      '<small class="count">' + visits.filter((r) => r.choice === null).length + ' 件待阅</small>',
    ) +
    visits
      .map((r, i) => {
        const info = briefInfo(s, r),
          done = r.choice !== null
        return button(
          'brief:' + i,
          `<span class="crest ${r.unit < 0 ? 'teal' : 'blue'}">${ico(done ? 'check' : r.unit < 0 ? 'town' : 'building', 18)}</span>
  <span class="visitor"><b>${briefSource(r)} · ${esc(presenter(s, r))}</b><small>${done ? '已批 · ' + esc(r.decision) : info.title}</small></span>${ico('next', 15)}`,
          'visitRow' + (done ? ' resolved' : ''),
        )
      })
      .join('') +
    '</section>'
  )
}
const workBar = (p) =>
  `<span class="workBar" role="progressbar" aria-valuenow="${p.progress}" aria-label="工程进度"><i style="width:${p.progress}%"></i></span>`
function workTile(i, estimate) {
  const t = state.towns[i],
    p = state.local.sites[i]
  return button(
    'site:' + i,
    `<div><b>${atlas[i][0]}</b> ${chip(workStage(p.progress), p.progress >= 85 ? 'gold' : 'green')} <strong>${p.progress}%</strong></div>
 <span>${workName(i, p)}</span>${workBar(p)}<small>${esc(t.head)} · ${priorities[p.type][0]}${estimate ? '　季末预计 ' + estimate.progress + '%' : p.last ? '　上季 +' + p.last + '%' : ''}</small>`,
    'workTile',
  )
}
function localHonors(s, final = false) {
  const totals = s.local.totals.slice(1)
  const goals = [
    [
      '城乡并进',
      '四类工程各验收 9 项',
      Math.min(...totals),
      9,
      '八乡镇各验收 4 项',
      s.local.sites.every((p) => p.finished.length >= 4),
    ],
    ['产业兴县', '产业项目', totals[0], 20, '人均收入达 5 万元', s.income >= 50000],
    ['民生优先', '公共服务', totals[1], 20, '民心达 90', s.heart >= 90],
    ['绿水青山', '生态修复', totals[2], 20, '生态达 95', s.eco >= 95],
    ['平安溪桥', '安全韧性', totals[3], 20, '安全达 95', s.safe >= 95],
  ]
  const rows = goals.map(([name, label, value, target, condition, ok], i) => {
    const earned = value >= target && ok
    return row(
      name + ' · ' + (i ? label + ' ' + value + '/' + target : label + '（最低 ' + value + '）'),
      condition + (earned ? ' · 已达成' : ok ? ' ✓' : ''),
    )
  })
  const count = goals.filter(([, , v, t, , ok]) => v >= t && ok).length
  const summary = '施政成就 · ' + count + ' / 5'
  const text = para('按任期结束时的工程验收数和县情评定，不影响通关。') + rows.join('')
  return final
    ? card('<h3>' + summary + '</h3>' + text)
    : '<details><summary>' + summary + '</summary>' + text + '</details>'
}
function localBoard() {
  const s = state,
    L = s.local
  const trial = copy(s)
  if (!s.end) advance(trial)
  const forecastSites = s.end ? null : trial.logs[0].local.sites
  const previous = s.logs[0]?.local?.sites.filter((p) => p.progress === 100) || []
  show(
    'countyPlan',
    '全县部署',
    `<div class="planHeader"><div>${ico('flag')}<b>${priorities[L.focus][0]}</b></div>${button('priorities', '调整方向 ' + ico('next', 15), 'outline', L.changed || !!s.end)}</div>` +
      para(
        priorities[L.focus][1] +
          ' 各乡镇自筹经费，验收后自行接续新项目。' +
          (L.changed ? '本季已调整，下季可再改。' : '每季可免费调整一次。'),
      ) +
      `<div class="boardTotals"><b>${L.sites.length} 个乡镇</b><span>累计验收 ${sum(L.totals)} 项</span><span>本季述职 ${L.visits.length} 件</span></div>
 <div class="workTiles">${L.sites.map((_, i) => workTile(i, forecastSites?.[i])).join('')}</div>` +
      (previous.length
        ? para((s.end ? '末季' : '上季') + '竣工 · ' + previous.map((p) => esc(p.title)).join('、'))
        : '') +
      localHonors(s) +
      navRow('projects', '县级重点项目与政策', '查看', 'folder'),
    true,
  )
}
function directionPanel() {
  const L = state.local
  show(
    'priorities',
    '调整发展方向',
    para(
      '部署从本季生效，持续到下次调整。专项方向的同类项目每季多推进 10 个百分点，其他项目少推进 2 个百分点。下一轮优先立项，连续两项不会同类。',
    ) +
      priorities
        .map(([name, text], i) =>
          action(
            'do:direction:' + i,
            name + (L.focus === i ? ' · 当前方向' : ''),
            text,
            L.focus === i || L.changed || !!state.end,
          ),
        )
        .join('') +
      button('countyPlan', '返回全县部署', 'outline wide'),
  )
}
function sitePanel(i) {
  const s = state,
    p = s.local.sites[i],
    t = s.towns[i],
    u = localPlans[i][p.type - 1][1]
  const history = p.finished
    .slice()
    .reverse()
    .map((f) => row(dates(f.q), workName(i, f)))
    .join('')
  show(
    'site',
    atlas[i][0] + ' · 自筹项目',
    button('countyPlan', '‹ 全县部署', 'back') +
      card(
        '<h3>' +
          workName(i, p) +
          '</h3>' +
          row(workStage(p.progress) + ' · ' + dates(p.started) + '立项', p.progress + '%') +
          workBar(p) +
          row('主责', esc(t.head) + ' · ' + bureaus[u][0]) +
          row('乡镇 / 部门执行力', t.skill + ' / ' + s.units[u].skill) +
          row('县级部署', priorities[s.local.focus][0]) +
          para('上季推进 ' + p.last + ' 个百分点。' + esc(p.note)),
      ) +
      para(
        '验收后 ' +
          effectText(workEffects(p.type)) +
          '。' +
          (p.type === 2 ? '相应公共服务容量 +2。' : '') +
          '从验收当季起，连续四季提升人口吸引力。',
      ) +
      s.local.visits
        .map((r, j) =>
          r.town === i
            ? action(
                'brief:' + j,
                briefSource(r) + ' · ' + esc(presenter(s, r)) + '述职',
                r.decision ? esc(r.decision) : briefInfo(s, r).title,
              )
            : '',
        )
        .join('') +
      action(
        'confirm:town:' + i,
        '交办属地专项',
        '1 次交办、650 万，额外推进 5 个百分点并协调属地难题。',
        s.worked.includes('t' + i) || !s.orders || s.cash < 650 || !!s.end,
      ) +
      navRow('team:' + (100 + i), '乡镇班子', esc(t.head), 'people') +
      navRow('unit:' + u, '协作部门', bureaus[u][0], 'building') +
      (history ? '<h3>验收记录</h3>' + history : ''),
  )
}
function briefPanel(i) {
  const s = state,
    r = s.local.visits[i],
    p = s.local.sites[r.town],
    org = r.unit < 0 ? s.towns[r.town] : s.units[r.unit]
  const info = briefInfo(s, r),
    t = s.towns[r.town],
    head = org.team[org.suspended ? 1 : 0]
  const context =
    r.unit < 0
      ? '本地群众满意度 ' + t.mood + '，还有 ' + t.petitions + ' 件信访待办。'
      : '局里本季预算 ' + fmt(org.budget) + ' 万，风险指数 ' + org.risk + '。'
  const decision = r.choice !== null
  show(
    'brief',
    info.title,
    chip(briefSource(r) + ' · ' + esc(presenter(s, r)), 'green') +
      '　' +
      (decision ? '批示已记录' : esc(head.role) + ' · ' + esc(head.style)) +
      '<p class="story">“书记，' +
      context +
      atlas[r.town][0] +
      '的' +
      workName(r.town, p) +
      '目前进度是 ' +
      (s.end ? p.progress - p.last : p.progress) +
      '%。' +
      info.story +
      '”</p>' +
      (decision
        ? card(row('办理意见', esc(r.decision)) + row('本季进度修正', signed(r.boost) + ' 个百分点'))
        : info.options
            .map((o, k) => {
              const err = permit(s, o.ap, o.orders, -(o.d.cash || 0))
              const trial = copy(s)
              if (!err) {
                act(trial, 'respond', i, k)
                advance(trial)
              }
              const estimate = err
                ? ''
                : '，预计季末进度 ' + trial.logs[0].local.sites[r.town].progress + '%'
              const cost = [
                '亲自协调 · 1 行动点 / ' + r.cost + ' 万',
                '交办 · 1 次额度',
                '属地自办 · 不占额度',
              ][k]
              return action(
                'do:respond:' + i + ':' + k,
                o.title,
                cost +
                  '　进度 ' +
                  signed(o.boost) +
                  ' 个百分点' +
                  estimate +
                  '，' +
                  briefSource(r) +
                  '风险 ' +
                  signed(o.risk) +
                  (o.mood ? '，当地满意度 +' + o.mood : '') +
                  (err ? '（' + err + '）' : ''),
                !!err,
              )
            })
            .join('') + para('按当前决定试算，工程进度最高为 100%。未批示的述职按第三项执行。')) +
      navRow('site:' + r.town, '查看属地项目', atlas[r.town][0], 'town') +
      navRow('team:' + (r.unit < 0 ? 100 + r.town : r.unit), '查看班子', briefSource(r), 'people'),
  )
}
function localReport(l) {
  if (!l.local) return ''
  const L = l.local,
    finished = L.sites.filter((p) => p.progress === 100)
  return card(
    row('全县部署 · ' + priorities[L.focus][0], '人口 ' + signed(l.movement) + ' 人') +
      row('乡镇自筹工程', finished.length + ' 项竣工 · ' + (8 - finished.length) + ' 项在建') +
      (finished.length ? para(finished.map((p) => esc(p.title)).join('、')) : '') +
      '<details><summary>述职批示与各乡镇进度</summary>' +
      L.visits
        .map((r) =>
          row(briefSource(r) + ' · ' + esc(r.speaker), esc(r.decision) + ' ' + signed(r.boost) + '%'),
        )
        .join('') +
      L.sites
        .map((p, i) =>
          row(atlas[i][0] + ' · ' + esc(p.title), '+' + p.last + '% → ' + p.progress + '%'),
        )
        .join('') +
      '</details>',
  )
}
