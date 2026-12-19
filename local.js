// 县里只决定方向。日常工程使用乡镇自有经费，额外扶持才走县级账本。
const ACTIONS = 6,
  ORDERS = 3
const priorities = [
  ['均衡发展', '各乡镇根据短板选项目，所有工程每季多推进 2 个百分点。', 'link'],
  ['产业就业', '优先选产业项目。验收后增加税收和收入，新增生产也带来排放。', 'trend'],
  ['公共服务', '优先补学位、医疗和养老缺口，增加服务容量和属地满意度。', 'people'],
  ['生态修复', '优先治理水系和矿山，改善生态，降低属地风险。', 'leaf'],
  ['安全韧性', '优先保障交通、防汛和消防，改善安全，降低属地风险。', 'shield'],
]
// 工程名、主管部门、公共服务编号。工程编号 1–4 与县级方向一致。
const localPlans = [
  [
    ['老街商铺改造', 1],
    ['城南托育站', 2, 0],
    ['内河雨污分流', 8],
    ['老城消防通道', 11],
  ],
  [
    ['园区实训车间', 5],
    ['夜班职工诊所', 3, 1],
    ['工业尾水回用', 7],
    ['货运分流路', 9],
  ],
  [
    ['石材边角料工坊', 5],
    ['矿区康复站', 3, 1],
    ['废矿梯田复垦', 6],
    ['边坡监测站', 11],
  ],
  [
    ['古巷非遗工坊', 1],
    ['水乡阅览室', 2, 7],
    ['河埠生态缓冲带', 7],
    ['古街电网更新', 8],
  ],
  [
    ['梯田农机服务社', 4],
    ['山村寄宿食堂', 2, 0],
    ['梯田节水灌渠', 10],
    ['校车候车亭', 9],
  ],
  [
    ['林下菌菇基地', 4],
    ['山村互助养老点', 3, 2],
    ['水源林保育', 6],
    ['林区防火水池', 11],
  ],
  [
    ['稻虾分拣中心', 4],
    ['村级供水加压站', 10, 3],
    ['鱼塘尾水净化', 7],
    ['危旧农房加固', 8],
  ],
  [
    ['渔港制冰车间', 5],
    ['渡口卫生室', 3, 1],
    ['越冬鸟滩修复', 7],
    ['堤岸应急照明', 11],
  ],
]
const workName = (i, p) => localPlans[i][p.type - 1][0] + (p.phase > 1 ? ' · 第' + p.phase + '期' : '')
const workStage = (n) =>
  n >= 100 ? '已验收' : n >= 85 ? '验收准备' : n >= 35 ? '施工' : n >= 15 ? '筹备' : '立项'
function nextWork(s, i, previous) {
  const t = s.towns[i],
    L = s.local,
    finished = previous?.finished || []
  const startType = [2, 1, 3, 1, 4, 2, 3, 4][i]
  const scores = [1, 2, 3, 4].map((k) => {
    const need = [
      0,
      Math.max(0, 60 - t.self),
      Math.max(0, 75 - t.mood) * 2,
      Math.max(0, 80 - s.eco) * 2,
      Math.max(0, 70 - s.safe) + t.risk / 3,
    ][k]
    return k === previous?.type
      ? -1
      : need + randomAt(s, 1100 + 4 * i + k) * 30 + (k === L.focus ? 55 : 0)
  })
  const type = previous ? scores.indexOf(Math.max(...scores)) + 1 : startType
  return {
    type,
    phase: 1 + finished.filter((p) => p.type === type).length,
    progress: 0,
    started: s.q,
    last: 0,
    note: '乡镇已立项',
    finished,
  }
}
function initLocal(s) {
  s.local = {
    focus: 0,
    changed: false,
    sites: [],
    visits: [],
    townQueue: [],
    unitQueue: [],
    totals: [0, 0, 0, 0, 0],
  }
  s.local.sites = atlas.map((_, i) => nextWork(s, i))
}
const localIssues = [
  [
    '设备排期冲突',
    '供应商只能先交半批设备。等齐再装会错过工期，分批进场又要多付运费。',
    '增派运输车辆',
    '协调邻镇共用车队',
    '按原班次分批进场',
  ],
  [
    '施工遇到旧管线',
    '试挖时发现旧管线，村民担心停水。施工队想请县里派人复核图纸。',
    '加做管线勘测',
    '请水务局联合踏勘',
    '绕开争议地段',
  ],
  [
    '谁来管后续运营',
    '场地已经谈好，村里却没有合适的人接手。几名返乡青年愿意试一试。',
    '支持本地岗位培训',
    '协调部门派员带教',
    '由现有人员兼管',
  ],
  [
    '村民要求调整选址',
    '公示后收到了两份联名信。有几户担心施工车辆经过家门，想改一改出入口。',
    '增设便道和隔音设施',
    '组织现场协商',
    '按时段限行施工',
  ],
  [
    '材料复检有分歧',
    '两批材料的检测数据对不上。监理建议复检，工地却在等着开工。',
    '委托独立复检',
    '请主管部门交叉核验',
    '原单位复核后施工',
  ],
  [
    '配套资金未到位',
    '合作方的资金还没到，乡里想先做基础工程。再等一季，工人可能就散了。',
    '补助先期工程',
    '协调分段验收',
    '按自有资金分期做',
  ],
]
const unitBriefs = [
  ['预算执行偏慢', '拨款和实际工程量没对上，能否按验收节点重新排款？', '安排现场财评', '复核付款节点'],
  ['立项材料退回', '两份建设清单用了不同的统计口径，审批卡了两周。', '派项目专班进驻', '合并审查材料'],
  [
    '学校周边施工',
    '施工车辆和学生上学时间重叠，校长担心孩子过马路。',
    '增设临时通学路',
    '协调错峰通行',
  ],
  [
    '工地缺急救点',
    '最近的卫生室骑车也要二十分钟，工人问能不能派人巡诊。',
    '配备流动医疗点',
    '协调卫生院轮值',
  ],
  ['农忙人手短缺', '村里熟练工都回田里了，项目和收成两头都不能耽搁。', '购买农机服务', '跨村调配工人'],
  ['设备调试卡壳', '设备已经到场，本地懂调试的人还在别的项目上。', '请技术人员驻场', '安排短期轮训'],
  ['用地边界复核', '地籍图与现场界桩差了一截，乡镇不敢贸然施工。', '补做现场测绘', '请邻村共同核界'],
  ['下游水体浑浊', '工地排水口附近有泥沙，村民要求公布检测结果。', '增设沉淀设施', '组织联合监测'],
  ['施工图需要调整', '雨后发现地基松软，技术组要求补做承载力验证。', '追加地基检测', '协调设计复核'],
  ['大车进村难', '最后一个弯道太急，大车过不去，材料堆在路边。', '修临时转运场', '协调小车转运'],
  ['汛期排水吃紧', '一场急雨就淹了便道，工地附近还连着灌溉渠。', '加设临时泵站', '调整轮灌时段'],
  [
    '应急演练暴露盲区',
    '昨晚演练，后山收不到通知，最远的工棚晚了十分钟才撤离。',
    '补齐应急通信设备',
    '调整值守点位',
  ],
]
const followupBriefs = [
  [
    '工人工资结算',
    '分包队的结算单还没签回来。工人问，能不能赶在节前结清？',
    '拨付应急周转款',
    '召集各方当面核账',
  ],
  ['几个项目抢工期', '县里的两处工程同时开工，都要借同一台吊机。', '短租外县设备', '合并排班'],
  [
    '学校午休受扰',
    '家长反映午间打桩声音太响，低年级的孩子趴在桌上睡不着。',
    '安装隔音屏',
    '重排高噪工序',
  ],
  [
    '临时宿舍饮水难',
    '宿舍供水不稳，工人要走到村口取水，卫生院也担心水质。',
    '铺临时供水管',
    '安排集中送水',
  ],
  ['运料占了晒谷场', '村里收粮在即，村民希望施工队尽快腾出场地。', '另租堆料场', '划区分时使用'],
  ['工地用电紧张', '邻近几家小厂订单增加，线路同时带不动那么多机器。', '增设配电设备', '协调错峰生产'],
  ['复垦表土无处存放', '开挖的表土要留着回填，原定堆放点下雨就积水。', '修建临时堆场', '借用邻村库场'],
  [
    '工地扬尘投诉',
    '沿线住户说晾在阳台的衣服总是落一层灰，想请我们处理。',
    '增设喷淋设施',
    '安排洒水清扫',
  ],
  ['无障碍通行', '现场踏勘时，居民提到围挡挤占了轮椅通道。', '修建临时坡道', '调整围挡位置'],
  [
    '公交要不要绕行',
    '施工占了半幅路，首班车经常误点，附近几个村的乘客都在等答复。',
    '增开接驳小巴',
    '调整临时停靠点',
  ],
  [
    '老水管漏损',
    '试压发现附近一段老管网在漏水，正好能和这次工程一起修。',
    '同步更新管网',
    '安排分段检修',
  ],
  [
    '夜间消防值守',
    '工棚住进了外地施工队，夜里只有一个人巡查，村干部放心不下。',
    '增设微型消防站',
    '联动村里巡防队',
  ],
]
function drawLeader(s, key, count, skip = -1) {
  const queue = s.local[key]
  if (!queue.length) {
    const items = range(count, (i) => i)
    for (let n = count - 1; n > 0; n--) {
      const j = Math.floor(randomAt(s, 1400 + count * 10 + n) * (n + 1))
      ;[items[n], items[j]] = [items[j], items[n]]
    }
    queue.push(...items)
  }
  if (queue[0] === skip) queue.push(queue.shift())
  return queue.shift()
}
function openLocal(s) {
  const L = s.local
  L.changed = false
  L.sites = L.sites.map((p, i) => (p.progress === 100 ? nextWork(s, i, p) : p))
  const visits = []
  function invite(isTown) {
    const unit = isTown ? -1 : drawLeader(s, 'unitQueue', 12, visits[1]?.unit)
    let town
    if (isTown) town = drawLeader(s, 'townQueue', 8, visits[0]?.town)
    else {
      const picks = L.sites.map(
        (p, i) =>
          (localPlans[i][p.type - 1][1] === unit ? 2 : 0) +
          randomAt(s, 1600 + unit * 8 + i) -
          (visits.some((r) => r.town === i) ? 4 : 0),
      )
      town = picks.indexOf(Math.max(...picks))
    }
    const last = s.logs
      .find((l) => l.local?.visits.some((r) => r.unit === unit && (unit >= 0 || r.town === town)))
      ?.local.visits.find((r) => r.unit === unit && (unit >= 0 || r.town === town))
    const choices = range(localIssues.length, (i) => i).filter(
      (i) => i !== last?.problem && !visits.some((r) => r.unit < 0 && r.problem === i),
    )
    const problem = isTown
      ? choices[Math.floor(randomAt(s, 1800 + visits.length) * choices.length)]
      : last?.problem === 0
        ? 1
        : 0
    visits.push({
      town,
      unit,
      problem,
      choice: null,
      cost: 360 + Math.floor(randomAt(s, 1810 + visits.length) * 6) * 100,
    })
  }
  invite(true)
  invite(false)
  if (randomAt(s, 1820) < 0.5) invite(randomAt(s, 1821) < 0.5)
  L.visits = visits
}
function presenter(s, r) {
  if (r.speaker) return r.speaker
  if (r.unit < 0) return s.towns[r.town].head
  const u = s.units[r.unit]
  return u.suspended ? u.team[1].name + '（代）' : u.head
}
function briefSource(r) {
  return r.unit < 0 ? atlas[r.town][0] : bureaus[r.unit][0]
}
function briefInfo(s, r) {
  const [title, story, direct, delegate, auto = '按部门常规流程办'] =
    r.unit < 0 ? localIssues[r.problem] : (r.problem ? followupBriefs : unitBriefs)[r.unit]
  const t = s.towns[r.town],
    leader = r.unit < 0 ? t : s.units[r.unit]
  const risk = leader.risk >= 55
  const speed = leader.skill >= 75 ? 11 : 8
  return {
    title,
    story,
    options: [
      { title: direct, ap: 1, orders: 0, boost: 18, risk: -4, mood: 2, d: { cash: -r.cost } },
      { title: delegate, ap: 0, orders: 1, boost: speed, risk: -2, mood: 1, d: {} },
      { title: auto, ap: 0, orders: 0, boost: risk ? -9 : -4, risk: risk ? 3 : 1, mood: 0, d: {} },
    ],
  }
}
function respond(s, r, choice) {
  const o = briefInfo(s, r).options[choice],
    t = s.towns[r.town],
    owner = r.unit < 0 ? t : s.units[r.unit]
  const err = permit(s, o.ap, o.orders, -(o.d.cash || 0))
  if (err) return err
  s.ap -= o.ap
  s.orders -= o.orders
  Object.assign(r, { choice, speaker: presenter(s, r), boost: o.boost, decision: o.title })
  owner.risk = clamp(owner.risk + o.risk)
  t.mood = clamp(t.mood + o.mood)
  if (choice !== 2) change(s, briefSource(r) + ' · ' + r.speaker + '述职 · ' + o.title, o.d)
  return ''
}
function localAction(s, op, i, j) {
  const L = s.local
  if (op === 'direction' && priorities[i] && !L.changed && i !== L.focus) {
    L.focus = i
    L.changed = true
    change(s, '全县部署 · ' + priorities[i][0])
    return ''
  }
  if (op === 'respond' && L.visits[i]?.choice === null && [0, 1, 2].includes(j))
    return respond(s, L.visits[i], j)
  return '该事项已办结或本季不可调整'
}
function workEffects(type) {
  return [{}, { tax: 450, income: 70, eco: -1 }, { heart: 1 }, { eco: 2 }, { safe: 2 }][type]
}
function progressLocal(s) {
  const L = s.local
  for (const r of L.visits) if (r.choice === null) respond(s, r, 2)
  const sites = L.sites.map((p, i) => {
    const t = s.towns[i],
      [name, unit, service] = localPlans[i][p.type - 1],
      u = s.units[unit]
    const support = sum(L.visits.filter((r) => r.town === i).map((r) => r.boost))
    const priority = L.focus === 0 ? 2 : L.focus === p.type ? 10 : -2
    const capacity = Math.round((t.skill + u.skill + s.co + t.self) / 11)
    const penalty =
      (u.suspended ? 10 : 0) + (t.risk >= 55 ? 6 : 0) + (s.q % 4 === 1 && p.type !== 4 ? 4 : 0)
    const aid = s.worked.includes('t' + i) ? 5 : 0
    const fluctuation = Math.floor(randomAt(s, 1900 + i) * 7) - 3
    const raw = capacity + priority + support + aid - penalty + fluctuation
    const inc = clamp(raw, 5, 65)
    p.last = Math.min(100 - p.progress, inc)
    p.progress += p.last
    p.note = [
      '班子与自筹 ' + capacity,
      '部署 ' + signed(priority),
      support ? '述职 ' + signed(support) : '',
      aid ? '属地专项 +5' : '',
      u.suspended ? '负责人停职 −10' : '',
      t.risk >= 55 ? '属地风险 −6' : '',
      s.q % 4 === 1 && p.type !== 4 ? '汛期 −4' : '',
      fluctuation ? '现场变化 ' + signed(fluctuation) : '',
      raw < 5 ? '保底推进 5' : raw > 65 ? '推进上限 65' : '',
      p.last < inc ? '已达验收进度' : '',
    ]
      .filter(Boolean)
      .join(' · ')
    if (p.progress === 100) {
      p.finished.push({ type: p.type, phase: p.phase, q: s.q })
      L.totals[p.type]++
      t.mood = clamp(t.mood + (p.type === 2 ? 5 : 2))
      t.self = clamp(t.self + (p.type === 1 ? 4 : 1))
      if (p.type >= 3) t.risk = clamp(t.risk - 6)
      if (service !== undefined) s.bonus[service] += 2
      change(s, atlas[i][0] + '自筹 · ' + workName(i, p) + '验收', workEffects(p.type))
    }
    return { title: workName(i, p), progress: p.progress, last: p.last, note: p.note }
  })
  return { focus: L.focus, sites, visits: copy(L.visits) }
}
function localPull(s, i) {
  return sum(
    s.local.sites[i].finished.filter((f) => s.q - f.q < 4).map((f) => [0, 22, 16, 9, 7][f.type]),
  )
}
function validLocalReport(l) {
  if (l.local === undefined) return true
  const L = l.local
  return (
    L &&
    Number.isInteger(l.movement) &&
    Number.isInteger(L.focus) &&
    !!priorities[L.focus] &&
    Array.isArray(L.sites) &&
    L.sites.length === 8 &&
    L.sites.every(
      (p) => typeof p.title === 'string' && Number.isInteger(p.progress) && Number.isInteger(p.last),
    ) &&
    Array.isArray(L.visits) &&
    L.visits.length >= 2 &&
    L.visits.length <= 3 &&
    L.visits.every(
      (r) =>
        Number.isInteger(r.town) &&
        atlas[r.town] &&
        Number.isInteger(r.unit) &&
        (r.unit === -1 || bureaus[r.unit]) &&
        typeof r.speaker === 'string' &&
        typeof r.decision === 'string' &&
        Number.isInteger(r.boost),
    )
  )
}
function restoreLocal(s) {
  if (s.local === undefined) {
    if (s.ap > 3 || s.orders > 2) throw Error('旧档行动额度无效')
    initLocal(s)
    if (!s.end) {
      s.ap += ACTIONS - 3
      s.orders += ORDERS - 2
      openLocal(s)
    }
    return
  }
  const L = s.local,
    between = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi
  const queue = (q, size) =>
    Array.isArray(q) &&
    q.length <= size &&
    new Set(q).size === q.length &&
    q.every((k) => between(k, 0, size - 1))
  if (
    !L ||
    !between(L.focus, 0, 4) ||
    typeof L.changed !== 'boolean' ||
    !queue(L.townQueue, 8) ||
    !queue(L.unitQueue, 12) ||
    !Array.isArray(L.sites) ||
    L.sites.length !== 8 ||
    !L.sites.every(
      (p) =>
        between(p.started, 0, s.q) &&
        between(p.progress, 0, 100) &&
        between(p.type, 1, 4) &&
        between(p.phase, 1, 20) &&
        between(p.last, 0, 65) &&
        typeof p.note === 'string' &&
        Array.isArray(p.finished) &&
        p.finished.every(
          (f) => between(f.q, 0, 19) && between(f.type, 1, 4) && between(f.phase, 1, 20),
        ),
    ) ||
    !Array.isArray(L.totals) ||
    L.totals.length !== 5 ||
    !L.totals.every(
      (x, i) =>
        between(x, 0, 160) &&
        x === sum(L.sites.map((p) => p.finished.filter((f) => f.type === i).length)),
    ) ||
    !Array.isArray(L.visits) ||
    L.visits.length > 3 ||
    (!s.end && L.visits.length < 2) ||
    !L.visits.every(
      (r) =>
        between(r.unit, -1, 11) &&
        between(r.town, 0, 7) &&
        between(r.problem, 0, 5) &&
        between(r.cost, 360, 860) &&
        (r.choice === null ||
          (between(r.choice, 0, 2) && between(r.boost, -9, 18) && typeof r.decision === 'string')),
    )
  )
    throw Error('属地项目或述职数据损坏')
}
