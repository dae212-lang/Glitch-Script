#!/usr/bin/env node
/* Glitch Script : C++ in a cyber style that kids can read.
   glitch new <name>           make a starter program (name.glsc)
   glitch convert <file.glsc> exe   turn it into a real program (.exe on Windows) you can share
   glitch play <file.glsc>    run it and stay open with a menu (double-click does this)
   glitch build <file.glsc>  write the C++ (file.cpp)
   glitch run   <file.glsc>  build, compile with g++ and run
   glitch check <file.glsc>  only look for mistakes
   glitch show  <file.glsc>  print the C++ it makes
   Needs: Node.js and g++ (only for run/check). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const VERSION = '2.1';
const WIN = process.platform === 'win32';

/* ---------- the little runtime every program gets (so kids can say random(1,6), cyan("hi"), wait(1)) ---------- */
const PRELUDE = `// ---- made by Glitch Script ${VERSION}: this is normal C++ ----
#include <iostream>
#include <string>
#include <vector>
#include <cmath>
#include <cstdlib>
#include <ctime>
#include <chrono>
#include <thread>
#include <random>
#include <sstream>
#include <algorithm>
#include <cctype>
#ifdef _WIN32
  #ifndef NOMINMAX
  #define NOMINMAX
  #endif
  #ifndef WIN32_LEAN_AND_MEAN
  #define WIN32_LEAN_AND_MEAN
  #endif
  #include <conio.h>
  #include <windows.h>
#else
  #include <termios.h>
  #include <unistd.h>
#endif
namespace gx { inline std::mt19937& rng() { static std::mt19937 g(std::random_device{}()); return g; }
  #ifdef _WIN32
  struct Start { Start() { std::cout << std::boolalpha; HANDLE o = GetStdHandle(STD_OUTPUT_HANDLE); DWORD m = 0; if (GetConsoleMode(o, &m)) SetConsoleMode(o, m | 0x0004); } } start_once;
  inline void raw_on() {}
#else
  struct Start { Start() { std::cout << std::boolalpha; } } start_once;
  inline termios& saved() { static termios t; return t; }
  inline void raw_off() { tcsetattr(STDIN_FILENO, TCSANOW, &saved()); }
  inline void raw_on() { static bool done = false; if (done) return; done = true; if (!isatty(STDIN_FILENO)) return; tcgetattr(STDIN_FILENO, &saved()); termios r = saved(); r.c_lflag &= ~(ICANON | ECHO); r.c_cc[VMIN] = 0; r.c_cc[VTIME] = 0; tcsetattr(STDIN_FILENO, TCSANOW, &r); std::atexit(raw_off); }
#endif
}
inline char key() { gx::raw_on();
#ifdef _WIN32
  return _kbhit() ? (char)std::tolower(_getch()) : (char)0;
#else
  unsigned char c; return read(STDIN_FILENO, &c, 1) == 1 ? (char)std::tolower(c) : (char)0;
#endif
}
inline void hide_cursor() { std::cout << "\\033[?25l"; }
inline void show_cursor() { std::cout << "\\033[?25h" << std::flush; }
inline void home() { std::cout << "\\033[H"; }
inline std::string repeat(const std::string& s, int n) { std::string r; for (int i = 0; i < n; i++) r += s; return r; }
template <class T> void add_front(std::vector<T>& v, const T& x) { v.insert(v.begin(), x); }
template <class T> void remove_last(std::vector<T>& v) { v.pop_back(); }
inline int random(int lo, int hi) { if (hi < lo) std::swap(lo, hi); return std::uniform_int_distribution<int>(lo, hi)(gx::rng()); }
inline bool chance(int percent) { return random(1, 100) <= percent; }
inline void wait(double seconds) { std::cout << std::flush; std::this_thread::sleep_for(std::chrono::milliseconds((long long)(seconds * 1000))); }
inline void clear_screen() { std::cout << "\\033[2J\\033[H"; }
template <class T> std::string str(const T& v) { std::ostringstream o; o << v; return o.str(); }
inline int len(const std::string& s) { return (int)s.size(); }
template <class T> int len(const std::vector<T>& v) { return (int)v.size(); }
template <class T> T pick(const std::vector<T>& v) { return v[random(0, (int)v.size() - 1)]; }
inline std::string cyan(const std::string& s) { return "\\033[96m" + s + "\\033[0m"; }
inline std::string pink(const std::string& s) { return "\\033[95m" + s + "\\033[0m"; }
inline std::string lime(const std::string& s) { return "\\033[92m" + s + "\\033[0m"; }
inline std::string amber(const std::string& s) { return "\\033[93m" + s + "\\033[0m"; }
inline std::string red(const std::string& s) { return "\\033[91m" + s + "\\033[0m"; }
inline std::string dim(const std::string& s) { return "\\033[2m" + s + "\\033[0m"; }
inline std::string glitchy(std::string s, int percent = 15) { const std::string junk = "#@%&*?!/|~"; for (auto& c : s) if (c != ' ' && chance(percent)) c = junk[random(0, (int)junk.size() - 1)]; return s; }
inline void banner(const std::string& s) { std::string bar(s.size() + 4, '='); std::cout << cyan(bar) << "\\n" << cyan("| ") << pink(s) << cyan(" |") << "\\n" << cyan(bar) << "\\n"; }
// ---- internet: http_get / http_post / http_put / http_patch / http_delete (uses curl, which Windows 10+, Mac and Linux already have) ----
#ifdef _WIN32
  #define GX_POPEN _popen
  #define GX_PCLOSE _pclose
#else
  #define GX_POPEN popen
  #define GX_PCLOSE pclose
#endif
inline int& http_status() { static int code = 0; return code; }                    // the last answer code (200 = ok, 0 = could not connect)
inline std::string gx_arg(const std::string& s) {
#ifdef _WIN32
  for (char c : s) if (c == '"' || c == '%' || c == '^' || c == '\\n' || c == '\\r') return "\\"bad-text\\"";
  return "\\"" + s + "\\"";
#else
  std::string r = "'"; for (char c : s) { if (c == '\\'') r += "'\\\\''"; else r += c; } return r + "'";
#endif
}
inline std::string http_send(const std::string& method, const std::string& url, const std::string& body = "", const std::vector<std::string>& headers = {}) {
  if (url.rfind("https://", 0) != 0 && url.rfind("http://", 0) != 0) { http_status() = 0; return ""; }
  std::string cmd = "curl -s -m 20 -X " + method + " -w \\"\\\\n%{http_code}\\" ";
  for (auto& h : headers) cmd += "-H " + gx_arg(h) + " ";
  std::string tmp;
  if (!body.empty()) {
    const char* d = std::getenv("TMPDIR"); if (!d) d = std::getenv("TEMP"); if (!d) d = "/tmp";
    tmp = std::string(d) + "/glsc_body_" + std::to_string(random(100000, 999999)) + ".txt";
    FILE* f = std::fopen(tmp.c_str(), "wb"); if (f) { std::fwrite(body.data(), 1, body.size(), f); std::fclose(f); }
    cmd += "-H \\"Content-Type: application/json\\" --data-binary " + gx_arg("@" + tmp) + " ";
  }
  cmd += gx_arg(url);
#ifdef _WIN32
  cmd += " 2>nul";
#else
  cmd += " 2>/dev/null";
#endif
  std::string out; FILE* p = GX_POPEN(cmd.c_str(), "r");
  if (p) { char buf[4096]; size_t n; while ((n = std::fread(buf, 1, sizeof buf, p)) > 0) out.append(buf, n); GX_PCLOSE(p); }
  if (!tmp.empty()) std::remove(tmp.c_str());
  size_t cut = out.rfind('\\n'); http_status() = 0;
  if (cut != std::string::npos) { http_status() = std::atoi(out.c_str() + cut + 1); out.resize(cut); }
  return out;
}
inline std::string http_get(const std::string& url, const std::vector<std::string>& headers = {}) { return http_send("GET", url, "", headers); }
inline std::string http_post(const std::string& url, const std::string& body, const std::vector<std::string>& headers = {}) { return http_send("POST", url, body, headers); }
inline std::string http_put(const std::string& url, const std::string& body, const std::vector<std::string>& headers = {}) { return http_send("PUT", url, body, headers); }
inline std::string http_patch(const std::string& url, const std::string& body, const std::vector<std::string>& headers = {}) { return http_send("PATCH", url, body, headers); }
inline std::string http_delete(const std::string& url, const std::vector<std::string>& headers = {}) { return http_send("DELETE", url, "", headers); }
// a very small helper: json_text("{\\"name\\":\\"Ana\\",\\"score\\":5}", "name") gives Ana  (for simple, flat answers)
inline std::string json_text(const std::string& j, const std::string& key) {
  size_t k = j.find("\\"" + key + "\\""); if (k == std::string::npos) return "";
  size_t c = j.find(':', k); if (c == std::string::npos) return ""; c++; while (c < j.size() && (j[c] == ' ' || j[c] == '\\n')) c++;
  if (c < j.size() && j[c] == '"') { std::string r; for (size_t i = c + 1; i < j.size() && j[i] != '"'; i++) { if (j[i] == '\\\\' && i + 1 < j.size()) i++; r += j[i]; } return r; }
  size_t e = c; while (e < j.size() && j[e] != ',' && j[e] != '}' && j[e] != ']') e++; std::string r = j.substr(c, e - c); while (!r.empty() && r.back() == ' ') r.pop_back(); return r;
}
// ---- your program starts below ----
`;

/* ---------- step 1: hide strings and comments so words inside them are never touched ---------- */
function mask(src) {
  const store = []; let out = '', i = 0;
  const put = txt => { store.push(txt); return '\u0001' + (store.length - 1) + '\u0002'; };
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/' || c === '#' && n === '#') { let j = i; while (j < src.length && src[j] !== '\n') j++; out += put('//' + src.slice(i + 2, j)); i = j; continue; }
    if (c === '/' && n === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? src.length : j + 2; const txt = src.slice(i, j); out += put(txt.replace(/\n/g, ' ')) + '\n'.repeat((txt.match(/\n/g) || []).length); i = j; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; } if (src[j] === c) j++; out += put(src.slice(i, j)); i = j; continue; }
    out += c; i++;
  }
  return { text: out, store };
}
const unmask = (t, store) => t.replace(/\u0001(\d+)\u0002/g, (m, k) => store[+k]);

/* ---------- helpers ---------- */
const NOT_AFTER = '(?<![\\w.:>$])';                                   // not part of another name, not obj.say, not std::say
const word = w => new RegExp(NOT_AFTER + w + '(?![\\w])', 'g');
function stmtEnd(t, from) { let d = 0; for (let k = from; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (d === 0) return -1; d--; } else if (c === ';' && d === 0) return k; } return -1; }
function splitTop(s) { const out = []; let d = 0, cur = ''; for (const c of s) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; }
function statement(t, name, build) {
  const re = new RegExp(NOT_AFTER + name + '(?![\\w])', 'g'); let out = '', last = 0, m;
  while ((m = re.exec(t))) { const after = m.index + name.length, end = stmtEnd(t, after); if (end < 0) continue; out += t.slice(last, m.index) + build(t.slice(after, end)); last = end + 1; re.lastIndex = last; }
  return out + t.slice(last);
}
function closeOf(t, open) { let d = 0; for (let k = open; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}') { d--; if (d === 0) return k; } } return -1; }

/* ---------- step 2: the translation (every step keeps the line count, so errors point at YOUR lines) ---------- */
function translate(src) {
  const { text, store } = mask(src); let t = text, n = 0;

  /* bot Name { ... }   ->   struct Name { ... };   */
  { const re = /(?<![\w.:>$])bot\s+[A-Za-z_]\w*[^{;]*\{/g, hits = []; let m;
    while ((m = re.exec(t))) { const open = m.index + m[0].length - 1, close = closeOf(t, open); if (close > 0) hits.push([m.index, close]); }
    hits.sort((a, b) => b[1] - a[1]).forEach(([s, c]) => { t = t.slice(0, c + 1) + ';' + t.slice(c + 1); t = t.slice(0, s) + 'struct' + t.slice(s + 3); }); }

  /* boot { }  ->  int main() { }   */
  t = t.replace(new RegExp(NOT_AFTER + 'boot\\s*(\\(\\s*\\))?\\s*\\{', 'g'), 'int main() {');

  /* func name(params) -> type {      ->   type name(params) {      */
  t = t.replace(new RegExp(NOT_AFTER + 'func\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*->\\s*([^{;]+?)\\s*([{;])', 'g'), (m, nm, ps, ty, e) => `${ty} ${nm}(${ps}) ${e}`);
  t = t.replace(new RegExp(NOT_AFTER + 'func\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*([{;])', 'g'), (m, nm, ps, e) => `void ${nm}(${ps}) ${e}`);

  /* loops */
  t = t.replace(new RegExp(NOT_AFTER + 'loop\\s+forever\\s*\\{', 'g'), 'while (true) {');
  t = t.replace(new RegExp(NOT_AFTER + 'loop\\s+each\\s+([A-Za-z_]\\w*)\\s+in\\s+([^\\n{]+?)\\s*\\{', 'g'), (m, v, l) => `for (auto& ${v} : ${l}) {`);
  t = t.replace(new RegExp(NOT_AFTER + 'loop\\s+([A-Za-z_]\\w*)\\s+from\\s+([^\\n{]+?)\\s+down\\s+to\\s+([^\\n{]+?)\\s*\\{', 'g'), (m, v, a, b) => `for (int ${v} = (${a}); ${v} >= (${b}); ${v}--) {`);
  t = t.replace(new RegExp(NOT_AFTER + 'loop\\s+([A-Za-z_]\\w*)\\s+from\\s+([^\\n{]+?)\\s+to\\s+([^\\n{]+?)(?:\\s+step\\s+([^\\n{]+?))?\\s*\\{', 'g'), (m, v, a, b, s) => `for (int ${v} = (${a}); ${v} <= (${b}); ${v} += (${s || 1})) {`);
  t = t.replace(new RegExp(NOT_AFTER + 'loop\\s+([^\\n{]+?)\\s+times\\s*\\{', 'g'), (m, c) => `for (int _gx${++n} = 0; _gx${n} < (${c}); _gx${n}++) {`);

  /* let x = 5;  ->  auto x = 5;     (let num x = 5;  ->  int x = 5;) */
  t = t.replace(new RegExp(NOT_AFTER + 'let\\s+(?=([^\\n;]*))', 'g'), (m, rest) => /^[A-Za-z_]\w*\s*(=|;|\{|\()/.test(rest) ? 'auto ' : '');

  /* say / show / ask */
  const sayLike = nl => body => body.trim() === '' ? (nl ? 'std::cout << "\\n";' : ';') : 'std::cout << ' + splitTop(body).map(a => '(' + a.trim() + ')').join(' << " " << ') + (nl ? ' << "\\n";' : ';');
  t = statement(t, 'say', sayLike(true));
  t = statement(t, 'show', sayLike(false));
  t = statement(t, 'ask', body => { const b = body.trim(); const ln = /^line\s+(.+)$/.exec(b); return ln ? `std::getline(std::cin >> std::ws, ${ln[1]});` : 'std::cin >> ' + splitTop(b).map(a => a.trim()).join(' >> ') + ';'; });

  /* words */
  t = t.replace(new RegExp(NOT_AFTER + 'elsewhen(?![\\w])', 'g'), 'else if').replace(word('otherwise'), 'else');
  t = t.replace(/(?<![\w.:>$])list\s*</g, 'std::vector<');
  const TYPES = { num: 'int', bignum: 'long long', decimal: 'double', flag: 'bool', words: 'std::string', glyph: 'char', nothing: 'void', on: 'true', off: 'false' };
  for (const k in TYPES) t = t.replace(word(k), TYPES[k]);

  return PRELUDE + '#line 1 "SOURCE"\n' + unmask(t, store);
}

/* ---------- friendly error messages ---------- */
function friendly(msg) {
  let m;
  if ((m = /'([^']+)' was not declared in this scope/.exec(msg))) return `I don't know the name "${m[1]}". Did you spell it right? Make it first with:  let ${m[1]} = ...;`;
  if ((m = /use of undeclared identifier '([^']+)'/.exec(msg))) return `I don't know the name "${m[1]}". Did you spell it right? Make it first with:  let ${m[1]} = ...;`;
  if (/unknown type name/.test(msg)) return "I don't know that kind of thing. The kinds are: num, decimal, flag, glyph, words, list<...>.";
  if (/invalid operands to binary expression|no viable (overloaded|conversion)|cannot initialize|no matching (function|member)/.test(msg)) return "Those two things can't be mixed here (for example words and a num), or the function got the wrong kind of value.";
  if (/undefined symbol: main/.test(msg)) return 'I cannot find where the program starts. Add a  boot { ... }  block.';
  if (/expected ';'|expected ',' or ';'|expected '[,;]' (or|before)/.test(msg)) return 'A ; is missing. Look at the end of this line, or the line just above it.';
  if (/expected '\}'|expected declaration before '\}'|expected unqualified-id before '\}'/.test(msg)) return 'A { or } is missing or there is one too many.';
  if (/expected '\)'/.test(msg)) return 'A ) is missing. Every ( needs a ) to close it.';
  if (/no match for 'operator[<>]{2}'/.test(msg) || /no match for 'operator[-+*\/=]'/.test(msg)) return "Those two things can't be mixed here (for example words and a num).";
  if (/invalid conversion from|cannot convert|conversion from/.test(msg)) return "That value is the wrong kind. For example, words can't go into a num.";
  if (/redeclaration|redefinition|conflicting declaration/.test(msg)) return 'You made that name twice. Use a different name.';
  if (/too few arguments/.test(msg)) return 'You gave a function fewer things than it needs.';
  if (/too many arguments/.test(msg)) return 'You gave a function more things than it needs.';
  if (/does not name a type/.test(msg)) return "I don't know that kind of thing. The kinds are: num, decimal, flag, glyph, words, list<...>.";
  if (/undefined reference to `main'/.test(msg) || /undefined reference to 'main'/.test(msg)) return 'I cannot find where the program starts. Add a  boot { ... }  block.';
  return msg;
}
const C = process.stdout.isTTY && !process.env.NO_COLOR ? { r: '\x1b[91m', c: '\x1b[96m', d: '\x1b[2m', z: '\x1b[0m' } : { r: '', c: '', d: '', z: '' };
function showErrors(stderr, file, srcLines) {
  const seen = new Set(); let any = false;
  for (const line of stderr.split('\n')) {
    let m = /^(.*?):(\d+):(\d+): (?:fatal )?error: (.*)$/.exec(line);
    if (m && path.basename(m[1]) === path.basename(file)) { const key = m[2] + m[4]; if (seen.has(key)) continue; seen.add(key); any = true;
      console.log(`\n${C.r}SIGNAL LOST${C.z} ${C.d}${path.basename(file)} line ${m[2]}${C.z}\n  ${friendly(m[4])}\n  ${C.c}> ${(srcLines[+m[2] - 1] || '').trim()}${C.z}`); continue; }
    if ((m = /undefined reference to [`']main'|undefined symbol: main/.exec(line)) && !seen.has('main')) { seen.add('main'); any = true; console.log(`\n${C.r}SIGNAL LOST${C.z}\n  ${friendly(line)}`); }
  }
  if (!any && stderr.trim()) console.log(stderr);
}

/* ---------- command line ---------- */
function buildCpp(file) { const src = fs.readFileSync(file, 'utf8'); return { src, cpp: translate(src).replace('#line 1 "SOURCE"', `#line 1 "${path.basename(file)}"`) }; }
/* find a C++ compiler: GLITCHPP_CXX, the one bundled with the Windows installer (zig), g++, then clang++ */
const NO_COMPILER = 'I need a C++ compiler to run programs, and I could not find one.\nThe full Glitch Script installer includes one. If you copied glitch.js by hand, install g++ (Windows: MSYS2 or MinGW; Mac: xcode-select --install; Linux: sudo apt install g++).';
function findCompiler() {
  if (process.env.GLITCHPP_CXX) return { cmd: process.env.GLITCHPP_CXX, pre: [] };
  const zig = path.join(__dirname, 'zig', WIN ? 'zig.exe' : 'zig'); if (fs.existsSync(zig)) return { cmd: zig, pre: ['c++'] };
  for (const c of ['g++', 'clang++']) { const r = cp.spawnSync(c, ['--version'], { encoding: 'utf8' }); if (!r.error && r.status === 0) return { cmd: c, pre: [] }; }
  return null;
}
function compile(file, run) {
  const { src, cpp } = buildCpp(file), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), cppFile = path.join(dir, path.basename(file).replace(/\.\w+$/, '') + '.cpp'), exe = path.join(dir, WIN ? 'prog.exe' : 'prog');
  fs.writeFileSync(cppFile, cpp);
  const cc = findCompiler();
  if (!cc) { console.log(NO_COMPILER); return 2; }
  const r = cp.spawnSync(cc.cmd, [...cc.pre, '-std=c++17', '-fno-diagnostics-color', '-o', exe, cppFile], { encoding: 'utf8' });
  if (r.error) { console.log('The C++ compiler could not start (' + r.error.message + ').'); return 2; }
  if (r.status !== 0) { showErrors(r.stderr, path.basename(file), src.split('\n')); return 1; }
  if (!run) { console.log(`${C.c}ALL CLEAR${C.z} no mistakes found in ${path.basename(file)}`); return 0; }
  const code = cp.spawnSync(exe, [], { stdio: 'inherit' }).status || 0;
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  return code;
}
/* glitch convert example.glsc exe : a stand-alone program that runs on its own (no Glitch Script needed to run it) */
function convert(file, target, rest) {
  if (target !== 'exe' && target !== 'cpp') { console.log('I can convert to: exe  or  cpp.   Example:  glitch convert ' + (file || 'example.glsc') + ' exe'); return 1; }
  const oi = rest.indexOf('-o'), { src, cpp } = buildCpp(file), base = file.replace(/\.\w+$/, '');
  if (target === 'cpp') { const out = oi >= 0 && rest[oi + 1] ? rest[oi + 1] : base + '.cpp'; fs.writeFileSync(out, cpp); console.log('Wrote ' + out); return 0; }
  let out = oi >= 0 && rest[oi + 1] ? rest[oi + 1] : base; if (WIN && !/\.exe$/i.test(out)) out += '.exe';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), cppFile = path.join(dir, 'prog.cpp'); fs.writeFileSync(cppFile, cpp);
  const cc = findCompiler(); if (!cc) { console.log(NO_COMPILER); return 2; }
  const bundled = cc.pre.length > 0, flags = ['-std=c++17', '-O2', '-fno-diagnostics-color'].concat(bundled ? [] : (WIN ? ['-static', '-s'] : ['-s']));
  const r = cp.spawnSync(cc.cmd, [...cc.pre, ...flags, '-o', path.resolve(out), cppFile], { encoding: 'utf8' });
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  if (r.error) { console.log('The C++ compiler could not start (' + r.error.message + ').'); return 2; }
  if (r.status !== 0) { showErrors(r.stderr, path.basename(file), src.split('\n')); return 1; }
  const kb = Math.max(1, Math.round(fs.statSync(out).size / 1024));
  console.log(`${C.c}BUILT${C.z} ${out}  (${kb} KB)\nIt runs on its own: ${WIN ? out : './' + out}${WIN ? '' : '\nNote: a program built on this computer runs on the same kind of computer (build on Windows to get a Windows .exe).'}`); return 0;
}
/* glitch play file.glsc : the runner. Double-clicking a .glsc file does this. Runs it, then waits so the window does not vanish. */
function editFile(file) {
  const ed = process.env.VISUAL || process.env.EDITOR;
  if (WIN) cp.spawn('notepad.exe', [file], { detached: true, stdio: 'ignore' }).unref();
  else if (ed) cp.spawnSync(ed, [file], { stdio: 'inherit' });
  else cp.spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [file], { detached: true, stdio: 'ignore' }).unref();
}
async function play(file) {
  const name = path.basename(file);
  const go = () => { console.log(`${C.c}>>> ${name}${C.z}\n`); const code = compile(file, true); console.log(`\n${C.d}[ finished${code ? ' with problems' : ''} ]${C.z}`); return code; };
  let code = go();
  if (!process.stdin.isTTY) return code;
  const menu = () => console.log(`${C.c}[R]${C.z} run again   ${C.c}[E]${C.z} edit   ${C.c}[C]${C.z} make .exe   ${C.c}[Q]${C.z} quit`);
  menu();
  process.stdin.setRawMode(true); process.stdin.resume();
  await new Promise(done => process.stdin.on('data', d => {
    const k = String(d).toLowerCase();
    if (k === '\u0003' || k === 'q' || k === '\u001b' || k === '\r') { done(); return; }
    if (k === 'r') { process.stdin.setRawMode(false); console.log(); code = go(); process.stdin.setRawMode(true); menu(); }
    else if (k === 'e') { editFile(file); console.log('Opened in your editor. Save it, then press R to run again.'); }
    else if (k === 'c') { process.stdin.setRawMode(false); console.log(); convert(file, 'exe', []); process.stdin.setRawMode(true); menu(); }
  }));
  process.stdin.setRawMode(false); process.stdin.pause(); return code;
}
const STARTER = `## my first Glitch Script program. Lines starting with ## are notes for you.
boot {
    banner("HELLO FROM GLITCH SCRIPT");
    let name = "player";
    say "welcome,", name;
    loop 3 times {
        say pink("beep boop");
    }
}
`;
async function main(args) {
  const [cmd, file, ...rest0] = args; const rest = rest0, target = rest0[0];
  if (!cmd || cmd === 'help' || cmd === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 10).join('\n').replace(/^\/\* ?|\*\/$/g, '')); return 0; }
  if (cmd === '--version') { console.log('Glitch Script ' + VERSION); return 0; }
  if (/\.(glsc|gs|gpp|glitch)$/i.test(cmd || '') && fs.existsSync(cmd)) return play(cmd);   // drag a file onto glitch.cmd
  if (cmd === 'play' && file && fs.existsSync(file)) return play(file);
  if (cmd === 'new') { const f = (file || 'hello').replace(/\.(glsc|gs|gpp|glitch)$/, '') + '.glsc'; if (fs.existsSync(f)) { console.log(f + ' already exists.'); return 1; } fs.writeFileSync(f, STARTER); console.log(`Made ${f}. Run it with:  glitch run ${f}`); return 0; }
  if (!file || !fs.existsSync(file)) { console.log('Give me a .glsc file, like:  glitch run hello.glsc'); return 1; }
  if (cmd === 'convert') return convert(file, (target || '').toLowerCase(), rest0.slice(1));
  if (cmd === 'show') { console.log(buildCpp(file).cpp); return 0; }
  if (cmd === 'build') { const out = (rest[rest.indexOf('-o') + 1] && rest.includes('-o')) ? rest[rest.indexOf('-o') + 1] : file.replace(/\.\w+$/, '') + '.cpp'; fs.writeFileSync(out, buildCpp(file).cpp); console.log('Wrote ' + out + '. Compile it with:  g++ -std=c++17 ' + out); return 0; }
  if (cmd === 'check') return compile(file, false);
  if (cmd === 'run') return compile(file, true);
  console.log('Unknown command "' + cmd + '". Try:  glitch help'); return 1;
}
if (require.main === module) Promise.resolve(main(process.argv.slice(2))).then(c => process.exit(c || 0));
module.exports = { translate, friendly };
