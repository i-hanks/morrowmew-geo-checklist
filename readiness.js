(() => {
  'use strict';

  const form = document.getElementById('checkForm');
  if (!form) return;

  const items = Array.from(document.querySelectorAll('.check-item'));
  const layers = Array.from(document.querySelectorAll('.layer-block'));
  const report = document.getElementById('report');
  const submitBtn = document.getElementById('submitBtn');
  const resetBtn = document.getElementById('resetBtn');
  const copyBtn = document.getElementById('copyBtn');
  const printBtn = document.getElementById('printBtn');
  const scoreValue = document.getElementById('scoreValue');
  const scoreRing = document.getElementById('scoreRing');
  const scoreHint = document.getElementById('scoreHint');
  const answeredCount = document.getElementById('answeredCount');
  const progressBar = document.getElementById('progressBar');
  const formHint = document.getElementById('formHint');

  const checked = (item) => item.querySelector('input[type="radio"]:checked');
  const value = (item) => checked(item)?.value ?? null;

  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

  const score = () => {
    const yes = items.filter((item) => value(item) === '1').length;
    return items.length ? Math.round((yes / items.length) * 100) : 0;
  };

  const grade = (s) => {
    if (s >= 80) return '基础扎实：可以进入固定题库复测，观察是否被召回和引用。';
    if (s >= 60) return '有基础：先补实体、可抓取与证据的缺口，再复测。';
    if (s >= 40) return '基础不完整：优先补实体、可抓取和不可核验内容。';
    return '先补基础：从实体名称、消歧、robots/sitemap 开始。';
  };

  const update = () => {
    const answered = items.filter((item) => checked(item)).length;
    const remaining = items.length - answered;
    const pct = Math.round((answered / items.length) * 100);
    const s = score();

    answeredCount.textContent = answered;
    scoreValue.textContent = answered ? s : '--';
    scoreRing.style.setProperty('--p', answered ? s : 0);
    progressBar.style.width = `${pct}%`;
    scoreHint.textContent = answered === 0
      ? '答完 23 题后生成报告'
      : (remaining ? `已答 ${answered}/23，继续` : '已答完，可以生成报告');
    formHint.textContent = remaining ? `还有 ${remaining} 题未回答` : '已答完，可以生成报告';
    submitBtn.disabled = remaining > 0;

    if (!report.hidden) report.hidden = true;
  };

  const encode = () => items.map((item) => {
    const v = value(item);
    return v === '1' || v === '0' ? v : '-';
  }).join('');

  const decode = (code) => {
    if (!/^[01-]{23}$/.test(code)) return false;
    items.forEach((item, index) => {
      item.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.checked = false; });
      const v = code[index];
      if (v === '1' || v === '0') {
        const radio = item.querySelector(`input[value="${v}"]`);
        if (radio) radio.checked = true;
      }
    });
    update();
    return true;
  };

  const codeFromHash = () => new URLSearchParams(location.hash.replace(/^#/, '')).get('r') || '';

  const renderReport = () => {
    const s = score();
    document.getElementById('reportScore').textContent = s;
    document.getElementById('reportGrade').textContent = grade(s);

    const meta = layers.map((layer) => {
      const layerItems = Array.from(layer.querySelectorAll('.check-item'));
      return {
        code: layer.dataset.layer,
        name: layer.dataset.layerName,
        items: layerItems,
        yes: layerItems.filter((item) => value(item) === '1').length,
      };
    });

    document.getElementById('layerBars').innerHTML = meta.map((layer) => {
      const pct = layer.items.length ? Math.round((layer.yes / layer.items.length) * 100) : 0;
      return `
        <div class="layer-bar">
          <div class="layer-bar-top"><span>${layer.code} ${escapeHtml(layer.name)}</span><strong>${layer.yes}/${layer.items.length}</strong></div>
          <div class="layer-track"><span class="${pct < 50 ? 'low' : ''}" style="width:${pct}%"></span></div>
        </div>`;
    }).join('');

    const gaps = items.map((item, index) => ({
      item,
      index,
      id: item.dataset.id,
      question: item.querySelector('legend')?.textContent.trim() || '',
      fix: item.dataset.fix || '',
      anchor: item.dataset.anchor || '#entity',
      priority: Number(item.dataset.priority || 9),
    })).filter((entry) => value(entry.item) === '0');

    const top = gaps
      .slice()
      .sort((a, b) => (a.priority - b.priority) || (a.index - b.index))
      .slice(0, 3);

    document.getElementById('topGaps').innerHTML = top.length
      ? top.map((gap) => `
      <li>
        <strong>${escapeHtml(gap.id)} · ${escapeHtml(gap.question)}</strong>
        <p>${escapeHtml(gap.fix)}</p>
        <a href="method.html${gap.anchor}">查看清单 →</a>
      </li>`).join('')
      : '<li class="gap-none">没有缺口，23 项全部做到。</li>';

    const groups = layers.map((layer) => {
      const layerItems = Array.from(layer.querySelectorAll('.check-item'));
      return {
        code: layer.dataset.layer,
        name: layer.dataset.layerName,
        gaps: layerItems
          .map((item) => ({
            id: item.dataset.id,
            question: item.querySelector('legend')?.textContent.trim() || '',
            fix: item.dataset.fix || '',
          }))
          .filter((entry) => value(layerItems.find((item) => item.dataset.id === entry.id)) === '0'),
      };
    }).filter((group) => group.gaps.length);

    document.getElementById('gapList').innerHTML = groups.length
      ? groups.map((group) => `
          <div class="gap-group">
            <h4>${group.code} ${escapeHtml(group.name)}</h4>
            <ul>${group.gaps.map((gap) => `
              <li><strong>${escapeHtml(gap.id)}</strong> ${escapeHtml(gap.question)}<span>${escapeHtml(gap.fix)}</span></li>`).join('')}
            </ul>
          </div>`).join('')
      : '<p>没有缺口，23 项全部做到。</p>';

    const done = items.filter((item) => value(item) === '1');
    document.getElementById('doneList').innerHTML = done.length
      ? done.map((item) => `
          <li><strong>${escapeHtml(item.dataset.id)}</strong>${escapeHtml(item.querySelector('legend')?.textContent.trim() || '')}</li>`).join('')
      : '<li>还没有做到的项。</li>';

    report.hidden = false;
  };

  form.addEventListener('change', () => {
    if (codeFromHash()) history.replaceState(null, '', location.pathname + location.search);
    update();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (items.some((item) => !checked(item))) return;
    renderReport();
    history.replaceState(null, '', `#r=${encode()}`);
    report.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  resetBtn.addEventListener('click', () => {
    form.reset();
    history.replaceState(null, '', location.pathname + location.search);
    report.hidden = true;
    update();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  copyBtn.addEventListener('click', async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = url;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    copyBtn.textContent = '已复制';
    window.setTimeout(() => { copyBtn.textContent = '复制报告链接'; }, 1800);
  });

  printBtn.addEventListener('click', () => window.print());

  window.addEventListener('hashchange', () => {
    const code = codeFromHash();
    if (code && decode(code) && items.every((item) => checked(item))) renderReport();
  });

  update();
  const initial = codeFromHash();
  if (initial && decode(initial) && items.every((item) => checked(item))) renderReport();
})();
