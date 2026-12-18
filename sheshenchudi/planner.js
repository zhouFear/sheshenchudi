let strokes=[]
let tool='',brush=1,pending={},project=-1,selected=-1,hover=-1,boardArt,artKey='',pointer=null
let scale=1,offsetX=0,offsetY=0
const zoneColors=['#b44531','#267949','#176abb','#b76812']
function displayName(i,g=a.grid){
 if(i<0||i>=GN)return ''
 const t=g.land[i],j=g.site[i]
 return (j===110?'主干道':j>=100?legacyNames[j-100]:j>=0?builds[j][1]:g.use[i]?district[g.use[i]]:t===3&&Math.floor(i/GW)===5?'跨河桥':ground[t])+(t===5?' · 储量 '+g.ore[i]+' 季':'')
}
function layerMap(){
 const g=a.grid,season=Math.min(19,a.q)%4,key=[g.seed,season,g.use,g.site,g.ore].join('/')
 if(key!==artKey){artKey=key;boardArt=terrainArt(g,season)}
 const canvas=$('board'),w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1)
 if(!w||!h)return
 const cw=Math.round(w*dpr),ch=Math.round(h*dpr)
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 const p=canvas.getContext('2d')
 p.setTransform(dpr,0,0,dpr,0,0)
 scale=Math.min(w/GW,h/GH)*zoom
 let mw=scale*GW,mh=scale*GH
 x=clamp(x,-Math.max(0,(mw-w)/2),Math.max(0,(mw-w)/2));y=clamp(y,-Math.max(0,(mh-h)/2),Math.max(0,(mh-h)/2))
 offsetX=(w-mw)/2+x;offsetY=(h-mh)/2+y
 p.clearRect(0,0,w,h)
 p.font='bold 13px Consolas, monospace';p.fillStyle='#c3dcca';p.textAlign='center';p.textBaseline='middle'
 if(offsetX>=16)for(let i=0;i<GH;i++){
  for(let xx of [offsetX-12,w-offsetX+12])p.fillText(i+1,xx,offsetY+(i+.5)*scale)
 }
 if(offsetY>=16)for(let i=0;i<GW;i++){
  for(let yy of [offsetY-10,h-offsetY+10])p.fillText(String.fromCharCode(65+i),offsetX+(i+.5)*scale,yy)
 }
 if(offsetY>49){
  p.font='bold 14px "Microsoft YaHei",sans-serif'
  p.fillStyle='#f7e8b7'
  p.fillText('点击地块查看详情  ·  放大后可拖动地图',w/2,(offsetY-14)/2)
  p.fillText([1,2,3].map(t=>district[t]+' '+g.use.filter(k=>k===t).length+' 格').join('     '),w/2,h-(offsetY-14)/2)
 }
 p.textBaseline='alphabetic'
 p.translate(offsetX,offsetY)
 p.imageSmoothingEnabled=false
 p.drawImage(boardArt,0,0,mw,mh)
 const info=gridFlow(g),fire=tool==='fire'||project===21
 const focus=selected>=0?selected:hover
 for(let i=0;i<GN;i++){
  const u=i%GW*scale,v=Math.floor(i/GW)*scale,s=scale
  const cover=fire&&reachable(i,info.stations)
  const previewFire=project===21&&focus>=0&&!siteIssue(g,21,focus)&&dist2(i,focus)<=16
  const eligible=tool==='build'&&!siteIssue(g,project,i)
  p.fillStyle=previewFire?'#58caff80':cover?'#40e3a467':fire&&info.exposed.includes(i)?'#fb373782':
    tool==='build'&&!eligible?'#0e243865':tool==='brush'&&plotIssue(g,i,brush)?'#172e3a3d':'transparent'
  p.fillRect(u,v,s,s)
  p.strokeStyle='#233f4c56';p.lineWidth=1;p.strokeRect(u+.5,v+.5,s-1,s-1)
  if(eligible){
   p.strokeStyle='#fff1a1';p.lineWidth=1.5;p.strokeRect(u+2,v+2,s-4,s-4)
   if([10,15,22,23].includes(project)){p.fillStyle='#ffec7390';p.fillRect(u+2,v+2,s-4,s-4)}
  }
  if(fire&&info.used.includes(i)){
   p.fillStyle=cover||previewFire?'#0d6445':'#9e3423'
   p.fillRect(u+s*.55,v+1,s*.43,s*.43)
   p.fillStyle='#fff';p.font='bold '+Math.floor(s*.32)+'px sans-serif';p.textAlign='center';p.fillText(cover||previewFire?'✓':'!',u+s*.76,v+s*.35)
  }
  if(i in pending||i===selected||i===hover){
   const choice=pending[i]
   p.lineWidth=3;p.strokeStyle=i===selected?'#ffffff':'#fff2ab'
   if(choice!==undefined){p.fillStyle=zoneColors[choice]+'db';p.fillRect(u,v,s,s)}
   else if(i===hover){p.fillStyle='#fff7c64b';p.fillRect(u,v,s,s)}
   p.strokeRect(u+1.5,v+1.5,s-3,s-3)
   if(choice!==undefined||i===selected){
    p.fillStyle='#fff';p.textAlign='center';p.font='bold '+Math.floor(s*.42)+'px "Microsoft YaHei",sans-serif'
    p.fillText(choice===undefined?'✓':['×','住','商','工'][choice],u+s/2,v+s*.68)
   }
  }
 }
 canvas.style.cursor=tool==='brush'||tool==='build'?'crosshair':zoom>1?'grab':'pointer'
 canvas.style.touchAction=tool||zoom>1?'none':'pan-y'
 document.querySelector('[data-go=minus]').disabled=zoom===1
 document.querySelector('[data-go=plus]').disabled=zoom>=3
}
function planBar(){
 const q=quotePlan(a,pending),g=a.grid
 const costs=tool==='build'&&project>=0?builds[project][2]:q.cost
 const paint=tool==='brush',placing=tool==='build'
 const options=['生活区','商业区','工业区'].map((title,k)=>btn('brush:'+(k+1),icon(['house','shop','factory'][k],23)+title,'tool t'+(k+1)+(paint&&brush===k+1?' active':''),!!a.end)).join('')
 $('palette').innerHTML=options+btn('zone:5',icon('gear',20)+'公共设施','tool '+(placing?'active':''),!!a.end)+btn('fire','消防覆盖','tool '+(tool==='fire'?'active':''))+btn('survey','资源图鉴','tool')
 let msg=''
 if(paint){
  const after=gridFlow({...g,use:q.use}),before=gridFlow(g)
  const effects=[[after.homes-before.homes,'住房'],[after.jobs-before.jobs,'岗位'],[after.mood-before.mood,'季民心']].filter(([v])=>v).map(([v,k])=>k+signed(v)).join('　')
  msg='<span>'+(!q.count?['点选已划区的地块撤销用途','生活区 · 每格 6 万，住房 +260','商业区 · 每格 7 万，岗位 +90','工业区 · 每格 8 万，岗位 +140'][brush]:q.error||(q.count+' 格 · '+q.cost+' 万　'+effects))+'</span>'+
  btn('brush:0','清除用途','minor '+(!brush?'active':''))+btn('undo','撤销','minor',!q.count)+btn('confirm','确认划区','accept',!!q.error)
 }else if(placing){
  let hint=({15:'须临水',10:'须临水',18:'远离水岸',21:'覆盖半径 4 格',22:'矿区',23:'林区'})[project]||'空闲平原'
  if(selected>=0){
   const draft={...g,site:g.site.slice()}
   draft.site[selected]=project
   const before=gridFlow(g),after=gridFlow(draft)
   hint=address(selected)+(project===21?' · 新增覆盖 '+(before.exposed.length-after.exposed.length)+' 格':after.noise>before.noise?' · 影响 '+(after.noise-before.noise)+' 格住宅':'')
  }
  msg='<span>'+builds[project][1]+' · '+costs+' 万 · '+hint+'</span>'+btn('confirm','确认建设','accept',selected<0)
 }else if(tool==='fire'){
  const f=gridFlow(g)
  msg='<span>消防盲区 '+f.exposed.length+' / '+f.used.length+' 格 · 应急 '+f.fireCost+' 万/季</span>'+btn('direct:21','建消防站','accept',!!a.end||!!canBuild(a,21))
 }
 $('actions').innerHTML=msg?msg+btn('cancel','退出','minor'):''
 $('map').classList.toggle('editing',!!msg)
 $('coords').textContent=hover>=0?address(hover)+' · '+displayName(hover):'规划图 · 18 × 10'
 layerMap()
}
function resetTool(){
 tool='';strokes=[];pending={};project=selected=hover=-1;pointer=null
}
function requireClean(){
 if(selected>=0||Object.keys(pending).length){
  if($('dialog').open)close()
  toast('有未确认的地块，请先确认或退出规划')
  $('map').scrollIntoView({block:'nearest'})
  return true
 }
 return false
}
function pickSite(j,i=-1){
 if(a.end||requireClean())return
 if(canBuild(a,j)){close();toast(canBuild(a,j));return}
 if(findSite(a.grid,j)<0){close();toast('没有满足选址条件的空地');return}
 resetTool();tool='build';project=j;selected=i
 close();planBar();$('map').scrollIntoView({block:'nearest'})
}
function placePaint(i,t){
 if(i<0)return
 if(i in pending){if(t==='erase'){delete pending[i];strokes=strokes.filter(n=>n!==i)}return}
 if(t==='erase')return
 const reason=plotIssue(a.grid,i,brush)
 if(reason)return reason
 if(Object.keys(pending).length+a.grid.placed>=8)return '本季最多调整 8 格'
 pending[i]=brush;strokes.push(i)
}
function plotDetail(i){
 const g=a.grid,t=g.land[i],j=g.site[i],k=g.use[i],f=gridFlow(g)
 const tips=['平原可以规划用地或建设设施。改划每格另收 2 万。','可建设林场，每季增加 5 批产能。','水源地，可在相邻平原建设供水站或码头。','沿岸可建设供水站或客运码头。','山地保留，不可施工。','可建设采矿场，开采期内增加 9 批产能。']
 let desc=tips[t]
 if(j>=0)desc=j>=100?'老城既有建筑与主干道保留。':projectDetails(j,builds[j][3])||'已建成的项目。'
 if(k)desc=['','提供 260 人住房，靠近商铺可吸引居民。','提供 90 个基础岗位，增加 6 批接待量。','提供 140 个基础岗位，增加 7 批产能。'][k]
 if(j===22)desc+='　剩余开采期 '+g.ore[i]+' 季'
 let html='<p>'+desc+'</p>'+wrap(row('地形',ground[t])+row('消防',reachable(i,f.stations)?'已覆盖':'未覆盖'))
 if(!a.end&&j<0){
  if(!t)html+='<div class="actions">'+[1,2,3,0].filter(v=>!plotIssue(g,i,v)).map(v=>btn('parcel:'+(i*4+v),v?district[v]:'清除用途','btn fill')).join('')+'</div>'
  const list=[15,21,18,22,23].filter(v=>!siteIssue(g,v,i))
  html+=list.map(v=>btn('place:'+(i*100+v),builds[v][1]+' · '+builds[v][2]+' 万'+(canBuild(a,v)?'（'+canBuild(a,v)+'）':''),'btn',!!canBuild(a,v))).join('')
 }
 modal('plot',address(i)+' · '+displayName(i),'flag',html)
}
function survey(){
 const g=a.grid,count=t=>g.land.filter(v=>v===t).length
 modal('survey','资源与规划','leaf','<div class="between"><b>地图种子 '+g.seed+'</b><small>18 × 10 格</small></div>'+
 '<div class="samples">'+ground.map((n,t)=>'<div><canvas width="48" height="48" id="example'+t+'"></canvas>'+n+' · '+count(t)+' 格</div>').join('')+'</div>'+
 wrap(row('生活 / 商业 / 工业',[1,2,3].map(t=>g.use.filter(v=>v===t).length).join(' / ')+' 格')+row('矿藏剩余量',g.ore.reduce((s,n)=>s+n,0)+' 季')+row('本季剩余规划量',8-g.placed+' 格')+row('可用平原',g.site.filter((j,i)=>j<0&&!g.land[i]&&!g.use[i]).length+' 格'))+
 '<p>每次新开局都会重新生成地形和矿藏。点击地图查看地块，选择用地类型后可点选或拖动连续划区。确认后立即生效，每季可调整 8 格，并独立建设 1 项设施。</p>'+
 '<p>生活区每格容纳 260 人，距离两格内有商业可增加迁入，靠近工业或垃圾处理厂则降低民心。商业与工业分别增加 90 和 140 个基础岗位。每三格工业区每季额外减少 1 点生态。</p>'+
 '<p>水站和码头需与水域共边。垃圾处理厂不可紧邻水域。消防站直线半径 4 格，未覆盖的住宅、商铺和工厂增加应急开支。矿区与林区可分别建设采矿场和林场，山地不可建设。</p>'+
 '<div class="actions">'+btn('direct:22','采矿场 · 36 万','btn fill',!!canBuild(a,22))+btn('direct:23','林场 · 28 万','btn fill',!!canBuild(a,23))+'</div>'+btn('reset','重新开局并换地图'))
 ground.forEach((_,t)=>{
  const i=g.land.findIndex((v,i)=>v===t&&g.site[i]===-1&&!g.use[i])
  const id=i<0?g.land.indexOf(t):i
  $('example'+t).getContext('2d').drawImage(boardArt,id%GW*48,Math.floor(id/GW)*48,48,48,0,0,48,48)
 })
}
function mapAction(go,i){
 if(!['brush','parcel','place','build','direct','confirm','cancel','fire','survey','undo','plus','minus','fit'].includes(go))return false
 if(go==='plus'||go==='minus'||go==='fit'){
  let old=zoom;zoom=go==='fit'?1:clamp(zoom+(go==='plus'?.5:-.5),1,3)
  x*=zoom/old;y*=zoom/old;layerMap();return true
 }
 if(go==='survey'){survey();return true}
 if(go==='cancel'){resetTool();planBar();return true}
 if(go==='undo'){delete pending[strokes.pop()];planBar();return true}
 if(go==='confirm'){
  if(tool==='brush'){
   const q=quotePlan(a,pending)
   if(!plan(a,pending)){toast(q.error);return true}
   toast('已调整 '+q.count+' 格用地，支出 '+q.cost+' 万')
  }else if(tool==='build'){
   if(!construct(a,project,selected)){toast('无法建设，请重新选址');return true}
   toast(address(selected)+' · '+builds[project][1]+' 已建成')
  }else return true
  resetTool();render();return true
 }
 if(go==='brush'&&tool==='brush'){brush=i;planBar();return true}
 if(requireClean())return true
 if(go==='build'||go==='direct'||go==='place'){pickSite(i%100,go==='place'?Math.floor(i/100):-1);return true}
 resetTool();close()
 if(go==='fire')tool='fire'
 else if(!a.end){
  tool='brush';brush=go==='parcel'?i%4:i
  if(go==='parcel'){const reason=placePaint(Math.floor(i/4));if(reason)toast(reason)}
 }
 planBar();$('map').scrollIntoView({block:'nearest'});return true
}
function canvasCell(e){
 const r=$('board').getBoundingClientRect()
 const u=Math.floor((e.clientX-r.left-offsetX)/scale),v=Math.floor((e.clientY-r.top-offsetY)/scale)
 return u>=0&&u<GW&&v>=0&&v<GH?at(u,v):-1
}
function hookMap(){
 const canvas=$('board')
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointer)return
  const i=canvasCell(e)
  const moving=e.shiftKey||tool!=='brush'
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,x0:x,y0:y,start:i,last:i,moving,dragged:false,erase:i in pending?'erase':'draw'}
  canvas.setPointerCapture(e.pointerId)
  if(!moving){pointer.reason=placePaint(i,pointer.erase);planBar()}
 }
 canvas.onpointermove=e=>{
  const i=canvasCell(e),p=pointer
  if(p&&e.pointerId===p.id){
   let dx=e.clientX-p.x,dy=e.clientY-p.y
   if(Math.abs(dx)+Math.abs(dy)>5)p.dragged=true
   if(p.moving&&p.dragged&&zoom>1){x=p.x0+dx;y=p.y0+dy;layerMap();return}
   if(!p.moving&&i>=0&&i!==p.last){
    const n=p.last>=0?Math.ceil(Math.sqrt(dist2(p.last,i))):0
    for(let k=1;k<n;k++)placePaint(at(Math.round((p.last%GW*(n-k)+i%GW*k)/n),Math.round((Math.floor(p.last/GW)*(n-k)+Math.floor(i/GW)*k)/n)),p.erase)
    placePaint(i,p.erase);p.last=i;planBar()
   }
  }
  if(i!==hover){hover=i;$('coords').textContent=i>=0?address(i)+' · '+displayName(i):'点击地块查看';layerMap()}
 }
 canvas.onpointerup=e=>{
  const p=pointer;if(!p||p.id!==e.pointerId)return
  pointer=null
  if(p.dragged||p.start<0)return
  const i=p.start
  if(tool==='brush'){if(p.reason)toast(p.reason);return}
  if(tool==='build'){
   const reason=siteIssue(a.grid,project,i)
   if(reason){selected=-1;planBar();toast(reason);return}
   selected=selected===i?-1:i;planBar();return
  }
  plotDetail(i)
 }
 canvas.onpointerleave=()=>{hover=-1;$('coords').textContent='点击地块查看';layerMap()}
 canvas.onlostpointercapture=()=>pointer=null
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&tool){resetTool();planBar()}})
 new ResizeObserver(layerMap).observe(canvas)
}
