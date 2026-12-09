(function () {
  'use strict';

  const CFG = window.APP_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  // ── 작은 도우미 ─────────────────────────────
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else node.setAttribute(k, v);
      }
    }
    (children || []).forEach((c) => {
      if (c == null) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  // 브라우저 저장 (막혀 있는 환경에서도 앱이 멈추지 않게)
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* 무시 */ } }
  };

  async function getJSON(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(url + ' 을(를) 불러오지 못했습니다 (' + res.status + ')');
    return res.json();
  }

  // ── 상태 ────────────────────────────────────
  let unit = null;
  let books = null;
  let unitId = null;
  const key = (name) => 'hia:' + unitId + ':' + name;

  // ── 단원 불러오기 ───────────────────────────
  async function init() {
    let list;
    try {
      list = await getJSON(CFG.unitsIndex || 'data/units.json');
    } catch (e) {
      $('unitPath').textContent = '단원 목록을 불러오지 못했습니다. data/units.json 파일을 확인하세요.';
      return;
    }
    const sel = $('unitSelect');
    list.forEach((u) => sel.appendChild(el('option', { value: u.id, text: u.label })));

    const fromUrl = new URLSearchParams(location.search).get('unit');
    const first = list.find((u) => u.id === fromUrl) || list[0];
    if (!first) return;
    sel.value = first.id;
    sel.addEventListener('change', () => {
      const url = new URL(location.href);
      url.searchParams.set('unit', sel.value);
      url.hash = '';
      location.href = url.toString();
    });
    await loadUnit(first);
  }

  async function loadUnit(entry) {
    unitId = entry.id;
    try {
      unit = await getJSON(entry.file);
    } catch (e) {
      $('unitPath').textContent = '단원 파일을 불러오지 못했습니다: ' + entry.file;
      return;
    }
    document.title = unit.title + ' · 역사 탐구 수업';
    $('unitPath').textContent = [unit.subject, unit.chapter].filter(Boolean).join(' · ');
    $('unitTitle').textContent = unit.title;

    renderStandard();
    renderQuestion();
    renderSummary();
    renderSources();
    renderTerms();
    renderAnswer();
    renderActivity();
    setupTimer();
    setupNav();
    refreshProgress();
  }

  // ── 1. 성취기준 ─────────────────────────────
  function renderStandard() {
    $('standard').textContent = unit.standard || '';
    $('standardNote').textContent = unit.standardNote || '';
    const box = $('concepts'); clear(box);
    (unit.concepts || []).forEach((c) => box.appendChild(el('span', { class: 'chip', text: c })));
  }

  // ── 2. 탐구 질문 ────────────────────────────
  function renderQuestion() {
    const starters = unit.questionStarters || [];
    $('starters').textContent = starters.length ? '질문 시작어 예시: ' + starters.join(' · ') : '';
    const ta = $('myQuestion');
    ta.value = store.get(key('question')) || '';
    ta.addEventListener('input', () => {
      store.set(key('question'), ta.value);
      $('qSaved').textContent = '자동 저장됨';
      echoQuestion();
      refreshProgress();
    });
    echoQuestion();
  }

  function echoQuestion() {
    const q = $('myQuestion').value.trim();
    $('myQuestionEcho').textContent = q || '아직 질문을 쓰지 않았어요. 2단계로 돌아가 질문을 먼저 만들어 보세요.';
  }

  function setupTimer() {
    const total = CFG.questionSeconds || 180;
    let left = total, handle = null;
    const text = $('timerText'), btn = $('timerBtn'), box = text.parentElement;
    const show = () => {
      const m = String(Math.floor(left / 60)).padStart(2, '0');
      const s = String(left % 60).padStart(2, '0');
      text.textContent = m + ':' + s;
    };
    show();
    btn.addEventListener('click', () => {
      if (handle) { // 멈춤 → 처음부터
        clearInterval(handle); handle = null;
        left = total; box.classList.remove('over'); btn.textContent = '시작'; show();
        return;
      }
      btn.textContent = '다시';
      $('myQuestion').focus();
      handle = setInterval(() => {
        left -= 1; show();
        if (left <= 0) {
          clearInterval(handle); handle = null;
          box.classList.add('over'); text.textContent = '끝!'; btn.textContent = '다시';
          left = total;
        }
      }, 1000);
    });
  }

  // ── 3. 핵심 내용 ────────────────────────────
  function renderSummary() {
    const box = $('summary'); clear(box);
    (unit.summary || []).forEach((s) => {
      box.appendChild(el('div', { class: 'box' }, [
        el('strong', { text: s.heading }),
        el('p', { text: s.text })
      ]));
    });
    const link = $('worksheetLink');
    if (unit.worksheetUrl && /^https:\/\//.test(unit.worksheetUrl)) {
      link.href = unit.worksheetUrl; link.hidden = false;
    } else {
      link.hidden = true;
    }
  }

  // ── 4. 사료 ─────────────────────────────────
  function renderSources() {
    const box = $('sources'); clear(box);
    (unit.sources || []).forEach((src, i) => {
      const qs = el('div', { class: 'qs' });
      (src.questions || []).forEach((q, j) => {
        qs.appendChild(el('p', null, [el('strong', { text: '탐구 ' + (j + 1) + '. ' }), q]));
      });
      const id = 'srcNote' + i;
      const ta = el('textarea', { id: id, class: 'field', rows: '3', placeholder: '사료에서 근거가 되는 표현을 찾아 써 보세요' });
      ta.value = store.get(key('source' + i)) || '';
      ta.addEventListener('input', () => { store.set(key('source' + i), ta.value); refreshProgress(); });
      qs.appendChild(el('label', { for: id, class: 'muted', text: '나의 해석' }));
      qs.appendChild(ta);

      box.appendChild(el('div', { class: 'source' }, [
        el('blockquote', null, [
          src.text,
          el('footer', { text: '— ' + [src.title, src.citation].filter(Boolean).join(' · ') })
        ]),
        qs
      ]));
    });
  }

  // ── 5. 용어 ─────────────────────────────────
  function renderTerms() {
    const input = $('termSearch');
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const box = $('terms'); clear(box);
      const hits = (unit.terms || []).filter((t) =>
        !q || t.term.toLowerCase().includes(q) || (t.def || '').toLowerCase().includes(q));
      hits.forEach((t) => {
        box.appendChild(el('div', { class: 'term' + (t.extra ? ' extra' : '') }, [
          el('div', { class: 't-head' }, [
            el('strong', { text: t.term }),
            el('span', { class: 'chip' + (t.extra ? ' extra' : ''), text: t.extra ? '추가 용어' : '교과서' })
          ]),
          el('p', { text: t.def })
        ]));
      });
      $('termEmpty').hidden = hits.length > 0;
    };
    input.addEventListener('input', () => { draw(); refreshProgress(true, 5); });
    draw();
  }

  // ── 6. 답하기 ───────────────────────────────
  function renderAnswer() {
    const ta = $('myAnswer');
    ta.value = store.get(key('answer')) || '';
    ta.addEventListener('input', () => { store.set(key('answer'), ta.value); refreshProgress(); });

    const saved = new Set(JSON.parse(store.get(key('evidence')) || '[]'));
    const box = $('evidence'); clear(box);
    const options = []
      .concat((unit.sources || []).map((s) => '사료 · ' + s.title))
      .concat((unit.terms || []).map((t) => '용어 · ' + t.term));
    options.forEach((label, i) => {
      const id = 'ev' + i;
      const cb = el('input', { type: 'checkbox', id: id, value: label });
      cb.checked = saved.has(label);
      cb.addEventListener('change', () => {
        const picked = Array.from(box.querySelectorAll('input:checked')).map((x) => x.value);
        store.set(key('evidence'), JSON.stringify(picked));
      });
      box.appendChild(el('label', { for: id }, [cb, el('span', { text: label })]));
    });

    $('copyBtn').addEventListener('click', copyRecord);
  }

  async function copyRecord() {
    const evidence = Array.from($('evidence').querySelectorAll('input:checked')).map((x) => x.value);
    const sourceNotes = (unit.sources || []).map((s, i) => {
      const v = (store.get(key('source' + i)) || '').trim();
      return v ? '- ' + s.title + ': ' + v : '';
    }).filter(Boolean);
    const lines = [
      '[' + unit.title + ']',
      '탐구 질문: ' + ($('myQuestion').value.trim() || '(없음)'),
      '사료 해석:',
      sourceNotes.length ? sourceNotes.join('\n') : '(없음)',
      '나의 답: ' + ($('myAnswer').value.trim() || '(없음)'),
      '근거로 쓴 자료: ' + (evidence.join(', ') || '(없음)'),
      '관심 키워드(도서 검색): ' + (store.get(key('bookQuery')) || '(없음)')
    ];
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      $('copyMsg').textContent = '복사했어요. 클래스룸의 내 기록 문서 이번 차시 표에 붙여 넣으세요.';
    } catch (e) {
      // 클립보드가 막힌 환경: 직접 복사할 수 있게 보여 줌
      const ta = el('textarea', { class: 'field', rows: '8', 'aria-label': '복사할 내용', 'data-allow-copy': '', readonly: '' });
      ta.value = text;
      const msg = $('copyMsg'); clear(msg);
      msg.appendChild(document.createTextNode('자동 복사가 막혀 있어요. 아래 내용을 길게 눌러 복사하세요.'));
      msg.appendChild(ta);
      ta.select();
    }
  }

  // ── 7. 활동지 + 도서 ────────────────────────
  function renderActivity() {
    const a = unit.activity || {};
    $('activityTitle').textContent = a.title || '단원 활동지';
    $('activityText').textContent = a.text || '';

    const input = $('bookQuery');
    input.value = store.get(key('bookQuery')) || '';
    $('bookForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      store.set(key('bookQuery'), input.value.trim());
      await searchBooks(input.value);
      refreshProgress();
    });
  }

  async function loadBooks() {
    if (books) return books;
    if (CFG.booksCsvUrl) {
      const res = await fetch(CFG.booksCsvUrl, { cache: 'no-cache' });
      if (!res.ok) throw new Error('도서 시트를 불러오지 못했습니다');
      books = csvToBooks(await res.text());
    } else {
      books = await getJSON(CFG.booksJson || 'data/books.json');
    }
    books = books.filter((b) => b.reviewed !== false);
    return books;
  }

  // 구글 시트 CSV → 책 목록 (머리글 이름으로 칸을 찾음)
  function csvToBooks(text) {
    const rows = parseCSV(text);
    if (!rows.length) return [];
    const head = rows[0].map((h) => h.trim());
    const col = (name) => head.indexOf(name);
    const pick = (r, name) => (col(name) >= 0 ? (r[col(name)] || '').trim() : '');
    return rows.slice(1).filter((r) => r.some((c) => c.trim())).map((r) => ({
      title: pick(r, '제목'),
      author: pick(r, '저자'),
      publisher: pick(r, '출판사'),
      callNo: pick(r, '청구기호'),
      isbn: pick(r, 'ISBN'),
      cover: pick(r, '표지'),
      description: pick(r, '소개'),
      toc: pick(r, '목차').split(/\r?\n|\s*\|\s*/).filter(Boolean),
      keywords: pick(r, '키워드').split(/[,，;]/).map((s) => s.trim()).filter(Boolean),
      units: pick(r, '관련 단원').split(/[,，;]/).map((s) => s.trim()).filter(Boolean),
      reviewed: !/^(N|아니오|미검토|FALSE)$/i.test(pick(r, '검토'))
    }));
  }

  function parseCSV(text) {
    const rows = []; let row = []; let cell = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  async function searchBooks(query) {
    const status = $('bookStatus'), box = $('books');
    clear(box);
    const words = query.split(/[\s,，]+/).map((w) => w.trim()).filter((w) => w.length >= 1);
    if (!words.length) { status.textContent = '찾고 싶은 주제나 키워드를 입력해 주세요.'; return; }

    status.textContent = '찾는 중…';
    let list;
    try { list = await loadBooks(); }
    catch (e) { status.textContent = '도서 목록을 불러오지 못했어요. 선생님께 알려 주세요.'; return; }

    const scored = list.map((b) => scoreBook(b, words)).filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score).slice(0, CFG.maxBooks || 6);

    if (!scored.length) {
      status.textContent = '맞는 책을 찾지 못했어요. 더 넓은 낱말(예: 전쟁, 혁명, 제국)로 다시 찾아보세요.';
      return;
    }
    status.textContent = '“' + words.join(', ') + '” 관련 책 ' + scored.length + '권';
    scored.forEach((r) => box.appendChild(bookCard(r)));
  }

  function scoreBook(b, words) {
    let score = 0; const why = [];
    const has = (s, w) => (s || '').toLowerCase().includes(w.toLowerCase());
    words.forEach((w) => {
      const kw = (b.keywords || []).filter((k) => has(k, w));
      if (kw.length) { score += 5; why.push('키워드 · ' + kw.join(', ')); }
      if (has(b.title, w)) { score += 4; }
      const tocHit = (b.toc || []).filter((t) => has(t, w));
      if (tocHit.length) { score += 3; why.push('목차 · ' + tocHit.slice(0, 2).join(' / ')); }
      if (has(b.description, w)) score += 1;
    });
    if (unit && (b.units || []).includes(unit.id)) score += score > 0 ? 2 : 0;
    return { book: b, score: score, why: Array.from(new Set(why)) };
  }

  function bookCard(r) {
    const b = r.book;
    const cover = b.cover && /^https:\/\//.test(b.cover)
      ? el('img', { src: b.cover, alt: '', loading: 'lazy' })
      : el('div', { class: 'cover', 'aria-hidden': 'true' });
    const meta = [b.author, b.publisher, b.callNo ? '청구기호 ' + b.callNo : ''].filter(Boolean).join(' · ');
    const desc = (b.description || '').length > 110 ? b.description.slice(0, 110) + '…' : (b.description || '');
    return el('article', { class: 'book' }, [
      cover,
      el('div', { class: 'info' }, [
        el('strong', { text: b.title }),
        el('span', { class: 'meta', text: meta }),
        desc ? el('p', { class: 'desc', text: desc }) : null,
        r.why.length ? el('p', { class: 'why', text: r.why.join(' · ') }) : null
      ])
    ]);
  }

  // ── 진행 표시 · 메뉴 ────────────────────────
  const visited = new Set();
  function refreshProgress(markVisit, step) {
    if (markVisit && step) visited.add(step);
    const done = {
      1: visited.has(1),
      2: !!$('myQuestion').value.trim(),
      3: visited.has(3),
      4: (unit.sources || []).some((s, i) => (store.get(key('source' + i)) || '').trim()),
      5: visited.has(5),
      6: !!$('myAnswer').value.trim(),
      7: !!(store.get(key('bookQuery')) || '').trim()
    };
    document.querySelectorAll('.nav a').forEach((a) => {
      const s = Number(a.dataset.step);
      a.classList.toggle('done', !!done[s]);
      a.querySelector('.mark').textContent = done[s] ? '✓' : '○';
    });
  }

  function setupNav() {
    const links = Array.from(document.querySelectorAll('.nav a'));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const step = Number(en.target.id.slice(1));
        if (step === 1 || step === 3 || step === 5) { visited.add(step); refreshProgress(); }
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('main section').forEach((s) => io.observe(s));
  }

  // ── 복사·붙여넣기 막기 ──────────────────────
  // 학생이 직접 쓰는 칸: 붙여넣기·끌어다 놓기 금지
  const WRITE_FIELDS = 'textarea.field, input.field:not([type="search"])';
  // 예외: 붙여넣기를 허용할 칸 (검색창, 복사용 임시 칸)
  const isAllowed = (node) => !!(node && node.closest && node.closest('[data-allow-copy], input[type="search"]'));

  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('guardToast');
    if (!t) {
      t = el('div', { id: 'guardToast', class: 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function setupGuard() {
    if (!CFG.blockCopyPaste) return;
    document.body.classList.add('guarded');

    // 붙여넣기 (Ctrl+V, Shift+Insert, 오른쪽 메뉴, 휴대폰 길게 눌러 붙여넣기 모두 이 이벤트로 들어옴)
    document.addEventListener('paste', (e) => {
      if (isAllowed(e.target)) return;
      e.preventDefault();
      toast('이 칸에는 붙여넣기를 할 수 없어요. 직접 생각해서 써 보세요.');
    }, true);

    // 일부 브라우저·키보드 앱의 붙여넣기 경로까지 차단
    document.addEventListener('beforeinput', (e) => {
      if (isAllowed(e.target)) return;
      if (/^insertFrom(Paste|Drop|Yank|PasteAsQuotation)$/.test(e.inputType || '')) {
        e.preventDefault();
        toast('이 칸에는 붙여넣기를 할 수 없어요. 직접 생각해서 써 보세요.');
      }
    }, true);

    // 글자를 끌어다 놓기
    document.addEventListener('drop', (e) => {
      if (isAllowed(e.target)) return;
      if (e.target.closest && e.target.closest(WRITE_FIELDS)) {
        e.preventDefault();
        toast('끌어다 놓기는 할 수 없어요.');
      }
    }, true);
    document.addEventListener('dragstart', (e) => {
      if (!isAllowed(e.target)) e.preventDefault();
    }, true);

    // 복사·잘라내기 (화면 글, 학생 칸 모두)
    ['copy', 'cut'].forEach((type) => {
      document.addEventListener(type, (e) => {
        if (isAllowed(e.target)) return;
        e.preventDefault();
        toast('복사는 할 수 없어요. 기록 문서용 내용은 6단계의 복사 버튼을 쓰세요.');
      }, true);
    });

    // 마우스 오른쪽 메뉴
    document.addEventListener('contextmenu', (e) => {
      if (isAllowed(e.target)) return;
      e.preventDefault();
    }, true);
  }

  setupGuard();
  init();
})();
