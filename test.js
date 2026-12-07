const cp=require('child_process'),fs=require('fs'),path=require('path');const {translate}=require('./glitch.js');let ok=0,bad=0;
const T=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+(x||'')));c?ok++:bad++};
const run=(f,input)=>{const r=cp.spawnSync('node',['glitch.js','run',f],{encoding:'utf8',input});return {out:(r.stdout||'').replace(/\x1b\[[0-9;]*m/g,''),code:r.status}};
let r=run('examples/hello.glsc');T('hello runs',r.code===0&&/welcome, player/.test(r.out)&&r.out.split('beep boop').length===4,r.out);
r=run('examples/lists.glsc');T('lists: each, from-to, down to, say;',/neon!/.test(r.out)&&/total score: 16/.test(r.out)&&/3 +2 +1/.test(r.out)&&/words with say inside: say hello x/.test(r.out),r.out);
r=run('examples/battle.glsc');T('bots: struct with func, loop forever, break',r.code===0&&/battle over!/.test(r.out)&&/HP left: 0/.test(r.out),r.out);
r=run('examples/guess.glsc','10\n10\n10\n10\n10\n');T('guess: func -> words, ask, loop from to, otherwise if',r.code===0&&/(too (low|high)|YES)/.test(r.out),r.out);
r=cp.spawnSync('node',['glitch.js','check','examples/oops.glsc'],{encoding:'utf8'});const o=r.stdout.replace(/\x1b\[[0-9;]*m/g,'');
T('mistakes give a friendly message with the right line',/SIGNAL LOST/.test(o)&&/line [345]/.test(o)&&/;/.test(o)&&!/error:/.test(o),o);
const src='boot { say "boot func loop say"; let s = "a ## b // c"; ## real note\n show s; say; }';const cpp=translate(src);
T('words inside strings stay untouched',cpp.includes('"boot func loop say"')&&cpp.includes('"a ## b // c"'));
T('## note becomes // note',cpp.includes('// real note'));
T('line count is kept (errors point at your lines)',translate('a\nb\n/* x\ny */ c\nd').split('\n').length-translate('').split('\n').length===4);
const bad2=path.join(require('os').tmpdir(),'nomain.glsc');fs.writeFileSync(bad2,'func hi() { say "x"; }\n');r=cp.spawnSync('node',['glitch.js','run',bad2],{encoding:'utf8'});T('no boot gives a plain hint',/boot/.test(r.stdout),r.stdout);
for(const l of ['glitch.cmd','gs.cmd','glitchscript.cmd']){const t=fs.readFileSync(l,'utf8');const m=[...t.matchAll(/dp0([\w.]+\.js)/g)].map(x=>x[1]);T('launcher '+l+' points at a file that exists',m.length>0&&m.every(f=>fs.existsSync(f)),m.join());}
const mk=fs.readFileSync('make_msi.py','utf8');const listed=(mk.match(/for f in \[([^\]]+)\]: comp/)||[,''])[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1));T('every file the installer packs exists',listed.every(f=>fs.existsSync(f)),listed.join());
r=cp.spawnSync('node',['glitch.js','check','examples/snake.glsc'],{encoding:'utf8'});T('snake.glsc compiles',r.status===0&&/ALL CLEAR/.test(r.stdout),r.stdout+r.stderr);
{const r2=cp.spawnSync('node',['test-net.js'],{encoding:'utf8'});T('internet tools (Firebase and Cloudflare stand-ins)',r2.status===0,r2.stdout.slice(-300))}
console.log(ok+' pass, '+bad+' fail');process.exit(bad?1:0);
