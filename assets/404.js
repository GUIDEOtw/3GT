// 404 頁面的語言切換：依網址前綴（/en/、/ja/、/ko/）或瀏覽器語言選擇文字。
// 只使用 textContent / setAttribute，不寫入 HTML，避免任何注入風險。
(() => {
  'use strict';
  const META = {
    zh: { lang: 'zh-Hant-TW', prefix: '', label: '繁中', font: '' },
    en: { lang: 'en', prefix: '/en', label: 'EN', font: '' },
    ja: { lang: 'ja', prefix: '/ja', label: '日本語', font: 'Noto+Sans+JP' },
    ko: { lang: 'ko', prefix: '/ko', label: '한국어', font: 'Noto+Sans+KR' },
  };
  const T = {
    zh: {
      title: '找不到這一頁（404）｜3GTAPP - Official Website', skip: '跳到主要內容', home_aria: '3GTAPP 首頁', lang_aria: '語言',
      tag: '活動管理小秘書', login: '客戶登入', newtab: '（另開新分頁）',
      kicker: '找不到這一頁', h1a: '這一頁走丟了，', h1b: '我們帶您回到正軌。',
      lead: '您要找的網址可能已經搬家、被移除，或是輸入有誤。請回到首頁，或從下方的應用場景繼續逛逛。',
      home: '回到首頁', book: '預約到府說明會', help: '需要協助？',
      scan_aria: '示意動畫：活動現場的點雲地圖，系統正在掃描，但找不到您要的位置。', scan_k: '定位中', scan_v: '找不到這個位置',
      more_h: '或者，看看這些應用場景',
      s_tour: '團體旅遊', s_expo: '大型展覽', s_market: '戶外市集', s_wedding: '婚禮會場', s_sports: '體育賽事', s_concert: '音樂演唱會', s_launch: '產品發表會',
      foot_line: '辦活動的人，也該有個秘書。', copy: '© 2027 智遊旅程股份有限公司　統一編號 90560806', slogan: '智遊旅程為新世代旅遊提供科技面的協助',
      fb_aria: '智遊旅程 Facebook 粉絲專頁 （另開新分頁）', yt_aria: '智遊旅程 YouTube 頻道 （另開新分頁）', line_aria: '智遊旅程 LINE 官方帳號 （另開新分頁）',
    },
    en: {
      title: 'Page not found (404) | 3GTAPP - Official Website', skip: 'Skip to content', home_aria: '3GTAPP home', lang_aria: 'Language',
      tag: 'Your event assistant', login: 'Client login', newtab: ' (opens in a new tab)',
      kicker: 'Page not found', h1a: 'This page wandered off,', h1b: "so let's get you back on track.",
      lead: 'The address may have moved, been removed, or been typed incorrectly. Head back to the home page, or pick a use case below.',
      home: 'Back to home', book: 'Book an on-site briefing', help: 'Need a hand?',
      scan_aria: 'Illustration: a point-cloud map of an event ground. The system is scanning but cannot find the location you asked for.', scan_k: 'Locating', scan_v: 'Location not found',
      more_h: 'Or explore these use cases',
      s_tour: 'Group tours', s_expo: 'Exhibitions', s_market: 'Outdoor markets', s_wedding: 'Weddings', s_sports: 'Sports events', s_concert: 'Concerts', s_launch: 'Product launches',
      foot_line: 'People who run events deserve an assistant too.', copy: '© 2027 Intelligent Travel Application Inc.　Tax ID 90560806', slogan: 'Intelligent Travel brings technology to a new generation of travel.',
      fb_aria: 'Intelligent Travel on Facebook (opens in a new tab)', yt_aria: 'Intelligent Travel on YouTube (opens in a new tab)', line_aria: 'Intelligent Travel on LINE (opens in a new tab)',
    },
    ja: {
      title: 'ページが見つかりません（404）｜3GTAPP - Official Website', skip: '本文へスキップ', home_aria: '3GTAPP ホーム', lang_aria: '言語',
      tag: 'イベント管理の秘書', login: 'お客様ログイン', newtab: '（新しいタブで開く）',
      kicker: 'ページが見つかりません', h1a: 'このページは迷子になりました。', h1b: '正しい場所へご案内します。',
      lead: 'URL が変更・削除されたか、入力に誤りがある可能性があります。トップページに戻るか、下の活用シーンからお進みください。',
      home: 'トップページへ', book: '訪問説明会を予約', help: 'お困りですか？',
      scan_aria: 'イメージ動画：イベント会場の点群マップ。システムがスキャンしていますが、お探しの場所は見つかりません。', scan_k: '位置を検索中', scan_v: '場所が見つかりません',
      more_h: 'こちらの活用シーンもご覧ください',
      s_tour: '団体旅行', s_expo: '大型展示会', s_market: '屋外マーケット', s_wedding: '結婚式会場', s_sports: 'スポーツイベント', s_concert: 'コンサート', s_launch: '製品発表会',
      foot_line: 'イベントを運営する人にも、秘書を。', copy: '© 2027 智遊旅程股份有限公司　統一番号 90560806', slogan: '智遊旅程は、新世代の旅をテクノロジーで支えます',
      fb_aria: '智遊旅程 Facebook ページ（新しいタブで開く）', yt_aria: '智遊旅程 YouTube チャンネル（新しいタブで開く）', line_aria: '智遊旅程 LINE 公式アカウント（新しいタブで開く）',
    },
    ko: {
      title: '페이지를 찾을 수 없습니다 (404)｜3GTAPP - Official Website', skip: '본문으로 건너뛰기', home_aria: '3GTAPP 홈', lang_aria: '언어',
      tag: '이벤트 관리 비서', login: '고객 로그인', newtab: ' (새 탭에서 열기)',
      kicker: '페이지를 찾을 수 없습니다', h1a: '이 페이지는 길을 잃었습니다.', h1b: '제자리로 안내해 드릴게요.',
      lead: '주소가 이동 또는 삭제되었거나 잘못 입력되었을 수 있습니다. 홈으로 돌아가거나 아래 활용 현장에서 계속 둘러보세요.',
      home: '홈으로 돌아가기', book: '방문 설명회 예약', help: '도움이 필요하신가요?',
      scan_aria: '안내 영상: 행사장의 포인트 클라우드 지도. 시스템이 스캔 중이지만 찾으시는 위치를 찾을 수 없습니다.', scan_k: '위치 확인 중', scan_v: '위치를 찾을 수 없습니다',
      more_h: '이런 활용 현장도 살펴보세요',
      s_tour: '단체 여행', s_expo: '대형 전시회', s_market: '야외 마켓', s_wedding: '웨딩홀', s_sports: '스포츠 경기', s_concert: '콘서트', s_launch: '제품 발표회',
      foot_line: '행사를 운영하는 사람에게도 비서가 필요합니다.', copy: '© 2027 Intelligent Travel Application Inc.　사업자 번호 90560806', slogan: '智遊旅程은 새로운 세대의 여행을 기술로 돕습니다',
      fb_aria: '智遊旅程 Facebook 페이지 (새 탭에서 열기)', yt_aria: '智遊旅程 YouTube 채널 (새 탭에서 열기)', line_aria: '智遊旅程 LINE 공식 계정 (새 탭에서 열기)',
    },
  };

  const hit = /^\/(en|ja|ko)(?:\/|$)/.exec(location.pathname);
  let code = hit ? hit[1] : '';
  if (!code) {
    const nav = String(navigator.language || '').toLowerCase();
    code = nav.startsWith('ja') ? 'ja' : nav.startsWith('ko') ? 'ko' : nav.startsWith('en') ? 'en' : 'zh';
  }
  const meta = META[code], dict = T[code];

  document.documentElement.lang = meta.lang;
  document.title = dict.title;
  document.querySelectorAll('[data-i18n]').forEach((n) => { const v = dict[n.dataset.i18n]; if (typeof v === 'string') n.textContent = v; });
  document.querySelectorAll('[data-i18n-aria]').forEach((n) => { const v = dict[n.dataset.i18nAria]; if (typeof v === 'string') n.setAttribute('aria-label', v); });
  // 所有站內連結都補上語言前綴；404 可能出現在任何層級，所以一律使用從根目錄開始的路徑。
  const local = location.protocol === 'file:';
  const dir = meta.prefix ? meta.prefix.slice(1) + '/' : '';
  document.querySelectorAll('[data-path]').forEach((a) => {
    const path = a.dataset.path;
    a.setAttribute('href', local ? (dir + path.slice(1)).replace(/(^|\/)(?=#|$)/, '$1index.html') : meta.prefix + path);
  });
  // 網站上有設定 <base href="/">，「跳到主要內容」要指回目前這一頁
  const skip = document.querySelector('.skip');
  if (skip && !local) skip.setAttribute('href', location.pathname + location.search + '#main');
  const cur = document.querySelector('[data-lang-current]');
  if (cur) cur.textContent = meta.label;
  document.querySelectorAll('[data-lang]').forEach((a) => { if (a.dataset.lang === code) a.setAttribute('aria-current', 'page'); });

  // 日文、韓文需要各自的字型（繁中的字型已在 <head> 載入）。
  if (meta.font) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + meta.font + ':wght@400;500;600&display=swap';
    document.head.append(link);
  }
})();
