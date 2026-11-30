// База фраз: [{ id, text }] в chrome.storage.local.
const TGpadStore = (() => {
  const KEY = 'phrases';
  const DEFAULTS = ['Привет!', 'Спасибо!', 'Сейчас занят, отвечу позже.'];
  const make = (text) => ({ id: crypto.randomUUID(), text });

  async function load() {
    const { [KEY]: list } = await chrome.storage.local.get(KEY);
    if (Array.isArray(list)) return list;
    const initial = DEFAULTS.map(make);
    await save(initial);
    return initial;
  }

  const save = (list) => chrome.storage.local.set({ [KEY]: list });

  // Каждое изменение читает свежий список: база общая для попапа и всех вкладок.
  async function change(fn) {
    await save(fn(await load()));
  }

  return {
    load,
    add: (text) => change((l) => [...l, make(text)]),
    edit: (id, text) => change((l) => l.map((p) => (p.id === id ? { ...p, text } : p))),
    remove: (id) => change((l) => l.filter((p) => p.id !== id)),
    move: (id, step) =>
      change((l) => {
        const from = l.findIndex((p) => p.id === id);
        const to = from + step;
        if (from < 0 || to < 0 || to >= l.length) return l;
        const next = [...l];
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      }),
    onChange: (fn) =>
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes[KEY]) fn(changes[KEY].newValue || []);
      }),
  };
})();
