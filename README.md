MorrowMew GEO 检查清单
一套面向独立站、DTC 品牌与内容站点的 GEO（Generative Engine Optimization，生成式引擎优化） 自查清单。 目标只有一个：让你的页面能被 AI 搜索抓取、能被正确理解、能被优先引用

官网（GitHub Pages）：https://i-hanks.github.io/morrowmew-geo-checklist/

这是什么
传统 SEO 争的是「排名第几位」，GEO 争的是「AI 的回答里有没有你」。
当用户不再点开十个蓝色链接，而是直接问 ChatGPT、Perplexity、Gemini、豆包、Kimi 或 Google AI Overviews，流量的入口就从「搜索结果页」变成了「一句生成出来的答案」。答案里通常只引用 2–7 个来源——没被引用的站点，等于不存在。
这份清单把 GEO 拆成 7 个模块、共 40+ 个可勾选项，用来回答三个问题：
AI 能不能爬到我的内容？（可抓取性）
AI 能不能读懂并摘出结论？（可提取性）
AI 凭什么引用我而不是别人？（实体权威与外部提及）

快速开始
git clone https://github.com/<your-org>/morrowmew-geo-checklist.git
cd morrowmew-geo-checklist

打开 checklist.md，按模块逐条勾选当前站点的状态。
每个条目按 0 / 1 / 2 打分（见下方评分说明），汇总得到 GEO 健康分。
优先修复「P0」条目——这些是会直接导致 AI 完全看不到你的硬伤。
每季度复测一次，并记录 AI 引擎中的品牌提及变化。

七个模块
#
模块
核心问题
权重
1
抓取准入（Crawl Access）
AI 爬虫进得来吗？
20%
2
内容可提取性（Extractability）
关键信息是否「机器可摘」？
25%
3
结构化数据（Structured Data）
有没有把事实明确告诉引擎？
15%
4
实体与权威（Entity & Authority）
你是谁，凭什么信你？
15%
5
站外提及（Off-site Presence）
别人在哪提到你？
15%
6
监测与度量（Measurement）
有没有被引用，怎么量化？
10%
7
合规与风险（Compliance）
会不会被判定为低质/操纵？
5%

完整条目见 checklist.md。

评分说明
每条检查项按三档计分：
2 分：已完全满足，且有可验证的证据（日志、截图、结构化数据测试结果）
1 分：部分满足，或有实现但稳定性/覆盖面不足
0 分：未满足
GEO 健康分 = Σ（模块得分 / 模块满分 × 模块权重）× 100
参考区间：
85–100：AI 引用稳定，进入「默认候选来源」池
60–84：能被抓取和引用，但覆盖面窄，长尾问题拿不到
< 60：大概率在 AI 答案中不可见，优先补 P0

最短路径：先做这 5 件事
如果只想先拿到 80% 的收益，按这个顺序改：
放开 AI 爬虫：robots.txt 别一刀切拦掉 GPTBot、ClaudeBot、PerplexityBot、Google-Extended、Bytespider、OAI-SearchBot。
结论前置：每个页面开头 2–3 句直接给答案，别用「随着……的发展」开场。
问答式小标题：把 H2 写成用户真实会问的句子（"智能猫砂盆值得买吗？"而不是"产品优势"）。
加 JSON-LD：Organization + Product + FAQPage + Article，把价格、评分、日期写成机器可读字段。
补站外提及：让品牌出现在 Reddit、Quora、垂直评测站、行业目录和真实媒体报道里——AI 极依赖第三方语料，自说自话不算数。

目录结构
morrowmew-geo-checklist/
├── README.md              # 本文件
├── checklist.md           # 完整检查清单（可勾选）
├── scoring.md             # 评分细则与复测模板
├── templates/
│   ├── llms.txt           # llms.txt 模板
│   ├── robots-snippet.txt # 主流 AI 爬虫 UA 放行片段
│   └── jsonld-*.json      # 常用结构化数据示例
└── docs/
    ├── engine-matrix.md   # 各 AI 引擎的抓取与引用差异
    └── changelog.md


适用范围
适合：DTC 独立站、SaaS 官网、B2B 内容站、垂直评测/资讯站、跨境电商品牌站。
不完全适用：纯私域内容、需要登录才能访问的知识库、完全依赖 JS 渲染且无法 SSR 的重交互应用。
清单中的判断标准基于 2026 年主流 AI 引擎的公开抓取文档与实测经验。各引擎策略变化很快，建议每季度复核一次 docs/engine-matrix.md。
贡献
欢迎提交 PR 补充条目、修正失效判断：
Fork 本仓库并新建分支 feat/your-topic
保持条目格式统一：- [ ] **P0/P1/P2** 条目描述 → 判定标准
新增或修改判断标准时，附上来源链接或实测记录
提交 PR 并在描述中说明适用场景
详细规范见 CONTRIBUTING.md。

免责声明
本清单是一套自查框架，不构成对任何搜索引擎或 AI 平台排名、引用结果的承诺。GEO 效果受内容质量、行业竞争度、平台策略等多重因素影响。
