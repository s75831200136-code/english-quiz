'use strict';
const D = window.DATA, $ = s => document.querySelector(s), app = $('#app'), KEY = 'eng-trial-v1';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fill = s => esc(s).replace(/___/g, '<u class="bl">&nbsp;</u>').replace(/ _ /g, ' <u class="bl" style="min-width:34px">&nbsp;</u> ');
/* 進度只存在這台裝置：cur 做到一半的卷子、last 上次成績、best 最高分、wrong 錯題（值＝複習時已答對幾次） */
let st; try { st = JSON.parse(localStorage.getItem(KEY)); } catch { } st = Object.fromEntries(['cur', 'last', 'best', 'wrong'].map(k => [k, st && typeof st[k] === 'object' && st[k] ? st[k] : {}]));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const grp = u => u < 9 ? 1 : u < 11 ? 2 : u === 11 ? 3 : 4, COL = { 1: '#2f7fe0', 2: '#1a936c', 3: '#c97a12', 4: '#8a4fd8' }, GN = { 1: '文法', 2: '自然發音', 3: '單字', 4: '閱讀和寫句子' }, UN = u => D.unit[u].t;
const isExam = k => k[0] === 'e', ids = k => k[0] === 'q' ? D.quiz[k.slice(1)] : isExam(k) ? D.exam[k.slice(1) - 1].flatMap(s => s[1]) : mix(Object.keys(st.wrong).filter(i => D.q[i])).slice(0, 20);
const title = k => k[0] === 'q' ? `單元 ${k.slice(1)}　${UN(k.slice(1))}` : isExam(k) ? `綜合模擬考　第 ${k.slice(1)} 回` : '錯題複習';
const go = h => { if (location.hash === h) show(); else location.hash = h; };
function bar(t, back) { $('#top').innerHTML = (back ? `<button data-go="${back}">← 返回</button>` : '') + `<b>${esc(t)}</b>` + (back && back !== '#/' ? '<button data-go="#/">首頁</button>' : ''); document.title = t; }
/* 唸英文：整句是英文就唸整句；拼字題唸補好的單字 */
function say(t) { try { const s = speechSynthesis; s.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .85; const v = s.getVoices().find(v => /^en[-_]US/.test(v.lang)); if (v) u.voice = v; s.speak(u); } catch { } }
function voice(q) {
  const cj = /[\u3400-\u9fff]/, t = q.q.replace(/（[^）]*）/g, '').trim(), m = t.match(/[A-Za-z]+___[A-Za-z]*|___[A-Za-z]+/);
  if (m && q.a.length < 4) { if (!cj.test(t)) return t.replace('___', q.a); return m[0].replace('___', q.a); }
  if (t.includes('___') && !cj.test(t)) return t.replace('___', q.a);
  if (/^[a-z]{1,2}$/.test(q.a)) return (t.match(/[A-Za-z]+/) || [q.a])[0];
  return cj.test(q.a) ? '' : q.a.replace(/／/g, ', ').replace(/→/g, ', ');
}
function ask(t, yes, fn) { const d = $('#dlg'); d.innerHTML = `<div role="dialog" aria-modal="true"><p style="margin-top:0;font-size:20px">${t}</p><div class="row"><button class="btn" id="dn">取消</button><button class="btn p" id="dy">${yes}</button></div></div>`; d.hidden = false; $('#dn').onclick = () => d.hidden = true; $('#dy').onclick = () => { d.hidden = true; fn(); }; $('#dy').focus(); }

function home() {
  bar('英文試煉'); const nw = Object.keys(st.wrong).filter(i => D.q[i]).length;
  const bt = k => st.cur[k] ? '繼續作答' : st.best[k] != null ? '再做一次' : '開始', sm = (k, n) => st.best[k] != null ? `最高 ${isExam(k) ? st.best[k] * 2 + ' 分' : st.best[k] + '／' + n}` : st.cur[k] ? '做到一半' : '還沒做過';
  app.innerHTML = `<section class="hero"><h1>英文試煉</h1><p>先做分類小考，錯的地方看講解，再挑戰模擬考。</p><p>沒有時間限制，慢慢想。</p><img src="img/hero.webp" alt=""></section>
  <h2>綜合模擬考</h2><div class="grid four">${[1, 2, 3].map(i => `<div class="card"><div class="h"><div><h3>第 ${i} 回</h3><small>50 題，全部做完再批改・${sm('e' + i)}</small></div></div><div class="row"><button class="btn p" data-go="#/do/e${i}">${bt('e' + i)}</button>${st.last['e' + i] ? `<button class="btn" data-go="#/r/e${i}">上次成績</button>` : ''}</div></div>`).join('')}
  <div class="card" style="--c:#c0322a"><div class="h"><div><h3>錯題複習</h3><small>${nw ? `還有 ${nw} 題，答對兩次就會消失` : '目前沒有錯題'}</small></div></div><div class="row"><button class="btn g" data-go="#/do/w" ${nw || st.cur.w ? '' : 'disabled'}>${st.cur.w ? '繼續複習' : '開始複習'}</button></div></div></div>
  ${[1, 2, 3, 4].map(g => `<h2>${GN[g]}</h2><div class="grid">${Object.keys(D.unit).filter(u => grp(+u) === g).map(u => `<div class="card" style="--c:${COL[g]}"><div class="h"><img src="img/b${g}.webp" alt=""><div><h3>單元 ${u}　${UN(u)}</h3><small>10 題・${sm('q' + u, 10)}</small></div></div><div class="row"><button class="btn" data-go="#/u/${u}">看講解</button><button class="btn p" data-go="#/do/q${u}">${bt('q' + u)}</button></div></div>`).join('')}</div>`).join('')}
  <h2>查表</h2><div class="grid"><div class="card"><h3>不規則過去式總表</h3><div class="row"><button class="btn" data-go="#/t/irr">打開</button></div></div><div class="card"><h3>考試單字表</h3><div class="row"><button class="btn" data-go="#/t/voc">打開</button></div></div></div>
  <p class="note">進度存在這台裝置的瀏覽器裡，不會傳出去。</p>`;
}
function start(k) { const L = ids(k); st.cur[k] = { ids: L, ord: Object.fromEntries(L.map(i => [i, mix([0, 1, 2, 3, 4, 5])])), ans: {}, i: 0 }; save(); }
/* 題目改版後，舊的半張卷子裡若有已經不存在的題就重新開始 */
const good = c => c && Array.isArray(c.ids) && c.ids.length && c.ids.every(i => D.q[i] && c.ord?.[i]?.length === 6) && c.ans && c.i >= 0 && c.i < c.ids.length;
function quiz(k) {
  if (!good(st.cur[k])) { if (k === 'w' && !ids('w').length) return go('#/'); start(k); }
  const c = st.cur[k], ex = isExam(k), id = c.ids[c.i], q = D.q[id], a = c.ans[id], n = c.ids.length, done = Object.keys(c.ans).length, end = c.i === n - 1, shown = a != null && !ex;
  bar(title(k), '#/');
  const long = Math.max(...q.o.map(o => o.length)) > 26;
  app.innerHTML = `<div class="pg"><span>第 ${c.i + 1}／${n} 題</span><div class="bar"><i style="width:${done / n * 100}%"></i></div><span>做完 ${done} 題</span></div>
  <section class="qbox"><div class="qt"><div>${fill(q.q)}</div>${q.p ? /\.webp$/.test(q.p) ? `<img src="img/${esc(q.p)}" alt="題目的圖">` : `<span class="em">${q.p}</span>` : ''}</div>
  <div class="ops${long ? ' l' : ''}">${c.ord[id].map((o, j) => { const t = q.o[o], cl = shown ? t === q.a ? ' ok' : o === a ? ' no' : '' : o === a ? ' sel' : ''; return `<button class="op${cl}" data-o="${o}" ${shown ? 'disabled' : ''} aria-pressed="${o === a}"><i>${shown && t === q.a ? '✓' : shown && o === a ? '✗' : 'ABCDEF'[j]}</i><span>${esc(t)}</span></button>`; }).join('')}</div>
  <div aria-live="polite">${shown ? fb(q, q.o[a] === q.a) : ''}</div>
  <div class="row"><button class="btn" id="pv" ${c.i ? '' : 'disabled'}>上一題</button>${ex ? `<button class="btn p" id="nx" ${end ? 'disabled' : ''}>下一題</button><button class="btn g" id="fi">交卷</button>` : end ? `<button class="btn g" id="fi" ${done < n ? 'disabled' : ''}>看成績</button>` : `<button class="btn p" id="nx" ${shown ? '' : 'disabled'}>下一題</button>`}</div></section>
  ${ex ? `<div class="nav">${c.ids.map((x, j) => `<button data-j="${j}" class="${c.ans[x] != null ? 'd' : ''}${j === c.i ? ' c' : ''}" aria-label="第 ${j + 1} 題">${j + 1}</button>`).join('')}</div>` : ''}`;
  const mv = j => { c.i = j; save(); quiz(k); scrollTo(0, 0); };
  app.querySelectorAll('.op').forEach(b => b.onclick = () => {
    if (!ex && c.ans[id] != null) return; c.ans[id] = +b.dataset.o;
    if (!ex) mark(id, q.o[c.ans[id]] === q.a, k); save(); quiz(k); if (!ex) $('.fb')?.scrollIntoView({ block: 'nearest' });
  });
  app.querySelectorAll('.nav button').forEach(b => b.onclick = () => mv(+b.dataset.j));
  $('#pv').onclick = () => mv(c.i - 1); if ($('#nx')) $('#nx').onclick = () => mv(c.i + 1);
  if ($('#fi')) $('#fi').onclick = () => { const m = n - Object.keys(c.ans).length; if (ex) ask(m ? `還有 ${m} 題沒寫，要交卷嗎？` : '全部寫完了，要交卷嗎？', '交卷', () => finish(k)); else finish(k); };
}
const fb = (q, ok) => `<div class="fb${ok ? '' : ' no'}"><b class="t">${ok ? '答對了！' : '答案是：' + esc(q.a)}</b><br>${esc(q.e)}<div class="row">${voice(q) ? `<button class="btn" data-say="${esc(voice(q))}">🔊 聽發音</button>` : ''}<button class="btn" data-go="#/u/${q.u}">看單元 ${q.u} 講解</button></div></div>`;
function mark(id, ok, k) { if (!ok) st.wrong[id] = 0; else if (id in st.wrong && k === 'w' && ++st.wrong[id] >= 2) delete st.wrong[id]; }
function finish(k) {
  const c = st.cur[k]; if (!c) return; const r = c.ids.map(i => [i, c.ans[i] == null ? null : D.q[i].o[c.ans[i]]]), right = r.filter(([i, a]) => a === D.q[i].a).length;
  if (isExam(k)) r.forEach(([i, a]) => mark(i, a === D.q[i].a, k));
  st.last[k] = { r, right }; if (k !== 'w') st.best[k] = Math.max(st.best[k] ?? 0, right); delete st.cur[k]; save(); go('#/r/' + k);
}
function result(k) {
  const l = st.last[k]; if (!l) return go('#/'); const r = l.r.filter(x => D.q[x[0]]), n = r.length, ex = isExam(k), bad = r.filter(([i, a]) => a !== D.q[i].a), U = {};
  for (const [i, a] of r) { const u = D.q[i].u; U[u] ||= [0, 0]; U[u][1]++; if (a === D.q[i].a) U[u][0]++; }
  const p = l.right / n; bar('成績', '#/');
  app.innerHTML = `<section class="qbox"><h2 style="margin-top:0">${esc(title(k))}</h2><div class="sc">${ex ? l.right * 2 + ' 分' : l.right + '／' + n}</div><p>${p === 1 ? '全部答對，太厲害了！' : p >= .9 ? '非常好，只差一點點。' : p >= .7 ? '不錯，把錯的看懂就更強了。' : '先看講解，再試一次會進步很多。'}</p>
  ${ex ? '<h3>每個單元答對幾題</h3>' + Object.entries(U).map(([u, [a, b]]) => `<div class="ub" style="--c:${COL[grp(+u)]}"><span>${u}　${UN(u)}</span><div class="bar"><i style="width:${a / b * 100}%"></i></div><b>${a}／${b}</b></div>`).join('') : ''}
  <div class="row"><button class="btn" data-go="#/">回首頁</button>${Object.keys(st.wrong).length ? '<button class="btn g" data-go="#/do/w">複習錯題</button>' : ''}<button class="btn p" data-go="#/do/${k}" ${k === 'w' && !Object.keys(st.wrong).length ? 'disabled' : ''}>再做一次</button></div></section>
  ${bad.length ? `<h2>答錯的 ${bad.length} 題</h2>` + bad.map(([i, a]) => { const q = D.q[i]; return `<div class="wr"><p>${fill(q.q)}</p><p class="r">你選的：${a == null ? '沒有寫' : esc(a)}</p><p class="k">正確答案：${esc(q.a)}</p><p>${esc(q.e)}</p><div class="row">${voice(q) ? `<button class="btn" data-say="${esc(voice(q))}">🔊 聽發音</button>` : ''}<button class="btn" data-go="#/u/${q.u}">看單元 ${q.u} 講解</button></div></div>`; }).join('') : ''}`;
}
let from = '#/';
function unit(u) {
  const t = D.unit[u]; if (!t) return go('#/'); bar(`單元 ${u} 講解`, from);
  const tb = (h, rows) => `<div class="tw"><table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows}</table></div>`;
  app.innerHTML = `<article class="u" style="--c:${COL[grp(+u)]}"><h2 style="margin-top:0">${UN(u)}</h2><ol>${t.r.map(x => `<li>${x}</li>`).join('')}</ol>${t.tb.map(b => tb(b[0], b.slice(1).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join(''))).join('')}
  ${tb(['常見的錯', '對的', '為什麼'], t.x.map(x => `<tr><td class="r">${x[0]}</td><td class="k">${x[1]}</td><td>${x[2]}</td></tr>`).join(''))}<div class="tip"><b>小祕訣：</b>${t.tip}</div>
  <div class="row">${u === '7' ? '<button class="btn" data-go="#/t/irr">不規則過去式總表</button>' : u === '11' ? '<button class="btn" data-go="#/t/voc">考試單字表</button>' : ''}<button class="btn p" data-go="#/do/q${u}">做這個單元的小考</button></div></article>`;
}
function table(w) {
  const irr = w === 'irr'; bar(irr ? '不規則過去式總表' : '考試單字表', '#/');
  app.innerHTML = '<p>點一下就會唸。</p>' + (irr ? D.irr.map(([g, L]) => `<h2>${g}</h2><div class="w">${L.map(([a, b, z]) => `<button data-say="${a}, ${b}">${a} → <b>${b}</b> <small>${z}</small></button>`).join('')}</div>`).join('') : `<div class="w">${D.voc.map(([a, z]) => `<button data-say="${esc(a)}"><b>${esc(a)}</b><br><small>${esc(z)}</small></button>`).join('')}</div>`);
}
function show() {
  const [, p, x] = (location.hash || '#/').split('/'); $('#dlg').hidden = true; try { speechSynthesis.cancel(); } catch { }
  const ok = /^(q([1-9]|1[0-2])|e[1-3]|w)$/.test(x || '');
  if (p === 'do' && ok) quiz(x); else if (p === 'r' && ok) result(x); else if (p === 'u') unit(x); else if (p === 't') table(x); else home();
  scrollTo(0, 0);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-say]'); if (!b || b.disabled) return; if (b.dataset.say) return say(b.dataset.say); const h = b.dataset.go; if (h.startsWith('#/u/')) from = /^#\/(do|r)\//.test(location.hash) ? location.hash : '#/'; go(h); });
addEventListener('hashchange', show); show();
