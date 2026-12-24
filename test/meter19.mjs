import {chromium} from 'playwright-core'
import {newGamePage} from './game-page.mjs'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const executablePath=[process.env.STEEL_BROWSER,'/usr/bin/google-chrome','/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath,args:['--enable-webgl','--disable-background-timer-throttling']})
const page=await newGamePage(browser,{viewport:{width:1600,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request '+req.url())})
const file=pathToFileURL(resolve('dist/AEGIS.html')).href
const meter=page.locator('#meter19')
const wait=()=>page.waitForFunction(()=>document.querySelector('#meter19 strong')?.textContent.match(/^[1-9]\d* FPS$/))
try{
  await page.goto(file)
  await page.waitForFunction(()=>document.body.dataset.mode==='home',null,{timeout:60000})
  assert(!await meter.isVisible())
  await page.keyboard.press('F4');await wait()
  assert(await meter.isVisible())
  await page.locator('#start').click()
  await page.waitForFunction(()=>document.body.dataset.mode==='play')
  await page.keyboard.down('w')
  await page.waitForTimeout(760);await page.keyboard.up('w')
  assert.match(await meter.textContent(),/FPS.+ms.+×/)
  await page.keyboard.press('F4')
  assert(!await meter.isVisible())
  await page.goto(file+'?fps=1&pilot=0')
  await wait()
  assert(await meter.isVisible())
  assert.deepEqual(errors,[])
  console.log('OFFLINE FPS OK | hangar, run, F4, pilot=0, no network requests')
}finally{await browser.close()}
