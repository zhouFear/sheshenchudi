// 县域版社会系统：人口流动、干部班子、个人财物与纪检监察。
// 本文件只放数据与规则，界面在 panels.js。
const SOCIETY_ROLES = {
  unit: ['局长', '副局长', '纪检组长', '办公室主任'],
  town: ['党委书记', '镇长', '纪委书记', '组织委员'],
}
const SOCIETY_STYLES = ['实干', '协调', '谨慎', '强势', '创新', '沉稳']
const SOCIETY_ORIGINS = ['本县乡镇', '县直机关', '市直下派', '邻县交流', '选调生']
const SOCIETY_SURNAMES = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤'.split('')
const SOCIETY_GIVEN = [
  '明', '华', '建军', '丽', '敏', '强', '军', '磊', '洋', '勇', '艳', '杰', '涛', '斌', '超', '芳',
  '燕', '霞', '平', '刚', '文', '辉', '鹏', '宁', '宇', '浩', '然', '思远', '嘉怡', '子涵', '雨桐',
  '志强', '海涛', '晓峰', '立新', '振华', '春梅', '红梅', '桂兰', '国栋', '建平', '文静', '雪梅',
  '永刚', '德明', '秀兰', '玉兰', '志刚', '海燕', '晓东', '晓明', '晓燕', '俊杰', '伟', '静', '洁',
  '颖', '婷', '娜', '丹', '萌',
]
const SOCIETY_OPS = [
  'inspect', 'appointCadre', 'takeOffer', 'declineOffer', 'reportOffer',
  'buyHouse', 'buyCar', 'confess', 'talk', 'patrol',
]

// 姓名由种子生成并保存在存档中，保证同一局、同一存档的名单稳定。
function societyName(seed, k) {
  const r = dice((seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0)
  const sur = SOCIETY_SURNAMES[Math.floor(r() * SOCIETY_SURNAMES.length)]
  const given = SOCIETY_GIVEN[Math.floor(r() * SOCIETY_GIVEN.length)]
  return sur + given
}
function makeCadreNames(seed, count) {
  const out = [], seen = new Set()
  let k = 0
  while (out.length < count && k < count * 40) {
    const name = societyName(seed, k++)
    if (!seen.has(name)) {
      seen.add(name)
      out.push(name)
    }
  }
  while (out.length < count) out.push(societyName(seed, k++))
  return out
}

function makeTeam(s, kind, idx, head, headSkill) {
  const roles = SOCIETY_ROLES[kind],
    base = kind === 'unit' ? s.units[idx] : s.towns[idx],
    r = dice((s.seed ^ Math.imul(idx + 1, 0x27d4eb2d) ^ (kind === 'town' ? 0x165667b1 : 0)) >>> 0),
    used = new Set([head]),
    team = [{
      name: head,
      role: roles[0],
      skill: headSkill,
      integrity: clamp(100 - (base.risk || 10) - 8 + Math.floor(r() * 12)),
      age: 38 + Math.floor(r() * 15),
      style: SOCIETY_STYLES[Math.floor(r() * SOCIETY_STYLES.length)],
      origin: SOCIETY_ORIGINS[Math.floor(r() * SOCIETY_ORIGINS.length)],
      tenure: 4 + Math.floor(r() * 12),
      inspected: true,
    }]
  for (let slot = 1; slot < roles.length; slot++) {
    let name = s.cadreNames[(idx * 13 + slot * 17 + (kind === 'town' ? 53 : 0)) % s.cadreNames.length]
    for (let n = 0; n < s.cadreNames.length && used.has(name); n++)
      name = s.cadreNames[(idx * 13 + slot * 17 + (kind === 'town' ? 53 : 0) + n + 1) % s.cadreNames.length]
    used.add(name)
    team.push(makeCadre(s, kind, idx, slot, name))
  }
  return team
}
function makeCadre(s, kind, idx, slot, name) {
  const r = dice((s.seed ^ Math.imul(idx + 1, 0x27d4eb2d) ^ Math.imul(slot + 1, 0x165667b1) ^ (kind === 'town' ? 0x9e3779b9 : 0)) >>> 0)
  return {
    name,
    role: SOCIETY_ROLES[kind][slot],
    skill: 55 + Math.floor(r() * 36),
    integrity: 50 + Math.floor(r() * 46),
    age: 30 + Math.floor(r() * 27),
    style: SOCIETY_STYLES[Math.floor(r() * SOCIETY_STYLES.length)],
    origin: SOCIETY_ORIGINS[Math.floor(r() * SOCIETY_ORIGINS.length)],
    tenure: Math.floor(r() * 9),
    inspected: true,
  }
}
function teamOf(s, kind, idx) {
  return kind === 'unit' ? s.units[idx].team : s.towns[idx].team
}
function teamSkill(s, kind, idx) {
  const team = teamOf(s, kind, idx)
  return Math.round(sum(team.map((m) => m.skill)) / team.length)
}
function teamIntegrity(s, kind, idx) {
  const team = teamOf(s, kind, idx)
  return Math.round(sum(team.map((m) => m.integrity)) / team.length)
}
function refreshTeamSkill(s, kind, idx) {
  const value = teamSkill(s, kind, idx)
  if (kind === 'unit') s.units[idx].skill = value
  else s.towns[idx].skill = value
}
function societyTitle(kind, idx) {
  return kind === 'unit' ? bureaus[idx][0] : atlas[idx][0]
}

// 班子、个人与纪检相关状态统一补齐；旧版 v5 存档也会自动升级到这一结构。
function initSociety(s) {
  const p = (s.personal ??= {})
  const defaults = {
    wallet: 6,
    salary: 3.6,
    expense: 2.2,
    risk: 0,
    illicit: 0,
    house: false,
    car: false,
    offer: null,
    warned: false,
    history: [],
  }
  for (const [key, value] of Object.entries(defaults)) if (p[key] === undefined) p[key] = value
  if (!Array.isArray(p.history)) p.history = []
  s.migration ??= { q: -1, total: 0, inflow: 0, outflow: 0, towns: [] }
  s.cadreSerial = Number.isInteger(s.cadreSerial) ? s.cadreSerial : 0
  s.inspections = s.inspections && typeof s.inspections === 'object' ? s.inspections : {}
  s.discipline ??= { patrols: 0, talks: 0, warnings: 0 }
  for (const key of ['patrols', 'talks', 'warnings'])
    if (!Number.isFinite(s.discipline[key])) s.discipline[key] = 0
  if (!Array.isArray(s.cadreNames) || s.cadreNames.length < 240)
    s.cadreNames = makeCadreNames(s.seed, 360)
  s.units.forEach((u, i) => {
    if (!u.head) u.head = bureaus[i][1]
    if (!Array.isArray(u.team) || u.team.length !== 4)
      u.team = makeTeam(s, 'unit', i, u.head, Number.isFinite(u.skill) ? u.skill : 70)
    refreshTeamSkill(s, 'unit', i)
  })
  s.towns.forEach((t, i) => {
    if (!t.head) t.head = atlas[i][2]
    if (!Array.isArray(t.team) || t.team.length !== 4)
      t.team = makeTeam(s, 'town', i, t.head, Number.isFinite(t.skill) ? t.skill : 70)
    refreshTeamSkill(s, 'town', i)
  })
  return s
}

// 每个团队用 4 位编码：0–99 为单位、100–199 为乡镇；目标再加 1 位岗位序号。
function packTeam(kind, idx) {
  return (kind === 'town' ? 100 : 0) + idx
}
function packTarget(kind, idx, slot) {
  return (kind === 'town' ? 1000 : 0) + idx * 10 + slot
}
function unpackTeam(p) {
  const town = p >= 100
  return { kind: town ? 'town' : 'unit', idx: town ? p - 100 : p }
}
function unpackTarget(p) {
  const town = p >= 1000,
    v = town ? p - 1000 : p
  return { kind: town ? 'town' : 'unit', idx: Math.floor(v / 10), slot: v % 10 }
}
function teamPackFromTarget(p) {
  const { kind, idx } = unpackTarget(p)
  return packTeam(kind, idx)
}

// 候选人名单和属性由种子、岗位、序号决定，不写入存档；考察状态单独记录。
function candidateKey(s, kind, idx, slot, j) {
  return [s.cadreSerial, kind, idx, slot, j].join(':')
}
function candidateName(s, kind, idx, slot, j) {
  const team = teamOf(s, kind, idx),
    used = new Set(team.map((m) => m.name)),
    total = s.cadreNames.length
  const start = (s.cadreSerial * 31 + (kind === 'town' ? 67 : 0) + idx * 11 + slot * 7 + j * 3) % total
  for (let k = 0; k < total; k++) {
    const name = s.cadreNames[(start + k) % total]
    if (!used.has(name)) return name
  }
  return s.cadreNames[start]
}
function candidateFor(s, kind, idx, slot, j) {
  const key = candidateKey(s, kind, idx, slot, j),
    name = candidateName(s, kind, idx, slot, j),
    r = dice(
      (s.seed ^
        Math.imul(s.cadreSerial + 1, 0x9e3779b9) ^
        Math.imul(j + 1, 0x85ebca6b) ^
        Math.imul(slot + 1, 0x27d4eb2d) ^
        Math.imul(idx + 1, 0x165667b1) ^
        (kind === 'town' ? 0x517cc1b7 : 0)) >>>
        0,
    ),
    skill = 55 + Math.floor(r() * 38),
    integrity = 50 + Math.floor(r() * 46),
    style = SOCIETY_STYLES[Math.floor(r() * SOCIETY_STYLES.length)],
    origin = SOCIETY_ORIGINS[Math.floor(r() * SOCIETY_ORIGINS.length)],
    age = 30 + Math.floor(r() * 27)
  const focus =
    integrity >= 86
      ? '守规矩，重程序'
      : skill >= 86
        ? '能扛事，敢拍板'
        : skill >= 76
          ? '熟悉业务，需要压担子'
          : '有潜力，需要历练'
  return {
    name,
    role: SOCIETY_ROLES[kind][slot],
    skill,
    integrity,
    age,
    style,
    origin,
    focus,
    inspected: !!s.inspections[key],
  }
}

// 每季的人情诱惑。数额与风险都不低，但不会直接改变公共财政。
function makeOffer(s) {
  const r = dice((s.seed ^ Math.imul(s.q + 3, 0x9e3779b9) ^ 0x6d2b79f5) >>> 0)
  const templates = [
    {
      title: '一盒“茶叶”',
      source: '企业负责人',
      story: '河湾镇一家企业的负责人约你在办公室坐坐。临走时留下一个茶叶盒，说“项目上的事，还要麻烦书记多关心”。盒子比茶叶重。',
      risk: 22,
    },
    {
      title: '中标后的“感谢”',
      source: '工程承包人',
      story: '一处刚中标的工程，承包人托人带话，说想请你周末“吃顿便饭”，顺便送上一张购物卡。话里话外，都是“以后还要多关照”。',
      risk: 28,
    },
    {
      title: '老同学的信封',
      source: '老同学',
      story: '多年不见的老同学来县里看你，聊起孩子上学的事，走时把一个信封塞进档案袋，说只是“家乡的一点心意”。',
      risk: 18,
    },
    {
      title: '考察期间的“心意”',
      source: '一名想动一动的干部',
      story: '组织部正在考察干部。有人托关系找到你，说自己在乡镇干了多年，希望“书记能看见”，临走前放下一个纸袋。',
      risk: 26,
    },
  ]
  const highUnit = s.units.some((u) => u.risk >= 45)
  const t =
    s.projects.length && r() > 0.4
      ? templates[1]
      : highUnit && r() > 0.55
        ? templates[3]
        : highUnit
          ? templates[0]
          : templates[2]
  return {
    title: t.title,
    source: t.source,
    story: t.story,
    amount: 8 + Math.floor(r() * 28),
    risk: t.risk,
    q: s.q,
  }
}
function prepareSociety(s) {
  const p = s.personal
  p.offer = null
  if (s.q < 1 || p.risk >= 95) return
  const pressure =
    0.2 +
    (s.projects.length ? 0.12 : 0) +
    Math.min(0.2, s.units.filter((u) => u.risk >= 45).length * 0.03) +
    Math.min(0.1, s.towns.filter((t) => t.risk >= 55).length * 0.02)
  if (randomAt(s, 900) < pressure) p.offer = makeOffer(s)
}

// 季度末的个人账本、工资与开支、身体风险积累与线索提示。
function societyAdvance(s) {
  for(const org of [...s.units,...s.towns])for(const member of org.team){
    member.tenure=(member.tenure??0)+1
    if(s.q%4===3)member.age++
  }
  const p = s.personal,
    net = p.salary - p.expense
  p.wallet = Number(Math.max(0, p.wallet + net).toFixed(1))
  p.history.push({ q: s.q, reason: '工资与家庭开支', amount: Number(net.toFixed(1)) })
  if (p.risk > 0) p.risk = clamp(p.risk - 1)
  if (p.risk < 50) p.warned = false
  if (p.risk >= 60 && !p.warned) {
    p.warned = true
    s.discipline.warnings++
    change(s, '县纪委监委收到关于个人有关事项的线索', { trust: -2, clean: -2 })
  }
  if (p.offer) p.offer = null
  p.history = p.history.slice(-20)
}

// 人口流动：就业与财政、公共服务、满意度、风险、生态、安全、收入、县域吸引力共同作用。
// 县城和近郊有额外吸引力；结果写入 s.migration，季报和个人/人口面板可查。
function societyMigrate(s, growth) {
  const gap = sum(prospects(s).map((x) => x.gap)),
    rows = s.towns.map((t, i) => {
      const pull=localPull(s,i), job = (t.self - 55) / 6 + (t.skill - 70) / 6,
        mood = (t.mood - 64) / 3,
        service = -gap / 10,
        risk = -(t.risk - 20) / 8,
        eco = (s.eco - 75) / 6,
        safe = (s.safe - 70) / 8,
        income = (s.income - 38000) / 9000,
        growthPull = (growth - 130) / 20,
        county = (s.heart - 65) / 10 + (s.trust - 55) / 25,
        seat = i === 0 ? 25 : i === 1 ? 8 : i < 4 ? -4 : -8,
        noise = (randomAt(s, 410 + i) - 0.5) * 30
      const reasons = [
        ['近期竣工项目',pull],['就业与财政', job],
        ['群众满意度', mood],
        ['公共服务', service],
        ['治理风险', risk],
        ['生态', eco],
        ['安全', safe],
        ['收入水平', income],
        ['经济增速', growthPull],
        ['县域吸引力', county],
        ['县城与近郊', seat],
      ]
        .map(([label, value]) => [label, Number(value.toFixed(1))])
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      return { name: atlas[i][0], move: clamp(Math.round(pull + job + mood + service + risk + eco + safe + income + growthPull + county + seat + noise), -180, 220), pop: t.pop, reasons }
    })
  rows.forEach((row, i) => {
    const t = s.towns[i]
    row.move=clamp(t.pop + row.move, 5000, 250000)-t.pop
    t.pop+=row.move
    t.mood = clamp(t.mood + Math.sign(s.heart - t.mood))
    t.risk = clamp(t.risk + (t.petitions > 6 ? 3 : 1) - Math.round((teamIntegrity(s, 'town', i) - 70) / 8))
    t.self = clamp(t.self + Math.sign(row.move))
    row.pop = t.pop
  })
  return {
    q: s.q,
    total: sum(rows.map((r) => r.move)),
    inflow: sum(rows.filter((r) => r.move > 0).map((r) => r.move)),
    outflow: sum(rows.filter((r) => r.move < 0).map((r) => -r.move)),
    towns: rows,
  }
}

// 个人财物、干部、纪检相关动作。所有代价沿用县域的行动点/交办/库款规则。
function societySpend(s, ap, orders, cost, reason, d, after) {
  const err = permit(s, ap, orders, cost)
  if (err) return err
  s.ap -= ap
  s.orders -= orders
  if (reason !== undefined) change(s, reason, d || {})
  if (after) after()
  return ''
}
function societyAct(s, op, i, j) {
  if (s.end) return '任期已结束'
  const p = s.personal
  if (op === 'takeOffer') {
    if (!p.offer) return '当前没有人情请托'
    const offer = p.offer
    return societySpend(s, 0, 0, 0, '收下' + offer.title + ' · ' + offer.amount + ' 万', { clean: -2, co: -1 }, () => {
      p.wallet = Number((p.wallet + offer.amount).toFixed(1))
      p.illicit = Number((p.illicit + offer.amount).toFixed(1))
      p.risk = clamp(p.risk + offer.risk)
      p.offer = null
      p.history.push({ q: s.q, reason: '收下' + offer.title, amount: offer.amount })
    })
  }
  if (op === 'declineOffer') {
    if (!p.offer) return '当前没有人情请托'
    const offer = p.offer
    return societySpend(s, 0, 0, 0, '退回' + offer.title, {}, () => {
      p.offer = null
      p.history.push({ q: s.q, reason: '退回' + offer.title, amount: 0 })
    })
  }
  if (op === 'reportOffer') {
    if (!p.offer) return '当前没有人情请托'
    const offer = p.offer
    return societySpend(s, 0, 0, 0, '向组织报告' + offer.title, { clean: 1, trust: 1, co: -1 }, () => {
      p.offer = null
      p.risk = clamp(p.risk - 2)
      p.history.push({ q: s.q, reason: '报告并上交' + offer.title, amount: 0 })
    })
  }
  if (op === 'buyHouse' || op === 'buyCar') {
    const cost = op === 'buyHouse' ? 80 : 18
    if (op === 'buyHouse' && p.house) return '已有住房'
    if (op === 'buyCar' && p.car) return '已有车辆'
    if (p.wallet < cost) return '个人存款不足'
    return societySpend(s, 0, 0, 0, op === 'buyHouse' ? '购置住房' : '购置车辆', { stress: op === 'buyHouse' ? -6 : -3 }, () => {
      p.wallet = Number((p.wallet - cost).toFixed(1))
      if (op === 'buyHouse') p.house = true
      else p.car = true
      p.history.push({ q: s.q, reason: op === 'buyHouse' ? '购置住房' : '购置车辆', amount: -cost })
    })
  }
  if (op === 'confess') {
    if (p.illicit <= 0) return '没有需要退缴的违纪所得'
    if (p.wallet < p.illicit) return '个人存款不足，无法全额退缴'
    return societySpend(s, 1, 0, 0, '主动说明并退缴违纪款', { clean: 2, trust: -1, co: -1 }, () => {
      p.wallet = Number((p.wallet - p.illicit).toFixed(1))
      p.history.push({ q: s.q, reason: '退缴违纪款', amount: -p.illicit })
      p.illicit = 0
      p.risk = clamp(p.risk - 30)
      p.warned = false
    })
  }
  if (op === 'inspect') {
    if (!Number.isInteger(i) || !Number.isInteger(j)) return '无效人选'
    const { kind, idx, slot } = unpackTarget(i)
    if (kind === 'unit' && slot === 0) return '局长任免请按现行程序办理'
    if (slot < 0 || slot > 3) return '无效岗位'
    const key = candidateKey(s, kind, idx, slot, j)
    if (s.inspections[key]) return '该人选已完成考察'
    const c = candidateFor(s, kind, idx, slot, j)
    return societySpend(s, 0, 1, 0, '组织部考察 · ' + societyTitle(kind, idx) + ' · ' + c.name, {}, () => {
      s.inspections[key] = true
    })
  }
  if (op === 'appointCadre') {
    if (!Number.isInteger(i) || !Number.isInteger(j)) return '无效人选'
    const { kind, idx, slot } = unpackTarget(i)
    if (kind === 'unit' && slot === 0) return '局长任免请按现行程序办理'
    if (slot < 0 || slot > 3) return '无效岗位'
    const key = candidateKey(s, kind, idx, slot, j)
    if (!s.inspections[key]) return '请先完成组织部考察'
    const c = candidateFor(s, kind, idx, slot, j),
      team = teamOf(s, kind, idx)
    if (team.some((m) => m.name === c.name)) return '该人选已在班子中'
    return societySpend(s, 1, 0, 0, '县委常委会研究 · ' + societyTitle(kind, idx) + ' · ' + c.name + '任' + SOCIETY_ROLES[kind][slot], {}, () => {
      team[slot] = { ...c, tenure:0, role: SOCIETY_ROLES[kind][slot], inspected: true }
      if (slot === 0 && kind === 'town') s.towns[idx].head = c.name
      refreshTeamSkill(s, kind, idx)
      s.cadreSerial++
    })
  }
  if (op === 'talk' || op === 'patrol') {
    if (!Number.isInteger(i)) return '无效目标'
    const { kind, idx } = unpackTeam(i)
    const obj = kind === 'unit' ? s.units[idx] : s.towns[idx]
    if (!obj) return '无效目标'
    const key = op + ':' + i
    if (s.worked.includes(key)) return '本季已对该对象开展过这项工作'
    const title = societyTitle(kind, idx) + ' · ' + (kind === 'unit' ? obj.head : obj.head || atlas[idx][2])
    if (op === 'talk')
      return societySpend(s, 1, 0, 0, '廉政谈话 · ' + title, { clean: 1, co: -1 }, () => {
        obj.risk = clamp(obj.risk - 8)
        s.worked.push(key)
        s.discipline.talks++
      })
    return societySpend(s, 0, 1, 450, '专项巡察 · ' + title, { cash:-450, clean: 2, co: -1 }, () => {
      obj.risk = clamp(obj.risk - 18)
      s.worked.push(key)
      s.discipline.patrols++
    })
  }
  return '本季无法办理，请检查条件'
}
