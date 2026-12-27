'use strict';
(() => {
  const status = document.getElementById('pwa-status');
  if (!status) return;
  function show(text, ready=false) {
    status.hidden = false;
    status.textContent = text;
    status.classList.toggle('ready', ready);
  }
  let timer;
  function check(worker) {
    if (!worker) return;
    const channel = new MessageChannel();
    let timeout = setTimeout(() => {channel.port1.close();show('오프라인 저장 확인 중 · 인터넷에 연결한 상태로 다시 열어 주세요.');}, 6000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      if (event.data && event.data.ready) {
        clearTimeout(timer);
        show('✓ 오프라인 실행 준비 완료', true);
      } else show('오프라인 저장이 완료되지 않았어요. 인터넷에 연결한 뒤 다시 열어 주세요.');
    };
    worker.postMessage('CHECK_OFFLINE_CACHE', [channel.port2]);
  }
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    show('오프라인 저장을 사용하려면 GitHub Pages의 HTTPS 주소로 접속하세요.');
    return;
  }
  show('오프라인 실행을 위해 게임 파일 저장 중…');
  timer = setTimeout(() => show('오프라인 파일 저장 중 · 인터넷에 연결한 상태로 잠시 기다려 주세요.'), 15000);
  navigator.serviceWorker.register('./sw.js', {scope:'./'}).then(() => {
    navigator.serviceWorker.ready.then(registration => check(navigator.serviceWorker.controller || registration.active));
  }).catch(() => {
    clearTimeout(timer);
    show('오프라인 저장을 사용할 수 없어요. 인터넷에 연결하면 퀴즈를 진행할 수 있어요.');
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => check(navigator.serviceWorker.controller));
  window.addEventListener('pageshow', () => {
    if (navigator.serviceWorker.controller) check(navigator.serviceWorker.controller);
  });
})();
