const fs=require("fs")
const read=f=>fs.readFileSync(f,'utf8')
const html=read('game.html').replace('/*css*/',()=>read('style.css')+'\n'+read('city.css')+'\n'+read('grid.css')).replace('/*js*/',()=>['icons','data','grid','city','engine','council','tiles','planner','ui'].map(f=>read(f+'.js')).join('\n'))
fs.writeFileSync('溪桥镇.html',html)
