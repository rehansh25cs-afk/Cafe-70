import { useState } from 'react'
import { Link } from 'react-router-dom'
import qrcode from 'qrcode-generator'
function create(site, number) {
  try {
    const u = new URL(site)
    if (
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(u.hostname)
    )
      throw Error()
    u.pathname = u.pathname.replace(/\/(index|qr|menu)(\.html)?\/?$/i, '').replace(/\/?$/, '/') + 'menu'
    u.hash = u.search = ''
    const table = number.padStart(2, '0')
    u.searchParams.set('table', table)
    const qr = qrcode(0, 'M')
    qr.addData(u.href)
    qr.make()
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d'),
      n = qr.getModuleCount(),
      unit = Math.ceil(1024 / (n + 8))
    canvas.width = canvas.height = (n + 8) * unit
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#10151b'
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (qr.isDark(y, x)) ctx.fillRect((x + 4) * unit, (y + 4) * unit, unit, unit)
    return { table, href: u.href, img: canvas.toDataURL() }
  } catch {
    return { error: true }
  }
}
export default function QR() {
  const [site, setSite] = useState(location.origin),
    [number, setNumber] = useState('07'),
    [code, setCode] = useState(() => create(location.origin, '07'))
  return (
    <div className="landing qr">
      <style>{`@scope (.qr){
main { width:min(90%,540px); margin:40px auto; }
h1 { font-size:48px; white-space:normal; margin:24px 0; }
label { display:block; font-weight:650; margin-top:18px; }
input { width:100%; display:block; border:1px solid #959991; border-radius:8px; padding:12px; font:inherit; }
form .pill { margin:20px 0; }
article { text-align:center; padding:32px 12px; margin:20px auto; background:white; border:1px solid var(--ink); border-radius:12px; max-width:360px; }
article .logo { color:var(--teal); }
article img { display:block; width: min(100%,300px); margin:8px auto; }
#target { overflow-wrap:anywhere; text-decoration:underline; color:var(--teal); }
.tools {display:flex;gap:24px}
@media print { main > :not(article) {display:none} main {width:100%; margin:0} article {break-inside:avoid;} }
}`}</style>
      <main>
        <Link className="text-link" to="/">
          ← Café home
        </Link>
        <h1>
          Table <em>QR codes</em>
        </h1>
        <p>Use the public café website address to open the menu directly at a table.</p>
        <form
          onChange={() => setCode(null)}
          onSubmit={(e) => {
            e.preventDefault()
            setCode(create(site, number))
          }}
        >
          <label>
            Website address
            <input
              type="url"
              required
              value={site}
              onChange={(e) => setSite(e.target.value)}
              maxLength={512}
            />
          </label>
          <label>
            Table number
            <input
              required
              inputMode="numeric"
              pattern="[0-9]{1,3}"
              maxLength={3}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </label>
          <button className="pill">Create QR code</button>
        </form>
        {code?.error ? (
          <p role="alert">Use a website address reachable from a phone.</p>
        ) : (
          code && (
            <>
              <article>
                <div className="logo">Café 70°</div>
                <img src={code.img} alt="Menu QR code" />
                <h3>Scan for the menu</h3>
                <b>Table {code.table} · Seawoods</b>
              </article>
              <section>
                <a id="target" href={code.href}>
                  {code.href}
                </a>
                <div className="tools">
                  <a className="text-link" href={code.img} download={'Cafe70-' + code.table + '.png'}>
                    Download PNG
                  </a>
                  <button className="text-link" onClick={() => window.print()}>
                    Print table sign
                  </button>
                </div>
              </section>
            </>
          )
        )}
      </main>
    </div>
  )
}
