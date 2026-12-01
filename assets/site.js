/* Shared code for index.html, work.html and paper.html.
   Page-specific init is chosen by <body data-page="home|work|paper">. No build step, no dependencies of its own. */
(function () {
  'use strict';

  var ID_RE = /^[a-z0-9-]+$/;

  /* ---------- DOM helper ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) {
      if (k === 'text') e.textContent = attrs[k];
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    [].concat(kids == null ? [] : kids).forEach(function (c) {
      if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function photoSrc(p) { return String(p.photo || '').replace(/^(\.\.\/)+/, ''); }

  /* ---------- Markdown helpers (pure string functions, testable in Node) ---------- */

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

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { splitFences: splitFences, protectMath: protectMath, restoreMath: restoreMath, splitH2: splitH2, slugify: slugify };
  }
  if (typeof document === 'undefined') return;

  /* ---------- Markdown pipeline (browser) ---------- */
  var mermaidReady = false, mmId = 0;
  function initMermaid() {
    if (mermaidReady || !window.mermaid) return;
    mermaid.initialize({
      startOnLoad: false, theme: 'base', securityLevel: 'strict',
      themeVariables: {
        background: 'transparent', primaryColor: '#ffffff', primaryBorderColor: '#c3b9ad', primaryTextColor: '#3d3d3d',
        secondaryColor: '#f5f0eb', tertiaryColor: '#f5f0eb', lineColor: '#a89279', textColor: '#3d3d3d', fontFamily: 'Jost, system-ui, sans-serif'
      }
    });
    mermaidReady = true;
  }

  function renderMarkdown(md, el) {
    el.textContent = '';
    if (!window.marked) { el.appendChild(h('pre', null, [h('code', { text: md })])); return Promise.resolve(); }
    var m = protectMath(md);
    el.innerHTML = restoreMath(marked.parse(m.text, { gfm: true }), m.store); // authored content only

    [].forEach.call(el.querySelectorAll('table'), function (t) {
      var w = h('div', { class: 'tablewrap', tabindex: '0' });
      t.parentNode.insertBefore(w, t); w.appendChild(t);
    });
    [].forEach.call(el.querySelectorAll('a[href]'), function (a) {
      var href = a.getAttribute('href');
      if (/^\s*javascript:/i.test(href)) a.removeAttribute('href');
      else if (/^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    });
    var diagrams = [];
    [].forEach.call(el.querySelectorAll('pre > code'), function (code) {
      var pre = code.parentNode, lang = (/language-([\w-]+)/.exec(code.className) || [])[1];
      pre.setAttribute('tabindex', '0');
      if (lang === 'mermaid') { diagrams.push(pre); return; }
      if (window.hljs) { try { hljs.highlightElement(code); } catch (e) { /* leave plain */ } }
    });
    // Only spans that protectMath recognised are typeset, so prices such as $48,000 stay plain text.
    if (window.katex) {
      [].forEach.call(el.querySelectorAll('span.mx'), function (sp) {
        var t = sp.textContent, disp = /^\$\$/.test(t), body = disp ? t.slice(2, -2) : t.slice(1, -1);
        try { katex.render(body, sp, { displayMode: disp, throwOnError: false }); } catch (e) { /* leave source text */ }
      });
    }
    initMermaid();
    var chain = Promise.resolve();
    diagrams.forEach(function (pre) {
      chain = chain.then(function () {
        var src = pre.textContent, id = 'mm' + (++mmId);
        function fallback() { var d = document.getElementById('d' + id); if (d) d.remove(); }
        if (!window.mermaid) return;
        return mermaid.render(id, src).then(function (r) {
          if (!pre.isConnected) return;
          var box = h('div', { class: 'mermaid-box' }); box.innerHTML = r.svg;
          var wrap = h('div', { class: 'mermaid-wrap' }); wrap.appendChild(box);
          pre.replaceWith(wrap);
          // A large map shrunk to the column is only an overview: Expand shows it at natural size in a scrollable full-window view.
          var svg = box.querySelector('svg'), vb = svg && svg.viewBox && svg.viewBox.baseVal;
          if (vb && vb.width > (box.clientWidth - 34) * 1.1) {
            box.classList.add('wide');
            svg.style.maxWidth = ''; svg.style.width = Math.round(vb.width) + 'px'; svg.style.height = 'auto';
            var btn = h('button', { class: 'glass-btn mm-expand', type: 'button', text: 'Expand' });
            var close = function (e) { if (e.key === 'Escape') toggle(false); };
            var toggle = function (on) {
              wrap.classList.toggle('full', on); btn.textContent = on ? 'Close' : 'Expand';
              document[on ? 'addEventListener' : 'removeEventListener']('keydown', close);
            };
            btn.addEventListener('click', function () { toggle(!wrap.classList.contains('full')); });
            wrap.insertBefore(btn, box);
          }
        }).catch(fallback); // on failure the source stays visible as a code block
      });
    });
    return chain;
  }

  /* ---------- Home ---------- */
  function ext(a, href) { if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
  function link(item, cls) {
    var inner = [h('span', { text: item.label }), item.note ? h('span', { class: 'note', text: item.note }) : null];
    if (!item.href) return h('span', { class: cls + ' dead', 'aria-disabled': 'true' }, inner);
    return ext(h('a', { class: cls, href: item.href }, inner), item.href);
  }

  function requestForm(cfg) {
    var email = h('input', { type: 'email', name: 'email', required: '', autocomplete: 'email', placeholder: 'you@company.com', 'aria-label': 'Your email' });
    var who = h('input', { type: 'text', name: 'message', maxlength: '200', placeholder: 'Name, company or role (optional)', 'aria-label': 'Name, company or role (optional)' });
    var trap = h('input', { type: 'text', name: '_gotcha', tabindex: '-1', autocomplete: 'off', class: 'hp', 'aria-hidden': 'true' });
    var send = h('button', { class: 'glass-btn', type: 'submit', text: 'Send request' });
    var status = h('p', { class: 'note', role: 'status', text: cfg.privacy || '' });
    var form = h('form', { class: 'req-form', hidden: '', novalidate: null }, [h('p', { text: cfg.intro || '' }), email, who, trap, send, status]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (trap.value) return;                       // bots fill hidden fields
      if (!cfg.endpoint) { status.textContent = 'This form is not connected yet.'; return; }
      var body = { email: email.value, message: who.value, _subject: 'Resume request' };
      for (var k in (cfg.extra || {})) body[k] = cfg.extra[k];
      send.disabled = true; status.textContent = 'Sending...';
      fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); status.textContent = 'Thank you. I will email it to you.'; })
        .catch(function () { status.textContent = 'That did not send. Please try again later.'; })
        .then(function () { send.disabled = false; });
    });
    var btn = h('button', { class: 'glass-btn', type: 'button', 'aria-expanded': 'false', text: 'Request resume' });
    btn.addEventListener('click', function () {
      var open = form.hidden; form.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) email.focus();
    });
    return [btn, form];
  }

  function home() {
    var S = window.SITE, p = S.profile, g = document.getElementById('bento');
    document.title = p.name;
    g.appendChild(h('section', { class: 'glass tile profile', 'aria-label': 'Profile' }, [
      h('img', { class: 'avatar', src: photoSrc(p), alt: 'Portrait of ' + p.name, width: '132', height: '132' }),
      h('h1', { text: p.name }),
      h('div', { class: 'pills' }, p.roles.map(function (r) { return h('span', { class: 'pill', text: r }); })),
      h('p', { text: p.bio }),
      h('div', { class: 'links' }, [].concat.apply([], p.links.map(function (l) { return l.request ? requestForm(p.resumeRequest || {}) : [link(l, 'glass-btn')]; }))
        .concat([h('span', { class: 'eyebrow', text: 'More' })], S.more.map(function (l) { return link(l, 'glass-btn more-link'); })))
    ]));
    S.projects.forEach(function (pr, i) {
      var s = pr.stats, t = h('a', { class: 'glass tile' + (i === 0 ? ' wide' : ''), href: 'work.html#' + pr.id + '/overview' }, [
        h('span', { class: 'eyebrow', text: pr.theme || (pr.kind + ' / ' + pr.year) }),
        h('h2', { text: pr.title }),
        h('p', { class: 'tagline', text: pr.tagline }),
        h('div', { class: 'big' }, [s[0].n, h('small', { text: s[0].l })])
      ]);
      if (i === 0) t.appendChild(h('div', { class: 'minis' }, s.slice(1).map(function (x) {
        return h('div', null, [h('b', { text: x.n }), h('span', { text: x.l })]);
      })));
      g.appendChild(t);
    });
    if (p.belief) g.appendChild(h('section', { class: 'glass tile belief', 'aria-label': p.belief.h }, [
      h('span', { class: 'eyebrow', text: p.belief.h }),
      h('p', { class: 'lead', text: p.belief.lead }),
      h('p', { text: p.belief.p }),
      h('span', { class: 'eyebrow', text: p.belief.nextH }),
      h('p', { text: p.belief.next })
    ]));
  }

  /* ---------- Work ---------- */
  function work() {
    var S = window.SITE, P = S.profile, projects = S.projects;
    var tree = document.getElementById('tree'), panel = document.getElementById('panel'), content = document.getElementById('content');
    var phone = window.matchMedia('(max-width:799px)');
    var cache = {}, cur = { id: null, tab: null }, token = 0, tabEls = [];

    // left column
    tree.appendChild(h('a', { class: 'glass-btn home', href: 'index.html' }, ['← Home']));
    tree.appendChild(h('div', { class: 'who' }, [
      h('img', { class: 'avatar', src: photoSrc(P), alt: '', width: '44', height: '44' }),
      h('span', { class: 'name', text: P.name })
    ]));
    tree.appendChild(h('div', { class: 'eyebrow', text: 'Projects' }));
    var list = h('nav', { class: 'list', 'aria-label': 'Projects' });
    projects.forEach(function (p) {
      list.appendChild(h('a', { class: 'glass-btn row proj', href: '#' + p.id + '/overview', 'data-id': p.id }, [
        h('span', { class: 'ttl', text: p.title }), h('span', { class: 'muted sub', text: p.kind + ' · ' + p.year })
      ]));
    });
    tree.appendChild(list);

    function load(id) { // id is always one of the whitelisted project ids
      if (!cache[id]) {
        cache[id] = fetch('pages/' + id + '.md').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(splitH2).then(function (t) { return t.length ? t : null; }).catch(function () { return null; });
      }
      return cache[id];
    }
    function fallbackTabs() { return [{ slug: 'overview', title: 'Overview', fallback: true }]; }

    function parseHash() {
      var m = location.hash.slice(1).split('/');
      return { p: projects.filter(function (x) { return x.id === m[0]; })[0], tab: m[1] || '' };
    }
    function syncSheet(has) {
      var isPhone = phone.matches;
      document.body.classList.toggle('sheet-open', has);
      panel.inert = !has && isPhone;
      tree.inert = has && isPhone;
    }

    function header(p) {
      return [
        h('div', { class: 'eyebrow', text: p.kind + ' · ' + p.year }),
        h('h2', { text: p.title }),
        h('p', { class: 'tag', text: p.tagline }),
        p.shows ? h('div', { class: 'shows' }, [h('span', { class: 'eyebrow', text: 'What this shows' }), h('p', { text: p.shows })]) : null,
        h('div', { class: 'stats' }, p.stats.map(function (s) { return h('div', { class: 'stat' }, [h('b', { text: s.n }), h('span', { class: 'muted', text: s.l })]); }))
      ];
    }
    function setTabState(slug) {
      tabEls.forEach(function (b) {
        var on = b.dataset.slug === slug;
        b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      });
    }
    function buildTabs(p, tabs, body) {
      var bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': p.title + ' sections' });
      tabEls = tabs.map(function (t) {
        var b = h('button', { class: 'glass-btn tab', type: 'button', role: 'tab', id: 'tab-' + t.slug, 'aria-controls': 'tabpanel', text: t.title });
        b.dataset.slug = t.slug;
        b.addEventListener('click', function () { location.hash = p.id + '/' + t.slug; });
        bar.appendChild(b); return b;
      });
      bar.addEventListener('keydown', function (e) {
        var i = tabEls.indexOf(document.activeElement); if (i < 0) return;
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabEls.length - 1 : null;
        if (n === null) return;
        e.preventDefault(); n = (n + tabEls.length) % tabEls.length;
        tabEls[n].focus(); location.hash = p.id + '/' + tabEls[n].dataset.slug;
      });
      return bar;
    }
    function fallbackBody(p, body) {
      p.overview.forEach(function (b) { body.appendChild(h('section', { class: 'block' }, [h('h3', { text: b.h }), h('p', { text: b.p })])); });
    }

    function render() {
      var r = parseHash(), has = !!r.p, p = r.p || projects[0], my = ++token;
      syncSheet(has);
      [].forEach.call(tree.querySelectorAll('.proj'), function (a) {
        var on = has && a.dataset.id === p.id; a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      document.title = has ? p.title + ' | ' + P.name : 'Work | ' + P.name;
      load(p.id).then(function (loaded) {
        if (my !== token) return;
        var tabs = loaded || fallbackTabs();
        var t = tabs.filter(function (x) { return x.slug === r.tab; })[0] || tabs[0];
        var body = document.getElementById('tabpanel');
        if (cur.id !== p.id) {
          content.textContent = '';
          header(p).forEach(function (n) { content.appendChild(n); });
          content.appendChild(buildTabs(p, tabs, null));
          body = h('div', { class: 'body md', id: 'tabpanel', role: 'tabpanel', tabindex: '0' });
          content.appendChild(body);
          cur = { id: p.id, tab: null }; panel.scrollTop = 0;
        }
        setTabState(t.slug);
        body.setAttribute('aria-labelledby', 'tab-' + t.slug);
        if (cur.tab === t.slug) return;
        cur.tab = t.slug;
        body.textContent = '';
        if (t.fallback) fallbackBody(p, body);
        else renderMarkdown(t.md, body).catch(function () { /* diagrams fall back to source */ });
        if (!first) panel.scrollTop = 0;
        first = false;
      });
    }
    var first = true;

    document.getElementById('back').addEventListener('click', function () {
      history.pushState('', '', location.pathname + location.search); render();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && phone.matches && document.body.classList.contains('sheet-open')) document.getElementById('back').click();
    });
    window.addEventListener('hashchange', render);
    window.addEventListener('popstate', render);
    if (phone.addEventListener) phone.addEventListener('change', function () { syncSheet(!!parseHash().p); });
    render();
  }

  /* ---------- Paper ---------- */
  function paper() {
    var root = document.getElementById('doc'), back = document.getElementById('back');
    back.addEventListener('click', function (e) {
      var sameOrigin = document.referrer && document.referrer.indexOf(location.origin) === 0;
      if (sameOrigin && history.length > 1) { e.preventDefault(); history.back(); }
    });
    var doc = new URLSearchParams(location.search).get('doc');
    function missing() { document.title = 'Document not found'; root.textContent = ''; root.appendChild(h('p', { class: 'notfound', text: 'Document not found' })); }
    if (!doc || !ID_RE.test(doc)) return missing();
    fetch('papers/' + doc + '.md').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (md) {
        return renderMarkdown(md, root).then(function () {
          var t = root.querySelector('h1'); if (t) document.title = t.textContent + ' | ' + window.SITE.profile.name;
        });
      }).catch(missing);
  }

  var page = document.body.dataset.page;
  if (page === 'home') home(); else if (page === 'work') work(); else if (page === 'paper') paper();
})();
