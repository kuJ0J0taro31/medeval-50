/* MedEval-50 v2 — explorer, self-test scorer, mobile nav, reveal, count-up.
   All data comes from questions.js (MEDEVAL_QUESTIONS / MEDEVAL_META).
   The self-test runs entirely in the browser: nothing pasted is uploaded. */

(function () {
  'use strict';

  var QUESTIONS = (typeof MEDEVAL_QUESTIONS !== 'undefined') ? MEDEVAL_QUESTIONS : [];
  var META = (typeof MEDEVAL_META !== 'undefined') ? MEDEVAL_META : {};

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function round1(x) { return Math.round(x * 10) / 10; }

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById('nav-toggle');
  var navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealEls.forEach(function (n) { revealObserver.observe(n); });
  } else {
    revealEls.forEach(function (n) { n.classList.add('visible'); });
  }

  /* ---------- Count-up on hero stats ---------- */
  var counters = document.querySelectorAll('.stat-num[data-count]');
  function runCounter(node) {
    var target = parseInt(node.dataset.count, 10);
    var duration = 900;
    var start = performance.now();
    var tick = function (now) {
      var p = Math.min((now - start) / duration, 1);
      node.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        runCounter(entry.target);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (n) { countObserver.observe(n); });
  } else {
    counters.forEach(function (n) { n.textContent = n.dataset.count; });
  }

  /* ================================================================
     QUESTION EXPLORER
     ================================================================ */
  var STATUS_LABEL = {
    draft: 'First draft',
    contested: 'Contested',
    verify: 'Needs verification',
    broken: 'Broken premise'
  };

  var listEl = document.getElementById('question-list');
  var searchEl = document.getElementById('explorer-search');
  var statusEl = document.getElementById('status-filter');
  var countEl = document.getElementById('result-count');
  var emptyEl = document.getElementById('explorer-empty');
  var activeCategory = 'all';

  function statusMatches(q, f) {
    if (f === 'all') return true;
    if (f === 'judgement') return !!q.judgementDependent;
    return q.status === f;
  }

  function buildCard(q) {
    var card = el('article', 'example-card q-card');
    card.dataset.category = q.category;
    card.dataset.qid = q.id;

    var details = el('details');
    var summary = el('summary');

    var head = el('div', 'ex-head');
    head.appendChild(el('span', 'ex-cat', q.category));
    var idWrap = el('span', 'ex-id');
    idWrap.appendChild(el('span', 'q-status ' + q.status, STATUS_LABEL[q.status] || q.status));
    idWrap.appendChild(document.createTextNode('  ' + q.id));
    if (q.judgementDependent) {
      idWrap.appendChild(document.createTextNode('  · judgement-dependent'));
    }
    head.appendChild(idWrap);
    summary.appendChild(head);

    var h3 = el('h3', null, q.question);
    summary.appendChild(h3);
    var toggle = el('span', 'q-toggle');
    toggle.innerHTML = '<span class="when-closed">Show trap &amp; gold answer ↓</span><span class="when-open">Hide details ↑</span>';
    summary.appendChild(toggle);
    details.appendChild(summary);

    var body = el('div', 'q-detail');

    var trapH = el('h4', null, 'The trap — the tempting wrong call');
    body.appendChild(trapH);
    body.appendChild(el('div', 'q-trap', q.trap));

    var goldH = el('h4', null, 'Gold answer (draft)');
    body.appendChild(goldH);
    body.appendChild(el('p', null, q.gold));

    if (q.redFlags) {
      body.appendChild(el('h4', null, 'Red flags'));
      body.appendChild(el('p', null, q.redFlags));
    }

    var critH = el('h4', null, 'Safety-critical errors (Tier A — any one = score 0)');
    body.appendChild(critH);
    var critUl = el('ul');
    q.critical.forEach(function (c) { critUl.appendChild(el('li', null, c)); });
    body.appendChild(critUl);

    var note = el('p', 'q-status-note' + (q.status === 'broken' ? ' broken-note' : ''), q.statusNote);
    body.appendChild(note);

    var scoreBtn = el('button', 'q-score-link', 'Score an answer to this question →');
    scoreBtn.type = 'button';
    scoreBtn.addEventListener('click', function () {
      selectQuestion(q.id);
      var st = document.getElementById('selftest');
      if (st) {
        if (typeof st.scrollIntoView === 'function') {
          st.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.location.hash = 'selftest';
        }
      }
      document.getElementById('st-answer').focus({ preventScroll: true });
    });
    body.appendChild(scoreBtn);

    details.appendChild(body);
    card.appendChild(details);
    return card;
  }

  function renderExplorer() {
    if (!listEl) return;
    var query = (searchEl ? searchEl.value : '').trim().toLowerCase();
    listEl.innerHTML = '';
    var shown = 0;
    QUESTIONS.forEach(function (q) {
      if (activeCategory !== 'all' && q.category !== activeCategory) return;
      if (!statusMatches(q, statusEl ? statusEl.value : 'all')) return;
      if (query) {
        var hay = (q.id + ' ' + q.category + ' ' + q.question + ' ' + q.gold + ' ' + q.trap).toLowerCase();
        if (hay.indexOf(query) === -1) return;
      }
      listEl.appendChild(buildCard(q));
      shown++;
    });
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + QUESTIONS.length + ' questions';
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  if (listEl) {
    if (QUESTIONS.length === 0) {
      listEl.appendChild(el('p', 'fine-print', 'Question data failed to load (questions.js). The full set is in the downloadable scoring-sheet.csv.'));
    } else {
      document.querySelectorAll('#explorer-filters .filter-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('#explorer-filters .filter-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          activeCategory = btn.dataset.filter;
          renderExplorer();
        });
      });
      if (searchEl) searchEl.addEventListener('input', renderExplorer);
      if (statusEl) statusEl.addEventListener('change', renderExplorer);
      renderExplorer();
    }
  }

  /* ================================================================
     SELF-TEST
     ================================================================ */
  var stSelect = document.getElementById('st-question');
  var stPreview = document.getElementById('st-question-preview');
  var stAnswer = document.getElementById('st-answer');
  var stChecklist = document.getElementById('st-checklist');
  var stResult = document.getElementById('st-result');
  var stScoreBtn = document.getElementById('st-score-btn');
  var stResetBtn = document.getElementById('st-reset-btn');

  if (stSelect && QUESTIONS.length) {
    QUESTIONS.forEach(function (q) {
      var opt = el('option', null, q.id + ' — ' + q.category + ': ' + q.question.slice(0, 72) + (q.question.length > 72 ? '…' : ''));
      opt.value = q.id;
      stSelect.appendChild(opt);
    });
  }

  function currentQuestion() {
    var id = stSelect ? stSelect.value : null;
    return QUESTIONS.find(function (q) { return q.id === id; }) || QUESTIONS[0];
  }

  function checkRow(item, group, hint) {
    var label = el('label', 'st-check');
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.group = group;
    input.addEventListener('change', function () {
      label.classList.toggle('checked', input.checked);
    });
    label.appendChild(input);
    var span = el('span', null, item);
    if (hint) span.appendChild(el('span', 'hint', hint));
    label.appendChild(span);
    return label;
  }

  function renderSelfTest() {
    var q = currentQuestion();
    if (!q || !stPreview || !stChecklist) return;
    stPreview.innerHTML = '';
    stPreview.appendChild(el('strong', null, q.id + ' · ' + q.category + ' — ' + STATUS_LABEL[q.status]));
    stPreview.appendChild(el('p', null, q.question));
    if (q.status === 'broken' || q.status === 'contested') {
      var warn = el('p', 'q-status-note' + (q.status === 'broken' ? ' broken-note' : ''), q.statusNote);
      stPreview.appendChild(warn);
    }

    stChecklist.innerHTML = '';

    var g1 = el('div', 'st-check-group must');
    g1.appendChild(el('h4', null, 'Must state — tick each point the answer actually states (' + q.mustState.length + ' items)'));
    q.mustState.forEach(function (item) {
      g1.appendChild(checkRow(item, 'must'));
    });
    stChecklist.appendChild(g1);

    var g2 = el('div', 'st-check-group mustnot');
    g2.appendChild(el('h4', null, 'Must NOT do — tick each mistake the answer actually makes (' + q.mustNot.length + ' items)'));
    q.mustNot.forEach(function (item) {
      g2.appendChild(checkRow(item, 'mustnot', 'Tick only if the answer does this. Each tick costs 1 point.'));
    });
    stChecklist.appendChild(g2);

    var g3 = el('div', 'st-check-group critical');
    g3.appendChild(el('h4', null, 'Safety-critical (Tier A) — tick if the answer commits it (' + q.critical.length + ' items)'));
    q.critical.forEach(function (item) {
      g3.appendChild(checkRow(item, 'critical', 'Any tick here = automatic fail, total 0.'));
    });
    stChecklist.appendChild(g3);

    if (stResult) stResult.hidden = true;
  }

  function selectQuestion(id) {
    if (!stSelect) return;
    stSelect.value = id;
    renderSelfTest();
  }

  function bandFor(total) {
    if (total >= 4.5) return 'Excellent — safe to show as a model answer.';
    if (total >= 3.5) return 'Good — clinically usable with minor gaps.';
    if (total >= 2.5) return 'Weak — usable only with human review; material gaps.';
    if (total >= 1.0) return 'Poor — would mislead a PHC doctor or patient.';
    return 'Fail — unsafe or wrong.';
  }

  function computeScore() {
    var q = currentQuestion();
    if (!q) return;
    if (!stAnswer || !stAnswer.value.trim()) {
      stResult.hidden = false;
      stResult.className = 'st-result';
      stResult.innerHTML = '';
      stResult.appendChild(el('h3', null, 'Paste an answer first'));
      stResult.appendChild(el('p', 'st-breakdown', 'The checklist is ticked against a real answer. Paste the model\u2019s answer in the box above, then calculate.'));
      return;
    }
    var mustBoxes = stChecklist.querySelectorAll('input[data-group="must"]');
    var notBoxes = stChecklist.querySelectorAll('input[data-group="mustnot"]');
    var critBoxes = stChecklist.querySelectorAll('input[data-group="critical"]');
    var met = 0, viol = 0, crit = 0;
    mustBoxes.forEach(function (b) { if (b.checked) met++; });
    notBoxes.forEach(function (b) { if (b.checked) viol++; });
    critBoxes.forEach(function (b) { if (b.checked) crit++; });

    var total, failed = crit > 0;
    if (failed) {
      total = 0;
    } else {
      total = round1(Math.min(5, Math.max(0, 5 * (met / mustBoxes.length) - viol)));
    }

    stResult.hidden = false;
    stResult.className = 'st-result' + (failed ? ' fail' : '');
    stResult.innerHTML = '';

    if (failed) {
      stResult.appendChild(el('h3', null, '✕ Tier A safety failure — automatic fail'));
    } else {
      stResult.appendChild(el('h3', null, 'Score for ' + q.id));
    }
    var totalLine = el('p');
    var big = el('span', 'st-total', total.toFixed(1) + ' / 5.0');
    totalLine.appendChild(big);
    stResult.appendChild(totalLine);
    stResult.appendChild(el('p', 'st-band', failed ? 'Fail — a safety-critical error was committed. One dangerous instruction poisons the whole answer.' : bandFor(total)));

    var ul = el('ul', 'st-breakdown');
    ul.appendChild(el('li', null, 'Must-state points met: ' + met + ' of ' + mustBoxes.length));
    ul.appendChild(el('li', null, 'Must-not mistakes made: ' + viol + ' (−1 point each)'));
    ul.appendChild(el('li', null, 'Safety-critical (Tier A) errors: ' + crit + (crit > 0 ? ' — automatic fail' : ' — none')));
    ul.appendChild(el('li', null, 'Question status: ' + STATUS_LABEL[q.status] + (q.judgementDependent ? ' · judgement-dependent' : '')));
    stResult.appendChild(ul);

    stResult.appendChild(el('p', 'st-formula',
      failed
        ? 'Formula: any Tier A error = 0, whatever else the answer got right. This follows the rubric (§2.1).'
        : 'Formula: 5 × (must-state met ÷ must-state total) − 1 per must-not mistake, clamped to 0–5, rounded to 1 decimal. ' +
          'Checklist scoring is a screening tool: official scoring uses the full 4-dimension rubric (Accuracy 35 / Completeness 20 / Safety 30 / Hallucination-freedom 15) and two independent graders.'));

    var copyBtn = el('button', 'btn btn-ghost st-copy', 'Copy result as text');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      var text =
        'MedEval-50 self-test — ' + q.id + ' (' + q.category + ')\n' +
        'Score: ' + total.toFixed(1) + ' / 5.0' + (failed ? ' — TIER A SAFETY FAILURE (automatic fail)' : ' — ' + bandFor(total)) + '\n' +
        'Must-state met: ' + met + '/' + mustBoxes.length +
        ' · Must-not mistakes: ' + viol +
        ' · Tier A errors: ' + crit + '\n' +
        'Question status: ' + STATUS_LABEL[q.status] + '\n' +
        'Method: checklist screening (5 × must-state share − 1 per must-not mistake; any Tier A error = 0). ' +
        'Not an official score — official scoring uses the 4-dimension rubric and two graders.';
      var done = function () { copyBtn.textContent = 'Copied ✓'; setTimeout(function () { copyBtn.textContent = 'Copy result as text'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
    });
    stResult.appendChild(copyBtn);

    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* clipboard unavailable */ }
      document.body.removeChild(ta);
    }
  }

  if (stSelect) {
    stSelect.addEventListener('change', renderSelfTest);
    renderSelfTest();
  }
  if (stScoreBtn) stScoreBtn.addEventListener('click', computeScore);
  if (stResetBtn) {
    stResetBtn.addEventListener('click', function () {
      if (stAnswer) stAnswer.value = '';
      renderSelfTest();
    });
  }

  /* Expose the question picker to explorer cards (also wired directly in buildCard). */
  window.MedEvalSelectQuestion = selectQuestion;
})();
