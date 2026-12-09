/* 轻量 Markdown 渲染器：零依赖，输出经过转义的 HTML */
(function (global) {
  'use strict';

  var RE_FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.\-]*)/;
  var RE_HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
  var RE_HR = /^ {0,3}([-*_])(?:\s*\1){2,}$/;
  var RE_BQ = /^ {0,3}>/;
  var RE_LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
  var RE_TABLE_SEP = /^ {0,3}\|?[\s:|-]*-[\s:|-]*\|?\s*$/;

  function escCode(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escHtml(s) {
    return escCode(s).replace(/"/g, '&quot;');
  }
  function slugify(s) {
    var t = String(s).replace(/<[^>]+>/g, '').replace(/[`*_~\[\]()#>|]/g, '')
      .replace(/[\s\u3000]+/g, '-').replace(/[^\w\u4e00-\u9fa5\-]/g, '')
      .replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    return t ? t.toLowerCase() : 'section';
  }

  /* ---------------- 语法高亮 ---------------- */
  var LANGS = {
    js: { kw: 'const let var function return if else for while do switch case default break continue new delete typeof instanceof in of this class extends super import export from as async await try catch finally throw yield static void null undefined true false', block: true, line: '//[^\\n]*' },
    json: { kw: 'true false null', line: null },
    py: { kw: 'def class return if elif else for while in not and or import from as pass raise try except finally with lambda yield global nonlocal assert del is None True False self print', line: '\\#[^\\n]*' },
    sh: { kw: 'if then else elif fi for while do done case esac function return in export local readonly echo cd ls cp mv rm mkdir touch cat grep sed awk chmod chown sudo git npm node python pip source set unset exit', line: '\\#[^\\n]*' },
    css: { kw: 'important media import keyframes font-face from to', block: true },
    sql: { kw: 'select from where insert into values update set delete create table primary key foreign references index join left right inner outer on group by order having limit offset distinct as and or not null is like in between union all drop alter add column default', block: true, line: '--[^\\n]*' },
    go: { kw: 'package import func var const type struct interface map chan go defer select range return if else for switch case default break continue nil true false make new string int int64 float64 bool byte error', block: true, line: '//[^\\n]*' },
    rust: { kw: 'fn let mut const struct enum impl trait pub use mod match if else for while loop return self super crate as where dyn ref move async await true false Some None Ok Err', block: true, line: '//[^\\n]*' },
    java: { kw: 'public private protected class interface extends implements static final void int long double float boolean char String new return if else for while do switch case break continue import package try catch finally throw throws this super null true false', block: true, line: '//[^\\n]*' },
    c: { kw: 'int char float double void long short unsigned signed struct union enum typedef static const extern return if else for while do switch case break continue sizeof include define NULL true false', block: true, line: '//[^\\n]*' },
    html: { kw: 'div span a p ul li h1 h2 h3 h4 table tr td th img section header footer nav class id href src', block: true, line: '//[^\\n]*' }
  };
  LANGS.typescript = LANGS.ts = LANGS.js;
  LANGS.javascript = LANGS.js;
  LANGS.python = LANGS.py;
  LANGS.bash = LANGS.shell = LANGS.zsh = LANGS.sh;
  LANGS.go_lang = LANGS.go;
  LANGS.rs = LANGS.rust;
  LANGS.cpp = LANGS.c;
  LANGS.yml = LANGS.yaml = { kw: 'true false null on off yes no', line: '\\#[^\\n]*' };
  LANGS.md = LANGS.markdown = { kw: '' };

  function highlight(code, lang) {
    var text = escCode(code);
    var L = LANGS[lang];
    if (!L) return text;
    var parts = [];
    if (L.block) parts.push('\\/\\*[\\s\\S]*?\\*\\/');
    if (L.line) parts.push(L.line);
    parts.push("'(?:\\\\.|[^'\\\\\\n])*'");
    parts.push('"(?:\\\\.|[^"\\\\\\n])*"');
    parts.push('`(?:\\\\.|[^`\\\\])*`');
    parts.push('\\b\\d+(?:\\.\\d+)?\\b');
    if (L.kw) parts.push('\\b(?:' + L.kw.split(/\s+/).join('|') + ')\\b');
    var re = new RegExp('(' + parts.join('|') + ')', 'g');
    return text.replace(re, function (m) {
      if (/^(?:\/\*|\/\/|--|#)/.test(m)) return '<span class="tok-com">' + m + '</span>';
      if (/^['"`]/.test(m)) return '<span class="tok-str">' + m + '</span>';
      if (/^\d/.test(m)) return '<span class="tok-num">' + m + '</span>';
      return '<span class="tok-kw">' + m + '</span>';
    });
  }

  /* ---------------- 行内元素 ---------------- */
  function inline(raw) {
    var codes = [];
    var text = String(raw).replace(/`([^`]*)`/g, function (m, c) {
      codes.push(c);
      return '\u0001' + (codes.length - 1) + '\u0001';
    });
    text = escHtml(text);

    text = text.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)\s*\)/g, function (m, alt, src) {
      return '<img src="' + src + '" alt="' + alt + '" loading="lazy">';
    });
    text = text.replace(/\[([^\]]+)\]\(\s*([^)\s]+)\s*\)/g, function (m, label, href) {
      var ext = /^[a-z]+:\/\//i.test(href);
      return '<a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + label + '</a>';
    });
    text = text.replace(/(^|[\s(（])(https?:\/\/[^\s<>"'）)]+)/g, function (m, pre, url) {
      return pre + '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>';
    });
    text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    text = text.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    text = text.replace(/(^|[^_\w])_([^_\n]+)_/g, '$1<em>$2</em>');
    text = text.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    text = text.replace(/\u0001(\d+)\u0001/g, function (m, i) {
      return '<code>' + escCode(codes[+i]) + '</code>';
    });
    return text;
  }

  function codeBlock(code, lang) {
    var l = (lang || '').toLowerCase();
    var badge = l ? '<span class="lang-badge">' + escHtml(l) + '</span>' : '';
    return '<pre class="' + (l ? 'has-badge' : '') + '">' + badge +
      '<button class="copy-btn" type="button">复制</button>' +
      '<code>' + highlight(code.replace(/\n+$/, ''), l) + '</code></pre>';
  }

  function splitRow(row) {
    return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
  }
  function isTableSep(s) {
    return s.indexOf('-') > -1 && RE_TABLE_SEP.test(s) && s.indexOf('|') > -1;
  }
  function isBlockStart(line, next) {
    return RE_FENCE.test(line) || RE_HEADING.test(line) || RE_HR.test(line) ||
      RE_BQ.test(line) || RE_LIST.test(line) || (line.indexOf('|') > -1 && next && isTableSep(next));
  }

  /* ---------------- 列表 ---------------- */
  function parseList(lines, start, used) {
    var first = lines[start].match(RE_LIST);
    var baseIndent = first[1].length;
    var ordered = /^\d/.test(first[2]);
    var items = [];
    var i = start;
    var cur = null;

    while (i < lines.length) {
      var ln = lines[i];
      var m = ln.match(RE_LIST);

      if (!ln.trim()) {
        var j = i + 1;
        if (j >= lines.length) { i++; break; }
        var nIndent = lines[j].match(/^\s*/)[0].length;
        var nm = lines[j].match(RE_LIST);
        if ((nm && nIndent === baseIndent && /^\d/.test(nm[2]) === ordered) || nIndent > baseIndent) { i++; continue; }
        break;
      }
      if (m && m[1].length === baseIndent && /^\d/.test(m[2]) === ordered) {
        if (cur) items.push(cur);
        cur = { lines: [m[3]] };
        i++;
        continue;
      }
      if (cur && ln.match(/^\s*/)[0].length > baseIndent) {
        var strip = Math.min(baseIndent + 2, ln.match(/^\s*/)[0].length);
        cur.lines.push(ln.slice(strip));
        i++;
        continue;
      }
      break;
    }
    if (cur) items.push(cur);

    var tag = ordered ? 'ol' : 'ul';
    var html = items.map(function (it) {
      var head = it.lines[0];
      var cls = '';
      var task = head.match(/^\[( |x|X)\]\s+(.*)$/);
      if (task) {
        cls = ' class="task' + (task[1].toLowerCase() === 'x' ? ' done' : '') + '"';
        head = task[2];
      }
      var rest = it.lines.slice(1).join('\n');
      return '<li' + cls + '>' + inline(head) + (rest.trim() ? render(rest, used) : '') + '</li>';
    }).join('');

    return { html: '<' + tag + '>' + html + '</' + tag + '>', next: i };
  }

  function uniqId(base, used) {
    var id = base;
    var n = 2;
    while (used[id]) { id = base + '-' + n++; }
    used[id] = true;
    return id;
  }

  /* ---------------- 主渲染 ---------------- */
  function render(src, used) {
    used = used || {};
    var lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');

    if (lines[0] === '---') {
      var fmEnd = lines.indexOf('---', 1);
      if (fmEnd > 0) lines.splice(0, fmEnd + 1);
    }

    var html = '';
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      // 代码块
      var f = line.match(RE_FENCE);
      if (f) {
        var mark = f[1].charAt(0);
        var len = f[1].length;
        var closeRe = new RegExp('^ {0,3}' + (mark === '`' ? '`' : '~') + '{' + len + ',}\\s*$');
        i++;
        var buf = [];
        while (i < lines.length && !closeRe.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        html += codeBlock(buf.join('\n'), f[2]);
        continue;
      }

      // 标题
      var h = line.match(RE_HEADING);
      if (h) {
        var lv = h[1].length;
        var id = uniqId(slugify(h[2]), used);
        html += '<h' + lv + ' id="' + id + '">' + inline(h[2]) +
          '<a class="anchor" data-h="' + id + '" role="button" tabindex="-1" aria-hidden="true">#</a></h' + lv + '>';
        i++;
        continue;
      }

      // 分隔线
      if (RE_HR.test(line)) { html += '<hr>'; i++; continue; }

      // 引用
      if (RE_BQ.test(line)) {
        var q = [];
        while (i < lines.length && RE_BQ.test(lines[i])) {
          q.push(lines[i].replace(/^ {0,3}> ?/, ''));
          i++;
        }
        html += '<blockquote>' + render(q.join('\n'), used) + '</blockquote>';
        continue;
      }

      // 表格
      if (line.indexOf('|') > -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var head = splitRow(line);
        i += 2;
        var body = [];
        while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') > -1) {
          body.push(splitRow(lines[i]));
          i++;
        }
        html += '<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + body.map(function (r) {
            return '<tr>' + head.map(function (_, ci) { return '<td>' + inline(r[ci] || '') + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table>';
        continue;
      }

      // 列表
      if (RE_LIST.test(line)) {
        var lst = parseList(lines, i, used);
        html += lst.html;
        i = lst.next;
        continue;
      }

      // 段落
      var para = [];
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i], lines[i + 1])) {
        para.push(lines[i]);
        i++;
      }
      html += '<p>' + inline(para.join('\n')).replace(/ {2,}\n/g, '<br>') + '</p>';
    }
    return html;
  }

  global.MD = { render: render, inline: inline, slugify: slugify, highlight: highlight };
})(window);
