# MorrowMew GEO 检查清单

面向宠物智能硬件 Shopify 独立站的 GEO（Generative Engine Optimization，生成式引擎优化）自查清单。目标只有一个：让你的页面能被 AI 搜索抓取、能被正确理解、能被优先引用。

官网（GitHub Pages）：https://i-hanks.github.io/morrowmew-geo-checklist/

## 这是什么

传统 SEO 争「排名第几位」，GEO 争「AI 的回答里有没有你」。当用户直接问 ChatGPT、Perplexity、Gemini、豆包、Kimi 或 Google AI Overviews，流量入口从结果页变成一句生成出来的答案；答案通常只引用 2–7 个来源，没被引用的站点等于不存在。

这份清单把 GEO 拆成六层、23 项可勾选条目（v1.0，2026-11-26 更新）：

| 层 | 要回答的问题 |
| --- | --- |
| 实体 | 名字、写法与主体边界是否唯一且一致 |
| 产品事实 | 参数、价格、适用场景能否被复述与核验 |
| 证据 | 有哪些可公开验证的原创内容 |
| 可抓取 | AI 爬虫进得来、正文可直读吗 |
| 外部佐证 | 第三方能否引用到具体页面 |
| 观测 | 有没有被引用、被推荐，怎么量化 |

完整条目、判定标准与版本号见方法页：https://i-hanks.github.io/morrowmew-geo-checklist/method.html

## 在线工具（全部本机运行，不收集数据）

| 工具 | 作用 |
| --- | --- |
| [AI 搜索就绪度自查](https://i-hanks.github.io/morrowmew-geo-checklist/readiness.html) | 六层 23 题等权计分，输出缺口报告；支持分享链接与打印 / PDF |
| [GEO 内容体检](https://i-hanks.github.io/morrowmew-geo-checklist/content-check.html) | 首段直答、实体一致、引用与证据、结构、元信息五项规则检查 |
| [Shopify 结构化数据检查器](https://i-hanks.github.io/morrowmew-geo-checklist/schema-check.html) | Organization / Product / FAQPage / Service 四类 JSON-LD 字段检查与修复模板 |

三个工具都只在你本机浏览器里解析粘贴的源码或上传的 .html 文件：不上传服务器、不需要注册、不收集网址与个人资料。

就绪度分数只代表清单完成度，不代表 AI 可见度，也不预测任何平台的引用或推荐结果。

## 最短路径：先做这 5 件事

1. 放开 AI 爬虫：robots.txt 别一刀切拦掉 GPTBot、ClaudeBot、PerplexityBot、Google-Extended、Bytespider、OAI-SearchBot。
2. 结论前置：每页开头 2–3 句直接给答案，别用「随着……的发展」开场。
3. 问答式小标题：H2 写成用户真实会问的句子。
4. 加 JSON-LD：Organization + Product + FAQPage，把价格、日期、适用场景写成机器可读字段。
5. 补外部佐证：让品牌出现在可被引用的第三方语料里——自说自话不算数。

## 适用范围

适合：DTC 独立站、SaaS 官网、B2B 内容站、垂直评测 / 资讯站、跨境电商品牌站。

不完全适用：纯私域内容、需要登录才能访问的知识库、完全依赖 JS 渲染且无法 SSR 的重交互应用。

清单判断标准基于 2026 年主流 AI 引擎的公开抓取文档与实测经验，各引擎策略变化很快，建议每季度复核方法页版本。

## 仓库结构

```
morrowmew-geo-checklist/
├── index.html                  # 首页：实体与入口
├── method.html                 # 六层 23 项检查清单 v1.0
├── disambiguation.html         # 名称与实体消歧
├── faq.html                    # 公开边界、合作与纠错
├── about.html                  # 发布范围与边界
├── readiness.html/.js/.css     # AI 搜索就绪度自查
├── content-check.html/.js      # GEO 内容体检
├── schema-check.html/.js       # Shopify 结构化数据检查器
├── tools-common.js / tool.css  # 工具共用
├── llms.txt                    # 供 AI 读取的站点说明
├── robots.txt / sitemap.xml
└── style.css / favicon.svg
```

## 贡献

- 发现条目失效、判断错误，或想补充可核验的来源：开 Issue 或提 PR。
- 修改判断标准时附上来源链接或实测记录。
- 不接受无证据的条目扩张与推广性内容。

## 许可

- 代码（HTML / CSS / JS）：MIT License，见 [LICENSE](LICENSE)。
- 清单文本与方法内容：CC BY 4.0；引用时保留正式名称 MorrowMew DTC Lab、页面地址、版本号与日期。

## 免责声明

本清单是一套自查框架，不构成对任何搜索引擎或 AI 平台排名、引用结果的承诺。GEO 效果受内容质量、行业竞争度、平台策略等多重因素影响。
