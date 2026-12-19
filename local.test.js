const assert = require('node:assert/strict'),
  fs = require('node:fs')
const model = ['data', 'grid', 'city', 'engine', 'almanac', 'county', 'society', 'local', 'finance']
eval(
  model.map((f) => fs.readFileSync(f + '.js', 'utf8')).join('\n') +
    `
let s = start(81)
assert.equal(s.ap, 6)
assert.equal(s.orders, 3)
assert.deepEqual(s, start(81))
assert.equal(s.local.sites.length, 8)
const old = copy(s)
delete old.local
old.ap = 1
old.orders = 0
const upgraded = restore(old)
assert.equal(upgraded.ap, 4)
assert.equal(upgraded.orders, 1)
assert.deepEqual(upgraded, restore(copy(upgraded)))
const broken = copy(s)
broken.local.sites[1].progress = -3
assert.throws(() => restore(broken))
const ok = (...args) => assert.equal(act(s, ...args), '')
const deny = (...args) => {
  const before = copy(s)
  assert(act(s, ...args))
  assert.deepEqual(before, s)
}
deny('direction', 10)
ok('direction', 2)
deny('direction', 1)
deny('respond', 0, 9)
const cash = s.cash
ok('respond', 0, 0)
assert.equal(s.ap, 5)
assert(s.cash < cash)
deny('respond', 0, 1)
ok('respond', 1, 1)
assert.equal(s.orders, 2)
const other = restore(copy(s))
advance(other)
advance(s)
assert.deepEqual(s, other)
assert(s.local.sites.every((p) => p.progress > 0))
assert.equal(s.logs[0].local.sites.length, 8)
assert.equal(s.logs[0].local.visits[0].choice, 0)
s = start(17)
s.cash = 10
deny('respond', 0, 0)
s.cash = 45000
s = start(19)
const t = s.local.visits[0].town
ok('inspect', 1000 + t * 10, 0)
ok('appointCadre', 1000 + t * 10, 0)
assert.equal(presenter(s, s.local.visits[0]), s.towns[t].head)
s = start(44)
const dept = s.local.visits[1],
  leader = s.units[dept.unit]
leader.suspended = true
assert.equal(presenter(s, dept), leader.team[1].name + '（代）')
const neutral = copy(s)
ok('direction', 1)
const directed = progressLocal(s),
  base = progressLocal(neutral)
assert.equal(directed.sites[1].last - base.sites[1].last, 8)
assert.equal(directed.sites[0].last - base.sites[0].last, -4)
s = start(33)
s.local.sites[0].progress = 99
const initialBonus = s.bonus[0]
advance(s)
assert.equal(s.logs[0].local.sites[0].progress, 100)
assert.equal(s.local.sites[0].progress, 0)
assert.notEqual(s.local.sites[0].type, 2)
assert.equal(s.bonus[0], initialBonus + 2)
assert.equal(localPull(s, 0), 16)
assert.equal(s.migration.towns[0].reasons.find(([key]) => key === '近期竣工项目')[1], 16)
assert.deepEqual(restore(copy(s)), copy(s))
const badLog = copy(s)
badLog.logs[0].local.visits[0].unit = 999
assert.throws(() => restore(badLog))
s.q = 4
assert.equal(localPull(s, 0), 0)
for (let run = 1; run <= 20; run++) {
  s = start(run, 0)
  const towns = new Set(),
    units = new Set()
  for (let q = 0; q < 12; q++) {
    const v = s.local.visits
    assert(v.length >= 2 && v.length <= 3)
    for (const r of v) {
      const same = (prev) => prev.unit === r.unit && (r.unit >= 0 || r.town === prev.town)
      const earlier = s.logs.find((l) => l.local.visits.some(same))?.local.visits.find(same)
      if (earlier) assert.notEqual(earlier.problem, r.problem)
    }
    assert.equal(v[0].unit, -1)
    assert(v[1].unit >= 0)
    for (const r of v) r.unit < 0 ? towns.add(r.town) : units.add(r.unit)
    if (annualDue(s)) ok('annual', 3)
    for (let i = 0; i < 3; i++) ok('answer', i, 0)
    if (q % 2 === 0) ok('audit', q % 12)
    advance(s)
    assert(!s.end)
    const l = s.logs[0]
    assert.equal(s.cash, l.opening + sum(l.ledger.map((x) => x[1])))
    assert(l.local.visits.every((r) => r.choice === 2))
    assert(s.towns.every((t) => t.team.every((m) => Number.isFinite(m.tenure))))
  }
  assert.equal(towns.size, 8)
  assert.equal(units.size, 12)
  assert(s.local.sites.every((p) => p.finished.length > 0))
}
console.log('Quarterly resources, leader rotation, local works, migration and replay passed')
`,
)
