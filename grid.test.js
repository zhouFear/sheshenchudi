const fs=require('fs'),assert=require('assert').strict
eval(['data','grid','city','engine'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
const layouts=new Set()
for(let seed=0;seed<3000;seed++){
 let g=newGrid(Math.imul(seed,2654435761)>>>0)
 for(let t=0;t<=5;t++)assert(g.land.includes(t),'missing terrain '+t+' seed '+seed)
 layouts.add(g.land.join(''))
 for(let i=0;i<GN;i++)if(g.site[i]>=0)assert.equal(g.land[i],0,'invalid old town seed '+seed)
 assert.equal(g.land.length,180)
 let river=new Set([g.land.indexOf(3)])
 for(let i of river)for(let j of cardinal[i])if(g.land[j]===3)river.add(j)
 assert.equal(river.size,g.land.filter(v=>v===3).length)
 for(let j of [15,21,18,22,23])assert(findSite(g,j)>=0)
 assert(!siteIssue(g,21,at(10,3)))
}
assert.equal(layouts.size,3000)
let a=fresh(),g=a.grid
const free=g.land.flatMap((t,i)=>!t&&g.site[i]===-1?[i]:[])
assert.deepEqual(g,newGrid(g.seed))
assert(!plan(a,{[g.land.indexOf(3)]:1}))
assert(!plan(a,{[g.land.indexOf(4)]:3}))
assert(!plan(a,Object.fromEntries(free.slice(0,9).map(i=>[i,1]))))
const base=report(a)
assert(plan(a,{[free[0]]:1,[free[1]]:2,[free[2]]:3}))
assert.equal(a.cash,247);assert.equal(report(a).cap,base.cap+260)
assert.equal(gridFlow(g).jobs,230)
assert(!construct(a,21,free[0]))
assert(!construct(a,15,findSite(g,18)))
assert(construct(a,15,findSite(g,15)));assert(report(a).flow.capacity[0]>base.flow.capacity[0])
assert(!construct(a,21,free[3]))
a.choice=0;settle(a);assert.equal(g.placed,0)
assert(construct(a,21,at(8,7)));assert(gridFlow(g).exposed.length<gridFlow(g).used.length)
a.choice=0;settle(a)
let mine=findSite(g,22);assert(construct(a,22,mine))
const ore=g.ore[mine];a.choice=0;settle(a);assert.equal(g.ore[mine],ore-1)
let copy=JSON.parse(JSON.stringify(a));migrate(copy);assert.deepEqual(copy.grid,a.grid)
for(let k=0;k<100;k++){
 let old=fresh();delete old.grid
 old.built=[2,2,2,4,2,2,1,2,2,3,1,2,3,2,2,3,3,3,3,3,2]
 migrate(old)
 old.built.forEach((n,j)=>assert.equal(old.grid.site.filter(v=>v===j).length,n))
}
console.log('3000 random grids, zoning, infrastructure, ore and migration passed')
`)
