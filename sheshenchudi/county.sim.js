const fs = require('node:fs'),
  assert = require('node:assert/strict')
const n = Number(process.argv[2] || 500)
console.log(
  '难度 策略 通关/总局 提前结束 平均值（库款 民心 生态 廉政 年收入 预算收入 上级评价 安全） 结局分布',
)
eval(
  ['data', 'grid', 'city', 'engine', 'almanac', 'county', 'society', 'local', 'finance']
    .map((f) => fs.readFileSync(f + '.js', 'utf8'))
    .join('\n') +
    `
for(let diff=0;diff<3;diff++)for(let mode=0;mode<5;mode++){
 let win=0,early=0,means=[0,0,0,0,0,0,0,0],reasons={}
 for(let k=0;k<n;k++){
  const s=start(Math.imul(k+1,2654435761)>>>0,diff)
  const doAction=(...a)=>act(s,...a),seen=new Set()
  while(!s.end){
   const debt=s.debt,pop=population(s)
   const v=s.local.visits
   assert.equal(new Set(v.map(r=>r.unit<0?'t'+r.town:'u'+r.unit)).size,v.length)
   if(!s.q&&mode!==2)assert.equal(doAction('direction',[1,2,0,3,4][mode]),'')
   for(const c of s.cards){assert(!seen.has(c.id));seen.add(c.id)}
   if(annualDue(s))doAction('annual',[1,8,10,2,7][mode])
   if(s.q===0)doAction('policy',[7,0,1,8,5][mode])
   if(s.q===1&&mode!==2)doAction('policy',1)
   if(mode===3||s.co<60)doAction('consult')
   if(mode===4&&s.q%2===0)doAction('audit',s.units.findIndex(u=>u.risk===Math.max(...s.units.map(u=>u.risk))))
   if(s.q%4===2&&s.cash>24000&&mode!==2){
    doAction('file',[1,5,3,2,7][mode]);if(mode===0)doAction('consult')
    doAction('vote');doAction('review');doAction('launch')
   }
   if(mode===2&&s.cash>40000&&s.q%4===1)doAction('repay')
   for(const [i,c] of s.cards.entries()){
    const e=dossier[c.id]
    const value=([,d])=>(d.cash||0)/[1200,1500,360,900,850][mode]+(d.heart||0)*(mode===1?3:1)+(d.eco||0)*2+(d.income||0)/(mode?180:75)+(d.tax||0)/500+(d.safe||0)+(d.clean||0)*(mode===4?4:1)+(d.co||0)*(mode===3?3:1)
    const j=Number(value(e.options[1])>value(e.options[0]))
    if(!s.ap||j&&s.orders&&s.ap===1)doAction('assign',i)
    if(!c.done)doAction('answer',i,j)
   }
   for(const [j,r] of v.entries()){
    if(mode===2)continue
    if(s.ap&&s.cash>24000&&s.local.sites[r.town].type===s.local.focus)assert.equal(doAction('respond',j,0),'')
    else if(s.orders)assert.equal(doAction('respond',j,1),'')
   }
   if(s.ap)doAction('hearing')
   if(s.orders&&s.safe<60)doAction('town',s.q%8)
   if(s.orders)doAction('consult')
   advance(s)
   const l=s.logs[0],b=l.stock
   assert.equal(population(s)-pop,l.movement)
   assert.equal(s.local.sites.length,8)
   assert.equal(sum(s.local.totals),sum(s.local.sites.map(p=>p.finished.length)))
   assert(l.local.sites.every(p=>p.progress>0&&p.progress<=100&&p.last>0))
   assert.equal(s.cash,l.opening+sum(l.ledger.map(x=>x[1])))
   assert.equal(b.before+b.production+b.food+b.imports,b.after+b.sold+b.exported+b.waste)
   assert(s.cash>=0&&s.debt>=0&&s.debt<=debt&&s.q<=20)
   assert(prospects(s).every(p=>p.served<=p.need&&p.served<=p.cap))
  }
  if(s.inspection?.stage==='pending')act(s,'promotion')
  win+=+s.win;early+=+(s.q<20)
  reasons[s.end]=(reasons[s.end]||0)+1
  ;[s.cash,s.heart,s.eco,s.clean,s.income,s.tax,s.trust,s.safe].forEach((x,i)=>means[i]+=x)
 }
 console.log(difficulties[diff],['发展','民生','审慎','协同','廉政'][mode],win+'/'+n,early,means.map(x=>Math.round(x/n)).join(' '),reasons)
}
`,
)
