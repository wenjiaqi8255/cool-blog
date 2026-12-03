#!/usr/bin/env node
/**
 * Publish the 2026-12 product pitch articles.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/publish-product-articles.ts          # dry run
 *   dotenv -e .env -- tsx scripts/publish-product-articles.ts --apply
 *
 * Existing LivelyLearn / HoneyMoney rows are updated in place and get new slugs;
 * the old slugs are 301'd by src/middleware.ts.
 */

import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

type PublishConfig = {
  file: string;
  title: string;
  slug: string;
  oldSlug?: string;
  excerpt: string;
  tags: string[];
  image: string;
  imageAlt: string;
  imageAfter?: string;
};

const posts: PublishConfig[] = [
  {
    file: 'livelylearn-pitch-v3.md',
    title: 'LivelyLearn：两个 AI 在你面前聊天，然后你加入',
    slug: 'livelylearn',
    oldSlug: 'livelylearn-discord-bot',
    excerpt:
      '两个 AI 用目标语言聊一个真实场景，用户在关键点开口加入。第一版 Discord Bot 的反馈，和下一步要补的语音输入。',
    tags: ['Project', 'Product', 'AI', 'Language Learning'],
    image: '/images/articles/livelylearn/Conversation.png',
    imageAlt: 'LivelyLearn 的对话页',
    imageAfter: '我判断，打断会让初学者更不敢说；重述不让对话停下来，还给了正确输入。',
  },
  {
    file: 'honeymoney-pitch-v3.md',
    title: 'HoneyMoney：给每一笔支出算一个幸福成本',
    slug: 'honeymoney',
    oldSlug: 'honeymoney-happiness-accounting-app',
    excerpt:
      '记账时给每笔消费的幸福感打分，月底把价格和幸福感放在一起看。一个还没上线的产品，和它最大的评分成本。',
    tags: ['Project', 'Product', 'React Native'],
    image: '/images/articles/honeymoney/honeymoney-logo.png',
    imageAlt: 'HoneyMoney',
  },
  {
    file: 'hummy-pitch-v1.md',
    title: 'Hummy：把哼出来的旋律，变成能编辑的音符',
    slug: 'hummy',
    excerpt:
      '哼一段旋律，变成可编辑的 MIDI，再排成一个小 demo。一个还没在 iPhone 上跑完整条流程的原型。',
    tags: ['Project', 'Product', 'iOS', 'Music', 'AI'],
    image: '/images/articles/hummy/final-result.png',
    imageAlt: 'Hummy 的结果页',
    imageAfter: '5. 保存为 Material；多选 Material 创建 Project；最多 4 条轨道；导出 MIDI 或 AAC。',
  },
  {
    file: 'liantou-pitch-v1.md',
    title: '练透：不卖题库，卖“今天该练什么”',
    slug: 'liantou',
    excerpt:
      '每天 4–6 题，错题回流，变体通过才算掌握。一个已经上线、但支付还没通的备考陪练。',
    tags: ['Project', 'Product', 'Education', 'AI'],
    image: '/images/articles/liantou/t0_home.png',
    imageAlt: '练透的今日处方页',
    imageAfter:
      '打开练透，首页是今天的处方：4–6 道题，来自三个地方——到期复习的错题、问过但还没掌握的题、知识图谱里下一个该学的节点。同一个考点只出一道，不重复堆量。',
  },
  {
    file: 'mabot-pitch-v1.md',
    title: 'MaBot：一个人做事的时候，有个声音在',
    slug: 'mabot',
    excerpt:
      '选一件事，点“一起”，一个像室友的声音每隔 30 秒说一句。一个还在 TestFlight 里的声音陪伴产品。',
    tags: ['Project', 'Product', 'iOS', 'AI'],
    image: '/images/articles/mabot/30s-rhythm.png',
    imageAlt: 'MaBot 的 30 秒提醒界面',
    imageAfter:
      '默认每 30 秒说一句。内容很具体：下一步做什么、现在做到哪了、做完这件事之后可以干什么。用户可以说“做完了”或“还没”，AI 按回答继续；没有回应，就鼓励一句，接着陪。',
  },
  {
    file: 'preference-finder-pitch-v1.md',
    title: 'Preference Finder：你说不清喜欢什么，但选得出这张比那张好',
    slug: 'preference-finder',
    excerpt:
      '20 轮 A/B 选图，换一张 8 维审美偏好档案。一个 demo 能打开、但还没有用户数据的小工具。',
    tags: ['Project', 'Product', 'AI', 'Web'],
    image: '/images/articles/preference-finder/report.png',
    imageAlt: 'Preference Finder 的报告页',
    imageAfter: '- 主题聚类、左右偏好、决策速度，以及一段模板生成的总结。',
  },
  {
    file: 'manitodo-pitch-v1.md',
    title: 'Manitodo：先让目标以“已经实现”的语气出现',
    slug: 'manitodo',
    excerpt:
      'AI 把任务和愿景写成完成时，先看见“已经实现”，再回到今天。一个 App Store 上有 2 个评分的目标管理 App。',
    tags: ['Project', 'Product', 'iOS', 'AI'],
    image: '/images/articles/manitodo/Home.png',
    imageAlt: 'Manitodo 的首页',
    imageAfter: '所有任务完成，目标变成“已实现”。',
  },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function loadBody(config: PublishConfig): string {
  const raw = fs.readFileSync(path.join('docs/content/drafts', config.file), 'utf8').trim();
  const body = raw.replace(/^# .+\n+/, '');
  if (!config.imageAfter) return body;

  if (!body.includes(config.imageAfter)) {
    throw new Error(`Image anchor not found in ${config.file}: ${config.imageAfter.slice(0, 40)}`);
  }
  const image = `![${config.imageAlt}](${config.image})`;
  return body.replace(config.imageAfter, `${config.imageAfter}\n\n${image}`);
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });
  const now = new Date();

  console.log(apply ? 'APPLY — publishing product articles' : 'DRY RUN — no writes');

  for (const config of posts) {
    const body = loadBody(config);
    const existing = config.oldSlug
      ? await db
          .select({ id: schema.articles.id, slug: schema.articles.slug })
          .from(schema.articles)
          .where(and(eq(schema.articles.slug, config.oldSlug), isNull(schema.articles.deleted_at)))
          .limit(1)
      : [];

    const conflict = await db
      .select({ id: schema.articles.id })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, config.slug), isNull(schema.articles.deleted_at)))
      .limit(1);

    if (conflict.length > 0 && !existing.length) {
      throw new Error(`Slug already exists: ${config.slug} (id ${conflict[0].id})`);
    }

    const action = existing.length > 0 ? 'UPDATE' : 'INSERT';
    console.log(
      `${apply ? action : `WOULD ${action}`} ${config.slug}  ${body.length} chars  image=${config.image}`
    );

    if (!apply) continue;

    if (existing.length > 0) {
      await db
        .update(schema.articles)
        .set({
          slug: config.slug,
          title: config.title,
          body,
          excerpt: config.excerpt,
          tags: config.tags,
          image: config.image,
          date: now,
          status: 'published',
          updated_at: now,
        })
        .where(eq(schema.articles.id, existing[0].id));
    } else {
      await db.insert(schema.articles).values({
        slug: config.slug,
        title: config.title,
        body,
        excerpt: config.excerpt,
        tags: config.tags,
        image: config.image,
        date: now,
        status: 'published',
        created_at: now,
        updated_at: now,
      });
    }
  }

  console.log(apply ? 'DONE' : 'Dry run complete. Re-run with --apply to write.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});