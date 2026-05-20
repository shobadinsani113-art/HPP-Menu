/**
 * app.js — Krama Coffee HPP Calculator
 * Redesigned: card-based UI, live price editing, margin donut rings, PDF export
 */
(function () {
  /* ─── State ─── */
  let items = menuData.map(m => ({ ...m, ingredients: m.ingredients.map(i => ({ ...i })) }));
  let nextId = Math.max(...items.map(i => i.id)) + 1;
  let filterCat = 'ALL';
  let dark = false;
  let editingId = null;
  let tempIngredients = [];

  /* ─── Helpers ─── */
  const fmt = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const fmtN = n => Math.round(n).toLocaleString('id-ID');
  const calcHPP = item => item.ingredients.reduce((s, i) => s + (Number(i.cost) || 0), 0);
  const getMargin = item => {
    const h = calcHPP(item), p = Number(item.price) || 0;
    return p > 0 ? ((p - h) / p * 100) : 0;
  };
  const marginColor = m => m >= 50 ? '#3a5a40' : m >= 30 ? '#c47a2a' : '#c0392b';

  /* ─── Dark mode ─── */
  document.getElementById('darkBtn').addEventListener('click', () => {
    dark = !dark;
    document.body.toggleAttribute('data-dark', dark);
    document.querySelector('#darkBtn i').className = dark ? 'ti ti-sun' : 'ti ti-moon';
  });

  /* ─── Category tabs ─── */
  function buildCatNav() {
    const nav = document.getElementById('catNav');
    const cats = [
      { key: 'ALL', label: 'Semua', icon: '✦' },
      { key: 'COFFEE', label: 'Coffee', icon: '☕' },
      { key: 'TEA', label: 'Tea', icon: '🍵' },
      { key: 'MILK', label: 'Milk', icon: '🥛' },
    ];
    nav.innerHTML = cats.map(c => {
      const count = c.key === 'ALL' ? items.length : items.filter(i => i.category === c.key).length;
      return `<button class="cat-tab ${filterCat === c.key ? 'active' : ''}" data-cat="${c.key}">
        ${c.icon} ${c.label}
        <span class="count-badge">${count}</span>
      </button>`;
    }).join('');
    nav.querySelectorAll('.cat-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        filterCat = btn.dataset.cat;
        render();
      });
    });
  }

  /* ─── Summary ─── */
  function renderSummary() {
    const total = items.length;
    const avgHPP = total ? items.reduce((s, i) => s + calcHPP(i), 0) / total : 0;
    const avgMargin = total ? items.reduce((s, i) => s + getMargin(i), 0) / total : 0;
    const bestItem = [...items].sort((a, b) => getMargin(b) - getMargin(a))[0];

    document.getElementById('summaryCards').innerHTML = `
      <div class="stat-tile hi" data-icon="☕">
        <div class="stat-label">Total Menu</div>
        <div class="stat-val">${total}</div>
        <div class="stat-sub">item aktif · 3 kategori</div>
      </div>
      <div class="stat-tile" data-icon="💰">
        <div class="stat-label">Rata-rata HPP</div>
        <div class="stat-val">${fmt(avgHPP).replace('Rp ', 'Rp')}</div>
        <div class="stat-sub">per sajian</div>
      </div>
      <div class="stat-tile" data-icon="📊">
        <div class="stat-label">Rata-rata Margin</div>
        <div class="stat-val">${avgMargin.toFixed(1)}%</div>
        <div class="stat-sub">gross margin</div>
      </div>
      <div class="stat-tile" data-icon="🏆">
        <div class="stat-label">Margin Terbaik</div>
        <div class="stat-val">${bestItem ? getMargin(bestItem).toFixed(0) + '%' : '—'}</div>
        <div class="stat-sub">${bestItem ? bestItem.name : '—'}</div>
      </div>
    `;
  }

  /* ─── Donut SVG ─── */
  function donutSVG(pct) {
    const r = 17, c = 22, circ = 2 * Math.PI * r;
    const filled = Math.min(Math.max(pct, 0), 100) / 100 * circ;
    const col = marginColor(pct);
    return `<svg width="44" height="44" viewBox="0 0 44 44">
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="4"/>
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${col}" stroke-width="4"
        stroke-dasharray="${filled.toFixed(2)} ${circ.toFixed(2)}"
        stroke-linecap="round"
        transform="rotate(-90 ${c} ${c})"/>
    </svg>`;
  }

  /* ─── Cards ─── */
  function renderCards() {
    const wrap = document.getElementById('menuWrap');
    const catOrder = ['COFFEE', 'TEA', 'MILK'];
    const catLabel = { COFFEE: 'Coffee', TEA: 'Tea', MILK: 'Milk' };
    const catChip = { COFFEE: 'chip-coffee', TEA: 'chip-tea', MILK: 'chip-milk' };

    const toShow = filterCat === 'ALL' ? catOrder : [filterCat];
    let html = '';

    toShow.forEach(cat => {
      const catItems = items.filter(i => i.category === cat);
      if (!catItems.length) return;

      html += `<div class="menu-section">
        <div class="section-head">
          <div class="section-head-line"></div>
          <div class="section-head-label">${catLabel[cat]}</div>
          <div class="section-head-count">${catItems.length} item</div>
          <div class="section-head-line"></div>
        </div>
        <div class="cards-grid">`;

      catItems.forEach(item => {
        const hpp = calcHPP(item);
        const price = Number(item.price) || 0;
        const mPct = getMargin(item);
        const col = marginColor(mPct);
        const ings = item.ingredients.slice(0, 4).map(i => i.name).join(' · ')
          + (item.ingredients.length > 4 ? ` +${item.ingredients.length - 4} lagi` : '');

        html += `<div class="menu-card" data-id="${item.id}">
          <div class="card-top">
            <span class="cat-chip ${catChip[cat]}">${cat}</span>
            <div class="margin-donut">
              ${donutSVG(mPct)}
              <div class="margin-donut-label" style="color:${col}">${mPct.toFixed(0)}%</div>
            </div>
          </div>
          <div class="card-name">${item.name}</div>
          <div class="card-ings">${ings}</div>
          <div class="margin-track">
            <div class="margin-fill" style="width:${Math.min(mPct,100)}%;background:${col}"></div>
          </div>
          <div class="card-money">
            <div class="money-left">
              <div class="money-label">HPP</div>
              <div class="money-hpp">${fmt(hpp)}</div>
            </div>
            <div class="money-right">
              <div class="money-label">Harga Jual</div>
              <div class="price-input-wrap">
                <span class="rp-prefix" style="right:0;left:auto;position:static;display:inline">Rp </span><input
                  class="price-field"
                  type="number"
                  data-id="${item.id}"
                  value="${price}"
                  title="Klik untuk edit harga jual"
                />
              </div>
            </div>
          </div>
          <div class="card-actions">
            <button class="act-btn edit-btn" data-id="${item.id}"><i class="ti ti-edit"></i> Edit Bahan</button>
            <button class="act-btn del delete-btn" data-id="${item.id}"><i class="ti ti-trash"></i> Hapus</button>
          </div>
        </div>`;
      });

      html += `<button class="add-card add-in-cat" data-cat="${cat}">
        <div class="add-card-icon"><i class="ti ti-plus"></i></div>
        <span>Tambah ${catLabel[cat]}</span>
      </button>`;

      html += `</div></div>`;
    });

    if (!html) {
      html = `<div class="empty-state"><div class="empty-icon">☕</div><p>Tidak ada item di kategori ini.</p></div>`;
    }

    wrap.innerHTML = html;

    /* price live edit */
    wrap.querySelectorAll('.price-field').forEach(inp => {
      inp.addEventListener('change', e => {
        const id = Number(e.target.dataset.id);
        const it = items.find(i => i.id === id);
        if (it) { it.price = Number(e.target.value) || 0; render(); }
      });
    });

    wrap.querySelectorAll('.edit-btn').forEach(btn =>
      btn.addEventListener('click', () => openModal(Number(btn.dataset.id))));

    wrap.querySelectorAll('.delete-btn').forEach(btn =>
      btn.addEventListener('click', () => {
        if (!confirm('Hapus menu "' + (items.find(i => i.id === Number(btn.dataset.id)) || {}).name + '"?')) return;
        items = items.filter(i => i.id !== Number(btn.dataset.id));
        render(); toast('Menu dihapus.');
      }));

    wrap.querySelectorAll('.add-in-cat').forEach(btn =>
      btn.addEventListener('click', () => openModal(null, btn.dataset.cat)));
  }

  /* ─── Render All ─── */
  function render() {
    renderSummary();
    buildCatNav();
    renderCards();
  }

  /* ─── Modal ─── */
  function openModal(id = null, defaultCat = 'COFFEE') {
    editingId = id;
    const item = id ? items.find(i => i.id === id) : null;
    document.getElementById('modalTitle').textContent = id ? 'Edit Menu' : 'Tambah Menu';
    document.getElementById('m-name').value = item ? item.name : '';
    document.getElementById('m-cat').value = item ? item.category : defaultCat;
    document.getElementById('m-price').value = item ? item.price : '';
    tempIngredients = item
      ? item.ingredients.map(i => ({ ...i }))
      : [{ name: '', cost: 0 }];
    renderIngredients();
    updateHPPPreview();
    document.getElementById('modalOverlay').style.display = 'flex';
    setTimeout(() => document.getElementById('m-name').focus(), 80);
  }

  function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
    editingId = null;
  }

  function renderIngredients() {
    document.getElementById('ingredientList').innerHTML = tempIngredients.map((ing, idx) => `
      <div class="ingredient-row">
        <input type="text" placeholder="Nama bahan (mis. Espresso)" value="${ing.name}"
          oninput="window._updIng(${idx},'name',this.value)" />
        <input type="number" placeholder="Biaya (Rp)" value="${ing.cost || ''}"
          oninput="window._updIng(${idx},'cost',this.value)" style="text-align:right" />
        <button class="ing-del" onclick="window._delIng(${idx})"><i class="ti ti-x"></i></button>
      </div>
    `).join('');
  }

  function updateHPPPreview() {
    const total = tempIngredients.reduce((s, i) => s + (Number(i.cost) || 0), 0);
    const price = parseFloat(document.getElementById('m-price').value) || 0;
    const m = price > 0 ? ((price - total) / price * 100).toFixed(1) : null;
    document.getElementById('modalHPP').textContent = fmt(total);
    document.getElementById('modalMarginInfo').textContent = m !== null ? `Margin: ${m}% dari harga jual` : 'Isi harga jual untuk lihat margin';
  }

  window._updIng = (idx, field, val) => {
    tempIngredients[idx][field] = field === 'cost' ? (Number(val) || 0) : val;
    renderIngredients();
    updateHPPPreview();
  };
  window._delIng = (idx) => {
    tempIngredients.splice(idx, 1);
    renderIngredients();
    updateHPPPreview();
  };

  document.getElementById('m-price').addEventListener('input', updateHPPPreview);

  document.getElementById('addIngredientBtn').addEventListener('click', () => {
    tempIngredients.push({ name: '', cost: 0 });
    renderIngredients();
    updateHPPPreview();
  });

  document.getElementById('addItemBtn').addEventListener('click', () => openModal());
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target.id === 'modalOverlay') closeModal();
  });

  document.getElementById('modalSave').addEventListener('click', () => {
    const name = document.getElementById('m-name').value.trim();
    const cat = document.getElementById('m-cat').value;
    const price = Number(document.getElementById('m-price').value) || 0;
    if (!name) { toast('⚠ Nama menu wajib diisi!'); return; }
    const ings = tempIngredients.filter(i => i.name.trim()).map(i => ({ name: i.name.trim(), cost: Number(i.cost) || 0 }));
    if (!ings.length) { toast('⚠ Tambah minimal 1 bahan!'); return; }

    if (editingId) {
      const idx = items.findIndex(i => i.id === editingId);
      if (idx !== -1) items[idx] = { id: editingId, name, category: cat, price, ingredients: ings };
    } else {
      items.push({ id: nextId++, name, category: cat, price, ingredients: ings });
    }
    closeModal(); render();
    toast(editingId ? '✓ Menu diperbarui!' : '✓ Menu ditambahkan!');
  });

  /* ─── Export PDF ─── */
  document.getElementById('exportPDFBtn').addEventListener('click', exportPDF);

  function exportPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W = 297;

    // Header bar
    doc.setFillColor(43, 24, 16);
    doc.roundedRect(14, 10, W - 28, 18, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(248, 244, 238);
    doc.text('Krama Coffee — Laporan HPP Menu', 22, 21);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(200, 168, 130);
    doc.text('Dicetak: ' + new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), 22, 26);

    // Summary row
    const total = items.length;
    const avgHPP = total ? items.reduce((s, i) => s + calcHPP(i), 0) / total : 0;
    const avgMargin = total ? items.reduce((s, i) => s + getMargin(i), 0) / total : 0;

    doc.setFillColor(239, 233, 222);
    doc.roundedRect(14, 32, W - 28, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(92, 61, 46);
    const summaries = [
      `Total: ${total} item`, `Avg HPP: ${fmt(avgHPP)}`, `Avg Margin: ${avgMargin.toFixed(1)}%`
    ];
    summaries.forEach((s, i) => doc.text(s, 20 + i * 90, 41));

    // Table
    const cols = [14, 72, 112, 150, 188, 226, 260];
    const heads = ['Nama Menu', 'Kategori', 'HPP (Rp)', 'Harga Jual (Rp)', 'Laba/cup (Rp)', 'Margin (%)', 'Bahan-bahan'];

    doc.setFillColor(92, 61, 46);
    doc.rect(14, 50, W - 28, 7, 'F');
    doc.setTextColor(248, 244, 238);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    heads.forEach((h, i) => doc.text(h, cols[i] + 1, 55));

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(28, 20, 16);
    let y = 62;
    const cats = ['COFFEE', 'TEA', 'MILK'];
    const catLbl = { COFFEE: 'COFFEE', TEA: 'TEA', MILK: 'MILK' };

    cats.forEach(cat => {
      const catItems = items.filter(i => i.category === cat);
      if (!catItems.length) return;
      if (y > 175) { doc.addPage(); y = 20; }

      doc.setFillColor(196, 168, 130);
      doc.rect(14, y - 3, W - 28, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(43, 24, 16);
      doc.text(`── ${catLbl[cat]} (${catItems.length} item) ──`, 18, y + 1);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(28, 20, 16);
      y += 8;

      catItems.forEach((item, ri) => {
        if (y > 185) { doc.addPage(); y = 20; }
        if (ri % 2 === 0) {
          doc.setFillColor(248, 244, 238);
          doc.rect(14, y - 3.5, W - 28, 7, 'F');
        }
        const hpp = calcHPP(item);
        const price = Number(item.price) || 0;
        const laba = price - hpp;
        const marg = getMargin(item);
        const bahan = item.ingredients.slice(0, 4).map(i => i.name).join(', ') + (item.ingredients.length > 4 ? '...' : '');
        doc.setFontSize(7.5);
        doc.text(item.name.slice(0, 22), cols[0], y + 1);
        doc.text(item.category, cols[1], y + 1);
        doc.text(fmtN(hpp), cols[2], y + 1);
        doc.text(fmtN(price), cols[3], y + 1);

        const labaCol = laba >= 0 ? [58, 90, 64] : [192, 57, 43];
        doc.setTextColor(...labaCol);
        doc.text(fmtN(laba), cols[4], y + 1);
        doc.setTextColor(28, 20, 16);

        const marginCol = marg >= 50 ? [58, 90, 64] : marg >= 30 ? [196, 122, 42] : [192, 57, 43];
        doc.setTextColor(...marginCol);
        doc.setFont('helvetica', 'bold');
        doc.text(marg.toFixed(1) + '%', cols[5], y + 1);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(28, 20, 16);
        doc.text(bahan.slice(0, 35), cols[6], y + 1);
        y += 7.5;
      });
      y += 3;
    });

    // Footer
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(160, 140, 120);
    doc.text('Krama Coffee · Sistem HPP Menu · ' + new Date().toLocaleDateString('id-ID'), 14, 200);

    doc.save('HPP_KramaCoffee_' + new Date().toISOString().slice(0, 10) + '.pdf');
    toast('✓ PDF berhasil didownload!');
  }

  /* ─── Toast ─── */
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ─── Init ─── */
  render();
})();
