'use strict';

(() => {
  const button = document.getElementById('share-button');
  const status = document.getElementById('share-status');
  const fallback = document.getElementById('share-fallback');
  const urlField = document.getElementById('share-url');
  if (!button || !status || !fallback || !urlField) return;

  const url = 'https://tryui27.github.io/';
  const shareData = {
    title: '損得比較ナビ',
    text: '迷ったら、まず数字で比べよう。無料・登録不要の比較ツール。',
    url
  };
  button.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = '';
    fallback.hidden = true;
    try {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(shareData);
          status.textContent = '共有操作が完了しました。';
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
          // 未対応・権限拒否などの場合は、URLコピーに切り替えます。
        }
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(url);
          status.textContent = 'サイトのURLをコピーしました。';
          return;
        } catch (_) {
          // コピーが許可されない環境でも、手動で共有できます。
        }
      }
      fallback.hidden = false;
      urlField.value = url;
      urlField.focus();
      urlField.select();
      status.textContent = 'URLを選択しました。コピーしてお使いください。';
    } finally {
      button.disabled = false;
    }
  });
})();
