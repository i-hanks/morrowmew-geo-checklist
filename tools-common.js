(() => {
  'use strict';

  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

  const collapse = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

  const normalizeName = (value) => String(value ?? '')
    .toLowerCase()
    .replace(/[\s\-_·•.,，。:：'"“”‘’()（）[\]【】]/g, '');

  const hostOf = (value) => {
    try {
      return new URL(String(value)).hostname.replace(/^www\./i, '');
    } catch (_) {
      return '';
    }
  };

  const isAbsoluteUrl = (value) => /^https?:\/\//i.test(String(value ?? ''));

  const parseHtml = (html) => new DOMParser().parseFromString(String(html), 'text/html');

  const flatten = (value, out = []) => {
    if (Array.isArray(value)) {
      value.forEach((item) => flatten(item, out));
      return out;
    }
    if (!value || typeof value !== 'object') return out;
    if (Array.isArray(value['@graph'])) {
      flatten(value['@graph'], out);
      return out;
    }
    out.push(value);
    return out;
  };

  const typesOf = (node) => {
    const raw = node?.['@type'];
    return (Array.isArray(raw) ? raw : [raw]).filter(Boolean).map(String);
  };

  const collectJsonLd = (doc) => {
    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
    const nodes = [];
    const errors = [];
    scripts.forEach((script, index) => {
      const raw = (script.textContent || '').trim();
      if (!raw) {
        errors.push({ index: index + 1, message: '空 JSON-LD 块', sample: '' });
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        errors.push({ index: index + 1, message: error.message, sample: raw.slice(0, 160) });
        return;
      }
      const context = parsed['@context'] || '';
      flatten(parsed).forEach((node) => {
        nodes.push({ node, types: typesOf(node), block: index + 1, context: node['@context'] || context });
      });
    });
    return { scripts: scripts.length, nodes, errors };
  };

  const meta = (doc) => {
    const content = (selector) => collapse(doc.querySelector(selector)?.getAttribute('content') || '');
    const link = (selector) => collapse(doc.querySelector(selector)?.getAttribute('href') || '');
    return {
      title: collapse(doc.title),
      description: content('meta[name="description"]'),
      robots: content('meta[name="robots"]'),
      author: content('meta[name="author"]'),
      ogTitle: content('meta[property="og:title"]'),
      ogDescription: content('meta[property="og:description"]'),
      ogSiteName: content('meta[property="og:site_name"]'),
      ogType: content('meta[property="og:type"]'),
      ogImage: content('meta[property="og:image"]'),
      canonical: link('link[rel="canonical"]'),
      lang: collapse(doc.documentElement.lang || ''),
    };
  };

  const visibleText = (root) => {
    if (!root) return '';
    const clone = root.cloneNode(true);
    clone.querySelectorAll('script, style, noscript, template, svg, iframe, canvas').forEach((el) => el.remove());
    return collapse(clone.textContent || '');
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      area.remove();
      return ok;
    }
  };

  const severityLabel = { error: '错误', warn: '警告', info: '提示' };
  const severityRank = { error: 0, warn: 1, info: 2 };

  const issueListHtml = (issues) => issues.map((issue) => `
    <li class="sev-${issue.severity}">
      <span class="sev">${severityLabel[issue.severity] || '提示'}</span>
      <div>
        <p>${escapeHtml(issue.message)}</p>
        ${issue.fix ? `<small>${escapeHtml(issue.fix)}</small>` : ''}
      </div>
    </li>`).join('');

  const wireInput = ({ form, textarea, fileInput, dropZone, urlInput, hint, defaultHint, onRun, onClear }) => {
    const setFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        textarea.value = String(reader.result || '');
        hint.textContent = `已载入 ${file.name}（约 ${Math.max(1, Math.round(textarea.value.length / 1024))} KB）`;
      };
      reader.onerror = () => { hint.textContent = '文件读取失败，请重试或直接粘贴源码。'; };
      reader.readAsText(file, 'utf-8');
    };

    fileInput?.addEventListener('change', () => setFile(fileInput.files?.[0]));

    if (dropZone) {
      ['dragenter', 'dragover'].forEach((name) => {
        dropZone.addEventListener(name, (event) => {
          event.preventDefault();
          dropZone.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach((name) => {
        dropZone.addEventListener(name, (event) => {
          event.preventDefault();
          dropZone.classList.remove('dragover');
        });
      });
      dropZone.addEventListener('drop', (event) => setFile(event.dataTransfer?.files?.[0]));
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const html = textarea.value.trim();
      if (!html) {
        hint.textContent = '请先粘贴页面源码，或选择一个 .html 文件。';
        textarea.focus();
        return;
      }
      hint.textContent = '';
      onRun({ html, pageUrl: (urlInput?.value || '').trim() });
    });

    document.getElementById('clearBtn')?.addEventListener('click', () => {
      textarea.value = '';
      if (urlInput) urlInput.value = '';
      hint.textContent = defaultHint;
      onClear?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const bindCopyButtons = () => {
    document.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-copy-target]');
      if (!btn) return;
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      const ok = await copyText(target.textContent || '');
      const label = btn.textContent;
      btn.textContent = ok ? '已复制' : '复制失败';
      window.setTimeout(() => { btn.textContent = label; }, 1600);
    });
  };

  window.MMTools = {
    escapeHtml,
    collapse,
    normalizeName,
    hostOf,
    isAbsoluteUrl,
    parseHtml,
    collectJsonLd,
    meta,
    visibleText,
    copyText,
    severityLabel,
    severityRank,
    issueListHtml,
    wireInput,
    bindCopyButtons,
  };
})();
