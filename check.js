// 주보 프린트 전 피드백: 주보의 글(t)을 목회홈의 자료(c)와 견주어 고칠 것을 찾습니다. 이 기기 안에서만 돌고 아무것도 저장하지 않습니다.
// 돌려주는 것: [{lv: 'fix' 고치세요 | 'see' 확인해 보세요 | 'ok' 맞습니다 | 'no' 견주지 못함, t: 한 줄, why: 까닭, add: 주보에 붙여 넣을 글}]
const BIBLE_SHORT = '창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 스 느 에 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요일 요이 요삼 유 계'.split(' ');
const BIBLE_CH = [50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
function checkBulletin(t, c){
  const out = [], say = (lv, t, why, add) => out.push({lv, t, why: why || '', add: add || ''}), sq = s => String(s).replace(/[\s‥…․.·,'"“”‘’!?~\-–:()<>]/g, ''), tight = s => s.replace(/\s/g, '');
  const DAY = 864e5, no = s => Date.parse(s + 'T00:00:00Z') / DAY, ymd = n => new Date(n * DAY).toISOString().slice(0, 10), dow = s => '일월화수목금토'[new Date(s + 'T00:00:00Z').getUTCDay()], wd = s => dow(s) === '일' ? '주일' : dow(s);
  const md = s => `${+s.slice(5, 7)}월 ${+s.slice(8)}일(${wd(s)})`, pad = n => String(n).padStart(2, '0'), real = (y, m, d) => { const s = `${y}-${pad(m)}-${pad(d)}`, n = no(s); return n === n && ymd(n) === s ? s : ''; };
  const L = t.split(/\r?\n/), T = tight(t);

  // 1. 주보 날짜
  const heads = [...t.matchAll(/(Since\s*)?(20\d\d)\s*년\s*(\d+)\s*월\s*(\d+)\s*일/gi)].filter(m => !m[1]).map(m => real(+m[2], +m[3], +m[4]) || m[0]), S = c.date || heads.find(h => /^20\d\d-/.test(h)) || '';
  if(!S){ say('fix', '주보에서 날짜를 찾지 못했습니다.', '파일 이름이나 주보 위쪽에 ‘2027년 1월 10일’처럼 적어 주세요.'); return out; }
  const Y = +S.slice(0, 4), N = no(S), yearOf = m => { const k = m - +S.slice(5, 7); return k < -6 ? Y + 1 : k > 6 ? Y - 1 : Y; };
  if(dow(S) !== '일') say('fix', `${S.slice(0, 4)}년 ${md(S)}은 주일이 아닙니다.`, '주보 날짜를 확인해 주세요.');
  if(heads.length && !heads.includes(S)) say('fix', `주보에 적힌 날짜가 다릅니다: ${heads[0].replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일')}`, `파일 이름은 ${Y}년 ${md(S)}입니다. 지난 주보의 날짜가 남아 있는지 봐 주세요.`);
  else if(heads.length) say('ok', `주보 날짜 ${Y}년 ${md(S)}`);
  const old = [...new Set([...t.matchAll(/(Since[^\n]*?\d+일)|(20\d\d)\s*년/gi)].filter(m => m[2] && +m[2] !== Y).map(m => m[2]))]; if(old.length && heads.includes(S)) say('see', `‘${old.join('년’, ‘')}년’이라는 글이 남아 있습니다.`, `${Y}년 주보입니다. 그대로 두어도 되는 글인지 봐 주세요.`);

  // 2. 광고가 들어가는 곳: 교회소식과 일정표
  const at = f => L.findIndex(f), cutTo = (a, f) => { if(a < 0) return []; const b = L.findIndex((l, i) => i > a && f(tight(l))); return L.slice(a, b < 0 ? L.length : b); };
  const iOrder = at(l => /^주일찬양예배|^주일(오전|낮)예배/.test(tight(l))), iEnd = L.findIndex((l, i) => i > iOrder && /^축도$/.test(tight(l))), iNews = L.findIndex((l, i) => i > Math.max(iEnd, 0) && /^교회소식$/.test(tight(l)));
  const news = cutTo(iNews, s => /^<선교를위한기도>|^<?선교를위한/.test(s) || /^찬양과기도로/.test(s)), plan = cutTo(at(l => /분기일정|월일정|^일정/.test(tight(l))), s => /^성경통독|^<?헌금입금/.test(s));
  if(!news.length) say('no', '교회소식 칸을 찾지 못해 광고는 일정표만 보고 견주었습니다.');
  const ads = [...news, '', ...plan];
  const datesIn = l => { const a = [...l.matchAll(/(?:(\d{1,2})\s*월\s*|(\d{1,2})\s*\/\s*)?(\d{1,2})\s*(일|(?=[^\d\/:장절명개독조주분시]|$))/g)].map(m => { const mo = +(m[1] || m[2] || 0), d = +m[3]; if(!mo && m[4] !== '일') return ''; if(mo) return real(yearOf(mo), mo, d); const here = real(Y, +S.slice(5, 7), d); return here && no(here) >= N - 7 ? here : (k => real(+k.slice(0, 4), +k.slice(5, 7), d))(ymd(N + 28)); }).filter(Boolean);
    for(const m of l.matchAll(/(\d+)\s*월\s*(첫|둘|셋|넷|다섯)째\s*주일?\s*부터\s*(\d)\s*주/g)){ const y = yearOf(+m[1]); let d = no(real(y, +m[1], 1)); while(wd(ymd(d)) !== '주일') d++; d += 7 * '첫둘셋넷다'.indexOf(m[2][0]); for(let i = 0; i < +m[3]; i++) a.push(ymd(d + 7 * i)); }   // ‘1월 둘째 주부터 4주’
    if(/오늘|금일/.test(l)) a.push(S); if(/다음\s*주일/.test(l)) a.push(ymd(N + 7)); return a; };
  const quarter = t.match(/(\d)\s*\/\s*4\s*분기/); if(quarter){ const q = Math.ceil(+S.slice(5, 7) / 3); if(+quarter[1] !== q) say('fix', `일정표 제목이 ‘${quarter[1]}/4 분기 일정’입니다.`, `${+S.slice(5, 7)}월은 ${q}/4 분기입니다.`, `${q}/4 분기 일정`); }
  const past = [...new Set(plan.flatMap(l => [...l.matchAll(/(\d+)\s*월\s*(\d+)\s*일/g)].map(m => real(yearOf(+m[1]), +m[1], +m[2]))).filter(d => d && d < S))]; if(past.length) say('see', `일정표에 지난 날짜가 남아 있습니다: ${past.map(md).join(', ')}`, '지난 일정은 지우고 앞으로 있을 일정을 넣어 주세요.');
  for(const m of new Map([...t.matchAll(/(?:(\d+)\s*월\s*)?(\d+)\s*일\s*(?:\(\s*(주일|[월화수목금토일])(?:요일)?\s*\)|(주일|[월화수목금토일]요일))/g)].map(m => [m[0], m])).values()){ const mo = +(m[1] || S.slice(5, 7)), s = real(yearOf(mo), mo, +m[2]), w = (m[3] || m[4]).replace(/^주일$/, '일')[0]; if(!s) say('fix', `없는 날짜입니다: ${m[0].trim()}`); else if(dow(s) !== w) say('fix', `요일이 맞지 않습니다: ${m[0].trim()}`, `${+s.slice(5, 7)}월 ${+s.slice(8)}일은 ${wd(s) === '주일' ? '주일' : wd(s) + '요일'}입니다.`); }

  // 3. 홈의 일정 가운데 앞으로 2주 안에 있는데 광고에 없는 것
  const DULL = /^(예배|주일|준비|시작|신년|특별|첫|계획|상반기|하반기|담임목사|목사|목사님|맞이|전도|대상자|정하기|성도|온|교회|기도회|준비주간|방문)$/;
  const words = s => sq(s) && [...new Set(s.replace(/\([^)]*\)/g, ' ').split(/[\s·:,]+/).map(w => w.replace(/(과|와)$/, '')).filter(w => !DULL.test(w) && !/^\d+(주|월|일|년)?/.test(w)).map(w => { const k = w.replace(/(기도회|예배|주일|주년|회)$/, ''); return k.length > 2 ? k : w; }).filter(w => w.length > 1))] || [];
  const find = (x, keys) => ads.map((l, i) => keys.some(k => tight(l).includes(k)) ? i : -1).filter(i => i >= 0);
  const line = x => `ㅁ ${x.date === S ? '오늘' : md(x.date)}${x.end > x.date ? ` ~ ${md(x.end)}` : ''} ${x.kind === 'v' ? x.title.replace(/ ?맞이$/, '') + '이 오셔서 함께 예배합니다' : x.kind === 'a' ? '온 세대 예배로 드립니다' : x.kind === 'b' ? '오후예배는 전도사님이 인도합니다' : /주일$/.test(x.title) ? x.title + '입니다' : x.title + ((x.title.charCodeAt(x.title.length - 1) - 44032) % 28 > 0 ? '이' : '가') + ' 있습니다'}`;
  const soon = (c.items || []).filter(x => 'etvab'.includes(x.kind) && !/준비( \(|$)/.test(x.title) && x.end >= S && no(x.date) <= N + ('ab'.includes(x.kind) ? 7 : 14) && !('ab'.includes(x.kind) && c.items.some(y => y.date === x.date && (y.kind === 't' || /오후예배 쉼/.test(y.title))))); let hit = 0;
  for(const x of soon){
    const keys = x.kind === 'a' ? ['온세대'] : x.kind === 'b' ? ['전도사'] : words(x.title).concat(tight(x.title.replace(/\([^)]*\)/g, '')), /제직훈련/.test(x.title) ? ['직분자훈련', '직분자교육'] : [], /첫 주일/.test(x.title) ? ['첫주'] : [], x.kind === 'v' ? ['찬양주일'] : []), rows = find(x, keys);
    if(!rows.length){ say(x.date === S && /주일|예배/.test(x.title) ? 'see' : 'fix', `광고에 없습니다: ${md(x.date)} ${x.title}`, `목회홈 일정에 ${x.date === S ? '오늘' : `${no(x.date) - N}일 뒤에`} 잡혀 있습니다.`, line(x)); continue; }
    const got = rows.flatMap(i => { const a = datesIn(ads[i]); if(a.length) return a; const up = i && ads[i - 1].trim() ? datesIn(ads[i - 1]) : []; if(up.length) return up; for(let j = i + 1; j < i + 3 && ads[j] && ads[j].trim() && !/^\s*ㅁ/.test(ads[j]); j++){ const d = datesIn(ads[j]); if(d.length) return d; } return []; }), mates = (c.items || []).filter(y => !/준비( \(|$)/.test(y.title) && keys.some(k => tight(y.title).includes(k)));
    if(!got.length) say('see', `‘${x.title}’ 광고에 날짜가 없습니다.`, `목회홈에는 ${md(x.date)}${x.end > x.date ? ` ~ ${md(x.end)}` : ''}입니다.`);
    else if(!got.some(d => mates.concat(x).some(y => d >= y.date && d <= y.end))) say('fix', `‘${x.title}’ 날짜가 다릅니다: 주보는 ${md(got[0])}`, `목회홈에는 ${md(x.date)}${x.end > x.date ? ` ~ ${md(x.end)}` : ''}입니다.`);
    else hit++;
  }
  if(hit) say('ok', `앞으로 2주 일정 가운데 ${hit}가지가 광고에 바르게 있습니다.`);
  if(c.cal){ const seen = new Set(), rest = c.cal.filter(e => e.end >= S && no(e.start) <= N + 14).filter(e => { const w = words(e.title), k = e.title + e.start; if(seen.has(k) || soon.some(x => words(x.title).some(a => tight(e.title).includes(a)))) return false; seen.add(k); return !(w.length && w.every(a => ads.some(l => tight(l).includes(a)))); });
    if(rest.length) say('see', `구글 달력에만 있는 일정 ${rest.length}가지`, rest.slice(0, 12).map(e => `${md(e.start)}${e.time ? ' ' + e.time : ''} ${e.title}`).join('\n') + '\n목사님 개인 일정이면 그냥 두시고, 온 교회가 알아야 할 것이면 광고에 넣어 주세요.'); }
  (c.items || []).filter(x => x.kind === 's' && x.end >= S && no(x.date) <= N + 7 && /온 성도|온 교회|조장/.test(x.text || '') && !ads.some(l => /전도/.test(l))).slice(0, 1).forEach(x => say('see', `전도주일 준비 광고가 없습니다: ${x.title.replace('전도주일 계획 · ', '')}`, x.text));

  // 4. 예배 순서와 칸
  const LAB = ['찬양', '묵도', '신앙고백', '찬송', '성시교독', '기도', '성경봉독', '설교', '봉헌', '교회소식', '축도'], USUAL = ['찬양', '묵도', '신앙고백', '찬송', '성시교독', '기도', '찬양', '성경봉독', '설교', '찬송', '봉헌', '교회소식', '축도'];
  const rowsOf = a => { const r = []; a.forEach(l => { const k = tight(l); if(LAB.includes(k)) r.push({k, v: ''}); else if(r.length) r[r.length - 1].v += ' ' + l.replace(/[‥…․·]+|\.{2,}/g, ' '); }); r.forEach(x => x.v = x.v.replace(/\s+/g, ' ').trim()); return r; };
  const main = iOrder < 0 ? [] : rowsOf(L.slice(iOrder, iNews < 0 ? iEnd + 3 : iNews)), iWed = at(l => /^수요(저녁)?예배/.test(tight(l))), wed = iWed < 0 ? [] : rowsOf(L.slice(iWed, iWed + 16)).slice(0, 5), get = (r, k) => (r.find(x => x.k === k) || {}).v || '';
  if(!main.length) say('no', '주일찬양예배 순서를 찾지 못해 순서는 견주지 못했습니다.');
  else { const got = main.map(x => x.k), left = got.slice(), miss = USUAL.filter(k => { const i = left.indexOf(k); if(i >= 0) left.splice(i, 1); return i < 0; });
    if(miss.length) say('fix', `주일예배 순서에 빠진 것이 있습니다: ${[...new Set(miss)].join(', ')}`, `평소 순서: ${USUAL.join(' → ')}`);
    else if(got.filter(k => USUAL.includes(k)).join() !== USUAL.join() && !left.length) say('fix', '주일예배 순서의 차례가 평소와 다릅니다.', `주보: ${got.join(' → ')}\n평소: ${USUAL.join(' → ')}`);
    else say('ok', '주일예배 순서가 빠짐없이 차례대로 있습니다.'); }

  // 5. 성경 본문, 찬송 번호, 교독문
  const books = c.keys.map(k => k[0]), names = [...books.map((b, i) => [b, i]), ...BIBLE_SHORT.map((b, i) => [b, i])].sort((a, b) => b[0].length - a[0].length);
  const refRe = new RegExp(`(?<![가-힣])(${names.map(x => x[0]).join('|')})\\s*(\\d+)\\s*(?:장|편|:)\\s*(?:(\\d+)\\s*절?)?(?:\\s*[~\\-–]\\s*(?:(\\d+)\\s*(?:장|:)\\s*)?(\\d+)\\s*절?)?`, 'g');
  const refs = s => [...String(s).matchAll(refRe)].map(m => ({i: names.find(x => x[0] === m[1])[1], ch: +m[2], a: +m[3] || 0, c2: +m[4] || 0, b: +m[5] || +m[3] || 0, raw: m[0].trim()})), show = r => `${books[r.i]} ${r.ch}:${r.a}${r.b !== r.a || r.c2 ? '~' + (r.c2 ? r.c2 + ':' : '') + r.b : ''}`, same = (x, y) => x.i === y.i && x.ch === y.ch && (!x.a || !y.a || x.a === y.a && x.b === y.b && x.c2 === y.c2);
  const all = refs(t); all.forEach(r => { if(!r.ch || r.ch > BIBLE_CH[r.i]) say('fix', `없는 장입니다: ${r.raw}`, `${books[r.i]}는 ${BIBLE_CH[r.i]}장까지 있습니다.`); else if(!r.c2 && r.b < r.a) say('fix', `절의 앞뒤가 바뀌었습니다: ${r.raw}`); });
  const service = (rows, name, kind, date) => { if(!rows.length) return; const v = get(rows, '성경봉독'), r = refs(v)[0], title = get(rows, '설교').replace(/설 ?교 ?자/g, '').trim();
    if(!r) say('fix', `${name} 성경봉독에 본문이 없습니다.`); if(!title) say('fix', `${name} 설교 제목이 비어 있습니다.`);
    const tag = (v.match(/(구약|신약)/) || [])[1]; if(r && tag && (tag === '구약') !== r.i < 39) say('fix', `${name} 본문 표시가 ‘${tag}’으로 되어 있습니다.`, `${books[r.i]}는 ${r.i < 39 ? '구약' : '신약'}입니다. 쪽 번호도 함께 확인해 주세요.`);
    rows.filter(x => x.k === '찬송').forEach((x, i, a) => { const n = (x.v.match(/(\d+)\s*장/) || [])[1]; if(n && (+n < 1 || +n > 645)) say('fix', `${name} 찬송 ${n}장은 없는 장입니다.`, '새찬송가는 645장까지 있습니다.'); else if(!n && !x.v.replace(/다 ?같 ?이|\//g, '').trim()) say('fix', `${name} ${a.length > 1 ? (i + 1) + '번째 ' : ''}찬송이 비어 있습니다.`); });
    if(!c.notes) return; const mine = c.notes.filter(n => n.kind === kind && n.date === date); if(!mine.length) return say('no', `${name}: 설교노트에 ${md(date)} 설교가 없어 제목과 본문을 견주지 못했습니다.`);
    const n = mine.find(n => sq(n.title) === sq(title)) || mine[0], nr = refs(n.verse)[0], okT = sq(n.title) === sq(title), okV = !r || !nr || same(r, nr);
    if(title && !okT) say('fix', `${name} 설교 제목이 설교노트와 다릅니다.`, `주보: ${title}\n설교노트: ${n.title}`); if(!okV) say('fix', `${name} 본문이 설교노트와 다릅니다.`, `주보: ${show(r)}\n설교노트: ${show(nr)}`); if(okT && okV && title) say('ok', `${name} 제목과 본문이 설교노트와 같습니다.`); };
  service(main, '주일예배', 'sun', S); service(wed, '수요예배', 'wed', ymd(N + 3));
  const tidy = s => s.replace(/다 ?같 ?이|사 ?회 ?자|설 ?교 ?자|맡은 ?이/g, '').replace(/\s+/g, ' ').trim(); if(main.length && !tidy(get(main, '기도'))) say('fix', '주일예배 기도하실 분의 이름이 없습니다.');
  const rd = get(main, '성시교독').match(/(\d+)\s*번\s*(.*?)\s*(?:다 ?같 ?이|$)/);
  if(main.length && !rd) say('fix', '성시교독 번호가 없습니다.');
  else if(rd){ const x = c.readings.find(r => r[0] === +rd[1]), by = c.readings.find(r => sq(r[1]) === sq(rd[2])); if(!x) say('fix', `교독문 ${rd[1]}번은 없습니다.`); else if(rd[2] && sq(x[1]) !== sq(rd[2])) say('fix', `교독문 번호와 제목이 맞지 않습니다: ${rd[1]}번 ${rd[2]}`, `${x[0]}번은 ‘${x[1]}’입니다.${by ? ` ‘${by[1]}’은 ${by[0]}번입니다.` : ''}`); else say('ok', `교독문 ${x[0]}번 ${x[1]}`);
    const used = (c.used || []).filter(u => u.no === +rd[1] && u.date < S && no(u.date) > N - 365).sort((a, b) => a.date < b.date ? 1 : -1)[0]; if(used) say('see', `교독문 ${rd[1]}번은 ${md(used.date)}에 쓰셨습니다.`, '교독문목차의 도장 기록입니다.'); }

  // 6. 주일오후 성경연구
  const st = [...new Set([...t.matchAll(/([가-힣]{2,7})\s*연구/g)].map(m => books.indexOf(m[1])).filter(i => i >= 0))];
  if(st.length > 1) say('fix', `오후예배 성경연구가 서로 다릅니다: ${st.map(i => books[i]).join(', ')}`, '교회소식과 주일오후 예배 칸을 같게 맞춰 주세요.');
  else if(st.length){ const k = c.keys[st[0]], want = refs(`${k[0]} ${k[1]}`)[0], has = all.filter(r => r.i === st[0]); if(!has.length) say('see', `오후예배 ${k[0]} 본문이 주보에 없습니다.`, `목회홈 ‘주일오후제목본문’: ${k[0]} ${k[1]} ‘${k[3]}’`); else if(!has.some(r => same(r, want))) say('see', `오후예배 ${k[0]} 본문이 목회홈과 다릅니다.`, `주보: ${show(has[0])}\n목회홈 ‘주일오후제목본문’: ${k[0]} ${k[1]} ‘${k[3]}’`); else if(!T.includes(tight(k[3]))) say('see', `오후예배 ${k[0]} 제목이 목회홈과 다릅니다.`, `목회홈: ‘${k[3]}’`); else say('ok', `오후예배 ${k[0]} 제목과 본문`); }
  if(/오후예배 쉼/.test((c.items || []).filter(x => x.date === S).map(x => x.title).join()) && st.length) say('fix', '오늘은 오후예배를 쉬는 날인데 오후예배 순서가 있습니다.');

  // 7. 비어 있는 칸, 이름과 직분
  const serve = news.find(l => /이\s*주의?\s*섬김/.test(l)); if(serve && !serve.replace(/.*섬김\s*:?/, '').trim()) say('fix', '‘이 주의 섬김’에 이름이 없습니다.');
  const OFF = ['장로', '권사', '집사', '전도사', '목사', '사모'], jobs = new Map(); (c.people || []).forEach(n => { const m = n.match(/^([가-힣]{2,4})\s+([가-힣]+)/); if(m){ if(!jobs.has(m[1])) jobs.set(m[1], new Set()); jobs.get(m[1]).add(m[2]); } });
  const wrong = []; jobs.forEach((set, n) => { const a = new Set([...t.matchAll(new RegExp(`(?<![가-힣])${n}\\s?(장로|권사|집사|전도사|목사|사모|성도|형제|자매)`, 'g'))].map(m => m[1])); a.forEach(j => { const ok = OFF.includes(j) ? set.has(j) : [...set].some(x => !OFF.includes(x)); if(!ok) wrong.push(`${n} ${j} → 목회홈에는 ${[...set].join(', ')}`); }); });
  if(wrong.length) say('see', `직분이 목회홈과 다른 분이 있습니다: ${wrong.length}명`, wrong.join('\n')); else if(jobs.size) say('ok', '성도님들 직분이 목회홈과 같습니다.');
  if(Y >= 2027 && /축복[1-9]조/.test(T) && (c.teams || []).length) say('see', '조 편성이 지난해의 ‘축복 1~4조’로 되어 있습니다.', `목회홈의 ${Y}년 조는 ${c.teams.join(', ')}입니다.`);

  // 8. 향기로운 예물: 지난 주일 장부
  const iGift = at(l => /^향기로운예물/.test(tight(l)));
  if(c.gifts && iGift >= 0){ const day = ymd(N - 7), g = {}; let k = ''; L.slice(iGift + 1).forEach(l => { const s = tight(l), h = /^(십일조|감사(헌금)?|주정(헌금)?|주일(헌금)?|선교(헌금)?|건축(헌금)?|기타|극동방송.*|구제(헌금)?|절기.*)$/.test(s); if(h){ k = s; g[k] = g[k] || []; } else if(k && s) g[k].push(...(l.replace(/\s+\(/g, '(').match(/[^\s,·()]+(?:\([^)]*\))?/g) || []).filter(w => /^[가-힣]{2,4}(\(|$)/.test(w))); });
    const plain = a => new Set([...a].map(n => n.replace(/\(.*$/, '').split(' ')[0])), bad = []; let n = 0;
    const alts = w => w.match(/[가-힣]{2,4}/g) || [w], lack = (a, b) => { const has = new Set(b.flatMap(alts)); return [...new Set(a.filter(w => !alts(w).some(x => has.has(x))).map(w => w.replace(/\(.*$/, '').split(' ')[0]))]; };   // ‘남편(아내)’처럼 적은 분은 어느 이름이든 같으면 맞는 것으로 봅니다
    if(!c.gifts.length) say('no', `장부에 ${md(day)} 헌금이 아직 없어 ‘향기로운 예물’은 견주지 못했습니다.`);
    else { c.gifts.forEach(([cat, who]) => { const s = tight(cat), key = Object.keys(g).find(x => s.slice(0, 2) === x.slice(0, 2)) || (/방송/.test(s) ? Object.keys(g).find(x => /방송/.test(x)) : ''); if(!key){ bad.push(`${cat}: 주보에 칸이 없습니다 (장부 ${[...plain(who)].join(', ')})`); return; } const m = lack(who, g[key]), e = lack(g[key], who); n++; if(m.length) bad.push(`${key}에 빠진 이름: ${m.join(', ')}`); if(e.length) bad.push(`${key}에 있는데 장부에 없는 이름: ${e.join(', ')}`); });
      if(bad.length) say('fix', `‘향기로운 예물’이 ${md(day)} 장부와 다릅니다.`, bad.join('\n')); else say('ok', `‘향기로운 예물’ ${n}가지가 ${md(day)} 장부와 같습니다.`); } }

  // 9. 지난주 주보에서 고치지 않은 것
  if(c.prev){ const P = c.prev.split(/\r?\n/), i = P.findIndex(l => /^주일찬양예배|^주일(오전|낮)예배/.test(tight(l))), e = P.findIndex((l, j) => j > i && /^축도$/.test(tight(l))), pm = i < 0 ? [] : rowsOf(P.slice(i, e + 3)), w = P.findIndex(l => /^수요(저녁)?예배/.test(tight(l))), pw = w < 0 ? [] : rowsOf(P.slice(w, w + 16)).slice(0, 5), eq = [];
    [['주일예배', main, pm, ['성시교독', '기도', '성경봉독', '설교']], ['수요예배', wed, pw, ['성경봉독', '설교']]].forEach(([n, a, b, ks]) => ks.forEach(k => { const v = tidy(get(a, k)); if(v && sq(v) === sq(tidy(get(b, k)))) eq.push(`${n} ${k}: ${v}`); }));
    const pr = a => { const j = a.findIndex(l => /^<?선교를위한기도/.test(tight(l))); return j < 0 ? '' : a[j + 1].trim(); }, now = pr(L); if(now && now === pr(P)) eq.push('선교를 위한 기도: ' + now.slice(0, 30) + '…');
    if(eq.length) say('see', '지난주 주보와 똑같은 곳이 있습니다. 고치는 것을 잊지 않으셨나요?', eq.join('\n')); else say('ok', '지난주 내용이 그대로 남은 곳이 없습니다.'); }
  (c.fail || []).forEach(x => say('no', x));
  return out;
}
if(typeof module !== 'undefined') module.exports = {checkBulletin, BIBLE_CH, BIBLE_SHORT};
