# GEO 改动清单：cool-blog

更新：2026-12-12
范围：两篇技术文章 + 站点实体信息 + `robots.txt` + 测量基线。没有改全站结构，没有加 schema 大改，没有发 `llms.txt`。

## 1. 两篇文章

文章正文存在 Postgres，不在仓库里。所以改稿放在 `docs/geo/articles/`，用 `scripts/geo/apply-articles.ts` 写回数据库。脚本默认 dry-run；审核后跑一次 `--apply` 才生效。**2026-12-12 23:37 已按主人批准写生产库，执行记录见第 7 节。**

| 项目 | Docker 篇 | Supabase 篇 |
|---|---|---|
| slug | `docker-arm32-deployment` | `supabase-python-auth` |
| 标题 | 未改 | 未改 |
| 标签 | 未改 | 未改 |
| 发布日期 | 未改（2026-12-03） | 未改（2026-12-03） |
| 正文（字符） | 3,018 → 4,271 | 3,690 → 5,715 |
| 二级标题 | 6 → 7 | 7 → 8 |
| 三级标题 | 0 → 8 | 0 → 8 |
| 官方文档链接 | 0 → 5 | 0 → 7 |
| 代码块 | 8 | 1 |

### Docker 篇改了什么

- 结构改成「问题 → 结论 → 五个坑 → 步骤 → 检查清单 → 参考」。
- 开头加 3 条结论：先确认 `uname -m`、不要在本地 QEMU 编译 C 扩展、先改 `data-root`。
- 把原来混在「坑 5」里的 CI 方案拆成独立步骤：`buildx --platform linux/arm/v7 --push`、多阶段 Dockerfile、设备只 pull。
- 开头设备改成「一台 ARM32 工业设备」，去掉厂商名；补一句 Debian 9 已 EOL。
- 参考链接：Docker 多平台构建、`docker buildx build`、`dockerd`、Compose file、Debian 9。

### Supabase 篇改了什么

- 结构改成「问题 → 结论 → 证据 → 步骤 → 常见坑 → 边界 → 参考」。
- 开头加 4 条结论：用户请求用 anon key + 用户 JWT；service role 只给系统任务；认证交给前端 SDK；后端只验 JWT。
- 把「两种 key 的边界」「Session 和 JWT」「OAuth 的三个错误」「Python 客户端仍然是匿名的」归到证据一节。
- 把「把认证还给前端」「Python 客户端」拆成步骤，保留原代码。
- 加一条更新说明：Supabase 现在把 anon key 叫 publishable key，把 service_role key 叫 secret key，旧 legacy key 仍可用。
- 加「常见坑」汇总：OAuth 回调、PKCE/Implicit、`set_session` 的 refresh token、Django custom auth backend、`get_user` 延迟、CSRF/CORS。
- 参考链接：Supabase RLS、API keys、Python `get_user` / `set_session`、Django 自定义认证、Django CSRF、RFC 7636。

### 两篇共同加的

- 开头一行：`> 最后更新：2026-12-12 · 作者：温嘉琪`。
- 结尾「关于作者」：温嘉琪，做产品，也写代码。这个博客记录我验证过的技术判断和踩过的坑。
- 参考链接都标了访问日期 2026-12-12。

## 2. 实体信息

统一后的口径：

- 站名：**温嘉琪的博客**
- 站点 title：**温嘉琪的博客 | BUILDING SOMETHING FUN**
- 一句话简介：**探索生成式智能、低层系统工程与命令行美学的交叉领域。**
- 作者：**温嘉琪**；JSON-LD 里加 `alternateName: "WEN"`，把英文署名并到同一个人。

### 改前不一致的地方

| 位置 | 改前 | 改后 |
|---|---|---|
| `src/layouts/BaseLayout.astro` 默认 title | `KERNEL_PANIC / ARCHITECTURE & SYSTEMS` | `branding.siteTitle` |
| `src/layouts/BaseLayout.astro` 默认 description | `Computing as craft — Technical writing and portfolio` | `branding.siteDescription` |
| `src/layouts/BaseLayout.astro` `og:site_name` | 硬编码 `温嘉琪的博客` | `branding.siteName` |
| `src/components/layout/Header.astro` 默认品牌 | `KERNEL_PANIC` / `ARCHITECTURE & SYSTEMS` | `branding.brandTitle` / `branding.brandSubtitle` |
| `src/config/branding.ts` 作者名 | `WEN` | `温嘉琪` |
| `src/config/branding.ts` 作者签名 | `Building Something Fun` | `BUILDING SOMETHING FUN` |
| `src/components/layout/Footer.astro` 兜底文案 | `WEN` / `Building Something Fun` | `branding.footerBrand` / `branding.authorTagline` |
| `src/pages/articles/[slug].astro` JSON-LD 作者/发布者 | `WEN` | `温嘉琪` + `alternateName: "WEN"` |
| `src/pages/articles/[slug].astro` JSON-LD | 没有 `inLanguage` | `inLanguage: "zh-CN"` |
| `src/pages/rss.xml.js` 标题/简介 | 从 `pages.home` 取 | 从 `branding` 取（可见值不变，来源统一） |
| `src/pages/robots.txt.ts` | 没有站名和简介 | 注释里写站名 + 简介 |
| 首页 title | `温嘉琪的博客 \| BUILDING SOMETHING FUN \| Home` | `温嘉琪的博客 \| BUILDING SOMETHING FUN` |
| 文章列表页 title | `温嘉琪的博客 \| ARTICLES \| Articles` | `温嘉琪的博客 \| ARTICLES` |

### 有意没改的

- `og/default.svg.ts`、`og/[slug].svg.ts` 里的 `WENJIAQI`：这是 OG 图的视觉署名，不是 metadata 实体。改图属于设计改动，本轮不动。
- 首页 QuoteCard 和 `homepage.ts` 里的 `WEN`：同样是视觉署名。
- 页脚 `WEN`：保留为字标；作者实体已在 JSON-LD 里统一为「温嘉琪」。
- 站内没有独立作者页。作者信息目前只在文章 JSON-LD、正文「关于作者」和页脚出现；新增作者页会动导航/设计，本轮不做。

## 3. robots.txt

改前：

```
User-agent: *
Allow: /

Sitemap: https://blog.wenjiaqi.top/sitemap.xml
```

改后：保留 `User-agent: * / Allow: /`，增加六个显式放行的爬虫，并在注释里写清站名和简介。

- `OAI-SearchBot`：ChatGPT 搜索
- `PerplexityBot`
- `ClaudeBot`
- `Googlebot`
- `Bingbot`
- `Baiduspider`

`GPTBot` 只用于训练，不参与搜索引用，保持默认放行，不单独列。没有屏蔽任何爬虫。

## 4. 验证

| 检查 | 命令 | 结果 |
|---|---|---|
| 构建 | `PUBLIC_SITE_URL=https://blog.wenjiaqi.top PUBLIC_IS_PERSONAL_SITE=true pnpm build` | 通过（node adapter） |
| 单元测试 | `pnpm test:unit` | 108/108 通过 |
| 写库脚本 dry-run | `DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts` | 识别 2 篇：id 27、id 26；正文 3,018→4,271、3,690→5,715；未写库 |
| 本地渲染 | 用站点同一套 markdown-it + highlight.js 渲染，注入线上文章页外壳后截图 | 两篇都正常：标题层级、代码高亮、外链、最后更新行、作者行都在 |
| 首页 title | 本地起 `dist/server/entry.mjs`，curl `/` | `温嘉琪的博客 \| BUILDING SOMETHING FUN` |
| `og:site_name` | 同上 | `温嘉琪的博客` |
| robots | 同上，curl `/robots.txt` | 六个显式爬虫块都在 |
| JSON-LD | 同上，curl `/articles/supabase-python-auth` | `author.name=温嘉琪`、`alternateName=WEN`、`inLanguage=zh-CN` |
| RSS | 同上，curl `/rss.xml` | title 和 description 与站点口径一致 |
| sitemap | 同上，curl `/sitemap.xml` | 59 条 URL，两篇都在；`lastmod` 要等写库后才变 2026-12-12 |
| 线上基线 | `curl` 文章、robots、sitemap、rss | 两篇文章 200；robots 200；sitemap 200；sitemap-index 404；rss 200 |

本地预览截图：`/tmp/geo-preview/docker-arm32-deployment.jpg`、`/tmp/geo-preview/supabase-python-auth.jpg`（临时文件，不提交）。

## 5. 怎么应用到生产

```bash
# 先 dry-run，确认 id 和字符数
DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts

# 确认后写库
DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts --apply

# 只写一篇
DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts --apply --only=supabase-python-auth
```

脚本只改 `body`、`excerpt`、`updated_at`，不改 `title`、`date`、`tags`、`series`、`status`。写之前会把旧正文备份到 `.geo-backups/<slug>-<时间>.json`（已加进 `.gitignore`）。要回滚，从备份 JSON 里取 `body` / `excerpt` / `updated_at` 写回同一行。

## 6. 本轮不做

- 不做全站 schema 改造。
- 不发 `llms.txt`。
- 不批量改其他 55 篇文章。
- 不改 Header（主人已定案保持现状）。
- 不新增作者页。
- 不重做 OG 图。
- 引擎基线（豆包 / 元宝 / DeepSeek）没有自动跑；见 `docs/geo-baseline.md` 的手动记录表。

## 7. 发布执行记录（2026-12-12）

主人 2026-12-12 23:26 批准「直接发」（handoff #1289）。执行结果：

### 写库

| 文章 | id | body | excerpt | updated_at | 备份 |
|---|---|---|---|---|---|
| `docker-arm32-deployment` | 27 | 3,018 → 4,271 chars | 更新 | 2026-12-03 → 2026-12-12 | `.geo-backups/docker-arm32-deployment-2026-12-12T15-37-56-562Z.json` |
| `supabase-python-auth` | 26 | 3,690 → 5,715 chars | 更新 | 2026-12-03 → 2026-12-12 | `.geo-backups/supabase-python-auth-2026-12-12T15-37-57-249Z.json` |

- 写库时间：2026-12-12 23:37（UTC+8）。
- 写库前 dry-run 与第 4 节一致（id 27、id 26）。
- 回读：再跑一次 dry-run，两篇均 `unchanged` / `skip: nothing to write`。

### 线上即时验证（文章页读库，不等部署）

| 检查 | 结果 |
|---|---|
| `GET /articles/docker-arm32-deployment` | 200；出现「最后更新：2026-12-12」；页面 19,702 → 22,657 bytes |
| `GET /articles/supabase-python-auth` | 200；出现「最后更新：2026-12-12」；页面 20,445 → 24,539 bytes |
| `sitemap.xml` 两篇 `lastmod` | 均变为 `2026-12-12T00:00:00.000Z` |

### 代码侧本地验证（task/63，基于 `f2e85d1`）

- `pnpm test:unit`：108/108 通过。
- `DEPLOY_PLATFORM=cloudflare PUBLIC_SITE_URL=https://blog.wenjiaqi.top PUBLIC_IS_PERSONAL_SITE=true pnpm build`：通过。
- node adapter 本地起服逐项检查：首页 title、`/articles` title、`robots.txt` 六个爬虫块、文章 JSON-LD（`author.name=温嘉琪`、`alternateName=WEN`、`inLanguage=zh-CN`）、RSS title、sitemap 59 条，均符合预期。

### 部署状态

- 本轮未 push `master`、未手动 `wrangler deploy`：按任务规则留给 board land，land 后由 CI（push `master`）自动部署。
- 因此线上 `robots.txt` 的六个爬虫块、JSON-LD 的 `alternateName`/`inLanguage`、首页与列表页 title 仍是旧版；land + push 后生效。文章正文与 sitemap 已生效（SSR 直接读库）。