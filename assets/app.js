/* Cloud Office - app state, UI and the boss -> staff -> review pipeline. */
(function () {
  'use strict';
  var CO = window.CO, U = CO.u, E = CO.engine, SC = CO.scene;
  var KEY = 'cloud-office-v2', LANGKEY = 'cloud-office-lang', KEYSKEY = 'cloud-office-keys';
  var PALETTE = ['#4F6D8F', '#5C8D89', '#C27C5E', '#8A7BB8', '#C9A24B', '#7E9A5B', '#B76E87', '#6E7B8C'];
  var PROVIDER_IDS = ['anthropic', 'openai', 'gemini', 'custom'];
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- storage helpers ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }

  /* ---------- language ---------- */
  var LANG_CODES = CO.LANGS.map(function (l) { return l.code; });
  function langInfo(c) { return CO.LANGS.filter(function (l) { return l.code === (c || lang); })[0] || CO.LANGS[1]; }
  var lang = (function () {
    var v = lsGet(LANGKEY); if (LANG_CODES.indexOf(v) >= 0) return v;
    var prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    for (var i = 0; i < prefs.length; i++) {
      var p = String(prefs[i] || '').toLowerCase().split('-')[0];
      if (p === 'in') p = 'id';
      if (LANG_CODES.indexOf(p) >= 0) return p;
    }
    return 'en';
  })();
  function t(k, v) {
    var d = CO.I18N[lang] || CO.I18N.en, s = d[k];
    if (s == null) s = CO.I18N.en[k];
    if (s == null) s = CO.I18N.ko[k];
    if (s == null) s = k;
    if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; });
    return s;
  }
  function people(n) { return t(n === 1 ? 'people1' : 'peopleN', { n: n }); }
  function isKo() { return lang === 'ko'; }
  function statusLabel(s) { return t('st_' + s); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > (n || 46) ? s.slice(0, (n || 46) - 1) + '…' : s; }
  function timeStr(ts) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dateStr(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + ' ' + timeStr(ts); }

  /* ---------- state ---------- */
  function defaultSettings() { return { defaultEngine: 'demo', reviewEngine: 'same', revise: true, sound: false, follow: true, remember: false }; }
  function defaultConns() {
    return { anthropic: { model: E.PROVIDERS.anthropic.model }, openai: { model: E.PROVIDERS.openai.model }, gemini: { model: E.PROVIDERS.gemini.model }, custom: { base: E.PROVIDERS.custom.base, model: '' } };
  }
  var KEYS = { anthropic: '', openai: '', gemini: '', custom: '' };
  function str(v, n, d) { v = v == null ? '' : String(v); v = v.slice(0, n); return v || (d == null ? '' : d); }
  function validate(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.depts)) return null;
    var out = { company: str(d.company, 40, t('defaultCompany')), edited: d.edited === true, depts: [], settings: defaultSettings(), conns: defaultConns(), results: [] };
    d.depts.slice(0, 24).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      var dep = { id: str(x.id, 40, U.uid()), name: str(x.name, 30, t('newDept')), color: /^#[0-9a-fA-F]{6}$/.test(x.color) ? x.color : PALETTE[out.depts.length % PALETTE.length], type: ['boss', 'review', 'work'].indexOf(x.type) >= 0 ? x.type : 'work', staff: [] };
      (Array.isArray(x.staff) ? x.staff : []).slice(0, 30).forEach(function (s) {
        if (!s || typeof s !== 'object') return;
        dep.staff.push({
          id: str(s.id, 40, U.uid()), name: str(s.name, 30, t('newStaff')), role: str(s.role, 60), desc: str(s.desc, 400), call: str(s.call, 200),
          status: ['work', 'rest', 'off'].indexOf(s.status) >= 0 ? s.status : 'work',
          engine: ['default', 'demo'].concat(PROVIDER_IDS).indexOf(s.engine) >= 0 ? s.engine : 'default',
          model: s.model === 'haiku' ? 'haiku' : 'sonnet', file: str(s.file, 60, 'staff')
        });
      });
      out.depts.push(dep);
    });
    if (d.settings && typeof d.settings === 'object') {
      var st = d.settings, ok = ['demo'].concat(PROVIDER_IDS);
      if (ok.indexOf(st.defaultEngine) >= 0) out.settings.defaultEngine = st.defaultEngine;
      if (st.reviewEngine === 'same' || ok.indexOf(st.reviewEngine) >= 0) out.settings.reviewEngine = st.reviewEngine;
      ['revise', 'sound', 'follow', 'remember'].forEach(function (k) { if (typeof st[k] === 'boolean') out.settings[k] = st[k]; });
    }
    if (d.conns && typeof d.conns === 'object') {
      PROVIDER_IDS.forEach(function (p) {
        var c = d.conns[p]; if (!c || typeof c !== 'object') return;
        if (typeof c.model === 'string') out.conns[p].model = c.model.slice(0, 80);
        if (p === 'custom' && typeof c.base === 'string') out.conns.custom.base = c.base.slice(0, 200);
      });
    }
    if (Array.isArray(d.results)) {
      d.results.slice(0, 40).forEach(function (r) {
        if (!r || typeof r !== 'object' || typeof r.text !== 'string') return;
        out.results.push({
          id: str(r.id, 40, U.uid()), title: str(r.title, 80), task: str(r.task, 4000), text: r.text.slice(0, 60000), staff: str(r.staff, 30), dept: str(r.dept, 30),
          reviewer: str(r.reviewer, 30), verdict: ['pass', 'revise', 'none'].indexOf(r.verdict) >= 0 ? r.verdict : 'none', notes: str(r.notes, 1200),
          engine: str(r.engine, 40), revised: r.revised === true, created: Number(r.created) || Date.now()
        });
      });
    }
    return out;
  }
  function fresh() {
    var s = CO.sample(lang);
    return { company: s.company, depts: s.depts, edited: false, settings: defaultSettings(), conns: defaultConns(), results: [] };
  }
  function load() {
    var raw = lsGet(KEY), v = null;
    if (raw) { try { v = validate(JSON.parse(raw)); } catch (e) { v = null; } }
    var k = lsGet(KEYSKEY);
    if (k) { try { var o = JSON.parse(k); PROVIDER_IDS.forEach(function (p) { if (typeof o[p] === 'string') KEYS[p] = o[p].slice(0, 400); }); } catch (e) { } }
    return v || fresh();
  }
  var S = load(), sel = null, saveTimer = null;
  if (!S.edited) { var fs0 = fresh(); S.company = fs0.company; S.depts = fs0.depts; }
  function save(keepPristine) {
    if (!keepPristine) S.edited = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!lsSet(KEY, JSON.stringify({ app: 'cloud-office', v: 2, company: S.company, edited: S.edited, depts: S.depts, settings: S.settings, conns: S.conns, results: S.results }))) toast(t('toastStorage'));
    }, 120);
  }
  function saveKeys() {
    if (S.settings.remember) lsSet(KEYSKEY, JSON.stringify(KEYS)); else lsDel(KEYSKEY);
  }

  /* ---------- lookups ---------- */
  function findStaff(id) {
    for (var i = 0; i < S.depts.length; i++) {
      var d = S.depts[i];
      for (var j = 0; j < d.staff.length; j++) if (d.staff[j].id === id) return { staff: d.staff[j], dept: d, di: i, si: j };
    }
    return null;
  }
  function bossInfo() {
    for (var i = 0; i < S.depts.length; i++) { var d = S.depts[i]; if (d.type === 'boss' && d.staff.length) return { staff: d.staff[0], dept: d }; }
    return null;
  }
  function workerList(includeOff) {
    var boss = bossInfo(), list = [];
    S.depts.forEach(function (d) {
      if (d.type === 'review') return;
      d.staff.forEach(function (s) {
        if (boss && s.id === boss.staff.id) return;
        if (!includeOff && s.status === 'off') return;
        list.push({ staff: s, dept: d });
      });
    });
    if (!list.length && !includeOff) return workerList(true);
    return list;
  }
  function reviewerList() {
    var list = [], off = [];
    S.depts.forEach(function (d) { if (d.type === 'review') d.staff.forEach(function (s) { (s.status === 'off' ? off : list).push({ staff: s, dept: d }); }); });
    return list.length ? list : off;
  }

  /* ---------- engines ---------- */
  function ready(id) {
    if (id === 'demo') return true;
    var c = S.conns[id]; if (!c) return false;
    if (id === 'custom') return !!(String(c.base || '').trim() && String(c.model || '').trim());
    return !!(KEYS[id] && String(c.model || '').trim());
  }
  function engineLabel(id) {
    if (id === 'demo') return t('engDemo');
    var p = E.PROVIDERS[id]; if (!p) return id;
    var m = S.conns[id] && S.conns[id].model;
    return id === 'custom' ? t('engCustom') + (m ? ' · ' + m : '') : p.label + (m ? ' · ' + m : '');
  }
  function engineFor(staff, purpose) {
    if (staff && staff.engine && staff.engine !== 'default') return staff.engine;
    if (purpose === 'review' && S.settings.reviewEngine !== 'same') return S.settings.reviewEngine;
    return S.settings.defaultEngine;
  }
  function connFor(id) {
    var c = S.conns[id] || {};
    return { provider: id, model: c.model, key: KEYS[id], base: c.base };
  }
  function ask(engineId, system, user, signal, demoKind, ctx) {
    if (engineId === 'demo') return E.demo[demoKind](ctx, lang, signal);
    return E.call(connFor(engineId), system, user, signal, { maxTokens: MAX_OUT[demoKind] });
  }
  // Reply-length caps per job: routing returns one number, review returns PASS/REVISE plus a few notes.
  var MAX_OUT = { route: 16, review: 600 };

  /* ---------- prompts ---------- */
  function agentBody(s, d) {
    var role = s.role || t('noRole');
    if (!isKo()) {
      return 'You are ' + s.name + ' of the ' + d.name + ' department at "' + S.company + '".\n\nRole: ' + role + '\n' + (s.desc ? s.desc + '\n' : '') +
        '\nRules:\n- Always answer in ' + langInfo().ai + '.\n- Say so when you do not know something, and mark guesses as guesses.\n- Start with a short conclusion, then give reasons and next steps.\n- Do not ask for passwords, keys, or personal information, and do not repeat them in answers.\n';
    }
    return '당신은 "' + S.company + '"의 ' + d.name + ' 부서 ' + s.name + '입니다.\n\n역할: ' + role + '\n' + (s.desc ? s.desc + '\n' : '') +
      '\n규칙:\n- 항상 한국어로 답합니다.\n- 모르는 것은 모른다고 말하고, 추측은 추측이라고 표시합니다.\n- 답은 짧은 결론부터 쓰고, 근거와 다음 할 일을 이어서 적습니다.\n- 비밀번호, 키, 개인정보는 요청하지 않고, 받아도 답에 그대로 쓰지 않습니다.\n';
  }
  function workerSystem(p) { return agentBody(p.staff, p.dept) + (!isKo() ? '\nHandle the task you receive now. Write the result in Markdown.' : '\n지금 받은 일을 바로 처리하세요. 결과는 Markdown으로 씁니다.'); }
  function reviewSystem(r) {
    return agentBody(r.staff, r.dept) + (!isKo()
      ? '\nYou are reviewing a colleague\'s answer. The FIRST line must be exactly PASS or REVISE. Then write at most 5 short bullet notes. Do not rewrite the answer.'
      : '\n동료의 결과물을 검토합니다. 첫 줄은 반드시 PASS 또는 REVISE 중 하나만 씁니다. 그다음 짧은 메모를 최대 5줄 씁니다. 결과물을 대신 고쳐 쓰지 않습니다.');
  }
  function reviewUser(task, p, answer) {
    return !isKo()
      ? 'Task:\n' + task + '\n\nAnswer from ' + p.staff.name + ' (' + p.dept.name + '):\n' + answer
      : '요청:\n' + task + '\n\n' + p.staff.name + '(' + p.dept.name + ')의 결과물:\n' + answer;
  }
  function reviseUser(task, answer, notes) {
    return !isKo()
      ? 'Original task:\n' + task + '\n\nYour previous answer:\n' + answer + '\n\nReview notes:\n' + notes + '\n\nRewrite the answer so it addresses the notes. Return only the new answer.'
      : '원래 요청:\n' + task + '\n\n이전 결과물:\n' + answer + '\n\n검토 메모:\n' + notes + '\n\n검토 메모를 반영해 결과물을 다시 쓰세요. 새 결과물만 답합니다.';
  }
  function routerSystem() {
    return !isKo()
      ? 'You are the boss of "' + S.company + '". Read the task and pick the ONE staff member who should do it. Reply with only their number.'
      : '당신은 "' + S.company + '"의 사장입니다. 요청을 읽고 맡을 직원 한 명을 고르세요. 그 직원의 번호만 답하세요.';
  }
  function routerUser(task, list) {
    var lines = list.map(function (w, i) { return (i + 1) + '. ' + w.staff.name + ' | ' + w.dept.name + ' | ' + (w.staff.role || '-') + ' | ' + short(w.staff.desc, 90); });
    return (!isKo() ? 'Staff:\n' : '직원 목록:\n') + lines.join('\n') + (!isKo() ? '\n\nTask:\n' : '\n\n요청:\n') + task;
  }
  function heuristic(text, list) {
    var q = String(text).toLowerCase(), best = list[0], bestScore = -1;
    list.forEach(function (w) {
      var hay = [w.staff.name, w.staff.role, w.staff.desc, w.staff.call, w.dept.name].join(' ').toLowerCase(), score = 0;
      hay.split(/[\s,.·:;!?()"'“”\/\-]+/).forEach(function (tok) { if (tok.length >= 2 && q.indexOf(tok) >= 0) score += tok.length; });
      for (var i = 0; i < hay.length - 1; i++) { var bg = hay.substr(i, 2); if (/[가-힣]{2}/.test(bg) && q.indexOf(bg) >= 0) score += 1; }
      if (w.staff.status === 'off') score -= 3;
      if (busyWorkers[w.staff.id]) score -= 4;
      if (score > bestScore) { bestScore = score; best = w; }
    });
    return best;
  }
  function parseVerdict(txt) {
    var lines = String(txt).replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var first = (lines[0] || '').replace(/[*#`_]/g, '').trim();
    var revise = /^(REVISE|수정)/i.test(first);
    var pass = /^(PASS|통과)/i.test(first);
    var notes = lines.slice(pass || revise ? 1 : 0).join('\n').slice(0, 1200);
    return { pass: !revise, notes: notes };
  }

  /* ---------- pipeline ---------- */
  var queue = [], active = [], feed = [], MAX_PARALLEL = 3, busyRefs = {}, busyWorkers = {};
  function errText(e) {
    var code = e && e.code || 'unknown';
    var base = t('err_' + code);
    if (base === 'err_' + code) base = t('err_unknown');
    var detail = e && e.message && e.message !== code ? ' (' + short(e.message, 140) + ')' : '';
    return base + (code === 'nokey' || code === 'nomodel' || code === 'aborted' ? '' : detail);
  }
  function enqueue(text, target, review) {
    var task = { id: U.uid(), text: text, target: target, review: review, status: 'queued', created: Date.now(), touched: [], holds: [] };
    queue.push(task);
    log('in', t('logQueued', { task: short(text) }));
    renderQueue(); pump();
  }
  // Up to MAX_PARALLEL tasks run at once; one staff member works on one task at a time.
  function pump() {
    while (active.length < MAX_PARALLEL && queue.length) startTask(queue.shift());
    renderQueue(); updateComposer();
  }
  function startTask(task) {
    active.push(task);
    runTask(task).catch(function (e) { failTask(task, e); }).then(function () {
      releaseAll(task);
      if (task.lockedId && busyWorkers[task.lockedId] === task.id) delete busyWorkers[task.lockedId];
      active = active.filter(function (x) { return x !== task; });
      renderQueue(); updateComposer();
      setTimeout(pump, 300);
    });
  }
  function hold(task, id, mode) { (busyRefs[id] = busyRefs[id] || []).push(mode); task.holds.push(id); SC.setBusy(id, mode); }
  function release(task, id) {
    var i = task.holds.lastIndexOf(id); if (i < 0) return;
    task.holds.splice(i, 1);
    var r = busyRefs[id] || []; r.pop();
    if (!r.length) { delete busyRefs[id]; SC.setBusy(id, null); } else SC.setBusy(id, r[r.length - 1]);
  }
  function releaseAll(task) { task.holds.slice().reverse().forEach(function (id) { release(task, id); }); }
  async function lockWorker(task, w, sig) {
    var id = w.staff.id, warned = false;
    while (busyWorkers[id] && busyWorkers[id] !== task.id) {
      if (!warned) { warned = true; log('info', t('logWaitBusy', { name: w.staff.name })); }
      await E.wait(500, sig);
    }
    busyWorkers[id] = task.id; task.lockedId = id;
  }
  function stopTask(id) {
    var a = active.filter(function (x) { return x.id === id; })[0];
    if (a) { if (a.ctrl) a.ctrl.abort(); return; }
    var q = queue.filter(function (x) { return x.id === id; })[0];
    if (q) { queue = queue.filter(function (x) { return x !== q; }); log('stop', t('logStopped', { task: short(q.text) })); renderQueue(); updateComposer(); }
  }
  function stopAll() {
    queue.slice().forEach(function (q) { stopTask(q.id); });
    active.forEach(function (a) { if (a.ctrl) a.ctrl.abort(); });
  }
  function touch(task, id) { if (id && task.touched.indexOf(id) < 0) task.touched.push(id); }
  function follow(id) { if (S.settings.follow && id && active.length <= 1) SC.focusStaff(id); }
  function step(task, s) { task.status = s; renderQueue(); }
  async function runTask(task) {
    var ctrl = task.ctrl = new AbortController(), sig = ctrl.signal;
    var boss = bossInfo(), workers = workerList(false);
    if (!workers.length) throw E.Error('noworkers');
    closePop();
    step(task, 'routing');
    if (boss) { touch(task, boss.staff.id); follow(boss.staff.id); hold(task, boss.staff.id, 'work'); SC.bubble(boss.staff.id, t('bGot'), 'typing'); }
    var pick = task.target !== 'auto' ? findStaff(task.target) : null;
    if (!pick && workers.length === 1) pick = workers[0]; // nothing to choose, so skip the routing call
    if (!pick) {
      var reng = boss ? engineFor(boss.staff, 'route') : S.settings.defaultEngine;
      if (reng === 'demo') { await E.wait(900, sig); pick = heuristic(task.text, workers); }
      else {
        try {
          var reply = await ask(reng, routerSystem(), routerUser(task.text, workers), sig, 'route');
          var m = String(reply).match(/\d+/), n = m ? parseInt(m[0], 10) : 0;
          pick = workers[n - 1] || null;
          if (!pick) log('warn', t('logRouteGuess'));
        } catch (e) {
          if (e.code === 'aborted') throw e;
          log('warn', t('logRouteFallback', { reason: errText(e) }));
        }
        if (!pick) pick = heuristic(task.text, workers);
      }
    }
    task.staffId = pick.staff.id; task.staffName = pick.staff.name; task.deptName = pick.dept.name;
    touch(task, pick.staff.id);
    await lockWorker(task, pick, sig);
    if (pick.staff.status === 'off') { pick.staff.status = 'work'; save(); renderScene(); renderChips(); log('info', t('logCalledIn', { name: pick.staff.name })); }
    log('route', boss ? t('logRouted', { boss: boss.staff.name, name: pick.staff.name, dept: pick.dept.name }) : t('logRoutedNoBoss', { name: pick.staff.name, dept: pick.dept.name }));
    if (boss && boss.staff.id !== pick.staff.id) {
      SC.bubble(boss.staff.id, t('bAssign', { name: pick.staff.name }), '');
      await SC.fly(boss.staff.id, pick.staff.id);
      release(task, boss.staff.id); SC.bubble(boss.staff.id, null);
    } else if (boss) { release(task, boss.staff.id); SC.bubble(boss.staff.id, null); }
    if (sig.aborted) throw E.Error('aborted');

    step(task, 'working');
    follow(pick.staff.id);
    var weng = engineFor(pick.staff, 'work');
    task.engine = engineLabel(weng);
    hold(task, pick.staff.id, 'work'); SC.bubble(pick.staff.id, t('bWorking'), 'typing');
    log('work', t('logWorking', { name: pick.staff.name, engine: engineLabel(weng) }));
    var ctx = { task: task.text, staff: pick.staff.name, role: pick.staff.role, dept: pick.dept.name };
    var answer = await ask(weng, workerSystem(pick), task.text, sig, 'work', ctx);
    task.answer = answer;
    release(task, pick.staff.id); SC.bubble(pick.staff.id, t('bDone'), 'ok');
    var last = pick.staff.id;

    var revs = task.review ? reviewerList() : [];
    task.verdict = 'none';
    if (revs.length) {
      var rev = heuristic(task.text, revs);
      touch(task, rev.staff.id);
      step(task, 'review');
      await SC.fly(pick.staff.id, rev.staff.id);
      SC.bubble(pick.staff.id, null);
      follow(rev.staff.id);
      var veng = engineFor(rev.staff, 'review');
      hold(task, rev.staff.id, 'review'); SC.bubble(rev.staff.id, t('bReviewing'), 'typing');
      log('review', t('logReviewing', { name: rev.staff.name, engine: engineLabel(veng) }));
      var rtext = await ask(veng, reviewSystem(rev), reviewUser(task.text, pick, answer), sig, 'review', ctx);
      var v = parseVerdict(rtext);
      task.reviewer = rev.staff.name; task.notes = v.notes; task.verdict = v.pass ? 'pass' : 'revise';
      release(task, rev.staff.id);
      last = rev.staff.id;
      if (v.pass) { SC.bubble(rev.staff.id, t('bPass'), 'ok'); log('ok', t('logPass', { name: rev.staff.name })); }
      else {
        SC.bubble(rev.staff.id, t('bRevise'), 'warn'); log('warn', t('logRevise', { name: rev.staff.name }));
        if (S.settings.revise) {
          await SC.fly(rev.staff.id, pick.staff.id);
          follow(pick.staff.id);
          hold(task, pick.staff.id, 'work'); SC.bubble(pick.staff.id, t('bFixing'), 'typing');
          answer = await ask(weng, workerSystem(pick), reviseUser(task.text, answer, v.notes), sig, 'work', Object.assign({}, ctx, { notes: v.notes }));
          task.answer = answer; task.revised = true;
          release(task, pick.staff.id); SC.bubble(pick.staff.id, t('bDone'), 'ok');
          log('work', t('logRevised', { name: pick.staff.name }));
          last = pick.staff.id;
        }
      }
    } else if (task.review) {
      log('info', t('logNoReviewer'));
    }
    if (sig.aborted) throw E.Error('aborted');
    step(task, 'done');
    if (boss) follow(boss.staff.id);
    await SC.flyToPrinter(last);
    var res = {
      id: U.uid(), title: short(task.text.split('\n')[0], 60), task: task.text.slice(0, 4000), text: answer.slice(0, 60000), staff: pick.staff.name, dept: pick.dept.name,
      reviewer: task.reviewer || '', verdict: task.verdict, notes: task.notes || '', engine: task.engine, revised: !!task.revised, created: Date.now()
    };
    S.results.unshift(res); S.results = S.results.slice(0, 40); save(true);
    unseen++; renderTabs(); renderResults();
    log('done', t('logDone', { title: res.title }), res.id);
    toast(t('toastDone'), res.id);
    chime();
    setTimeout(function () { task.touched.forEach(function (id) { SC.bubble(id, null); }); if (!active.length && !queue.length && S.settings.follow && !popFor) SC.fitAll(); }, 2600);
  }
  function failTask(task, e) {
    var aborted = e && e.code === 'aborted';
    task.status = aborted ? 'stopped' : 'error';
    releaseAll(task);
    task.touched.forEach(function (id) { SC.bubble(id, null); });
    var who = task.touched[task.touched.length - 1];
    if (aborted) { log('stop', t('logStopped', { task: short(task.text) })); if (who) SC.bubble(who, t('bStopped'), 'warn'); }
    else {
      var msg = errText(e);
      log('err', msg, null, (e && (e.code === 'nokey' || e.code === 'nomodel' || e.code === 'auth' || e.code === 'model' || e.code === 'base')) ? 'ai' : null);
      if (who) SC.bubble(who, t('bError'), 'err');
      toast(msg);
    }
    setTimeout(function () { task.touched.forEach(function (id) { SC.bubble(id, null); }); }, 3200);
  }

  /* ---------- sound ---------- */
  var audioCtx = null;
  function chime() {
    if (!S.settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [660, 880].forEach(function (f, i) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + i * 0.14;
        o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        o.connect(g); g.connect(audioCtx.destination); o.start(t0); o.stop(t0 + 0.4);
      });
    } catch (e) { }
  }

  /* ---------- markdown (safe: everything is escaped first) ---------- */
  function inline(s) {
    s = U.esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return s;
  }
  function md(src) {
    var lines = String(src || '').replace(/\r/g, '').split('\n'), out = [], i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (/^```/.test(l)) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
        i++; out.push('<pre><code>' + U.esc(code.join('\n')) + '</code></pre>'); continue;
      }
      var h = l.match(/^(#{1,4})\s+(.*)$/);
      if (h) { var lv = Math.min(4, h[1].length + 1); out.push('<h' + lv + '>' + inline(h[2]) + '</h' + lv + '>'); i++; continue; }
      if (/^\s*(---|\*\*\*|___)\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(l)) {
        var rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i++; }
        var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); };
        var html = '<div class="tbl"><table>', bodyStart = 0;
        if (rows.length > 1 && /^[\s|:\-]+$/.test(rows[1])) { html += '<thead><tr>' + cells(rows[0]).map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead>'; bodyStart = 2; }
        html += '<tbody>' + rows.slice(bodyStart).map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        out.push(html); continue;
      }
      if (/^\s*[-*+]\s+/.test(l)) {
        var items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push('<li>' + inline(lines[i].replace(/^\s*[-*+]\s+/, '').replace(/^\[ \]\s*/, '☐ ').replace(/^\[x\]\s*/i, '☑ ')) + '</li>'); i++; }
        out.push('<ul>' + items.join('') + '</ul>'); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(l)) {
        var oi = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { oi.push('<li>' + inline(lines[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'); i++; }
        out.push('<ol>' + oi.join('') + '</ol>'); continue;
      }
      if (/^\s*>/.test(l)) {
        var q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(inline(lines[i].replace(/^\s*>\s?/, ''))); i++; }
        out.push('<blockquote>' + q.join('<br>') + '</blockquote>'); continue;
      }
      if (!l.trim()) { i++; continue; }
      var para = [];
      while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*[-*+]\s+|\s*\d+[.)]\s+|\s*>|\s*\|.*\|\s*$)/.test(lines[i])) { para.push(inline(lines[i])); i++; }
      out.push('<p>' + para.join('<br>') + '</p>');
    }
    return out.join('\n');
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg, resultId) {
    var el = $('toast');
    el.innerHTML = '';
    var span = document.createElement('span'); span.textContent = msg; el.appendChild(span);
    if (resultId) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tlink'; b.textContent = t('open');
      b.addEventListener('click', function () { openViewer(resultId); el.classList.remove('on'); });
      el.appendChild(b);
    }
    el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, resultId ? 5200 : 2600);
  }

  /* ---------- activity feed ---------- */
  function log(kind, text, resultId, action) {
    feed.unshift({ kind: kind, text: text, time: Date.now(), result: resultId || null, action: action || null });
    feed = feed.slice(0, 120);
    renderFeed();
  }
  function renderFeed() {
    var el = $('feed');
    if (!feed.length) {
      el.innerHTML = '<div class="empty"><p>' + U.esc(t('feedEmpty')) + '</p><div class="examples">' +
        [t('ex1'), t('ex2'), t('ex3')].map(function (x) { return '<button type="button" class="chip-btn" data-ex="' + U.esc(x) + '">' + U.esc(x) + '</button>'; }).join('') + '</div></div>';
      return;
    }
    el.innerHTML = feed.map(function (f) {
      var extra = '';
      if (f.result) extra = '<button type="button" class="link" data-open="' + U.esc(f.result) + '">' + U.esc(t('open')) + '</button>';
      if (f.action === 'ai') extra = '<button type="button" class="link" data-ai="1">' + U.esc(t('aiConnect')) + '</button>';
      return '<li class="ev ev-' + f.kind + '"><span class="ev-time">' + timeStr(f.time) + '</span><span class="ev-text">' + U.esc(f.text) + '</span>' + extra + '</li>';
    }).join('');
    el.innerHTML = '<ul class="evs">' + el.innerHTML + '</ul>';
  }
  var STEPS = ['routing', 'working', 'review', 'done'];
  function renderQueue() {
    var el = $('queue');
    if (!active.length && !queue.length) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    var h = active.length > 1 ? '<div class="q-head">' + U.esc(t('qActive', { n: active.length })) + '</div>' : '';
    active.forEach(function (task) {
      var cur = STEPS.indexOf(task.status);
      h += '<div class="q-now"><div class="q-title"><span class="spin" aria-hidden="true"></span><b>' + U.esc(short(task.text, 60)) + '</b>' +
        '<button type="button" class="x qx" data-stop="' + U.esc(task.id) + '" aria-label="' + U.esc(t('stopTask')) + '" title="' + U.esc(t('stopTask')) + '">×</button></div>';
      h += '<ol class="q-steps">' + STEPS.map(function (st, i) {
        var skip = st === 'review' && !task.review;
        return '<li class="' + (skip ? 'skip' : i < cur ? 'did' : i === cur ? 'now' : '') + '">' + U.esc(t('step_' + st)) + '</li>';
      }).join('') + '</ol>';
      if (task.staffName) h += '<div class="q-who">' + U.esc(t('qWho', { name: task.staffName, dept: task.deptName })) + '</div>';
      h += '</div>';
    });
    if (queue.length) {
      h += '<div class="q-wait">' + U.esc(t('qWaiting', { n: queue.length })) + '</div><ul class="q-list">' + queue.map(function (q) {
        var who = q.target !== 'auto' && findStaff(q.target);
        return '<li><span>' + U.esc(short(q.text, 44)) + (who ? ' <em>· ' + U.esc(who.staff.name) + '</em>' : '') + '</span><button type="button" class="x qx" data-stop="' + U.esc(q.id) + '" aria-label="' + U.esc(t('stopTask')) + '">×</button></li>';
      }).join('') + '</ul>';
    }
    el.innerHTML = h;
  }

  /* ---------- results ---------- */
  var unseen = 0;
  function verdictBadge(r) {
    if (r.verdict === 'pass') return '<span class="badge ok">' + U.esc(t('vPass')) + '</span>';
    if (r.verdict === 'revise') return '<span class="badge warn">' + U.esc(r.revised ? t('vRevised') : t('vRevise')) + '</span>';
    return '<span class="badge">' + U.esc(t('vNone')) + '</span>';
  }
  function renderResults() {
    var el = $('results');
    if (!S.results.length) { el.innerHTML = '<div class="empty"><p>' + U.esc(t('resultsEmpty')) + '</p></div>'; return; }
    el.innerHTML = '<ul class="res">' + S.results.map(function (r) {
      return '<li><button type="button" class="res-item" data-open="' + U.esc(r.id) + '"><span class="res-title">' + U.esc(r.title || t('untitled')) + '</span>' +
        '<span class="res-meta">' + U.esc(r.staff + ' · ' + r.dept + ' · ' + dateStr(r.created)) + '</span>' + verdictBadge(r) + '</button></li>';
    }).join('') + '</ul>';
  }
  var viewing = null;
  function openViewer(id) {
    var r = S.results.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    viewing = r;
    $('vTitle').textContent = r.title || t('untitled');
    $('vMeta').innerHTML = U.esc(t('vMeta', { name: r.staff, dept: r.dept, time: dateStr(r.created), engine: r.engine || '-' })) + ' ' + verdictBadge(r);
    $('vTask').textContent = r.task;
    $('vBody').innerHTML = md(r.text);
    var nb = $('vNotes');
    if (r.notes) { nb.hidden = false; $('vNotesBody').innerHTML = md(r.notes); $('vNotesTitle').textContent = t('vNotesTitle', { name: r.reviewer || '' }); }
    else nb.hidden = true;
    showDialog($('dlgView'));
  }
  function resultMarkdown(r) {
    return '# ' + (r.title || '') + '\n\n' + '> ' + t('vMeta', { name: r.staff, dept: r.dept, time: dateStr(r.created), engine: r.engine || '-' }) + '\n\n' +
      '## ' + t('vTaskTitle') + '\n\n' + r.task + '\n\n## ' + t('vResultTitle') + '\n\n' + r.text + (r.notes ? '\n\n## ' + t('vNotesTitle', { name: r.reviewer || '' }) + '\n\n' + r.notes : '') + '\n';
  }

  /* ---------- downloads ---------- */
  function download(name, blob) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function safeName(s) { return String(s || 'result').replace(/[\\\/:*?"<>|#&'%]+/g, '').replace(/\s+/g, '-').slice(0, 40) || 'result'; }
  var CRC = (function () { var tb = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, (v >> 8) & 255]; }
    function u32(v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nb = enc.encode(f.name), db = enc.encode(f.data), crc = crc32(db);
      var lh = new Uint8Array([0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(db.length), u32(db.length), u16(nb.length), u16(0)));
      parts.push(lh, nb, db);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(db.length), u32(db.length), u16(nb.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nb);
      off += lh.length + nb.length + db.length;
    });
    var cd = 0; central.forEach(function (c) { cd += c.length; });
    return new Blob(parts.concat(central, [new Uint8Array([0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(files.length), u16(files.length), u32(cd), u32(off), u16(0)))]), { type: 'application/zip' });
  }
  function cleanFile(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '') || 'staff'; }
  function fileNames() {
    var used = {}, map = {};
    S.depts.forEach(function (d) { d.staff.forEach(function (s) { var b = cleanFile(s.file), n = b, k = 2; while (used[n]) { n = b + '-' + k; k++; } used[n] = 1; map[s.id] = n; }); });
    return map;
  }
  function agentMd(s, d, fileName) {
    var role = s.role || t('noRole');
    var desc = !isKo()
      ? d.name + ' team: ' + s.name + '. ' + role + (s.desc ? '. ' + s.desc : '') + ' Use when a request fits this role.'
      : d.name + ' 부서의 ' + s.name + '입니다. ' + role + (s.desc ? '. ' + s.desc : '') + ' 관련 요청이 오면 사용합니다.';
    return '---\nname: ' + fileName + '\ndescription: ' + JSON.stringify(desc) + '\ntools: Read, Grep, Glob\nmodel: ' + s.model + '\n---\n\n' + agentBody(s, d);
  }
  function claudeMd(map) {
    var en = !isKo(), boss = bossInfo();
    var s = en
      ? '# ' + S.company + ' (boss rules)\n\nIn this folder, Claude is the boss' + (boss ? ' (' + boss.staff.name + ')' : '') + '. The boss reads each request first and hands it to one suitable staff member.\n\n## Rules\n\n- Call one staff member per request. If several are needed, call them one at a time.\n- Answer simple questions directly without calling staff.\n- Send only the final result to the review department, if there is one.\n- Never pass passwords, keys, or personal information to staff.\n\n## Departments and staff\n\n'
      : '# ' + S.company + ' (사장 규칙)\n\n이 폴더에서 Claude는 사장' + (boss ? '(' + boss.staff.name + ')' : '') + '입니다. 요청을 먼저 읽고 알맞은 직원 한 명에게 넘깁니다.\n\n## 규칙\n\n- 요청 하나에 직원은 한 명만 부릅니다. 여러 명이 필요하면 한 명씩 차례로 부릅니다.\n- 간단한 질문은 직원을 거치지 않고 바로 답합니다.\n- 검토 부서가 있으면 최종 결과물만 검토를 거칩니다.\n- 비밀번호, 키, 개인정보는 직원에게 넘기지 않습니다.\n\n## 부서와 직원\n\n';
    S.depts.forEach(function (d) {
      s += '### ' + d.name + (d.type !== 'work' ? ' (' + t('type_' + d.type) + ')' : '') + '\n';
      if (!d.staff.length) s += en ? '- (no staff)\n' : '- (직원 없음)\n';
      d.staff.forEach(function (x) { if (boss && x.id === boss.staff.id) return; s += '- ' + x.name + ' (`' + map[x.id] + '`)' + (x.role ? ': ' + x.role : '') + '\n'; });
      s += '\n';
    });
    return s;
  }
  function exportZip() {
    var map = fileNames(), files = [], boss = bossInfo();
    S.depts.forEach(function (d) { d.staff.forEach(function (s) { if (boss && s.id === boss.staff.id) return; files.push({ name: '.claude/agents/' + map[s.id] + '.md', data: agentMd(s, d, map[s.id]) }); }); });
    if (!files.length) { toast(t('toastNoStaff')); return; }
    files.push({ name: 'CLAUDE.md', data: claudeMd(map) });
    download('cloud-office-agents.zip', makeZip(files));
    toast(t('toastZip', { n: files.length - 1 }));
  }

  /* ---------- rendering ---------- */
  function renderScene() {
    SC.render(S, sel, {
      lang: lang, latin: langInfo().latin, people: people, statusLabel: statusLabel, lounge: t('lounge'), emptyRoom: t('emptyRoom'), emptyOffice: t('emptyOffice'), floorLabel: t('floorLabel')
    });
  }
  function renderChips() {
    var c = { work: 0, rest: 0, off: 0 };
    S.depts.forEach(function (d) { d.staff.forEach(function (s) { c[s.status]++; }); });
    $('chips').innerHTML = ['work', 'rest', 'off'].map(function (k) {
      return '<span class="chip"><span class="dot d-' + k + '"></span>' + U.esc(statusLabel(k)) + ' <b>' + c[k] + '</b></span>';
    }).join('');
  }
  function renderTabs() {
    var b = $('resBadge'); b.textContent = unseen; b.hidden = !unseen;
  }
  function targetOptions(selected) {
    var h = '<option value="auto">' + U.esc(t('assignAuto')) + '</option>';
    S.depts.forEach(function (d) {
      if (d.type === 'review') return;
      var boss = bossInfo();
      var items = d.staff.filter(function (s) { return !(boss && s.id === boss.staff.id); });
      if (!items.length) return;
      h += '<optgroup label="' + U.esc(d.name) + '">' + items.map(function (s) {
        return '<option value="' + U.esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' + U.esc(s.name + (s.role ? ' · ' + s.role : '')) + '</option>';
      }).join('') + '</optgroup>';
    });
    return h;
  }
  /* ---------- "assign to each" rows ---------- */
  var cmode = 'one', rows = [];
  function workerOptions(selected) {
    var boss = bossInfo(), h = '';
    S.depts.forEach(function (d) {
      if (d.type === 'review') return;
      var items = d.staff.filter(function (s) { return !(boss && s.id === boss.staff.id); });
      if (!items.length) return;
      h += '<optgroup label="' + U.esc(d.name) + '">' + items.map(function (s) {
        return '<option value="' + U.esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' + U.esc(s.name + (s.role ? ' · ' + s.role : '')) + '</option>';
      }).join('') + '</optgroup>';
    });
    return h;
  }
  function nextWorker() {
    var used = rows.map(function (r) { return r.staffId; }), all = workerList(true);
    var free = all.filter(function (w) { return used.indexOf(w.staff.id) < 0; })[0] || all[0];
    return free ? free.staff.id : '';
  }
  function ensureRows() {
    rows = rows.filter(function (r) { return r.staffId && findStaff(r.staffId); });
    while (rows.length < 2 && workerList(true).length > rows.length) rows.push({ staffId: nextWorker(), text: '' });
  }
  function renderRows() {
    ensureRows();
    $('rows').innerHTML = rows.map(function (r, i) {
      return '<div class="row" data-i="' + i + '"><select data-r="staff" aria-label="' + U.esc(t('rowStaff')) + '">' + workerOptions(r.staffId) + '</select>' +
        '<input type="text" data-r="text" maxlength="4000" value="' + U.esc(r.text) + '" placeholder="' + U.esc(t('rowTaskPh')) + '" aria-label="' + U.esc(t('rowTaskPh')) + '">' +
        '<button type="button" class="x" data-r="del" aria-label="' + U.esc(t('removeRow')) + '" title="' + U.esc(t('removeRow')) + '"' + (rows.length < 2 ? ' disabled' : '') + '>×</button></div>';
    }).join('');
  }
  function setMode(m) {
    cmode = m === 'multi' ? 'multi' : 'one';
    [].forEach.call(document.querySelectorAll('.cmode [data-mode]'), function (b) { var on = b.getAttribute('data-mode') === cmode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('composer').classList.toggle('is-multi', cmode === 'multi');
    $('taskInput').hidden = cmode === 'multi';
    $('multi').hidden = cmode !== 'multi';
    if (cmode === 'multi') renderRows();
    updateComposer();
  }
  function addRowFor(staffId, focus) {
    var empty = rows.filter(function (r) { return !r.text.trim(); });
    var row = empty.filter(function (r) { return r.staffId === staffId; })[0] || (staffId && empty.length && rows.every(function (r) { return r.staffId !== staffId; }) ? empty[0] : null);
    if (row && staffId) row.staffId = staffId;
    else { row = { staffId: staffId || nextWorker(), text: '' }; rows.push(row); }
    renderRows();
    if (focus) { var inp = $('rows').querySelectorAll('input[data-r="text"]')[rows.indexOf(row)]; if (inp) inp.focus(); }
  }
  function renderComposer() {
    var tg = $('target'), cur = tg.value;
    tg.innerHTML = targetOptions(cur);
    if (cmode === 'multi') renderRows();
    if (cur && tg.querySelector('option[value="' + (window.CSS && CSS.escape ? CSS.escape(cur) : cur) + '"]')) tg.value = cur; else tg.value = 'auto';
    updateComposer();
  }
  function updateComposer() {
    var eng = S.settings.defaultEngine;
    var note = eng === 'demo' ? t('engNoteDemo') : (ready(eng) ? t('engNote', { engine: engineLabel(eng) }) : t('engNoteMissing', { engine: engineLabel(eng) }));
    $('engNote').textContent = note;
    $('engDot').className = 'eng-dot ' + (eng === 'demo' ? 'demo' : ready(eng) ? 'on' : 'warn');
    $('stopBtn').hidden = !active.length && !queue.length;
    $('sendBtn').textContent = t(cmode === 'multi' ? 'sendAll' : 'send');
  }
  function renderAll() {
    document.documentElement.lang = langInfo().html;
    document.title = t('docTitle');
    $('company').value = S.company;
    applyStatic();
    renderChips(); renderScene(); renderComposer(); renderFeed(); renderQueue(); renderResults(); renderEditor(); renderTabs();
    setMode(cmode);
  }
  function applyStatic() {
    [].forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
    [].forEach.call(document.querySelectorAll('[data-tp]'), function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-tp'))); });
    [].forEach.call(document.querySelectorAll('[data-ta]'), function (el) { var v = t(el.getAttribute('data-ta')); el.setAttribute('aria-label', v); el.setAttribute('title', v); });
    $('lang').value = lang;
    $('followBtn').setAttribute('aria-pressed', S.settings.follow ? 'true' : 'false');
    $('soundBtn').setAttribute('aria-pressed', S.settings.sound ? 'true' : 'false');
  }

  /* ---------- popover on a staff member ---------- */
  var popFor = null;
  function closePop() { $('pop').hidden = true; popFor = null; }
  function openPop(id) {
    var x = findStaff(id); if (!x) return;
    popFor = id;
    var s = x.staff, boss = bossInfo(), isBoss = boss && boss.staff.id === id, isRev = x.dept.type === 'review';
    var eng = engineFor(s, isRev ? 'review' : 'work');
    var pop = $('pop');
    pop.innerHTML =
      '<div class="pop-head"><span class="dot d-' + s.status + '"></span><div class="pop-name"><b>' + U.esc(s.name) + '</b><span>' + U.esc(x.dept.name + (s.role ? ' · ' + s.role : '')) + '</span></div>' +
      '<button type="button" class="x" data-pop="close" aria-label="' + U.esc(t('close')) + '">×</button></div>' +
      (s.desc ? '<p class="pop-desc">' + U.esc(s.desc) + '</p>' : '') +
      (isBoss ? '<p class="pop-tag">' + U.esc(t('popBoss')) + '</p>' : isRev ? '<p class="pop-tag">' + U.esc(t('popReviewer')) + '</p>' : (s.call ? '<p class="pop-call">' + U.esc(s.call) + '</p>' : '')) +
      '<div class="pop-meta">' + U.esc(t('popEngine', { engine: engineLabel(eng) })) + (eng !== 'demo' && !ready(eng) ? ' <span class="badge warn">' + U.esc(t('needSetup')) + '</span>' : '') + '</div>' +
      '<div class="seg" role="group" aria-label="' + U.esc(t('status')) + '">' + ['work', 'rest', 'off'].map(function (k) {
        return '<button type="button" data-st="' + k + '" class="' + (s.status === k ? 'on' : '') + '"><span class="dot d-' + k + '"></span>' + U.esc(statusLabel(k)) + '</button>';
      }).join('') + '</div>' +
      '<div class="pop-actions">' + (!isBoss && !isRev ? '<button type="button" class="btn primary sm" data-pop="assign">' + U.esc(t('popAssign')) + '</button>' : '') +
      '<button type="button" class="btn sm" data-pop="edit">' + U.esc(t('popEdit')) + '</button></div>';
    pop.hidden = false;
    placePop();
  }
  function placePop() {
    if (!popFor) return;
    var pop = $('pop'), stage = $('stage'), p = SC.clientPoint(popFor);
    if (!p) { closePop(); return; }
    var r = stage.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var x = p.x - r.left - pw / 2, y = p.y - r.top - ph - 10;
    if (y < 8) y = p.y - r.top + 126 * SC.scale() + 8;
    x = Math.max(8, Math.min(r.width - pw - 8, x));
    y = Math.max(8, Math.min(r.height - ph - 8, y));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }

  /* ---------- editor panel ---------- */
  function renderEditor() {
    var boss = bossInfo();
    var h = '';
    var x = sel && findStaff(sel);
    if (x) h += staffForm(x);
    h += '<div class="ed-head"><h3>' + U.esc(t('edDepts')) + '</h3><span class="muted">' + U.esc(t('edSummary', { d: S.depts.length, n: people(S.depts.reduce(function (a, d) { return a + d.staff.length; }, 0)) })) + '</span></div>';
    if (!S.depts.length) h += '<div class="empty"><p>' + U.esc(t('emptyOffice')) + '</p></div>';
    h += S.depts.map(function (d, i) {
      return '<div class="dcard" data-did="' + U.esc(d.id) + '" style="--dc:' + d.color + '">' +
        '<div class="drow"><input type="color" data-f="color" value="' + U.esc(d.color) + '" aria-label="' + U.esc(t('deptColor')) + '">' +
        '<input type="text" data-f="name" maxlength="30" value="' + U.esc(d.name) + '" aria-label="' + U.esc(t('deptName')) + '">' +
        '<select data-f="type" aria-label="' + U.esc(t('deptType')) + '">' + ['work', 'boss', 'review'].map(function (k) { return '<option value="' + k + '"' + (d.type === k ? ' selected' : '') + '>' + U.esc(t('type_' + k)) + '</option>'; }).join('') + '</select></div>' +
        '<div class="dstaff">' + d.staff.map(function (s) {
          return '<button type="button" class="schip' + (s.id === sel ? ' on' : '') + '" data-sid="' + U.esc(s.id) + '"><span class="dot d-' + s.status + '"></span><span class="nm">' + U.esc(s.name) + '</span>' + (boss && boss.staff.id === s.id ? ' <em>' + U.esc(t('bossMark')) + '</em>' : '') + '</button>';
        }).join('') + '<button type="button" class="schip add" data-act="addstaff">' + U.esc(t('addStaff')) + '</button></div>' +
        '<div class="dacts"><button type="button" class="mini" data-act="up"' + (i === 0 ? ' disabled' : '') + ' aria-label="' + U.esc(t('moveUp')) + '">↑</button>' +
        '<button type="button" class="mini" data-act="down"' + (i === S.depts.length - 1 ? ' disabled' : '') + ' aria-label="' + U.esc(t('moveDown')) + '">↓</button>' +
        '<button type="button" class="mini" data-act="focus">' + U.esc(t('show')) + '</button>' +
        '<button type="button" class="mini danger" data-act="deldept">' + U.esc(t('delDept')) + '</button></div></div>';
    }).join('');
    h += '<div class="ed-foot"><button type="button" class="btn" data-act="adddept">' + U.esc(t('addDept')) + '</button>' +
      '<button type="button" class="btn" data-act="allin">' + U.esc(t('allIn')) + '</button>' +
      '<button type="button" class="btn" data-act="allout">' + U.esc(t('allOut')) + '</button></div>' +
      '<div class="ed-foot"><button type="button" class="btn" data-act="savejson">' + U.esc(t('saveJson')) + '</button>' +
      '<button type="button" class="btn" data-act="loadjson">' + U.esc(t('loadJson')) + '</button>' +
      '<button type="button" class="btn danger" data-act="reset">' + U.esc(t('reset')) + '</button></div>' +
      '<p class="muted small">' + U.esc(t('edNote')) + '</p>';
    $('editor').innerHTML = h;
  }
  function engineOptions(cur, withDefault) {
    var opts = withDefault ? [['default', t('engDefault', { engine: engineLabel(S.settings.defaultEngine) })]] : [];
    opts.push(['demo', t('engDemo')]);
    PROVIDER_IDS.forEach(function (p) { opts.push([p, engineLabel(p) + (ready(p) ? '' : ' (' + t('needSetup') + ')')]); });
    return opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>'; }).join('');
  }
  function staffForm(x) {
    var s = x.staff;
    return '<div class="sform" data-sid="' + U.esc(s.id) + '"><div class="ed-head"><h3>' + U.esc(t('edStaff')) + '</h3><button type="button" class="x" data-act="closeform" aria-label="' + U.esc(t('close')) + '">×</button></div>' +
      '<div class="grid2"><label>' + U.esc(t('fName')) + '<input data-sf="name" maxlength="30" value="' + U.esc(s.name) + '"></label>' +
      '<label>' + U.esc(t('fRole')) + '<input data-sf="role" maxlength="60" value="' + U.esc(s.role) + '" placeholder="' + U.esc(t('fRolePh')) + '"></label></div>' +
      '<label>' + U.esc(t('fDesc')) + '<textarea data-sf="desc" maxlength="400" rows="3" placeholder="' + U.esc(t('fDescPh')) + '">' + U.esc(s.desc) + '</textarea></label>' +
      '<label>' + U.esc(t('fCall')) + '<input data-sf="call" maxlength="200" value="' + U.esc(s.call) + '"></label>' +
      '<div class="grid2"><label>' + U.esc(t('fDept')) + '<select data-sf="dept">' + S.depts.map(function (d) { return '<option value="' + U.esc(d.id) + '"' + (d.id === x.dept.id ? ' selected' : '') + '>' + U.esc(d.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>' + U.esc(t('status')) + '<select data-sf="status">' + ['work', 'rest', 'off'].map(function (k) { return '<option value="' + k + '"' + (s.status === k ? ' selected' : '') + '>' + U.esc(statusLabel(k)) + '</option>'; }).join('') + '</select></label></div>' +
      '<label>' + U.esc(t('fEngine')) + '<select data-sf="engine">' + engineOptions(s.engine, true) + '</select></label>' +
      '<div class="grid2"><label>' + U.esc(t('fFile')) + '<input data-sf="file" maxlength="60" value="' + U.esc(s.file) + '"></label>' +
      '<label>' + U.esc(t('fModel')) + '<select data-sf="model"><option value="sonnet"' + (s.model === 'sonnet' ? ' selected' : '') + '>' + U.esc(t('mSonnet')) + '</option><option value="haiku"' + (s.model === 'haiku' ? ' selected' : '') + '>' + U.esc(t('mHaiku')) + '</option></select></label></div>' +
      '<div class="row-end"><button type="button" class="btn sm" data-act="previewmd">' + U.esc(t('previewMd')) + '</button><button type="button" class="btn sm danger" data-act="delstaff">' + U.esc(t('delStaff')) + '</button></div>' +
      '<pre class="mdprev" hidden></pre></div>';
  }
  var sceneTimer = null;
  function sceneSoon() { clearTimeout(sceneTimer); sceneTimer = setTimeout(function () { renderScene(); renderChips(); }, 140); }
  function selectStaff(id, opts) {
    sel = id; renderScene(); renderEditor(); $('p-edit').scrollTop = 0;
    if (opts && opts.tab) switchTab(opts.tab);
    if (opts && opts.focus) SC.focusStaff(id);
  }

  /* ---------- AI settings dialog ---------- */
  function renderAISettings() {
    $('defEng').innerHTML = engineOptions(S.settings.defaultEngine, false);
    $('revEng').innerHTML = '<option value="same">' + U.esc(t('revSame')) + '</option>' + engineOptions(S.settings.reviewEngine, false);
    $('optRevise').checked = !!S.settings.revise;
    $('optRemember').checked = !!S.settings.remember;
    PROVIDER_IDS.forEach(function (p) {
      var box = document.querySelector('.prov[data-p="' + p + '"]');
      box.querySelector('[data-k="key"]').value = KEYS[p] || '';
      box.querySelector('[data-k="model"]').value = S.conns[p].model || '';
      if (p === 'custom') box.querySelector('[data-k="base"]').value = S.conns.custom.base || '';
      var st = box.querySelector('.pstate');
      st.textContent = ready(p) ? t('stReady') : t('stNotSet');
      st.className = 'pstate ' + (ready(p) ? 'ok' : '');
    });
  }
  function onProvInput(e) {
    var box = e.target.closest('.prov'); if (!box) return;
    var p = box.getAttribute('data-p'), k = e.target.getAttribute('data-k');
    if (k === 'key') { KEYS[p] = e.target.value.trim(); saveKeys(); }
    else if (k === 'model') { S.conns[p].model = e.target.value.trim(); save(true); }
    else if (k === 'base') { S.conns.custom.base = e.target.value.trim(); save(true); }
    var st = box.querySelector('.pstate');
    st.textContent = ready(p) ? t('stReady') : t('stNotSet'); st.className = 'pstate ' + (ready(p) ? 'ok' : '');
    $('defEng').innerHTML = engineOptions(S.settings.defaultEngine, false);
    $('revEng').innerHTML = '<option value="same">' + U.esc(t('revSame')) + '</option>' + engineOptions(S.settings.reviewEngine, false);
    updateComposer();
  }
  async function testProvider(p, box) {
    var out = box.querySelector('.ptest');
    out.className = 'ptest'; out.textContent = t('testing');
    try {
      var reply = await E.call(connFor(p), 'Reply with the single word OK.', 'ping', null);
      out.className = 'ptest ok'; out.textContent = t('testOk', { reply: short(reply, 40) });
    } catch (e) {
      out.className = 'ptest err'; out.textContent = errText(e);
    }
  }

  /* ---------- dialogs & tabs ---------- */
  function showDialog(d) { if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function hideDialog(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
  function switchTab(name) {
    [].forEach.call(document.querySelectorAll('.tabs [data-tab]'), function (b) { var on = b.getAttribute('data-tab') === name; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.classList.toggle('on', on); });
    ['activity', 'results', 'edit'].forEach(function (n) { $('p-' + n).hidden = n !== name; });
    if (name === 'results') { unseen = 0; renderTabs(); }
  }

  /* ---------- events ---------- */
  function bind() {
    $('lang').innerHTML = CO.LANGS.map(function (l) { return '<option value="' + l.code + '">' + U.esc(l.label) + '</option>'; }).join('');
    SC.init($('scene'), $('stage'), {
      onStaff: function (id) {
        if (popFor === id) { closePop(); return; }
        sel = id; renderScene(); renderEditor(); openPop(id);
        var p = $('pop'); p.classList.remove('bounce'); void p.offsetWidth; p.classList.add('bounce');
      },
      onRoom: function (did) { closePop(); SC.focusRoom(did); },
      onBlank: function () { if (popFor) closePop(); else if (sel) { sel = null; renderScene(); renderEditor(); } },
      onDrag: closePop,
      onScroll: function () { if (popFor) placePop(); },
      onCamera: function (zoomed) { $('stage').classList.toggle('zoomed', !!zoomed); if (popFor) placePop(); }
    });
    window.addEventListener('resize', function () { if (popFor) placePop(); });

    $('company').addEventListener('input', function (e) { S.company = e.target.value.slice(0, 40) || t('defaultCompany'); save(); });
    $('lang').addEventListener('change', function (e) {
      var oldLang = lang;
      lang = LANG_CODES.indexOf(e.target.value) >= 0 ? e.target.value : 'en'; lsSet(LANGKEY, lang);
      if (!S.edited) { var f = fresh(); S.company = f.company; S.depts = f.depts; sel = null; save(true); }
      else if (translateDefaults(oldLang, lang)) toast(t('toastLangKept'));
      closePop(); renderAll();
    });
    $('btnAI').addEventListener('click', function () { renderAISettings(); showDialog($('dlgAI')); });
    $('btnZip').addEventListener('click', exportZip);

    $('fitBtn').addEventListener('click', function () { closePop(); SC.fitAll(); });
    $('zinBtn').addEventListener('click', function () { closePop(); SC.zoom(0.75); });
    $('zoutBtn').addEventListener('click', function () { closePop(); SC.zoom(1.33); });
    $('followBtn').addEventListener('click', function () { S.settings.follow = !S.settings.follow; save(true); applyStatic(); toast(S.settings.follow ? t('toastFollowOn') : t('toastFollowOff')); });
    $('soundBtn').addEventListener('click', function () { S.settings.sound = !S.settings.sound; save(true); applyStatic(); if (S.settings.sound) chime(); });

    $('pop').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !popFor) return;
      var x = findStaff(popFor); if (!x) { closePop(); return; }
      var st = b.getAttribute('data-st'), a = b.getAttribute('data-pop');
      if (st) { x.staff.status = st; save(); renderScene(); renderChips(); renderEditor(); openPop(x.staff.id); return; }
      if (a === 'close') closePop();
      if (a === 'assign' && cmode === 'multi') { closePop(); addRowFor(x.staff.id, true); toast(t('toastRowAdded', { name: x.staff.name })); return; }
      if (a === 'assign') { closePop(); renderComposer(); $('target').value = x.staff.id; $('taskInput').focus(); $('composer').classList.add('flash'); setTimeout(function () { $('composer').classList.remove('flash'); }, 700); }
      if (a === 'edit') { closePop(); selectStaff(x.staff.id, { tab: 'edit' }); var f = document.querySelector('.sform [data-sf="name"]'); if (f) f.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && popFor) closePop(); });

    $('composer').addEventListener('submit', function (e) {
      e.preventDefault();
      if (cmode === 'multi') {
        var todo = rows.filter(function (r) { return r.text.trim() && findStaff(r.staffId); });
        if (!todo.length) { toast(t('toastMultiEmpty')); var fi = $('rows').querySelector('input[data-r="text"]'); if (fi) fi.focus(); return; }
        todo.forEach(function (r) { enqueue(r.text.trim(), r.staffId, $('reviewChk').checked); r.text = ''; });
        renderRows(); toast(t('toastQueuedN', { n: todo.length })); switchTab('activity');
        return;
      }
      var v = $('taskInput').value.trim();
      if (!v) { $('taskInput').focus(); toast(t('toastEmptyTask')); return; }
      enqueue(v, $('target').value || 'auto', $('reviewChk').checked);
      $('taskInput').value = '';
      switchTab('activity');
    });
    $('taskInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); $('composer').requestSubmit ? $('composer').requestSubmit() : $('sendBtn').click(); }
    });
    $('stopBtn').addEventListener('click', stopAll);
    $('queue').addEventListener('click', function (e) { var b = e.target.closest('[data-stop]'); if (b) stopTask(b.getAttribute('data-stop')); });
    [].forEach.call(document.querySelectorAll('.cmode [data-mode]'), function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); var f = cmode === 'multi' ? $('rows').querySelector('input[data-r="text"]') : $('taskInput'); if (f) f.focus(); });
    });
    $('rows').addEventListener('input', function (e) {
      var row = e.target.closest('.row'); if (!row) return; var r = rows[+row.getAttribute('data-i')]; if (!r) return;
      if (e.target.getAttribute('data-r') === 'text') r.text = e.target.value.slice(0, 4000);
      if (e.target.getAttribute('data-r') === 'staff') r.staffId = e.target.value;
    });
    $('rows').addEventListener('change', function (e) {
      if (e.target.getAttribute('data-r') !== 'staff') return;
      var row = e.target.closest('.row'), r = rows[+row.getAttribute('data-i')]; if (r) r.staffId = e.target.value;
    });
    $('rows').addEventListener('click', function (e) {
      var b = e.target.closest('[data-r="del"]'); if (!b || rows.length < 2) return;
      rows.splice(+b.closest('.row').getAttribute('data-i'), 1); renderRows();
    });
    $('rows').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); $('composer').requestSubmit ? $('composer').requestSubmit() : $('sendBtn').click(); }
    });
    $('addRow').addEventListener('click', function () { if (rows.length >= 12) return; addRowFor('', true); });
    $('copyFirst').addEventListener('click', function () { var first = rows[0] && rows[0].text; if (!first) return; rows.forEach(function (r) { r.text = first; }); renderRows(); });
    $('engNote').addEventListener('click', function () { renderAISettings(); showDialog($('dlgAI')); });

    [].forEach.call(document.querySelectorAll('.tabs [data-tab]'), function (b) { b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); }); });

    $('feed').addEventListener('click', function (e) {
      var ex = e.target.closest('[data-ex]'); if (ex) { $('taskInput').value = ex.getAttribute('data-ex'); $('taskInput').focus(); return; }
      var o = e.target.closest('[data-open]'); if (o) { openViewer(o.getAttribute('data-open')); return; }
      if (e.target.closest('[data-ai]')) { renderAISettings(); showDialog($('dlgAI')); }
    });
    $('results').addEventListener('click', function (e) { var o = e.target.closest('[data-open]'); if (o) openViewer(o.getAttribute('data-open')); });

    var ed = $('editor');
    ed.addEventListener('input', function (e) {
      var f = e.target.getAttribute('data-f'), sf = e.target.getAttribute('data-sf');
      if (f) {
        var card = e.target.closest('.dcard'), d = S.depts.filter(function (x) { return x.id === card.getAttribute('data-did'); })[0]; if (!d) return;
        if (f === 'name') d.name = e.target.value.slice(0, 30) || t('unnamedDept');
        if (f === 'color' && /^#[0-9a-fA-F]{6}$/.test(e.target.value)) { d.color = e.target.value; card.style.setProperty('--dc', d.color); }
        save(); sceneSoon(); renderComposer();
        return;
      }
      if (sf) {
        var x = sel && findStaff(sel); if (!x) return;
        var v = e.target.value;
        if (sf === 'dept') {
          var to = S.depts.filter(function (d2) { return d2.id === v; })[0];
          if (to && to !== x.dept) {
            if (to.staff.length >= 30) { toast(t('toastFull')); e.target.value = x.dept.id; return; }
            x.dept.staff.splice(x.si, 1); to.staff.push(x.staff); save(); renderScene(); renderChips(); renderEditor(); renderComposer();
          }
          return;
        }
        if (sf === 'file') v = v.slice(0, 60);
        x.staff[sf] = v;
        if (sf === 'name' && !v.trim()) x.staff.name = t('newStaff');
        save();
        if (sf === 'status' || sf === 'engine') { renderScene(); renderChips(); var chip = ed.querySelector('.schip[data-sid="' + (window.CSS && CSS.escape ? CSS.escape(x.staff.id) : x.staff.id) + '"] .dot'); if (chip) chip.className = 'dot d-' + x.staff.status; }
        else sceneSoon();
        if (sf === 'name' || sf === 'role') { renderComposer(); var c2 = ed.querySelector('.schip.on .nm'); if (c2 && sf === 'name') c2.textContent = x.staff.name; }
        var pv = ed.querySelector('.mdprev'); if (pv && !pv.hidden) pv.textContent = previewText(x);
      }
    });
    ed.addEventListener('change', function (e) {
      if (e.target.getAttribute('data-f') === 'type') {
        var card = e.target.closest('.dcard'), d = S.depts.filter(function (x) { return x.id === card.getAttribute('data-did'); })[0]; if (!d) return;
        d.type = e.target.value; save(); renderScene(); renderEditor(); renderComposer();
      }
    });
    ed.addEventListener('click', function (e) {
      var chip = e.target.closest('.schip[data-sid]');
      if (chip) { selectStaff(chip.getAttribute('data-sid'), { focus: true }); return; }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.getAttribute('data-act'), card = b.closest('.dcard'), d = card && S.depts.filter(function (x) { return x.id === card.getAttribute('data-did'); })[0];
      var i = d ? S.depts.indexOf(d) : -1;
      if (a === 'up' && i > 0) { S.depts.splice(i - 1, 0, S.depts.splice(i, 1)[0]); save(); renderAll(); }
      else if (a === 'down' && i >= 0 && i < S.depts.length - 1) { S.depts.splice(i + 1, 0, S.depts.splice(i, 1)[0]); save(); renderAll(); }
      else if (a === 'focus' && d) { SC.focusRoom(d.id); }
      else if (a === 'addstaff' && d) {
        if (d.staff.length >= 30) { toast(t('toastFull')); return; }
        var n = 1; S.depts.forEach(function (x) { n += x.staff.length; });
        var s = { id: U.uid(), name: t('newStaff'), role: '', desc: '', call: '', status: 'work', engine: 'default', model: 'sonnet', file: 'staff-' + n };
        d.staff.push(s); save(); sel = s.id; renderAll(); SC.focusStaff(s.id);
        var f = document.querySelector('.sform [data-sf="name"]'); if (f) { f.focus(); f.select(); }
      }
      else if (a === 'deldept' && d) {
        if (d.staff.length && !window.confirm(t('confirmDelDept', { name: d.name, n: d.staff.length }))) return;
        if (sel && findStaff(sel) && findStaff(sel).dept === d) sel = null;
        S.depts.splice(i, 1); save(); renderAll();
      }
      else if (a === 'adddept') {
        if (S.depts.length >= 24) { toast(t('toastMaxDept')); return; }
        S.depts.push({ id: U.uid(), name: t('newDept'), color: PALETTE[S.depts.length % PALETTE.length], type: 'work', staff: [] }); save(); renderAll();
      }
      else if (a === 'allin' || a === 'allout') { S.depts.forEach(function (x) { x.staff.forEach(function (s2) { s2.status = a === 'allin' ? 'work' : 'off'; }); }); save(); renderAll(); }
      else if (a === 'savejson') {
        download('cloud-office.json', new Blob([JSON.stringify({ app: 'cloud-office', v: 2, company: S.company, edited: true, depts: S.depts, settings: S.settings, conns: S.conns, results: S.results }, null, 2)], { type: 'application/json' }));
        toast(t('toastSaved'));
      }
      else if (a === 'loadjson') { $('fileIn').click(); }
      else if (a === 'reset') {
        if (!window.confirm(t('confirmReset'))) return;
        var f2 = fresh(); f2.settings = S.settings; f2.conns = S.conns; S = f2; sel = null; save(true); renderAll(); SC.fitAll(); toast(t('toastReset'));
      }
      else if (a === 'closeform') { sel = null; renderScene(); renderEditor(); }
      else if (a === 'delstaff') {
        var x = sel && findStaff(sel); if (!x) return;
        if (!window.confirm(t('confirmDelStaff', { name: x.staff.name }))) return;
        x.dept.staff.splice(x.si, 1); sel = null; save(); renderAll();
      }
      else if (a === 'previewmd') {
        var x2 = sel && findStaff(sel), pv = ed.querySelector('.mdprev'); if (!x2 || !pv) return;
        pv.hidden = !pv.hidden; if (!pv.hidden) pv.textContent = previewText(x2);
      }
    });
    $('fileIn').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 3000000) { toast(t('toastTooBig')); return; }
      var r = new FileReader();
      r.onload = function () {
        try { var v = validate(JSON.parse(r.result)); if (!v) throw 0; v.edited = true; S = v; sel = null; save(); renderAll(); SC.fitAll(); toast(t('toastLoaded')); }
        catch (err) { toast(t('toastBadFile')); }
      };
      r.readAsText(f); e.target.value = '';
    });

    // AI dialog
    var dlg = $('dlgAI');
    dlg.addEventListener('input', onProvInput);
    $('defEng').addEventListener('change', function (e) { S.settings.defaultEngine = e.target.value; save(true); updateComposer(); });
    $('revEng').addEventListener('change', function (e) { S.settings.reviewEngine = e.target.value; save(true); });
    $('optRevise').addEventListener('change', function (e) { S.settings.revise = e.target.checked; save(true); });
    $('optRemember').addEventListener('change', function (e) { S.settings.remember = e.target.checked; save(true); saveKeys(); });
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-test]'); if (b) { testProvider(b.getAttribute('data-test'), b.closest('.prov')); return; }
      var sh = e.target.closest('[data-show]'); if (sh) { var inp = sh.parentNode.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; sh.textContent = inp.type === 'password' ? t('showKey') : t('hideKey'); return; }
      if (e.target.closest('[data-close]') || e.target === dlg) hideDialog(dlg);
    });
    dlg.addEventListener('close', function () { renderEditor(); updateComposer(); if (popFor) openPop(popFor); });

    // viewer
    var vd = $('dlgView');
    vd.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]');
      if (e.target === vd || (b && b.getAttribute('data-v') === 'close')) { hideDialog(vd); return; }
      if (!b || !viewing) return;
      var a = b.getAttribute('data-v');
      if (a === 'copy') {
        var txt = viewing.text;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(t('toastCopied')); }, function () { toast(t('toastCopyFail')); });
        else toast(t('toastCopyFail'));
      }
      if (a === 'md') download(safeName(viewing.title) + '.md', new Blob([resultMarkdown(viewing)], { type: 'text/markdown;charset=utf-8' }));
      if (a === 'pdf') printResult(viewing);
      if (a === 'del') {
        if (!window.confirm(t('confirmDelResult'))) return;
        S.results = S.results.filter(function (r) { return r.id !== viewing.id; }); save(true); renderResults(); hideDialog(vd); viewing = null;
      }
    });
  }
  // Swap untouched sample text (names, roles, descriptions) into the new language; keep anything the user wrote.
  // Returns true if some text was left as the user wrote it.
  function translateDefaults(from, to) {
    if (from === to) return false;
    var a = CO.sample(from), b = CO.sample(to), kept = false;
    function key(id) { return String(id).split('-')[0]; }
    var da = {}, db = {}, sa = {}, sb = {};
    a.depts.forEach(function (d) { da[d.id] = d; d.staff.forEach(function (s) { sa[key(s.id)] = s; }); });
    b.depts.forEach(function (d) { db[d.id] = d; d.staff.forEach(function (s) { sb[key(s.id)] = s; }); });
    if (S.company === a.company) S.company = b.company; else kept = true;
    S.depts.forEach(function (d) {
      if (da[d.id] && db[d.id]) { if (d.name === da[d.id].name) d.name = db[d.id].name; else kept = true; } else kept = true;
      d.staff.forEach(function (s) {
        var k = key(s.id), o = sa[k], n = sb[k];
        if (!o || !n || s.id.indexOf(k + '-') !== 0) { kept = true; return; }
        ['name', 'role', 'desc', 'call'].forEach(function (f) { if (s[f] === o[f]) s[f] = n[f]; else if (s[f]) kept = true; });
      });
    });
    save();
    return kept;
  }
  function previewText(x) { var map = fileNames(); return '# .claude/agents/' + map[x.staff.id] + '.md\n\n' + agentMd(x.staff, x.dept, map[x.staff.id]); }
  function printResult(r) {
    var pa = $('printArea');
    pa.innerHTML = '<h1>' + U.esc(r.title || '') + '</h1><p class="pmeta">' + U.esc(S.company + ' · ' + t('vMeta', { name: r.staff, dept: r.dept, time: dateStr(r.created), engine: r.engine || '-' })) + '</p>' +
      '<h2>' + U.esc(t('vTaskTitle')) + '</h2><p>' + U.esc(r.task).replace(/\n/g, '<br>') + '</p><h2>' + U.esc(t('vResultTitle')) + '</h2>' + md(r.text) +
      (r.notes ? '<h2>' + U.esc(t('vNotesTitle', { name: r.reviewer || '' })) + '</h2>' + md(r.notes) : '');
    document.body.classList.add('printing');
    var done = function () { document.body.classList.remove('printing'); pa.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); setTimeout(function () { if (document.body.classList.contains('printing')) done(); }, 1500); }, 50);
  }

  /* ---------- start ---------- */
  bind();
  renderAll();
  switchTab('activity');
  if (location.hash === '#demo') setTimeout(function () { enqueue(t('ex1'), 'auto', true); }, 800);
  CO.app = { state: function () { return S; }, enqueue: enqueue, openViewer: openViewer, switchTab: switchTab, select: function (id) { selectStaff(id, { focus: true }); }, openAI: function () { renderAISettings(); showDialog($('dlgAI')); } };
})();
