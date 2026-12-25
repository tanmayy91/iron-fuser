import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const pages = new Map([
  ['/', 'AEGIS.html'],
  ['/AEGIS.html', 'AEGIS.html'],
  ['/lab', 'Motion Lab.html'],
  ['/Motion%20Lab.html', 'Motion Lab.html']
])
const server = createServer(async (req, res) => {
  const name = pages.get(req.url.split('?')[0])
  if (!name || !['GET','HEAD'].includes(req.method)) return res.writeHead(404).end()
  try {
    const data = await readFile(new URL('../dist/' + name, import.meta.url))
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': data.length,
      'Cache-Control': 'no-store'
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch {
    res.writeHead(503).end('Build the game first with npm run build.')
  }
})
const port = Number(process.env.PORT) || 3000
server.listen(port, '0.0.0.0', () => console.log(`Iron Fuser http://0.0.0.0:${port}/   Motion Lab /lab`))
