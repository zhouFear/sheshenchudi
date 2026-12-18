const clamp=(n,min=0,max=100)=>Math.min(max,Math.max(min,n))
const signed=n=>n>0?'+'+n:''+n
const fmt=n=>n.toLocaleString('zh-CN')
const date=q=>'第 '+(Math.floor(q/4)+1)+' 年 · '+seasons[q%4]
function fresh(term=1){
let deck=[]
for(let i=0;i<4;i++){
let ids=events.map((e,k)=>e.s===i&&k>3?k:-1).filter(k=>k>0)
for(let j=ids.length-1;j>0;j--){let r=Math.floor(Math.random()*(j+1));[ids[j],ids[r]]=[ids[r],ids[j]]}
for(let j=0;j<5;j++)deck[i+4*j]=ids[j]
}
deck[0]=0
return {grid:newGrid(),city:newCity(),order:deck.map((_,i)=>i<2?0:Math.floor(Math.random()*6)),term,q:0,cash:268,pop:8260,h:68,e:76,debt:0,tax:[8,10],built:builds.map(()=>0),pol:policies.map(()=>false),deck,choice:-1,construction:-1,log:[],notes:[],years:[],end:'',score:0}
}
function objectives(a){return [[a.pop,12000+(a.term-1)*750,'常住人口','人','people'],[a.h,82+(a.term-1)*3,'民心','点','heart'],[a.e,78+(a.term-1)*4,'生态','点','leaf'],[a.cash-a.debt,480+(a.term-1)*100,'财政净额','万','coin']]}
function met(a){return objectives(a).filter(([v,t])=>v>=t).length}
function report(a){
let jobs=4250,cap=9100,rev=0,up=0,fee=0,pe=0,ph=0,m=0
a.built.forEach((n,i)=>{let b=builds[i];jobs+=b[4]*n;cap+=b[5]*n;if(b[3]>0)rev+=n*b[3];else up-=n*b[3]})
let [home,biz]=a.tax
let flow=townFlow(a,jobs);jobs=flow.jobs;cap+=flow.grid.homes
let employed=flow.employed,lost=Math.round(a.pop/2)-employed
let income=Math.round(employed*home/1000),trade=flow.trade
let base=Math.round(a.pop*.004)+11+(a.term-1)*4,interest=Math.ceil(a.debt*.04)
a.pol.forEach((on,i)=>{if(on)fee+=policies[i][1]})
if(a.pol[0]){ph+=2;m+=45}
if(a.pol[1])pe+=3
if(a.pol[2])m+=160
if(a.pol[3]){ph--;pe--}
if(a.pol[4]){pe++;fee-=3*(a.built[12]+a.built[14])}
let net=income+trade-up-fee-base-interest-flow.pay-flow.leakage-flow.auditCost-flow.grid.fireCost
let eco=flow.eco+pe-1-a.built[12]-Math.floor(a.built[14]/2)+a.built[13]
let mood=flow.mood+ph+clamp(8-home,-8,2)-Math.ceil(lost/240)-(a.e<55?3:a.e>=85?1:0)-(a.pop>=cap?2:0)-(a.cash<0?3:0)
let growth=Math.round(flow.growth+154+(a.h-65)*4+(a.e-65)*2+(10-biz)*25+m-lost*.65)
return {flow,jobs,cap,rev,up,fee,base,interest,income,trade,net,eco,mood,growth,lost}
}
// 相关设施会改变某些事件的解决方式，在界面及结算中共用同一套结果
function incident(a){
const id=a.deck[Math.min(19,a.q)],e=events[id],opts=e.opts.map(o=>o.slice())
const pairs=[null,[0,0],[10,0],[10,1],[0,0],[6,0],[11,0],[8,0],[8,0],[7,0],[9,0],[8,0],[13,0],[1,0],[6,0],[10,0],[9,0],[14,0],[6,0],[4,0],[2,0],[0,0],[7,0],[5,0],[9,0],[4,0],[2,0],[8,0],[10,0],[12,0]]
let extra=''
if(pairs[id]){
let [b,k]=pairs[id]
if(a.built[b]){
let o=opts[k]
if(o[1]<0){let n=Math.min(-o[1],10);o[1]+=n;extra=builds[b][1]+'可节省 '+n+' 万'}
else{o[1]+=12;extra=builds[b][1]+'可增收 12 万'}
extra='「'+o[0]+'」'+extra+'（已计入）'
}}
let order=['012','021','102','120','201','210'][a.order?.[a.q]||0]
return {...e,opts:[...order].map(i=>opts[i]),extra}
}
function preview(a){
let r=report(a), [,cash,h,e,m]=incident(a).opts[a.choice]||['',0,0,0,0]
let delta=clamp(r.growth+m,-Math.min(650,a.pop-2000),Math.min(r.cap-a.pop,Math.max(0,(r.jobs+200)*2-a.pop)))
return {cash:a.cash+r.net+cash,h:clamp(a.h+r.mood+h),e:clamp(a.e+r.eco+e),pop:a.pop+delta}
}
function canBuild(a,i){
let b=builds[i]
return a.end?'任期已结束':a.construction>=0?'本季已建造':a.built[i]>=b[8]?'已达上限':a.cash<b[2]?'资金不足':''
}
function construct(a,i,cell=findSite(a.grid,i)){
if(canBuild(a,i)||siteIssue(a.grid,i,cell))return false
a.grid.site[cell]=i
let b=builds[i];a.built[i]++;a.cash-=b[2];a.h=clamp(a.h+b[6]);a.e=clamp(a.e+b[7]);a.construction=i;a.notes.push(address(cell)+' 建成'+b[1]+'（−'+b[2]+' 万）');return true
}
function passed(a){return a.q===20&&met(a)>=3&&a.city.clean>=60&&!a.end.includes('危机')&&a.end!=='民心流失'}
function settle(a){
if(a.choice<0||a.end)return
let ev=incident(a),opt=ev.opts[a.choice],last=preview(a),r=report(a)
if(!a.q)a.deck[1]=a.choice+1
postCity(a,r)
a.grid.placed=0
a.grid.site.forEach((j,i)=>{if(j===22&&a.grid.ore[i]>0&&!--a.grid.ore[i])a.notes.push(address(i)+' 矿藏耗尽，停止增产')})
a.log.unshift({q:a.q,t:ev.t,name:opt[0],notes:a.notes,net:r.net,event:opt[1],d:[last.cash-a.cash,last.pop-a.pop,last.h-a.h,last.e-a.e]})
Object.assign(a,last,{choice:-1,construction:-1,notes:[],q:a.q+1})
if(a.q%4===0)a.years.push({pop:a.pop,cash:a.cash-a.debt,h:a.h,e:a.e,clean:a.city.clean})
let completed=met(a)
a.score=Math.round(objectives(a).reduce((sum,[v,t])=>sum+clamp(v/t,0,1)*20+(v>=t?5:0),0))
a.score=Math.max(0,a.score-Math.ceil(Math.max(0,75-a.city.clean)/2))
a.end=a.city.clean<25?'廉政危机':a.q===20&&a.city.clean<60?'廉政未达标':a.cash< -100?'财政危机':a.h<20?'民心流失':a.e<15?'生态危机':a.q===20?['重整旗鼓','艰难守成','平稳交接','履职出色','溪桥典范'][completed]:''
if(a.end&&a.q<20)a.score=Math.floor(a.score*a.q/20)
}

