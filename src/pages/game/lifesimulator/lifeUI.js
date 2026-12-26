import { postcards } from '../../../components/island/postcards.js'
import { labels } from './lifeData.js'

const photos = Object.fromEntries(postcards.map(p => [p.id, p.image]))
export const picture = key => photos[key] || photos.day
export const effects = delta => Object.entries(delta).map(([key, n]) =>
  labels[key] + (n > 0 ? '+' : '') + n).join('  ')
export const ledgerKey = 'zeta.island.life.v1'

export function readLedger() {
  const empty = { run: null, played: 0, history: [], talents: [], combos: [], endings: [], treasures: [] }
  try {
    const saved = JSON.parse(localStorage.getItem(ledgerKey))
    if (saved && Object.keys(empty).every(key => Object.hasOwn(saved, key)) &&
        (!saved.run || (saved.run.log?.length && saved.run.ids?.length === 3))) return saved
  } catch { /* A session can still be played without storage. */ }
  return empty
}

export function remember(ledger, run) {
  const add = (list, key) => { if (!list.includes(key)) list.push(key) }
  for (const id of run.ids) add(ledger.talents, id)
  for (const title of run.found) add(ledger.treasures, title)
  const latest = run.log.at(-1)
  const combo = run.log.find(entry => entry.type === '天赋共鸣')
  if (combo) add(ledger.combos, combo.title)
  if (run.done) {
    if (run.path !== null && run.age === 80) add(ledger.endings, latest.title)
    ledger.history.unshift(run)
    ledger.history.length = Math.min(10, ledger.history.length)
    ledger.played++
  }
  ledger.run = run.done ? null : run
}

export async function downloadCard(run, names) {
  const last = run.log.at(-1)
  const image = new Image()
  image.src = picture(last.art)
  await Promise.all([image.decode(), document.fonts.ready])
  const card = document.createElement('canvas')
  card.width = 1200
  card.height = 1120
  const ctx = card.getContext('2d')
  ctx.fillStyle = '#fffdf7'
  ctx.fillRect(0, 0, card.width, card.height)
  const scale = Math.max(1120 / image.width, 580 / image.height)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(40, 40, 1120, 580, 32)
  ctx.clip()
  ctx.drawImage(image, 600 - image.width * scale / 2, 330 - image.height * scale / 2, image.width * scale, image.height * scale)
  ctx.restore()
  ctx.fillStyle = '#078c91'
  ctx.font = '700 46px Caveat, cursive'
  ctx.fillText('My Island Life', 68, 700)
  ctx.fillStyle = '#163955'
  ctx.font = '900 62px Nunito, "Microsoft YaHei", sans-serif'
  ctx.fillText(last.title, 66, 788)
  ctx.font = '800 36px Nunito, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(run.age + ' 岁   ·   ' + run.done.score + ' 分   ·   ' + run.done.rank, 1130, 782)
  ctx.textAlign = 'left'
  ctx.font = '34px Nunito, "Microsoft YaHei", sans-serif'
  let line = '', y = 862
  for (const char of last.text) {
    if (ctx.measureText(line + char).width > 1050) {
      ctx.fillText(line, 70, y)
      y += 52
      line = ''
    }
    line += char
  }
  ctx.fillText(line, 70, y)
  ctx.fillStyle = '#486a7f'
  ctx.font = 'bold 29px Nunito, "Microsoft YaHei", sans-serif'
  ctx.fillText(names.join('   /   '), 70, 1055)
  ctx.textAlign = 'right'
  ctx.fillText('Zeta Island', 1130, 1055)
  const a = document.createElement('a')
  a.href = card.toDataURL('image/png')
  a.download = '小岛人生-' + last.title + '.png'
  a.click()
}
