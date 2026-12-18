/* Cloud Office - text in Korean and English, and the sample office. */
(function () {
  'use strict';
  var CO = window.CO = window.CO || {};

  CO.I18N = {
    ko: {
      docTitle: 'Cloud Office · AI 사무실', tagline: 'AI 직원들이 일하는 사무실', companyLabel: '회사 이름', defaultCompany: '우리 회사 AI 사무실',
      langLabel: '언어', aiConnect: 'AI 연결', exportZip: '직원 파일 받기',
      st_work: '근무중', st_rest: '휴식', st_off: '퇴근', status: '상태',
      fit: '전체 보기', zoomIn: '확대', zoomOut: '축소', follow: '일하는 직원 따라가기', sound: '완료 알림 소리',
      hintClick: '직원이나 부서 이름표를 눌러 보세요', floorLabel: '1F · CLOUD OFFICE', lounge: '라운지', emptyRoom: '아직 직원이 없어요', emptyOffice: '부서가 없습니다. 편집 탭에서 부서를 추가해 보세요.',
      composerPh: '사장에게 일을 맡겨 보세요. 예: 다음 주 팀 회의 안건을 정리해줘', composerHint: 'Ctrl+Enter로 보내기',
      targetLabel: '담당', assignAuto: '사장이 알아서 배정', reviewLabel: '검토 거치기', send: '맡기기', stop: '멈추기',
      engNoteDemo: '지금은 데모 모드예요. 키 없이 흐름만 보여 줍니다. 눌러서 AI 연결', engNote: '지금 엔진: {engine}', engNoteMissing: '{engine} 설정이 필요해요. 눌러서 AI 연결',
      tabActivity: '활동', tabResults: '결과함', tabEdit: '편집',
      feedEmpty: '아직 활동이 없어요. 아래 예시를 눌러 첫 일을 맡겨 보세요.',
      ex1: '다음 주 팀 회의 안건 5개를 뽑아줘', ex2: '신제품 소개 문구 3개 써줘', ex3: '고객 문의 답변 초안을 예의 바르게 써줘',
      step_routing: '사장 배정', step_working: '작업', step_review: '검토', step_done: '완료',
      qWho: '담당: {dept} {name}', qWaiting: '대기 중인 일 {n}개',
      logQueued: '새 일: "{task}"', logRouted: '{boss} → {dept} {name}에게 배정했어요', logRoutedNoBoss: '{dept} {name}에게 배정했어요',
      logRouteGuess: '사장 답에서 담당자를 찾지 못해 내용으로 골랐어요', logRouteFallback: '배정에 실패해 내용으로 골랐어요: {reason}',
      logCalledIn: '{name} 직원을 출근시켰어요', logWorking: '{name} 작업 시작 ({engine})', logReviewing: '{name} 검토 시작 ({engine})',
      logPass: '{name}: 검토 통과', logRevise: '{name}: 수정 요청', logRevised: '{name}: 검토 메모를 반영해 고쳤어요', logNoReviewer: '검토 부서가 없어 검토 없이 마쳤어요',
      logDone: '완료: "{title}" 결과함에 넣었어요', logStopped: '일을 멈췄어요',
      bGot: '받았어요', bAssign: '{name}님 부탁해요', bWorking: '작성 중', bDone: '다 했어요!', bReviewing: '검토 중', bPass: '검토 통과!', bRevise: '수정 부탁해요', bFixing: '고치는 중', bStopped: '멈췄어요', bError: '문제가 생겼어요',
      open: '열기', toastDone: '결과가 결과함에 도착했어요',
      resultsEmpty: '완성된 결과가 여기에 쌓여요. 결과는 Markdown 파일이나 PDF로 저장할 수 있어요.', untitled: '제목 없음',
      vPass: '검토 통과', vRevise: '수정 요청', vRevised: '검토 반영', vNone: '검토 없음',
      vMeta: '{dept} {name} · {time} · {engine}', vTaskTitle: '요청', vResultTitle: '결과', vNotesTitle: '검토 메모 · {name}',
      copy: '복사', downloadMd: 'Markdown 저장', savePdf: 'PDF로 저장', del: '삭제', close: '닫기',
      toastCopied: '복사했어요', toastCopyFail: '복사가 막혀 있어요. 본문을 직접 선택해 복사해 주세요', confirmDelResult: '이 결과를 삭제할까요?',
      popBoss: '사장: 들어온 일을 읽고 직원에게 나눠 줍니다', popReviewer: '검토 담당: 완성된 결과물을 확인합니다', popEngine: '사용 AI: {engine}', needSetup: '설정 필요',
      popAssign: '이 직원에게 맡기기', popEdit: '편집',
      edDepts: '부서', edSummary: '{d}개 부서 · {n}', edStaff: '선택한 직원', deptColor: '부서 색', deptName: '부서 이름', deptType: '부서 종류',
      type_work: '일반 부서', type_boss: '사장실', type_review: '검토 부서', bossMark: '사장',
      addStaff: '+ 직원', moveUp: '위로', moveDown: '아래로', show: '보기', delDept: '삭제', addDept: '+ 부서 추가', allIn: '전원 출근', allOut: '전원 퇴근',
      saveJson: '사무실 저장 (.json)', loadJson: '불러오기', reset: '처음 상태로',
      edNote: '사장실의 첫 번째 직원이 사장이 되어 일을 나눕니다. 검토 부서 직원은 결과물을 확인합니다. 내용은 이 브라우저에만 저장됩니다.',
      fName: '이름', fRole: '하는 일 (한 줄)', fRolePh: '예: 보고서 초안', fDesc: '설명', fDescPh: '이 직원이 어떤 일을 어떻게 하는지 적어 주세요', fCall: '이렇게 부르세요 (예시 말)',
      fDept: '소속 부서', fEngine: '사용할 AI', fFile: 'Claude Code 파일 이름', fModel: 'Claude Code 모델', mSonnet: '보통 (sonnet)', mHaiku: '가볍게 (haiku) · 토큰 절약',
      previewMd: '파일 미리보기', delStaff: '직원 삭제', engDefault: '기본값 따르기 ({engine})', engDemo: '데모 (키 없이 흉내)', engCustom: 'OpenAI 호환',
      noRole: '담당 업무', newStaff: '새 직원', newDept: '새 부서', unnamedDept: '이름 없는 부서',
      confirmDelDept: '"{name}" 부서와 직원 {n}명을 삭제할까요?', confirmDelStaff: '"{name}" 직원을 삭제할까요?', confirmReset: '부서와 직원을 처음 예시로 되돌릴까요? AI 연결 설정과 결과함은 그대로 둡니다.',
      toastReset: '처음 예시로 되돌렸어요', toastFull: '한 부서에는 30명까지 둘 수 있어요', toastMaxDept: '부서는 24개까지 만들 수 있어요', toastSaved: '사무실을 파일로 저장했어요',
      toastTooBig: '파일이 너무 커요', toastLoaded: '사무실을 불러왔어요', toastBadFile: '불러올 수 없는 파일이에요', toastNoStaff: '내려받을 직원이 없어요', toastZip: '직원 {n}명의 Claude Code 파일을 내려받았어요',
      toastLangKept: '직접 입력한 내용은 쓴 언어 그대로 두었어요', toastFollowOn: '일하는 직원을 따라가요', toastFollowOff: '화면을 고정했어요', toastEmptyTask: '맡길 일을 먼저 적어 주세요', toastStorage: '브라우저 저장 공간이 가득 차서 저장하지 못했어요',
      aiTitle: 'AI 연결', aiIntro: 'API 키를 넣으면 직원들이 실제 AI로 일합니다. 키는 이 브라우저에서 해당 회사 서버로만 바로 보내지고, 이 사이트나 다른 곳으로는 보내지 않습니다.',
      defEngLabel: '사장과 직원의 기본 AI', revEngLabel: '검토 부서가 쓸 AI', revSame: '직원과 같은 AI', optReviseLabel: '검토에서 수정 요청이 오면 한 번 고쳐서 다시 내기',
      keyLabel: 'API 키', modelLabel: '모델 이름', baseLabel: '주소 (Base URL)', test: '연결 테스트', showKey: '보기', hideKey: '숨기기', docsLink: '모델 목록 보기',
      stReady: '사용 가능', stNotSet: '설정 안 됨', testing: '확인 중…', testOk: '연결됨: "{reply}"',
      customNote: 'Ollama, LM Studio, OpenRouter처럼 OpenAI 형식(/chat/completions)을 쓰는 곳. 키가 필요 없으면 비워 두세요.',
      rememberLabel: '키를 이 브라우저에 저장하기', rememberNote: '끄면 새로고침할 때 키가 지워집니다. 다른 사람과 같이 쓰는 컴퓨터에서는 끄세요.',
      costNote: 'API 사용료는 각 회사에 따로 나갑니다. 일 하나에 AI를 2~4번 부릅니다 (배정, 작업, 검토, 수정).',
      err_nokey: 'API 키가 없어요. AI 연결에서 키를 넣어 주세요', err_nomodel: '모델 이름이 비어 있어요', err_network: '연결하지 못했어요. 인터넷 연결이나 주소를 확인해 주세요 (브라우저 보안 정책(CORS)으로 막혔을 수도 있어요)',
      err_timeout: '응답이 너무 오래 걸려 멈췄어요', err_aborted: '멈췄어요', err_auth: '키가 맞지 않거나 권한이 없어요', err_model: '모델 이름이나 주소를 찾을 수 없어요',
      err_rate: '요청이 너무 많거나 사용 한도를 넘었어요', err_bad: '요청 형식이 맞지 않아요', err_http: 'AI 서버에서 오류가 났어요', err_parse: '응답을 읽지 못했어요',
      err_empty: '빈 답이 왔어요', err_base: '주소는 http:// 또는 https://로 시작해야 해요', err_provider: '알 수 없는 AI예요', err_blocked: '안전 정책 때문에 답을 받지 못했어요',
      err_noworkers: '일할 직원이 없어요. 편집 탭에서 직원을 추가해 주세요', err_unknown: '알 수 없는 문제가 생겼어요',
      footer: 'Cloud Office · MIT License · 내용과 키는 이 브라우저에만 저장됩니다'
    },
    en: {
      docTitle: 'Cloud Office · AI office', tagline: 'An office where AI staff work', companyLabel: 'Company name', defaultCompany: 'Our AI Office',
      langLabel: 'Language', aiConnect: 'AI connections', exportZip: 'Download staff files',
      st_work: 'Working', st_rest: 'Break', st_off: 'Off', status: 'Status',
      fit: 'Show all', zoomIn: 'Zoom in', zoomOut: 'Zoom out', follow: 'Follow the active staff', sound: 'Sound when done',
      hintClick: 'Click a staff member or a room sign', floorLabel: '1F · CLOUD OFFICE', lounge: 'Lounge', emptyRoom: 'No staff yet', emptyOffice: 'No departments yet. Add one in the Edit tab.',
      composerPh: 'Give the boss a task. e.g. Draft the agenda for next week\'s team meeting', composerHint: 'Ctrl+Enter to send',
      targetLabel: 'Assign to', assignAuto: 'Let the boss decide', reviewLabel: 'Send to review', send: 'Assign', stop: 'Stop',
      engNoteDemo: 'Demo mode: shows the flow without a key. Click to connect an AI', engNote: 'Engine: {engine}', engNoteMissing: '{engine} needs setup. Click to connect',
      tabActivity: 'Activity', tabResults: 'Results', tabEdit: 'Edit',
      feedEmpty: 'Nothing has happened yet. Click an example below to give the first task.',
      ex1: 'List 5 agenda items for next week\'s team meeting', ex2: 'Write 3 taglines for our new product', ex3: 'Draft a polite reply to a customer inquiry',
      step_routing: 'Boss assigns', step_working: 'Work', step_review: 'Review', step_done: 'Done',
      qWho: '{name} · {dept}', qWaiting: '{n} task(s) waiting',
      logQueued: 'New task: "{task}"', logRouted: '{boss} assigned it to {name} ({dept})', logRoutedNoBoss: 'Assigned to {name} ({dept})',
      logRouteGuess: 'The boss reply named no one, so the staff was picked by topic', logRouteFallback: 'Routing failed, picked by topic instead: {reason}',
      logCalledIn: '{name} was called in to work', logWorking: '{name} started working ({engine})', logReviewing: '{name} started reviewing ({engine})',
      logPass: '{name}: approved', logRevise: '{name}: asked for changes', logRevised: '{name}: revised after review', logNoReviewer: 'No review department, so it finished without review',
      logDone: 'Done: "{title}" is in Results', logStopped: 'Task stopped',
      bGot: 'Got it', bAssign: '{name}, please', bWorking: 'Writing', bDone: 'Done!', bReviewing: 'Reviewing', bPass: 'Approved!', bRevise: 'Needs changes', bFixing: 'Revising', bStopped: 'Stopped', bError: 'Something broke',
      open: 'Open', toastDone: 'A result arrived in Results',
      resultsEmpty: 'Finished results collect here. Save any of them as Markdown or PDF.', untitled: 'Untitled',
      vPass: 'Approved', vRevise: 'Changes asked', vRevised: 'Revised', vNone: 'No review',
      vMeta: '{name} · {dept} · {time} · {engine}', vTaskTitle: 'Task', vResultTitle: 'Result', vNotesTitle: 'Review notes · {name}',
      copy: 'Copy', downloadMd: 'Save Markdown', savePdf: 'Save as PDF', del: 'Delete', close: 'Close',
      toastCopied: 'Copied', toastCopyFail: 'Copying is blocked here. Select the text and copy it yourself', confirmDelResult: 'Delete this result?',
      popBoss: 'Boss: reads each task and hands it to the right person', popReviewer: 'Reviewer: checks finished work', popEngine: 'AI: {engine}', needSetup: 'needs setup',
      popAssign: 'Give this person a task', popEdit: 'Edit',
      edDepts: 'Departments', edSummary: '{d} departments · {n}', edStaff: 'Selected staff', deptColor: 'Department color', deptName: 'Department name', deptType: 'Department type',
      type_work: 'Team', type_boss: 'Boss office', type_review: 'Review', bossMark: 'boss',
      addStaff: '+ Staff', moveUp: 'Move up', moveDown: 'Move down', show: 'Show', delDept: 'Delete', addDept: '+ Add department', allIn: 'Everyone in', allOut: 'Everyone out',
      saveJson: 'Save office (.json)', loadJson: 'Load', reset: 'Reset to sample',
      edNote: 'The first person in the boss office is the boss and hands out tasks. Review staff check the results. Everything is stored only in this browser.',
      fName: 'Name', fRole: 'Job (one line)', fRolePh: 'e.g. Report drafts', fDesc: 'Description', fDescPh: 'What does this person do, and how?', fCall: 'How to call them (example phrase)',
      fDept: 'Department', fEngine: 'AI to use', fFile: 'Claude Code file name', fModel: 'Claude Code model', mSonnet: 'Standard (sonnet)', mHaiku: 'Light (haiku) · saves tokens',
      previewMd: 'Preview file', delStaff: 'Delete staff', engDefault: 'Use default ({engine})', engDemo: 'Demo (no key)', engCustom: 'OpenAI-compatible',
      noRole: 'Assigned work', newStaff: 'New staff', newDept: 'New department', unnamedDept: 'Unnamed department',
      confirmDelDept: 'Delete the "{name}" department and its {n} staff?', confirmDelStaff: 'Delete "{name}"?', confirmReset: 'Reset departments and staff to the sample? AI connections and Results stay.',
      toastReset: 'Reset to the sample', toastFull: 'A department can hold up to 30 staff', toastMaxDept: 'You can have up to 24 departments', toastSaved: 'Office saved to a file',
      toastTooBig: 'File is too large', toastLoaded: 'Office loaded', toastBadFile: 'Could not load that file', toastNoStaff: 'There are no staff to download', toastZip: 'Downloaded Claude Code files for {n} staff',
      toastLangKept: 'Your own text stays in the language you wrote it', toastFollowOn: 'Following the active staff', toastFollowOff: 'Camera stays put', toastEmptyTask: 'Write a task first', toastStorage: 'Browser storage is full, so this was not saved',
      aiTitle: 'AI connections', aiIntro: 'Add an API key and your staff work with a real AI. The key goes straight from this browser to that provider, never to this site or anywhere else.',
      defEngLabel: 'Default AI for the boss and staff', revEngLabel: 'AI for the review department', revSame: 'Same as the staff', optReviseLabel: 'If review asks for changes, revise once',
      keyLabel: 'API key', modelLabel: 'Model name', baseLabel: 'Base URL', test: 'Test', showKey: 'Show', hideKey: 'Hide', docsLink: 'Model list',
      stReady: 'Ready', stNotSet: 'Not set', testing: 'Checking…', testOk: 'Connected: "{reply}"',
      customNote: 'For anything that speaks the OpenAI format (/chat/completions), such as Ollama, LM Studio or OpenRouter. Leave the key empty if none is needed.',
      rememberLabel: 'Remember keys in this browser', rememberNote: 'When off, keys are cleared on reload. Turn it off on shared computers.',
      costNote: 'API usage is billed by each provider. One task calls an AI 2 to 4 times (assign, work, review, revise).',
      err_nokey: 'No API key. Add one in AI connections', err_nomodel: 'The model name is empty', err_network: 'Could not connect. Check your internet or the address (the browser may also have blocked it for security, CORS)',
      err_timeout: 'The reply took too long, so it was stopped', err_aborted: 'Stopped', err_auth: 'The key is wrong or has no access', err_model: 'The model name or address was not found',
      err_rate: 'Too many requests or the usage limit was reached', err_bad: 'The request was not accepted', err_http: 'The AI server returned an error', err_parse: 'Could not read the reply',
      err_empty: 'The reply was empty', err_base: 'The address must start with http:// or https://', err_provider: 'Unknown AI provider', err_blocked: 'The reply was blocked by a safety policy',
      err_noworkers: 'There is no one to do the work. Add staff in the Edit tab', err_unknown: 'Something unexpected went wrong',
      footer: 'Cloud Office · MIT License · Your content and keys stay in this browser'
    }
  };

  function staff(id, name, role, desc, call, status, model, file) {
    return { id: id + '-' + Math.random().toString(36).slice(2, 7), name: name, role: role, desc: desc, call: call, status: status, engine: 'default', model: model, file: file };
  }
  CO.sample = function (lang) {
    var en = lang === 'en';
    function P(ko, e) { return en ? e : ko; }
    return {
      company: P('우리 회사 AI 사무실', 'Our AI Office'),
      depts: [
        { id: 'd-boss', name: P('사장실', 'Boss Office'), color: '#4F6D8F', type: 'boss', staff: [
          staff('boss', P('구름 사장', 'Boss Cloud'), P('일 나누기', 'Task routing'), P('들어온 요청을 읽고 가장 알맞은 직원에게 넘깁니다.', 'Reads each request and hands it to the best person.'), P('"사장님, 이 일 누구한테 맡기면 좋을까요?"', '"Boss, who should take this?"'), 'work', 'sonnet', 'boss'),
          staff('sched', P('일정 비서', 'Scheduler'), P('일정·할 일', 'Schedule · to-dos'), P('할 일을 우선순위와 일정표로 정리합니다.', 'Turns to-dos into a prioritized schedule.'), P('"이번 주 할 일을 우선순위로 정리해줘"', '"Sort this week\'s tasks by priority"'), 'rest', 'haiku', 'scheduler')] },
        { id: 'd-plan', name: P('기획팀', 'Planning'), color: '#5C8D89', type: 'work', staff: [
          staff('lead', P('기획 리더', 'Planning Lead'), P('기획안 초안', 'Plan drafts'), P('목표, 대상, 일정이 들어간 기획안 초안을 씁니다.', 'Writes plan drafts with goals, audience and timeline.'), P('"신규 서비스 기획안 초안 써줘"', '"Draft a plan for the new service"'), 'work', 'sonnet', 'planner'),
          staff('res', P('시장 조사원', 'Researcher'), P('자료 조사·비교', 'Research · comparison'), P('경쟁사와 시장 자료를 모아 비교표로 정리합니다.', 'Collects market data and builds comparison tables.'), P('"경쟁사 3곳을 비교표로 정리해줘"', '"Compare three competitors in a table"'), 'work', 'sonnet', 'researcher'),
          staff('min', P('회의록 담당', 'Minutes Taker'), P('회의 안건·회의록', 'Agendas · minutes'), P('회의 안건을 뽑고 회의 내용을 결정 사항과 할 일로 줄입니다.', 'Prepares agendas and turns meetings into decisions and action items.'), P('"다음 주 회의 안건 뽑아줘"', '"Prepare next week\'s meeting agenda"'), 'work', 'haiku', 'minutes')] },
        { id: 'd-mkt', name: P('마케팅팀', 'Marketing'), color: '#C27C5E', type: 'work', staff: [
          staff('copy', P('카피라이터', 'Copywriter'), P('광고·소개 문구', 'Taglines · copy'), P('제품 소개 문구와 광고 문구를 여러 버전으로 씁니다.', 'Writes product copy and taglines in several versions.'), P('"신제품 소개 문구 3개 써줘"', '"Write 3 taglines for the new product"'), 'work', 'haiku', 'copywriter'),
          staff('prop', P('제안서 작가', 'Proposal Writer'), P('제안서', 'Proposals'), P('고객 상황에 맞춘 제안서 목차와 문장을 씁니다.', 'Writes proposal outlines tailored to the client.'), P('"A사 제안서 목차 짜줘"', '"Outline a proposal for Company A"'), 'work', 'sonnet', 'proposal-writer'),
          staff('sns', P('SNS 담당', 'Social Media'), P('게시글·일정', 'Posts · calendar'), P('게시글 초안과 올리는 일정표를 만듭니다.', 'Drafts posts and a posting calendar.'), P('"다음 주 SNS 게시 계획 짜줘"', '"Plan next week\'s social posts"'), 'rest', 'haiku', 'social')] },
        { id: 'd-dev', name: P('개발팀', 'Engineering'), color: '#8A7BB8', type: 'work', staff: [
          staff('rev', P('코드 리뷰어', 'Code Reviewer'), P('코드 검토', 'Code review'), P('코드를 읽고 읽기 어렵거나 위험한 부분을 짚어 줍니다.', 'Reads code and points out risky or unclear parts.'), P('"이 코드 리뷰해줘"', '"Review this code"'), 'work', 'sonnet', 'code-reviewer'),
          staff('bug', P('버그 헌터', 'Bug Hunter'), P('오류 원인 찾기', 'Error tracing'), P('오류 메시지와 로그를 보고 원인 후보를 좁힙니다.', 'Narrows down causes from error messages and logs.'), P('"이 오류 메시지 원인 찾아줘"', '"Find the cause of this error"'), 'work', 'sonnet', 'bug-hunter'),
          staff('doc', P('문서 담당', 'Tech Writer'), P('설명서·README', 'Guides · README'), P('사용 설명서와 README 초안을 씁니다.', 'Writes user guides and README drafts.'), P('"README 초안 써줘"', '"Draft a README"'), 'off', 'haiku', 'tech-writer')] },
        { id: 'd-cs', name: P('고객지원팀', 'Customer Support'), color: '#C9A24B', type: 'work', staff: [
          staff('reply', P('답변 담당', 'Reply Writer'), P('고객 문의 답변', 'Customer replies'), P('고객 문의에 예의 바른 답변 초안을 만듭니다.', 'Drafts polite replies to customer inquiries.'), P('"이 문의에 답변 초안 써줘"', '"Draft a reply to this inquiry"'), 'work', 'haiku', 'support-reply'),
          staff('faq', P('FAQ 담당', 'FAQ Keeper'), P('자주 묻는 질문', 'FAQ'), P('반복되는 질문을 모아 FAQ 문서로 만듭니다.', 'Collects repeated questions into an FAQ.'), P('"이번 달 문의로 FAQ 만들어줘"', '"Build an FAQ from this month\'s inquiries"'), 'rest', 'haiku', 'faq')] },
        { id: 'd-review', name: P('검토팀', 'Review'), color: '#B76E87', type: 'review', staff: [
          staff('fact', P('사실 확인', 'Fact Checker'), P('내용 검증', 'Verification'), P('숫자, 날짜, 이름이 맞는지 확인하고 의심 가는 부분을 짚습니다.', 'Checks numbers, dates and names, and flags doubtful parts.'), '', 'work', 'sonnet', 'fact-checker'),
          staff('edit', P('문장 다듬기', 'Copy Editor'), P('문장·맞춤법', 'Style · spelling'), P('어색한 문장과 맞춤법을 확인하고 말투를 맞춥니다.', 'Checks awkward sentences and spelling, and evens out the tone.'), '', 'work', 'haiku', 'copy-editor'),
          staff('priv', P('개인정보 점검', 'Privacy Check'), P('민감 정보 확인', 'Sensitive data check'), P('이름, 전화번호, 키 같은 민감한 정보가 섞였는지 봅니다.', 'Checks whether names, phone numbers or keys slipped in.'), '', 'rest', 'sonnet', 'privacy-check')] }
      ]
    };
  };
})();
