#!/usr/bin/env node
/**
 * 扫描 content/ 下的 Markdown 文件，生成 content/manifest.json。
 * 无任何第三方依赖，本地与 GitHub Actions 通用。
 */
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(root, 'content');
const manifestPath = join(contentDir, 'manifest.json');
const sitePath = join(root, 'site.json');

/* ---------- front-matter ---------- */
function unquote(v) {
  const s = String(v).trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseFrontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };

  const data = {};
  let key = null;
  for (const rawLine of m[1].split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const item = line.match(/^\s*-\s+(.*)$/);
    if (item && Array.isArray(data[key])) {
      data[key].push(unquote(item[1]));
      continue;
    }
    const kv = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    key = kv[1];
    const val = kv[2].trim();
    if (/^\[.*\]$/.test(val)) {
      data[key] = val.slice(1, -1).split(',').map((s) => unquote(s)).filter(Boolean);
    } else if (val === '') {
      data[key] = [];
    } else {
      data[key] = unquote(val);
    }
  }
  return { data, body: src.slice(m[0].length) };
}

/* ---------- 文本处理 ---------- */
function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[\w+#.-]*\n?/g, ' '))
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*_~]{1,3}/g, '')
    .replace(/\|/g, ' ')
    .replace(/^\s*[-=]{2,}\s*$/gm, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function firstHeading(md) {
  const m = md.match(/^\s{0,3}#\s+(.+)$/m);
  return m ? m[1].replace(/[*_`~]/g, '').trim() : '';
}

async function walk(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(full));
    else if (e.isFile() && /\.(md|markdown)$/i.test(e.name)) out.push(full);
  }
  return out;
}

async function main() {
  const site = JSON.parse(await readFile(sitePath, 'utf8'));
  const files = (await walk(contentDir)).sort((a, b) => a.localeCompare(b, 'zh'));

  const chapters = [];
  for (const [i, file] of files.entries()) {
    const src = await readFile(file, 'utf8');
    const { data, body } = parseFrontMatter(src);
    const rel = relative(contentDir, file).split(/[\\/]/).join('/');
    const slug = rel.replace(/\.(md|markdown)$/i, '');
    const segments = slug.split('/');
    const info = await stat(file);

    chapters.push({
      slug,
      file: 'content/' + rel,
      title: String(data.title || firstHeading(body) || segments[segments.length - 1]),
      section: String(data.section || (segments.length > 1 ? segments[0] : '未分组')),
      order: data.order !== undefined && data.order !== '' ? Number(data.order) || 0 : (i + 1) * 10,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      description: String(data.description || ''),
      updated: String(data.updated || info.mtime.toISOString().slice(0, 10)),
      words: stripMarkdown(body).replace(/\s+/g, '').length,
      searchText: stripMarkdown(body).slice(0, 8000)
    });
  }

  const manifest = { site, generated: new Date().toISOString(), chapters };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`✓ 已生成 content/manifest.json（${chapters.length} 篇笔记）`);
}

main().catch((err) => {
  console.error('生成目录失败：', err);
  process.exit(1);
});
