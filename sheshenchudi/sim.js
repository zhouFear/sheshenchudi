let fs=require('fs'),assert=require('assert')
eval(['data','grid','city','engine'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
for(let term of [1,2,3]){
for(let mode of [0,1,2,3]){
let won=0,total=0,score=0,fail=0
for(let i=0;i<500;i++){
let a=fresh(term)
assert(new Set(a.deck.slice(2)).size===18)
while(!a.end){
if(mode===2||mode===3){
a.pol=[true,true,true,false,false,false,false];a.tax=[9,13];a.city.oversight=2
let b=[15,21,18,16,17,5,6,13,21,21,13,5,6][a.q]
let g=a.grid,empty=g.site.map((_,i)=>i).filter(i=>!g.use[i]&&!plotIssue(g,i,1))
if(mode===3){
 a.tax=[10,15];a.pol[4]=true
 if(a.h<75)a.tax[0]=8
}
if(b===21){
 let spots=gridFlow(g).exposed
 let best=-1,score=0
 for(let i of empty){
  let n=spots.reduce((s,j)=>s+Number(dist2(i,j)<=16)*(kind(g,j)===3?3:1),0)
  if(n>score){score=n;best=i}
 }
 if(best>=0)construct(a,b,best)
}else if(b!==undefined){
 let options=empty.filter(i=>!siteIssue(g,b,i)).sort((i,j)=>dist2(j,at(8,4))-dist2(i,at(8,4)))
 if(options.length)construct(a,b,options[0])
}
let wanted=[3,2,1,3,1,2,1,3,1,2,1,3,1,2,1,3,1,2,1,1][a.q]
for(let z of [wanted,...(a.q%2===0?[1]:[2])]){
 const center=z===1?at(6,4):z===2?at(8,6):at(12,6)
 let i=empty.filter(i=>!g.use[i]&&!plotIssue(g,i,z)).sort((i,j)=>dist2(i,center)-dist2(j,center))[0]
 if(i!==undefined&&a.cash>18)plan(a,{[i]:z})
}
}
if(mode>=2){
let j=report(a).flow.risk.findIndex(n=>n>=65)
if(j>=0)govern(a,'audit',j)
}
let initial=a.city.stock,f=report(a).flow
assert.equal(initial+f.production+f.food+f.imports,f.stock+f.sold+f.exportQty+f.waste)
assert(f.stock<=f.storage&&f.stock>=0&&f.sold<=f.demand&&f.sold<=f.retailCap)
a.choice=mode===0||mode===2?0:Math.floor(Math.random()*3)
if(mode===3){
 const value=([_,cash,h,e,m])=>cash+h*(a.h<88?7:2)+e*(a.e<88?7:2)+m*.01
 const choices=incident(a).opts.map(value)
 a.choice=choices.indexOf(Math.max(...choices))
}
let prev=preview(a);settle(a)
for(let k of Object.keys(prev))assert(a[k]===prev[k])
assert(a.h>=0&&a.h<=100&&a.pop<=report(a).cap&&a.q<=20)
}
if(a.q<20)fail++
if(passed(a))won++
if(passed(a)&&met(a)===4)total++
score+=a.score
}
console.log(term,mode,{won,total,fail,score:score/500})
}}
`)
