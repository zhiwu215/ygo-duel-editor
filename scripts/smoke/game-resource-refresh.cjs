const { app, BrowserWindow } = require('electron')
const fs = require('fs'),
  p = require('path'),
  assert = require('assert/strict')
const wait = require('timers/promises').setTimeout
const Database = require('better-sqlite3')
const gameType = process.argv[2]
assert.ok(['mdpro3', 'ygopro'].includes(gameType))
const profile = fs.mkdtempSync(p.join(require('os').tmpdir(), 'yde-refresh-'))
console.log('profile', profile)
process.env.YGO_DUEL_EDITOR_USER_DATA = profile
const gameDirectory = p.join(profile, 'game')
const primary = gameType === 'mdpro3' ? 'Data/locales/zh-CN/cards.cdb' : 'cards.cdb'
function install(target, id, name) {
  const dest = p.join(gameDirectory, target)
  fs.mkdirSync(p.dirname(dest), { recursive: true })
  const db = new Database(':memory:')
  try {
    const strings = Array.from({ length: 16 }, (_, i) => 'str' + (i + 1) + ' text')
    db.exec(
      'CREATE TABLE texts(id integer primary key,name text,desc text,' + strings.join(',') + ')'
    )
    db.exec(
      'CREATE TABLE datas(id integer primary key,ot integer,alias integer,setcode integer,type integer,atk integer,def integer,level integer,race integer,attribute integer,category integer)'
    )
    db.prepare('INSERT INTO texts(id,name,desc) VALUES(?,?,?)').run(id, name, '')
    db.prepare('INSERT INTO datas VALUES(?,1,0,0,17,0,0,1,1,1,0)').run(id)
    fs.writeFileSync(dest, db.serialize())
  } finally {
    db.close()
  }
  return dest
}
const cdbPath = install(primary, 1, '主卡库测试卡')
const expansion = 'expansions/test-release.cdb'
if (gameType === 'mdpro3') {
  install(expansion, 2, '扩展测试卡')
  install('Data/locales/zh-SC/cards.cdb', 1, '语言切换测试卡')
  install('expansions/yde-custom.cdb', 3, '扩展测试卡')
}
fs.writeFileSync(
  p.join(profile, 'ygo-duel-editor-config.json'),
  JSON.stringify({ gameDirectory, cdbPath, gameType })
)
require('../../out/main/index.js')
async function until(check) {
  for (let i = 0; i < 80; i++) {
    if (await check()) return
    await wait(100)
  }
  throw new Error('等待超时：' + check)
}

async function test() {
  await app.whenReady()
  await until(() => BrowserWindow.getAllWindows().some((w) => !w.webContents.isLoading()))
  const main = BrowserWindow.getAllWindows()[0]
  const run = (code) => main.webContents.executeJavaScript(code)
  const count = (n) =>
    until(
      async () =>
        (await run("window.api.searchCards({keyword:'扩展测试卡'}).then(r=>r.total)")) === n
    )
  await run('window.notices=[];window.api.onGameResourceStatus(x=>window.notices.push(x));true')
  if (gameType === 'mdpro3') {
    await count(1)
    assert.equal(
      (await run('window.api.getCdbStatus()')).loadedPaths.filter((x) =>
        x.startsWith(gameDirectory)
      ).length,
      2
    )
    assert.ok((await run("window.api.setGameLanguage('zh-SC')")).success)
    await count(1)
  } else {
    await count(0)
    install(expansion, 2, '扩展测试卡')
    await count(1)
  }
  console.log('PASS discovery', gameType)
  await run("window.api.openSettingsWindow('paths')")
  await until(() =>
    BrowserWindow.getAllWindows().some((w) => w !== main && !w.webContents.isLoading())
  )
  const settings = BrowserWindow.getAllWindows().find((w) => w !== main)
  const ui = (code) => settings.webContents.executeJavaScript(code)
  const button =
    "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('重新加载'))"
  await until(() => ui('!!' + button))
  await ui('window.notices=[];window.api.onGameResourceStatus(x=>window.notices.push(x));true')
  await ui(button + '.click()')
  await until(() => ui("document.body.innerText.includes('游戏资源已重新加载')"))
  assert.equal(await run('window.notices.length'), 0)
  assert.equal(await ui('window.notices.length'), 1)
  console.log('PASS settings button')
  await run('window.api.setGameResourcesBusy(true)')
  await wait(100)
  fs.unlinkSync(p.join(gameDirectory, expansion))
  await ui(button + '.click()')
  await until(() => ui("window.notices.at(-1)?.includes('退出规则校验')"))
  await count(1)
  await run('window.api.setGameResourcesBusy(false)')
  await count(0)
  await until(() => ui("window.notices.at(-1)?.includes('已重新加载')"))
  assert.equal(await run('window.notices.length'), 0)
  assert.equal(await ui('window.notices.length'), 3)
  console.log('PASS deferred removal')
  install(expansion, 2, '扩展测试卡')
  await count(1)
  fs.writeFileSync(p.join(gameDirectory, expansion), 'incomplete')
  await run('window.api.reloadGameResources()')
  await until(() => run("window.notices.at(-1)?.includes('加载失败')"))
  await count(1)
  install(expansion, 4, '替换后的卡片')
  await count(0)
  console.log('PASS interrupted update, reinstall and same path replacement')
  await run(
    'window.images=0;window.api.onCardImageUpdated(()=>window.images++);window.notices=[];true'
  )
  const pics = p.join(gameDirectory, 'expansions', 'pics')
  fs.mkdirSync(pics)
  fs.writeFileSync(p.join(pics, '4.jpg'), 'image')
  await until(() => run('window.images > 0'))
  assert.equal(await run('window.notices.length'), 0)
  const scripts = p.join(gameDirectory, 'expansions', 'script')
  fs.mkdirSync(scripts)
  fs.writeFileSync(p.join(scripts, 'c4.lua'), '')
  await until(() => run('window.images > 1'))
  assert.equal(await run('window.notices.length'), 0)
  assert.equal(await ui('window.notices.length'), 3)
  console.log('PASS image and script changes')
}
setTimeout(() => app.exit(2), 60000)
test().then(
  () => app.exit(0),
  (err) => {
    console.error(err)
    app.exit(1)
  }
)
