const $=id=>document.getElementById(id),btn=(go,label,cls='btn',disabled=false)=>'<button class="'+cls+'" data-go="'+go+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const row=(name,v)=>'<div class="between"><span>'+name+'</span><b>'+v+'</b></div>',wrap=html=>'<div class="sheet">'+html+'</div>'
let key='xiqiao.v3',a,record=[],sound=true,saved=true,timer,ctx,zone=5,draft,view='',zoom=1,x=0,y=0
try{let v=JSON.parse(localStorage.getItem(key)||localStorage.getItem('xiqiao.v2')||localStorage.getItem('xiqiao.v1'));if(v){a=v.a;record=v.record;sound=v.sound}}catch{saved=false}
if(!a)a=fresh()
else migrate(a)
function save(){try{localStorage.setItem(key,JSON.stringify({a,record,sound}));saved=true}catch{saved=false}}
function ping(up=false){
if(!sound)return
try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume()
;(up?[523,659,784]:[620]).forEach((freq,i)=>{let t=ctx.currentTime+i*.09,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=freq;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.0001,t+.17);o.start(t);o.stop(t+.18)})}catch{}
}
function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').className='show';timer=setTimeout(()=>$('toast').className='',2800)}
const badges=(d)=>d.map((n,i)=>n?'<span class="delta '+(n<0?'neg':'pos')+'">'+icon(['coin','heart','leaf','people'][i],17)+signed(n)+(i?'':'万')+'</span>':'').join('')
const sep='<div class="sep"></div>'
function render(){
save()
let q=Math.min(a.q,19),r=report(a),ev=incident(a)
$('head').innerHTML=btn('help',icon('town',43)+'溪桥镇','brand')+btn('goals',icon('sun',25)+date(q),'date')+sep+
[['财政资金','coin',a.cash,'万','finance'],['常住人口','people',a.pop,'','stats'],['民心','heart',a.h,'','stats'],['生态','leaf',a.e,'','stats']].map(([name,ico,v,u,go])=>btn(go,icon(ico,33)+'<div><small>'+name+'</small><b>'+fmt(v)+'</b><em>'+u+'</em></div>','stat')).join(sep)+sep+
'<div class="tools"><button data-go="sound" aria-label="切换音效" title="音效">'+icon(sound?'audio':'mute',21)+'</button><button data-go="settings" aria-label="设置" title="设置">'+icon('gear',21)+'</button></div>'
let alerts=warnings(a,r.flow)
$('pulse').className=alerts.length&&!a.end?'attention':''
$('pulse').innerHTML=icon('town',22)+'城市运行　'+(a.end?'期末':alerts.length?alerts.length+' 项提醒':'正常')+'  〉'
$('mission').innerHTML=icon('flag',22)+'任期目标 <b>'+met(a)+' / 4</b>  〉'
planBar()
$('story').innerHTML=a.end?'<div class="center">'+icon('cup',65)+'<h1>'+a.end+'</h1><p>任期得分 '+a.score+' · 达成 '+met(a)+' 项目标</p></div>'+goalsHTML():
'<div class="between"><div class="seal">'+icon('mail',28)+'本季政务</div><span class="stamp">'+(a.choice>=0?'已选择':'待决策')+'</span></div><div class="rule"></div><div class="speaker">'+portrait(ev.p)+'<div><h1>'+ev.t+'</h1><small>'+people[ev.p]+'</small></div></div><p class="desc">'+ev.d+(ev.extra?'<small class="perk">'+ev.extra+'</small>':'')+'</p><div class="options">'+ev.opts.map(([title,...d],i)=>btn('pick:'+i,'<span class="letter">'+(a.choice===i?'✓':'ABC'[i])+'</span><div><strong>'+title+'</strong><div class="effects">'+badges(d)+'</div></div>','option '+(a.choice===i?'selected':''))).join('')+'</div>'+btn('stats',a.choice===-1?'选择一项方案后，推进季度':'预计季末资金 '+preview(a).cash+' 万　查看详情 〉','hint')
$('nav').innerHTML=[['build','建设','zone:'+zone],['town','市政','city'],['shop','商业','market'],['factory','工业','industry'],['people','官员','staff'],['policy','廉政','audit'],['bank','财政','finance'],['book','政策','policy'],['flag','镇志','log']].map(([ic,n,g])=>btn(g,icon(ic,37)+n,'')).join(sep)
$('next').innerHTML=(a.end?'任期总结':a.q===19?'结束任期':'推进季度')+icon('arrow',24)
}
function modal(type,title,ic,body,keep=false){
view=type
let scroll=keep?$('dialog').scrollTop:0
$('modal').innerHTML='<div class="bar"><h2>'+icon(ic,28)+title+'</h2>'+btn('close','×','close')+'</div><div class="inner">'+body+'</div>'
if(!$('dialog').open)$('dialog').showModal()
$('dialog').scrollTop=scroll
}
function close(){view='';$('dialog').close()}
function goalsHTML(){return objectives(a).map(([v,t,name,u,ic])=>'<div><div class="between"><b>'+icon(ic,20)+' '+name+'</b><b class="'+(v>=t?'pos':'')+'">'+fmt(v)+' / '+fmt(t)+u+'</b></div><div class="meter"><i style="width:'+clamp(v/t*100)+'%"></i></div></div>').join('')}
function goals(end=false){
let pass=passed(a)
modal('goals',end?'任期总结':'任期考核','cup',
(end?'<div class="center"><h2 class="big">'+a.end+' · '+a.score+' 分</h2><p>'+(pass?'考核通过！'+(a.term<3?'已解锁下一档治理挑战。':'已通过最高难度的考核。'):a.end==='廉政未达标'?'任期届满，廉政不足 60。':a.q===20&&met(a)<3&&!a.end.includes('危机')&&a.end!=='民心流失'?'任期届满，达标项不足三项。':'危机触发，任期终止。')+'</p></div>':'')+
'<div class="between"><b>'+['初任镇长','发展重镇','区域中心'][a.term-1]+'</b><span>已完成 '+a.q+' / 20 季</span></div>'+goalsHTML()+
wrap(row('廉政门槛',a.city.clean+' / 60'))+'<p>每届任期五年，期末廉政至少 60 且达成任意三项目标即可通过。财政净额为资金减去未偿贷款。每项按完成比例计 20 分，达标另加 5 分。廉政低于 75，每少 2 点扣 1 分，不足 2 点向上取整。</p><p class="warn">季末资金低于 −100 万、民心低于 20、廉政低于 25 或生态低于 15，任期提前终止，得分按任期进度折算。</p>'+
(end?'<div class="actions">'+btn('start:'+a.term,'再来一局','btn fill')+(pass&&a.term<3?btn('start:'+(a.term+1),'挑战下一档','gold fill'):'')+'</div>':btn('stats','查看本季趋势'))+
(record.length?'<h3>历届成绩</h3>'+wrap(record.slice(0,6).map(v=>row(v.title+' · '+v.end,v.score+' 分')).join('')):''))
}
function construction(z,keep=false){
zone=z
$('nav').firstElementChild.dataset.go='zone:'+z
let r=report(a)
modal('zone','建设选址','build','<div class="between"><b>'+icon('coin',21)+' '+a.cash+' 万</b><span>'+(a.construction<0?'本季可建 1 项':'本季已建 '+builds[a.construction][1])+'</span></div>'+
'<div class="tabs">'+zones.map(([n],i)=>btn('zone:'+i,n,i===z?'active':'')).join('')+'</div>'+
'<p>住房余量 '+fmt(r.cap-a.pop)+' 人　·　'+(r.lost?'缺少岗位 '+r.lost+' 个':'空余岗位 '+(r.jobs-Math.round(a.pop/2))+' 个')+'　·　季收支 '+signed(r.net)+' 万</p>'+
builds.map((_,i)=>i).sort((i,j)=>z===5?[15,21,18,16,17].indexOf(i)-[15,21,18,16,17].indexOf(j):i-j).map(i=>{const [id,n,c,rev,j,cap,h,e,max]=builds[i];return id!==z?'':'<div class="card between"><div><h3>'+n+' <small>('+a.built[i]+'/'+max+')</small></h3><div class="sub">'+[cap?'住房 +'+cap:'',j?'岗位 +'+j:'',projectDetails(i,rev),h?'民心 '+signed(h):'',e?'生态 '+signed(e):''].filter(Boolean).join('　')+'</div></div>'+btn('build:'+i,canBuild(a,i)?a.built[i]===max?'已建满':c+' 万':'选址 '+c+' 万','gold',!!canBuild(a,i)||!!a.end)+'</div>'}).join('')+
'<p>点击选址，再在地图上选择高亮地块确认。每季限建一项。工商税收按实际成交测算，岗位为基础名额，纺织厂每座每季生态 −1，每两座制造园 −1，每座污水站 +1。</p>'+btn('finance','前往财政税收'),keep)
}
function financeSheet(){
let r=report({...a,tax:draft})
return wrap(row('居民税收','+'+r.income+' 万')+row('工商税收','+'+r.trade+' 万')+row('公共服务与设施维护','−'+(r.base+r.up)+' 万')+row('官员薪酬与监督','−'+(r.flow.pay+r.flow.auditCost)+' 万')+row('消防应急',signed(-r.flow.grid.fireCost)+' 万')+row('风险损失',signed(-r.flow.leakage)+' 万')+row('政策净收支',signed(-r.fee)+' 万')+row('贷款利息',signed(-r.interest)+' 万')+row('预计季度收支（不含事件）',signed(r.net)+' 万'))+'<p>含政策与城镇状况，预计每季民心 '+signed(r.mood)+'，潜在迁入 '+signed(r.growth)+' 人。实际增减受事件、住房和岗位影响。</p>'
}
function finance(keep=false){
if(!keep)draft=[...a.tax]
modal('finance','财政税收','bank','<div class="between"><b>资金 '+a.cash+' 万</b><b>未偿贷款 '+a.debt+' 万</b></div>'+
['居民税率','工商税率'].map((n,i)=>'<label><b>'+n+'　<span id="rate'+i+'">'+draft[i]+'%</span></b><input '+(a.end?'disabled':'')+' aria-label="'+n+'" type="range" min="4" max="16" data-i="'+i+'" value="'+draft[i]+'"></label>').join('')+
'<div id="sheet">'+financeSheet()+'</div>'+btn('tax','应用税率','gold',!!a.end)+
'<div class="actions">'+btn('borrow','借入 50 万','btn fill',a.debt>=200||!!a.end)+btn('repay','偿还 50 万','btn fill',!a.debt||a.cash<50||!!a.end)+'</div><p>居民税率超过 8% 会降低民心，工商税率超过 10% 会减少迁入。贷款上限 200 万，每季利息 4%，本金需手动偿还。</p>',keep)
}
function policy(keep=false){
modal('policy','施政政策','policy','<p>政策可自由组合，每季持续生效，直到手动关闭。预计季度收支 '+signed(report(a).net)+' 万（不含事件）。</p>'+policies.map(([n,c,d],i)=>'<div class="card between"><div><h3>'+n+'　<small class="'+(c<0?'pos':'neg')+'">'+signed(-c)+' 万 / 季</small></h3><div class="sub">'+d+'</div></div>'+btn('toggle:'+i,a.pol[i]?'已启用':'启用','btn '+(a.pol[i]?'on':''),!!a.end)+'</div>').join(''),keep)}
function stats(){
let r=report(a),v=a.end?a:preview(a)
modal('stats','城镇概况','town','<h3>常住人口 '+fmt(a.pop)+' 人</h3>'+wrap(row('住房容量',fmt(r.cap)+' 人')+row('就业人数 / 岗位',fmt(Math.round(a.pop/2)-r.lost)+' / '+fmt(r.jobs))+row('待业人数',r.lost+' 人')+row('季度收支（不含事件）',signed(r.net)+' 万'))+
(a.end?'':'<h3>季末预估'+(a.choice<0?' · 未计入政务选择':' · 已计入政务选择')+'</h3>'+wrap(['资金','常住人口','民心','生态'].map((n,i)=>{let k=['cash','pop','h','e'][i];return row(n,fmt(v[k])+'　('+signed(v[k]-a[k])+')')}).join('')))+
'<p>约半数人口需要岗位。住房不足会阻止迁入，岗位不足会引发失业和民心下降。生态每季自然损耗 1 点，低于 55 会拖累民心，高于或等于 85 则有加成。</p><div class="actions">'+btn('zone:1','扩建住房','btn fill')+btn('zone:4','增加岗位','btn fill')+btn('finance','调整税率','btn fill')+'</div>')
}
function log(){
modal('log','溪桥镇志','book',(a.notes.length?'<p>本季 · '+a.notes.join('，')+'</p>':'')+(a.log.map(l=>'<div class="card"><h3>'+date(l.q)+'　'+l.t+'</h3><p>'+l.name+'　'+l.notes.join('，')+'</p><div class="effects" style="justify-content:flex-start">'+badges([l.d[0],l.d[2],l.d[3],l.d[1]])+'</div><p>常规收支 '+signed(l.net)+' 万，政务收支 '+signed(l.event)+' 万</p>'+pastCity(l.q)+'</div>').join(''))+'<div class="card"><h3>第 1 年 · 春　镇长到任</h3><p>你接过镇公所的钥匙。镇上有 8,260 位居民，账上有 268 万。五年后，这里会是什么模样？</p></div><p>每条记录显示推进季度时的变化，已即时结算的建设与借还款单独列出。</p>')
}

function help(){
modal('help','镇长手册','book','<h3>五年任期，共 20 个季度</h3><p>你是溪桥镇新上任的镇长。期末廉政至少 60，并让人口、民心、生态和财政净额中的任意三项达标，即可通过考核。</p><h3>城市治理</h3><p>点击地图上的「城市运行」查看供需和短缺。先保证水电、交通和环卫，再扩张工商。按销售调整工厂排班和出口策略，缺货时优先保供。选任官员后记得定期核查部门风险，防止资金流失。</p><h3>每季可以做什么？</h3><p>① 点击方格或拖动划区，每季最多调整 8 格。点击建设选择项目，在高亮格确认选址，每季限建一项。住房与岗位都充足，人口才会持续增加。</p><p>② 调整税率、借还贷款、组合政策。查看顶部指标，检查季末预测。</p><p>③ 处理一件政务，确认选择后点击「推进季度」。有些选择会改变后续事件。已建成的设施还能为相关方案降低开支或增加收入。选项里的人口表示额外迁入意愿。</p><div class="effects" style="justify-content:flex-start">'+['资金（万）','民心','生态','迁入'].map((n,i)=>'<b>'+icon(['coin','heart','leaf','people'][i],20)+n+'</b>').join('')+'</div><p>数字键 1 / 2 / 3 选择方案，回车推进。地图放大后可拖动。进度自动保存在本机当前浏览器内。</p>'+btn('goals','查看本届目标','gold'))
}
function advance(){
if(a.end)return goals(true)
if(a.choice<0){planBar();toast('请先选择本季政务的处理方案');$('story').scrollIntoView({block:'nearest'});return}
settle(a)
if(a.end){record.unshift({title:['初任镇长','发展重镇','区域中心'][a.term-1],score:a.score,end:a.end});record.length=Math.min(10,record.length)}
render();$('story').scrollTop=0
if(a.end)goals(true)
else if(a.q%4===0){
let v=a.years.at(-1),prev=a.years.at(-2)||{pop:8260,cash:268,h:68,e:76}
modal('year','第 '+a.q/4+' 年 · 年度述职','cup','<h2>已达成 '+met(a)+' / 4 项任期目标</h2>'+wrap(['常住人口','财政净额','民心','生态'].map((n,i)=>{let k=['pop','cash','h','e'][i];return row(n,fmt(v[k])+'　(全年 '+signed(v[k]-prev[k])+')')}).join(''))+wrap(row('年末廉政',a.city.clean+' 分')+row('本年工商税',a.city.history.slice(-Math.min(4,a.city.history.length)).reduce((s,v)=>s+v.trade,0)+' 万')+row('本年风险损失',a.city.history.slice(-4).reduce((s,v)=>s+v.loss,0)+' 万'))+'<p>'+advice()+'</p>'+btn('close','进入新一年','gold'))
}else{let d=a.log[0].d;toast('季末结算　资金 '+signed(d[0])+' 万　人口 '+signed(d[1])+'　民心 '+signed(d[2])+'　生态 '+signed(d[3]))}
}
function advice(){
let r=report(a)
let tips=warnings(a,r.flow)
if(tips.length)return tips[0][1]+'。'
return a.cash<50?'资金紧张，可考虑调整税率，或在财政税收中申请贷款。':a.e<60?'河水污染加重。建议启用河道巡护，或在东岸工坊建设污水处理站。':a.h<55?'居民满意度偏低。试试降低居民税率，开启公交惠民。':r.cap-a.pop<500?'空余住房已不足 500 人，去青瓦巷扩建住房吧。':r.jobs-a.pop/2<250?'镇上的就业岗位即将饱和，可以扩建农田、工坊或集市。':'镇上运转良好，继续关注任期目标，留些资金应对突发情况。'
}
function act(action){
let [go,arg]=action.split(':'),i=Number(arg)
$('toast').className=''
ping(go==='next'&&a.choice>=0||go==='build')
if(go==='close')return close()
if(mapAction(go,i))return
if(control(go,i))return
if(go==='next'){if(!requireClean()){resetTool();advance()}return}
if(go==='pick'&&!a.end){a.choice=i;return render()}
if(go==='zone'){if(!requireClean())construction(i);return}
if(go==='finance')return finance()
if(go==='policy')return policy()
if(go==='log')return log()
if(go==='stats')return stats()
if(go==='goals')return goals(!!a.end)
if(go==='help')return help()
if(go==='export'){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({a,record,sound})],{type:'application/json'}))
 link.download='溪桥镇-3.0.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 return
}
if(go==='settings')return modal('settings','游戏设置','gear','<div class="between"><b>操作音效</b>'+btn('sound',sound?'已开启':'已关闭')+'</div><p>'+(saved?'进度已自动保存。下次用同一浏览器打开同一文件即可继续。':'当前浏览器无法保存，请勿刷新或关闭。')+'</p>'+btn('help','镇长手册')+btn('export','导出存档至县域版')+btn('reset','重新开局'))
if(go==='reset')return modal('reset','重新开局','flag','<p>将随机生成新地图并清除本届进度，历届成绩保留。请选择新一局的难度。</p>'+['初任镇长','发展重镇','区域中心'].map((n,i)=>btn('start:'+(i+1),n+' · 人口目标 '+fmt(12000+i*750))).join('')+btn('close','取消'))
if(go==='start'){a=fresh(i);zone=5;resetTool();x=y=0;zoom=1;close();render();return}
if(go==='sound'){sound=!sound;render();if(view==='settings'&&$('dialog').open)act('settings');else toast(sound?'已开启音效':'已关闭音效');return}
if(a.end)return
if(go==='toggle'){a.pol[i]=!a.pol[i];render();policy(true)}
if(go==='tax'){a.tax=[...draft];close();render();toast('税率已调整　季度收支 '+signed(report(a).net)+' 万')}
if(go==='borrow'||go==='repay'){
let n=go==='borrow'?50:-50
if(a.debt+n>200||a.debt+n<0||a.cash+n<0&&n<0)return
a.cash+=n;a.debt+=n;a.notes.push(n>0?'借入 50 万':'还款 50 万');render();finance(true)}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-go]');if(b&&!b.disabled)act(b.dataset.go)})
document.addEventListener('input',e=>{let i=e.target.dataset.i;if(i!=null){draft[i]=Number(e.target.value);$('rate'+i).textContent=draft[i]+'%';$('sheet').innerHTML=financeSheet()}})
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))close()})
document.addEventListener('keydown',e=>{if(e.repeat||$('dialog').open||e.ctrlKey||e.altKey||e.metaKey)return
if('123'.includes(e.key))act('pick:'+(Number(e.key)-1))
if(e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();act('next')}})
render();hookMap()
