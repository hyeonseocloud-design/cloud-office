/* Cloud Office - AI providers. Calls go straight from this browser to the provider you choose. */
(function () {
  'use strict';
  var CO = window.CO = window.CO || {};

  var PROVIDERS = {
    demo: { label: 'Demo', needsKey: false },
    anthropic: { label: 'Claude (Anthropic)', model: 'claude-sonnet-5-5', needsKey: true, docs: 'https://docs.claude.com/en/docs/about-claude/models/overview' },
    openai: { label: 'OpenAI', model: 'gpt-6.2-sol', needsKey: true, docs: 'https://developers.openai.com/api/docs/models' },
    gemini: { label: 'Google Gemini', model: 'gemini-3.8-flash', needsKey: true, docs: 'https://ai.google.dev/gemini-api/docs/models' },
    custom: { label: 'OpenAI-compatible', model: '', needsKey: false, base: 'http://localhost:11434/v1' }
  };

  function EngineError(code, message, status) {
    var e = new Error(message || code); e.code = code; e.status = status; return e;
  }

  function linkSignal(parent, ms) {
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort('timeout'); }, ms);
    var onAbort = function () { ctrl.abort('user'); };
    if (parent) { if (parent.aborted) ctrl.abort('user'); else parent.addEventListener('abort', onAbort); }
    return {
      signal: ctrl.signal,
      done: function () { clearTimeout(timer); if (parent) parent.removeEventListener('abort', onAbort); },
      timedOut: function () { return ctrl.signal.aborted && !(parent && parent.aborted); }
    };
  }

  async function postJSON(url, headers, body, parentSignal) {
    var link = linkSignal(parentSignal, 120000), res, text;
    try {
      res = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body), signal: link.signal });
      text = await res.text();
    } catch (err) {
      var timedOut = link.timedOut();
      link.done();
      if (timedOut) throw EngineError('timeout');
      if (err && err.name === 'AbortError') throw EngineError('aborted');
      throw EngineError('network', err && err.message);
    }
    link.done();
    var j = null; try { j = JSON.parse(text); } catch (e) { }
    if (!res.ok) {
      var msg = '';
      if (j && j.error) msg = typeof j.error === 'string' ? j.error : (j.error.message || j.error.type || '');
      else if (j && j.message) msg = j.message;
      else msg = String(text || '').slice(0, 200);
      var s = res.status;
      var code = (s === 401 || s === 403) ? 'auth' : s === 404 ? 'model' : s === 429 ? 'rate' : (s === 400 || s === 422) ? 'bad' : 'http';
      throw EngineError(code, String(msg).slice(0, 300), s);
    }
    if (!j) throw EngineError('parse');
    return j;
  }

  function textOf(parts) { return (parts || []).map(function (p) { return p && typeof p.text === 'string' ? p.text : ''; }).join(''); }

  async function call(conn, system, user, signal) {
    var p = conn.provider, model = String(conn.model || '').trim(), key = String(conn.key || '').trim(), j, text = '';
    if (PROVIDERS[p] && PROVIDERS[p].needsKey && !key) throw EngineError('nokey');
    if (!model) throw EngineError('nomodel');
    if (p === 'anthropic') {
      j = await postJSON('https://api.anthropic.com/v1/messages', {
        'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      }, { model: model, max_tokens: 2048, system: system, messages: [{ role: 'user', content: user }] }, signal);
      text = (j.content || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('\n');
    } else if (p === 'openai') {
      j = await postJSON('https://api.openai.com/v1/responses', {
        'content-type': 'application/json', 'authorization': 'Bearer ' + key
      }, { model: model, instructions: system, input: user }, signal);
      if (typeof j.output_text === 'string' && j.output_text) text = j.output_text;
      else text = (j.output || []).map(function (o) {
        return (o && o.content || []).filter(function (x) { return x && (x.type === 'output_text' || x.type === 'text'); }).map(function (x) { return x.text; }).join('');
      }).join('\n');
    } else if (p === 'gemini') {
      j = await postJSON('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        'content-type': 'application/json', 'x-goog-api-key': key
      }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }] }, signal);
      var cand = j.candidates && j.candidates[0];
      text = cand && cand.content ? textOf(cand.content.parts) : '';
      if (!text && j.promptFeedback && j.promptFeedback.blockReason) throw EngineError('blocked', j.promptFeedback.blockReason);
    } else if (p === 'custom') {
      var base = String(conn.base || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\/[^\s]+$/i.test(base)) throw EngineError('base');
      var headers = { 'content-type': 'application/json' };
      if (key) headers.authorization = 'Bearer ' + key;
      j = await postJSON(base + '/chat/completions', headers, {
        model: model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
      }, signal);
      var msg = j.choices && j.choices[0] && j.choices[0].message;
      text = msg ? (typeof msg.content === 'string' ? msg.content : textOf(msg.content)) : '';
    } else {
      throw EngineError('provider');
    }
    text = String(text || '').trim();
    if (!text) throw EngineError('empty');
    return text;
  }

  /* ---------- demo mode: no key, no network ---------- */
  function wait(ms, signal) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(resolve, ms);
      if (signal) signal.addEventListener('abort', function () { clearTimeout(t); reject(EngineError('aborted')); }, { once: true });
    });
  }
  var demo = {
    work: async function (ctx, lang, signal) {
      await wait(1400 + Math.random() * 900, signal);
      var task = ctx.task.replace(/\s+/g, ' ').slice(0, 120);
      if (lang === 'en') {
        return '## ' + task + '\n\n' +
          'This is a **demo answer** from **' + ctx.staff + '** (' + (ctx.role || 'staff') + ', ' + ctx.dept + '). Connect a real AI in **AI connections** and this space will hold the real work.\n\n' +
          '### How I would handle it\n1. Restate the request in one line: "' + task + '"\n2. Decide what a good result looks like from the ' + (ctx.role || 'team') + ' point of view.\n3. Write a first draft and pass it to review.\n\n' +
          (ctx.notes ? '### What changed after review\n- ' + ctx.notes.split('\n').filter(Boolean).slice(0, 3).join('\n- ') + '\n\n' : '') +
          '### Next step\n- Open **AI connections** (top right), add a key, and send the same task again.';
      }
      return '## ' + task + '\n\n' +
        '**' + ctx.staff + '** (' + (ctx.role || '직원') + ', ' + ctx.dept + ')의 **데모 답변**입니다. 오른쪽 위 **AI 연결**에서 실제 AI를 연결하면 이 자리에 진짜 결과가 들어갑니다.\n\n' +
        '### 이렇게 진행할게요\n1. 요청을 한 줄로 정리합니다: "' + task + '"\n2. ' + (ctx.role || '담당 업무') + ' 관점에서 좋은 결과의 기준을 잡습니다.\n3. 초안을 쓰고 검토팀에 넘깁니다.\n\n' +
        (ctx.notes ? '### 검토 후 고친 점\n- ' + ctx.notes.split('\n').filter(Boolean).slice(0, 3).join('\n- ') + '\n\n' : '') +
        '### 다음 할 일\n- **AI 연결**에서 키를 넣고 같은 일을 다시 맡겨 보세요.';
    },
    review: async function (ctx, lang, signal) {
      await wait(1100 + Math.random() * 600, signal);
      return lang === 'en'
        ? 'PASS\n- Demo review: the structure and next steps are clear.\n- With a real AI connected, this reviewer checks facts and wording.'
        : 'PASS\n- 데모 검토: 구성과 다음 할 일이 분명합니다.\n- 실제 AI를 연결하면 사실과 문장을 꼼꼼히 확인합니다.';
    }
  };

  CO.engine = { PROVIDERS: PROVIDERS, call: call, demo: demo, wait: wait, Error: EngineError };
})();
