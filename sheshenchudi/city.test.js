const fs=require('fs'),assert=require('assert').strict
eval(['data','grid','city','engine'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
let a=fresh(),f=()=>report(a).flow
delete a.city;a.built.length=15;a.built[3]=1
migrate(a);assert.equal(a.built[3],1);assert.equal(a.built.length,24)
let low=f().production
assert(govern(a,'shift',2));assert(f().production>low)
a.pop=13000;a.built[12]=2
assert(f().cover[1]<1)
let cap=f().cover[1];construct(a,16);assert(f().cover[1]>cap)
a=fresh();let prev=f().demand
govern(a,'retail',0);assert(f().demand>prev)
govern(a,'route',0);let stock=f().stock
govern(a,'route',2);assert(f().stock<stock)
let value=f().production
assert(govern(a,'appoint',8));assert(f().production>value)
assert(!govern(a,'appoint',1))
a.city.risk[2]=74;a.choice=0;a.city.oversight=0
let flow=f(),expected=preview(a)
assert(flow.opened[2]);settle(a)
assert.equal(a.city.stock,flow.stock);assert.equal(a.cash,expected.cash)
assert(!govern(a,'appoint',7))
let money=a.cash
assert(govern(a,'audit',2));assert.equal(a.cash,money+flow.opened[2]);assert(!govern(a,'audit',2))
assert.equal(a.city.board[2],-1);assert(!govern(a,'appoint',8));assert(govern(a,'appoint',7))
assert.equal(a.city.history.length,1)
a=fresh();a.city.clean=24;a.choice=2;settle(a);assert.equal(a.end,'廉政危机')
assert(!govern(a,'shift',0))
a=fresh();a.q=19;a.choice=0;a.cash=1000;a.h=100;a.e=100;a.city.clean=50
settle(a);assert.equal(a.end,'廉政未达标');assert(!passed(a))
a=fresh();a.built[19]=3;a.city.retail=0;a.tax=[16,16]
assert(f().shopProfit<0);assert(f().open<100)
let profit=f().shopProfit;a.pol[5]=true;assert.equal(f().shopProfit,profit+9)
a=fresh();a.built[12]=3;a.city.shift=2;a.city.route=0
assert(f().factoryProfit<0);assert(f().active<100)
let jobs=f().jobs;a.city.active=65;assert(f().jobs<jobs)
console.log('City regression checks passed')
`)
