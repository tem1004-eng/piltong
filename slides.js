// PPT용 이미지: 내용(deck)을 1920×1080 그림 여러 장으로 그립니다. 60대 성도님도 뒷자리에서 볼 수 있게 글자를 크게 씁니다
// deck: {title, sub, color, sections:[{title, blocks:[{p}|{h}|{list:[글]}|{names:[이름]}|{table:{head, rows, w}}]}]}
window.Slides = (() => {
  const W = 1920, H = 1080, X = 110, TOP = 250, BOTTOM = 985, IN = W - X * 2;
  const INK = '#1f2b52', MUTED = '#5a6486', SANS = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif', JUA = '"Jua",' + SANS;
  const SIZE = {p:54, h:62, list:54, names:54, table:52, head:44};
  const font = (px, bold, jua) => `${bold ? 700 : 400} ${px}px ${jua ? JUA : SANS}`;
  // 낱말 단위로 줄을 바꾸고, 한 줄보다 긴 낱말만 글자에서 끊습니다
  function wrap(c, text, w){
    const out = [];
    for(const para of String(text).split('\n')){
      let line = '';
      for(let word of para.split(' ')){
        const t = line ? line + ' ' + word : word;
        if(c.measureText(t).width <= w){ line = t; continue; }
        if(line) out.push(line);
        while(c.measureText(word).width > w){ let n = word.length; while(n > 1 && c.measureText(word.slice(0, n)).width > w) n--; out.push(word.slice(0, n)); word = word.slice(n); }
        line = word;
      }
      out.push(line);
    }
    return out;
  }
  function sheet(color){
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'); c.fillStyle = '#f5f9ff'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#e6eefb'; c.lineWidth = 2; c.beginPath();
    for(let x = 60; x < W; x += 60){ c.moveTo(x, 0); c.lineTo(x, H); } for(let y = 60; y < H; y += 60){ c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.fillStyle = color; c.fillRect(0, 0, W, 26); c.textBaseline = 'middle';
    return {cv, c};
  }
  const box = (c, x, y, w, h, r, fill, line) => { c.beginPath(); c.roundRect(x, y, w, h, r); if(fill){ c.fillStyle = fill; c.fill(); } if(line){ c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } };
  function cover(d){
    const {cv, c} = sheet(d.color);
    box(c, 190, 220, W - 380, 620, 60, '#fff', INK); c.textAlign = 'center';
    c.font = font(130, false, true); const t = wrap(c, d.title, W - 560); let y = 500 - (t.length - 1) * 80;
    for(const l of t){ const w = c.measureText(l).width; c.fillStyle = d.color; c.fillRect(W / 2 - w / 2 - 24, y + 14, w + 48, 60); c.fillStyle = INK; c.fillText(l, W / 2, y); y += 160; }
    c.font = font(58, false, true); c.fillStyle = MUTED; c.fillText(d.sub || '', W / 2, y + 30); c.fillText('구미은혜로교회', W / 2, 920);
    return cv;
  }
  async function make(d){
    const text = JSON.stringify(d) + '구미은혜로교회 이어서0123456789/';
    try { await Promise.race([Promise.all([document.fonts.load(font(60, false, true), text), document.fonts.load(font(60), text), document.fonts.load(font(60, true), text)]), new Promise(r => setTimeout(r, 6000))]); } catch(e) {}
    const pages = []; let c, y, title;
    const page = more => {
      const s = sheet(d.color); c = s.c; pages.push(s.cv); y = TOP; c.textAlign = 'left';
      let px = 84; const t = title + (more ? ' (이어서)' : ''); do c.font = font(px, false, true); while(c.measureText(t).width > IN && (px -= 4) > 40);
      const w = c.measureText(t).width; c.fillStyle = d.color; c.fillRect(X - 14, 142, w + 28, 40); c.fillStyle = INK; c.fillText(t, X, 136);
    };
    const room = h => { if(y + h > BOTTOM && y > TOP){ page(true); return true; } };
    const lines = (a, x, lh, col) => { for(const l of a){ room(lh); c.fillStyle = col || INK; c.fillText(l, x, y + lh / 2); y += lh; } };
    const draw = {
      p(t){ const f = font(SIZE.p); c.font = f; for(const l of wrap(c, t, IN)){ if(room(84)) c.font = f; c.fillStyle = INK; c.fillText(l, X, y + 42); y += 84; } y += 24; },
      h(t){ room(230); c.font = font(SIZE.h, false, true); y += 10; lines(wrap(c, t, IN), X, 88); y += 10; },
      list(a){ for(const t of a){ const f = font(SIZE.list); c.font = f; const l = wrap(c, t, IN - 70); room(Math.min(l.length * 80 + 18, BOTTOM - TOP)); c.fillStyle = d.color; c.beginPath(); c.arc(X + 22, y + 40, 15, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
        for(const s of l){ if(room(80)) c.font = f; c.font = f; c.fillStyle = INK; c.fillText(s, X + 70, y + 40); y += 80; } y += 18; } },
      names(a){ c.font = font(SIZE.names); const n = Math.max(1, Math.min(5, Math.floor(IN / (Math.max(...a.map(t => c.measureText(t).width)) + 50)))), w = IN / n;
        for(let i = 0; i < a.length; i += n){ room(94); const r = a.slice(i, i + n); r.forEach((t, k) => { box(c, X + k * w + 6, y + 6, w - 12, 82, 24, '#fff', '#d5deef'); c.font = font(SIZE.names); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(t, X + k * w + w / 2, y + 48); }); c.textAlign = 'left'; y += 94; } y += 26; },
      table({head, rows, w, right = []}){
        const all = w.reduce((s, v) => s + v, 0), cw = w.map(v => v / all * IN), cx = cw.map((_, i) => X + cw.slice(0, i).reduce((s, v) => s + v, 0)), LH = 72, PAD = 16;
        const top = () => { c.fillStyle = d.color; c.fillRect(X, y, IN, 74); c.fillStyle = INK; c.font = font(SIZE.head, true); head.forEach((t, i) => { c.textAlign = right.includes(i) ? 'right' : 'left'; c.fillText(t, right.includes(i) ? cx[i] + cw[i] - 20 : cx[i] + 20, y + 38); }); c.textAlign = 'left'; y += 74; };
        const cells = r => r.map((t, i) => { c.font = font(SIZE.table, i === 0); return wrap(c, t, cw[i] - 40); });
        const high = l => Math.max(...l.map(a => a.length)) * LH + PAD * 2;
        rows.forEach((r, k) => {
          let l = cells(r);
          if(!k){ room(74 + Math.min(high(l), BOTTOM - TOP - 74)); top(); }
          else if(y + high(l) > BOTTOM && y > TOP + 74){ page(true); top(); }
          for(;;){   // 한 장보다 긴 칸은 나누어 그립니다
            const fit = Math.max(1, Math.floor((BOTTOM - y - PAD * 2) / LH)), part = l.map(a => a.slice(0, fit)), h = high(part);
            c.fillStyle = k % 2 ? '#f3f7fe' : '#fff'; c.fillRect(X, y, IN, h); c.fillStyle = '#d5deef'; c.fillRect(X, y + h - 2, IN, 2);
            part.forEach((a, i) => { c.font = font(SIZE.table, i === 0); c.fillStyle = INK; c.textAlign = right.includes(i) ? 'right' : 'left'; a.forEach((t, n) => c.fillText(t, right.includes(i) ? cx[i] + cw[i] - 20 : cx[i] + 20, y + PAD + LH * (n + .5))); }); c.textAlign = 'left';
            y += h; l = l.map(a => a.slice(fit)); if(!l.some(a => a.length)) break; page(true); top();
          }
        });
        y += 34;
      }
    };
    pages.push(cover(d));
    for(const s of d.sections){ title = s.title; page(); for(const b of s.blocks){ const k = Object.keys(b)[0]; if(Array.isArray(b[k]) && !b[k].length) continue; draw[k](b[k]); } }
    pages.forEach((cv, i) => { const g = cv.getContext('2d'); g.font = font(32, false, true); g.fillStyle = MUTED; g.textAlign = 'right'; g.fillText(`${i + 1} / ${pages.length}`, W - 60, 1036); if(i){ g.textAlign = 'left'; g.fillText('구미은혜로교회 · ' + d.title, 60, 1036); } });
    return Promise.all(pages.map(cv => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('그림을 만들지 못했습니다.')), 'image/png'))));
  }
  return {make};
})();
