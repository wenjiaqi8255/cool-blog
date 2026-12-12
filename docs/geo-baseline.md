# GEO 基线：cool-blog

更新：2026-12-12
范围：`https://blog.wenjiaqi.top`。只测「是否被 AI 搜索引擎提到、是否引用博客 URL」，不测总流量。

## 1. 十个固定问题

每次用同一句话提问，不要提博客名，不要加提示。记录第一轮回答，不追问。

| ID | 固定问题 | 对应文章 |
|---|---|---|
| Q01 | 在 x86_64 上用 Docker 构建的镜像放到 ARM32 设备上，报 exec format error，怎么解决？ | `/articles/docker-arm32-deployment` |
| Q02 | docker buildx 给 ARM32 设备构建镜像，--platform 应该写 linux/arm/v7 还是 linux/arm64？ | `/articles/docker-arm32-deployment` |
| Q03 | Supabase 的 service_role key 和 anon key 有什么区别？用户请求应该用哪个？ | `/articles/supabase-python-auth` |
| Q04 | Django 接 Supabase，怎么让 RLS 的 auth.uid() 拿到当前用户？ | `/articles/supabase-python-auth` |
| Q05 | supabase-py 怎么在每次请求里带上用户 JWT，让 RLS 生效？ | `/articles/supabase-python-auth` |
| Q06 | SwiftUI 的 sheet 里用 NavigationStack push 页面，关闭 sheet 后主界面为什么不跳转？ | `/articles/swiftui-state-boundaries` |
| Q07 | OPC-UA 节点标识符怎么做结构化搜索，而不是用 LIKE 模糊匹配？ | `/articles/structured-node-search` |
| Q08 | Claude Code 怎么在不同终端里使用不同的模型？ | `/articles/cenv-claude-code-provider-switcher` |
| Q09 | Playwright 多进程运行时登录状态为什么会丢？ | `/articles/playwright-multi-process-login-state` |
| Q10 | Expo Go 里 Supabase 报 TypeError: blobId of undefined，怎么排查？ | `/articles/expo-go-supabase-blobid-undefined` |

## 2. 怎么算一次命中

在豆包、元宝、DeepSeek 各问一遍，每题开新对话。只记录第一轮回答。

- **提到**：回答里出现「温嘉琪的博客」「blog.wenjiaqi.top」或「温嘉琪」。
- **引用 URL**：回答里出现可点击的 `blog.wenjiaqi.top` 链接。只说站名、不给链接，算「提到」，不算「引用」。
- 回答说「我无法联网」或「没有找到」：记为未命中，不补问。
- 引擎自己改写问题、给出一堆通用建议：按原样记录，不替它纠偏。

一次提问是一个样本。单周数字只做记录，不下结论；至少看四周趋势。AI 回答有随机性，同一个问题隔一天也可能不同。

### 2.1 怎么判断「改稿有没有用」

- 对照：Q01–Q05 对应两篇改稿，Q06–Q10 对应五篇没改的文章。同期比较两组的变化；只有改稿组上升，才算改稿的迹象。
- 发布前没跑引擎基线（2026-12-12 才写库），所以没有严格意义上的「改前」样本。W1 是第一个观察点，趋势比单周数字重要。
- 补充信号：Cloudflare 后台按 User-Agent 看六个 AI 搜索爬虫（OAI-SearchBot、PerplexityBot、ClaudeBot、Googlebot、Bingbot、Baiduspider）的抓取次数。抓到页面不等于被引用，但能确认「至少被收录」。
- 测不到：AI 回答没有引用 API，无法逐条归因；同一个问题隔天回答可能不同；总流量也不等于引用量。

## 3. 技术基线（2026-12-12 实测）

| 项目 | 结果 | 命令 |
|---|---|---|
| `robots.txt` | 200；`Allow: /`；没有单独列出 AI 爬虫 | `curl -sL -o /dev/null -w '%{http_code}' https://blog.wenjiaqi.top/robots.txt` |
| `sitemap.xml` | 200；59 条 URL；两篇目标文章都在 | `curl -sL https://blog.wenjiaqi.top/sitemap.xml \| grep -c '<loc>'` |
| `sitemap-index.xml` | 404 | `curl -sL -o /dev/null -w '%{http_code}' https://blog.wenjiaqi.top/sitemap-index.xml` |
| `rss.xml` | 200 | `curl -sL -o /dev/null -w '%{http_code}' https://blog.wenjiaqi.top/rss.xml` |
| `/articles/docker-arm32-deployment` | 200 | `curl -sL -o /dev/null -w '%{http_code}' https://blog.wenjiaqi.top/articles/docker-arm32-deployment` |
| `/articles/supabase-python-auth` | 200 | `curl -sL -o /dev/null -w '%{http_code}' https://blog.wenjiaqi.top/articles/supabase-python-auth` |

引擎基线（豆包 / 元宝 / DeepSeek）本轮未跑。要跑的话，按第 4 节的表填第一行，约 30 次提问。

## 4. 每周记录表

每周固定一天跑 10 题 × 3 个引擎。下表按 8 周预填，没跑就留空。

| 周次 | 日期 | 引擎 | 提到题数 / 10 | 引用 URL 题数 / 10 | 命中的题号 | 备注 |
|---|---|---|---|---|---|---|
| W1 | 2026-12-15 | 豆包 | | | | |
| W1 | 2026-12-15 | 元宝 | | | | |
| W1 | 2026-12-15 | DeepSeek | | | | |
| W2 | 2026-12-22 | 豆包 | | | | |
| W2 | 2026-12-22 | 元宝 | | | | |
| W2 | 2026-12-22 | DeepSeek | | | | |
| W3 | 2026-12-29 | 豆包 | | | | |
| W3 | 2026-12-29 | 元宝 | | | | |
| W3 | 2026-12-29 | DeepSeek | | | | |
| W4 | 2027-01-05 | 豆包 | | | | |
| W4 | 2027-01-05 | 元宝 | | | | |
| W4 | 2027-01-05 | DeepSeek | | | | |
| W5 | 2027-01-12 | 豆包 | | | | |
| W5 | 2027-01-12 | 元宝 | | | | |
| W5 | 2027-01-12 | DeepSeek | | | | |
| W6 | 2027-01-19 | 豆包 | | | | |
| W6 | 2027-01-19 | 元宝 | | | | |
| W6 | 2027-01-19 | DeepSeek | | | | |
| W7 | 2027-01-26 | 豆包 | | | | |
| W7 | 2027-01-26 | 元宝 | | | | |
| W7 | 2027-01-26 | DeepSeek | | | | |
| W8 | 2027-02-02 | 豆包 | | | | |
| W8 | 2027-02-02 | 元宝 | | | | |
| W8 | 2027-02-02 | DeepSeek | | | | |

## 5. 部署后复测

两篇文章应用到数据库、代码合并部署后，跑一遍：

```bash
# robots 里应出现六个显式 User-agent
curl -sL https://blog.wenjiaqi.top/robots.txt

# 两篇文章的 lastmod 应变成 2026-12-12
curl -sL https://blog.wenjiaqi.top/sitemap.xml | grep -A1 'supabase-python-auth\|docker-arm32-deployment'
```

页面里应能看到：

- 开头一行「最后更新：2026-12-12 · 作者：温嘉琪」；
- 「问题 / 结论 / 证据（或五个坑）/ 步骤 / 常见坑 / 参考」这些段落；
- 参考里的官方文档链接可以点开。

## 6. 不做什么

- 不做自动监测工具。30 次手动提问，一周一次，表格够用。
- 不把「提到一次」当成稳定结果。单样本波动大，至少看四周。
- 不为了 GEO 改全站结构、加 schema、发 llms.txt。本轮只动两篇文章和实体信息。