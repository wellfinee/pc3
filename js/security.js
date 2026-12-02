const modifierKeys = new Set(['a', 'c', 'n', 'p', 'r', 's', 't', 'u', 'v', 'w', 'x', 'tab']);
const developerKeys = new Set(['i', 'j', 'c', 'k']);
const protectedKeys = new Set(['escape', 'f5', 'f11', 'f12']);

function isBlockedShortcut(event) {
  const key = event.key.toLowerCase();
  const modifier = event.ctrlKey || event.metaKey;
  return protectedKeys.has(key)
    || (modifier && modifierKeys.has(key))
    || ((event.ctrlKey || event.metaKey) && (event.shiftKey || event.altKey) && developerKeys.has(key))
    || (event.altKey && ['arrowleft', 'arrowright'].includes(key));
}

export async function enterFullscreen() {
  if (document.fullscreenElement === document.documentElement) return true;
  if (!document.documentElement.requestFullscreen) return false;

  try {
    await document.documentElement.requestFullscreen();
    return document.fullscreenElement === document.documentElement;
  } catch {
    return false;
  }
}

export function leaveFullscreen() {
  if (document.fullscreenElement === document.documentElement) {
    document.exitFullscreen().catch(() => {});
  }
}

export function checkProtectedMode() {
  if (document.visibilityState !== 'visible') return 'Вкладка с контрольной работой скрыта.';
  if (document.fullscreenElement !== document.documentElement) return 'Выход из полноэкранного режима.';
  if (!document.hasFocus()) return 'Окно браузера потеряло фокус.';
  return '';
}

export function monitorExam(onViolation, onCodingClipboard) {
  let mode = null;

  function report(reason) {
    if (mode) onViolation(reason);
  }

  function inspect() {
    if (!mode) return;
    const reason = checkProtectedMode();
    if (reason) report(reason);
  }

  function beforeUnload(event) {
    if (!mode) return;
    event.preventDefault();
    event.returnValue = true;
    report('Попытка обновления, закрытия страницы или перехода по другому адресу.');
  }

  document.addEventListener('fullscreenchange', inspect);
  document.addEventListener('visibilitychange', inspect);
  window.addEventListener('blur', () => report('Окно браузера потеряло фокус.'));
  window.addEventListener('focus', inspect);
  window.addEventListener('pagehide', () => report('Страница была закрыта или обновлена.'));
  window.addEventListener('popstate', () => report('Попытка перехода на другую страницу.'));
  window.addEventListener('keydown', event => {
    if (!mode) return;
    const key = event.key.toLowerCase();
    if (mode === 'coding' && key === 'escape' && event.target.closest?.('#coding-editor')
      && document.querySelector('#coding-editor .cm-tooltip-autocomplete')) return;
    if (mode === 'coding' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
      && event.target.closest?.('[data-coding-edit]')) {
      if (key === 'a') return;
      if (['c', 'x', 'v'].includes(key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCodingClipboard(key, event.target);
        return;
      }
    }
    if (!isBlockedShortcut(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    report('Запрещённая комбинация клавиш.');
  }, true);

  const events = {
    contextmenu: 'Попытка открыть контекстное меню.',
    copy: 'Попытка скопировать текст.',
    cut: 'Попытка вырезать текст.',
    paste: 'Попытка вставить текст.',
    selectstart: 'Попытка выделить текст вопроса.',
  };
  for (const [name, reason] of Object.entries(events)) {
    document.addEventListener(name, event => {
      if (!mode) return;
      if (name === 'selectstart' && !event.target.closest?.('.question-panel')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (name !== 'contextmenu' || mode !== 'coding') report(reason);
    }, true);
  }
  for (const name of ['dragover', 'drop']) {
    document.addEventListener(name, event => {
      if (mode !== 'coding') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (name === 'drop') report('Попытка перетащить данные в редактор.');
    }, true);
  }

  return {
    setMode(next) {
      if (mode === next) return;
      mode = next;
      if (mode) window.addEventListener('beforeunload', beforeUnload);
      else window.removeEventListener('beforeunload', beforeUnload);
    },
  };
}
