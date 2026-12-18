const fs = require('node:fs')
const path = require('node:path')
const read = (f, encoding = 'utf8') => fs.readFileSync(path.join(__dirname, f), encoding)
const classic = process.argv.includes('--classic')
const scripts = classic
  ? ['icons', 'data', 'grid', 'city', 'engine', 'council', 'tiles', 'planner', 'ui']
  : [
      'data',
      'grid',
      'city',
      'engine',
      'tiles',
      'almanac',
      'county',
      'society',
      'local',
      'finance',
      'symbols',
      'desk',
      'panels',
      'briefings',
      'sandbox',
      'play',
    ]
const styles = classic ? ['style', 'city', 'grid'] : ['county']
const html = read(classic ? 'game.html' : 'county.html')
  .replace('/*css*/', () => styles.map((f) => read(f + '.css')).join('\n'))
  .replace('/*js*/', () => scripts.map((f) => read(f + '.js')).join('\n'))
  .replace('COUNTY_ART', () => read('county.png', 'base64'))
// 合并为同一脚本后也要检查全局声明冲突。
new (require('node:vm').Script)(html.split('<script>')[1].split('</script>')[0])
const file = classic ? '溪桥镇.html' : '溪桥县.html'
fs.writeFileSync(path.join(__dirname, file), html)
console.log(file, Buffer.byteLength(html), 'bytes')
