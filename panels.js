const panel = el('sheet')
const para = (v) => '<p>' + v + '</p>'
const action = (cmd, label, desc = '', disabled = false) =>
  button(
    cmd,
    '<span><b>' +
      label +
      '</b>' +
      (desc ? '<small>' + desc + '</small>' : '') +
      '</span>' +
      ico('next', 17),
    'choice',
    disabled,
  )
const primary = (cmd, label, disabled = false) => button(cmd, label, 'primary wide', disabled)
function show(id, title, html, wide = false) {
  view = id
  el('page').innerHTML =
    `<div class="sheetHead"><h2 id="sheetTitle">${title}</h2>${iconBtn('close', 'close', '关闭')}</div><div class="paper">${html}</div>`
  panel.className = wide ? 'large' : ''
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  panel.querySelector('button').focus({ preventScroll: true })
}
function closeSheet() {
  panel.close()
  view = ''
}
function showEvent(i) {
  const s = state,
    c = s.cards[i],
    e = dossier[c.id]
  if (!s.q && guide === 0) {
    guide++
    desk()
  }
  const intro =
    chip(e.from, 'green') +
    '　' +
    atlas[e.town][0] +
    ' · ' +
    bureaus[e.unit][0] +
    (c.origin
      ? para('上季处理　' + esc(c.origin)) +
        card(consequence(c).text + ' · ' + effectText(consequence(c).d))
      : '') +
    '<p class="story">' +
    e.story +
    '</p>' +
    (e.kind === '时代' ? para('当代背景 · 本作情节虚构，仅用于游戏推演。') : '')
  const d = e.options[1][1]
  show(
    'event:' + i,
    e.title,
    intro +
      (c.done
        ? card('本季已' + (c.delegated ? '交办，季末反馈' : '亲办') + ' · ' + esc(c.done))
        : s.end
          ? ''
          : `<h3>亲自处理 · 1 行动点</h3>
 ${e.options.map(([text, eff], j) => action('do:answer:' + i + ':' + j, text, effectText(eff), !!permit(s, 1, 0, -(eff.cash || 0)))).join('')}
 <h3>交办 · 1 次额度</h3>${action('do:assign:' + i, '委托' + esc(s.units[e.unit].head) + ' · ' + e.options[1][0], (d.cash ? '先支出 ' + -d.cash + ' 万。' : '') + '预计办结率约 ' + Math.round(assignment(s, c) / 5) * 5 + '%，办结后 ' + effectText({ ...d, cash: 0 }) + '。延误则协同 −2、民心 −1。', !!permit(s, 0, 1, -(d.cash || 0)))}
 <p class="warn">季末未处理　${effectText(e.miss)}</p>${button('close', '暂不处理', 'outline wide')}`),
  )
}
function familyList(s) {
  return s.families
    .map((f, i) => {
      const [name, job, wish] = households[i].split(' ')
      return `<details><summary>${name} · ${job}　${atlas[f.town][0]}</summary>${row('家庭人口', f.people + ' 人') + row('人均年收入', fmt(f.income) + ' 元') + row('关注 · ' + wish, '满意度 ' + f.mood)}${para(f.memory.slice(-3).map(esc).join('<br>') || '本季暂无走访记录。')}</details>`
    })
    .join('')
}
function ledger(l) {
  return l
    ? card(
        row('期初库款', fmt(l.opening) + ' 万') +
          l.ledger.map(([label, v]) => row(esc(label), signed(v) + ' 万')).join('') +
          row('期末库款', fmt(l.closing) + ' 万'),
      )
    : para('首季结束后生成完整收支流水。')
}
function changes(entries) {
  return entries
    .map((e) => `<div class="record">${esc(e.reason)}<small>${effectText(e.d)}</small></div>`)
    .join('')
}
function economyPanel(k) {
  const s = state
  if (!s.q && guide === 1) {
    guide = 2
    desk()
  }
  const keys = ['cash', 'debt', 'heart', 'eco', 'clean', 'trust']
  const intro = [
    '每季税收按年预算收入的四分之一计入，另有转移支付与基金。保障民生、工资、运转，支出还包括部门预算与债务本息。低于 5000 万元将触发支付危机。',
    '债务率 = 债务余额 ÷ 综合财力。超过 100% 预警，超过 150% 结束任期。每季偿还存量本金 4000 万元并支付 0.8% 利息。',
    '服务缺口、就业收入、生态、廉政和协同共同影响民心。关注案头的信访与逾期回访。低于 20 会结束任期。',
    '工业用地、采矿和库存损耗增加环境压力。河道巡护、污染治理和湿地项目可以修复生态。低于 15 会结束任期。',
    '专项审计与采购公开可改善廉政。部门风险达到 75 会触发案件，未结案会继续扣分。廉政低于 25 或期末低于 60 均无法通过。',
    '上级评价受到任务、债务、安全和协同影响。年度预算缺席、议题搁置或压力过高会影响履职评价。',
  ]
  const key = keys[k]
  const source = [...(s.end ? [] : s.entries), ...(s.logs[0]?.entries || [])].filter((e) => e.d[key])
  const finance = k < 2
  show(
    'metric:' + k,
    indicators[key] + ' · 县情账本',
    para(intro[k]) +
      (finance
        ? card(
            row('可用库款', fmt(s.cash) + ' 万') +
              row('债务余额', fmt(s.debt) + ' 万') +
              row('综合财力', fmt(s.tax + 254000) + ' 万') +
              row('债务率', ratio(s) + '%') +
              row('周转债到期季', s.loans.map(dates).join('、') || '无'),
          ) +
          action(
            'confirm:borrow',
            '新增周转债 · 1 行动点',
            '借入 1.5 亿，四季到期，上级评价 −2。债务率 <120%，限三笔。',
            s.financed || s.loans.length >= 3 || ratio(s) >= 120,
          ) +
          action(
            'confirm:repay',
            '提前还债 · 1 行动点',
            '库款与存量债务各减少 1.5 亿，上级评价 +2。',
            s.financed || s.cash < 15000,
          )
        : '') +
      '<h3>本季与上季变动</h3>' +
      (changes(source) || para('暂无变化。')) +
      (finance ? '<h3>上季资金流水 · 万元</h3>' + ledger(s.logs[0]) : '') +
      navRow('economy', '公共服务与经济运行', '查看', 'trend') +
      navRow('finance', '财政与融资', '税率 ' + s.finance.taxRate + '% · 债务率 ' + ratio(s) + '%', 'bank') +
      navRow(
        'migration',
        '人口流动',
        (s.migration.total > 0 ? '+' : '') + (s.migration.total || 0) + ' 人',
        'people',
      ),
  )
}
function governmentPage(id) {
  const s = state,
    m = s.meeting,
    p = agenda(m),
    personnel = m?.unit !== undefined
  if (!s.q && guide === 2) {
    guide++
    desk()
  }
  const phase = m
    ? { '-1': '暂缓', 1: '待常委会研究', 2: '待人大审议', 3: '待政府实施', 4: '已启动' }[m.stage]
    : '未提报'
  const headline = personnel
    ? card(
        row(p[0], phase) +
          para('组织部考察 → 常委会研究 → 县长提请 → 人大任命。部门风险由新任负责人接续整改。'),
      )
    : m
      ? card(
          row(p[0], phase) +
            row(atlas[p[1]][0] + ' · ' + bureaus[p[2]][0], fmt(p[3]) + ' 万 / ' + p[4] + ' 季') +
            para('验收后　' + effectText(p[5])),
        )
      : ''
  const path = personnel
    ? ''
    : para('政府提报 → 常委会研究 → 人大审议 → 政府实施。重大项目合计需 2 个行动点，请在本季完成程序。')
  const follow = () =>
    m?.stage === 2
      ? primary('npc', '转县人大常委会审议')
      : m?.stage === 3
        ? primary('gov', '交县政府组织实施')
        : m?.stage === 4
          ? personnel
            ? primary('unit:' + m.unit, '查看任命结果')
            : primary('projects', '查看在建项目')
          : m?.stage === -1
            ? para('本季暂缓，下季可重新提报。')
            : primary('party', '进入常委会讨论')
  if (id === 'gov')
    return show(
      id,
      '县政府常务会',
      para('顾明 · 县长　负责提出方案、执行预算和项目验收。') +
        path +
        headline +
        (m
          ? m.stage === 3
            ? primary('do:launch', '组织实施 · 1 行动点 / ' + p[3] + ' 万', !s.ap)
            : follow()
          : schemes
              .map(([name, t, u, cost, time, d], i) =>
                action(
                  'do:file:' + i,
                  name + ' · ' + atlas[t][0],
                  bureaus[u][0] + ' · ' + cost + ' 万 / ' + time + ' 季 · ' + effectText(d),
                  s.projects.some((x) => x.id === i && !x.annual),
                ),
              )
              .join('')),
    )
  if (id === 'party') {
    const votes = m && (m.votes || opinions(s))
    return show(
      id,
      '县委常委会',
      path +
        headline +
        (!m
          ? primary('gov', '请县政府提出本季议题') +
            para('本季可研究一项重点工程。书记末位表态，含书记至少五票赞成且反对少于三票，方可通过。') +
            members.map(([n, r, f]) => row(r + ' · ' + n, f)).join('')
          : (m.stage === 1
              ? action(
                  'do:brief',
                  '会前沟通 · 1 次交办',
                  '韩梅协调，协同 +2，争取保留和反对意见。',
                  s.briefed || !s.orders,
                ) +
                action('cppcc', '听取政协调研意见', '改善共识，大额项目须提供调研材料。', s.consulted)
              : '') +
            votes
              .map((v) =>
                row(
                  v.name + ' · ' + v.focus,
                  chip(v.view, v.view === '赞成' ? 'green' : v.view === '保留' ? 'gold' : 'red'),
                ),
              )
              .join('') +
            (m.stage === 1
              ? para('含书记至少五票赞成、少于三票反对方可通过。通过协同 +2，否则暂缓，协同 −2。') +
                primary('do:vote', '末位表态，支持议案 · 1 行动点', !s.ap)
              : follow())),
    )
  }
  if (id === 'npc')
    return show(
      id,
      '县人大常委会',
      para('周正平 · 主任　审查预算、听取专项报告，监督项目实施。') +
        headline +
        (m?.stage === 2
          ? personnel
            ? primary('do:appoint', '县长提请人大任命 · ' + candidate(m.unit, m.pick).head)
            : reviewProblem(s)
              ? para('暂缓审议 · ' + reviewProblem(s)) + action('cppcc', '补充调研材料')
              : primary('do:review', '提交预算审议 · 廉政 +1')
          : m
            ? follow()
            : para('本季暂无待审工程。')) +
        action(
          'do:hearing',
          '专题询问 · 报告预算执行',
          '1 行动点 · 廉政 +2，上级评价 +2',
          s.hearing || !s.ap,
        ) +
        action('annual', '县两会 · 年度预算与票决') +
        ledger(s.logs[0]),
    )
  const weakness = prospects(s).sort((a, b) => b.gap - a.gap)[0]
  show(
    id,
    '县政协协商',
    para('郑怀远 · 主席　听取社情民意，协商形成提案。') +
      card(
        '<h3>委员调研 · ' +
          weakness.label +
          '服务</h3>' +
          para(
            '目前服务缺口为 ' +
              weakness.gap +
              ' 个单位。委员建议先听听边远村的声音，尤其要核对老人的出行和就医需求。',
          ),
      ) +
      action(
        'do:consult',
        '请委员入户调研 · 1 次交办',
        '民心 +1，协同 +2，改善常委会共识，补足大额工程的调研材料，增加养老议案票数。',
        s.consulted || !s.orders,
      ) +
      (s.consulted ? para('调研已完成，意见已送交人大和县委。') : '') +
      (m ? follow() : action('gov', '转政府常务会研究项目')) +
      action('families', '查看居民回访'),
  )
}
function annualPage() {
  const s = state
  const reports = s.annual
    .slice()
    .reverse()
    .map((a) =>
      card(
        row(dates(a.q), a.winner < 0 ? '临时预算' : schemes[a.winner][0] + '一期') +
          (a.votes
            ? para(
                '提名 ' +
                  schemes[a.pick][0] +
                  ' · 得票前三名<br>' +
                  a.votes
                    .slice(0, 3)
                    .map((v) => schemes[v.i][0] + ' ' + v.v + '票')
                    .join('，'),
              )
            : ''),
      ),
    )
    .join('')
  show(
    'annual',
    '县两会 · 年度民生实事',
    card(
      '<h3>政府工作报告</h3>' +
        para(
          '顾明报告，全县 ' +
            fmt(population(s)) +
            ' 人，生产总值 ' +
            s.gdp +
            ' 亿元。今年一般预算收入预计 ' +
            money(s.tax) +
            '，债务率 ' +
            ratio(s) +
            '%。',
        ),
    ) +
      (annualDue(s)
        ? para(
            '县政协征集了 12 项建议。请推荐一项，交代表票决。服务缺口与调研意见也影响票数。最高票项目开办一期，安排总预算的 40%，两季后验收，效果约减半。',
          ) +
          schemes
            .map(([name, t, u, cost, time, d], i) =>
              action(
                'pick:' + i,
                name + ' · ' + atlas[t][0],
                '一期 ' + Math.round(cost * 0.4) + ' 万 · ' + bureaus[u][0],
              ),
            )
            .join('')
        : para('每年春季召开一次。')) +
      reports,
  )
}
function unitPage(i) {
  const u = state.units[i],
    [name, , d] = bureaus[i]
  show(
    'unit:' + i,
    name,
    para(d) +
      state.local.visits
        .map((r, j) =>
          r.unit === i
            ? action('brief:' + j, '本季述职 · ' + esc(presenter(state, r)), briefInfo(state, r).title)
            : '',
        )
        .join('') +
      card(
        row('负责人', esc(u.head) + (u.suspended ? ' · 停职待查' : '')) +
          row('季度预算', u.budget + ' 万') +
          row('编制', u.staff + ' 人') +
          row('执行力', u.skill) +
          row('风险', u.risk + ' / 100'),
      ) +
      '<h3>班子成员</h3>' +
      u.team.map((m) => row(m.role + ' · ' + esc(m.name), m.skill + ' / ' + m.integrity)).join('') +
      button('team:' + packTeam('unit', i), '考察与任免班子成员', 'wide outline') +
      para('风险达到 75 时负责人停职，案件拖延将持续损害廉政和项目进度。') +
      action(
        'do:fund:' + i,
        '委托县长增拨业务费',
        '1 次交办 · 支出 800 万，下季起经费 +80 万 / 季，执行力 +5，风险 +3。',
        !state.orders || state.worked.includes('f' + i),
      ) +
      action(
        'do:audit:' + i,
        u.suspended ? '审计结案，安排代理负责人' : '启动专项审计',
        '1 行动点 · 360 万，风险 −40，廉政 +' + (u.suspended ? 6 : 3) + '，协同 −1。每季一次。',
        !state.ap || state.audited,
      ) +
      '<h3>组织部考察 · 负责人调整</h3>' +
      para(
        '占用本季议题。考察消耗 1 次交办，常委会研究消耗 1 行动点。现有风险保留，候选人经费替换前任的岗位增量。',
      ) +
      [0, 1]
        .map((j) => {
          const c = candidate(i, j)
          return action(
            'do:nominate:' + i + ':' + j,
            '考察' + c.head + ' · 执行力 ' + c.skill,
            c.focus + '，经费 +' + c.extra + ' 万 / 季。',
            !!state.meeting || !state.orders || u.suspended || u.head === c.head,
          )
        })
        .join(''),
  )
}
function projects() {
  const s = state
  show(
    'projects',
    '政策与项目',
    action(
      'countyPlan',
      '全县部署 · ' + priorities[s.local.focus][0],
      '查看八乡镇自筹项目和进度，调整全县发展方向。',
    ) +
      action('gov', '重点项目 · 政府常务会', '立项、审议与实施') +
      action('grid', '县城核心区', '调整用地、建设设施、查看消防覆盖') +
      '<h3>项目台账</h3>' +
      (s.projects
        .map((p) =>
          row(schemes[p.id][0] + (p.annual ? '一期' : ''), p.left ? '剩 ' + p.left + ' 季' : '已验收'),
        )
        .join('') || para('暂无项目。')) +
      '<h3>常设政策 · ' +
      s.policies.length +
      ' / 3</h3>' +
      para('每季可用 1 次交办启停一项，季末生效并持续扣费。') +
      measures
        .map(([name, cost, d], i) =>
          action(
            'do:policy:' + i,
            (s.policies.includes(i) ? '停用 · ' : '启用 · ') + name,
            cost + ' 万 / 季 · ' + effectText(d),
            s.polChanged || !s.orders,
          ),
        )
        .join(''),
  )
}
function goalPanel() {
  const s = state
  return (
    card(
      scoreGoals(s)
        .map(({ label, v, target, u, ok }, i) =>
          row(
            label + ' ' + (i === 4 ? '≤' : '≥') + fmt(target) + u,
            chip(fmt(v) + u, ok ? 'green' : 'gold'),
          ),
        )
        .join(''),
    ) +
    para(
      difficulties[s.diff] +
        '难度需达到 ' +
        [3, 4, 5][s.diff] +
        ' 项。同时廉政 ≥60、安全 ≥40、债务率 ≤120%、上级评价 ≥' +
        [40, 50, 60][s.diff] +
        '。',
    ) +
    card(
      row('安全指数', s.safe) +
        row('上级评价', s.trust) +
        row('履职压力', s.stress) +
        row('班子协同', s.co),
    ) +
    para(
      '廉政低于 25，民心或安全低于 20，生态低于 15，协同低于 12，债务率超过 150% 或库款低于 5000 万，均提前结束任期。',
    )
  )
}
function reportPanel(index) {
  const s = state,
    l = s.logs[index],
    y = s.years.find((y) => y.q === l.q + 1)
  show(
    'report',
    dates(l.q) + ' · 季报',
    localReport(l) +
      para(l.journal) +
      (y
        ? card(
            '<h3>年度考核 · 达标 ' +
              y.goals +
              ' / 6</h3>' +
              row('民心 / 协同 / 上级评价', [y.heart, y.co, y.trust].join(' / ')) +
              '<details><summary>乡镇与部门考核</summary>' +
              [...atlas, ...bureaus].map(([name], i) => row(name, y.grades[i] + ' 分')).join('') +
              '</details>',
          )
        : '') +
      (index === 0 ? para(s.end ? '本届任期结束 · ' + s.end : advice()) : '') +
      '<h3>本季决定与后果</h3>' +
      changes(l.entries) +
      '<details><summary>财政流水 · ' +
      signed(l.closing - l.opening) +
      ' 万</summary>' +
      ledger(l) +
      '</details>' +
      primary(s.end ? 'end' : 'close', s.end ? '查看任期总结' : '返回案头'),
  )
}
function forecast(s) {
  const future = copy(s)
  advance(future)
  // 两种交办情景只改变办结结果，不改变本季已确定的支出。
  const cases = [0, 100].map((chance) => {
    const draft = copy(s)
    draft.cards.forEach((c) => {
      if (c.delegated) c.chance = chance
    })
    advance(draft)
    return draft
  })
  const bounds = (k) => {
    const xs = cases.map((v) => v[k] - s[k])
    const low = Math.min(...xs),
      high = Math.max(...xs)
    return low === high ? signed(low) : signed(low) + ' 至 ' + signed(high)
  }
  return card(
    '<h3>季末推演</h3>' +
      row('预计结余', fmt(future.cash) + ' 万') +
      row('预计人口净流动', signed(future.migration.total) + ' 人') +
      row(
        '乡镇工程预计竣工',
        future.logs[0].local.sites.filter((p) => p.progress === 100).length + ' 项',
      ) +
      row('民心变化', bounds('heart')) +
      row('安全变化', bounds('safe')) +
      row('生态变化', bounds('eco')) +
      (cases.some((c) => c.end && c.q < 20)
        ? '<p class="warn">预警 · 本次推进可能提前结束任期。</p>'
        : '') +
      '<small>按当前决定试算，区间两端分别假定交办全部延误或全部办结。</small>',
  )
}
function general(id, i) {
  const s = state
  switch (id) {
    case 'brief':
      return briefPanel(i)
    case 'countyPlan':
      return localBoard()
    case 'priorities':
      return directionPanel()
    case 'site':
      return sitePanel(i)
    case 'event':
      return showEvent(i)
    case 'personal':
      return personalPage()
    case 'discipline':
      return disciplinePage()
    case 'migration':
      return migrationPage()
    case 'finance':
      return financePage()
    case 'investments':
      return investPage()
    case 'metric':
      return economyPanel(i)
    case 'annual':
      return annualPage()
    case 'pick': {
      const votes = ballot(s, i),
        w = votes[0].i,
        p = schemes[w]
      return show(
        id,
        '县人大代表票决',
        para('你推荐了' + schemes[i][0] + '，代表票决结果如下。') +
          votes
            .slice(0, 3)
            .map((v) => row(schemes[v.i][0], v.v + ' 票'))
            .join('') +
          para(
            '首位项目将安排一期经费 ' +
              p[3] * 0.4 +
              ' 万，协同 +2，验收后 ' +
              effectText(
                Object.fromEntries(Object.entries(p[5]).map(([k, v]) => [k, Math.round(v / 2)])),
              ),
          ) +
          primary('do:annual:' + i, '通过预算 · ' + p[0] + '一期', s.cash < p[3] * 0.4) +
          button('annual', '返回候选清单', 'wide outline'),
      )
    }
    case 'party':
    case 'gov':
    case 'npc':
    case 'cppcc':
      return governmentPage(id)
    case 'projects':
      return projects()
    case 'unit':
      return unitPage(i)
    case 'coop':
      return show(
        id,
        '四套班子 · 协同 ' + s.co,
        para(
          '会前沟通、征询委员、推进议案可增加协同。协同影响交办成功率和工程工期，低于 12 将结束任期。',
        ) + bodies.map(([title, sub, k, , cmd]) => navRow(cmd, title, sub, k)).join(''),
      )
    case 'families':
      return show(id, '居民走访 · 20 户', familyList(s))
    case 'firms':
      return show(
        id,
        '企业名录 · 40 家',
        para('样本企业的用工、订单、供水与运力决定产量。亏损会缩减用工。') +
          s.firms
            .map(
              (b, j) =>
                `<details><summary>${atlas[b.town][0]} · ${['禾丰', '春华', '远山', '万家', '明川'][j % 5]}${sectors[j % 5]}</summary>${row('产能 / 职工', b.capacity + ' 批 / ' + b.staff + ' 人') + row('利润 / 税金', b.profit + ' 万 / ' + b.tax + ' 万') + row('排放强度', b.pollution)}</details>`,
            )
            .join(''),
      )
    case 'economy':
      return show(
        id,
        '经济与公共服务',
        card(
          row('生产总值', s.gdp + ' 亿元') +
            row('年预算收入', money(s.tax)) +
            row('居民人均年收入', fmt(s.income) + ' 元'),
        ) +
          '<h3>公共服务 · 供给 / 需求</h3>' +
          prospects(s)
            .map((p) =>
              row(
                p.label + '　' + p.cap + ' / ' + p.need,
                p.gap ? chip('缺 ' + p.gap, 'gold') : '充足',
              ),
            )
            .join('') +
          para('容量以开局平均需求为 100。增加设施、完善项目、提升主管部门执行力可以补足缺口。') +
          navRow('firms', '样本企业', '40 家') +
          navRow('families', '家庭回访', '20 户') +
          navRow('projects', '政策项目'),
      )
    case 'goals':
      return show(
        id,
        '五年任期 · 2026—2030',
        goalPanel() +
          action(
            'do:rest',
            '抽空陪伴家人',
            '1 行动点 · 压力 −18。压力超过 80 会影响上级评价。',
            !s.ap || s.worked.includes('rest'),
          ),
      )
    case 'logs':
      return show(
        id,
        '县治日志',
        (s.end ? '' : changes(s.entries)) +
          (s.logs
            .map((l, j) =>
              action(
                'report:' + j,
                dates(l.q) + ' · ' + signed(l.closing - l.opening) + ' 万',
                l.journal.slice(0, 48) + '…',
              ),
            )
            .join('') || para('推进首季后，这里将按时间保存季报与年度考核。')),
      )
    case 'report':
      return reportPanel(i)
    case 'layers':
      return show(
        id,
        '切换地图图层',
        layers
          .map((t, j) => button('layer:' + j, t + (j === layer ? ' ✓' : ''), 'outline wide'))
          .join(''),
      )
    case 'next':
      return show(
        id,
        '推进季度 · ' + dates(s.q),
        para('剩余 ' + s.ap + ' 个行动点、' + s.orders + ' 次交办，下一季重置。') +
          (annualDue(s)
            ? action('annual', '春季县两会尚未召开', '跳过将执行临时预算，协同 −5，上级评价 −4。')
            : '') +
          s.cards
            .map((c, j) =>
              c.done
                ? row(dossier[c.id].title, c.delegated ? '已交办' : '已亲办')
                : action(
                    'event:' + j,
                    dossier[c.id].title + ' · 未回应',
                    effectText(dossier[c.id].miss),
                  ),
            )
            .join('') +
          (s.meeting && [1, 2, 3].includes(s.meeting.stage)
            ? para('本季议题尚未完成，下季需重新申报，上级评价 −1。')
            : '') +
          (s.local.visits.some((r) => r.choice === null)
            ? '<h3>未批示的述职将由属地自办</h3>' +
              s.local.visits
                .map((r, j) =>
                  r.choice === null
                    ? navRow(
                        'brief:' + j,
                        briefSource(r) + ' · ' + esc(presenter(s, r)),
                        signed(briefInfo(s, r).options[2].boost) + '%',
                        'chat',
                      )
                    : '',
                )
                .join('')
            : '') +
          forecast(s) +
          para('库款 ' + fmt(s.cash) + ' 万 · 安全 ' + s.safe + ' · 协同 ' + s.co + '。' + advice()) +
          primary('settle', s.q === 19 ? '确认结束任期' : '确认结算，进入' + dates(s.q + 1)),
      )
    case 'end': {
      const inspection = s.inspection
      return show(
        id,
        '任期总结 · ' + s.end,
        para(
          esc(s.name) +
            '在溪桥县度过了 ' +
            s.q +
            ' 季，验收了 ' +
            s.projects.filter((p) => !p.left).length +
            ' 个县级项目。乡镇自主验收 ' +
            sum(s.local.totals) +
            ' 项，留下债务 ' +
            money(s.debt) +
            '。',
        ) +
          localHonors(s, true) +
          para(s.logs.at(0)?.journal || '') +
          card(
            '<h3>留在溪桥的事</h3>' +
              para(
                s.projects
                  .filter((p) => !p.left)
                  .map((p) => schemes[p.id][0] + (p.annual ? '一期' : ''))
                  .join('、') || '没有验收完工的县域项目。',
              ) +
              row('仍在施工', s.projects.filter((p) => p.left).length + ' 项') +
              row(
                '逾期事项',
                sum(s.logs.map((l) => l.entries.filter((e) => e.reason.endsWith('· 逾期')).length)) +
                  ' 件',
              ) +
              para(
                s.stress > 75
                  ? '交接那晚，家里的灯已经熄了。公文包里还夹着孩子的发言稿。'
                  : '收好最后一本卷宗，你终于赶在晚饭前回了家。',
              ),
          ) +
          card(
            '<h3>个人与家庭</h3>' +
              row('个人存款', fmt(Number(s.personal.wallet.toFixed(1))) + ' 万') +
              row(
                '住房 / 车辆',
                (s.personal.house ? '有' : '无') + ' / ' + (s.personal.car ? '有' : '无'),
              ) +
              row('个人廉政风险', s.personal.risk + ' / 100') +
              row('违纪所得', fmt(Number(s.personal.illicit.toFixed(1))) + ' 万'),
          ) +
          (inspection
            ? card(
                '<h3>上级考察 · ' +
                  (inspection.stage === 'done' ? '结果' : '市委考察组') +
                  '</h3>' +
                  para(
                    inspection.stage === 'done'
                      ? inspection.promoted
                        ? '市委考察组完成谈话、测评和实绩核查，建议进一步使用。'
                        : '市委考察组完成谈话、测评和实绩核查，建议继续留任。'
                      : '任期目标已完成。市委组织部考察组进驻溪桥县，对任期实绩、民主测评、廉政情况和个人事项进行考察。',
                  ) +
                  row('考察对象', esc(s.name) + ' · 县委书记') +
                  row('任期目标', inspection.goals + ' / 6 项达标') +
                  row('上级评价 / 班子协同', inspection.trust + ' / ' + inspection.co) +
                  row('廉政 / 个人风险', inspection.clean + ' / ' + inspection.personal) +
                  row('债务率 / 安全', inspection.ratio + '% / ' + inspection.safe) +
                  row('乡镇工程验收', inspection.local + ' 项') +
                  (inspection.stage === 'pending'
                    ? primary('do:promotion', '接受组织考察')
                    : row('考察评分', inspection.score) + row('考察结论', inspection.result)),
              )
            : '') +
          goalPanel() +
          action('logs', '翻阅县治日志') +
          action('retry', '重试上一季') +
          (inspection?.stage === 'pending' ? '' : primary('new', '开始新任期')),
      )
    }
    case 'about':
    case 'help':
      return show(
        id,
        '设身处地 · 溪桥县',
        para(
          '你是县委书记' +
            esc(s.name) +
            '，' +
            (40 + s.years.length) +
            ' 岁。五年二十季，带领八个乡镇，共同应对就业、民生与债务难题。',
        ) +
          [
            '看案头 · 点击来报，了解属地和逾期后果。',
            '看账本 · 点击顶栏指标，查看财政和变动原因。',
            '认识四套班子 · 县委定方向、政府落实、人大监督、政协协商。',
            '处理来报 · 每季有 6 个行动点、3 次交办。案头未办会产生后果，未批示的述职由当地自办。',
            '全县部署 · 每季可免费改一次发展方向。乡镇自行选项、施工和验收，需要协调时由负责人来述职。',
            '干部与班子 · 在“干部”页考察、任免乡镇和部门班子成员。',
            '个人与家庭 · 查看个人存款、家庭开支、个人廉政风险和人情请托。',
            '县纪委监委 · 廉政谈话、专项巡察、主动说明并退缴违纪所得。',
            '财政与融资 · 调整综合税率，办理银行周转贷、项目贷款和城投债。',
            '招商引资 · 考察招商线索，选择按底线、税收优惠或先配套签约。',
            '任期考察 · 完成目标并通过底线后，市委考察组进驻；评价突出者可能升任。',
            '推进季度 · 春季先开县两会，冬季看年度考核。',
          ]
            .map((x, j) => para(j + 1 + '　' + x))
            .join('') +
          para(
            '可用 Tab 切换、回车确认、Esc 返回。数字 1–3 打开案头，L 查看日志。地名、人物与情节均属虚构。',
          ) +
          action('goals', '查看任期目标') +
          action('new', '设置姓名与难度，重新开局'),
      )
  }
}

function showTeamByPack(p) {
  const { kind, idx } = unpackTeam(p),
    s = state,
    team = teamOf(s, kind, idx),
    title = societyTitle(kind, idx)
  const rows = team
    .map((m, slot) => {
      const suspended = slot === 0 && kind === 'unit' && s.units[idx].suspended
      return card(
        row('岗位', esc(m.role)) +
          row('姓名', esc(m.name) + (suspended ? ' · 停职待查' : '')) +
          row('执行力 / 操守', m.skill + ' / ' + m.integrity) +
          row('年龄 / 来源', m.age + ' 岁 · ' + esc(m.origin)) +
          row('风格 / 任职', esc(m.style) + ' · ' + m.tenure + ' 季') +
          action(
            'cadre:' + packTarget(kind, idx, slot),
            '考察与任免',
            slot === 0 && kind === 'unit'
              ? '局长按现行程序：组织部考察 → 县委常委会研究 → 县长提请 → 县人大任命。'
              : '查看候选人；先考察，再任命。',
          ),
      )
    })
    .join('')
  show(
    'team',
    title + ' · 班子成员',
    para(
      '班子平均执行力 ' +
        teamSkill(s, kind, idx) +
        '，平均操守 ' +
        teamIntegrity(s, kind, idx) +
        '。班子成员会参与日常执行、风险积累与干部考察。',
    ) +
      rows +
      button('close', '关闭', 'wide outline'),
  )
}

function showCadreByPack(p) {
  const { kind, idx, slot } = unpackTarget(p),
    s = state,
    team = teamOf(s, kind, idx),
    current = team[slot],
    title = societyTitle(kind, idx) + ' · ' + current.role
  const back = button('team:' + packTeam(kind, idx), '返回班子', 'wide outline')
  if (kind === 'unit' && slot === 0) {
    show(
      'cadre',
      title + ' · 任免',
      card(
        row('现任', esc(current.name)) +
          row('执行力 / 操守', current.skill + ' / ' + current.integrity),
      ) +
        para(
          '局长（单位正职）继续走现行程序：组织部考察 → 县委常委会研究 → 县长提请 → 县人大任命。现有风险不因换人清零。',
        ) +
        action('unit:' + idx, '进入现行任免程序', '查看组织部考察、常委会研究和人大任命') +
        back,
    )
    return
  }
  const candidates = [0, 1, 2]
    .map((j) => {
      const c = candidateFor(s, kind, idx, slot, j),
        key = candidateKey(s, kind, idx, slot, j),
        inspected = !!s.inspections[key]
      return (
        '<div class="block"><div class="row"><span>' +
        esc(c.name) +
        '</span><b>' +
        c.age +
        ' 岁 · ' +
        esc(c.origin) +
        '</b></div>' +
        row('特点', esc(c.style) + ' · ' + (inspected ? '操守 ' + c.integrity : '待考察')) +
        (inspected
          ? row('考察评价', esc(c.focus) + ' · 执行力 ' + c.skill)
          : para('尚未完成组织部考察，能力和操守暂不公开。')) +
        (inspected
          ? action(
              'do:appointCadre:' + p + ':' + j,
              '任命' + c.name + ' · ' + current.role,
              '1 行动点 · 县委常委会研究' +
                (kind === 'town' && slot === 1 ? '，按程序由镇人大确认' : ''),
              !s.ap,
            )
          : action(
              'do:inspect:' + p + ':' + j,
              '组织部考察 · ' + c.name,
              '1 次交办 · 查阅档案、谈话了解、民主测评',
              !s.orders,
            )) +
        '</div>'
      )
    })
    .join('')
  show(
    'cadre',
    title + ' · 考察与任免',
    card(
      row('现任', esc(current.name)) +
        row('执行力 / 操守', current.skill + ' / ' + current.integrity) +
        row('年龄 / 来源', current.age + ' 岁 · ' + esc(current.origin)),
    ) +
      (kind === 'town' && slot === 0 ? para('党委书记由县委常委会研究决定。') : '') +
      (kind === 'town' && slot === 1
        ? para('镇长按程序由镇人大选举；本作简化为县委提名、镇人大确认。')
        : '') +
      '<h3>候选人</h3>' +
      candidates +
      back,
  )
}

function personalPage() {
  const s = state,
    p = s.personal,
    offer = p.offer
  const history = p.history
    .slice(-5)
    .reverse()
    .map((h) => row(dates(h.q) + ' · ' + esc(h.reason), signed(h.amount) + ' 万'))
    .join('')
  show(
    'personal',
    '个人与家庭',
    card(
      row('姓名 / 年龄', esc(s.name) + ' / ' + (40 + s.years.length) + ' 岁') +
        row('压力', s.stress + ' / 100') +
        row('个人存款', fmt(Number(p.wallet.toFixed(1))) + ' 万') +
        row('本季工资 / 家庭开支', p.salary + ' 万 / ' + p.expense + ' 万') +
        row('住房 / 车辆', (p.house ? '有' : '无') + ' / ' + (p.car ? '有' : '无')) +
        row('个人廉政风险', p.risk + ' / 100') +
        row('违纪所得', fmt(Number(p.illicit.toFixed(1))) + ' 万'),
    ) +
      (p.risk >= 60
        ? '<p class="warn">县纪委监委已收到关于个人有关事项的线索。可以主动说明并退缴，或在本季结束后接受审查。</p>'
        : p.risk >= 40
          ? '<p class="warn">个人廉政风险正在积累，请留意县纪委监委的提醒。</p>'
          : '') +
      (offer
        ? card(
            '<h3>' +
              esc(offer.title) +
              '</h3>' +
              para(esc(offer.story)) +
              para(
                '对方留下了 ' +
                  offer.amount +
                  ' 万元。收下后计入个人存款和违纪所得；退回或报告组织不取分文。',
              ) +
              action(
                'do:takeOffer',
                '收下',
                '个人存款 +' +
                  offer.amount +
                  ' 万，个人廉政风险 +' +
                  offer.risk +
                  '，违纪所得 +' +
                  offer.amount +
                  ' 万；廉政 −2，协同 −1。',
              ) +
              action('do:declineOffer', '退回', '不取分文，维持边界。') +
              action('do:reportOffer', '报告组织并上交', '廉政 +1，上级评价 +1，协同 −1。'),
          )
        : para('本季没有收到请托。')) +
      '<h3>个人财物</h3>' +
      action(
        'do:buyHouse',
        '购置住房 · 80 万',
        '个人存款 −80 万，压力 −6。',
        p.house || p.wallet < 80,
      ) +
      action('do:buyCar', '购置车辆 · 18 万', '个人存款 −18 万，压力 −3。', p.car || p.wallet < 18) +
      action('do:rest', '抽空陪伴家人', '1 行动点 · 压力 −18。', !s.ap || s.worked.includes('rest')) +
      '<h3>个人账本</h3>' +
      (history || para('首季结算后记账。')),
  )
}

function disciplinePage() {
  const s = state,
    p = s.personal
  const targets = [
    ...s.units.map((u, idx) => ({
      kind: 'unit',
      idx,
      name: bureaus[idx][0],
      head: u.head,
      risk: u.risk,
    })),
    ...s.towns.map((t, idx) => ({
      kind: 'town',
      idx,
      name: atlas[idx][0],
      head: t.head || atlas[idx][2],
      risk: t.risk,
    })),
  ]
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 8)
  const targetRows = targets
    .map((r) => {
      const pack = packTeam(r.kind, r.idx)
      const talked = s.worked.includes('talk:' + pack),
        patrolled = s.worked.includes('patrol:' + pack)
      return (
        '<div class="block"><div class="row"><span>' +
        esc(r.name) +
        ' · ' +
        esc(r.head) +
        '</span><b>风险 ' +
        r.risk +
        '</b></div>' +
        action(
          'do:talk:' + pack,
          '廉政谈话',
          '1 行动点 · 目标风险 −8，廉政 +1，协同 −1',
          talked || !s.ap,
        ) +
        action(
          'do:patrol:' + pack,
          '专项巡察',
          '1 交办 · 450 万 · 目标风险 −18，廉政 +2，协同 −1',
          patrolled || !s.orders || s.cash < 450,
        ) +
        '</div>'
      )
    })
    .join('')
  const suspended = s.units
    .filter((u) => u.suspended)
    .map((u) => u.head)
    .join('、')
  show(
    'discipline',
    '县纪委监委',
    card(
      row('纪委书记 / 监委主任', '陈立') +
        row('个人廉政风险', p.risk + ' / 100') +
        row('违纪所得', fmt(Number(p.illicit.toFixed(1))) + ' 万') +
        row('提醒谈话 / 巡察', s.discipline.talks + ' 次 / ' + s.discipline.patrols + ' 次') +
        row('线索提醒', s.discipline.warnings + ' 次') +
        row('部门负责人停职', s.units.filter((u) => u.suspended).length + ' 人'),
    ) +
      para(
        '县纪委监委依规依纪依法开展监督。廉政谈话、专项巡察可以减少部门和乡镇风险；个人问题线索来自个人廉政风险的积累。',
      ) +
      (p.risk >= 60
        ? '<p class="warn">个人廉政风险已达到 60。若继续积累到 85，将在季度结算时接受审查调查。</p>'
        : p.risk >= 40
          ? '<p class="warn">个人廉政风险正在积累，可主动说明并退缴违纪所得。</p>'
          : '') +
      (p.illicit > 0
        ? action(
            'do:confess',
            '主动说明并退缴违纪款',
            '1 行动点 · 退还全部违纪所得，个人风险 −30，廉政 +2，上级评价 −1，协同 −1。',
            !s.ap || p.wallet < p.illicit,
          )
        : '') +
      (suspended ? para('停职待查：' + esc(suspended)) : '') +
      '<h3>重点风险对象</h3>' +
      (targetRows || para('当前没有需要重点关注的对象。')),
  )
}

function migrationPage() {
  const s = state,
    m = s.migration
  if (!m || m.q < 0)
    return show(
      'migration',
      '人口流动',
      para('首季结算后，这里会显示各乡镇的净流入、净流出和主要驱动因素。'),
    )
  const rows = (m.towns || [])
    .map((t) => {
      const drivers = (t.reasons || [])
        .slice(0, 3)
        .map(([label, value]) => esc(label) + (value > 0 ? '+' : '') + value)
        .join('、')
      return (
        '<div class="block"><div class="row"><span>' +
        esc(t.name) +
        ' · ' +
        fmt(t.pop) +
        ' 人</span><b>' +
        (t.move > 0
          ? '净流入 +' + t.move + ' 人'
          : t.move < 0
            ? '净流出 ' + Math.abs(t.move) + ' 人'
            : '持平') +
        '</b></div><small>' +
        drivers +
        '</small></div>'
      )
    })
    .join('')
  show(
    'migration',
    '人口流动 · ' + dates(m.q),
    card(
      row('本季净流动', signed(m.total) + ' 人') +
        row('流入 / 流出', '+' + m.inflow + ' / −' + m.outflow) +
        row('全县常住人口', fmt(population(s)) + ' 人'),
    ) +
      para(
        '人口流动由就业与财政、公共服务缺口、群众满意度、治理风险、生态、安全、收入、经济增速和县域吸引力共同决定。县城与近郊有额外吸引力，边远乡镇通常面对净流出压力。',
      ) +
      rows,
  )
}

function promotionPage() {
  const s = state,
    inspection = s.inspection
  if (!inspection)
    return show(
      'promotion',
      '上级考察',
      para('当前没有待办或已完成的上级考察记录。') + primary('end', '查看任期总结'),
    )
  return show(
    'promotion',
    '上级考察 · ' + (inspection.stage === 'done' ? '结果' : '进行中'),
    card(
      row('考察组', '市委组织部考察组') +
        row('考察对象', esc(s.name) + ' · 县委书记') +
        row('考察评分', inspection.score ?? '') +
        row('考察结论', inspection.result || '考察中'),
    ) +
      para(
        inspection.promoted
          ? '市委考察组完成谈话、测评和实绩核查，建议进一步使用。'
          : '市委考察组完成谈话、测评和实绩核查，建议继续留任。',
      ) +
      primary('end', '查看任期总结'),
  )
}

function financePage() {
  const s = state,
    f = s.finance,
    bondBalance = sum(f.bonds.map((b) => b.amount)),
    loanBalance = sum(f.loans.map((b) => b.amount))
  show(
    'finance',
    '财政与融资',
    card(
      row('综合税率', f.taxRate + '%' + (f.taxChanged ? ' · 本季已调整' : ' · 本季可调整')) +
        row('一般预算收入（年）', fmt(s.tax) + ' 万') +
        row('政府性债务', fmt(s.debt) + ' 万') +
        row('债务率', ratio(s) + '%') +
        row('县城投集团评级', financeRating(s)) +
        row('城投债余额', fmt(bondBalance) + ' 万') +
        row('项目贷款余额', fmt(loanBalance) + ' 万') +
        row('周转债到期', s.loans.map(dates).join('、') || '无'),
    ) +
      para('税率每季可调整一次：提高税率增加一般预算收入，但压企业利润和招商成功率；降低税率相反。') +
      action('do:tax:-1', '降低 1 个百分点', '一般预算收入下降；企业利润与招商吸引力上升。', f.taxChanged || f.taxRate <= 6) +
      action('do:tax:1', '提高 1 个百分点', '一般预算收入上升；企业利润与招商吸引力下降。', f.taxChanged || f.taxRate >= 18) +
      '<h3>融资工具</h3>' +
      action(
        'do:financeBond',
        '发行城投债 · 1.5 亿',
        '1 行动点 · 12 季到期 · 1.2%/季 · 债务率 <115%，最多 3 笔',
        s.financed || f.bonds.length >= 3 || ratio(s) >= 115 || !s.ap,
      ) +
      action(
        'do:financeLoan',
        '项目贷款 · 1 亿',
        '1 行动点 · 8 季到期 · 1.0%/季 · 债务率 <110%，最多 2 笔',
        s.financed || f.loans.length >= 2 || ratio(s) >= 110 || !s.ap,
      ) +
      action(
        'do:borrow',
        '银行周转贷 · 1.5 亿',
        '1 行动点 · 4 季到期 · 0.8%/季 · 上级评价 −2',
        s.financed || s.loans.length >= 3 || ratio(s) >= 120 || !s.ap,
      ) +
      action(
        'do:repay',
        '提前偿还一般债务 · 1.5 亿',
        '1 行动点 · 上级评价 +2',
        s.financed || s.cash < 15000 || !s.ap,
      ) +
      '<h3>城投债明细</h3>' +
      (f.bonds
        .map((b, i) =>
          row(
            '城投债 ' + (i + 1) + ' · ' + dates(b.q) + '发行',
            fmt(b.amount) + ' 万 · ' + (b.rate * 100).toFixed(1) + '%/季 · ' + dates(b.due) + '到期',
          ),
        )
        .join('') || para('未发行城投债。')) +
      '<h3>项目贷款明细</h3>' +
      (f.loans
        .map((b, i) =>
          row(
            '项目贷款 ' + (i + 1) + ' · ' + dates(b.q) + '发放',
            fmt(b.amount) + ' 万 · ' + (b.rate * 100).toFixed(1) + '%/季 · ' + dates(b.due) + '到期',
          ),
        )
        .join('') || para('未办理项目贷款。')) +
      navRow('investments', '招商引资', '线索 ' + f.leads.length + ' 条 · 在建 ' + f.investments.length + ' 项', 'trend') +
      navRow('metric:0', '查看财政流水', '收支与债务本息', 'coin'),
  )
}

function investPage() {
  const s = state,
    f = s.finance,
    leads = f.leads
      .map((lead, i) => {
        const inspected = lead.investigated,
          c0 = leadChance(s, lead, 0),
          c1 = leadChance(s, lead, 1),
          c2 = leadChance(s, lead, 2)
        const chance = inspected ? c0 + '%' : '待考察'
        return (
          '<div class="block"><h3>' +
          esc(lead.name) +
          '</h3>' +
          row('属地 / 行业', atlas[lead.town][0] + ' · ' + esc(lead.sector)) +
          row('意向投资 / 用工', fmt(lead.invest) + ' 万 / ' + lead.jobs + ' 人') +
          row('预计年税收 / 排放', fmt(lead.tax) + ' 万 / ' + lead.pollution) +
          (inspected
            ? row('考察结论', '投资质量 ' + lead.quality + ' · 按底线成功率约 ' + chance)
            : para('尚未考察，投资真实性、用工和排放情况未知。')) +
          action(
            'do:investigateLead:' + i,
            inspected ? '已考察' : '实地考察',
            '1 次交办 · 核实投资、用工、税收与排放',
            inspected || !s.orders,
          ) +
          action(
            'do:signLead:' + i + ':0',
            '按底线签约',
            '1 行动点 · 不加优惠；按当前税率成功率约 ' + (inspected ? c0 + '%' : '待考察'),
            !s.ap,
          ) +
          action(
            'do:signLead:' + i + ':1',
            '给税收优惠',
            '1 行动点 · 投产后年税收按 80% 计入，成功率约 ' + (inspected ? c1 + '%' : '待考察'),
            !s.ap,
          ) +
          action(
            'do:signLead:' + i + ':2',
            '先配套后签约',
            '1 行动点 · 签约成功后投入 ' + lead.infra + ' 万配套，成功率约 ' + (inspected ? c2 + '%' : '待考察'),
            !s.ap || s.cash < lead.infra,
          ) +
          action('do:declineLead:' + i, '婉拒', '不占用行动点') +
          '</div>'
        )
      })
      .join('')
  const pipeline = f.investments
    .map((inv) =>
      row(
        inv.name + ' · ' + atlas[inv.town][0],
        '剩 ' + inv.left + ' 季 · 年薪 ' + fmt(Math.round(inv.tax * (inv.taxFactor || 1))) + ' 万',
      ),
    )
    .join('')
  const landed = f.landed
    .slice(-4)
    .reverse()
    .map((inv) => row(inv.name + ' · ' + dates(inv.done), '已投产 · 年税 ' + fmt(inv.finalTax) + ' 万'))
    .join('')
  show(
    'investments',
    '招商引资',
    card(
      row('当前综合税率', f.taxRate + '%') +
        row('招商线索 / 在建', f.leads.length + ' 条 / ' + f.investments.length + ' 项') +
        row('累计投产', f.landed.length + ' 项'),
    ) +
      para('招商线索每季补充，最多保留 3 条。考察能看清投资质量；税率越低、优惠越多，签约成功率越高。税收优惠会降低投产后年税收，先配套需要前期投入。') +
      (leads || para('本季暂无招商线索。')) +
      '<h3>在建招商项目</h3>' +
      (pipeline || para('暂无在建项目。')) +
      '<h3>近期投产</h3>' +
      (landed || para('暂无投产项目。')) +
      navRow('finance', '返回财政与融资', '税率、债券与贷款', 'bank'),
  )
}
