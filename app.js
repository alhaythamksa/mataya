(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => t * t * (3 - 2 * t);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll-driven assembly ---------- */
  const fig = $('.figure');
  const steps = $$('.step');
  const parts = fig ? $$('.part', fig) : [];
  const ticks = $$('.ticks i');
  const btn = $('#explode');
  let exploded = false, running = false;
  const run = $('#run');
  function setRunning(on) {
    running = on;
    if (on) { exploded = false; btn.textContent = 'فكّك القطع'; }
    fig.classList.toggle('running', on);
    run.setAttribute('aria-pressed', on);
    run.textContent = on ? '■ أوقف' : '▶ شغّل الآلة';
  }

  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#bar').style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    if (!fig) return;
    const vh = innerHeight, narrow = innerWidth <= 900;
    const from = vh * (narrow ? .98 : .85), span = vh * (narrow ? .3 : .45);
    const t = steps.map(s => clamp((from - s.getBoundingClientRect().top) / span));
    const line = vh * (narrow ? .75 : .5);
    let active = -1;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) active = i; });
    steps.forEach((s, i) => s.classList.toggle('active', i === Math.max(active, 0)));
    let count = 0;
    parts.forEach(p => {
      const i = +p.dataset.step;
      const e = running ? 1 : exploded ? 0 : ease(t[i]);
      p.setAttribute('transform', `translate(${p.dataset.dx * (1 - e)} ${p.dataset.dy * (1 - e)})`);
      p.style.opacity = exploded ? 1 : .22 + .78 * e;
      p.classList.toggle('in', e > .98);
      p.classList.toggle('active', !exploded && !running && i === active);
      if (e > .98) count++;
    });
    ticks.forEach((k, i) => k.classList.toggle('on', (running || !exploded && t[i] > .98)));
    $('#count').textContent = `${count} / ${parts.length}`;
    fig.classList.toggle('done', count === parts.length);
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  btn && btn.addEventListener('click', () => {
    if (running) setRunning(false);
    exploded = !exploded;
    btn.textContent = exploded ? 'ركّب القطع' : 'فكّك القطع';
    onScroll();
  });
  /* ---------- tap a part ---------- */
  const info = fig && $('.info', fig);
  let picked = -1;
  function pick(i) {
    picked = i === picked ? -1 : i;
    fig.classList.add('used');
    fig.classList.toggle('picking', picked >= 0);
    parts.forEach(p => p.classList.toggle('picked', +p.dataset.step === picked));
    info.hidden = picked < 0;
    if (picked < 0) return;
    $('b', info).textContent = `${picked + 1} · ${$('h3', steps[picked]).textContent}`;
    $('p', info).textContent = $('h3 + p', steps[picked]).textContent;
  }
  if (info) {
    parts.forEach(p => {
      const i = +p.dataset.step;
      p.setAttribute('tabindex', '0');
      p.setAttribute('role', 'button');
      p.setAttribute('aria-label', $('h3', steps[i]).textContent);
      p.addEventListener('click', () => pick(i));
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
    });
    $('.draw', fig).setAttribute('role', 'group');
    $('button', info).addEventListener('click', () => pick(picked));
    addEventListener('keydown', e => e.key === 'Escape' && picked >= 0 && pick(picked));
  }
  const models = $$('[data-model]');
  models.forEach(b => b.addEventListener('click', () => {
    fig.classList.toggle('m10', b.dataset.model === '10');
    models.forEach(o => o.setAttribute('aria-pressed', o === b));
  }));
  run && run.addEventListener('click', () => { setRunning(!running); onScroll(); });
  onScroll();

  /* ---------- story ---------- */
  const story = $('#story');
  const head = $('header');
  const setHead = () => document.documentElement.style.setProperty('--head', head.offsetHeight + 'px');
  setHead();
  addEventListener('resize', setHead);
  if (story && !still) {
    story.classList.add('live');
    const scenes = $$('.scene', story), dots = $$('.rail i', story), n = scenes.length;
    const play = () => {
      const r = story.getBoundingClientRect(), span = r.height - $('.stage', story).offsetHeight;
      const at = clamp((head.offsetHeight - r.top) / span) * (n - 1e-4);
      scenes.forEach((sc, i) => {
        const p = at - i;
        const show = clamp(Math.min(i === 0 ? 1 : p * 6 + .2, i === n - 1 ? 1 : (1 - p) * 6 + .2));
        sc.style.opacity = show;
        sc.style.visibility = show ? 'visible' : 'hidden';
        if (!show) return;
        $('.words', sc).style.transform = `translateY(${(.5 - clamp(p)) * 40}px)`;
        const ps = $$('.part', sc);
        let done = 0;
        ps.forEach((part, k) => {
          const e = ease(clamp(clamp(p / .7) * (1 + ps.length * .14) - k * .14));
          part.setAttribute('transform', `translate(${part.dataset.dx * (1 - e)} ${part.dataset.dy * (1 - e)})`);
          part.style.opacity = .12 + .88 * e;
          part.classList.toggle('in', e > .98);
          done += e > .98;
        });
        sc.classList.toggle('done', !!ps.length && done === ps.length);
        if (i === 0) $('.art', sc).style.transform = `scale(${1 + clamp(p) * .18}) rotate(${clamp(p) * -8}deg)`;
      });
      dots.forEach((d, i) => d.classList.toggle('on', i === Math.floor(at)));
      $('.cue', story).style.opacity = at < .3 ? 1 : 0;
    };
    let wait = false;
    const ask = () => { if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; play(); }); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    play();
  }

  /* ---------- header ---------- */
  const theme = $('#theme'), root = document.documentElement;
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const paintTheme = () => { theme.textContent = isDark() ? '☀' : '☾'; theme.setAttribute('aria-label', isDark() ? 'الوضع الفاتح' : 'الوضع الغامق'); };
  theme.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    paintTheme();
  });
  paintTheme();
  const burger = $('.burger'), nav = $('header nav'), menus = $$('header .menu');
  const closeNav = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); menus.forEach(m => m.open = false); };
  // فتح قائمة يقفل الأخرى
  menus.forEach(m => m.addEventListener('toggle', () => m.open && menus.forEach(o => o !== m && (o.open = false))));
  burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));
  addEventListener('click', e => e.target.closest('header nav, .burger') || closeNav());
  addEventListener('keydown', e => e.key === 'Escape' && closeNav());
  nav.addEventListener('click', e => e.target.closest('a') && closeNav());

  /* ---------- search ---------- */
  const q = $('#q'), list = $('#results');
  const norm = s => s.toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  function search() {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    list.hidden = !words.length;
    if (!words.length) return;
    const hits = window.SEARCH.map(it => {
      const title = norm(it[0]), all = norm(`${it[0]} ${it[1]} ${it[3]}`);
      return words.every(w => all.includes(w)) ? [words.every(w => title.includes(w)) ? 0 : 1, it] : null;
    }).filter(Boolean).sort((a, b) => a[0] - b[0]).slice(0, 8);
    list.innerHTML = hits.map(([, [t, where, url]]) => `<li><a href="${url}"><b>${t}</b><span>${where}</span></a></li>`).join('') || '<li class="none">ما لقينا شي. جرّب كلمة ثانية.</li>';
  }
  q.addEventListener('input', search);
  q.addEventListener('focus', search);
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const a = $('a', list); a && a.click(); }
    if (e.key === 'Escape') { q.value = ''; search(); }
  });
  list.addEventListener('click', e => e.target.closest('a') && (list.hidden = true));
  addEventListener('click', e => e.target.closest('.search') || (list.hidden = true));

  /* ---------- compare ---------- */
  const sizes = $('#sizes');
  if (sizes) {
    const M = JSON.parse(sizes.textContent), A = $('#a'), B = $('#b');
    const num = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    const METRICS = [['len', 'الطول', 'م', 'أطول'], ['speed', 'السرعة', 'كم/س', 'أسرع'], ['mass', 'الوزن', 'طن', 'أثقل']];
    const render = () => {
      const pair = [A.value, B.value], max = Math.max(...pair.map(id => M[id].len));
      $('#scale').innerHTML = '';
      pair.forEach(id => {
        const row = document.createElement('figure');
        row.innerHTML = `<figcaption>${M[id].name} · <span class="num">${num(M[id].len)}</span> م</figcaption>`;
        const art = $('#art-' + id).content.firstElementChild.cloneNode(true);
        art.style.width = `${M[id].len / max * 100}%`;
        row.append(art);
        $('#scale').append(row);
      });
      $('#refs').textContent = pair.map(id => `${M[id].name}: ${M[id].ref}`).join(' — ');
      $('#metrics').innerHTML = METRICS.map(([k, title, unit, word]) => {
        const [x, y] = pair.map(id => M[id][k]), top = Math.max(x, y), big = x >= y ? 0 : 1, ratio = top / Math.min(x, y);
        const verdict = ratio < 1.05 ? 'متقاربتان تقريباً' : `${M[pair[big]].name} ${word} بنحو ${num(+ratio.toFixed(ratio < 10 ? 1 : 0))} ضعف`;
        return `<div class="metric"><h3>${title}</h3><p>${verdict}</p>` + pair.map(id =>
          `<div class="row"><span>${M[id].name}</span><i><u style="width:${Math.max(M[id][k] / top * 100, .6)}%"></u></i><b>${num(M[id][k])} ${unit}</b></div>`).join('') + '</div>';
      }).join('');
    };
    const q = location.hash.slice(1).split('-');
    A.value = M[q[0]] ? q[0] : 'car';
    B.value = M[q[1]] ? q[1] : 'plane';
    [A, B].forEach(s => s.addEventListener('change', () => { history.replaceState(null, '', `#${A.value}-${B.value}`); render(); }));
    render();
  }

  /* ---------- quiz ---------- */
  const qs = $$('.q');
  let answered = 0, right = 0;
  qs.forEach(q => $$('.opt', q).forEach(o => o.addEventListener('click', () => {
    const ok = o.hasAttribute('data-ok');
    $$('.opt', q).forEach(x => { x.disabled = true; if (x.hasAttribute('data-ok')) x.classList.add('good'); });
    if (!ok) o.classList.add('bad');
    const why = $('.why', q);
    $('b', why).textContent = ok ? 'إجابة صحيحة.' : 'ليست صحيحة.';
    why.hidden = false;
    answered++; right += ok;
    if (answered === qs.length) $('.score').textContent = `نتيجتك: ${right} من ${qs.length}`;
  })));

  /* ---------- reveal timeline ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('seen')), { threshold: .2 });
  $$('.evo li').forEach(li => io.observe(li));

  /* ---------- motion lab ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const f = n => n.toFixed(1);
  const ar = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d });
  const line = (x1, y1, x2, y2, c = '') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${c}"/>`;
  const circ = (x, y, r, c = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="${c}"/>`;
  const rect = (x, y, w, h, c = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" class="${c}"/>`;
  const path = (d, c = '') => `<path d="${d}" class="${c}"/>`;
  const text = (x, y, s, c = '') => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" class="${c}">${s}</text>`;
  const arrow = (x1, y1, x2, y2, c = '') => {
    const a = Math.atan2(y2 - y1, x2 - x1), h = 9;
    return line(x1, y1, x2, y2, c) + path(`M${f(x2)} ${f(y2)}L${f(x2 - h * Math.cos(a - .45))} ${f(y2 - h * Math.sin(a - .45))}L${f(x2 - h * Math.cos(a + .45))} ${f(y2 - h * Math.sin(a + .45))}Z`, 'solid');
  };
  const gear = (x, y, r, n, ang) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      [[0, r - 5], [.25, r + 5], [.5, r + 5], [.75, r - 5]].forEach(([k, rr], j) => {
        const a = ang + (i + k) / n * Math.PI * 2;
        d += `${i || j ? 'L' : 'M'}${f(x + rr * Math.cos(a))} ${f(y + rr * Math.sin(a))}`;
      });
    }
    return path(d + 'Z') + circ(x, y, 6, 'solid') + line(x, y, x + (r - 12) * Math.cos(ang), y + (r - 12) * Math.sin(ang));
  };

  /* each lab: (t seconds, slider value) => [svg markup, readout] */
  const LABS = {
    stroke(t) {
      const a = (t * 2.4) % (Math.PI * 4), phase = Math.floor(a / Math.PI);
      const cx = 200, cy = 230, r = 36, l = 92;
      const px = cx + r * Math.sin(a), py = cy - r * Math.cos(a);
      const y = py - Math.sqrt(l * l - (px - cx) ** 2);
      const names = ['١ · السحب: يدخل الهواء والوقود', '٢ · الضغط: المكبس يصعد', '٣ · القدرة: الشرارة تدفع المكبس', '٤ · العادم: تخرج الغازات'];
      let s = path(`M156 40V190M244 40V190M156 40H244`, 'none heavy');
      if (phase === 2) s += rect(160, 44, 80, y - 66, 'solid');
      s += rect(160, y - 22, 80, 40) + line(cx, y, px, py, 'heavy') + circ(cx, cy, r + 8, 'none dash') + line(cx, cy, px, py, 'heavy') + circ(cx, cy, 7, 'solid') + circ(px, py, 5);
      s += rect(168, 26, 20, phase === 0 ? 26 : 14) + rect(212, 26, 20, phase === 3 ? 26 : 14) + line(200, 22, 200, 46);
      if (phase === 0) s += arrow(90, 36, 150, 56);
      if (phase === 3) s += arrow(250, 56, 310, 36);
      return [s, names[phase]];
    },
    gears(t, v) {
      const big = [48, 38, 30, 24, 20][v - 1], n = Math.round(big / 3), sm = 24;
      const a = t * 2, x = 140;
      return [gear(x, 140, sm * 1.3, 10, a) + gear(x + sm * 1.3 + big * 1.5, 140, big * 1.5, Math.round(n * 1.5), -a * sm * 1.3 / (big * 1.5) + .12) + text(x, 250, 'من المحرك') + text(x + sm * 1.3 + big * 1.5, 250, 'إلى العجلات'),
        `الغيار ${v}: كل دورة للمحرك = ${ar(sm * 1.3 / (big * 1.5), 2)} دورة للخارج`];
    },
    airfoil(t, v) {
      const rad = v * Math.PI / 180, stall = v > 15;
      let s = '';
      for (let i = 0; i < 7; i++) {
        const y = 50 + i * 30, bend = (150 - y) / 110, lift = Math.max(0, 1 - Math.abs(bend)) * v * 2.2;
        const tail = stall && i < 4 ? `q20 -24 40 0 t40 0 t40 0` : `C 300 ${f(y - lift * .3)} 330 ${f(y + lift * .5)} 390 ${f(y + lift * .7)}`;
        s += `<path d="M10 ${y}C90 ${y} 120 ${f(y - lift)} 200 ${f(y - lift * .7)}${tail}" class="none thin" stroke-dasharray="9 9" stroke-dashoffset="${f(-t * (i < 3 ? 70 : 45))}"/>`;
      }
      s += `<g transform="rotate(${v} 200 150)">${path('M110 150C120 118 190 122 300 150C220 158 140 164 110 150Z')}${line(100, 150, 310, 150, 'dim dash')}</g>`;
      const L = Math.max(0, stall ? 30 - (v - 15) * 3 : (v + 3) * 5);
      s += arrow(200, 135, 200, 135 - L) + line(200, 150, 320, 150, 'dim') + path(`M290 150A90 90 0 0 1 ${f(200 + 90 * Math.cos(rad))} ${f(150 + 90 * Math.sin(rad))}`, 'dim') + text(335, 170, `${v}°`);
      return [s, stall ? 'انهيار رفع (Stall): الهواء انفصل عن سطح الجناح' : `زاوية الهجوم ${v}° — كلما زادت زاد الرفع، إلى حدّ`];
    },
    forces(t, v) {
      const bob = Math.sin(t * 2) * 3, climb = v - 50, y = 150 - climb * .5 + bob, tilt = climb * .2;
      let s = `<g transform="translate(0 ${f(climb > 0 ? 0 : 0)}) rotate(${f(tilt)} 200 ${f(y)})">` +
        path(`M130 ${f(y)}Q140 ${f(y - 14)} 180 ${f(y - 14)}H250L272 ${f(y - 40)}H286L276 ${f(y + 6)}H160Q132 ${f(y + 8)} 130 ${f(y)}Z`) + path(`M190 ${f(y)}H235L250 ${f(y + 16)}H225Z`) + '</g>';
      s += arrow(200, y - 24, 200, y - 80) + text(200, y - 88, 'الرفع') + arrow(200, y + 24, 200, y + 80) + text(200, y + 96, 'الوزن');
      s += arrow(120, y, 120 - v, y) + text(70, y - 10, 'الدفع') + arrow(295, y, 345, y) + text(345, y - 10, 'السحب');
      return [s, climb > 5 ? 'الدفع أكبر من السحب: تتسارع وتصعد' : climb < -5 ? 'الدفع أقل من السحب: تتباطأ وتنزل' : 'القوى متوازنة: طيران مستوٍ بسرعة ثابتة'];
    },
    wheels(t) {
      const x = Math.sin(t * 2.2) * 22, roll = x * .12;
      let s = path('M110 215h40v14h-12v26h12v14h-40v-14h12v-26h-12Z', 'solid') + path('M250 215h40v14h-12v26h12v14h-40v-14h12v-26h-12Z', 'solid');
      s += `<g transform="translate(${f(x)} 0) rotate(${f(roll)} 200 170)">` + line(120, 170, 280, 170, 'heavy') +
        path('M95 100L110 100L122 120L122 195L142 210L130 214L95 222Z') + path('M305 100L290 100L278 120L278 195L258 210L270 214L305 222Z') + '</g>';
      s += line(200, 40, 200, 285, 'dim dash') + arrow(200, 60, 200 + x * 2.4, 60) + text(200, 40, 'إزاحة المحور') + text(70, 160, 'سطح مخروطي') + text(340, 160, 'الشفّة');
      return [s, x > 6 ? 'انزاح يميناً: القطر الأكبر يعيده إلى المركز' : x < -6 ? 'انزاح يساراً: القطر الأكبر يعيده إلى المركز' : 'في المنتصف: العجلتان تدوران بقطر متساوٍ'];
    },
    brake(t, v) {
      const ms = v / 3.6, d = ms * ms / (2 * .8), sec = ms / .8, w = d / 4400 * 330;
      const k = (t % 4) / 3, p = Math.min(k, 1), x = 30 + w * (1 - (1 - p) ** 2);
      let s = line(20, 190, 380, 190, 'heavy') + rect(x - 4, 162, 34, 24, 'solid') + circ(x + 3, 188, 4) + circ(x + 23, 188, 4);
      s += line(30, 215, 30 + w, 215, 'dim') + line(30, 205, 30, 225, 'dim') + line(30 + w, 205, 30 + w, 225, 'dim') + text(Math.max(60, 30 + w / 2), 240, `${ar(d)} م`);
      s += rect(30, 80, 105 * .9, 14, 'dim') + text(78, 72, 'ملعب كرة ≈ 105 م', 'dimt');
      return [s, `من ${v} كم/س يحتاج نحو ${ar(d)} متر و${ar(sec)} ثانية ليقف`];
    },
    float(t, v) {
      const sink = 30 + v * .9, top = 150 - 90 + sink, wave = x => 150 + Math.sin(x / 26 + t * 2) * 4;
      let w = 'M0 ' + f(wave(0));
      for (let x = 10; x <= 400; x += 10) w += `L${x} ${f(wave(x))}`;
      let s = path(`M80 ${f(top)}H320L290 ${f(top + 90)}H110Z`);
      for (let i = 0; i < Math.round(v / 10); i++) s += rect(115 + (i % 5) * 35, top - 20 - Math.floor(i / 5) * 20, 30, 18);
      s += path(w, 'none') + arrow(200, top + 20, 200, top + 20 + 25 + v * .4) + arrow(200, 285, 200, 285 - 25 - v * .4) + text(245, top + 45, 'الوزن') + text(245, 280, 'دفع الماء');
      return [s, `الحمولة ${v}% — يغوص أكثر حتى يزيح ماءً يساوي وزنه`];
    },
    rudder(t, v) {
      const turn = v / 35, p = (t * .18) % 1;
      const pt = k => { const a = turn * k * 2.2; return Math.abs(turn) < .02 ? [360 - 320 * k, 150] : [360 - 320 * Math.sin(a) / (turn * 2.2), 150 - 320 * (1 - Math.cos(a)) / (turn * 2.2)]; };
      let d = 'M360 150';
      for (let i = 1; i <= 30; i++) { const [x, y] = pt(i / 30); d += `L${f(x)} ${f(y)}`; }
      const [x, y] = pt(p), h = turn * p * 2.2 * 180 / Math.PI;
      const s = path(d, 'none dash') + `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(h)})">${path('M-34 0Q-20 -14 0 -13H28V13H0Q-20 14 -34 0Z')}<line x1="28" y1="0" x2="46" y2="${f(-v * .5)}" class="heavy"/></g>` + text(200, 285, `زاوية الدفة ${Math.abs(v)}°`);
      return [s, v === 0 ? 'الدفة في المنتصف: مسار مستقيم' : 'الدفة تحرف تيار الماء، فتدور السفينة تدريجياً'];
    },
    orbit(t, v) {
      const R = 6371, a = R + v, T = 2 * Math.PI * Math.sqrt(a ** 3 / 398600) / 3600;
      const r = 42 + v / 35786 * 100, ang = t * 2.6 / Math.pow(T, .8);
      const x = 200 + r * Math.cos(ang), y = 150 + r * Math.sin(ang);
      const s = circ(200, 150, 34) + path('M176 130q20 -8 30 6t-8 22t-18 26M212 122q14 10 16 30', 'none thin') + text(200, 154, 'الأرض') + circ(200, 150, r, 'none dash') + line(200, 150, x, y, 'dim') + rect(x - 6, y - 6, 12, 12, 'solid') + line(x - 16, y, x + 16, y);
      const speed = Math.sqrt(398600 / a);
      return [s, `ارتفاع ${ar(v)} كم · دورة كل ${ar(T, 1)} ساعة · ${ar(speed, 2)} كم/ث`];
    },
    signal(t, v) {
      const delay = 2 * v / 299792 * 1000, k = (t * .7) % 2, up = k < 1, p = up ? k : k - 1;
      const sy = 130 - v / 35786 * 90;
      const A = [70, 250], B = [330, 250], S = [200, sy];
      const [from, to] = up ? [A, S] : [S, B];
      let s = path('M10 285Q200 215 390 285', 'none') + rect(A[0] - 12, 250, 24, 18) + rect(B[0] - 12, 250, 24, 18) + text(70, 290, 'المرسل') + text(330, 290, 'المستقبل');
      s += line(...A, ...S, 'dim dash') + line(...S, ...B, 'dim dash') + rect(188, sy - 9, 24, 18, 'solid') + line(160, sy, 240, sy);
      s += circ(from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, 6, 'solid');
      return [s, `ذهاب إشارة من الأرض عبر القمر وعودتها: نحو ${ar(delay)} ملّي ثانية`];
    },
    joints(t, a, b) {
      const bx = 130, by = 250, l1 = 120, l2 = 100;
      const r1 = -a * Math.PI / 180, r2 = r1 + b * Math.PI / 180;
      const x1 = bx + l1 * Math.cos(r1), y1 = by + l1 * Math.sin(r1), x2 = x1 + l2 * Math.cos(r2), y2 = y1 + l2 * Math.sin(r2);
      const s = line(20, by + 16, 380, by + 16) + rect(bx - 24, by, 48, 16, 'solid') + line(bx, by, x1, y1, 'heavy') + line(x1, y1, x2, y2, 'heavy') + circ(bx, by, 11) + circ(x1, y1, 9) + circ(x2, y2, 6, 'solid') +
        line(bx, by, bx + 60, by, 'dim') + path(`M${bx + 40} ${by}A40 40 0 0 0 ${f(bx + 40 * Math.cos(r1))} ${f(by + 40 * Math.sin(r1))}`, 'dim') + text(bx + 62, by - 10, `θ1 = ${a}°`, 'dimt') + text(x1, y1 - 16, `θ2 = ${b}°`, 'dimt');
      return [s, `موضع اليد: س = ${ar((x2 - bx) / 100, 2)} م ، ص = ${ar((by - y2) / 100, 2)} م`];
    },
    reach(t) {
      const bx = 110, by = 240, l1 = 120, l2 = 105;
      const tx = 255 + Math.cos(t) * 55, ty = 150 + Math.sin(t) * 55;
      const dx = tx - bx, dy = ty - by, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1);
      const c2 = (d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), q2 = Math.acos(Math.max(-1, Math.min(1, c2)));
      const q1 = Math.atan2(dy, dx) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2));
      const x1 = bx + l1 * Math.cos(q1), y1 = by + l1 * Math.sin(q1), x2 = x1 + l2 * Math.cos(q1 + q2), y2 = y1 + l2 * Math.sin(q1 + q2);
      const s = circ(255, 150, 55, 'none dash') + line(bx, by, x1, y1, 'heavy') + line(x1, y1, x2, y2, 'heavy') + circ(bx, by, 11) + circ(x1, y1, 9) + circ(x2, y2, 6, 'solid') + circ(tx, ty, 13, 'none') + rect(bx - 24, by + 11, 48, 16, 'solid');
      return [s, `الحاسوب يحسب الزوايا: ${ar(-q1 * 180 / Math.PI)}° و ${ar(q2 * 180 / Math.PI)}°`];
    }
  };

  const labs = $$('.lab[data-lab]').map(el => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('class', 'draw');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', $('h3', el).textContent);
    $('.sheet', el).append(svg);
    const inputs = $$('input', el), out = $('output', el), fn = LABS[el.dataset.lab];
    const lab = { visible: false, draw(t) {
      const [markup, msg] = fn(t, ...inputs.map(i => +i.value));
      svg.innerHTML = markup;
      if (out.textContent !== msg) out.textContent = msg;
    } };
    inputs.forEach(i => i.addEventListener('input', () => lab.draw(performance.now() / 1000)));
    new IntersectionObserver(([e]) => lab.visible = e.isIntersecting).observe(el);
    lab.draw(1);
    return lab;
  });
  if (labs.length && !still) (function loop(ms) {
    labs.forEach(l => l.visible && l.draw(ms / 1000));
    requestAnimationFrame(loop);
  })(0);
})();
