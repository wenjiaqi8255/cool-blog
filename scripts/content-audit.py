#!/usr/bin/env python3
"""Generate a read-only content inventory from the pre-refresh JSON backup.

Usage: python3 -I scripts/content-audit.py > docs/content/2026-12-inventory.md
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKUP = ROOT / "backups/2026-12-pre-refresh/articles.json"


def chars(value: str | None) -> int:
    return len(value or "")


def flags_for(article: dict) -> list[str]:
    body = article.get("body") or ""
    slug = article.get("slug") or ""
    excerpt = (article.get("excerpt") or "").strip()
    image = (article.get("image") or "").strip()
    tags = article.get("tags") or []
    flags: list[str] = []

    if re.fullmatch(r"article-\d+", slug):
        flags.append("slug:auto")
    if slug.startswith("-") or slug.endswith("-") or "---" in slug:
        flags.append("slug:bad-edge")
    if not excerpt:
        flags.append("excerpt:missing")
    if not tags:
        flags.append("tags:missing")
    if not image:
        flags.append("image:missing")
    elif not image.startswith(("http://", "https://")) and not image.startswith("/images/"):
        flags.append("image:bare-filename")
    if "<aside>" in body:
        flags.append("artifact:aside")
    if "<figure" in body:
        flags.append("artifact:figure")
    if "%E2%80%94" in body:
        flags.append("artifact:encoded-emdash")
    if "状态：草稿" in body or "状态: 草稿" in body:
        flags.append("artifact:draft-status")
    if "<img" in body or "![" in body or "/images/" in body:
        flags.append("body:has-image-ref")
    if chars(body) < 600:
        flags.append("length:short")
    if chars(body) > 8000:
        flags.append("length:long")
    return flags


def row(article: dict, action: str = "") -> str:
    tags = ", ".join(article.get("tags") or []) or "-"
    flags = ", ".join(flags_for(article)) or "-"
    title = (article.get("title") or "").replace("|", "\\|")
    return (
        f"| {article['id']} | {article['date'][:10]} | `{article['slug']}` | {title} | "
        f"{chars(article.get('body'))} | {tags} | {flags} | {action} |"
    )


DRAFT_ACTIONS = {
    13: "发布：补全 DataMate 系列第 3 篇",
    21: "发布：JobbAI MLOps 系列 #1",
    22: "发布：JobbAI MLOps 系列 #2",
    23: "发布：JobbAI MLOps 系列 #3 / 架构变更",
    24: "合并进 SwiftUI 系列",
    25: "作者决定：归档或发布为嵌入式教程",
    26: "发布：Supabase + Python 独立技术文",
    27: "发布：Docker 跨架构独立技术文",
    28: "合并进 SwiftUI 系列",
    30: "发布：AI 流式加载 UX 独立文章",
    31: "合并进 SwiftUI 系列",
    32: "合并进 SwiftUI 系列",
    62: "发布：结构化搜索 UI 独立技术文",
    93: "归档：学术综述，与博客主线不符",
    96: "删除：测试数据",
    97: "合并进已发布 GSD 文章",
    108: "发布：地图应用 Fallback 独立技术文",
}

EXTERNAL = [
    ("self-brand", "content/drafts/2026-09-09-小红书-ai-ui学生作业感.md", "小红书渠道稿；不重复发博客"),
    ("self-brand", "content/drafts/2026-09-12-小红书-完美主义记账法.md", "标题待定；可发小红书，不进本轮博客系列"),
    ("self-brand", "content/drafts/2026-09-17-blog-改进的单位是什么.md", "并入《写下来不等于学会》，v8 归档"),
    ("self-brand", "content/drafts/2026-09-18-blog-上下文的出处-理论总纲-试写.md", "被 v3/v6 吸收，归档"),
    ("self-brand", "content/drafts/2026-09-18-blog-上下文的出处-理论总纲-试写-v3.md", "并入《信息不带来历》"),
    ("self-brand", "content/drafts/2026-09-18-blog-信息不带来历-试写-v6.md", "系列 #1 底稿"),
    ("self-brand", "content/drafts/2026-09-18-blog-历史与上下文-篇一出处-试写.md", "系列 #5 底稿"),
    ("self-brand", "content/drafts/2026-09-18-blog-记忆的考卷在未来-试写-v4.md", "系列 #2 底稿"),
    ("claude-obsidian", "drafts/2026-11-24-blog-写下来不等于学会.md", "系列 #4 底稿"),
    ("claude-obsidian", "drafts/2026-11-24-blog-检验的经济学.md", "系列 #3 底稿"),
    ("claude-obsidian", "drafts/2026-12-02-夜间定价与Agent错峰调度调研.md", "系列后单独发"),
    ("claude-obsidian", "drafts/always-on-agents-industry-survey.html", "需转 Markdown，另开一篇"),
    ("claude-obsidian", "drafts/RSI场地研究/编目-v1.md", "研究素材，不发布"),
]


def main() -> None:
    rows = json.loads(BACKUP.read_text())
    live = [r for r in rows if not r.get("deleted_at")]
    published = sorted(
        [r for r in live if r["status"] == "published"],
        key=lambda r: r["date"],
        reverse=True,
    )
    drafts = sorted(
        [r for r in live if r["status"] == "draft"],
        key=lambda r: r["date"],
        reverse=True,
    )

    print("# 2026-12 内容盘点")
    print()
    print("> 只读盘点，生成自 `backups/2026-12-pre-refresh/articles.json`。")
    print()
    print("## 摘要")
    print()
    print(f"- 非删除文章：{len(live)} 篇")
    print(f"- 已发布：{len(published)} 篇")
    print(f"- 草稿：{len(drafts)} 篇")
    print(f"- 已软删除：{len(rows) - len(live)} 篇")
    print()
    print("### 标签词频")
    print()
    tag_counts = Counter(tag for r in live for tag in (r.get("tags") or []))
    for tag, count in tag_counts.most_common():
        print(f"- `{tag}`: {count}")
    print()

    print("## 已发布文章")
    print()
    print("| id | 日期 | slug | 标题 | 字数 | 标签 | 问题 | 建议 |")
    print("|---|---|---|---|---|---|---|---|")
    for article in published:
        print(row(article, "修硬伤"))
    print()

    print("## 草稿")
    print()
    print("| id | 日期 | slug | 标题 | 字数 | 标签 | 问题 | 建议 |")
    print("|---|---|---|---|---|---|---|---|")
    for article in drafts:
        print(row(article, DRAFT_ACTIONS.get(article["id"], "待定")))
    print()

    print("## 外部候选稿")
    print()
    print("| 来源 | 文件 | 字数 | 建议 |")
    print("|---|---|---|---|")
    base = Path("/Users/wenjiaqi/Downloads")
    for source, rel, action in EXTERNAL:
        path = base / source / rel
        size = chars(path.read_text(encoding="utf-8")) if path.exists() else 0
        print(f"| {source} | `{rel}` | {size} | {action} |")
    print()

    print("## 重点问题")
    print()
    bad_slugs = [r["slug"] for r in live if "slug:auto" in flags_for(r) or "slug:bad-edge" in flags_for(r)]
    bare_images = [r["slug"] for r in live if "image:bare-filename" in flags_for(r)]
    aside = [r["slug"] for r in live if "artifact:aside" in flags_for(r)]
    encoded = [r["slug"] for r in live if "artifact:encoded-emdash" in flags_for(r)]
    draft_status = [r["slug"] for r in live if "artifact:draft-status" in flags_for(r)]
    print(f"- 坏 slug：{len(bad_slugs)} 篇 — {', '.join(f'`{s}`' for s in bad_slugs)}")
    print(f"- 裸文件名图片：{len(bare_images)} 篇 — {', '.join(f'`{s}`' for s in bare_images)}")
    print(f"- `<aside>` 残留：{len(aside)} 篇 — {', '.join(f'`{s}`' for s in aside)}")
    print(f"- `%E2%80%94` 残留：{len(encoded)} 篇 — {', '.join(f'`{s}`' for s in encoded)}")
    print(f"- 正文“状态：草稿”：{len(draft_status)} 篇 — {', '.join(f'`{s}`' for s in draft_status)}")


if __name__ == "__main__":
    main()