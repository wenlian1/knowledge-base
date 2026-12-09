/* 学习笔记 · 前端应用逻辑 */
(function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var state = {
    site: { title: '学习笔记', subtitle: '', repo: '', branch: 'main' },
    chapters: [],
    bySlug: new Map(),
    sections: [],
    cache: new Map(),
    current: null,
    results: [],
    activeResult: -1
  };

  /* ---------------- 主题 ---------------- */
  function setupTheme() {
    var saved = null;
    try { saved = localStorage.getItem('kb-theme'); } catch (e) { /* 忽略 */ }
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));

    $('#themeBtn').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('kb-theme', next); } catch (e) { /* 忽略 */ }
    });
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  /* ---------------- 移动端抽屉 ---------------- */
  function setupDrawer() {
    var btn = $('#menuBtn');
    var scrim = $('#scrim');
    btn.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      scrim.hidden = !open;
    });
    scrim.addEventListener('click', closeDrawer);
  }
  function closeDrawer() {
    document.body.classList.remove('nav-open');
    $('#menuBtn').setAttribute('aria-expanded', 'false');
    $('#scrim').hidden = true;
  }

  /* ---------------- 数据加载 ---------------- */
  function loadManifest() {
    return fetch('content/manifest.json', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('manifest ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (data.site) state.site = Object.assign(state.site, data.site);
        state.chapters = (data.chapters || []).slice();

        var order = [];
        state.chapters.forEach(function (c) {
          c.section = c.section || '未分组';
          if (order.indexOf(c.section) === -1) order.push(c.section);
          state.bySlug.set(c.slug, c);
        });
        // site.sections 可指定分卷顺序，未列出的按发现顺序排在后面
        var preferred = Array.isArray(state.site.sections) ? state.site.sections : [];
        order.sort(function (a, b) {
          var ia = preferred.indexOf(a);
          var ib = preferred.indexOf(b);
          if (ia === -1) ia = 999;
          if (ib === -1) ib = 999;
          return ia - ib;
        });
        state.sections = order.map(function (name) {
          return {
            name: name,
            chapters: state.chapters.filter(function (c) { return c.section === name; })
              .sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.title.localeCompare(b.title, 'zh'); })
          };
        });
        // 全局排序用于上一篇/下一篇
        state.flat = [];
        state.sections.forEach(function (s) { s.chapters.forEach(function (c) { state.flat.push(c); }); });
        state.flat.forEach(function (c, i) { c.index = i; });
        document.title = state.site.title;
        $('#brandTitle').textContent = state.site.title;
        var repo = state.site.repo || '';
        if (repo) {
          $('#repoLink').href = repo;
        } else {
          $('#repoLink').style.display = 'none';
        }
        $('#chapterCount').textContent = state.flat.length + ' 篇笔记';
      });
  }

  /* ---------------- 侧边栏 ---------------- */
  function renderNav() {
    var html = state.sections.map(function (s) {
      var items = s.chapters.map(function (c) {
        return '<a class="nav-item" href="#/' + encodeURI(c.slug) + '" data-slug="' + c.slug + '">' +
          '<span class="nav-num">' + pad(c.index + 1) + '</span><span>' + esc(c.title) + '</span></a>';
      }).join('');
      return '<div class="nav-group"><div class="nav-group-title">' + esc(s.name) + '</div>' + items + '</div>';
    }).join('');
    $('#nav').innerHTML = html;
  }
  function markActive(slug) {
    Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-slug') === slug);
    });
    var active = document.querySelector('.nav-item.is-active');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }

  /* ---------------- 路由 ---------------- */
  function parseRoute() {
    var raw = decodeURI(location.hash.replace(/^#\/?/, ''));
    var parts = raw.split('?');
    var slug = parts[0] || '';
    var h = null;
    if (parts[1]) {
      try { h = new URLSearchParams(parts[1]).get('h'); } catch (e) { h = null; }
    }
    return { slug: slug, heading: h };
  }

  function route() {
    var r = parseRoute();
    closeDrawer();
    if (!r.slug || r.slug === '/') { renderHome(); return; }
    var ch = state.bySlug.get(r.slug);
    if (!ch) { renderMissing(r.slug); return; }
    openChapter(ch, r.heading);
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    state.current = null;
    markActive(null);
    document.title = state.site.title;
    document.body.setAttribute('data-view', 'home');
    $('#pager').hidden = true;
    $('#toc').innerHTML = '';
    $('#editLink').style.display = 'none';

    var latest = state.chapters.slice().sort(function (a, b) {
      return String(b.updated || '').localeCompare(String(a.updated || ''));
    })[0];

    var blocks = state.sections.map(function (s) {
      var cards = s.chapters.map(function (c) {
        var tags = (c.tags || []).slice(0, 3).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
        return '<a class="card" href="#/' + encodeURI(c.slug) + '">' +
          '<span class="card-num">NO. ' + pad(c.index + 1) + '</span>' +
          '<h3>' + esc(c.title) + '</h3>' +
          '<p>' + esc(c.description || '') + '</p>' +
          (tags ? '<div class="card-tags">' + tags + '</div>' : '') +
          '</a>';
      }).join('');
      return '<section class="section-block">' +
        '<div class="section-head"><h2>' + esc(s.name) + '</h2><span class="line"></span>' +
        '<span class="count">' + pad(s.chapters.length) + '</span></div>' +
        '<div class="card-grid">' + cards + '</div></section>';
    }).join('');

    $('#article').innerHTML =
      '<header class="hero">' +
      '<div class="hero-eyebrow">Knowledge Base · Markdown</div>' +
      '<h1>' + esc(state.site.title) + '<br><em>' + esc(state.site.subtitle || '持续生长的笔记') + '</em></h1>' +
      '<p>' + esc(state.site.description || '这里记录学习过程中的理解、笔记与资料。所有内容都以 Markdown 维护，新增一篇笔记，就多一个章节。') + '</p>' +
      '<div class="hero-stats">' +
      '<div><b>' + pad(state.flat.length) + '</b>篇笔记</div>' +
      '<div><b>' + pad(state.sections.length) + '</b>个分卷</div>' +
      '<div><b>' + esc(latest ? (latest.updated || '—').slice(0, 10) : '—') + '</b>最近更新</div>' +
      '</div></header>' + blocks;

    window.scrollTo({ top: 0, behavior: 'auto' });
    bindCopy();
  }

  function renderMissing(slug) {
    state.current = null;
    markActive(null);
    $('#pager').hidden = true;
    $('#toc').innerHTML = '';
    $('#article').innerHTML = '<header class="doc-head"><div class="doc-crumb">404</div>' +
      '<h1>找不到这篇笔记</h1><p class="doc-desc">路径 <code>' + esc(slug) + '</code> 不在目录中，可能已被重命名或删除。</p></header>' +
      '<p><a href="#/">← 返回首页</a></p>';
  }

  /* ---------------- 章节 ---------------- */
  function openChapter(ch, heading) {
    if (state.current && state.current.slug === ch.slug) {
      if (heading) scrollToHeading(heading);
      return;
    }
    var cached = state.cache.get(ch.slug);
    if (cached) { paintChapter(ch, cached, heading); return; }

    $('#article').innerHTML = '<p style="color:var(--muted)">正在载入…</p>';
    fetch(ch.file, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      })
      .then(function (text) {
        state.cache.set(ch.slug, text);
        paintChapter(ch, text, heading);
      })
      .catch(function () {
        $('#article').innerHTML = '<header class="doc-head"><h1>载入失败</h1>' +
          '<p class="doc-desc">无法读取 <code>' + esc(ch.file) + '</code>，请确认文件已提交到仓库。</p></header>' +
          '<p><a href="#/">← 返回首页</a></p>';
      });
  }

  function paintChapter(ch, text, heading) {
    state.current = ch;
    document.body.setAttribute('data-view', 'doc');
    markActive(ch.slug);
    document.title = ch.title + ' · ' + state.site.title;

    var body = text.replace(/^---\n[\s\S]*?\n---\n?/, '');
    var tags = (ch.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');

    $('#article').innerHTML =
      '<header class="doc-head">' +
      '<div class="doc-crumb">' + esc(ch.section) + ' / NO. ' + pad(ch.index + 1) + '</div>' +
      '<h1>' + esc(ch.title) + '</h1>' +
      (ch.description ? '<p class="doc-desc">' + esc(ch.description) + '</p>' : '') +
      (tags ? '<div class="card-tags">' + tags + '</div>' : '') +
      '</header><div class="md">' + MD.render(body) + '</div>';

    buildTOC();
    buildPager(ch);
    bindCopy();
    bindAnchors();
    bindTOC();

    $('#editLink').style.display = '';
    if (state.site.repo) {
      $('#editLink').href = state.site.repo + '/edit/' + (state.site.branch || 'main') + '/' + ch.file;
    }

    if (heading) {
      scrollToHeading(heading, 'auto');
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    onScroll();
    Array.prototype.forEach.call(document.querySelectorAll('.article'), function (el) {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  function scrollToHeading(id, behavior) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: behavior || 'smooth', block: 'start' });
  }

  /* ---------------- 目录 ---------------- */
  function bindTOC() {
    var toc = $('#toc');
    if (toc.dataset.bound) return;
    toc.dataset.bound = '1';
    toc.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-h]');
      if (!a || !state.current) return;
      e.preventDefault();
      var id = a.getAttribute('data-h');
      scrollToHeading(id);
      history.replaceState(null, '', '#/' + state.current.slug + '?h=' + id);
    });
  }

  function buildTOC() {
    var heads = document.querySelectorAll('.md h2, .md h3');
    var html = Array.prototype.map.call(heads, function (h) {
      return '<a role="button" tabindex="0" data-h="' + h.id + '" class="' + (h.tagName === 'H3' ? 'lv3' : 'lv2') + '">' +
        esc(h.textContent.replace('#', '')) + '</a>';
    }).join('');
    $('#toc').innerHTML = html;
  }

  /* ---------------- 上下篇 ---------------- */
  function buildPager(ch) {
    var prev = state.flat[ch.index - 1];
    var next = state.flat[ch.index + 1];
    var pager = $('#pager');
    pager.hidden = !(prev || next);
    pager.innerHTML = (prev
      ? '<a class="prev" href="#/' + encodeURI(prev.slug) + '"><span class="dir">← 上一篇</span><span class="ttl">' + esc(prev.title) + '</span></a>'
      : '<span class="spacer"></span>') +
      (next
        ? '<a class="next" href="#/' + encodeURI(next.slug) + '"><span class="dir">下一篇 →</span><span class="ttl">' + esc(next.title) + '</span></a>'
        : '');
  }

  /* ---------------- 代码复制 / 锚点 ---------------- */
  function bindCopy() {
    var article = $('#article');
    if (article.dataset.copyBound) return;
    article.dataset.copyBound = '1';
    article.addEventListener('click', function (e) {
      var btn = e.target.closest('.copy-btn');
      if (!btn) return;
      var pre = btn.closest('pre');
      var codeEl = pre ? pre.querySelector('code') : null;
      if (!codeEl) return;
      copyText(codeEl.innerText).then(function () {
        btn.textContent = '已复制';
        setTimeout(function () { btn.textContent = '复制'; }, 1600);
      });
    });
  }

  function bindAnchors() {
    var md = document.querySelector('.md');
    if (!md || md.dataset.anchorBound) return;
    md.dataset.anchorBound = '1';
    md.addEventListener('click', function (e) {
      var a = e.target.closest('.anchor');
      if (!a) return;
      e.preventDefault();
      if (!state.current) return;
      var id = a.getAttribute('data-h');
      var url = location.origin + location.pathname + '#/' + state.current.slug + '?h=' + id;
      history.replaceState(null, '', '#/' + state.current.slug + '?h=' + id);
      scrollToHeading(id);
      copyText(url);
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {});
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* ---------------- 搜索 ---------------- */
  function setupSearch() {
    var input = $('#searchInput');
    var panel = $('#searchPanel');
    var list = $('#searchList');
    var meta = $('#searchMeta');

    function render() {
      var q = input.value.trim().toLowerCase();
      if (!q) { panel.hidden = true; return; }
      state.results = search(q).slice(0, 8);
      state.activeResult = -1;

      if (!state.results.length) {
        meta.textContent = '没有匹配的笔记';
        list.innerHTML = '<div class="search-empty">试试更短的关键词</div>';
        panel.hidden = false;
        return;
      }
      meta.textContent = '找到 ' + state.results.length + ' 条结果 · ↑↓ 选择 · Enter 打开';
      list.innerHTML = state.results.map(function (r, i) {
        return '<li><button data-i="' + i + '" data-slug="' + r.ch.slug + '">' +
          '<span class="r-title">' + hi(r.ch.title, q) + '</span>' +
          '<span class="r-path">' + esc(r.ch.section) + ' · ' + esc(r.ch.slug) + '</span>' +
          (r.snippet ? '<span class="r-snippet">' + hi(r.snippet, q) + '</span>' : '') +
          '</button></li>';
      }).join('');
      panel.hidden = false;
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim()) render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { input.blur(); panel.hidden = true; return; }
      if (!state.results.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var dir = e.key === 'ArrowDown' ? 1 : -1;
        state.activeResult = (state.activeResult + dir + state.results.length) % state.results.length;
        Array.prototype.forEach.call(list.querySelectorAll('button'), function (b, i) {
          b.classList.toggle('is-active', i === state.activeResult);
        });
      } else if (e.key === 'Enter') {
        var idx = state.activeResult < 0 ? 0 : state.activeResult;
        var target = state.results[idx];
        if (target) { location.hash = '#/' + target.ch.slug; input.blur(); panel.hidden = true; }
      }
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-slug]');
      if (!btn) return;
      location.hash = '#/' + btn.getAttribute('data-slug');
      input.value = '';
      panel.hidden = true;
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.search')) panel.hidden = true;
    });

    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.focus();
        input.select();
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        input.focus();
      }
    });

    if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#searchHint').textContent = '⌘ K';
  }

  function search(q) {
    return state.flat.map(function (ch) {
      var title = ch.title.toLowerCase();
      var desc = (ch.description || '').toLowerCase();
      var text = (ch.searchText || '').toLowerCase();
      var score = 0;
      var pos = -1;
      if (title.indexOf(q) > -1) score += 100 - title.indexOf(q);
      if (desc.indexOf(q) > -1) score += 45;
      pos = text.indexOf(q);
      if (pos > -1) score += 20 + Math.min(text.split(q).length - 1, 6);
      if (!score) return null;
      var snippet = '';
      if (pos > -1) {
        var start = Math.max(0, pos - 32);
        snippet = (start > 0 ? '…' : '') + (ch.searchText || '').slice(start, pos + 80).replace(/\s+/g, ' ') + '…';
      } else if (ch.description) {
        snippet = ch.description;
      }
      return { ch: ch, score: score, snippet: snippet };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
  }

  function hi(text, q) {
    var safe = esc(text || '');
    if (!q) return safe;
    try {
      return safe.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) { return safe; }
  }

  /* ---------------- 滚动：进度条 + 目录高亮 ---------------- */
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    $('#scrollProgress').style.width = (p * 100) + '%';

    if (!state.current) return;
    var heads = document.querySelectorAll('.md h2, .md h3');
    if (!heads.length) return;
    var current = null;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top <= 120) current = heads[i];
      else break;
    }
    var links = document.querySelectorAll('#toc a');
    Array.prototype.forEach.call(links, function (a) {
      a.classList.toggle('is-active', !!current && a.getAttribute('data-h') === current.id);
    });
  }

  /* ---------------- 工具 ---------------- */
  function pad(n) {
    n = String(n);
    return n.length < 2 ? '0' + n : n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    setupTheme();
    setupDrawer();
    setupSearch();
    $('#year').textContent = new Date().getFullYear();

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { onScroll(); ticking = false; });
    }, { passive: true });

    window.addEventListener('hashchange', route);

    loadManifest().then(function () {
      renderNav();
      route();
    }).catch(function () {
      $('#article').innerHTML = '<header class="doc-head"><div class="doc-crumb">SETUP</div>' +
        '<h1>目录尚未生成</h1><p class="doc-desc">请先运行 <code>node scripts/build-manifest.mjs</code>，' +
        '或推送内容触发 GitHub Actions 自动生成 <code>content/manifest.json</code>。</p></header>';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
