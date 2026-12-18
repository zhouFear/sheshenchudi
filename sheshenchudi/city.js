// 能力、操守、季度薪酬。每个部门有两名可选负责人。
const departments=[
 ['市政局','提升水电、道路与环卫容量',['许青禾',76,91,2],['陈攀',96,55,3]],
 ['商务局','提升商铺接待量与外销额度',['方知远',77,87,2],['陆珊',95,60,3]],
 ['工信局','提高工厂生产效率',['宋墨',78,85,2],['顾明川',98,53,3]],
 ['监察室','降低各部门的风险增量',['严秋',75,96,2],['江一帆',94,76,4]]
]
const allegations=['工程验收单重复报账','摊位费未如实入账','采购合同虚增运费','巡查差旅费异常']
const serviceNames=['供水','电力','交通','环卫','医疗','教育']
const serviceBuilds=[15,16,17,18,5,6]
const serviceInfo=['供水 +55','供电 +65','通行量 +60','处理量 +55','医疗容量 +45','学位容量 +60']
const newCity=()=>({
 open:100,active:100,banned:Array(8).fill(0),stock:18,clean:82,shift:1,retail:1,route:1,oversight:1,
 board:[0,0,0,0],tenure:[0,0,0,0],risk:[16,22,28,10],
 cases:[0,0,0,0],closed:0,appointment:false,checked:false,history:[]
})
function migrate(a){
 a.city={...newCity(),...a.city}
 while(a.pol.length<policies.length)a.pol.push(false)
 while(a.built.length<builds.length)a.built.push(0)
 mapLegacy(a)
 return a
}
function officer(c,i){
 const k=c.board[i]
 const [name,level,ethics,pay]=k<0?['暂时空缺',40,60,0]:departments[i][2+k]
 const skill=c.cases[i]?35:Math.min(100,level+Math.floor(c.tenure[i]/2))
 return {name,level,skill,ethics,pay}
}
function govern(a,cmd,n){
 const c=a.city
 if(a.end||!Number.isInteger(n))return false
 if(['shift','route','retail','oversight'].includes(cmd)&&n>=0&&n<=2){c[cmd]=n;return true}
 if(cmd==='appoint'&&n>=0&&n<12){
  const i=Math.floor(n/3),k=n%3-1
  if(c.appointment||c.cases[i]||c.board[i]===k||(k>=0&&c.banned[2*i+k]>a.q))return false
  c.board[i]=k;c.tenure[i]=0;c.appointment=true
  a.notes.push(departments[i][0]+(k<0?'负责人免职':'任命'+officer(c,i).name))
  return true
 }
 if(cmd==='audit'&&n>=0&&n<4&&!c.checked){
  const recovery=c.cases[n],cost=recovery?0:8
  if(a.cash<cost&&cost)return false
  a.cash+=recovery-cost
  c.risk[n]=0;c.checked=true
  c.clean=clamp(c.clean+(recovery?6:3))
  if(recovery){
   if(c.board[n]>=0)c.banned[2*n+c.board[n]]=a.q+4
   c.cases[n]=0;c.board[n]=-1;c.tenure[n]=0;c.closed++
   a.notes.push(departments[n][0]+'查实问责，追回 '+recovery+' 万，负责人停职')
  }else a.notes.push(departments[n][0]+'专项审计（−8 万）')
  return true
 }
 return false
}
// 纯函数。预估、实际结算及税率试算都使用同一个期初库存。
function townFlow(a,positions){
 const c=a.city,b=a.built,[civil,biz,ind,watch]=departments.map((_,i)=>officer(c,i))
 const season=Math.min(a.q,19)%4
 const grid=gridFlow(a.grid)
 positions+=grid.jobs
 const size=a.pop/100, load=[.72,1,1.25][c.shift], price=[.86,1,1.2][c.retail]
 const industry=80+grid.industry+b[12]*36+b[14]*52
 const shops=104+grid.retail+b[9]*19+b[11]*18+b[19]*45+(a.pol[3]?12:0)
 const demand=Math.round(size*1.12*[.96,1.04,1,1.13][season]*(1+(8-a.tax[0])*.023)*[1.13,1,.84][c.retail]*(.85+a.h*.002))
 const factoryJobs=850+grid.ind*140+700*b[12]+960*b[14],shopJobs=980+grid.com*90+330*b[9]+480*b[19]+420*b[11]
 const jobs=Math.round(positions+factoryJobs*((1+(load-1)*.65)*c.active/100-1)+shopJobs*(c.open/100*(1-clamp(1-demand/shops,0,.5)*.5)-1))
 const workers=Math.round(a.pop/2),employed=Math.min(workers,jobs),staff=employed/jobs
 const run=industry*c.active/100*load*(.24+.76*staff)
 const needs=[size*.82+run*.25+(season===1?9:0),size*.78+run*.4*(a.pol[4] ? .75 : 1)+(season===1||season===3?8:0),
  size*.78+run*.27+demand*.13-(a.pol[0]?12:0),size*.78+run*.29,size,size].map(Math.ceil)
 const capacity=[82+b[15]*55,116+b[16]*65,119+b[17]*60+15*b[10],82+b[18]*55+12*b[13],102+45*b[5],107+60*b[6]]
 .map((v,i)=>Math.round(v*(i<4?1+(civil.skill-75)*.004:1)))
 const cover=needs.map((v,i)=>Math.min(1,capacity[i]/v))
 const deficit=cover.reduce((sum,v)=>sum+1-v,0)
 const available=Math.min(cover[0],cover[1])
 const production=Math.round(run*available*(1+(ind.skill-75)*.007)*(1+(10-a.tax[1])*.012))
 const food=Math.round((18+9*b[0]+14*b[1])*(season===2?1.35:1)*cover[0]*(.5+staff*.5))
 const supply=c.stock+production+food
 const market=1+(biz.skill-75)*.006
 const retailCap=Math.round(shops*c.open/100*market*(.35+.65*staff)*cover[2]*Math.min(1,.5+available*.5))
 const customers=Math.min(retailCap,demand)
 const freight=Math.round((32+20*b[10]+14*b[20])*cover[2]*market)
 const exportQty=Math.min(freight,Math.max(0,supply-[customers+24,customers,Math.ceil(customers*.75)][c.route]))
 const sales=Math.min(customers,supply-exportQty)
 const imports=Math.min(customers-sales,[24,10,0][c.route])
 const sold=sales+imports,short=demand-sold
 const storage=60+70*b[20],remaining=supply-sales-exportQty
 const stock=Math.min(storage,remaining),waste=remaining-stock
 // 零售与本地生产分别计增值，进口商品只在本地形成零售收入。
 const turnover=Math.round(sold*2.05*price)
 const wholesale=Math.round(sales*1.65+exportQty*2.45)
 const services=Math.round(employed*.026+45*b[10]+25*b[11]+10*b[9]+16*b[19])
 const trade=Math.round((turnover+wholesale+services)*a.tax[1]/100)
 // 盈亏以万元计。企业利润归企业，地方财政只计税收和补贴。
 const margin=1-a.tax[1]/100
 const shopProfit=Math.round(turnover*margin-sold*1.13-imports*.32-shops*c.open/100*.46+(a.pol[5]?9:0))
 const factoryProfit=Math.round(wholesale*margin-production*1.02-food*.8-industry*c.active/100*.44-waste*.6-stock*.08+(a.pol[6]?12:0))
 const nextRate=(v,profit)=>clamp(v+clamp(Math.round(profit/4),-9,6),55,100)
 const open=nextRate(c.open,shopProfit),active=nextRate(c.active,factoryProfit)
 const pay=c.board.reduce((s,_,i)=>s+officer(c,i).pay,0)
 const auditCost=[0,3,7][c.oversight]
 const pressure=[a.construction>=0?8:1,Math.floor(sold/40)+(a.pol[3]?4:0),Math.floor(production/36)+(load>1?4:0),1]
 const risk=c.risk.map((v,i)=>{
  const p=officer(c,i)
  if(c.cases[i])return 100
  if(c.board[i]<0)return Math.max(0,v-2)
  return clamp(v+Math.round((100-p.ethics)*.3+pressure[i]+2-[0,6,11][c.oversight]-(watch.skill-70)*.13))
 })
 const opened=risk.map((v,i)=>!c.cases[i]&&v>=75?12+Math.round(pressure[i]*1.5):0)
 const pending=c.cases.filter(Boolean).length
 const leakage=opened.reduce((sum,n)=>sum+n,0)+pending*4+Math.floor(risk.reduce((s,v)=>s+v,0)/85)
 const clean=clamp(c.clean+[ -2,0,2 ][c.oversight]-pending*3-opened.filter(Boolean).length*8-risk.filter(v=>v>=55).length)
 const mood=grid.mood+Math.round(-deficit*7-short/demand*12+(1-c.retail)*2-(clean<60?3:0)-pending*2)
 const growth=grid.growth+Math.round(-deficit*210-short*3+(clean-75)*1.5)
 const eco=grid.eco-Math.ceil((1-cover[3])*8)-Math.floor(waste/12)-(c.shift===2?2:c.shift===0?-1:0)
 return {grid,open,active,shopProfit,factoryProfit,jobs,employed,staff,capacity,needs,cover,deficit,demand,retailCap,production,food,exportQty,imports,sales,sold,short,storage,stock,waste,turnover,wholesale,services,trade,pay,auditCost,risk,opened,leakage,clean,mood,growth,eco}
}
function postCity(a,r){
 const c=a.city,f=r.flow
 c.history.push({q:a.q,sold:f.sold,made:f.production,trade:f.trade,clean:f.clean,stock:f.stock,loss:f.leakage,short:f.short,coverage:Math.round(Math.min(...f.cover)*100),jobs:f.employed})
 c.open=f.open;c.active=f.active;c.stock=f.stock;c.clean=f.clean;c.risk=f.risk
 f.opened.forEach((v,i)=>{
  if(v){c.cases[i]=v;a.notes.push(departments[i][0]+'发现线索：'+allegations[i]+'，待核查')}
  if(c.board[i]>=0&&!c.cases[i])c.tenure[i]++
 })
 c.checked=false;c.appointment=false
}
function warnings(a,f){
 const c=a.city,list=[]
 c.cases.forEach((v,i)=>{if(v)list.push(['audit',departments[i][0]+'有待查案件，尽快核查追回资金'])})
 f.opened.forEach((v,i)=>{if(v)list.push(['audit',departments[i][0]+'风险过高，建议本季专项审计'])})
 if(f.clean<60)list.push(['audit','廉政低于考核要求，提高监督力度'])
 f.cover.forEach((v,i)=>{if(v<1)list.push(['zone:'+builds[serviceBuilds[i]][0],serviceNames[i]+'不足，建议建设'+builds[serviceBuilds[i]][1]])})
 if(f.grid.exposed.length)list.push(['fire','消防盲区 '+f.grid.exposed.length+' 格，本季应急支出 '+f.grid.fireCost+' 万'])
 if(f.grid.noise)list.push(['brush:1','有 '+f.grid.noise+' 格住宅受工业或垃圾处理厂影响'])
 if(f.short>5)list.push([f.retailCap<f.demand?'market':'industry','商品缺口 '+f.short+' 批，'+(f.retailCap<f.demand?'增加商业接待量':'提高产量或优先内销')])
 if(f.waste)list.push(['industry','仓库溢出 '+f.waste+' 批，可减产或增加外销'])
 if(f.open<c.open)list.push(['market','商铺预计亏损，下季营业率降至 '+f.open+'%'])
 if(f.active<c.active)list.push(['industry','生产端预计亏损，下季开工率降至 '+f.active+'%'])
 if(c.board.includes(-1))list.push(['staff','有部门缺少负责人，请及时补任'])
 return list
}
