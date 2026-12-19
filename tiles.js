// 48 像素方格图集，使用同一张种子地图重复绘制时不会改变地块外观。
const TS=48
function terrainArt(g,season){
 const sheet=document.createElement('canvas')
 sheet.width=GW*TS;sheet.height=GH*TS
 const pen=sheet.getContext('2d')
 let rand=dice(g.seed),rnd=n=>Math.floor(rand()*n)
 function box(x,y,w,h,color){pen.fillStyle=color;pen.fillRect(x,y,w,h)}
 function bands(x,y,w,h,p){for(let k=0;k<p.length;k++)box(x+k,y+k,w-k*2,h-k*2,p[k])}
 function patch(x,y,w,h,color){
  box(x+3,y,w-6,h,color);box(x+1,y+1,w-2,h-2,color);box(x,y+3,w,h-6,color)
 }
 const ink='#324547',dark='#253b46',snow=season===3,fall=season===2
 const shade=snow?'#8bb3b4':fall?'#988749':'#6da04e'
 const grass=snow?['#cce5df','#d5e9e4','#c1ded8','#d4eae3']:fall?['#e5bd5f','#e9c86c','#d9b259','#e5bf63']:season===1?['#91c654','#a7d45c','#94c454','#9bcc52']:['#a7d462','#b3db6c','#a2d260','#add766']
 const treePal=snow?['#32595c','#357669','#709f8e','#e6f9f5']:fall?['#624633','#ab4a22','#e67a24','#ffbe36']:['#1c563e','#228050','#65b532','#b7dc4c']
 function tree(x,y,r,pine=false){
  const [edge,lo,mid,hi]=treePal
  box(x-r+3,y-3,2*r,4,shade);box(x-2,y-r,4,r,'#65472e');box(x-1,y-r,1,r,'#af7242')
  if(pine){
   for(let k=0;k<3;k++){
    const w=r-2*k,b=y-4-k*(r-1)
    for(let i=0;i<=w;i++){
     const v=b-2*i
     box(x-w+i,v,2*(w-i)+2,3,edge)
     if(i>0&&i<w)box(x-w+i+1,v,2*(w-i),2,i%3?lo:mid)
     if(i>1&&i<w-1)box(x-w+i+1,v,Math.max(1,w-i-1),2,i%3?mid:hi)
    }
   }
   return
  }
  patch(x-r,y-2*r-5,r*2+1,r*2+2,edge)
  patch(x-r+1,y-2*r-5,r*2-1,r*2-1,lo)
  patch(x-r+1,y-2*r-4,r*2-3,r*2-5,mid)
  patch(x-r+2,y-2*r-5,r+2,r,hi)
  for(let i=0;i<r;i++)box(x-r+2+rnd(2*r-5),y-2*r-2+rnd(r),2,2,i%3?mid:hi)
 }
 function peak(x,y,w,h){
  box(x-w,y-2,w*2,4,shade)
  for(let i=0;i<h;i++){
   const half=Math.floor(w*(i+2)/(h+2)),v=y-h+i,spine=Math.floor(i*.19)
   box(x-half-1,v,2*half+3,2,'#3f565c')
   box(x-half,v,half+spine+1,1,'#acb8ac');box(x+spine,v,half-spine+1,1,'#667c85')
   if(half>4){box(x-half+2,v,3,1,'#d0d1b0');box(x+half-3,v,3,1,'#506578')}
   if(i<h*.34){box(x-half,v,half+spine+1,1,'#fff9e5');box(x+spine+1,v,half-spine,1,'#c8e5e9')}
   if(i>h*.3&&i<h*.64)box(x-Math.floor(i*.24),v,Math.max(1,Math.floor((h*.64-i)*.35)),1,'#e5ecde')
   if(i>h*.68)box(x-spine-1,v,3,1,'#82928d')
  }
 }
 function water(i){
  // 转角由相邻水格共同决定，岸线跨格连续。
  const x=i%GW,y=Math.floor(i/GW),near=(dx,dy)=>x+dx<0||x+dx>=GW||y+dy<0||y+dy>=GH||wet(g.land[i+dx+dy*GW])
  const l=near(-1,0),r=near(1,0),u=near(0,-1),d=near(0,1)
  box(0,0,48,48,'#259ec2')
  for(let v=0;v<48;v+=2)for(let h=0;h<48;h+=2){
   let depth=Math.min(l?60:h,r?60:46-h,u?60:v,d?60:46-v)
   for(let dx of [-1,1])for(let dy of [-1,1])if(!near(dx,dy)){
    let a=dx===-1?h:46-h,b=dy===-1?v:46-v
    depth=Math.min(depth,Math.max(a,b)+Math.min(a,b)*.5)
   }
   depth+=Math.sin((h+x*48)*.25)+Math.sin((v+y*48)*.25)+rand()
   let color=depth<1?'#739f4f':depth<3?'#d9cb7e':depth<4?'#4c8770':depth<6?'#a1e4cf':depth<10?'#48cfc5':depth<14?'#35baba':depth<18?'#2aadc3':'#269cc1'
   box(h,v,2,2,color)
  }
  for(let j=0;j<16;j++)box(6+rnd(33),6+rnd(36),2+rnd(6),1,j%4?'#71d9dd':'#d2fcef')
  if(g.land[i]===2&&rnd(3)===1)for(let j=0;j<5;j++){
   let X=8+rnd(20),Y=24+rnd(10)
   box(X,Y,6,3,'#298660');box(X,Y,5,1,'#9bdd5f');if(j===3)box(X+2,Y-2,3,2,'#ffbbbd')
  }
 }
 function paving(t){
  box(0,0,48,48,['#96a597','#71c78c','#67add5','#ebb44c'][t])
  box(1,1,46,46,['#c4bc9e','#a7da85','#9ad4d3','#f4cf76'][t])
  box(3,41,42,4,'#6e826d');box(4,41,40,2,'#d2cdb4')
 }
 function house(x,y,w,h,color,wall='#ffeabe'){
  box(x+3,y+3,w,h,'#72846b')
  box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,wall);box(x+w-4,y+1,3,h-2,'#d39c60')
  for(let j=x+3;j<x+w-4;j+=6){
   box(j,y+h-8,4,5,'#774637');box(j+1,y+h-7,2,3,'#77c3dd')
  }
  box(x+Math.floor(w/2)-2,y+h-6,4,6,'#754637')
  const roof=h-9
  for(let i=0;i<=roof;i++){
   const inset=Math.floor((roof-i)/3)
   box(x-2+inset,y+i,w+4-inset*2,1,ink)
   if(i&&i!==roof){
    box(x-1+inset,y+i,w+2-inset*2,1,i===1?'#ffdf8b':i%4?color:'#984f36')
    box(x+w-inset-3,y+i,4,1,'#99412e')
   }
  }
 }
 function flat(x,y,w,h,n){
  box(x+4,y+5,w,h,'#637f71')
  bands(x,y,w,h,[dark,'#f4ebcb','#78adbe'])
  for(let j=y+6;j<y+h-2;j+=6){
   box(x+1,j,w-2,2,'#ebede5')
   for(let k=x+3;k<x+w-3;k+=5)box(k,j+2,3,3,n?'#356897':'#3f8194')
  }
  bands(x-1,y-1,w+2,8,[ink,'#edf5e8',n?'#479ddd':'#79c4cc'])
  box(x+3,y-3,6,5,ink);box(x+4,y-2,4,2,'#fff4c4')
 }
 function works(){
  box(6,24,36,17,ink);box(7,25,34,15,'#c4af89')
  for(let x=9;x<40;x+=7)box(x,33,4,5,'#375e6d')
  for(let x of [27,35]){
   box(x,5,7,20,ink)
   for(let v=6;v<24;v+=3)box(x+1,v,5,3,v%2?'#f1e1c0':'#ba5140')
   box(x-1,4,9,3,ink)
  }
  for(let x of [4,17,30])for(let k=0;k<11;k++){
   box(x+k,21-Math.floor(k*.64),3,10,ink)
   box(x+k+1,22-Math.floor(k*.64),1,8,k%3?'#668da9':'#9abace')
  }
  box(18,33,9,8,'#504744');box(19,34,7,5,'#895a3a')
 }
 function civic(){
  house(6,17,36,22,'#ed6c36')
  house(16,6,16,29,'#e26233')
  bands(18,16,12,12,[ink,'#eed68f','#fffae5'])
  box(23,18,2,5,ink);box(24,21,4,2,ink);box(23,0,1,7,ink);box(24,0,8,4,'#e44234')
  box(17,37,14,4,'#c2aa86');box(15,41,18,2,'#fff6ce')
 }
 function ore(i){
  peak(18,37,16,26);peak(33,40,12,18)
  for(let j=0;j<7;j++){
   const X=8+rnd(25),Y=23+rnd(16)
   patch(X,Y,10,8,'#734831');box(X+1,Y+1,7,5,g.ore[i]?'#f3a531':'#74756b')
   box(X+2,Y+1,4,3,g.ore[i]?'#ffed67':'#99978b')
  }
 }
 function facility(j){
  const color=({15:'#128aca',21:'#d6422b',18:'#4c8d39',5:'#d6414a',16:'#efae1c',22:'#875833',23:'#539c47'})[j]||'#43879b'
  if(j===15||j===18){
   for(let x of [7,24]){patch(x,21,17,17,ink);patch(x+1,22,15,13,'#b3c5c8');patch(x+2,23,13,10,color);box(x+4,25,6,2,'#d5f6f5')}
  }else if(j===21||j===5){
   house(4,14,38,25,color,'#ffdbb4')
   for(let x of [8,20,32])bands(x,30,8,9,[ink,'#df4c32','#b4d8e0'])
  }else works()
  bands(10,3,28,21,[dark,'#fff7cd',color])
  pen.fillStyle='#fff';pen.font='bold 13px "Microsoft YaHei", sans-serif';pen.textAlign='center'
  pen.fillText(({15:'水',16:'电',17:'路',18:'环',21:'消',22:'矿',23:'林',5:'医',6:'学',13:'污',20:'仓',10:'港'})[j]||builds[j][1][0],24,19)
 }
 function road(i){
  const row=Math.floor(i/GW)===5,col=i%GW===9
  for(let k=0;k<2;k++){
   if(k===0&&!row||k===1&&!col)continue
   pen.save();if(k){pen.translate(48,0);pen.rotate(Math.PI/2)}
   for(const [v,h,c] of [[10,28,'#777b67'],[11,26,'#eadbb7'],[14,20,'#4a5860'],[16,16,'#6d7880']])box(0,v,48,h,c)
   for(let x=0;x<48;x+=12)box(x,23,7,2,'#ffeaad')
   if(rnd(4)===0&&!col){box(14,16,14,6,dark);box(15,17,12,4,'#efa34c');box(18,17,6,4,'#f4f0cd')}
   if(row&&col&&k===1)for(let h=0;h<5;h++){box(15+4*h,9,2,4,'#e7e5c8');box(15+4*h,35,2,4,'#e7e5c8')}
   if(wet(g.land[i]))for(let x=0;x<48;x+=8){box(x,8,4,5,ink);box(x,34,4,5,ink);box(x,8,4,2,'#fff1ca')}
   pen.restore()
  }
 }
 for(let i=0;i<GN;i++){
  rand=dice((g.seed+i*17713)>>>0)
  const X=i%GW,Y=Math.floor(i/GW),t=g.land[i],j=g.site[i],u=g.use[i]
  pen.save();pen.translate(X*48,Y*48)
  box(0,0,48,48,grass[(X+Y)%2+(rnd(3)===0?2:0)])
  for(let h=0;h<40;h++)box(rnd(46),rnd(47),2,1,h%2?'#ffffff30':'#395d3e27')
  for(let h=0;h<6;h++){
   let x=rnd(40)+2,y=rnd(38)+4
   box(x,y,4,2,shade);box(x+2,y-2,1,3,shade);box(x+1,y+2,4,1,'#fbfaad87')
   if(!rnd(4))box(x,y-2,2,2,rnd(2)?'#fff6d4':'#ffcd45')
  }
  if(wet(t))water(i)
  if(t===4){peak(13,29,11,20);peak(29,36,16,33);peak(13,42,11,17);tree(38,44,5,true)}
  if(t===5)ore(i)
  if(t===1)for(let h=0;h<3;h++)for(let k=0;k<3;k++){
   const x0=7+k*15+rnd(3),y0=17+13*h+rnd(5)
   tree(x0,y0,6+rnd(3),!rnd(3))
   if(rnd(5)===0){box(x0-4,y0-12,3,2,'#fff7c4');box(x0,y0-10,2,2,'#ff9a88')}
  }
  if(!t&&j<0&&!u&&!rnd(5))tree(9+rnd(27),19+rnd(25),5)
  if(j===110||wet(t)&&Y===5)road(i)
  else if(j>=0||u){
   const k=kind(g,i)
   paving(k)
   if(j===100)civic()
   else if([0,1,104].includes(j)){
    for(let h=0;h<5;h++){box(3,h*8+4,42,6,h%2?'#c97c37':'#dea636');box(3,h*8+4,42,3,'#ffe16b')}
    tree(33,35,9)
   }else if(j===2||j===8){tree(13,28,9);tree(28,34,10);tree(37,42,7)}
   else if(k===1){house(5,5,24,19,'#d9522e');tree(35,23,7);house(19,21,24,19,'#ed7531');tree(10,41,7)}
   else if(k===2&&j!==10){flat(6,11,19,27,1);flat(24,6,17,30,0);for(let h=0;h<7;h++)box(10+h*4,32,4,6,h%2?'#e45737':'#ffeab3')}
   else if(k===3&&![20,22,23].includes(j))works()
   else facility(j)
   if(u){box(1,43,46,4,['','#248143','#1471bb','#c96c13'][u])}
  }
  pen.restore()
 }
 return sheet
}
