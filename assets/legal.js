// 法律頁面：電腦版展開目錄，手機版收合；手機點選條款後自動收合。
(() => {
  'use strict';
  const toc = document.querySelector('.lg-toc');
  if (!toc) return;
  const wide = matchMedia('(min-width: 901px)');
  const sync = () => { toc.open = wide.matches; };
  sync();
  wide.addEventListener('change', sync);
  toc.addEventListener('click', (e) => { if (!wide.matches && e.target.closest('a')) toc.open = false; });
})();
