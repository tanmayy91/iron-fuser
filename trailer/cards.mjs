// Renders every trailer title card / caption to 1920x1080 PNGs using the
// game's own typefaces and colour tokens (shell.css, cinema.css) so the
// overlays read as part of the same product.
//   node trailer/cards.mjs   -> trailer/out/cards/*.png
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, OUT, CHROME } from './lib.mjs'

const CARDS = join(OUT, 'cards')
mkdirSync(CARDS, { recursive: true })

const font = (pkg, file, family, weight, style = 'normal') =>
  `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64')}) format('woff2')}`

const FONTS = [
  font('barlow-condensed', 'barlow-condensed-latin-800-italic.woff2', 'Display', 800, 'italic'),
  font('barlow-condensed', 'barlow-condensed-latin-800-normal.woff2', 'Display', 800),
  font('oxanium', 'oxanium-latin-600-normal.woff2', 'Type', 600),
  font('oxanium', 'oxanium-latin-700-normal.woff2', 'Type', 700),
  font('oxanium', 'oxanium-latin-800-normal.woff2', 'Type', 800),
].join('\n')

// Suit names + roles straight from the game manifest.
const SUITS = [...readFileSync(join(ROOT, 'src/suits.js'), 'utf8').matchAll(/^\s*\['([^']+)',\s*'([^']+)',/gm)].map(m => [m[1], m[2]])
const SUIT_INDEXES = [0, 1, 3, 8, 12, 16, 27, 31, 32, 35]

const wordmark = readFileSync(join(ROOT, 'src/aegis.svg'), 'utf8')
  .replace('<svg ', '<svg style="width:1120px;height:auto;display:block;filter:drop-shadow(0 18px 60px rgba(0,0,0,.8))" ')
  .replace(/aria-label="[^"]*"/, '')

const BASE = `
  ${FONTS}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1920px;height:1080px;background:transparent;overflow:hidden}
  body{display:block;color:#f4f9ff;font-family:'Type',sans-serif;-webkit-font-smoothing:antialiased}
  .caption{position:absolute;left:118px;bottom:196px;isolation:isolate;max-width:1400px}
  .caption:before{content:"";position:absolute;z-index:-1;inset:-60px -120px -80px -80px;background:radial-gradient(ellipse at 24% 60%,rgba(4,2,9,.82),rgba(4,2,9,.45) 46%,transparent 74%)}
  .kicker{font:700 23px/1 'Type',sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#f3b544;margin-bottom:14px}
  h1{margin:0;font:italic 800 132px/.9 'Display',sans-serif;text-transform:uppercase;letter-spacing:.01em;
     background:linear-gradient(108deg,#ffdc92 0%,#f3b544 52%,#e0262b 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
     filter:drop-shadow(0 2px 3px rgba(0,0,0,.75)) drop-shadow(0 12px 30px rgba(0,0,0,.68))}
  .sub{margin-top:18px;padding-left:18px;border-left:3px solid #f3b544;font:600 25px/1.45 'Type',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(222,236,250,.86)}
  .cyan .kicker{color:#7fe3ff}
  .cyan h1{background:linear-gradient(108deg,#f4fdff 0%,#7de8ff 52%,#3aa8ff 100%);-webkit-background-clip:text;background-clip:text}
  .cyan .sub{border-color:#7fe3ff}
`

const caption = ({ kicker, title, sub, tone = '' }) =>
  `<div class="caption ${tone}"><div class="kicker">${kicker}</div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`

const slam = word => `
  <style>
    body{background:radial-gradient(ellipse at 50% 50%,#0d1018 0%,#05060a 62%,#020308 100%);display:flex;align-items:center;justify-content:center}
    .word{font:italic 800 330px/.9 'Display',sans-serif;text-transform:uppercase;letter-spacing:.015em;color:#f4f9ff;
      filter:drop-shadow(0 0 44px rgba(127,190,255,.22)) drop-shadow(0 10px 36px rgba(0,0,0,.9))}
    .word i{font-style:italic;color:#f3b544;filter:drop-shadow(0 0 30px rgba(243,181,68,.5))}
    .rule{position:absolute;left:50%;transform:translateX(-50%);top:calc(50% + 182px);height:2px;width:250px;background:linear-gradient(90deg,transparent,#f3b544 30%,#f3b544 70%,transparent)}
    .tag{position:absolute;left:0;right:0;bottom:118px;text-align:center;font:700 20px/1 'Type',sans-serif;letter-spacing:.46em;text-transform:uppercase;color:rgba(222,236,250,.5)}
  </style>
  <div class="word">${word}<i>.</i></div><div class="rule"></div>
  <div class="tag">Iron Fuser</div>`

const cards = {}

// Cold-open captions (placed over footage).
cards.card_hall = { html: caption({ kicker: 'Stark City · 18:42', title: 'Hall of Armor', sub: 'Aegis deck · suit bay' }) }
cards.card_chapter = { html: caption({ kicker: 'Chapter One', title: 'The Broken Sky', sub: 'An invasion over the city', tone: 'cyan' }) }
cards.card_break = { html: caption({ kicker: 'Open world', title: 'A city you can break', sub: 'Destructible blocks · collapse · debris', tone: 'cyan' }) }

// FLY. FIGHT. DESTROY. slams on opaque black.
cards.word_fly = { html: slam('Fly'), opaque: true }
cards.word_fight = { html: slam('Fight'), opaque: true }
cards.word_destroy = { html: slam('Destroy'), opaque: true }

// Suit lookbook captions.
for (const n of SUIT_INDEXES) {
  const [name, role] = SUITS[n]
  cards[`suit_${String(n).padStart(2, '0')}`] = { html: caption({ kicker: 'Hall of Armor', title: name, sub: role }) }
}

// End card layers, composited over black at 60 s.
cards.end_glow = {
  html: `<style>body{background:radial-gradient(ellipse 70% 46% at 50% 34%,rgba(243,181,68,.16) 0%,rgba(224,38,43,.07) 40%,transparent 72%)}</style>`,
}
cards.end_logo = { html: `<style>body{display:flex;align-items:center;justify-content:center;padding-bottom:190px}</style>${wordmark}` }
cards.end_tagline = {
  html: `<style>.t{position:absolute;left:0;right:0;top:628px;text-align:center;font:800 46px/1 'Display',sans-serif;font-style:italic;text-transform:uppercase;letter-spacing:.2em;color:#f4f9ff}
    .t b{color:#f3b544;font-weight:800}.t em{color:#7fe3ff}
    .m{position:absolute;left:0;right:0;top:712px;text-align:center;font:600 23px/1 'Type',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:rgba(222,236,250,.72)}
    .bar{position:absolute;left:50%;top:588px;transform:translateX(-50%);width:180px;height:2px;background:linear-gradient(90deg,transparent,#f3b544 30%,#f3b544 70%,transparent)}</style>
    <div class="bar"></div>
    <div class="t"><b>Fly</b>. <b>Fight</b>. <em>Destroy</em>.</div>
    <div class="m">36 suits · a destructible city · an invasion campaign</div>`,
}
cards.end_cta = {
  html: `<style>
    .wrap{position:absolute;left:0;right:0;top:806px;display:flex;flex-direction:column;align-items:center;gap:20px}
    .pill{display:flex;align-items:center;gap:16px;padding:18px 40px 18px 34px;border:2px solid #f3b544;border-radius:999px;background:rgba(243,181,68,.1);
      font:700 27px/1 'Type',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#ffdc92}
    .dot{width:10px;height:10px;border-radius:50%;background:#f3b544;box-shadow:0 0 14px #f3b544}
    .url{font:italic 800 62px/1 'Display',sans-serif;text-transform:uppercase;letter-spacing:.02em;background:linear-gradient(108deg,#ffdc92 0%,#f3b544 52%,#e0262b 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
    .credit{position:absolute;left:0;right:0;bottom:84px;text-align:center;font:600 19px/1 'Type',sans-serif;letter-spacing:.3em;text-transform:uppercase;color:rgba(222,236,250,.45)}
  </style>
  <div class="wrap">
    <div class="pill"><span class="dot"></span>Play free in your browser</div>
    <div class="url">aegis.mnimiy.com</div>
  </div>
  <div class="credit">In-engine footage · an open-source browser game</div>`,
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
for (const [name, def] of Object.entries(cards)) {
  await page.setContent(`<!doctype html><html><head><style>${BASE}</style></head><body>${def.html}</body></html>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(CARDS, name + '.png'), omitBackground: !def.opaque })
  console.log('card', name)
}
await browser.close()
console.log(readdirSync(CARDS).length, 'cards')
