(() => {
  const data = JSON.parse(document.getElementById('cars').textContent);
  const $ = s => document.querySelector(s);
  const M = 82; // بكسل لكل متر، نفسه لكل الرسمات
  const R = { sedan: .32, suv: .4, pickup: .38, single: .36, tractor: .52, truck: .42 };
  const H = { sedan: 1.46, suv: 1.92, pickup: 1.83, single: 1.65, tractor: 3.3, truck: 2.4 };

  function draw(c) {
    const L = c.len * M, wb = c.wb * M, h = (c.h || H[c.type]) * M, r = R[c.type] * M, G = 330;
    const x0 = (600 - L) / 2, fx = x0 + (c.len - c.wb) * M * (c.type === 'tractor' || c.type === 'truck' ? .55 : .43), rx = fx + wb;
    const X = k => x0 + L * k, Y = k => G - h * k, low = G - r * .85;
    const P = pts => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
    let body, glass, extra = '';
    if (c.type === 'sedan') {
      body = P([[x0, low], [x0, Y(.5)], [X(.04), Y(.58)], [X(.27), Y(.66)], [X(.42), Y(1)], [X(.66), Y(1)], [X(.84), Y(.7)], [X(.98), Y(.66)], [X(1), Y(.5)], [X(1), low]]);
      glass = P([[X(.31), Y(.69)], [X(.43), Y(.94)], [X(.65), Y(.94)], [X(.78), Y(.69)]]);
      extra = `<line x1="${X(.54)}" y1="${Y(.94)}" x2="${X(.54)}" y2="${low}" class="thin"/>`;
    } else if (c.type === 'suv') {
      body = P([[x0, low], [x0, Y(.55)], [X(.03), Y(.62)], [X(.25), Y(.66)], [X(.35), Y(1)], [X(.96), Y(1)], [X(1), Y(.62)], [X(1), low]]);
      glass = P([[X(.29), Y(.68)], [X(.37), Y(.94)], [X(.92), Y(.94)], [X(.95), Y(.68)]]);
      extra = [.53, .72].map(k => `<line x1="${X(k)}" y1="${Y(.94)}" x2="${X(k)}" y2="${low}" class="thin"/>`).join('');
    } else if (c.type === 'pickup' || c.type === 'single') {
      const e = c.type === 'single' ? .54 : .63;
      body = P([[x0, low], [x0, Y(.52)], [X(.03), Y(.58)], [X(.22), Y(.63)], [X(.31), Y(1)], [X(e), Y(1)], [X(e), Y(.63)], [X(1), Y(.63)], [X(1), low]]);
      glass = P([[X(.25), Y(.66)], [X(.33), Y(.93)], [X(e - .03), Y(.93)], [X(e - .03), Y(.66)]]);
      extra = c.type === 'single' ? '' : `<line x1="${X(.45)}" y1="${Y(.93)}" x2="${X(.45)}" y2="${low}" class="thin"/>`;
    } else {
      const cab = x0 + (c.type === 'tractor' ? 2.3 : 1.8) * M, deck = G - r * 2.2;
      body = P([[x0, low], [x0, Y(.72)], [x0 + 14, Y(1)], [cab, Y(1)], [cab, low]]);
      glass = P([[x0 + 7, Y(.66)], [x0 + 18, Y(.92)], [cab - 40, Y(.92)], [cab - 40, Y(.66)]]);
      extra = `<path d="M${cab} ${deck}H${X(1)}V${deck + 12}H${cab}Z" class="solid"/>` + (c.type === 'tractor'
        ? `<path d="M${rx - 36} ${deck}l12 -12h40l12 12" class="none"/>`
        : `<rect x="${cab + 8}" y="${Y(1.12)}" width="${X(1) - cab - 8}" height="${deck - Y(1.12)}"/>`);
    }
    const wheel = x => `<g class="spin"><circle cx="${x}" cy="${G - r}" r="${r}"/><circle cx="${x}" cy="${G - r}" r="${r * .55}" class="none thin"/>` +
      [0, 1, 2].map(i => { const a = i * Math.PI / 3, dx = r * .55 * Math.cos(a), dy = r * .55 * Math.sin(a); return `<line x1="${x - dx}" y1="${G - r - dy}" x2="${x + dx}" y2="${G - r + dy}"/>`; }).join('') + '</g>';
    const dim = (a, b, y, label) => `<path d="M${a} ${y - 6}V${y + 6}M${a} ${y}H${b}M${b} ${y - 6}V${y + 6}" class="dim"/><text x="${(a + b) / 2}" y="${y - 6}" text-anchor="middle" class="dimt">${label}</text>`;
    return `<svg class="draw" viewBox="0 0 600 420" role="img" aria-label="رسم تخطيطي: ${c.brand} ${c.model}"><path d="${body}"/><path d="${glass}" class="none"/>${extra}${wheel(fx)}${wheel(rx)}<line x1="10" y1="${G}" x2="590" y2="${G}" class="thin"/>${dim(fx, rx, G + 30, c.wb + ' م')}${dim(x0, X(1), G + 68, c.len + ' م')}</svg>`;
  }

  const brands = [...new Set(data.map(c => c.brand))];
  const sides = ['a', 'b'].map((k, n) => {
    const brand = $(`#brand-${k}`), model = $(`#model-${k}`);
    brand.innerHTML = brands.map(b => `<option>${b}</option>`).join('');
    const fill = () => model.innerHTML = data.map((c, i) => c.brand === brand.value ? `<option value="${i}">${c.model} · ${c.year}</option>` : '').join('');
    const set = i => { brand.value = data[i].brand; fill(); model.value = i; };
    brand.addEventListener('change', () => { fill(); render(); });
    model.addEventListener('change', () => render());
    return { k, set, get: () => +model.value };
  });

  function render() {
    const [a, b] = sides.map(s => data[s.get()]);
    history.replaceState(null, '', '#' + sides.map(s => s.get()).join('-'));
    sides.forEach((s, n) => {
      const c = [a, b][n];
      $(`#art-${s.k}`).innerHTML = `<h3>${c.brand} ${c.model} <span class="num">${c.year}</span></h3><div class="sheet">${draw(c)}</div><p>${c.note}</p><p class="note">${{ full: 'القوة والأبعاد مأخوذة من مصدر منشور', engine: 'القوة من مصدر منشور، والأبعاد تقريبية', none: 'أرقام تقريبية لم تتأكد' }[c.checked]} · <a href="${c.src}" target="_blank" rel="noopener">المصدر</a></p>`;
    });
    const rows = [['المحرك', 'engine', ''], ['القوة', 'hp', ' حصان'], ['العزم', 'nm', ' ن.م'], ['الطول', 'len', ' م'], ['قاعدة العجلات', 'wb', ' م']];
    $('#table').innerHTML = `<tr><th></th><th>${a.model} ${a.year}</th><th>${b.model} ${b.year}</th></tr>` + rows.map(([t, k, u]) => {
      const win = k !== 'engine' && a[k] !== b[k] ? (a[k] > b[k] ? 0 : 1) : -1;
      return `<tr><th scope="row">${t}</th>` + [a, b].map((c, n) => `<td${n === win ? ' class="win"' : ''}>${k === 'engine' ? c[k] : c[k].toLocaleString('en-US') + u}</td>`).join('') + '</tr>';
    }).join('');
  }

  function fromHash() {
    const want = location.hash.slice(1).split('-').map(Number);
    sides.forEach((s, n) => s.set(data[want[n]] && location.hash ? want[n] : n ? 3 : 0));
    render();
  }
  addEventListener('hashchange', fromHash);
  fromHash();
})();
