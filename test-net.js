/* Tests the internet tools of Glitch Script against local stand-ins for Firebase and a Cloudflare Worker (no real accounts needed). */
const http = require('http'), cp = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');

if (process.argv[2] === '--server') {                        // the stand-in server runs in its own process
  const store = {}, scores = [];
  http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
    const u = new URL(q.url, 'http://x');
    if (u.pathname === '/_dump') { r.writeHead(200); return r.end(JSON.stringify({ store, scores })); }
    if (u.pathname.endsWith('.json')) {                       // Firebase-style
      const k = u.pathname.replace(/\.json$/, '');
      if (q.method === 'PUT') { store[k] = JSON.parse(b); r.writeHead(200); return r.end(b); }
      if (q.method === 'GET') { const kids = Object.keys(store).filter(x => x.startsWith(k + '/')); const v = store[k] !== undefined ? store[k] : kids.length ? Object.fromEntries(kids.map(x => [x.slice(k.length + 1), store[x]])) : null; r.writeHead(200); return r.end(JSON.stringify(v)); }
    }
    if (u.pathname === '/scores') {                           // Worker-style
      if (q.headers['x-key'] !== 'secret123') { r.writeHead(401); return r.end('{"error":"wrong or missing key"}'); }
      if (q.method === 'POST') { scores.push(JSON.parse(b)); r.writeHead(201); return r.end('{"ok":true}'); }
      if (q.method === 'GET') { r.writeHead(200); return r.end(JSON.stringify(scores)); }
    }
    r.writeHead(404); r.end('nope'); }); }).listen(0, '127.0.0.1', function () { console.log(this.address().port); });
} else {
  const server = cp.spawn('node', [__filename, '--server'], { stdio: ['ignore', 'pipe', 'inherit'] });
  server.stdout.once('data', async d => {
    const port = +String(d).trim(), base = 'http://127.0.0.1:' + port, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gsnet-'));
    let ok = 0, bad = 0; const T = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? ok++ : bad++; };
    const dump = async () => (await fetch(base + '/_dump')).json();
    const run = (name, edit) => { const f = path.join(tmp, name + '.glsc'); fs.writeFileSync(f, edit(fs.readFileSync(path.join(__dirname, 'examples', name + '.glsc'), 'utf8'))); const r = cp.spawnSync('node', [path.join(__dirname, 'glitch.js'), 'run', f], { encoding: 'utf8' }); return (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*m/g, ''); };
    let o = run('firebase', s => s.replace('https://YOUR-PROJECT-default-rtdb.firebaseio.com', base)), dmp = await dump();
    T('firebase: save returns 200', /saved\. answer code: 200/.test(o), o);
    T('firebase: the data really arrived', dmp.store['/glitch_scores/Ana'] && dmp.store['/glitch_scores/Ana'].score === 42, JSON.stringify(dmp));
    T('firebase: reads everyone back', /all scores: \{"Ana":\{"name":"Ana","score":42\}\}/.test(o), o);
    T('firebase: json_text pulls one value out', /Ana's score is 42/.test(o), o);
    o = run('cloudflare', s => s.replace('https://xaviar-api.YOUR-NAME.workers.dev', base).replace('PUT-YOUR-SECRET-KEY-HERE', 'secret123')); dmp = await dump();
    T('cloudflare: right key saves (201)', /saved\. answer code: 201/.test(o) && dmp.scores.length === 1, o);
    T('cloudflare: reads the top scores back', /top scores: \[\{"name":"Ana","score":42\}\]/.test(o), o);
    o = run('cloudflare', s => s.replace('https://xaviar-api.YOUR-NAME.workers.dev', base)); dmp = await dump();
    T('cloudflare: wrong key is refused (401) and nothing is saved', /saved\. answer code: 401/.test(o) && dmp.scores.length === 1, o);
    o = run('cloudflare', s => s.replace('https://xaviar-api.YOUR-NAME.workers.dev', 'http://127.0.0.1:9').replace('PUT-YOUR-SECRET-KEY-HERE', 'x'));
    T('no connection: code 0 and the program carries on', /saved\. answer code: 0/.test(o) && /top scores:/.test(o), o);
    const f = path.join(tmp, 'evil.glsc'); fs.writeFileSync(f, 'boot { say http_get("' + base + "/x'; touch " + tmp + "/PWNED; '\"), http_status(); }");
    cp.spawnSync('node', [path.join(__dirname, 'glitch.js'), 'run', f], { encoding: 'utf8' });
    T('a nasty address cannot run commands (no shell injection)', !fs.existsSync(path.join(tmp, 'PWNED')));
    console.log(ok + ' pass, ' + bad + ' fail'); server.kill(); process.exit(bad ? 1 : 0);
  });
}
