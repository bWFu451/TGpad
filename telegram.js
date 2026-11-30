// Всё, что знает про разметку Telegram Web. Если отправка сломалась
// после обновления Telegram, чинить нужно этот файл.
const TGpadTelegram = (() => {
  const CLIENTS = {
    k: {
      inputs: '.chat.active .input-message-input[contenteditable="true"], .input-message-input[contenteditable="true"]',
      root: '.chat',
      button: '.btn-send',
    },
    a: {
      inputs: '.messages-layout .Transition_slide-active #editable-message-text, #editable-message-text',
      root: '.Composer, .middle-column-footer, .Transition_slide-active',
      button: '.main-button',
    },
  };

  const visible = (el) => el.getClientRects().length > 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function waitFor(fn, timeout) {
    const end = Date.now() + timeout;
    for (;;) {
      const value = fn();
      if (value || Date.now() > end) return value;
      await sleep(25);
    }
  }

  // Пустое поле может содержать <br> или служебные невидимые символы.
  const text = (input) => input.textContent.replace(/[​‌‍﻿]/g, '').trim();
  const isEmpty = (input) => !text(input) && !input.querySelector('img, custom-emoji-element');

  function findInput(client) {
    const all = [...document.querySelectorAll(client.inputs)].filter(visible);
    return all.find((el) => el.closest('.chat.active, .Transition_slide-active')) || all[0];
  }

  function findButton(client, input) {
    // Поднимаемся от поля ввода, чтобы не взять кнопку другого чата.
    for (let el = input.parentElement; el && el !== document.body; el = el.parentElement) {
      const button = [...el.querySelectorAll(client.button)].find(visible);
      if (button) return button;
      if (el.matches(client.root)) break;
    }
    return null;
  }

  function insert(input, value) {
    input.focus();
    const selection = getSelection();
    selection.selectAllChildren(input);
    selection.collapseToEnd();
    value.split('\n').forEach((line, i) => {
      if (i) document.execCommand('insertLineBreak');
      if (line) document.execCommand('insertText', false, line);
    });
  }

  function clear(input) {
    input.focus();
    getSelection().selectAllChildren(input);
    document.execCommand('delete');
  }

  let busy = false;

  async function send(value) {
    if (busy) return { ok: false, error: 'Ещё отправляю...' };
    busy = true;
    try {
      return await doSend(value);
    } finally {
      busy = false;
    }
  }

  async function doSend(value) {
    const client = CLIENTS[location.pathname.startsWith('/a') ? 'a' : 'k'];
    const input = findInput(client);
    if (!input) return { ok: false, error: 'Открой чат, куда можно писать' };
    if (!isEmpty(input)) return { ok: false, error: 'В поле уже есть текст' };

    insert(input, value);
    if (isEmpty(input)) return { ok: false, error: 'Не удалось вставить текст' };

    // Ждём режим «отправить»: при пустом поле та же кнопка включает микрофон.
    const ready = () => {
      const button = findButton(client, input);
      return button && button.classList.contains('send') && !button.disabled ? button : null;
    };
    const button = await waitFor(ready, 1500);
    // Чат могли переключить, пока ждали: чужое поле не трогаем.
    if (!input.isConnected || findInput(client) !== input) {
      return { ok: false, error: 'Чат переключился, не отправлено' };
    }
    if (!button) {
      clear(input);
      return { ok: false, error: 'Кнопка отправки не найдена' };
    }

    // K на устройствах с тачскрином слушает mousedown, в остальных случаях click.
    const touchK = client === CLIENTS.k && 'ontouchstart' in window;
    if (touchK) button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    else button.click();

    const sent = await waitFor(() => !input.isConnected || isEmpty(input), 2000);
    return sent ? { ok: true } : { ok: false, error: 'Telegram не подтвердил, проверь чат' };
  }

  return { send };
})();
