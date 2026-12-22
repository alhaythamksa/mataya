/* سؤال الهيثم: محرك عام. كل آلة لها نموذج فيزيائي مبسّط، وافتراضاته مكتوبة في الصفحة. */
(() => {
  const root = document.getElementById('ask');
  if (!root) return;
  const fmt = (n, d = 0) => (Number.isFinite(n) ? n : 0).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const tf = s => s < 120 ? fmt(s, s < 10 ? 1 : 0) : s < 7200 ? fmt(s / 60, 1) : fmt(s / 3600, 1);
  const tu = s => s < 120 ? 'ثانية' : s < 7200 ? 'دقيقة' : 'ساعة';
  const G = 9.81;
  const BIG = '<text x="24" y="92" class="big num" id="a-speed">0</text><text x="24" y="114" class="sm" id="a-unit"></text>';
  const MARKS = '<line x1="0" y1="200" x2="700" y2="200" class="ink"/><line id="a-marks" x1="0" y1="216" x2="700" y2="216" class="mk"/>';
  const $$ = (s, r = root) => r.querySelector(s);
  function step(a, b, s) { const o = []; for (let v = a; v <= b + 1e-9; v += s) o.push([v, fmt(v, s < 1 ? 1 : 0)]); return o; }

  const CONF = {};

  /* ============ الطائرة ============ */
  {
    const M = 64500, V0 = 250 / 3.6, RHO = 1.225, S = 122.6, CD0 = 0.20, CD1 = 0.30, TR = 240000, VREV = 36;
    CONF.plane = {
      toggle: { key: 'rev', label: 'عكس الدفع', def: true },
      seg: { key: 'lv', label: 'الفرامل', opts: [['خفيفة', 1.5], ['متوسطة', 2.2], ['شديدة', 3.0]], def: 2.2 },
      sim(o) {
        const dt = 0.01, rows = [];
        let t = 0, v = V0, x = 0, Eb = 0, Er = 0, Ed = 0, k = 0;
        const snap = (Fd, Fr, Fb) => rows.push({ t, v, x, Fd, Fr, Fb, a: (Fd + Fr + Fb) / M, Eb, Er, Ed });
        while (v > 1.5 && t < 120) {
          const Fd = 0.5 * RHO * S * (t >= 1 ? CD1 : CD0) * v * v;
          const Fr = o.rev && t >= 2.5 && v > VREV ? 0.3 * TR * Math.min(1, (v - VREV) / (V0 - VREV)) : 0;
          const Fb = t >= 3 ? o.lv * M : 0;
          if (k % 5 === 0) snap(Fd, Fr, Fb);
          Eb += Fb * v * dt; Er += Fr * v * dt; Ed += Fd * v * dt;
          v -= (Fd + Fr + Fb) / M * dt; x += v * dt; t += dt; k++;
        }
        snap(0, 0, 0); rows.dt = 0.05; return rows;
      },
      chips: ['ملامسة', 'رفع الجنيحات', 'عكس الدفع', 'الفرامل', 'توقّف'],
      skip: (o, i) => i === 2 && !o.rev,
      stage: (r, o) => r.v <= 1.6 ? 4 : r.t >= 3 ? 3 : (r.t >= 2.5 && o.rev) ? 2 : r.t >= 1 ? 1 : 0,
      svg: `${MARKS}
<g id="a-plane">
 <path d="M150 150C150 122 200 112 260 112L520 112L560 66L592 66L578 150C578 160 562 165 540 165L200 165C170 165 150 160 150 150Z" class="body"/>
 <path d="M176 134H540" class="win"/><path d="M335 152L452 160L452 167L335 161Z" class="solid"/>
 <line id="a-spo" x1="372" y1="152" x2="412" y2="152" class="spo"/>
 <rect x="352" y="168" width="64" height="22" rx="11" class="body"/><circle cx="356" cy="179" r="5" class="solid"/>
 <g id="a-air" class="air"><path d="M346 172l-46-14M344 179l-52 0M346 186l-46 14"/></g>
 <line x1="215" y1="165" x2="215" y2="190" class="ink"/><circle cx="215" cy="192" r="8" class="body"/>
 <line x1="452" y1="167" x2="452" y2="190" class="ink"/><circle id="a-wheel" cx="452" cy="192" r="8" class="body"/>
</g>
<g class="labels">
 <path d="M575 72L588 44" class="lead"/><text x="520" y="36" class="lb">الذيل والدفة</text>
 <path d="M392 148L372 56" class="lead"/><text x="330" y="48" class="lb">جنيحات أرضية ترفع</text>
 <path d="M384 172L270 54" class="lead"/><text x="190" y="46" class="lb">محرك + عكس الدفع</text>
 <path d="M452 200L520 226" class="lead"/><text x="480" y="236" class="lb">عجلات رئيسية وفرامل كربون</text>
 <path d="M215 200L150 226" class="lead"/><text x="60" y="236" class="lb">العجلة الأمامية</text>
</g>${BIG}`,
      scene(r, o) {
        const pitch = r.t < 3 ? -3 * (1 - r.t / 3 * 0.3) : 0;
        $$('#a-plane').setAttribute('transform', `rotate(${pitch.toFixed(2)} 452 192)`);
        $$('#a-marks').style.strokeDashoffset = -(r.x * 1.6) % 80;
        $$('#a-spo').setAttribute('transform', `rotate(${r.t >= 1 ? -32 : 0} 372 152)`);
        $$('#a-air').style.opacity = r.Fr > 1000 ? 1 : 0;
        $$('#a-wheel').style.strokeWidth = 2 + (r.Fb ? 5 : 0);
      },
      big: r => [fmt(r.v * 3.6), 'km/h'],
      reads: [r => [fmt(r.t, 1), 'ثانية بعد الملامسة'], r => [fmt(r.x), 'متر من نقطة الملامسة'], r => [fmt(r.a / G, 2), 'g تباطؤ الآن'], r => [fmt(r.v, 1), 'م/ث السرعة']],
      E0: () => 0.5 * M * V0 * V0,
      eq: (r) => [
        ['التباطؤ الآن', `a = (F<sub>brake</sub> + F<sub>rev</sub> + F<sub>drag</sub>) ÷ m = (${fmt(r.Fb / 1e3)} + ${fmt(r.Fr / 1e3)} + ${fmt(r.Fd / 1e3)}) kN ÷ ${fmt(M / 1e3, 1)} t = <b>${fmt(r.a, 2)}</b> m/s<sup>2</sup> = <b>${fmt(r.a / G, 2)}</b> g`],
        ['الطاقة عند الملامسة', `E = 0.5 × m × v<sup>2</sup> = 0.5 × ${fmt(M)} × ${fmt(V0, 1)}<sup>2</sup> = <b>${fmt(0.5 * M * V0 * V0 / 1e6, 1)}</b> MJ`, `تعادل حركة ${fmt(0.5 * M * V0 * V0 / (0.5 * 1500 * 27.78 ** 2))} سيارة تسير 100 كم/س`]],
      forces: { title: 'من يمسك الطائرة؟', sub: 'القوة بالكيلونيوتن', max: 250e3, div: 1e3, dec: 0, items: [['الفرامل', 'Fb'], ['عكس الدفع', 'Fr'], ['سحب الهواء', 'Fd']] },
      energy: { title: 'وين راحت الطاقة؟', div: 1e6, dec: 1, unit: 'ميغاجول', items: [['الفرامل', 'Eb'], ['عكس الدفع', 'Er'], ['سحب الهواء', 'Ed']], left: ['لسا تتحرك', r => 0.5 * M * r.v * r.v] },
      chart: (cur, other) => ({
        cur: cur.map(r => [r.x, r.v * 3.6]), other: other.map(r => [r.x, r.v * 3.6]), xmax: Math.ceil(Math.max(cur[cur.length - 1].x, other[other.length - 1].x) / 200) * 200, ymax: 260,
        xt: step(0, 1200, 200), yt: step(0, 250, 50), dot: r => [r.x, r.v * 3.6],
      }),
      chartSub: 'الأفقي: المسافة بالمتر · العمودي: السرعة كم/س · المنقّط: المقارنة',
      panels: [
        { title: 'فرامل العجلة من الداخل', sub: 'قطاع',
          svg: `<line x1="40" y1="30" x2="280" y2="30" class="ink"/><line x1="40" y1="140" x2="280" y2="140" class="ink"/>
<g id="pb-rot">${Array.from({ length: 9 }, (_, i) => `<rect x="${130 + i * 13}" y="42" width="7" height="86" class="${i % 2 ? 'body' : 'rot'}"/>`).join('')}</g>
<rect x="228" y="38" width="10" height="94" class="solid"/>
${[52, 85, 118].map(y => `<rect x="84" y="${y - 9}" width="34" height="18" class="body"/><path id="pb-a${y}" d="M70 ${y}H84" class="ink"/>`).join('')}
<path d="M20 85H70M40 55H70M40 115H70M40 55V115" class="ink" fill="none"/><text x="14" y="22" class="lb">زيت 3000 psi</text>
<text x="76" y="158" class="lb">مكابس</text><text x="148" y="158" class="lb">أقراص: ثابتة ودوّارة</text><text x="226" y="26" class="lb">قاعدة</text>`,
          foot: (r) => { const q = r.Eb / 4; return `حرارة داخل كل فرامل <b class="num">${fmt(q / 1e6, 1)}</b> ميغاجول، وترتفع الأقراص نحو <bdi dir="ltr" class="num"><b>+${fmt(q / (45 * 1000))} °C</b></bdi> <small>(تقدير: 45 كجم كربون لكل عجلة)</small>`; },
          upd: (r) => { const q = Math.min(1, r.Eb / 4 / (45 * 1000) / 700); $$('#pb-rot').style.setProperty('--heat', q.toFixed(2)); root.querySelectorAll('#pb-rot .rot').forEach(e => { e.style.opacity = 0.25 + 0.75 * q; }); } },
        { title: 'عكس الدفع من الداخل', sub: 'قطاع',
          svg: `<path d="M20 50H270M20 120H270" class="ink" fill="none"/><ellipse cx="140" cy="85" rx="78" ry="20" class="body"/><path d="M40 55V115" class="fan"/>
<g id="pr-door-t"><line x1="196" y1="52" x2="236" y2="52" class="spo"/></g><g id="pr-door-b"><line x1="196" y1="118" x2="236" y2="118" class="spo"/></g>
<g id="pr-air" class="air"><path d="M214 46L170 22M214 124L170 148M240 60L210 40M240 110L210 130"/></g>
<path d="M222 85H290" class="ink hot"/><text x="224" y="80" class="lb">نفث المحرك</text><text x="24" y="44" class="lb">مروحة</text><text x="100" y="164" class="lb">أبواب تحجب الهواء وتوجّهه للأمام</text>`,
          foot: (r) => `عكس الدفع الآن <b class="num">${fmt(r.Fr / 1e3)}</b> كن · الأبواب <b>${r.Fr > 1000 ? 'مفتوحة' : 'مغلقة'}</b>`,
          upd: (r) => { const a = r.Fr > 1000 ? 62 : 0; $$('#pr-door-t').setAttribute('transform', `rotate(${a} 196 52)`); $$('#pr-door-b').setAttribute('transform', `rotate(${-a} 196 118)`); $$('#pr-air').style.opacity = r.Fr > 1000 ? 1 : 0; } },
        { title: 'الجنيحات الأرضية', sub: 'قطاع جناح',
          svg: `<path d="M30 100Q80 70 160 78L270 96L270 104Q150 112 30 100Z" class="body"/>
<g id="ps-sp"><line x1="196" y1="84" x2="236" y2="90" class="spo"/></g>
<path d="M20 60Q90 48 150 56M20 72Q100 60 160 66" class="air-line"/>
<line id="ps-up" x1="120" y1="86" x2="120" y2="40" class="vec" marker-end="url(#ah2)"/><line x1="150" y1="104" x2="150" y2="150" class="vec" marker-end="url(#ah2)"/>
<defs><marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" class="solid"/></marker></defs>
<text x="58" y="34" class="lb">رفع الجناح</text><text x="158" y="150" class="lb">الوزن</text><text x="200" y="76" class="lb">جنيح</text>`,
          foot: (r) => { const W = M * G, f = (r.v / V0) ** 2, L = W * f * (r.t >= 1 ? 0.2 : 1); return `رفع الجناح <b class="num">${fmt(L / 1e3)}</b> كن · الحمل على العجلات <b class="num">${fmt((W - L) / 1e3)}</b> كن <small>(الفرامل تحتاج وزناً على العجلات)</small>`; },
          upd: (r) => { const f = (r.v / V0) ** 2 * (r.t >= 1 ? 0.2 : 1); $$('#ps-sp').setAttribute('transform', `rotate(${r.t >= 1 ? -45 : 0} 196 84)`); $$('#ps-up').setAttribute('y2', 86 - 46 * f); } },
      ],
      sketch: `<rect width="700" height="240" fill="#f1ecd9"/><rect width="9" height="240" fill="#d9503f"/><rect x="691" width="9" height="240" fill="#d9503f"/>
<path d="M350 0V240" stroke="#c9c1a3" stroke-width="2" stroke-dasharray="3 5"/>
<g filter="url(#rough)" fill="none" stroke="#2a2622" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
 <path d="M24 192Q120 187 200 192T338 188"/><path d="M26 195Q110 191 200 195"/>
 <path d="M68 140C68 118 100 112 140 112L268 112L292 76L308 76L300 140C300 150 290 152 278 152L96 152C80 152 70 150 68 140Z"/>
 <path d="M70 142C70 120 102 114 142 114"/>
 <path d="M160 150L230 156L170 158"/><path d="M196 130L214 118M200 132L218 121"/>
 <circle cx="112" cy="180" r="9"/><circle cx="232" cy="180" r="9"/><path d="M112 152V171M232 156V171"/>
 <path d="M56 96L22 96M30 90L22 96L30 102"/><path d="M168 168L140 160M170 172L142 166M140 160L148 158"/>
 <path d="M300 160L330 160M322 154L330 160L322 166" stroke-dasharray="3 4"/>
 <circle cx="520" cy="76" r="46"/><path d="M520 46L494 98H546Z"/><path d="M474 110H566"/>
 ${Array.from({ length: 7 }, (_, i) => `<path d="M${410 + i * 11} 150V198"/>`).join('')}<path d="M404 150H486M404 198H486"/>
 <path d="M400 232Q470 232 520 215T672 168"/><path d="M400 232V160M400 232H690"/>
 <ellipse cx="600" cy="205" rx="40" ry="16"/>
</g>
<g font-size="19" fill="#2a2622" style="direction:rtl;text-anchor:start">
 <text x="64" y="40" transform="rotate(-3 64 40)">وش يوقفها؟</text><text x="30" y="70" transform="rotate(2 30 70)">٢٥٠ كم/س !</text>
 <text x="132" y="216" transform="rotate(-2 132 216)">عكس الدفع ٣٠٪ ؟</text>
 <text x="372" y="40" transform="rotate(2 372 40)">الفرامل = الأغلب؟</text><text x="574" y="140" transform="rotate(-3 574 140)">تجربة ٣</text>
 <text x="560" y="210" transform="rotate(-4 560 210)">٩٤١ م ؟</text>
</g>
<text x="682" y="20" font-size="11" fill="#7d7660" text-anchor="end" style="direction:rtl">مسوّدة الهيثم · الهبوط</text>
<filter id="rough"><feTurbulence baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>`,
      verdict: (on, off) => { const a = on[on.length - 1], b = off[off.length - 1]; return `<b>الجواب:</b> بعكس الدفع تقف بعد <span class="num">${fmt(a.x)}</span> م، وبدونه بعد <span class="num">${fmt(b.x)}</span> م. فيوفّر <span class="num">${fmt(b.x - a.x)}</span> م فقط، وحرارة الفرامل تنزل من <span class="num">${fmt(b.Eb / 1e6, 1)}</span> إلى <span class="num">${fmt(a.Eb / 1e6, 1)}</span> ميغاجول. <b>الفرامل هي اللي توقف الطائرة، وعكس الدفع مساعد يخفف عنها.</b>`; },
    };
  }

  /* ============ السيارة (هايلكس) ============ */
  {
    const V0 = 120 / 3.6, RT = 1.0, D = 120, K = 0.5 * 1.2 * 1.26;
    CONF.car = {
      toggle: { key: 'load', label: 'حمولة 800 كجم', def: false },
      seg: { key: 'mu', label: 'الطريق', opts: [['جاف', 0.8], ['مبلل', 0.5], ['طين', 0.3]], def: 0.5 },
      sim(o) {
        const m = 1900 + (o.load ? 800 : 0), dt = 0.01, rows = [];
        let t = 0, v = V0, x = 0, Eb = 0, Ed = 0, k = 0;
        const snap = (Fb, Fd) => rows.push({ t, v, x, Fb, Fd, m, a: (Fb + Fd) / m, Eb, Ed });
        while (v > 0.3 && t < 60) {
          const Fb = t >= RT ? o.mu * m * G : 0, Fd = K * v * v;
          if (k % 5 === 0) snap(Fb, Fd);
          Eb += Fb * v * dt; Ed += Fd * v * dt;
          v -= (Fb + Fd) / m * dt; x += v * dt; t += dt; k++;
        }
        snap(0, 0); rows.dt = 0.05; return rows;
      },
      chips: ['رؤية الخطر', 'زمن رد الفعل', 'الفرملة', 'توقّف'],
      stage: r => r.v <= 0.35 ? 3 : r.t >= RT ? 2 : r.t > 0.2 ? 1 : 0,
      svg: `${MARKS}
<g id="a-obs"><rect x="0" y="160" width="26" height="40" class="solid"/><text id="a-obs-t" x="0" y="150" class="sm"></text></g>
<g transform="translate(160 0)"><g id="a-car">
 <path d="M170 170V148Q170 138 185 136L215 132L240 104H330L352 132H378V122H525V170Z" class="body"/>
 <path d="M247 111H326L343 132H232Z" class="win"/>
 <rect id="a-load" x="392" y="98" width="118" height="24" class="solid"/>
 <circle id="a-w1" cx="225" cy="180" r="20" class="body"/><circle id="a-w2" cx="470" cy="180" r="20" class="body"/>
</g></g>${BIG}`,
      scene(r, o) {
        $$('#a-marks').style.strokeDashoffset = -(r.x * 3) % 80;
        const left = D - r.x, ox = 330 - left * 2.2 - 26;
        $$('#a-obs').setAttribute('transform', `translate(${clamp(ox, -40, 304)} 0)`);
        $$('#a-obs').style.opacity = ox < -30 ? 0 : 1;
        $$('#a-obs-t').textContent = left > 0 ? `${fmt(left)} م` : 'اصطدام';
        $$('#a-load').style.opacity = o.load ? 1 : 0;
        const w = 2 + (r.Fb ? 5 : 0);
        $$('#a-w1').style.strokeWidth = w; $$('#a-w2').style.strokeWidth = w;
      },
      big: r => [fmt(r.v * 3.6), 'km/h'],
      reads: [r => [fmt(r.t, 1), 'ثانية من رؤية العائق'], r => [fmt(r.x), 'متر قطعتها'], r => [fmt(r.a / G, 2), 'g تباطؤ الآن'], r => [r.x >= D ? '0' : fmt(D - r.x), 'متر بقيت للعائق']],
      E0: o => 0.5 * (1900 + (o.load ? 800 : 0)) * V0 * V0,
      eq: (r, o) => [
        ['التباطؤ الآن', `a = (μ m g + F<sub>drag</sub>) ÷ m = (${fmt(r.Fb / 1e3, 1)} + ${fmt(r.Fd / 1e3, 1)}) kN ÷ ${fmt(r.m / 1e3, 1)} t = <b>${fmt(r.a, 2)}</b> m/s<sup>2</sup> = <b>${fmt(r.a / G, 2)}</b> g`],
        ['مسافة التوقف', `d = v·t<sub>r</sub> + v<sup>2</sup> ÷ (2 μ g) = ${fmt(V0, 1)} × ${RT} + ${fmt(V0 * V0, 0)} ÷ (2 × ${o.mu} × 9.81) = <b>${fmt(V0 * RT + V0 * V0 / (2 * o.mu * G))}</b> m`, `العائق على ${D} م`]],
      forces: { title: 'من يوقف الهايلكس؟', sub: 'القوة بالكيلونيوتن', max: 25e3, div: 1e3, dec: 1, items: [['احتكاك الإطارات', 'Fb'], ['سحب الهواء', 'Fd']] },
      energy: { title: 'وين راحت الطاقة؟', div: 1e6, dec: 2, unit: 'ميغاجول', items: [['حرارة الفرامل', 'Eb'], ['سحب الهواء', 'Ed']], left: ['لسا يتحرك', (r) => 0.5 * r.m * r.v * r.v] },
      chart: (cur, other) => ({
        cur: cur.map(r => [r.x, r.v * 3.6]), other: other.map(r => [r.x, r.v * 3.6]), xmax: Math.ceil(Math.max(cur[cur.length - 1].x, other[other.length - 1].x, D + 10) / 20) * 20, ymax: 140,
        xt: step(0, 300, 20), yt: step(0, 120, 20), dot: r => [r.x, r.v * 3.6], vline: D,
      }),
      chartSub: 'الأفقي: المسافة بالمتر · العمودي: السرعة كم/س · الخط العمودي: العائق',
      verdict: (on, off, o) => {
        const hit = rows => { const r = rows.find(q => q.x >= D); return r ? `تصطدم بسرعة <span class="num">${fmt(r.v * 3.6)}</span> كم/س` : `تقف قبله بـ <span class="num">${fmt(D - rows[rows.length - 1].x)}</span> م`; };
        const a = on[on.length - 1], b = off[off.length - 1];
        return `<b>الجواب:</b> بهالإعدادات ${hit(o.load ? on : off)}. والحمولة 800 كجم ${Math.abs(a.x - b.x) < 3 ? 'ما غيّرت مسافة التوقف تقريباً، لأن الاحتكاك يزيد مع الوزن' : 'غيّرت المسافة قليلاً'}، لكن حرارة الفرامل ارتفعت من <span class="num">${fmt(b.Eb / 1e6, 2)}</span> إلى <span class="num">${fmt(a.Eb / 1e6, 2)}</span> ميغاجول. <b>اللي يطوّل المسافة هو الطريق المبلل وزمن رد فعلك، لا الحمولة.</b>`;
      },
    };
  }

  /* ============ القطار (شينكانسن) ============ */
  {
    const M = 700000, V0 = 300 / 3.6;
    CONF.train = {
      toggle: { key: 'reg', label: 'الفرامل الكهربائية', def: true },
      seg: { key: 'fr', label: 'فرامل الأقراص', opts: [['خفيفة', 0.5], ['متوسطة', 0.7], ['طوارئ', 0.9]], def: 0.7 },
      sim(o) {
        const dt = 0.05, rows = [];
        let t = 0, v = V0, x = 0, Ef = 0, Er = 0, Ed = 0, k = 0;
        const snap = (Ff, Fr, Fd) => rows.push({ t, v, x, Ff, Fr, Fd, a: (Ff + Fr + Fd) / M, Ef, Er, Ed });
        while (v > 0.3 && t < 600) {
          const ramp = Math.min(1, t / 3);
          const Ff = o.fr * M * ramp;
          const Fr = o.reg ? Math.min(300e3, 7.5e6 / Math.max(v, 1)) * ramp * Math.min(1, v / 3) : 0;
          const Fd = 5.9 * v * v;
          if (k % 10 === 0) snap(Ff, Fr, Fd);
          Ef += Ff * v * dt; Er += Fr * v * dt; Ed += Fd * v * dt;
          v -= (Ff + Fr + Fd) / M * dt; x += v * dt; t += dt; k++;
        }
        snap(0, 0, 0); rows.dt = 0.5; return rows;
      },
      chips: ['ضغط الطوارئ', 'سرعة عالية', 'تباطؤ', 'توقّف'],
      stage: r => r.v <= 0.35 ? 3 : r.t < 3 ? 0 : r.v * 3.6 > 150 ? 1 : 2,
      svg: `${MARKS}
<g id="a-train">
 <path d="M40 176C40 132 90 108 160 104H700V176Z" class="body"/><path d="M120 128H690" class="win"/>
 <path d="M300 104V176M440 104V176M580 104V176" class="ink"/>
 <path d="M410 104L430 80H470L490 104" class="ink" fill="none"/>
 ${[110, 190, 330, 410, 550, 630].map(x => `<circle cx="${x}" cy="188" r="11" class="body tw"/>`).join('')}
</g>${BIG}`,
      scene(r) {
        $$('#a-marks').style.strokeDashoffset = -(r.x * 0.9) % 80;
        root.querySelectorAll('.tw').forEach(w => { w.style.strokeWidth = 2 + (r.Ff ? 4 : 0); });
      },
      big: r => [fmt(r.v * 3.6), 'km/h'],
      reads: [r => [tf(r.t), `${tu(r.t)} من ضغط الطوارئ`], r => [fmt(r.x / 1000, 2), 'كم قطعها'], r => [fmt(r.a / G, 2), 'g تباطؤ الآن'], r => [fmt(r.v, 1), 'م/ث السرعة']],
      E0: () => 0.5 * M * V0 * V0,
      eq: (r) => [
        ['التباطؤ الآن', `a = (F<sub>disc</sub> + F<sub>regen</sub> + F<sub>drag</sub>) ÷ m = (${fmt(r.Ff / 1e3)} + ${fmt(r.Fr / 1e3)} + ${fmt(r.Fd / 1e3)}) kN ÷ ${fmt(M / 1e3)} t = <b>${fmt(r.a, 2)}</b> m/s<sup>2</sup>`],
        ['الطاقة عند 300 كم/س', `E = 0.5 × ${fmt(M)} × ${fmt(V0, 1)}<sup>2</sup> = <b>${fmt(0.5 * M * V0 * V0 / 1e6)}</b> MJ = <b>${fmt(0.5 * M * V0 * V0 / 3.6e6)}</b> kWh`, 'تكفي بيتاً عادياً شهرين تقريباً']],
      forces: { title: 'من يوقف القطار؟', sub: 'القوة بالكيلونيوتن', max: 700e3, div: 1e3, dec: 0, items: [['فرامل الأقراص', 'Ff'], ['فرامل كهربائية', 'Fr'], ['سحب الهواء', 'Fd']] },
      energy: { title: 'وين راحت الطاقة؟', div: 1e6, dec: 0, unit: 'ميغاجول', items: [['حرارة الأقراص', 'Ef'], ['كهرباء مُعادة', 'Er'], ['سحب الهواء', 'Ed']], left: ['لسا يتحرك', r => 0.5 * M * r.v * r.v] },
      chart: (cur, other) => ({
        cur: cur.map(r => [r.x / 1000, r.v * 3.6]), other: other.map(r => [r.x / 1000, r.v * 3.6]), xmax: Math.ceil(Math.max(cur[cur.length - 1].x, other[other.length - 1].x) / 1000), ymax: 320,
        xt: step(0, 8, 1), yt: step(0, 300, 50), dot: r => [r.x / 1000, r.v * 3.6],
      }),
      chartSub: 'الأفقي: المسافة بالكيلومتر · العمودي: السرعة كم/س · المنقّط: المقارنة',
      verdict: (on, off) => {
        const a = on[on.length - 1], b = off[off.length - 1];
        return `<b>الجواب:</b> بالفرامل الكهربائية يقف بعد <span class="num">${fmt(a.x / 1000, 1)}</span> كم في <span class="num">${fmt(a.t / 60, 1)}</span> دقيقة، وبدونها بعد <span class="num">${fmt(b.x / 1000, 1)}</span> كم. وهي ترجع للشبكة <span class="num">${fmt(a.Er / 1e6)}</span> ميغاجول بدل ما تضيع حرارة. <b>الأقراص تتحمل الأغلب، وأي قطار بهالسرعة يحتاج كيلومترات عشان يوقف.</b>`;
      },
    };
  }

  /* ============ السفينة ============ */
  {
    const M = 3.0e8, K = 26.7e3, KN = 0.5144, DELAY = 90;
    CONF.ship = {
      toggle: { key: 'ast', label: 'عكس المحرك', def: true },
      seg: { key: 'kn', label: 'السرعة', opts: [['12 عقدة', 12], ['18 عقدة', 18], ['22 عقدة', 22]], def: 22 },
      sim(o) {
        const dt = 0.5, rows = [], v0 = o.kn * KN;
        let t = 0, v = v0, x = 0, Ea = 0, Eh = 0, k = 0;
        const snap = (Fa, Fh) => rows.push({ t, v, x, Fa, Fh, v0, a: (Fa + Fh) / M, Ea, Eh });
        while (v > 0.8 && t < 40000) {
          const Fa = o.ast && t >= DELAY ? Math.min(1.3e6, 0.4 * 39e6 / Math.max(v, 1)) * Math.min(1, (t - DELAY) / 30) : 0;
          const Fh = K * v * v;
          if (k % 10 === 0) snap(Fa, Fh);
          Ea += Fa * v * dt; Eh += Fh * v * dt;
          v -= (Fa + Fh) / M * dt; x += v * dt; t += dt; k++;
        }
        snap(0, 0); rows.dt = 5; return rows;
      },
      chips: ['إنذار وإيقاف الوقود', 'تباطؤ بمقاومة الماء', 'عكس المحرك', 'توقّف'],
      skip: (o, i) => i === 2 && !o.ast,
      stage: (r, o) => r.v <= 0.85 ? 3 : (o.ast && r.t >= DELAY) ? 2 : r.t < 10 ? 0 : 1,
      svg: `<line x1="0" y1="206" x2="700" y2="206" class="ink"/><line id="a-marks" x1="0" y1="222" x2="700" y2="222" class="mk"/>
<g id="a-ship">
 <path d="M50 160H650V190L618 206H110Q70 206 50 160Z" class="body"/>
 ${[0, 1, 2].map(r => Array.from({ length: 13 }, (_, c) => `<rect x="${130 + c * 28}" y="${144 - r * 16}" width="26" height="14" class="${(c + r) % 3 ? 'body' : 'solid'}"/>`).join('')).join('')}
 <rect x="520" y="96" width="56" height="64" class="body"/><path d="M528 112H568M528 126H568M528 140H568" class="win"/><rect x="540" y="80" width="18" height="16" class="solid"/>
 <g id="a-air" class="air"><path d="M648 188l-52 0M646 196l-52 6M646 180l-48 -6"/></g>
</g>${BIG}`,
      scene(r) {
        $$('#a-marks').style.strokeDashoffset = -(r.x * 0.012 * 80) % 80;
        $$('#a-air').style.opacity = r.Fa > 1000 ? 1 : 0;
      },
      big: r => [fmt(r.v / KN, 1), 'عقدة'],
      reads: [r => [tf(r.t), `${tu(r.t)} من الإنذار`], r => [fmt(r.x / 1000, 2), 'كم قطعتها'], r => [fmt(r.a * 1000, 1), 'ملم/ث² تباطؤ الآن'], r => [fmt(r.v, 1), 'م/ث السرعة']],
      E0: o => 0.5 * M * (o.kn * KN) ** 2,
      eq: (r, o) => [
        ['التباطؤ الآن', `a = (F<sub>astern</sub> + F<sub>hull</sub>) ÷ m = (${fmt(r.Fa / 1e6, 2)} + ${fmt(r.Fh / 1e6, 2)}) MN ÷ ${fmt(M / 1e6)} Mt = <b>${fmt(r.a * 1000, 1)}</b> mm/s<sup>2</sup>`],
        ['الطاقة عند البداية', `E = 0.5 × ${fmt(M / 1e6)}×10<sup>6</sup> × ${fmt(o.kn * KN, 1)}<sup>2</sup> = <b>${fmt(0.5 * M * (o.kn * KN) ** 2 / 1e6)}</b> MJ`, 'تعادل حركة مئات الآلاف من السيارات']],
      forces: { title: 'من يوقف السفينة؟', sub: 'القوة بالميغانيوتن', max: 4e6, div: 1e6, dec: 2, items: [['دفع للخلف', 'Fa'], ['مقاومة الماء', 'Fh']] },
      energy: { title: 'وين راحت الطاقة؟', div: 1e6, dec: 0, unit: 'ميغاجول', items: [['الدفع للخلف', 'Ea'], ['مقاومة الماء', 'Eh']], left: ['لسا تتحرك', r => 0.5 * M * r.v * r.v] },
      chart: (cur, other) => { const mx = Math.max(cur[cur.length - 1].x, other[other.length - 1].x) / 1000, st = mx > 20 ? 10 : mx > 8 ? 2 : 1; return {
        cur: cur.map(r => [r.x / 1000, r.v / KN]), other: other.map(r => [r.x / 1000, r.v / KN]), xmax: Math.ceil(mx / st) * st, ymax: 24,
        xt: step(0, 60, st), yt: step(0, 20, 5), dot: r => [r.x / 1000, r.v / KN],
      }; },
      chartSub: 'الأفقي: المسافة بالكيلومتر · العمودي: السرعة بالعقدة · المنقّط: المقارنة',
      verdict: (on, off) => {
        const a = on[on.length - 1], b = off[off.length - 1];
        return `<b>الجواب:</b> مع عكس المحرك تقف بعد <span class="num">${fmt(a.x / 1000, 1)}</span> كم في <span class="num">${fmt(a.t / 60)}</span> دقيقة. ولو تركتها تنزلق بلا عكس، تقطع <span class="num">${fmt(b.x / 1000, 0)}</span> كم وتحتاج <span class="num">${fmt(b.t / 3600, 1)}</span> ساعة تقريباً. <b>السفينة ما تفرمل، تحتاج كيلومترات وأنت تعكس المحرك من بعيد.</b>`;
      },
    };
  }

  /* ============ القمر الصناعي ============ */
  {
    const GM = 3.986e14, RE = 6.371e6, ORB = { 400: 400e3, 20200: 20200e3, 35786: 35786e3 };
    const RADIUS = { 400: 38, 20200: 72, 35786: 108 };
    CONF.satellite = {
      toggle: { key: 'nog', label: 'لو اختفت الجاذبية', def: false },
      seg: { key: 'orb', label: 'المدار', opts: [['منخفض 400 كم', 400], ['GPS 20,200 كم', 20200], ['ثابت 35,786 كم', 35786]], def: 35786 },
      sim(o) {
        const h = ORB[o.orb], r = RE + h, v = Math.sqrt(GM / r), T = 2 * Math.PI * r / v, g = GM / (r * r), n = 240, rows = [];
        for (let i = 0; i <= n; i++) rows.push({ t: T * i / n, T, v, h, g, r, ac: v * v / r, ph: 2 * Math.PI * i / n, x: 0 });
        rows.dt = T / n; return rows;
      },
      chips: ['بداية', 'ربع الدورة', 'نصف الدورة', 'ثلاثة أرباع', 'دورة كاملة'],
      stage: r => Math.min(4, Math.round(4 * r.t / r.T)),
      svg: `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" class="solid"/></marker></defs>
<circle cx="350" cy="120" r="20" class="body"/><path d="M336 112Q350 104 362 114M338 128Q352 134 364 126" class="win"/>
${[38, 72, 108].map(r => `<circle cx="350" cy="120" r="${r}" class="orb" data-r="${r}"/>`).join('')}
<g id="a-sat"><rect x="-6" y="-4" width="12" height="8" class="solid"/><path d="M-18 0H-6M6 0H18" class="ink"/><rect x="-24" y="-3" width="7" height="6" class="body"/><rect x="17" y="-3" width="7" height="6" class="body"/></g>
<line id="a-gv" class="vec" marker-end="url(#ah)"/><line id="a-vv" class="vec" marker-end="url(#ah)"/>
<text x="24" y="228" class="sm">الرسم غير بمقياس</text>${BIG}`,
      scene(r, o) {
        const R = RADIUS[o.orb];
        root.querySelectorAll('.orb').forEach(c => c.classList.toggle('on', +c.dataset.r === R));
        let x, y, vx, vy;
        if (o.nog) { x = 350 + R; y = 120 - R * r.ph; vx = 0; vy = -1; }
        else { x = 350 + R * Math.cos(r.ph); y = 120 - R * Math.sin(r.ph); vx = -Math.sin(r.ph); vy = -Math.cos(r.ph); }
        $$('#a-sat').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        const vv = $$('#a-vv'); vv.setAttribute('x1', x); vv.setAttribute('y1', y); vv.setAttribute('x2', x + vx * 34); vv.setAttribute('y2', y + vy * 34);
        const gv = $$('#a-gv'); gv.style.opacity = o.nog ? 0 : 1;
        const dx = 350 - x, dy = 120 - y, d = Math.hypot(dx, dy) || 1;
        gv.setAttribute('x1', x); gv.setAttribute('y1', y); gv.setAttribute('x2', x + dx / d * 26); gv.setAttribute('y2', y + dy / d * 26);
      },
      big: r => [fmt(r.v / 1000, 2), 'km/s'],
      reads: [r => [tf(r.t), `${tu(r.t)} من البداية`], r => [fmt(r.h / 1000), 'كم فوق الأرض'], r => [fmt(r.g, 2), 'م/ث² جاذبية هنا'], r => [fmt(r.T / 3600, 1), 'ساعة للدورة الكاملة']],
      E0: () => 1,
      eq: r => [
        ['السرعة اللازمة', `v = √(GM ÷ r) = √(3.986×10<sup>14</sup> ÷ ${fmt(r.r)}) = <b>${fmt(r.v / 1000, 2)}</b> km/s = <b>${fmt(r.v * 3.6)}</b> km/h`],
        ['زمن الدورة', `T = 2πr ÷ v = <b>${fmt(r.T / 60, 1)}</b> min = <b>${fmt(r.T / 3600, 1)}</b> h`, r.T > 86000 && r.T < 86400 ? 'دورة الأرض نفسها، فيبدو القمر واقفاً' : '']],
      forces: { title: 'الجاذبية والدوران', sub: 'التسارع بالمتر/ث²', max: 10, div: 1, dec: 2, items: [['جاذبية الأرض', 'g'], ['المطلوب للدوران', 'ac']] },
      energy: { title: 'كم تكلّف طاقة الوصول؟', unit: 'ميغاجول/كغ', static: o => { const r = RE + ORB[o.orb], pe = GM * (1 / RE - 1 / r), ke = GM / (2 * r); return [['الرفع للمدار', pe / 1e6], ['السرعة', ke / 1e6]]; } },
      chart: (cur) => {
        const pts = []; for (let h = 200; h <= 40000; h += 200) pts.push([h / 1000, Math.sqrt(GM / (RE + h * 1e3)) / 1000]);
        const r = cur[0]; return { cur: pts, other: null, xmax: 40, ymax: 8, xt: step(0, 40, 10), yt: step(0, 8, 2), dot: () => [r.h / 1e6, r.v / 1000] };
      },
      chartSub: 'الأفقي: الارتفاع بآلاف الكيلومترات · العمودي: السرعة كم/ث',
      verdict: (on) => {
        const r = on[0], fall = r.g / 2, drop = r.v * r.v / (2 * r.r);
        return `<b>الجواب:</b> كل ثانية تتقدم <span class="num">${fmt(r.v / 1000, 1)}</span> كم وتسقط نحو الأرض <span class="num">${fmt(fall, 1)}</span> م، والأرض تنحني تحتها <span class="num">${fmt(drop, 1)}</span> م خلال هالمسافة. فتسقط بلا ما تقرّب. <b>القمر الصناعي يسقط طول الوقت، لكنه سريع لدرجة أن الأرض تنحني بعيداً عنه.</b> جرّب «لو اختفت الجاذبية» وشوف وين يروح.`;
      },
    };
  }

  /* ============ الروبوت ============ */
  {
    const MA = 8, L = 0.85, MP = 5, PX = 128;
    CONF.robot = {
      toggle: { key: 'load', label: 'يحمل 5 كجم', def: true },
      seg: { key: 'T', label: 'زمن الرفع', opts: [['بطيء 3 ث', 3], ['متوسط 1.5 ث', 1.5], ['سريع 0.8 ث', 0.8]], def: 1.5 },
      sim(o) {
        const mp = o.load ? MP : 0, T = o.T, I = MA * L * L / 3 + mp * L * L, cg = (MA * L / 2 + mp * L) * G, rows = [], dt = 0.02, n = Math.round((T + 0.4) / dt);
        for (let i = 0; i <= n; i++) {
          const t = i * dt, u = Math.min(1, t / T), th = Math.PI / 2 * (1 - Math.cos(Math.PI * u)) / 2;
          const w = t < T ? Math.PI / 2 * (Math.PI / T) * Math.sin(Math.PI * u) / 2 : 0, al = t < T ? Math.PI / 2 * (Math.PI / T) ** 2 * Math.cos(Math.PI * u) / 2 : 0;
          const tg = cg * Math.sin(th), ti = I * al;
          rows.push({ t, th, w, al, tg, ti, tau: tg + ti, P: (tg + ti) * w, Up: cg * (1 - Math.cos(th)), K: 0.5 * I * w * w, Umax: cg, u, x: 0 });
        }
        rows.dt = dt; return rows;
      },
      chips: ['بداية', 'تسارع', 'أقصى سرعة', 'تباطؤ', 'وقوف'],
      stage: r => r.t < 0.02 ? 0 : r.u < 0.35 ? 1 : r.u < 0.65 ? 2 : r.u < 1 ? 3 : 4,
      svg: `<line x1="0" y1="200" x2="700" y2="200" class="ink"/>
<rect x="236" y="56" width="34" height="144" class="body"/><rect x="214" y="192" width="80" height="8" class="solid"/>
<g id="a-arm" transform="translate(270 85)"><rect x="-9" y="0" width="18" height="${L * PX}" rx="9" class="body"/><circle cx="0" cy="${L * PX}" r="5" class="solid"/><rect id="a-pay" x="-13" y="${L * PX - 6}" width="26" height="26" class="solid"/></g>
<circle cx="270" cy="85" r="10" class="body"/><circle cx="270" cy="85" r="3" class="solid"/>
<text x="690" y="228" class="sm" style="text-anchor:end">الزاوية تُقاس من وضع التدلي</text>${BIG}`,
      scene(r, o) {
        $$('#a-arm').setAttribute('transform', `translate(270 85) rotate(${(-r.th * 180 / Math.PI).toFixed(2)})`);
        $$('#a-pay').style.opacity = o.load ? 1 : 0;
      },
      big: r => [fmt(r.th * 180 / Math.PI), '°'],
      reads: [r => [fmt(r.t, 2), 'ثانية'], r => [fmt(r.tau, 1), 'N·m عزم الكتف الآن'], r => [fmt(r.w, 2), 'راد/ث السرعة الزاوية'], r => [fmt(r.P), 'واط قدرة الموتور']],
      E0: () => 1,
      eq: (r, o) => [
        ['العزم الآن', `τ = (m<sub>a</sub> g L/2 + m g L) sin θ + I α = <b>${fmt(r.tg, 1)}</b> + <b>${fmt(r.ti, 1)}</b> = <b>${fmt(r.tau, 1)}</b> N·m`],
        ['العلبة اللازمة', `موتور 2 N·m يحتاج نسبة تروس ≈ <b>1:${fmt(Math.max(...CONF.robot.sim(o).map(q => Math.abs(q.tau))) / 2)}</b>`, 'عشان يرفع بأقصى عزم']],
      forces: { title: 'من يتعب المفصل؟', sub: 'العزم بالنيوتن·متر', max: 90, div: 1, dec: 1, items: [['عزم الجاذبية', 'tg', true], ['عزم التسارع', 'ti', true]] },
      energy: { title: 'وين تروح الطاقة؟', div: 1, dec: 1, unit: 'جول', items: [['رفع (وضع)', 'Up'], ['حركة', 'K']], total: r => r.Umax },
      chart: (cur, other) => ({
        cur: cur.map(r => [r.t, r.tau]), other: other.map(r => [r.t, r.tau]), xmax: Math.ceil(cur[cur.length - 1].t * 2) / 2, ymax: 90, ymin: -20,
        xt: step(0, 4, 0.5), yt: step(0, 80, 20), dot: r => [r.t, r.tau],
      }),
      chartSub: 'الأفقي: الزمن بالثانية · العمودي: عزم الكتف · المنقّط: المقارنة',
      verdict: (on, off) => {
        const pk = rows => Math.max(...rows.map(q => Math.abs(q.tau))), a = pk(on), b = pk(off);
        return `<b>الجواب:</b> أعلى عزم مع الحمولة <span class="num">${fmt(a, 1)}</span> N·m وبدونها <span class="num">${fmt(b, 1)}</span> N·m، فخمسة كيلوغرامات زادت العزم <span class="num">${fmt((a / b - 1) * 100)}</span>%. وأعلى عزم يجي لما يصير الذراع أفقياً، لأن الذراع الطويل يضاعف الوزن. <b>لهذا الروبوت يحتاج علبة تروس: موتور صغير يدور سريع، والتروس تحوّله لعزم كبير.</b>`;
      },
    };
  }

  const GMs = 3.986e14;
  /* ============ تفاصيل الآلات الخمس: تسميات + قطاعات + مسوّدات ============ */
  const LB = (t, tx, ty, px, py) => `<path d="M${px} ${py}L${tx + 24} ${ty + (py > ty ? 4 : -12)}" class="lead"/><text x="${tx}" y="${ty}" class="lb">${t}</text>`;
  const ARW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" class="solid"/></marker></defs>`;
  const SK = (draw, notes, cap) => `<rect width="700" height="240" fill="#f1ecd9"/><rect width="9" height="240" fill="#d9503f"/><rect x="691" width="9" height="240" fill="#d9503f"/><path d="M350 0V240" stroke="#c9c1a3" stroke-width="2" stroke-dasharray="3 5"/>
<g filter="url(#rough)" fill="none" stroke="#2a2622" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${draw}</g>
<g font-size="19" fill="#2a2622" style="direction:rtl;text-anchor:start">${notes.map(([t, x, y, r]) => `<text x="${x}" y="${y}" transform="rotate(${r} ${x} ${y})">${t}</text>`).join('')}</g>
<text x="682" y="20" font-size="11" fill="#7d7660" text-anchor="end" style="direction:rtl">${cap}</text>
<filter id="rough"><feTurbulence baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>`;
  const addLabels = (c, labels) => { c.svg = c.svg.replace(BIG, labels + BIG); };

  /* ---- السيارة ---- */
  {
    const V0c = 120 / 3.6, RTc = 1.0, Dc = 120;
    addLabels(CONF.car, LB('المحرك والمقدمة', 210, 46, 345, 140) + LB('الكابينة', 420, 46, 470, 108) + LB('صندوق الحمولة', 560, 46, 610, 126) + LB('إطارات: الاحتكاك يوقف', 270, 234, 385, 200) + LB('فرامل الأقراص', 520, 234, 630, 200));
    CONF.car.panels = [
      { title: 'فرامل القرص من الداخل', sub: 'مقطع أمامي',
        svg: `<circle cx="105" cy="85" r="60" class="body"/><circle id="pc-heat" cx="105" cy="85" r="60" class="heat"/><circle cx="105" cy="85" r="24" class="body"/><circle cx="105" cy="85" r="6" class="solid"/>${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<circle cx="${(105 + 42 * Math.cos(a)).toFixed(1)}" cy="${(85 + 42 * Math.sin(a)).toFixed(1)}" r="5" class="body"/>`; }).join('')}<path d="M150 40Q198 85 150 130" class="cal"/><rect x="143" y="62" width="9" height="46" class="solid"/><text x="168" y="30" class="lb">فك الفرملة</text><text x="12" y="20" class="lb">قرص</text><text x="12" y="164" class="lb">ثقوب تبريد</text>`,
        foot: r => { const q = r.Eb * 0.7 / 2; return `حرارة كل قرص أمامي <b class="num">${fmt(q / 1e6, 2)}</b> ميغاجول، وترتفع نحو <bdi dir="ltr" class="num"><b>+${fmt(q / 3000)} °C</b></bdi> <small>(تقدير: قرص 6 كجم)</small>`; },
        upd: r => { $$('#pc-heat').style.opacity = (0.7 * Math.min(1, r.Eb * 0.35 / 3000 / 700)).toFixed(2); } },
      { title: 'الإطار والطريق', sub: 'سطح الاحتكاك',
        svg: `${ARW('m1')}<line x1="20" y1="124" x2="285" y2="124" class="ink"/><circle cx="130" cy="84" r="40" class="body"/><circle cx="130" cy="84" r="22" class="body"/><path d="M114 123H146" class="patch"/><line x1="130" y1="22" x2="130" y2="46" class="vec" marker-end="url(#m1)"/><line id="pc-fr" x1="120" y1="142" x2="120" y2="142" class="vec" marker-end="url(#m1)"/><text x="140" y="30" class="lb">حمل الإطار</text><text x="20" y="162" class="lb">قوة الاحتكاك من الطريق</text>`,
        foot: (r, o) => `حمل كل إطار <b class="num">${fmt(r.m * G / 4 / 1e3, 1)}</b> كن × μ <b class="num">${o.mu}</b> = <b class="num">${fmt(r.Fb / 4 / 1e3, 1)}</b> كن`,
        upd: r => { const el = $$('#pc-fr'); el.setAttribute('x2', 120 + r.Fb / 4 / 6000 * 120); el.style.opacity = r.Fb > 0 ? 1 : 0; } },
      { title: 'وين راحت المسافة؟', sub: 'رد فعلك ثم فرملتك',
        svg: `<line x1="20" y1="90" x2="285" y2="90" class="ink"/><rect id="pt-a" x="20" y="72" width="10" height="18" class="body"/><rect id="pt-b" x="30" y="72" width="10" height="18" class="solid"/><line id="pt-o" x1="200" y1="46" x2="200" y2="116" class="vl2"/><circle id="pt-d" cx="20" cy="90" r="7" class="dotp"/><text id="pt-ol" x="130" y="40" class="lb">العائق 120 م</text><text x="20" y="140" class="lb">فاضي: رد الفعل · مظلّل: الفرملة</text>`,
        foot: (r, o) => { const rr = V0c * RTc, bd = V0c * V0c / (2 * o.mu * G); return `رد الفعل <b class="num">${fmt(rr)}</b> م + الفرملة <b class="num">${fmt(bd)}</b> م = <b class="num">${fmt(rr + bd)}</b> م <small>(بدون سحب الهواء)</small>`; },
        upd: (r, o) => { const rr = V0c * RTc, bd = V0c * V0c / (2 * o.mu * G), sc = 262 / Math.max(160, rr + bd + 10); $$('#pt-a').setAttribute('width', rr * sc); $$('#pt-b').setAttribute('x', 20 + rr * sc); $$('#pt-b').setAttribute('width', bd * sc); const ox = 20 + Dc * sc; $$('#pt-o').setAttribute('x1', ox); $$('#pt-o').setAttribute('x2', ox); $$('#pt-ol').setAttribute('x', Math.min(ox - 20, 200)); $$('#pt-d').setAttribute('cx', 20 + Math.min(r.x, 400) * sc); } },
    ];
    CONF.car.sketch = SK(`<path d="M24 196Q120 192 340 195"/><path d="M60 170V150Q60 140 75 138L105 134L130 106H215L240 134H262V124H330V170Z"/><path d="M64 172H326"/><circle cx="100" cy="178" r="15"/><circle cx="290" cy="178" r="15"/><path d="M52 92L20 92M28 86L20 92L28 98"/><path d="M14 160h24v34h-24z M14 170L38 170 M14 180L38 180"/><circle cx="440" cy="106" r="42"/><circle cx="440" cy="106" r="20"/><path d="M380 150H500"/><path d="M440 150L405 150M412 144L405 150L412 156"/><path d="M540 222V120M540 222H682"/><path d="M546 126Q580 196 676 214"/><ellipse cx="620" cy="190" rx="40" ry="14"/>`,
      [['١٢٠ كم/س!', 30, 50, -3], ['عائق ١٢٠ م ؟', 70, 226, 2], ['مبلل ولا جاف؟', 372, 40, 2], ['الحمولة تغيّر؟', 520, 100, -3], ['رد فعل ثانية', 372, 226, -2]], 'مسوّدة الهيثم · الفرملة');
  }

  /* ---- القطار ---- */
  {
    addLabels(CONF.train, LB('أنف انسيابي', 130, 50, 90, 122) + LB('ذراع التيار', 420, 50, 450, 82) + LB('16 عربة نحو 400 م', 540, 50, 600, 106) + LB('بوغي: عجلات وأقراص', 150, 234, 190, 199));
    CONF.train.panels = [
      { title: 'فرامل المحور من الداخل', sub: 'قطاع',
        svg: `<line x1="14" y1="90" x2="288" y2="90" class="ink"/><rect x="40" y="32" width="12" height="116" class="body"/><rect x="248" y="32" width="12" height="116" class="body"/><g id="pt-disc"><rect x="112" y="48" width="8" height="84" class="rot"/><rect x="180" y="48" width="8" height="84" class="rot"/></g>${[100, 122, 168, 190].map(x => `<rect x="${x}" y="68" width="8" height="44" class="solid"/>`).join('')}<text x="30" y="24" class="lb">عجلة</text><text x="104" y="160" class="lb">قرصان وفكّان على كل محور</text><text x="224" y="24" class="lb">عجلة</text>`,
        foot: r => { const q = r.Ef / 128; return `حرارة كل قرص <b class="num">${fmt(q / 1e6, 1)}</b> ميغاجول، وترتفع نحو <bdi dir="ltr" class="num"><b>+${fmt(q / 30000)} °C</b></bdi> <small>(تقدير: 64 محوراً × قرصين، 60 كجم للقرص)</small>`; },
        upd: r => { const q = Math.min(1, r.Ef / 128 / 30000 / 700); root.querySelectorAll('#pt-disc .rot').forEach(e => { e.style.opacity = 0.25 + 0.75 * q; }); } },
      { title: 'الفرملة الكهربائية', sub: 'الموتور يصير مولّداً',
        svg: `${ARW('m2')}<line x1="14" y1="24" x2="288" y2="24" class="ink"/><line id="pt-reg" x1="150" y1="76" x2="150" y2="34" class="vec" marker-end="url(#m2)"/><rect x="108" y="76" width="84" height="46" class="body"/><text x="114" y="104" class="lb">موتور = مولّد</text><circle cx="52" cy="128" r="24" class="body"/><line x1="76" y1="110" x2="108" y2="100" class="ink"/><line x1="14" y1="152" x2="288" y2="152" class="ink"/><text x="170" y="48" class="lb">كهرباء ترجع للشبكة</text>`,
        foot: r => `قدرة تُعاد للشبكة <b class="num">${fmt(r.Fr * r.v / 1e6, 1)}</b> ميغاواط بدل ما تضيع حرارة`,
        upd: r => { const el = $$('#pt-reg'); el.style.strokeWidth = 2 + r.Fr / 100e3 * 2; el.style.opacity = r.Fr > 1000 ? 1 : 0; } },
      { title: 'سحب الهواء', sub: 'يتضاعف أربع مرات مع السرعة',
        svg: `${ARW('m3')}<path d="M22 85Q60 46 130 52L200 52L200 118L130 118Q60 124 22 85Z" class="body"/><path d="M10 40Q70 26 150 30H210M10 130Q70 146 150 140H210M6 85H20" class="air-line"/><line id="pt-dr" x1="206" y1="85" x2="206" y2="85" class="vec" marker-end="url(#m3)"/><text x="30" y="164" class="lb">كل ما زادت السرعة زاد السحب</text>`,
        foot: r => `سحب الهواء <b class="num">${fmt(r.Fd / 1e3)}</b> كن · لو نزلت السرعة للنصف يصير الربع`,
        upd: r => { $$('#pt-dr').setAttribute('x2', 206 + r.Fd / 45e3 * 78); } },
    ];
    CONF.train.sketch = SK(`<path d="M24 196H338"/><path d="M26 170C26 142 56 124 96 122H334V170Z"/><path d="M96 142H326" stroke-dasharray="2 8"/><path d="M180 122V170M260 122V170"/><path d="M230 122L246 98H276L292 122"/>${[60, 110, 200, 240, 296].map(x => `<circle cx="${x}" cy="180" r="9"/>`).join('')}<path d="M62 96L22 96M30 90L22 96L30 102"/><circle cx="440" cy="110" r="44"/><circle cx="440" cy="110" r="14"/><path d="M440 66V154M396 110H484"/><rect x="494" y="70" width="14" height="80"/><path d="M540 222V120M540 222H682"/><path d="M546 126Q600 160 678 216"/><ellipse cx="600" cy="196" rx="44" ry="14"/>`,
      [['٣٠٠ كم/س!', 30, 52, -3], ['يقف في كم كيلو؟', 40, 226, 2], ['كهرباء ترجع؟', 372, 40, 2], ['أقراص حامية', 540, 100, -3]], 'مسوّدة الهيثم · الطوارئ');
  }

  /* ---- السفينة ---- */
  {
    addLabels(CONF.ship, LB('برج القيادة', 440, 60, 548, 96) + LB('حاويات (نحو 24 ألف)', 180, 56, 260, 112) + LB('الهيكل 400 م', 90, 234, 200, 206) + LB('المروحة', 590, 234, 640, 204));
    CONF.ship.panels = [
      { title: 'المروحة وعكس الدفع', sub: 'قطاع',
        svg: `${ARW('m4')}<rect x="12" y="58" width="72" height="52" class="body"/><text x="22" y="90" class="lb">المحرك</text><line x1="84" y1="84" x2="180" y2="84" class="ink" style="stroke-width:6"/><g id="ps-prop" transform="translate(190 84)">${[0, 120, 240].map(a => `<g transform="rotate(${a})"><ellipse cx="0" cy="-24" rx="7" ry="24" class="solid"/></g>`).join('')}<circle r="9" class="body"/></g><line id="ps-th" x1="260" y1="84" x2="260" y2="84" class="vec" marker-end="url(#m4)"/><text x="150" y="140" class="lb">يدفع الماء للأمام فتتراجع السفينة</text>`,
        foot: r => `دفع للخلف <b class="num">${fmt(r.Fa / 1e6, 2)}</b> ميغانيوتن <small>(أقصى 1.3)</small>`,
        upd: r => { $$('#ps-prop').setAttribute('transform', `translate(190 84) rotate(${r.Fa > 0 ? -(r.t * 160) % 360 : (r.t * 60) % 360})`); const el = $$('#ps-th'); el.setAttribute('x2', 260 - r.Fa / 1.3e6 * 70); el.style.opacity = r.Fa > 1000 ? 1 : 0; } },
      { title: 'مقاومة الماء', sub: 'تتضاعف أربع مرات مع السرعة',
        svg: `${ARW('m5')}<path d="M30 70H230L212 112H52Q36 112 30 70Z" class="body"/><path d="M10 106H290" class="ink"/><path d="M10 120q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0" class="air-line"/><line id="ps-rs" x1="236" y1="56" x2="236" y2="56" class="vec" marker-end="url(#m5)"/><text x="20" y="152" class="lb">الماء يحتك بالهيكل ويبطّئه</text>`,
        foot: r => `مقاومة الماء <b class="num">${fmt(r.Fh / 1e6, 2)}</b> ميغانيوتن`,
        upd: r => { $$('#ps-rs').setAttribute('x2', 236 + r.Fh / 4e6 * 48); } },
      { title: 'كم طول سفينة قطعت؟', sub: 'مقياس المسافة',
        svg: `<rect x="20" y="68" width="260" height="26" class="body"/><rect id="pl-f" x="20" y="68" width="0" height="26" class="solid"/>${Array.from({ length: 11 }, (_, i) => `<line x1="${20 + i * 26}" y1="100" x2="${20 + i * 26}" y2="108" class="ink"/>`).join('')}<text x="14" y="126" class="lb">0</text><text id="pl-e" x="210" y="126" class="lb"></text><text x="20" y="156" class="lb">كل طول = 400 م (طول السفينة)</text>`,
        foot: r => `قطعت <b class="num">${fmt(r.x / 400)}</b> طول سفينة`,
        upd: (r, o, rows) => { const e = rows[rows.length - 1].x; $$('#pl-f').setAttribute('width', 260 * clamp(r.x / e, 0, 1)); $$('#pl-e').textContent = `${fmt(e / 400)} طول`; } },
    ];
    CONF.ship.sketch = SK(`<path d="M24 200q15 -8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0"/><path d="M40 162H318L294 198H70Q48 198 40 162Z"/>${[0, 1].map(r => Array.from({ length: 8 }, (_, c) => `<rect x="${80 + c * 26}" y="${146 - r * 16}" width="24" height="14"/>`).join('')).join('')}<rect x="270" y="110" width="36" height="52"/><path d="M52 118L22 118M30 112L22 118L30 124"/><circle cx="450" cy="110" r="9"/><ellipse cx="450" cy="84" rx="7" ry="22"/><ellipse cx="474" cy="122" rx="7" ry="22" transform="rotate(-60 474 122)"/><ellipse cx="426" cy="122" rx="7" ry="22" transform="rotate(60 426 122)"/><path d="M500 110L560 110M552 104L560 110L552 116"/><path d="M540 222V150M540 222H682"/><path d="M546 156Q570 214 678 218"/>`,
      [['٣٠٠ ألف طن!', 30, 56, -3], ['تقف في كم؟ ٧ كم؟', 50, 228, 2], ['عكس المحرك بعد ٩٠ ث', 372, 40, 2], ['المروحة تدفع للخلف', 372, 226, -2]], 'مسوّدة الهيثم · الإيقاف');
  }

  /* ---- القمر الصناعي ---- */
  {
    addLabels(CONF.satellite, LB('الأرض', 288, 178, 340, 138) + '<text x="358" y="80" class="lb">منخفض</text><text x="358" y="46" class="lb">GPS</text><text x="358" y="12" class="lb">ثابت</text>');
    CONF.satellite.panels = [
      { title: 'يسقط ولا يقرّب', sub: 'تقريب مبالغ فيه',
        svg: `${ARW('m6')}<path d="M24 50Q150 50 276 118" class="ink" fill="none"/><path d="M24 96Q150 96 276 164" class="air-line" style="stroke-width:3"/><path d="M24 50H150" class="air-line"/><circle cx="24" cy="50" r="6" class="solid"/><text x="150" y="36" class="lb">مسار القمر</text><text x="130" y="150" class="lb">سطح الأرض ينحني بنفس الشكل</text>`,
        foot: r => { const f = r.g / 2, d = r.v * r.v / (2 * r.r); return `كل ثانية: يتقدم <b class="num">${fmt(r.v / 1000, 1)}</b> كم، ويسقط <b class="num">${fmt(f, 2)}</b> م، والأرض تنحني <b class="num">${fmt(d, 2)}</b> م`; } },
      { title: 'الأقرب أسرع', sub: 'السرعة بحسب المدار',
        svg: `${[400, 20200, 35786].map((h, i) => { const v = Math.sqrt(GMs / (6.371e6 + h * 1e3)) / 1000; return `<rect id="sb-${h}" x="20" y="${28 + i * 40}" width="${(v / 7.7 * 190).toFixed(1)}" height="22" class="sb"/><text x="${24 + v / 7.7 * 190}" y="${44 + i * 40}" class="lb">${fmt(v, 2)} km/s</text><text x="20" y="${24 + i * 40}" class="lb">${['400 كم', '20,200 كم', '35,786 كم'][i]}</text>`; }).join('')}`,
        foot: r => `عند <b class="num">${fmt(r.h / 1000)}</b> كم: <b class="num">${fmt(r.v / 1000, 2)}</b> كم/ث، وزمن الدورة <b class="num">${fmt(r.T / 3600, 1)}</b> ساعة`,
        upd: (r, o) => { [400, 20200, 35786].forEach(h => $$('#sb-' + h).classList.toggle('on', h === o.orb)); } },
      { title: 'الأرض والقمر يدوران', sub: 'من فوق القطب',
        svg: `<circle cx="150" cy="85" r="60" class="orb"/><circle cx="150" cy="85" r="16" class="body"/><line id="pe-e" x1="150" y1="85" x2="166" y2="85" class="ink"/><circle id="pe-s" cx="210" cy="85" r="6" class="solid"/><text x="20" y="160" class="lb">الخط = نقطة على الأرض · النقطة = القمر</text>`,
        foot: r => `دورة الأرض <b class="num">23.9</b> ساعة · دورة القمر <b class="num">${fmt(r.T / 3600, 1)}</b> ساعة${Math.abs(r.T - 86164) < 600 ? ' <b>= نفسها، فيبدو واقفاً</b>' : ''}`,
        upd: r => { const e = 2 * Math.PI * r.t / 86164, s = r.ph; $$('#pe-e').setAttribute('x2', 150 + 16 * Math.cos(-e)); $$('#pe-e').setAttribute('y2', 85 + 16 * Math.sin(-e)); $$('#pe-s').setAttribute('cx', 150 + 60 * Math.cos(-s)); $$('#pe-s').setAttribute('cy', 85 + 60 * Math.sin(-s)); } },
    ];
    CONF.satellite.sketch = SK(`<circle cx="180" cy="320" r="190"/><path d="M180 130L162 142H198Z"/><path d="M184 132Q250 124 270 170"/><path d="M184 132Q310 112 338 214"/><path d="M184 132Q344 112 344 240" stroke-dasharray="4 5"/><circle cx="180" cy="320" r="204" stroke-dasharray="3 7"/><circle cx="520" cy="130" r="30"/><circle cx="520" cy="130" r="62" stroke-dasharray="3 5"/><circle cx="520" cy="130" r="96" stroke-dasharray="3 5"/><rect x="574" y="124" width="12" height="8"/><path d="M580 122V96M574 100L580 94L586 100"/><path d="M580 134V162M574 158L580 164L586 158"/>`,
      [['مدفع نيوتن ؟', 30, 44, -3], ['يسقط .. وما يوصل!', 372, 36, 2], ['٣٫٠٧ كم/ث', 560, 214, -2], ['٢٤ ساعة = الأرض', 372, 226, -3]], 'مسوّدة الهيثم · المدار');
  }

  /* ---- الروبوت ---- */
  {
    addLabels(CONF.robot, LB('مفصل الكتف: موتور وعلبة تروس', 290, 36, 272, 78) + LB('الحمولة', 470, 66, 420, 92) + LB('القاعدة', 120, 230, 225, 198));
    CONF.robot.panels = [
      { title: 'علبة التروس', sub: 'موتور سريع، ذراع قوي',
        svg: `<rect x="10" y="62" width="40" height="46" class="body"/><text x="12" y="90" class="lb">موتور</text><g id="pg-s" transform="translate(88 85)"><circle r="20" class="teeth"/><circle r="10" class="body"/></g><g id="pg-b" transform="translate(200 85)"><circle r="56" class="teeth"/><circle r="30" class="body"/><line x1="0" y1="0" x2="0" y2="-52" class="ink"/></g><line x1="50" y1="85" x2="68" y2="85" class="ink"/><text x="170" y="164" class="lb">الذراع</text>`,
        foot: (r, o, rows) => { const pk = Math.max(...rows.map(q => Math.abs(q.tau))), ratio = Math.max(1, pk / 2), arm = r.w * 60 / (2 * Math.PI); return `الذراع <b class="num">${fmt(arm, 1)}</b> دورة/د، والموتور <b class="num">${fmt(arm * ratio)}</b> دورة/د <small>(نسبة 1:${fmt(ratio)})</small>`; },
        upd: (r, o, rows) => { const ratio = Math.max(1, Math.max(...rows.map(q => Math.abs(q.tau))) / 2), a = r.th * 180 / Math.PI; $$('#pg-b').setAttribute('transform', `translate(200 85) rotate(${-a.toFixed(1)})`); $$('#pg-s').setAttribute('transform', `translate(88 85) rotate(${((a * ratio) % 360).toFixed(1)})`); } },
      { title: 'ليش الأفقي أصعب؟', sub: 'ذراع العزم',
        svg: `${ARW('m7')}<rect x="60" y="14" width="40" height="22" class="body"/><line id="pa-arm" x1="80" y1="30" x2="80" y2="140" class="arm"/><circle cx="80" cy="30" r="7" class="solid"/><line id="pa-lev" x1="80" y1="140" x2="80" y2="140" class="vl2"/><line id="pa-w" x1="80" y1="140" x2="80" y2="166" class="vec" marker-end="url(#m7)"/><text x="170" y="60" class="lb">كل ما ابتعد الوزن أفقياً</text><text x="170" y="80" class="lb">كبر العزم</text>`,
        foot: r => `عزم الجاذبية <b class="num">${fmt(r.tg, 1)}</b> N·m، يكبر مع جيب الزاوية`,
        upd: r => { const x = 80 + 110 * Math.sin(r.th), y = 30 + 110 * Math.cos(r.th); const a = $$('#pa-arm'); a.setAttribute('x2', x); a.setAttribute('y2', y); const l = $$('#pa-lev'); l.setAttribute('x1', 80); l.setAttribute('y1', y); l.setAttribute('x2', x); l.setAttribute('y2', y); const w = $$('#pa-w'); w.setAttribute('x1', x); w.setAttribute('y1', y); w.setAttribute('x2', x); w.setAttribute('y2', Math.min(y + 26, 168)); } },
      { title: 'قدرة الموتور', sub: 'العزم × السرعة الزاوية',
        svg: `<rect x="20" y="62" width="260" height="26" class="body"/><rect id="pw-f" x="20" y="62" width="0" height="26" class="solid"/><text x="20" y="114" class="lb">0</text><text x="20" y="150" class="lb">القدرة تصل ذروتها في منتصف الحركة</text>`,
        foot: (r, o, rows) => { const mx = Math.max(...rows.map(q => Math.abs(q.P))); return `القدرة <b class="num">${fmt(Math.abs(r.P))}</b> واط · الذروة <b class="num">${fmt(mx)}</b> واط`; },
        upd: (r, o, rows) => { const mx = Math.max(...rows.map(q => Math.abs(q.P))) || 1; $$('#pw-f').setAttribute('width', 260 * clamp(Math.abs(r.P) / mx, 0, 1)); } },
    ];
    CONF.robot.sketch = SK(`<rect x="52" y="80" width="26" height="120"/><circle cx="78" cy="92" r="8"/><path d="M78 92V190"/><path d="M78 92L190 92" stroke-dasharray="3 6"/><path d="M82 190Q170 190 186 100M178 104L186 98L192 106"/><rect x="66" y="188" width="24" height="24"/><rect x="178" y="82" width="24" height="24"/><circle cx="450" cy="110" r="44" stroke-dasharray="5 4"/><circle cx="450" cy="110" r="30"/><circle cx="540" cy="110" r="18" stroke-dasharray="4 4"/><circle cx="540" cy="110" r="9"/><path d="M590 110H650M642 104L650 110L642 116"/>`,
      [['العزم ؟؟', 210, 56, -3], ['أطول = أصعب', 150, 226, 2], ['علبة تروس', 372, 40, 2], ['τ = m g L', 540, 196, -3]], 'مسوّدة الهيثم · الذراع');
  }

  const id = root.dataset.ask, C = CONF[id];
  if (!C) return;
  const tk = C.toggle.key, sk = C.seg.key;
  const state = { opt: { [tk]: C.toggle.def, [sk]: C.seg.def }, t: 0, playing: false };

  root.insertAdjacentHTML('beforeend', `
<div class="ask-ctl">
  <button class="btn" id="a-play" type="button">▶ شغّل</button>
  <label class="ask-sw"><input type="checkbox" id="a-tg" ${C.toggle.def ? 'checked' : ''}><span>${C.toggle.label}</span></label>
  <div class="ask-seg" role="group" aria-label="${C.seg.label}"><b>${C.seg.label}</b>${C.seg.opts.map(([n, v]) => `<button type="button" data-v="${v}" aria-pressed="${v === C.seg.def}">${n}</button>`).join('')}</div>
</div>
<ol class="ask-chips" id="a-chips">${C.chips.map((n, i) => `<li><span class="num">${i + 1}</span> ${n}</li>`).join('')}</ol>
<div class="ask-top">
  <div class="ask-stage"><svg viewBox="0 0 700 240" role="img" aria-label="مشهد متحرك للسؤال">${C.svg}</svg>${C.sketch ? `<div class="ask-sketch" id="a-sketch" aria-hidden="true"><svg viewBox="0 0 700 240">${C.sketch}</svg></div><button class="ask-peek" id="a-peek" type="button" aria-pressed="false">✎ المسوّدة</button>` : ''}</div>
  <div class="ask-read">${C.reads.map((_, i) => `<div><span class="num" id="a-r${i}">0</span><small id="a-l${i}"></small></div>`).join('')}</div>
</div>
<input type="range" id="a-range" class="ask-range" min="0" max="1" step="0.01" value="0" aria-label="الزمن">
<div id="a-eqs"></div>
${C.panels ? `<div class="ask-panels">${C.panels.map((p, i) => `<div class="ask-card ask-panel"><h3>${p.title} <small>${p.sub || ''}</small></h3><svg viewBox="0 0 300 170" role="img" aria-label="${p.title}">${p.svg}</svg><p class="foot" id="a-pf${i}"></p></div>`).join('')}</div>` : ''}
<div class="ask-cols">
  <div class="ask-card"><h3>${C.forces.title} <small>${C.forces.sub}</small></h3><div id="a-forces"></div></div>
  <div class="ask-card"><h3>${C.energy.title} <small id="a-esub"></small></h3><div id="a-energy"></div></div>
</div>
<div class="ask-card"><h3>المنحنى <small>${C.chartSub}</small></h3><svg id="a-chart" viewBox="0 0 600 240" role="img" aria-label="منحنى"></svg></div>
<p class="ask-verdict" id="a-verdict" aria-live="polite"></p>`);

  let on, off, cur, other, tEnd, cd;
  const bar = (label, val, max, text, i) => `<div class="ask-bar b${i + 1}"><span>${label}</span><i><u style="width:${clamp(val / max * 100, 0, 100).toFixed(1)}%"></u></i><b class="num">${text}</b></div>`;

  function build() {
    const o = state.opt;
    on = C.sim({ ...o, [tk]: true }); off = C.sim({ ...o, [tk]: false });
    cur = o[tk] ? on : off; other = o[tk] ? off : on;
    tEnd = cur[cur.length - 1].t;
    $$('#a-range').max = tEnd; $$('#a-range').step = cur.dt;
    state.t = Math.min(state.t, tEnd);
    $$('#a-verdict').innerHTML = C.verdict(on, off, o);
    drawChart();
  }

  function drawChart() {
    cd = C.chart(cur, other, state.opt);
    const W = 600, H = 240, L = 46, B = 30, T = 12, R = 14, ymin = cd.ymin || 0;
    const X = x => L + x / cd.xmax * (W - L - R), Y = y => H - B - (y - ymin) / (cd.ymax - ymin) * (H - B - T);
    let g = '';
    cd.yt.forEach(([v, l]) => g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${L - 6}" y="${Y(v) + 4}" class="ax" text-anchor="end">${l}</text>`);
    cd.xt.filter(([v]) => v <= cd.xmax).forEach(([v, l]) => g += `<text x="${X(v)}" y="${H - 10}" class="ax" text-anchor="middle">${l}</text>`);
    if (ymin < 0) g += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" class="gr z"/>`;
    if (cd.vline) g += `<line x1="${X(cd.vline)}" x2="${X(cd.vline)}" y1="${T}" y2="${H - B}" class="vl"/>`;
    const path = pts => 'M' + pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L');
    if (cd.other) g += `<path d="${path(cd.other)}" class="cv dash"/>`;
    g += `<path d="${path(cd.cur)}" class="cv"/><circle id="a-dot" r="6" class="dot"/>`;
    $$('#a-chart').innerHTML = g;
    cd.X = X; cd.Y = Y;
  }

  function render() {
    const o = state.opt, i = clamp(Math.round(state.t / cur.dt), 0, cur.length - 1), r = cur[i];
    $$('#a-range').value = state.t;
    const [bn, bu] = C.big(r); $$('#a-speed').textContent = bn; $$('#a-unit').textContent = bu;
    C.reads.forEach((f, k) => { const [n, l] = f(r); $$('#a-r' + k).textContent = n; $$('#a-l' + k).textContent = l; });
    C.scene(r, o);
    const st = C.stage(r, o);
    root.querySelectorAll('#a-chips li').forEach((li, k) => {
      li.classList.toggle('on', k === st); li.classList.toggle('past', k < st);
      li.classList.toggle('skip', !!(C.skip && C.skip(o, k)));
    });
    $$('#a-eqs').innerHTML = C.eq(r, o).map(([l, m, n]) => `<p class="ask-eq"><span>${l}</span><bdi dir="ltr">${m}</bdi>${n ? `<span>${n}</span>` : ''}</p>`).join('');
    const F = C.forces;
    $$('#a-forces').innerHTML = F.items.map(([l, k, abs], j) => { const v = abs ? Math.abs(r[k]) : r[k]; return bar(l, v, F.max, fmt(v / F.div, F.dec), j); }).join('');
    const E = C.energy;
    if (E.static) {
      const it = E.static(o), tot = it.reduce((s, q) => s + q[1], 0);
      $$('#a-esub').textContent = `الإجمالي ${fmt(tot, 1)} ${E.unit}`;
      $$('#a-energy').innerHTML = it.map(([l, v], j) => bar(l, v, tot, `${fmt(v, 1)} · ${fmt(v / tot * 100)}%`, j)).join('');
    } else {
      const tot = E.total ? E.total(r) : C.E0(o);
      $$('#a-esub').textContent = `من ${fmt(tot / E.div, E.dec)} ${E.unit}`;
      let h = E.items.map(([l, k], j) => bar(l, r[k], tot, `${fmt(r[k] / E.div, E.dec)} · ${fmt(r[k] / tot * 100)}%`, j)).join('');
      if (E.left) { const lv = E.left[1](r, o); h += bar(E.left[0], lv, tot, `${fmt(lv / E.div, E.dec)} · ${fmt(lv / tot * 100)}%`, E.items.length); }
      $$('#a-energy').innerHTML = h;
    }
    if (C.panels) C.panels.forEach((q, k) => { q.upd && q.upd(r, o, cur); $$('#a-pf' + k).innerHTML = q.foot(r, o, cur); });
    const dot = $$('#a-dot'), p = cd.dot(r);
    if (dot) { dot.setAttribute('cx', cd.X(p[0])); dot.setAttribute('cy', cd.Y(p[1])); }
  }

  let last = 0;
  const play = $$('#a-play');
  function stop() { state.playing = false; play.textContent = '▶ شغّل'; }
  function tick(now) {
    if (!state.playing) return;
    state.t = Math.min(tEnd, state.t + (now - last) / 1000 * (tEnd / 14));
    last = now; render();
    if (state.t >= tEnd) return stop();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (state.playing) return stop();
    if (state.t >= tEnd - cur.dt) state.t = 0;
    state.playing = true; play.textContent = '❚❚ إيقاف'; last = performance.now(); requestAnimationFrame(tick);
  });
  $$('#a-range').addEventListener('input', e => { stop(); state.t = +e.target.value; render(); });
  $$('#a-tg').addEventListener('change', e => { state.opt[tk] = e.target.checked; build(); render(); });
  root.querySelectorAll('.ask-seg button').forEach(b => b.addEventListener('click', () => {
    state.opt[sk] = +b.dataset.v;
    root.querySelectorAll('.ask-seg button').forEach(q => q.setAttribute('aria-pressed', q === b));
    state.t = 0; build(); render();
  }));

  const skEl = $$('#a-sketch');
  if (skEl) {
    state.peek = false;
    const upd = () => {
      const q = $$('.ask-stage').getBoundingClientRect(), p = clamp((innerHeight * 0.9 - q.top) / (innerHeight * 0.5), 0, 1);
      skEl.style.opacity = state.peek ? 1 : 1 - p;
      skEl.style.visibility = skEl.style.opacity === '0' ? 'hidden' : 'visible';
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
    $$('#a-peek').addEventListener('click', e => { state.peek = !state.peek; e.currentTarget.setAttribute('aria-pressed', state.peek); upd(); });
    upd();
  }
  build();
  state.t = id === 'plane' ? Math.min(tEnd, 9) : id === 'satellite' ? 0 : tEnd * 0.4;
  render();
})();
