const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
vm.runInNewContext(
  ['data', 'grid', 'city', 'engine', 'almanac', 'county', 'society', 'local', 'finance']
    .map((f) => fs.readFileSync(f + '.js', 'utf8'))
    .join('\n') +
    `
let s = start(17)
assert.equal(s.units.length, 12)
assert.equal(s.towns.length, 8)
assert(s.units.every((u) => u.team.length === 4 && u.team.every((m) => m.name && m.role)))
assert(s.towns.every((t) => t.team.length === 4 && t.team.every((m) => m.name && m.role)))
assert.equal(s.personal.wallet, 6)
assert.equal(s.personal.risk, 0)
assert.equal(s.migration.q, -1)

// 乡镇党委书记可通过考察、任命直接产生；单位正职仍走原程序。
s = start(7)
const townHead = packTarget('town', 0, 0)
const oldTownHead = s.towns[0].head
assert.equal(act(s, 'inspect', townHead, 0), '')
assert.equal(act(s, 'appointCadre', townHead, 0), '')
assert.notEqual(s.towns[0].head, oldTownHead)
assert.equal(s.cadreSerial, 1)
assert(act(s, 'inspect', packTarget('unit', 0, 0), 0))

// 部门副职可考察、任命；考察前不能任命。
s = start(8)
const deputy = packTarget('unit', 1, 1)
const oldDeputy = teamOf(s, 'unit', 1)[1].name
assert(act(s, 'appointCadre', deputy, 0))
assert.equal(act(s, 'inspect', deputy, 0), '')
assert.equal(act(s, 'appointCadre', deputy, 0), '')
assert.notEqual(teamOf(s, 'unit', 1)[1].name, oldDeputy)
assert(teamOf(s, 'unit', 1)[1].inspected)

// 人情请托：收下增加个人存款和廉政风险；退回不取分文。
s = start(11)
s.personal.offer = { title: '茶叶盒', source: '企业主', story: '测试', amount: 20, risk: 25 }
const beforeClean = s.clean
assert.equal(act(s, 'takeOffer'), '')
assert.equal(s.personal.wallet, 26)
assert.equal(s.personal.illicit, 20)
assert.equal(s.personal.risk, 25)
assert.equal(s.personal.offer, null)
assert(s.clean < beforeClean)
s.personal.offer = { title: '信封', source: '同学', story: '测试', amount: 10, risk: 18 }
assert.equal(act(s, 'declineOffer'), '')
assert.equal(s.personal.wallet, 26)
assert.equal(s.personal.offer, null)

// 主动退缴可降低个人风险；存款不足时不能退缴。
s = start(12)
s.personal.wallet = 30
s.personal.illicit = 20
s.personal.risk = 70
assert.equal(act(s, 'confess'), '')
assert.equal(s.personal.wallet, 10)
assert.equal(s.personal.illicit, 0)
assert.equal(s.personal.risk, 40)
s.personal.illicit = 20
assert(act(s, 'confess'))

// 购房购车使用个人存款，不改变公共库款。
s = start(13)
s.personal.wallet = 100
const beforeCash = s.cash
assert.equal(act(s, 'buyCar'), '')
assert.equal(s.personal.car, true)
assert.equal(s.personal.wallet, 82)
assert.equal(act(s, 'buyHouse'), '')
assert.equal(s.personal.house, true)
assert.equal(s.personal.wallet, 2)
assert.equal(s.cash, beforeCash)

// 人口流动与条件相关；净变化等于乡镇人口变化之和。
s = start(12)
const beforePop = population(s)
advance(s)
assert.equal(population(s) - beforePop, s.migration.total)
assert.equal(s.migration.towns.length, 8)
let bad = start(5), good = start(5)
bad.eco = 20
good.eco = 90
advance(bad)
advance(good)
assert(bad.migration.total < good.migration.total)

// 个人风险过高，会在季度结算时接受审查调查。
s = start(14)
s.personal.risk = 90
advance(s)
assert(s.end.includes('审查调查'))

// 纪委监委的谈话、巡察可降低目标风险。
s = start(15)
s.units[0].risk = 80
const risk0 = s.units[0].risk
assert.equal(act(s, 'talk', packTeam('unit', 0)), '')
assert(s.units[0].risk < risk0)
assert.equal(act(s, 'patrol', packTeam('unit', 0)), '')
assert(s.clean >= 80)

// 旧 v5 存档缺少新字段时自动补齐班子、个人与纪检状态。
s = start(16)
const old = copy(s)
for (const key of ['personal', 'migration', 'cadreNames', 'inspections', 'discipline', 'cadreSerial']) delete old[key]
delete old.units[0].team
delete old.towns[0].team
const migrated = restore(old)
assert(migrated.personal && migrated.units[0].team.length === 4 && migrated.towns[0].team.length === 4)
assert(migrated.cadreNames.length >= 360)
assert.equal(copy(restore(copy(migrated))).q, migrated.q)
console.log('Population, cadres, personal finance and discipline checks passed')
`,
  { assert, structuredClone, console },
)
