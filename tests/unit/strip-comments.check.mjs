// PERF-07/08: tools/strip-comments.mjs removes comments and leading indentation only. Run: node tests/unit/strip-comments.check.mjs
import { readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { stripJs, stripCss } from '../../tools/strip-comments.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };

// edge cases: comment-like text inside strings, templates and regex literals stays; division is not a regex
const cases = [
  ["var u = 'http://x.test/*a*/'; // c", "var u='http://x.test/*a*/';"],
  ['var t = `a // b ${ "/*" + `/*${1}*/` } c`; /* d */', 'var t=`a // b ${ "/*" + `/*${1}*/`} c`;'],
  ['var r = /\\/\\/[/*]+/g.test(s); // x', 'var r=/\\/\\/[/*]+/g.test(s);'],
  ['var q = a / b / c; // x', 'var q=a / b / c;'],
  ['f(1)\n// whole line\ng(2)', 'f(1)\ng(2)'],
  ['a = b /* x\n y */\n(c)', 'a=b\n(c)'],
  ['a/* x */b', 'a b'],
  ['/*! keep */x', '/*! keep */x'],
  ['if (x) return /a\\/b/.test(y)', 'if (x) return /a\\/b/.test(y)'],
  // PERF-08: indentation goes, but never inside a template literal (multi-line HTML) or a continued string
  ['if (a) {\n    b();\n\t\tc();\n}', 'if (a) {\nb();\nc();\n}'],
  ['a();\n  // note\n  b();', 'a();\nb();'],
  ['var h = `x\n    // not a comment\n    y`;', 'var h=`x\n    // not a comment\n    y`;'],
  ['var h = `<div>\n    <b>x</b>\n  </div>`;\n    go(h)', 'var h=`<div>\n    <b>x</b>\n  </div>`;\ngo(h)'],
  ["var s = 'a\\\n    b';\n  x()", "var s='a\\\n    b';\nx()"],
  // PERF-10: spaces with no meaning go (after « , ; { ( [ », before « , ; ) } ] », around « = == === != !== => && || ?? ? : », trailing spaces, blank lines) — never a space that keeps two tokens apart
  ['a( 1 , 2 ) ;  \n\n\nb = c  ', 'a(1,2);\nb=c'],
  ['x = a + +b; y = a - -b; z = a + ++b', 'x=a + +b;y=a - -b;z=a + ++b'],
  ['x = a ? b : c; y = a ? .5 : 1', 'x=a?b:c;y=a?.5:1'],
  ['f = (a, b) => a && b || !c; g = x !== y', 'f=(a,b)=>a&&b||!c;g=x!==y'],
  ['return /re/.test(x) ? 1 : 2', 'return /re/.test(x)?1:2'],
  ['if (a) { b } else { c }', 'if (a) {b} else {c}'],
];
for (const [src, want] of cases) { const got = stripJs(src); ck('js ' + JSON.stringify(src).slice(0, 50), got === want, JSON.stringify(got)); }
ck('css drops indentation, keeps strings', stripCss('a{\n  color:red;\n  content:"  x"}') === 'a{color:red;content:"  x"}'); // PERF-09: line breaks next to { } ; , are joined
ck('css keeps strings',stripCss('a{content:"/* no */"}/* yes */\nb{}') === 'a{content:"/* no */"}b{}', JSON.stringify(stripCss('a{content:"/* no */"}/* yes */\nb{}')));

// every app/ file: the stripped copy equals the source minus comment spans and whitespace, and JS still parses
const dir = mkdtempSync(join(tmpdir(), 'strip-')), tmp = join(dir, 't.js');
let bad = [];
for (const f of readdirSync(join(ROOT, 'app')).filter(f => /\.(js|css)$/.test(f))) {
  const s = readFileSync(join(ROOT, 'app', f), 'utf8'), js = f.endsWith('.js'), o = js ? stripJs(s) : stripCss(s);
  let i = 0, j = 0, ok = true;
  while (i < s.length) {
    if (j < o.length && s[i] === o[j]) { i++; j++; continue; }
    if (/\s/.test(s[i])) { i++; continue; }
    if (j < o.length && /\s/.test(o[j])) { j++; continue; }
    if (js && s.startsWith('//', i)) { const k = s.indexOf('\n', i); i = k < 0 ? s.length : k; continue; }
    if (s.startsWith('/*', i)) { i = s.indexOf('*/', i) + 2; continue; }
    ok = false; break;
  }
  if (!ok || o.slice(j).trim()) bad.push(f);
  if (js) { writeFileSync(tmp, o); try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); } catch (e) { bad.push(f + ' (syntax)'); } }
}
rmSync(dir, { recursive: true });
ck('every app/ file loses only comments and still parses', bad.length === 0, bad.join(', '));

if (fail) { console.log('FAILED ' + fail); process.exit(1); } console.log('ALL PASS');
