/* Project pages. Reads the site's data (shared/content.js) and pages (pages/*.md). The page scrolls normally; tabs are at #project/tab. */
(function () {
  'use strict';
  var ROOT = '';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // Split markdown into alternating fenced-code and plain-text segments (line based).
  function splitFences(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n'), segs = [], cur = [], open = null;
    function flush(code) { if (cur.length) segs.push({ code: code, text: cur.join('\n') }); cur = []; }
    lines.forEach(function (ln) {
      var m = /^ {0,3}(`{3,}|~{3,})/.exec(ln);
      if (!open) {
        if (m) { flush(false); open = m[1]; cur.push(ln); } else cur.push(ln);
      } else {
        cur.push(ln);
        if (m && m[1].charAt(0) === open.charAt(0) && m[1].length >= open.length && /^ {0,3}[`~]+\s*$/.test(ln)) { flush(true); open = null; }
      }
    });
    flush(open !== null);
    return segs;
  }

  // Replace $$..$$ and $..$ outside code with opaque tokens so marked cannot touch them.
  function protectMath(md) {
    var store = [];
    function tok(s) { store.push(s); return 'KTXPH' + (store.length - 1) + 'X'; }
    var MATH = /\\\$|\$\$([\s\S]+?)\$\$|\$(?![\s$])((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/g;
    function plain(s) { return s.replace(MATH, function (m) { return m === '\\$' ? m : tok(m); }); }
    function inline(t) {
      var re = /(`+)([\s\S]*?[^`])\1(?!`)/g, out = '', last = 0, m;
      while ((m = re.exec(t))) { out += plain(t.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
      return out + plain(t.slice(last));
    }
    var text = splitFences(md).map(function (s) { return s.code ? s.text : inline(s.text); }).join('\n');
    return { text: text, store: store };
  }
  function restoreMath(html, store) {
    return html.replace(/KTXPH(\d+)X/g, function (m, i) { return store[+i] != null ? '<span class="mx">' + esc(store[+i]) + '</span>' : m; });
  }

  function slugify(t) { return String(t).toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, ''); }

  // Split on H2 headings (outside fences). Content before the first H2 is ignored.
  function splitH2(md) {
    var tabs = [], cur = null, seen = {};
    splitFences(md).forEach(function (seg) {
      if (seg.code) { if (cur) cur.lines.push(seg.text); return; }
      seg.text.split('\n').forEach(function (ln) {
        var m = /^ {0,3}##[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(ln);
        if (m) {
          var title = m[1].replace(/[`*_]/g, '').trim(), slug = slugify(title) || 'section', base = slug, n = 2;
          while (seen[slug]) slug = base + '-' + n++;
          seen[slug] = 1; cur = { title: title, slug: slug, lines: [] }; tabs.push(cur);
        } else if (cur) cur.lines.push(ln);
      });
    });
    return tabs.map(function (t) { return { title: t.title, slug: t.slug, md: t.lines.join('\n') }; });
  }


  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === 'text') e.textContent = attrs[k]; else if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
    [].concat(kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  // Team members are not named on the page.
  function unname(t) {
    return t.replace(/[A-Z][a-z]+ leads design and aesthetics, and [A-Z][a-z]+ leads idea generation/g, 'my teammates lead design and aesthetics, and idea generation')
      .replace(/[A-Z][a-z]+ leads design and aesthetics\. [A-Z][a-z]+ leads idea generation\./g, 'My teammates lead design and aesthetics, and idea generation.');
  }

  var S = window.SITE, projects = S.projects, main = document.getElementById('main'), nav = document.getElementById('projects');
  var cache = {}, cur = {}, token = 0, tabEls = [], mm = 0, mm0 = 0, ready = false;

  projects.forEach(function (p) { nav.appendChild(h('a', { href: '#' + p.id + '/overview', 'data-id': p.id, text: p.title })); });
  nav.appendChild(h('a', { href: 'flight/index.html', text: 'Flight lesson' }));
  nav.appendChild(h('a', { href: 'cfd/index.html', text: 'CFD example' }));

  function load(id) {
    if (!cache[id]) cache[id] = fetch(ROOT + 'pages/' + id + '.md')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { return splitH2(unname(t)); })
      .catch(function () { delete cache[id]; return null; });
    return cache[id];
  }

  function initMermaid() {
    if (ready || !window.mermaid) return;
    var c = getComputedStyle(document.documentElement), v = function (n) { return c.getPropertyValue(n).trim(); };
    mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'strict', themeVariables: {
      background: 'transparent', primaryColor: '#ffffff', primaryBorderColor: v('--navy'), primaryTextColor: v('--navy'),
      secondaryColor: v('--pale'), tertiaryColor: v('--pale'), lineColor: v('--navy'), textColor: v('--navy'), fontFamily: v('--sans') } });
    ready = true;
  }

  function markdown(md, el) {
    if (!window.marked) { el.appendChild(h('pre', null, h('code', { text: md }))); return; }
    var m = protectMath(md);
    el.innerHTML = restoreMath(marked.parse(m.text, { gfm: true }), m.store); // the site's own content only
    el.querySelectorAll('table').forEach(function (t) { var w = h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': 'Table' }); t.replaceWith(w); w.appendChild(t); });
    el.querySelectorAll('a[href]').forEach(function (a) {
      var u = a.getAttribute('href');
      if (/^papers\//.test(u)) { a.href = ROOT + u; a.target = '_blank'; a.rel = 'noopener'; }
      else if (/^https?:/i.test(u)) { a.target = '_blank'; a.rel = 'noopener'; }
      else if (/^\s*javascript:/i.test(u)) a.removeAttribute('href');
    });
    if (window.katex) el.querySelectorAll('span.mx').forEach(function (s) {
      var t = s.textContent, d = /^\$\$/.test(t);
      try { katex.render(d ? t.slice(2, -2) : t.slice(1, -1), s, { displayMode: d, throwOnError: false }); } catch (e) { /* source stays */ }
    });
    var diagrams = []; mm0 = mm;
    el.querySelectorAll('pre > code').forEach(function (c) {
      c.parentNode.tabIndex = 0;
      if (/language-mermaid/.test(c.className)) diagrams.push(c.parentNode);
      else if (window.hljs) try { hljs.highlightElement(c); } catch (e) { /* plain */ }
    });
    initMermaid();
    diagrams.reduce(function (chain, pre) {
      return chain.then(function () {
        if (!window.mermaid || !pre.isConnected) return;
        var id = 'mm' + (++mm);
        return mermaid.render(id, pre.textContent).then(function (r) {
          if (!pre.isConnected) return;
          var box = h('div', { class: 'box' }), wrap = h('div', { class: 'diagram' }, box);
          box.innerHTML = r.svg; pre.replaceWith(wrap);
          var svg = box.querySelector('svg'), w = svg.viewBox.baseVal.width;
          var before = [].filter.call(el.querySelectorAll('h3,h4'), function (x) { return x.compareDocumentPosition(wrap) & 4; }).pop();
          svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Diagram: ' + (before ? before.textContent : 'overview') + ' (' + (mm - mm0) + ')');
          if (w > box.clientWidth) {
            var b = h('button', { class: 'btn', type: 'button', text: 'Open diagram at full size' });
            b.addEventListener('click', function () {
              var big = document.getElementById('bigbox'), s = svg.cloneNode(true);
              s.style.maxWidth = 'none'; s.style.width = Math.round(w) + 'px'; s.style.height = 'auto';
              big.replaceChildren(s); document.getElementById('big').showModal();
            });
            wrap.appendChild(b);
          }
        }).catch(function () { var d = document.getElementById('d' + id); if (d) d.remove(); }); // source stays readable
      });
    }, document.fonts ? document.fonts.ready : Promise.resolve());
  }

  function go(p, tab) { location.hash = p.id + '/' + tab; }

  function build(p, tabs) {
    var bar = h('div', { class: 'tabs wrap', role: 'tablist', 'aria-label': p.title + ' sections' });
    tabEls = tabs.map(function (t) {
      var b = h('button', { type: 'button', role: 'tab', id: 'tab-' + t.slug, 'aria-controls': 'tabpanel', text: t.title });
      b.dataset.slug = t.slug; b.addEventListener('click', function () { go(p, t.slug); }); bar.appendChild(b); return b;
    });
    bar.addEventListener('keydown', function (e) {
      var i = tabEls.indexOf(document.activeElement), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabEls.length - 1 }[e.key];
      if (i < 0 || n == null) return;
      e.preventDefault(); n = (n + tabEls.length) % tabEls.length; tabEls[n].focus({ preventScroll: true }); go(p, tabEls[n].dataset.slug);
    });
    main.replaceChildren(
      h('section', { class: 'pageband wrap' }, [
        h('p', { class: 'kicker', text: p.theme + ' \u00b7 ' + p.kind + ' \u00b7 ' + p.year.replace(' - ', ' to ').replace(', ', ' and ') }),
        h('h1', { text: p.title }), h('p', { class: 'tagline', text: p.tagline })
      ]),
      h('div', { class: 'wrap' }, [
        h('dl', { class: 'stats' }, p.stats.map(function (s) { return h('div', null, [h('dt', { text: s.n }), h('dd', { text: s.l })]); })),
        h('div', { class: 'row shows' }, [h('h2', { class: 'cap', text: 'What this shows' }), h('p', { text: p.shows })])
      ]),
      h('div', { id: 'tabtop' }), bar,
      h('div', { id: 'tabpanel', class: 'wrap', role: 'tabpanel', tabindex: '-1' }),
      pager(p)
    );
    main.querySelector('.pageband').insertAdjacentHTML('afterbegin', CORNER);
  }

  // Previous and next project, in the order of the project list; the flight lesson comes last.
  function pager(p) {
    var i = projects.indexOf(p), a = projects[i - 1], b = projects[i + 1];
    function link(cls, small, title, href) { return h('a', { class: cls, href: href }, [h('small', { text: small }), title]); }
    return h('nav', { class: 'pager wrap', 'aria-label': 'Previous and next project' }, [
      a && link('pv', 'Previous project', a.title, '#' + a.id + '/overview'),
      b ? link('nx', 'Next project', b.title, '#' + b.id + '/overview') : link('nx', 'Next', 'Flight lesson', 'flight/index.html')
    ]);
  }

  // The coral corner of the review pages, same polygons as src/resume.html.
  var CORNER = '<svg class="corner" viewBox="584 0 232 176" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><polygon points="612,0 816,0 816,176 706,176" fill="#cf8272"/><polygon points="584,0 600,0 694,176 678,176" fill="#cf8272" opacity=".45"/></svg>';

  function fill(p, tabs, t) {
    var panel = document.getElementById('tabpanel'), body = h('div', { class: 'md' }), doc = h('div', { class: 'doc' }, body);
    panel.replaceChildren(doc); panel.setAttribute('aria-labelledby', 'tab-' + t.slug);
    if (t.fallback) {
      body.appendChild(h('p', { class: 'note', text: 'The full page did not load, so this is the short version. Reload to try again.' }));
      p.overview.forEach(function (b) { body.appendChild(h('h3', { text: b.h })); body.appendChild(h('p', { text: unname(b.p) })); });
      return;
    }
    markdown(t.md, body);
    var hs = [].slice.call(body.querySelectorAll('h3'));
    hs.forEach(function (x) { x.id = 's-' + slugify(x.textContent); });
    if (hs.length > 2) {
      var toc = h('nav', { class: 'toc' + (hs.length < 15 ? ' short' : ''), 'aria-label': 'On this tab' }, [h('h2', { text: 'On this tab' }),
        h('ul', null, hs.map(function (x) { return h('li', null, h('a', { href: '#' + p.id + '/' + t.slug + '/' + x.id.slice(2), text: x.textContent })); }))]);
      doc.classList.add('has-toc'); doc.insertBefore(toc, body);
    }
    var nx = tabs[tabs.indexOf(t) + 1];
    if (nx) panel.appendChild(h('p', { class: 'next' }, h('a', { href: '#' + p.id + '/' + nx.slug, text: 'Next: ' + nx.title })));
  }

  function render() {
    var part = location.hash.slice(1).split('/'), my = ++token;
    var p = projects.filter(function (x) { return x.id === part[0]; })[0] || projects[0];
    load(p.id).then(function (loaded) {
      if (my !== token) return;
      var tabs = loaded && loaded.length ? loaded : [{ slug: 'overview', title: 'Overview', fallback: true }];
      var t = tabs.filter(function (x) { return x.slug === part[1]; })[0] || tabs[0];
      var newP = cur.id !== p.id, newT = newP || cur.tab !== t.slug, first = !cur.id;
      document.documentElement.dataset.project = p.id;
      document.title = p.title + ', ' + t.title + ' | ' + S.profile.name;
      document.querySelectorAll('nav a[data-id]').forEach(function (a) { if (a.dataset.id === p.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (newP) build(p, tabs);
      if (newT) fill(p, tabs, t);
      cur = { id: p.id, tab: t.slug };
      tabEls.forEach(function (b) { var on = b.dataset.slug === t.slug; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      var target = part[2] && document.getElementById('s-' + part[2]), top = document.getElementById('tabtop');
      if (target) target.scrollIntoView();
      else if (newP && !(first && t !== tabs[0])) scrollTo(0, 0);
      else if (newT && (first || top.getBoundingClientRect().top < 0)) scrollTo(0, top.getBoundingClientRect().top + scrollY);
    });
  }
  document.getElementById('skip').addEventListener('click', function (e) { e.preventDefault(); var x = document.getElementById('tabpanel'); if (x) { x.focus(); } });
  window.addEventListener('hashchange', render);
  render();
})();
