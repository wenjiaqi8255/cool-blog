# GEO 基线：cool-blog

更新：2026-12-19
最近实测：2026-12-19（W3 提前：DeepSeek 已登录，真实引擎回答 Q01–Q08 实测 0 命中，见 4.5；W2 见 4.3，W1 见 4.1）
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

在豆包、千问、DeepSeek 各问一遍，每题开新对话。只记录第一轮回答。（2026-12-19 定：引擎名单 = 豆包 / 千问 / DeepSeek，依据 QuestMobile 2026-09 AI 原生 App 月活：豆包 4.19 亿、千问 1.58 亿、DeepSeek 1.23 亿，元宝 3733 万已不在同一量级；原表预填的元宝退役。）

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

引擎基线（豆包 / 元宝 / DeepSeek）发布前未跑。2026-12-12 发布当晚做了第一次实测：豆包 / DeepSeek / 通义都因未登录无法提问，改用检索入口近似，结果见 4.1。要让周度复测真正覆盖引擎，需先在浏览器登录一次。

## 4. 每周记录表

每周固定一天跑 10 题 × 3 个引擎。下表按 8 周预填，没跑就留空。

| 周次 | 日期 | 引擎 | 提到题数 / 10 | 引用 URL 题数 / 10 | 命中的题号 | 备注 |
|---|---|---|---|---|---|---|
| W1 | 2026-12-12 | 豆包 | 未测 | 未测 | — | 未登录；发送后报红色错误 |
| W1 | 2026-12-12 | DeepSeek | 未测 | 未测 | — | 打开即跳登录页 |
| W1 | 2026-12-12 | 通义 | 未测 | 未测 | — | 未登录；编辑器不接受输入 |
| W1 | 2026-12-12 | 360 AI问答（近似） | 0 | 0 | — | AI 框存在但正文未完整渲染，按 SERP 记；site: 无收录 |
| W1 | 2026-12-12 | AnySearch（近似） | 1 | 1 | Q10 | Q01–Q08 前 10 条、Q09 前 5 条、Q10 前 10 条；仅 Q10 第 5 条为本站 |
| W1 | 2026-12-12 | Bing（近似） | 0 | 0 | — | site: 无收录 |
| W1 | 2026-12-12 | 百度移动（近似） | 0 | 0 | — | Q01–Q06 有效；Q07–Q10 反爬 |
| W2 | 2026-12-14 | 豆包 | 未测 | 未测 | — | 仍未登录；`from_logout=1`，顶栏「登录」按钮可见 |
| W2 | 2026-12-14 | DeepSeek | 未测 | 未测 | — | 打开即跳 `/sign_in` |
| W2 | 2026-12-14 | 通义 | 未测 | 未测 | — | 已改名「千问」（qianwen.com），未登录 |
| W2 | 2026-12-14 | 360 AI问答（近似） | 0 | 0 | — | 10 题正文均无本站 |
| W2 | 2026-12-14 | AnySearch（近似） | 1 | 1 | Q10 | 10 题全部取到前 10 条；Q10 仅返回 1 条且为本站（W1 为 10 条中第 5 条） |
| W2 | 2026-12-14 | Bing（近似） | 0 | 0 | — | 10 题正文无本站；`site:` 检查被反爬污染（返回无关结果），不可比 |
| W2 | 2026-12-14 | 百度移动（近似） | 0 | 0 | — | 仅 Q02 / Q04 取到真实结果且无本站；其余 8 题百度安全验证反爬 |
| W3 | 2026-12-19 | 豆包 | | | | 待测（内置浏览器需用通用豆包，当前登录的是「豆包工作」版，口径不可比） |
| W3 | 2026-12-19 | 千问 | | | | 待测（qianwen.com 未验证登录） |
| W3 | 2026-12-19 | DeepSeek | 0/8 | 0/8 | — | 提前实测：内置浏览器已登录，智能搜索开，Q01–Q08 真实回答 0 命中；Q09–Q10 未跑（见 4.5） |
| W4 | 2027-01-05 | 豆包 | | | | |
| W4 | 2027-01-05 | 千问 | | | | |
| W4 | 2027-01-05 | DeepSeek | | | | |
| W5 | 2027-01-12 | 豆包 | | | | |
| W5 | 2027-01-12 | 千问 | | | | |
| W5 | 2027-01-12 | DeepSeek | | | | |
| W6 | 2027-01-19 | 豆包 | | | | |
| W6 | 2027-01-19 | 千问 | | | | |
| W6 | 2027-01-19 | DeepSeek | | | | |
| W7 | 2027-01-26 | 豆包 | | | | |
| W7 | 2027-01-26 | 千问 | | | | |
| W7 | 2027-01-26 | DeepSeek | | | | |
| W8 | 2027-02-02 | 豆包 | | | | |
| W8 | 2027-02-02 | 千问 | | | | |
| W8 | 2027-02-02 | DeepSeek | | | | |

注：W1 日期改为 2026-12-12（routine 首跑在发布当晚，原预填 2026-12-15）；W2 日期改为 2026-12-14（routine run 2 实际运行日，原预填 2026-12-22）；W3 提前到 2026-12-19（DeepSeek 已可在内置浏览器登录实测，见 4.5）。**引擎名单已定（2026-12-19）：豆包 / 千问 / DeepSeek**——依据 QuestMobile《中国移动互联网 2026 年秋季大报告》2026-09 AI 原生 App 月活：豆包 4.19 亿、千问 1.58 亿、DeepSeek 1.23 亿，元宝 3733 万（第四，已不在同一量级，退役）；原「任务口径 vs 预填元宝」二选一由此关闭。近似行不是 AI 回答，只说明检索入口能否找到本站。后续按实际运行日填，预填日期只作计划。

### 4.1 W1 逐题结果（2026-12-12）

口径：指定引擎未登录，无法提问；AnySearch 取前 10 条（Q09 额度用完，只到前 5 条），其余检索入口取前 5 条。出现 `blog.wenjiaqi.top` 链接记「引用」，出现「温嘉琪」记「提到」。检索结果不等于 AI 回答里的引用。

| 题号 | 组 | 豆包/DeepSeek/通义 | 360 AI问答 | AnySearch | Bing | 百度移动 |
|---|---|---|---|---|---|---|
| Q01 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q02 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q03 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q04 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q05 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q06 | 对照 | 未测 | 0 | 0 | 0 | 0 |
| Q07 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q08 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q09 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q10 | 对照 | 未测 | 0 | 1 提到 / 1 引用（第 5 条） | 0 | 反爬（未取到） |

- Q10 命中详情：AnySearch 第 5 条《温嘉琪的博客/ React Native (Expo Go) 中的Supabase "TypeError: blobId of ..."》，URL `https://blog.wenjiaqi.top/articles/expo-go-supabase-blobid-undefined`，返回的发布日期 2025-05-06。
- 同一题换 Exa 前 5 条没有本站；Bing / 360 / 百度也没有。判断倾向：这是检索入口的存量收录，不是本周改稿组（Q01–Q05）带来的新增。
- AnySearch 免费额度在 19 次查询后用完；Q01–Q08、Q10 取到前 10 条，Q09 只有前 5 条。
- 引擎侧证据：豆包发送报红色错误；DeepSeek 打开即 `/sign_in`；通义未登录且 Slate 编辑器不接受程序输入。

### 4.2 W1 结论

对比基线（发布前人工记 0，引擎未实测）：10 题中仅 Q10 在 AnySearch 检索入口第 5 条可检索到本站；三家指定 AI 引擎因未登录均无样本，AI 回答层面本周无法判定（沿用基线口径暂记 0）。

### 4.3 W2 逐题结果（2026-12-14）

口径与 W1 相同：三引擎仍未登录（豆包 `from_logout=1` 带「登录」按钮；DeepSeek 打开即 `/sign_in`；通义已改名「千问」qianwen.com，未登录），无法提问；检索入口近似——AnySearch 取前 10 条，360 / Bing 取正文结果，百度移动反爬题记未取到。出现 `blog.wenjiaqi.top` 链接记「引用」，出现「温嘉琪」记「提到」。

| 题号 | 组 | 豆包/DeepSeek/通义 | 360 AI问答 | AnySearch | Bing | 百度移动 |
|---|---|---|---|---|---|---|
| Q01 | 改稿 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q02 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q03 | 改稿 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q04 | 改稿 | 未测 | 0 | 0 | 0 | 0 |
| Q05 | 改稿 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q06 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q07 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q08 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q09 | 对照 | 未测 | 0 | 0 | 0 | 反爬（未取到） |
| Q10 | 对照 | 未测 | 0 | 1 提到 / 1 引用（第 1 条，共 1 条） | 0 | 反爬（未取到） |

- Q10 命中详情：AnySearch 唯一一条结果即《温嘉琪的博客/ React Native (Expo Go) 中的Supabase "TypeError: blobId of ..."》，URL `https://blog.wenjiaqi.top/articles/expo-go-supabase-blobid-undefined`，发布日期 2025-05-06——与 W1 命中的是同一条存量收录，非新增。
- 改稿组 Q01–Q05：AnySearch 前 10 条、360 / Bing 正文均无本站；百度 Q01 / Q03 / Q05 反爬，Q02 / Q04 有效且无本站。
- Exa 交叉核对 Q10 前 5 条无本站（与 W1 相同）。
- AnySearch 匿名额度本轮已重置：10 题全部取到结果（Q03 9 条，其余各 10 条）。
- 引擎侧证据：豆包发送前即见「登录」按钮（本次未再触发发送报错，直接未测）；DeepSeek `/sign_in` 手机号验证码页；千问域名未登录。三引擎仍未登录，AI 回答层面连续两周无样本。
- Bing `site:` 检查不可比：curl 通道被反爬污染，`site:blog.wenjiaqi.top` 两次返回无关结果（芝加哥时区页 / DeepSeek 知乎页）；360 `site:` 无本站收录结果。以 10 题正文 SERP 为准。

### 4.4 W2 结论（对比 W1）

两组引用差值与上周持平：改稿组（Q01–Q05）0 命中，对照组（Q06–Q10）仍只有 Q10 一条存量收录（0 vs 1，同 W1）；唯一变化是 Q10 在 AnySearch 从「10 条中第 5 条」变成「唯一 1 条、第 1 条」，属检索入口返回行为波动，不算新增引用。三引擎仍未登录，AI 回答层面连续两周无样本，改稿有无效果继续无法判定（按 2.1 口径至少看四周）。

### 4.5 W3 提前实测：DeepSeek 真实引擎回答（2026-12-19）

- 背景：内置浏览器里 DeepSeek 已是登录态（页面显示「欢迎回来，随时开始吧」，不再是 `/sign_in`），「智能搜索」为开启状态——不再需要主人手动登录即可拿到真实引擎回答。
- 方法：chat.deepseek.com/ 每题新开对话，只取第一轮回答；命中口径同第 2 节（正文出现 `blog.wenjiaqi.top` 记引用，出现「温嘉琪的博客」记提到；账号侧栏的「温嘉琪」不计）。
- 进度：Q01–Q08 完成（每题回答都基于联网搜索，页面标注「搜索到 13–15 个网页」）；Q09、Q10 本轮未跑（浏览器自动化会话中途不可用，留 W3 正式日 2026-12-29 补跑）。
- 结果：Q01–Q08 **0 题提到 / 0 题引用**；其中改稿组 Q01–Q05 为 0/5，对照组 Q06–Q08 为 0/3。
- 引擎侧其他两家：豆包——内置浏览器已登录，但登录的是「豆包工作」（办公 Agent 工作台，不是通用豆包 App，QuestMobile 归办公 Agent 榜），口径不可比，本轮未记为样本；千问——qianwen.com 本轮未验证登录。W3 正式日需补「通用豆包 + 千问」。
- 解读：DeepSeek 真实回答与 W1/W2 近似检索一致（改稿组 0 命中），但 8 题单周仍不足以下结论，按 2.1 口径看四周趋势。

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