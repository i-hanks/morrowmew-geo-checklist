(() => {
  'use strict';

  const T = window.MMTools;
  const form = document.getElementById('checkForm');
  if (!form) return;

  const report = document.getElementById('report');
  const SUPPORTED = ['Organization', 'Product', 'FAQPage', 'Service'];
  const TYPE_HINTS = {
    Organization: '品牌实体：名称、官网、Logo 与外部主页。',
    Product: '产品页：名称、图片、报价与库存。',
    FAQPage: '问答页：问题与答案成对出现。',
    Service: '服务页：服务名称、提供方与地区。',
  };

  const presence = (value) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return true;
  };

  const firstOf = (value) => (Array.isArray(value) ? value[0] : value);
  const textOf = (value) => (typeof value === 'string' ? value.trim() : '');

  const titleBrand = (title) => {
    const parts = String(title || '').split(/[|｜–—·]/).map((part) => part.trim()).filter(Boolean);
    return parts.length > 1 ? parts[parts.length - 1] : '';
  };

  const evaluate = (type, nodes, add) => {
    const matches = nodes.filter((entry) => entry.types.includes(type));
    const result = {
      type,
      found: matches.length > 0,
      node: matches[0]?.node || null,
      fields: [],
      snippet: false,
      missingRequired: [],
      missingRecommended: [],
    };
    if (!matches.length) return result;

    const node = result.node;
    const field = (level, key, label, ok) => {
      result.fields.push({ level, key, label, ok: Boolean(ok) });
      if (ok) return;
      if (level === '必填') {
        result.missingRequired.push(label);
        add('error', type, `${type}.${key}（${label}）缺失。`, `在 ${type} 节点中补上 ${key}。`);
      } else if (level === '建议') {
        result.missingRecommended.push(label);
        add('warn', type, `${type}.${key}（${label}）未填写。`, `建议补充 ${key}，内容与页面正文一致。`);
      }
    };

    if (type === 'Organization') {
      field('必填', 'name', '名称', presence(node.name));
      field('必填', 'url', '官网地址', presence(node.url));
      field('建议', 'logo', 'Logo', presence(node.logo));
      field('建议', 'sameAs', '其他官方页面', presence(node.sameAs));
      field('建议', 'description', '描述', presence(node.description));
      field('提示', 'contactPoint', '联系方式', presence(node.contactPoint));
      if (presence(node.url) && !T.isAbsoluteUrl(node.url)) {
        add('warn', type, 'Organization.url 不是绝对地址。', '改成以 https:// 开头的完整网址。');
      }
      if (presence(node.logo)) {
        const logo = firstOf(node.logo);
        const logoUrl = typeof logo === 'string' ? logo : logo?.url || logo?.contentUrl || '';
        if (logoUrl && !T.isAbsoluteUrl(logoUrl)) {
          add('warn', type, 'Organization.logo 不是绝对地址。', '使用可直接访问的 https:// 图片地址。');
        }
      }
    }

    if (type === 'Product') {
      field('必填', 'name', '产品名', presence(node.name));
      field('必填', 'image', '图片', presence(node.image));
      field('必填', 'offers', '报价', presence(node.offers));
      field('建议', 'description', '描述', presence(node.description));
      field('建议', 'sku', 'SKU', presence(node.sku));
      field('建议', 'brand', '品牌', presence(node.brand));
      const offer = firstOf(node.offers);
      if (presence(node.offers) && offer && typeof offer === 'object') {
        const hasPrice = presence(offer.price) || presence(offer.priceSpecification);
        field('必填', 'offers.price', '价格', hasPrice);
        field('必填', 'offers.priceCurrency', '币种', presence(offer.priceCurrency));
        field('建议', 'offers.availability', '库存状态', presence(offer.availability));
        field('建议', 'offers.url', '报价链接', presence(offer.url));
      }
      if (presence(node.image)) {
        const image = firstOf(node.image);
        const imageUrl = typeof image === 'string' ? image : image?.url || image?.contentUrl || '';
        if (imageUrl && !T.isAbsoluteUrl(imageUrl)) {
          add('warn', type, 'Product.image 不是绝对地址。', '使用可直接访问的 https:// 图片地址。');
        }
      }
      if (presence(node.brand) && typeof node.brand === 'object' && !presence(node.brand.name)) {
        add('warn', type, 'Product.brand 缺少 name。', 'brand 需要明确的品牌名称。');
      }
    }

    if (type === 'FAQPage') {
      field('必填', 'mainEntity', '问答列表', presence(node.mainEntity));
      const entities = Array.isArray(node.mainEntity)
        ? node.mainEntity
        : (presence(node.mainEntity) ? [node.mainEntity] : []);
      let broken = 0;
      entities.forEach((entity, index) => {
        const question = entity?.name;
        const answer = firstOf(entity?.acceptedAnswer)?.text;
        if (!presence(question) || !presence(answer)) broken += 1;
        if (!presence(question)) {
          add('error', type, `mainEntity[${index}] 缺少问题文本（name）。`, '每个 Question 必须有 name。');
        }
        if (!presence(answer)) {
          add('error', type, `mainEntity[${index}] 缺少答案文本（acceptedAnswer.text）。`, '每个 Question 必须有 acceptedAnswer.text。');
        }
      });
      if (presence(node.mainEntity) && !broken && entities.length === 1) {
        add('info', type, '只有 1 组问答；FAQPage 的价值通常来自多组问答。', '如果页面确实有更多可见问答，一并同步。');
      }
    }

    if (type === 'Service') {
      field('必填', 'name', '服务名称', presence(node.name));
      field('必填', 'provider', '服务提供方', presence(node.provider));
      field('建议', 'serviceType', '服务类型', presence(node.serviceType));
      field('建议', 'areaServed', '服务地区', presence(node.areaServed));
      field('建议', 'description', '服务说明', presence(node.description));
      field('建议', 'url', '服务页地址', presence(node.url));
      const provider = firstOf(node.provider);
      if (presence(node.provider) && provider && typeof provider === 'object' && !presence(provider.name)) {
        add('error', type, 'Service.provider 缺少 name。', 'provider 需要明确的组织或人员名称。');
      }
    }

    result.snippet = result.missingRequired.length > 0;
    return result;
  };

  const analyze = (rawHtml, pageUrl) => {
    const trimmed = String(rawHtml).trim();
    const looksLikeJson = /^[[{]/.test(trimmed) && !/<[a-z!/]/i.test(trimmed);
    const html = looksLikeJson
      ? `<html><head><script type="application/ld+json">${trimmed}</script></head><body></body></html>`
      : rawHtml;
    const doc = T.parseHtml(html);
    const m = T.meta(doc);
    const ld = T.collectJsonLd(doc);
    const issues = [];
    const add = (severity, type, message, fix) => issues.push({ severity, type, message, fix });

    ld.errors.forEach((error) => {
      add('error', 'JSON-LD', `第 ${error.index} 个 JSON-LD 块解析失败：${error.message}`, '修正 JSON 语法后重新检查；常见原因是尾逗号、注释或未转义的引号。');
    });
    if (ld.scripts === 0) {
      add('error', 'JSON-LD', '页面中没有找到 application/ld+json 脚本块。', '在页面或主题模板中补充 JSON-LD；Shopify 的 Product 与 Organization 通常由主题输出。');
    }

    const results = {};
    SUPPORTED.forEach((type) => {
      results[type] = evaluate(type, ld.nodes, add);
    });
    if (ld.scripts === 0) results.Organization.snippet = true;

    const shopify = /cdn\.shopify\.com|shopify-section|Shopify\./i.test(html);

    let path = '';
    let pathValid = false;
    if (pageUrl) {
      try {
        path = new URL(pageUrl).pathname;
        pathValid = true;
      } catch (_) {
        path = '';
      }
    }
    const isHome = pathValid && (path === '/' || path === '');
    const isProductPage = /product/i.test(m.ogType) || /\/products\//i.test(path) || Boolean(doc.querySelector('[itemtype*="schema.org/Product"]'));
    const hasFaqInHtml = /FAQ|常见问题|问答/i.test(doc.body?.textContent || '');

    if (isProductPage && !results.Product.found) {
      add('error', 'Product', '页面看起来是产品页，但没有 Product 结构化数据。', '补充 Product JSON-LD，至少包含 name、image 与 offers（含价格与币种）。');
      results.Product.snippet = true;
    }
    if (isHome && !results.Organization.found) {
      add('warn', 'Organization', '首页没有 Organization 结构化数据，实体信息只能靠正文推断。', '补充 Organization JSON-LD，name 与 url 与页面一致。');
      results.Organization.snippet = true;
    }
    if (hasFaqInHtml && !results.FAQPage.found) {
      add('warn', 'FAQPage', '页面有 FAQ 或问答内容，但没有对应的 FAQPage 结构化数据。', '把可见问答同步为 FAQPage JSON-LD；Google 已收窄 FAQ 富结果展示，但 AI 解析仍会用到。');
      results.FAQPage.snippet = true;
    }

    const orgNode = ld.nodes.find((entry) => entry.types.includes('Organization'))?.node;
    if (orgNode && presence(orgNode.name) && m.ogSiteName && T.normalizeName(orgNode.name) !== T.normalizeName(m.ogSiteName)) {
      add('warn', '实体一致性', `Organization.name（${orgNode.name}）与 og:site_name（${m.ogSiteName}）不一致。`, '统一两处名称写法，避免模型把页面归到不同实体。');
    }
    if (orgNode && presence(orgNode.url) && pageUrl) {
      const pageHost = T.hostOf(pageUrl);
      const orgHost = T.hostOf(orgNode.url);
      if (pageHost && orgHost && pageHost !== orgHost) {
        add('warn', '实体一致性', `Organization.url 的域名（${orgHost}）与页面网址（${pageHost}）不一致。`, '核对 Organization.url 是否指向当前店铺域名。');
      }
    }

    SUPPORTED.forEach((type) => {
      const names = ld.nodes
        .filter((entry) => entry.types.includes(type))
        .map((entry) => T.normalizeName(entry.node.name || entry.node.url || ''))
        .filter(Boolean);
      if (names.length > 1 && new Set(names).size === 1) {
        add('info', type, `页面里出现了 ${names.length} 个 ${type} 节点且名称相同。`, '确认是否重复输出；保留一个即可。');
      }
    });

    return { m, ld, results, issues, pageUrl, shopify };
  };

  const snippetFor = (type, data) => {
    const orgNode = data.results.Organization.node || {};
    const name = textOf(orgNode.name) || data.m.ogSiteName || titleBrand(data.m.title) || '请填写正式名称';
    const url = textOf(orgNode.url) || data.m.canonical || data.pageUrl || '请填写页面或官网地址';
    const logo = textOf(orgNode.logo) || data.m.ogImage || '请填写 Logo 图片地址';
    const templates = {
      Organization: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name,
        url,
        logo,
        sameAs: ['请填写其他官方页面地址'],
        description: '请填写一句组织说明',
      },
      Product: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: data.m.ogTitle || '请填写产品名',
        image: [data.m.ogImage || '请填写图片地址'],
        description: '请填写产品描述',
        sku: '请填写 SKU',
        brand: { '@type': 'Brand', name },
        offers: {
          '@type': 'Offer',
          url: data.pageUrl || '请填写产品页地址',
          priceCurrency: 'CNY',
          price: '请填写价格',
          availability: 'https://schema.org/InStock',
        },
      },
      FAQPage: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: '请填写问题',
            acceptedAnswer: { '@type': 'Answer', text: '请填写答案' },
          },
        ],
      },
      Service: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: '请填写服务名称',
        serviceType: '请填写服务类型',
        provider: { '@type': 'Organization', name },
        areaServed: '请填写服务地区',
        description: '请填写服务说明',
        url: data.pageUrl || '请填写服务页地址',
      },
    };
    return templates[type];
  };

  const render = (data) => {
    const issues = data.issues;
    const count = (severity) => issues.filter((issue) => issue.severity === severity).length;
    const errors = count('error');
    const warns = count('warn');
    const infos = count('info');
    const foundTypes = SUPPORTED.filter((type) => data.results[type].found).length;

    document.getElementById('reportSummary').textContent = issues.length
      ? `发现 ${errors} 个错误、${warns} 个警告、${infos} 个提示。`
      : '没有发现阻断性问题。';

    document.getElementById('schemaStats').innerHTML = `
      <div><dt>JSON-LD 块</dt><dd>${data.ld.scripts}</dd></div>
      <div><dt>解析错误</dt><dd>${data.ld.errors.length}</dd></div>
      <div><dt>找到的类型</dt><dd>${foundTypes}/4</dd></div>
      <div><dt>Shopify 识别</dt><dd>${data.shopify ? '是' : '未识别'}</dd></div>`;

    document.getElementById('typeStatus').innerHTML = SUPPORTED.map((type) => {
      const result = data.results[type];
      let badge = '<span class="badge">未找到</span>';
      if (result.found) {
        if (result.missingRequired.length) badge = '<span class="badge fail">缺必填</span>';
        else if (result.missingRecommended.length) badge = '<span class="badge warn">可补全</span>';
        else badge = '<span class="badge ok">完整</span>';
      }
      const filled = result.fields.filter((field) => field.ok).length;
      const table = result.found
        ? `<table class="field-table">
            <thead><tr><th>字段</th><th>要求</th><th>状态</th></tr></thead>
            <tbody>${result.fields.map((field) => `
              <tr>
                <td>${T.escapeHtml(field.key)}</td>
                <td>${field.level}</td>
                <td>${field.ok ? '已有' : '<span class="field-miss">缺失</span>'}</td>
              </tr>`).join('')}</tbody>
          </table>`
        : '';
      return `
        <div class="type-block">
          <div class="type-head"><h4>${type}</h4>${badge}</div>
          <p>${TYPE_HINTS[type]}${result.found ? ` 已填写 ${filled}/${result.fields.length} 个字段。` : ' 当前页面没有该类型。'}</p>
          ${table}
        </div>`;
    }).join('');

    const top = issues
      .slice()
      .sort((a, b) => T.severityRank[a.severity] - T.severityRank[b.severity])
      .slice(0, 3);
    document.getElementById('topIssues').innerHTML = top.length
      ? T.issueListHtml(top)
      : '<li class="issue-none">没有需要优先处理的问题。</li>';

    document.getElementById('allIssues').innerHTML = issues.length
      ? T.issueListHtml(issues)
      : '<li class="issue-none">没有发现问题。</li>';

    const snippetTypes = SUPPORTED.filter((type) => data.results[type].snippet);
    document.getElementById('fixSnippets').innerHTML = snippetTypes.length
      ? snippetTypes.map((type) => {
        const id = `snippet-${type.toLowerCase()}`;
        return `
          <div class="snippet-block">
            <div class="snippet-head">
              <h4>${type}</h4>
              <button type="button" class="btn" data-copy-target="${id}">复制模板</button>
            </div>
            <p class="snippet-note">按页面已识别到的值预填；标注“请填写”的字段需要替换。没有真实评价时，不要添加 aggregateRating。</p>
            <pre id="${id}">${T.escapeHtml(JSON.stringify(snippetFor(type, data), null, 2))}</pre>
          </div>`;
      }).join('')
      : '<p>当前没有需要生成的修复模板。</p>';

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
