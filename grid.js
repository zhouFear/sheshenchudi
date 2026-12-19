// 地块始终使用行优先的一维编号。地形、规划和项目分别保存。
const GW=18,GH=10,GN=GW*GH,at=(x,y)=>y*GW+x
const ground=['平原','林区','湖泊','河流','山地','矿区']
const district=['未规划','生活区','商业区','工业区']
const plotFees=[2,6,7,8]
const legacyNames=['镇公所','老街住宅','沿河商铺','老工坊','稻田']
const address=i=>String.fromCharCode(65+i%GW)+(1+Math.floor(i/GW))
const dist2=(i,j)=>(i%GW-j%GW)**2+(Math.floor(i/GW)-Math.floor(j/GW))**2
const cardinal=Array.from({length:GN},(_,i)=>[i-1,i+1,i-GW,i+GW].filter(j=>j>=0&&j<GN&&dist2(i,j)===1))
const wet=t=>t===2||t===3
function dice(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function newGrid(seed=Math.floor(Math.random()*4294967296)){
 const rand=dice(seed),rnd=n=>Math.floor(rand()*n)
 const land=Array(GN).fill(0),use=Array(GN).fill(0),site=Array(GN).fill(-1),ore=Array(GN).fill(0)
 const flip=rnd(2),river=flip?13:4
 const g={seed,land,use,site,ore,placed:0}
 // 保留中心老城和一条东西向主干道；河流在边界内拐弯，始终四连通。
 const stamp=(x,y,t)=>{if(x>=0&&x<GW&&y>=0&&y<GH)land[at(x,y)]=t}
 let rx=river+rnd(3)-1
 for(let y=0;y<GH;y++){
  let nx=clamp(rx+rnd(3)-1,river-(flip?1:2),river+2)
  stamp(rx,y,3);stamp(nx,y,3);rx=nx
 }
 const lx=flip?2+rnd(2):14+rnd(2),ly=rnd(2)?2:7
 const rw=1.4+rand()*1.35,rh=1.4+rand()*.9
 for(let i=0;i<GN;i++){
  const x=i%GW,y=Math.floor(i/GW)
  if(((x-lx)/rw)**2+((y-ly)/rh)**2<.85+rand()*.38)land[i]=2
 }
 for(let x=0;x<GW;x++)if(!wet(land[at(x,5)]))site[at(x,5)]=110
 for(let y=2;y<=7;y++)site[at(9,y)]=110
 for(const [x,y,s] of [[8,4,100],[7,4,101],[8,3,101],[7,3,101],[8,6,102],[10,4,102],[10,6,103],[11,6,103],[7,6,104],[7,7,104]])site[at(x,y)]=s
 const patch=(t,num,max)=>{
  for(let k=0;k<num;k++){
   let x=rnd(GW),y=rnd(GH),w=1+rand()*max,h=1+rand()*max*.7
   for(let i=0;i<GN;i++)if(!land[i]&&site[i]<0&&((i%GW-x)/w)**2+((Math.floor(i/GW)-y)/h)**2<.6+.6*rand())land[i]=t
  }
 }
 patch(4,2+rnd(3),1.8)
 patch(1,4+rnd(4),1.7)
 for(const [t,min] of [[4,13],[1,16]]){
  let need=min-land.filter(v=>v===t).length
  for(let j=0;need>0&&j<GN;j++){
   const i=(seed+j*37)%GN
   if(!land[i]&&site[i]<0){land[i]=t;need--}
  }
 }
 let mines=3+rnd(4)
 for(let k=0;k<mines;k++){
  const list=land.flatMap((v,i)=>v===4&&i!==at(10,3)&&i!==at(8,7)&&i!==at(11,4)?[i]:[])
  const i=list[rnd(list.length)];land[i]=5;ore[i]=6+rnd(15)
 }
 // 确保随机地图留有足够平地和取水岸线。
 let bank=0,free=0
 for(let i=0;i<GN;i++)if(site[i]<0&&!wet(land[i])&&land[i]!==5&&cardinal[i].some(j=>wet(land[j]))){if(bank++<6)land[i]=0}
 for(const i of [at(10,3),at(8,7),at(11,4)])land[i]=0
 for(let i=0;i<GN;i++)if(site[i]<0&&!land[i])free++
 for(let i=GN-1;free<53&&i>=0;i--)if(land[i]===1&&land.filter(v=>v===1).length>8){land[i]=0;free++}
 return g
}
function siteIssue(g,j,i){
 if(!Number.isInteger(i)||i<0||i>=GN)return '请在地图上选址'
 if(g.site[i]>=0||g.use[i])return '该地块已有用途'
 if(j===22)return g.land[i]===5?'':'采矿场只能建在矿区'
 if(j===23)return g.land[i]===1?'':'林场只能建在林区'
 if(g.land[i]!==0)return '请选空闲平原'
 const shore=cardinal[i].some(k=>wet(g.land[k]))
 if([10,15].includes(j)&&!shore)return '须与河流或湖泊共边'
 if(j===18&&shore)return '垃圾处理厂不可紧邻水域'
 return ''
}
function findSite(g,j){
 return g.site.findIndex((_,i)=>!siteIssue(g,j,i))
}
function mapLegacy(a){
 if(a.grid)return
 a.grid=newGrid()
 for(const j of [15,10,18,...builds.map((_,i)=>i).filter(i=>![15,10,18].includes(i))]){
  for(let k=0;k<a.built[j];k++){
   const i=findSite(a.grid,j)
   if(i>=0)a.grid.site[i]=j
  }
 }
}
function plotIssue(g,i,t){
 if(!Number.isInteger(i)||i<0||i>=GN||![0,1,2,3].includes(t))return '无效地块'
 if(g.site[i]>=0)return '已建项目和道路不可划区'
 if(g.land[i]!==0)return '只能在空闲平原划区'
 if(!t&&!g.use[i])return '此处尚未划区'
 if(g.use[i]===t)return '已有相同规划'
 return ''
}
function quotePlan(a,edits){
 const g=a.grid,use=g.use.slice(),entries=Object.entries(edits)
 let cost=0,error=''
 if(a.end)error='本届任期已结束'
 else if(!entries.length)error='请点选或拖动涂选地块'
 else if(entries.length+g.placed>8)error='每季最多调整 8 格'
 for(const [key,t] of entries){
  const i=Number(key)
  error=error||plotIssue(g,i,t)
  if(error)break
  cost+=plotFees[t]+(t&&use[i]?2:0);use[i]=t
 }
 if(!error&&a.cash<cost)error='资金不足'
 if(!error&&9100+builds.reduce((s,b,j)=>s+b[5]*a.built[j],0)+use.filter(t=>t===1).length*260<a.pop)error='住房不足，无法迁出原居民'
 return {use,cost,error,count:entries.length}
}
function plan(a,edits){
 const q=quotePlan(a,edits)
 if(q.error)return false
 a.grid.use=q.use;a.grid.placed+=q.count;a.cash-=q.cost
 a.notes.push('调整 '+q.count+' 格用地（−'+q.cost+' 万）')
 return true
}
function kind(g,i){
 const j=g.site[i]
 if(j<0)return g.use[i]
 return [101,3,4,7].includes(j)?1:[102,9,10,11,19].includes(j)?2:[103,12,14,20,22,23].includes(j)?3:0
}
function reachable(i,stations){return stations.some(j=>dist2(i,j)<=16)}
function gridFlow(g){
 const stations=[],used=[],shops=[],dirty=[],homes=[]
 let wood=0,mining=0,res=0,com=0,ind=0
 for(let i=0;i<GN;i++){
  const t=g.use[i],j=g.site[i]
  if(j===21)stations.push(i)
  if(j===23)wood++
  if(j===22&&g.ore[i]>0)mining++
  if(t===1)res++
  if(t===2)com++
  if(t===3)ind++
  if(t||j>=0&&j!==110){
   const k=kind(g,i)
   if(k)used.push(i)
   if(k===1)homes.push(i)
   if(k===2)shops.push(i)
   if(k===3||j===18)dirty.push(i)
  }
 }
 let noise=0,access=0
 for(const i of homes){
  if(dirty.some(j=>dist2(i,j)<=4))noise++
  if(g.use[i]===1&&shops.some(j=>dist2(i,j)<=4))access++
 }
 const exposed=used.filter(i=>!reachable(i,stations))
 let risk=exposed.reduce((n,i)=>n+(kind(g,i)===3?3:1),0)
 const fireCost=Math.ceil(risk*.34)
 return {stations,used,exposed,noise,access,wood,mining,res,com,ind,fireCost,
  jobs:com*90+ind*140,homes:res*260,industry:ind*7+mining*9+wood*5,retail:com*6+access*2,
  mood:Math.min(2,Math.floor(access/2))-Math.min(8,noise*2)-Math.floor(risk/14),
  eco:-Math.floor(ind/3)-mining,growth:access*18-noise*32}
}
