const screens=[['city','市政','town'],['market','商业','shop'],['industry','工业','factory'],['staff','官员','people'],['audit','廉政','policy']]
const planLabels={
 retail:['平价供应','市价经营','精品经营'],
 route:['保供优先','内外平衡','出口优先'],
 shift:['低负荷 72%','常规 100%','加班 125%'],
 oversight:['精简巡查','常规监督','全程监督']
}
function plans(key){
 return '<div class="tabs">'+planLabels[key].map((name,i)=>btn(key+':'+i,name,a.city[key]===i?'active':'',!!a.end)).join('')+'</div>'
}
function tiles(list){
 return '<div class="tiles">'+list.map(([k,v,u=''])=>'<div><small>'+k+'</small><strong>'+v+'<em>'+u+'</em></strong></div>').join('')+'</div>'
}
function trend(key,name,unit){
 let past=a.city.history.slice(-8)
 if(!past.length)return '<p>首季结算后，这里将显示最近八季的'+name+'。</p>'
 let high=Math.max(1,...past.map(r=>r[key]))
 return '<div class="trend"><h3>'+name+' <small>（'+unit+'）</small></h3><div>'+past.map(r=>'<div title="'+date(r.q)+'"><b>'+r[key]+'</b><i style="height:'+Math.round(45*r[key]/high)+'px"></i><small>'+(Math.floor(r.q/4)+1)+seasons[r.q%4]+'</small></div>').join('')+'</div></div>'
}
function cityView(r){
 const f=r.flow, alerts=warnings(a,f)
 return tiles([['在岗人数',fmt(f.employed),'人'],['岗位空缺',fmt(f.jobs-f.employed),'个'],['待业人数',fmt(r.lost),'人']])+
 '<div class="dispatch">'+(alerts.length&&!a.end?alerts.map(([go,t])=>btn(go,t+'  〉','issue')).join(''):'<b>'+(a.end?'任期已结束，可查阅下方季度记录。':'当前各项服务运转正常')+'</b>')+'</div>'+
 btn('fire','消防覆盖 '+(f.grid.used.length-f.grid.exposed.length)+' / '+f.grid.used.length+' 格　·　应急支出 '+f.grid.fireCost+' 万　查看范围 〉')+
 '<div class="between"><h3>公共服务</h3><small>需求 / 容量 · 点击扩建</small></div><div class="services">'+
 serviceNames.map((title,i)=>{
 const j=serviceBuilds[i],rate=f.needs[i]/f.capacity[i],state=rate>1?'bad':rate>.9?'tight':''
 return btn('zone:'+builds[j][0],'<span class="between"><b>'+title+'</b><span>'+f.needs[i]+' / '+f.capacity[i]+'</span></span><span class="meter"><i style="width:'+clamp(rate*100)+'%"></i></span><small>'+(state==='bad'?'缺口 '+(f.needs[i]-f.capacity[i]):'余量 '+(f.capacity[i]-f.needs[i]))+' · '+builds[j][1]+' 〉</small>','service '+state)
 }).join('')+'</div><p>以上为游戏容量单位。夏季水电需求和冬季用电量上升。水电不足限制生产，堵车影响销售与外运，环卫超载损害生态。各项短缺都会影响民心和迁入。</p>'+
 wrap(row('住房使用',fmt(a.pop)+' / '+fmt(r.cap))+row('本季预计民心变化（不含政务）',signed(r.mood))+row('本季潜在迁入（不含政务）',signed(r.growth)+' 人'))+
 '<div class="actions">'+btn('zone:5','市政建设','btn fill')+btn('stats','季末预估','btn fill')+btn('policy','公共政策','btn fill')+'</div>'+trend('coverage','最低服务覆盖率','%')
}
function marketView(f){
 return tiles([['消费需求',f.demand,'批'],['实际零售',f.sold,'批'],['未满足',f.short,'批']])+
 wrap(row('商铺预计利润',signed(f.shopProfit)+' 万')+row('营业率 · 当前 → 下季',a.city.open+'% → '+f.open+'%'))+
 '<h3>商业定位</h3>'+plans('retail')+
 '<p>平价经营以较低单价刺激需求，每季民心 +2。精品经营单价高、客流少，每季民心 −2。税负、民心、季节和人口也影响客流。亏损会导致商铺歇业和岗位减少，盈利会吸引商户重新开店。</p>'+
 '<h3>货物流向</h3>'+plans('route')+
 '<p>保供优先留出 24 批储备，缺货时最多进口 24 批。平衡模式优先满足本地，最多进口 10 批。出口优先可将四分之一的本地订单让给外销，停止进口。</p>'+
 wrap(row('商铺接待上限',f.retailCap+' 批')+row('本地货物零售 / 进口补货',f.sales+' / '+f.imports+' 批')+row('对外销售',f.exportQty+' 批')+row('零售营业额',f.turnover+' 万')+row('农工销售额',f.wholesale+' 万')+row('服务业营业额',f.services+' 万')+row('工商税收合计（税率 '+a.tax[1]+'%）',f.trade+' 万'))+
 '<div class="actions">'+btn('zone:3','扩建商圈','btn fill')+btn('finance','调整税率','btn fill')+btn('policy','商户纾困','btn fill')+'</div>'+trend('sold','零售销量','批')
}
function industryView(f){
 const c=a.city
 return tiles([['工厂产量',f.production,'批'],['全镇岗位填补率',Math.round(f.staff*100),'%'],['季末库存',f.stock,'批']])+
 wrap(row('生产企业预计利润',signed(f.factoryProfit)+' 万')+row('开工率 · 当前 → 下季',c.active+'% → '+f.active+'%'))+
 '<h3>工厂排班</h3>'+plans('shift')+
 '<p>排班比例影响岗位和水电消耗。减产每季生态 +1，增产 −2。工信局能力、工商税率和用工情况决定实际产量。库存和报废都会产生费用，亏损将压低下季开工率和岗位数。</p>'+
 '<div class="flowline"><b>期初 '+c.stock+'</b><span>＋</span><b>农工 '+(f.food+f.production)+'</b><span>→</span><b>可供 '+(c.stock+f.food+f.production)+'</b></div>'+
 wrap(row('农业供应',f.food+' 批')+row('水 / 电保障率',Math.round(f.cover[0]*100)+'% / '+Math.round(f.cover[1]*100)+'%')+row('本地出库 / 外销出库',f.sales+' / '+f.exportQty+' 批')+row('仓储使用',f.stock+' / '+f.storage+' 批')+row('超容损耗',f.waste+' 批'))+
 '<p>内销和外销共享库存，进口直接供应商铺。没卖出的货物留至下季，超出仓容的部分报废，每损耗 12 批生态 −1。</p>'+
 '<div class="actions">'+btn('zone:4','扩建工厂与仓库','btn fill')+btn('zone:5','水电扩容','btn fill')+btn('policy','稳岗补贴','btn fill')+'</div>'+trend('made','工业产量','批')
}
function staffView(f){
 const c=a.city
 return '<div class="between"><h3>班子成员</h3><b>季薪合计 '+f.pay+' 万</b></div><p>'+(c.appointment?'本季已调整人事。':'每季可调整一个岗位，点击任命或免职立即生效。')+'连续任职每两季能力 +1，上限 100。岗位空缺时按能力 40 代管，涉案期间按 35 计算。更换人选不会清空部门风险。</p>'+
 departments.map(([dept,role,...candidates],i)=>{
 const p=officer(c,i),lock=c.appointment||!!c.cases[i]||!!a.end
 return '<section class="card staff"><div class="row">'+portrait(i+1)+'<div class="fill"><h3>'+dept+' · '+p.name+'</h3><small>'+role+'</small></div>'+btn('appoint:'+(i*3),'免职','btn',lock||c.board[i]<0)+'</div><div class="sub">任职 '+c.tenure[i]+' 季　当前能力 '+p.skill+'　风险 '+c.risk[i]+(c.cases[i]?' · 涉案待查':'')+'</div>'+
 candidates.map(([n,level,ethics,pay],k)=>'<div class="candidate"><b>'+n+'</b><small>能力 '+level+' · 操守 '+ethics+' · 季薪 '+pay+' 万</small>'+btn('appoint:'+(i*3+k+1),k===c.board[i]?'在任':c.banned[2*i+k]>a.q?'停职 '+(c.banned[2*i+k]-a.q)+' 季':'任命','btn '+(k===c.board[i]?'on':''),lock||c.board[i]===k||c.banned[2*i+k]>a.q)+'</div>').join('')+'</section>'
 }).join('')+btn('audit','查看部门风险')
}
function auditView(f){
 const c=a.city
 return tiles([['廉政指数',c.clean],['预计季末',f.clean],['已查办',c.closed,'件']])+
 '<h3>监督力度</h3>'+plans('oversight')+
 '<p>精简、常规、全程监督每季分别支出 0、3、7 万。工程、交易和增产会增加风险。操守和监察室能力越高，风险增长越慢。</p>'+
 '<div class="between"><h3>部门风险 · 当前 → 季末</h3><small>'+(c.checked?'本季已办理':'本季可办理 1 次')+'</small></div>'+
 departments.map(([name],i)=>{
 const v=c.cases[i]
 return '<div class="card"><div class="between"><div class="fill"><b>'+name+'　<span class="'+(f.risk[i]>=55?'neg':'pos')+'">'+c.risk[i]+' → '+f.risk[i]+'</span></b><div class="sub">'+(v?allegations[i]+'，可追回 '+v+' 万':f.opened[i]?'即将触发案件，预计损失 '+f.opened[i]+' 万':'负责人 · '+officer(c,i).name)+'</div></div>'+btn('audit:'+i,v?'核查问责':'审计 8 万',v?'gold':'btn',c.checked||!!a.end||(!v&&a.cash<8))+'</div></div>'
 }).join('')+
 wrap(row('本季监督费用',f.auditCost+' 万')+row('本季预计资金流失',f.leakage+' 万'))+
 '<p>风险达到 75 会触发案件。专项审计清空当前风险，廉政 +3。查实案件将追回涉案款并停职四季，廉政 +6，需另行补任。未结案每季额外损失 4 万、民心 −2、廉政 −3。</p><p class="warn">廉政低于 25 将提前结束任期。期末低于 60 无法通过考核。</p>'+trend('clean','廉政指数','分')
}
function council(page,keep=false){
 const r=report(a),f=r.flow
 const body={city:()=>cityView(r),market:()=>marketView(f),industry:()=>industryView(f),staff:()=>staffView(f),audit:()=>auditView(f)}
 const top='<div class="citynav tabs">'+screens.map(([id,n,ic])=>btn(id,icon(ic,22)+n,id===page?'active':'')).join('')+'</div>'+
 '<div class="budget"><b>'+(a.end?'期末静态测算':date(a.q)+' · 运营预估')+'</b><span>收支 '+signed(r.net)+' 万</span><span>廉政 '+a.city.clean+'</span></div>'
 modal(page,'城市运行中心','town',top+body[page](),keep)
}
function control(go,i){
 if(screens.some(x=>x[0]===go)&&Number.isNaN(i)){council(go);return true}
 if(!['appoint','audit',...Object.keys(planLabels)].includes(go))return false
 if(govern(a,go,i)){render();council(view,true)}
 return true
}
function projectDetails(i,rev){
 const service=serviceInfo[serviceBuilds.indexOf(i)]
 return [service,({21:'覆盖半径 4 格',22:'矿区限定 · 产能 +9 批',23:'林区限定 · 产能 +5 批',0:'农产 +9 批',1:'农产 +14 批',9:'接待 +19 批',10:'外运 +20 批 · 交通 +15',11:'接待 +18 批',12:'产能 +36 批',13:'环卫 +12',14:'产能 +52 批',19:'接待 +45 批',20:'仓容 +70 批 · 外运 +14 批'})[i],rev<0?'季维护 '+(-rev)+' 万':''].filter(Boolean).join('　')
}
function pastCity(q){
 const f=a.city.history.find(v=>v.q===q)
 return f?'<p>工业 '+f.made+' 批 · 零售 '+f.sold+' 批 · 余货 '+f.stock+' 批 · 工商税 '+f.trade+' 万 · 廉政 '+f.clean+'</p>':''
}
