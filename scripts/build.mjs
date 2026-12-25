import { embedFonts, fontLicense } from './fonts.mjs'
import { embed19 } from './embed19.mjs'
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const absWorkingDir=fileURLToPath(new URL('../',import.meta.url))
process.chdir(absWorkingDir)
const test=process.argv.includes('--test')
const wordmark=read('src/aegis.svg','utf8').trim()
const favicon='<link rel="icon" type="image/png" href="data:image/png;base64,'+read('src/iron-fuser-icon.png').toString('base64')+'">'
const template=path=>read(path,'utf8').replace('<!--WORDMARK-->',()=>wordmark).replace('</head>',()=>favicon+'</head>')
const motors=await build({absWorkingDir,entryPoints:['src/audio24/warm32.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',write:false,minify:true})
const js=await build({absWorkingDir,entryPoints:['src/main.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',legalComments:'inline',write:false,minify:!test,define:{...embed19(undefined,true),MOTOR_WORKER:JSON.stringify(motors.outputFiles[0].text),DEBUG:JSON.stringify(test)}})
const asset=name=>'data:image/jpeg;base64,'+read('src/textures/'+name+'.jpg').toString('base64')
const styles=embedFonts(['src/style.css','src/sl/controls.css','src/cockpit.css','src/settings32.css','src/invasion33.css','src/update33.css','src/touch33.css','src/shell.css','src/cinema.css','src/flow.css'].map(path=>read(path,'utf8')).join('\n'))
const html=template('src/index.html').replace('/*STYLE*/',()=>styles).replace('//!GAME',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('SKY_TEXTURE',()=>asset('clouds')).replace('ASPHALT_TEXTURES',()=>JSON.stringify(['Diffuse','nor_gl','Rough'].map(n=>asset('asphalt-'+n))))
mkdirSync(test?'test':'dist',{recursive:true})
const name=test?'test/diagnostics.html':'dist/AEGIS.html'
const license=read('LICENSE','utf8')+'\n'+'three\n'+read('node_modules/three/LICENSE','utf8').replaceAll('--','—')+'\n'+['oxanium','barlow-condensed'].map(n=>'@fontsource/'+n+'\n'+fontLicense(n)).join('\n')
writeFileSync(name,html+'\n<!-- AEGIS Credits\n'+license+'\nSL UI Library\n'+read('src/sl/LICENSE','utf8').replaceAll('--','—')+'\n'+read('src/audio24/CREDITS.md','utf8').replaceAll('--','—')+'\n-->\n')
console.log(name,Math.round(html.length/1024),'KiB')
if(!test){
 const lab=await build({absWorkingDir,entryPoints:['src/lab.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',legalComments:'inline',write:false,minify:true,define:embed19(['titan','wardrobe','rig23'],true)})
 const page=template('src/lab.html').replace('/*STYLE*/',()=>embedFonts(read('src/lab.css','utf8'))).replace('//!LAB',()=>lab.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('SKY_TEXTURE',()=>asset('clouds'))
 writeFileSync('dist/Motion Lab.html',page+'\n<!--\n'+license+'\n-->\n')
}
