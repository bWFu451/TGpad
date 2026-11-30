(async () => {
  if (document.getElementById('tgpad-host')) return;

  const el = (tag, className, props = {}) => Object.assign(document.createElement(tag), { className }, props);

  const host = el('div', '', { id: 'tgpad-host' });
  // Инлайн-стили хоста, чтобы CSS Telegram на него не влиял.
  host.style.cssText = 'all:initial;position:fixed;right:16px;top:72px;z-index:2147483000;visibility:hidden';
  const root = host.attachShadow({ mode: 'open' });

  const css = el('link', '', { rel: 'stylesheet', href: chrome.runtime.getURL('pixel.css') });

  const panel = el('div', 'px box panel');
  const bar = el('div', 'row bar');
  const title = el('span', 'grow title', { textContent: 'TGpad' });
  const fold = el('button', 'ico', { title: 'Свернуть' });
  fold.append(TGpadIcon('fold'));
  bar.append(TGpadIcon('plane'), title, fold);

  const list = el('div', 'list');
  const status = el('div', 'status');
  status.setAttribute('role', 'status');
  const body = el('div', '');
  body.append(list, status);
  panel.append(bar, body);

  const open = el('button', 'px gold ico', { title: 'Открыть TGpad', hidden: true });
  open.append(TGpadIcon('plane'));
  root.append(css, panel, open);

  // Клики и клавиши в панели не должны доходить до обработчиков Telegram.
  for (const type of ['click', 'mousedown', 'mouseup', 'keydown', 'keyup', 'wheel']) {
    host.addEventListener(type, (e) => e.stopPropagation());
  }

  let timer;
  function say(message, kind = '') {
    clearTimeout(timer);
    status.textContent = message;
    status.className = `status ${kind}`;
    if (kind) timer = setTimeout(() => say(''), 3000);
  }

  let sending = false;

  function render(phrases) {
    list.replaceChildren(
      ...phrases.map(({ text }) => {
        const button = el('button', 'phrase', { textContent: text, title: text });
        button.onmousedown = (e) => e.preventDefault(); // не забираем фокус у поля ввода
        button.onclick = async (e) => {
          if (sending || e.detail > 1) return; // двойной клик не отправит дважды
          sending = true;
          say('Отправляю...');
          try {
            const result = await TGpadTelegram.send(text);
            say(result.ok ? 'Отправлено!' : result.error, result.ok ? 'ok' : 'bad');
          } catch (error) {
            console.error('TGpad', error);
            say('Ошибка отправки', 'bad');
          } finally {
            sending = false;
          }
        };
        return button;
      }),
    );
    if (!phrases.length) {
      list.append(el('div', 'empty', { textContent: 'Пусто. Добавь фразы через значок TGpad в браузере.' }));
    }
  }

  function place(left, top) {
    const maxLeft = Math.max(0, innerWidth - host.offsetWidth);
    const maxTop = Math.max(0, innerHeight - host.offsetHeight);
    host.style.right = 'auto';
    host.style.left = `${Math.min(Math.max(0, left), maxLeft)}px`;
    host.style.top = `${Math.min(Math.max(0, top), maxTop)}px`;
  }

  const saveView = () => {
    const { left, top } = host.getBoundingClientRect();
    chrome.storage.local.set({ view: { left, top, folded: panel.hidden } });
  };

  function setFolded(folded) {
    panel.hidden = folded;
    open.hidden = !folded;
    const { left, top } = host.getBoundingClientRect();
    place(left, top);
  }

  fold.onclick = () => { setFolded(true); saveView(); };
  open.onclick = () => { setFolded(false); saveView(); };

  bar.onpointerdown = (e) => {
    if (e.target.closest('button')) return;
    const { left, top } = host.getBoundingClientRect();
    const dx = e.clientX - left;
    const dy = e.clientY - top;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (m) => place(m.clientX - dx, m.clientY - dy);
    bar.onpointerup = bar.onpointercancel = () => {
      bar.onpointermove = bar.onpointerup = bar.onpointercancel = null;
      saveView();
    };
  };

  addEventListener('resize', () => {
    const { left, top } = host.getBoundingClientRect();
    place(left, top);
  });

  render(await TGpadStore.load());
  TGpadStore.onChange(render);
  const { view } = await chrome.storage.local.get('view');

  css.onload = css.onerror = () => {
    if (view) place(view.left, view.top);
    setFolded(Boolean(view?.folded));
    host.style.visibility = 'visible';
  };
  document.body.append(host);
})();
