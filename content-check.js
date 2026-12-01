(() => {
  'use strict';

  const T = window.MMTools;
  const form = document.getElementById('checkForm');
  if (!form) return;

  const report = document.getElementById('report');
  const FILLER_RE = /^(欢迎(来到|访问|光临)?|随着|近年来|在当今|众所周知|我们(公司|团队)?(致力于|专注于|是)|本公司|作为一家|Welcome\b|In today)/i;

  const charLength = (value) => String(value || '').replace(/\s+/g, '').length;

  const effectiveLength = (value) => {
    let total = 0;
    for (const ch of String(value || '')) {
      if (/\s/.test(ch)) continue;
      total += /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/.test(ch) ? 2 : 1;
    }
    return total;
  };

  const countOccurrences = (haystack, needle) => {
    if (!needle) return 0;
    const source = String(haystack).toLowerCase();
    const target = String(needle).toLowerCase();
    let count = 0;
    let index = 0;
    while ((index = source.indexOf(target, index)) !== -1) {
      count += 1;
      index += target.length;
    }
    return count;
  };

  const extractBrand = (doc, m, ld) => {
    const orgEntry = ld.nodes.find((entry) => entry.types.some((type) => type === 'Organization' || type === 'LocalBusiness'));
    const orgName = String(orgEntry?.node.name || '').trim();
    const parts = String(m.title || '').split(/[|｜–—·]/).map((part) => part.trim()).filter(Boolean);
    const titleBrand = parts.length > 1 ? parts[parts.length - 1] : '';
    const brand = orgName || m.ogSiteName || titleBrand;
    return { brand, orgName, ogName: m.ogSiteName };
  };

  const analyze = (html, pageUrl) => {
    const doc = T.parseHtml(html);
    const m = T.meta(doc);
    const ld = T.collectJsonLd(doc);
    const main = doc.querySelector('main') || doc.querySelector('article') || doc.body;
    const bodyText = T.visibleText(main);
    const pageHost = T.hostOf(pageUrl) || T.hostOf(m.canonical);
    const dims = {
      answer: { name: '首段直答', issues: [] },
      entity: { name: '实体一致性', issues: [] },
      evidence: { name: '引用与证据', issues: [] },
      structure: { name: '结构', issues: [] },
      meta: { name: '元信息与可抓取', issues: [] },
    };
    const add = (dim, severity, message, fix) => dims[dim].issues.push({ severity, message, fix });

    const headingsAll = Array.from(main.querySelectorAll('h2, h3, h4'));
    const h1 = doc.querySelector('h1');
    const paragraphs = Array.from(main.querySelectorAll('p')).filter((el) => T.collapse(el.textContent).length >= 10);
    const firstP = h1
      ? paragraphs.find((el) => h1.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) || null
      : paragraphs[0] || null;
    const firstText = firstP ? T.collapse(firstP.textContent) : '';

    if (!firstText) {
      add('answer', 'error', '正文里没有找到可读的第一段（10 字以上）。', '在 H1 之后直接写一段说明“是什么、给谁、结论”。');
    } else {
      const length = charLength(firstText);
      if (length < 40) {
        add('answer', 'warn', `首段只有 ${length} 字，信息量可能不足。`, '把核心结论写进首段，目标 40–200 字。');
      } else if (length > 240) {
        add('answer', 'warn', `首段约 ${length} 字，答案可能被埋在长段落里。`, '先给一句结论，再展开背景。');
      }
      if (FILLER_RE.test(firstText)) {
        add('answer', 'warn', '首段以套话开场（欢迎、随着、我们致力于等）。', '删掉开场白，第一句直接回答页面主题。');
      }
    }

    const questionHeadings = headingsAll.filter((el) => {
      const value = T.collapse(el.textContent);
      return /[？?]\s*$/.test(value) || /^(如何|怎么|为什么|是什么|哪个|哪些|多少钱|是否|能不能)/.test(value);
    });
    let answered = 0;
    questionHeadings.forEach((heading) => {
      const sequence = Array.from(main.querySelectorAll('h2, h3, h4, p'));
      const index = sequence.indexOf(heading);
      if (index === -1) return;
      let nextParagraph = null;
      for (let i = index + 1; i < sequence.length; i += 1) {
        const node = sequence[i];
        if (/^H[2-4]$/.test(node.tagName)) break;
        if (node.tagName === 'P') {
          nextParagraph = node;
          break;
        }
      }
      const answerText = nextParagraph ? T.collapse(nextParagraph.textContent) : '';
      if (answerText.length >= 20 && !FILLER_RE.test(answerText)) answered += 1;
    });
    if (questionHeadings.length && answered < questionHeadings.length) {
      add('answer', 'warn', `${questionHeadings.length} 个问句标题中，有 ${questionHeadings.length - answered} 个没有紧跟直接回答。`, '每个问句标题下的第一段先给结论，再补充论据。');
    }

    const brandInfo = extractBrand(doc, m, ld);
    const brand = brandInfo.brand;
    if (!brand) {
      add('entity', 'warn', '未能确定品牌名：缺少 Organization JSON-LD 与 og:site_name。', '补充 Organization 结构化数据或 og:site_name，并在首段出现品牌名。');
    } else {
      if (!countOccurrences(bodyText, brand)) {
        add('entity', 'error', `品牌名“${brand}”在正文中没有出现。`, '在首段和关键段落自然出现正式品牌名。');
      }
      if (firstText && !firstText.toLowerCase().includes(brand.toLowerCase())) {
        add('entity', 'warn', '首段没有出现品牌名。', '首段至少出现一次正式写法，帮助模型建立实体与页面的关联。');
      }
      if (brandInfo.orgName && brandInfo.ogName && T.normalizeName(brandInfo.orgName) !== T.normalizeName(brandInfo.ogName)) {
        add('entity', 'warn', `Organization.name（${brandInfo.orgName}）与 og:site_name（${brandInfo.ogName}）不一致。`, '统一名称写法，避免两套实体口径。');
      }
      const normBrand = T.normalizeName(brand);
      const tokens = bodyText.match(/[A-Za-z][A-Za-z0-9&.\- ]{1,40}/g) || [];
      const variants = new Set();
      tokens.forEach((token) => {
        const cleaned = T.collapse(token).replace(/[.,;:!?。，；：！？]+$/, '');
        if (cleaned.length >= 3 && T.normalizeName(cleaned) === normBrand && cleaned !== brand) {
          variants.add(cleaned);
        }
      });
      if (variants.size) {
        add('entity', 'info', `发现品牌别名或变体写法：${[...variants].join('、')}。`, '确认是否统一为正式写法；别名可写入 alternateName。');
      }
    }

    const links = Array.from(main.querySelectorAll('a[href^="http"]'))
      .map((anchor) => anchor.getAttribute('href'))
      .filter(Boolean);
    const externalHosts = new Set();
    links.forEach((href) => {
      const host = T.hostOf(href);
      if (!host) return;
      if (!pageHost || host !== pageHost) externalHosts.add(host);
    });
    if (!externalHosts.size) {
      add('evidence', 'warn', '正文没有指向外部来源的链接。', '给关键数据或结论补 1–3 个可核验的外部链接。');
    } else if (externalHosts.size < 2) {
      add('evidence', 'info', `只有 ${externalHosts.size} 个外部域名。`, '来源过于单一时，补一个独立来源。');
    }
    if (!headingsAll.some((el) => /参考|来源|引用|参考文献|参考资料|references|sources/i.test(el.textContent || ''))) {
      add('evidence', 'info', '没有“参考/来源”小节。', '把用到的数据与方法的出处集中列出。');
    }
    if (!main.querySelector('blockquote, cite')) {
      add('evidence', 'info', '没有引用块（blockquote/cite）。', '引用他人观点或数据时使用引用块标注。');
    }
    const hasDate = Boolean(main.querySelector('time[datetime]'))
      || /(更新|发布|修订|最后编辑)[于：:\s]*20\d{2}/.test(bodyText)
      || /20\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(bodyText);
    if (!hasDate) {
      add('evidence', 'warn', '页面没有更新或发布日期。', '加上可见日期与 <time> 标签。');
    }
    const hasAuthor = Boolean(m.author)
      || Boolean(doc.querySelector('[rel="author"]'))
      || ld.nodes.some((entry) => {
        const author = entry.node.author;
        return Boolean(author) && (typeof author === 'string' || Object.keys(author).length > 0);
      });
    if (!hasAuthor) {
      add('evidence', 'info', '没有作者或发布组织署名。', '补充作者、组织署名或 meta author。');
    }

    const h1s = doc.querySelectorAll('h1');
    if (h1s.length === 0) {
      add('structure', 'error', '页面没有 H1。', '保留一个 H1，写明页面主题。');
    } else if (h1s.length > 1) {
      add('structure', 'warn', `页面有 ${h1s.length} 个 H1。`, '合并为一个 H1，其余改为 H2。');
    }
    const levels = Array.from(main.querySelectorAll('h1, h2, h3, h4')).map((el) => Number(el.tagName.slice(1)));
    let skips = 0;
    for (let i = 1; i < levels.length; i += 1) {
      if (levels[i] - levels[i - 1] > 1) skips += 1;
    }
    if (skips) {
      add('structure', 'warn', `标题层级有 ${skips} 处跳级（如 H2 直接到 H4）。`, '按 H1→H2→H3 的顺序组织。');
    }
    if (!main.querySelector('ul, ol, table')) {
      add('structure', 'info', '正文没有列表或表格。', '参数、步骤、对比信息用列表或表格呈现，便于摘取。');
    }
    const hasFaqHeading = headingsAll.some((el) => /FAQ|常见问题|问答/i.test(el.textContent || ''));
    const hasFaqLd = ld.nodes.some((entry) => entry.types.includes('FAQPage'));
    if (hasFaqHeading && !hasFaqLd) {
      add('structure', 'warn', '页面有 FAQ 小节，但没有 FAQPage JSON-LD。', '把可见问答同步为 FAQPage 结构化数据。');
    }
    if (!hasFaqHeading && hasFaqLd) {
      add('structure', 'info', '有 FAQPage JSON-LD，但页面上没有可见问答小节。', '保持结构化数据与可见内容一致。');
    }

    if (!m.title) {
      add('meta', 'error', '页面没有 title。', '补一个包含主题与品牌的唯一标题。');
    } else {
      const length = effectiveLength(m.title);
      if (length > 60) add('meta', 'warn', `title 偏长（约 ${length} 单位），可能被截断。`, '控制在约 30 个汉字以内。');
      if (length < 10) add('meta', 'warn', `title 偏短（约 ${length} 单位）。`, '写清主题与品牌。');
    }
    if (!m.description) {
      add('meta', 'warn', '缺少 meta description。', '补一段 60–160 字的页面摘要。');
    } else {
      const length = effectiveLength(m.description);
      if (length < 60 || length > 180) {
        add('meta', 'warn', `meta description 约 ${length} 单位，建议 60–180。`, '压缩或补充到一至两句。');
      }
    }
    if (!m.canonical) add('meta', 'warn', '缺少 canonical。', '每页声明唯一规范地址。');
    if (/noindex/i.test(m.robots)) add('meta', 'error', 'meta robots 含 noindex，页面不会被检索收录。', '确认是否误加；公开页改为 index,follow。');
    if (!m.lang) add('meta', 'warn', 'html 缺少 lang 属性。', '声明页面语言，如 lang="zh-CN"。');
    const ldTypes = [...new Set(ld.nodes.flatMap((entry) => entry.types))];
    if (!ld.nodes.length) {
      add('meta', 'warn', '没有 JSON-LD 结构化数据。', '至少补 Organization；产品页补 Product。');
    } else {
      add('meta', 'info', `检测到 JSON-LD 类型：${ldTypes.slice(0, 6).join('、')}。`, '保持字段与正文一致。');
    }
    if (charLength(bodyText) < 200) {
      add('meta', 'error', '正文纯文本不足 200 字，可能由脚本渲染，抓取器读不到。', '确保核心内容在 HTML 源码中直接可读。');
    }

    const issues = Object.values(dims).flatMap((dim) => dim.issues);
    return {
      dims,
      issues,
      stats: {
        title: m.title || '（无标题）',
        url: pageUrl || m.canonical || '未填写',
        textLength: charLength(bodyText),
        domains: externalHosts.size,
        ldTypes,
      },
    };
  };

  const dimStatus = (dim) => {
    if (dim.issues.some((issue) => issue.severity === 'error')) return { cls: 'fail', label: '不通过' };
    if (dim.issues.some((issue) => issue.severity === 'warn')) return { cls: 'warn', label: '有警告' };
    return { cls: 'ok', label: '通过' };
  };

  const render = (data) => {
    const issues = data.issues;
    const count = (severity) => issues.filter((issue) => issue.severity === severity).length;
    const errors = count('error');
    const warns = count('warn');
    const infos = count('info');
    const passed = Object.values(data.dims).filter((dim) => dimStatus(dim).cls === 'ok').length;

    document.getElementById('reportSummary').textContent = issues.length
      ? `发现 ${errors} 个错误、${warns} 个警告、${infos} 个提示；5 个维度中 ${passed} 个通过。`
      : '5 个维度全部通过，没有发现问题。';

    document.getElementById('contentStats').innerHTML = `
      <div><dt>页面标题</dt><dd>${T.escapeHtml(data.stats.title)}</dd></div>
      <div><dt>页面网址</dt><dd>${T.escapeHtml(data.stats.url)}</dd></div>
      <div><dt>正文长度</dt><dd>${data.stats.textLength} 字</dd></div>
      <div><dt>外链域名</dt><dd>${data.stats.domains}</dd></div>
      <div><dt>JSON-LD 类型</dt><dd>${data.stats.ldTypes.length ? T.escapeHtml(data.stats.ldTypes.join('、')) : '未检测到'}</dd></div>`;

    document.getElementById('dimGrid').innerHTML = Object.values(data.dims).map((dim) => {
      const status = dimStatus(dim);
      const dimErrors = dim.issues.filter((issue) => issue.severity === 'error').length;
      const dimWarns = dim.issues.filter((issue) => issue.severity === 'warn').length;
      return `
        <div class="dim-card">
          <div class="type-head"><h4>${dim.name}</h4><span class="badge ${status.cls}">${status.label}</span></div>
          <p>${dim.issues.length
            ? `${dimErrors} 个错误 / ${dimWarns} 个警告 / ${dim.issues.length - dimErrors - dimWarns} 个提示`
            : '没有发现问题。'}</p>
        </div>`;
    }).join('');

    const top = issues
      .slice()
      .sort((a, b) => T.severityRank[a.severity] - T.severityRank[b.severity])
      .slice(0, 3);
    document.getElementById('topFixes').innerHTML = top.length
      ? T.issueListHtml(top)
      : '<li class="issue-none">没有需要修复的问题。</li>';

    document.getElementById('allIssues').innerHTML = issues.length
      ? Object.values(data.dims).filter((dim) => dim.issues.length).map((dim) => `
          <div class="issue-group">
            <h4>${dim.name}</h4>
            <ul class="issue-list">${T.issueListHtml(dim.issues)}</ul>
          </div>`).join('')
      : '<p>没有发现问题。</p>';

    report.hidden = false;
  };

  T.bindCopyButtons();

  T.wireInput({
    form,
    textarea: document.getElementById('htmlInput'),
    fileInput: document.getElementById('fileInput'),
    dropZone: document.getElementById('dropZone'),
    urlInput: document.getElementById('pageUrl'),
    hint: document.getElementById('inputHint'),
    defaultHint: '源码只在本机解析，不上传、不保存。',
    onRun: ({ html, pageUrl }) => {
      render(analyze(html, pageUrl));
      report.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onClear: () => { report.hidden = true; },
  });

  document.getElementById('printBtn').addEventListener('click', () => window.print());
})();
