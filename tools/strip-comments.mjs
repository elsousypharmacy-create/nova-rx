// PERF-07: the split build (tools/split-index.mjs) ships app/NNN-*.js|css without comments. The comments stay in app/
// (the source of truth); only the hashed assets/app-* copies lose them. Token-aware: strings, template literals (with
// ${} nesting) and regex literals are copied byte for byte. Keeps /*! … */ and @license / @preserve blocks.
// A comment that filled its whole line takes the line with it. PERF-08: leading indentation is dropped too (never inside
// strings, templates or regex literals, which are copied whole); nothing else is reformatted.
const KW = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

// o: output pieces; whitespace is always pushed one character at a time, so trimming pops single pieces
function dropComment(o, src, i, hadNewline) {
  while (o.length && (o[o.length - 1] === ' ' || o[o.length - 1] === '\t')) o.pop();
  const atLineStart = !o.length || o[o.length - 1] === '\n';
  if (atLineStart) {
    // the comment was alone on its line(s): skip the rest of the line too (spaces + one newline)
    while (src[i] === ' ' || src[i] === '\t') i++;
    if (src[i] === '\r') i++;
    if (src[i] === '\n') { i++; while (src[i] === ' ' || src[i] === '\t') i++; } // PERF-08: and the next line's indentation
  } else if (hadNewline) {
    o.push('\n'); // a multi-line block comment is a line terminator (ASI) — keep one
  } else if (src[i] !== undefined && !/\s/.test(src[i])) {
    o.push(' '); // `a/* x */b` must not become `ab`
  }
  return i;
}


// PERF-10: spaces that carry no meaning in JS (outside strings, templates and regex literals, which are copied whole): trailing spaces,
// and spaces right after « , ; { ( [ » or right before « , ; ) } ] ». Line breaks are never touched except blank lines (ASI-safe: one stays).
function squeezeOk(o, src, i) {
  let j = i; while (src[j] === ' ' || src[j] === '\t') j++;
  const nx = src[j];
  if (nx === undefined || nx === '\n' || nx === '\r') return true;
  if (',;)}]'.includes(nx)) return true;
  if (OPS_BEFORE.test(src.slice(j, j + 3))) return true; // « a = b », « a && b », « a ? b : c », « a => b »: the space before the operator
  const pc = o.length ? o[o.length - 1] : ''; const pv = pc ? pc[pc.length - 1] : '';
  if (!pv || !o.length) return false;
  if (pc.length === 1 && ',;{(['.includes(pv)) return true;
  return pc.length === 1 && '=&|?:>'.includes(pv) && !(pv === '>' && /^[=>]/.test(nx)); // … and the space right after one of those operators
}
const OPS_BEFORE = /^(?:!==?|={1,3}|=>|&&|\|\||\?\?|\?(?![.?])|:)/;

export function stripJs(src) {
  const o = [], n = src.length, tpl = [];
  let i = 0, last = '', brace = 0;
  // a "/" starts a regex after an operator / opening bracket / keyword, and is division after a value
  const regexOk = () => !last || /^[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || KW.has(last);
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { let j = src.indexOf('\n', i); if (j < 0) j = n; i = dropComment(o, src, j, false); continue; }
    if (c === '/' && d === '*') {
      const j = src.indexOf('*/', i + 2);
      if (j < 0) throw new Error('unterminated comment at ' + i);
      const body = src.slice(i, j + 2);
      if (body[2] === '!' || /@license|@preserve/.test(body)) { o.push(body); i = j + 2; continue; }
      i = dropComment(o, src, j + 2, body.includes('\n')); continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; else if (src[j] === '\n') throw new Error('newline in string at ' + i); j++; }
      o.push(src.slice(i, j + 1)); i = j + 1; last = '"'; continue;
    }
    if (c === '`' || (c === '}' && tpl.length && brace === tpl[tpl.length - 1])) {
      if (c === '}') tpl.pop();
      let j = i + 1;
      while (j < n && src[j] !== '`') { if (src[j] === '\\') { j += 2; continue; } if (src[j] === '$' && src[j + 1] === '{') break; j++; }
      if (j >= n) throw new Error('unterminated template at ' + i);
      if (src[j] === '`') { o.push(src.slice(i, j + 1)); i = j + 1; last = '`'; continue; }
      o.push(src.slice(i, j + 2)); i = j + 2; tpl.push(brace); last = '{'; continue;
    }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < n) {
        const ch = src[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === '\n') throw new Error('newline in regex at ' + i + ' ' + JSON.stringify(src.slice(Math.max(0, i - 40), i + 40)));
        if (cls) { if (ch === ']') cls = false; } else if (ch === '[') cls = true; else if (ch === '/') break;
        j++;
      }
      j++;
      while (/[a-z]/.test(src[j] || '')) j++;
      o.push(src.slice(i, j)); i = j; last = 'r'; continue;
    }
    if ((c === ' ' || c === '\t') && squeezeOk(o, src, i)) { while (src[i] === ' ' || src[i] === '\t') i++; continue; } // PERF-10
    if (c === '\n' && o.length && o[o.length - 1] === '\n') { i++; while (src[i] === ' ' || src[i] === '\t') i++; continue; } // PERF-10: blank lines
    if (c === '{') brace++; else if (c === '}') brace--;
    if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; const w = src.slice(i, j); o.push(w); last = w; i = j; continue; }
    if (!/\s/.test(c)) last = c;
    o.push(c); i++;
    if (c === '\n') while (src[i] === ' ' || src[i] === '\t') i++; // PERF-08: drop indentation (strings/templates/regex are copied whole above)
  }
  if (tpl.length) throw new Error('unterminated template expression');
  return o.join('');
}

export function stripCss(src) {
  const o = [], n = src.length;
  let i = 0;
  while (i < n) {
    const c = src[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; } o.push(src.slice(i, j + 1)); i = j + 1; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const j = src.indexOf('*/', i + 2);
      if (j < 0) throw new Error('unterminated comment at ' + i);
      if (src[i + 2] === '!') { o.push(src.slice(i, j + 2)); i = j + 2; continue; }
      i = dropComment(o, src, j + 2, false); continue;
    }
    o.push(c); i++;
    if (c === '\n') while (src[i] === ' ' || src[i] === '\t') i++; // PERF-08: drop indentation (strings are copied whole above)
  }
  return joinCssLines(o.join(''));
}

// PERF-09: a line break that sits right after «{ } ; ,» or right before «{ }» carries no meaning in CSS (strings are copied whole, so a break inside one is never touched).
function joinCssLines(s) {
  const o = [], n = s.length;
  let i = 0;
  while (i < n) {
    const c = s[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && s[j] !== c) { if (s[j] === '\\') j++; j++; } o.push(s.slice(i, j + 1)); i = j + 1; continue; }
    if (c === '\n' || c === '\r') {
      let j = i; while (j < n && /\s/.test(s[j])) j++;
      let p = o.length - 1; while (p >= 0 && /[ \t]/.test(o[p])) p--;
      const prev = p >= 0 ? o[p] : '', next = s[j] || '';
      if (!prev || '{};,'.includes(prev[prev.length - 1]) || next === '{' || next === '}') { o.length = p + 1; i = j; continue; }
    }
    o.push(c); i++;
  }
  return o.join('');
}
