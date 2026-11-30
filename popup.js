const $ = (id) => document.getElementById(id);
let editing = null;

function setEditing(phrase) {
  editing = phrase ? phrase.id : null;
  $('text').value = phrase ? phrase.text : '';
  $('submit').textContent = phrase ? 'Сохранить' : 'Добавить';
  $('cancel').hidden = !phrase;
  $('text').focus();
}

function iconButton(icon, title, onclick, disabled = false) {
  const button = Object.assign(document.createElement('button'), { className: 'ico', title, onclick, disabled });
  button.append(TGpadIcon(icon));
  return button;
}

function render(phrases) {
  $('list').replaceChildren(
    ...phrases.map((phrase, i) => {
      const row = document.createElement('div');
      row.className = 'row item';
      const text = Object.assign(document.createElement('span'), {
        className: 'phrase grow', textContent: phrase.text, title: phrase.text,
      });
      row.append(
        text,
        iconButton('up', 'Выше', () => TGpadStore.move(phrase.id, -1), i === 0),
        iconButton('down', 'Ниже', () => TGpadStore.move(phrase.id, 1), i === phrases.length - 1),
        iconButton('edit', 'Изменить', () => setEditing(phrase)),
        iconButton('del', 'Удалить', async () => {
          await TGpadStore.remove(phrase.id);
          if (editing === phrase.id) setEditing(null);
        }),
      );
      return row;
    }),
  );
  if (!phrases.length) {
    $('list').append(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'Фраз пока нет.' }));
  }
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text) return;
  if (editing) await TGpadStore.edit(editing, text);
  else await TGpadStore.add(text);
  setEditing(null);
};
$('text').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('form').requestSubmit();
  }
};
$('cancel').onclick = () => setEditing(null);
$('logo').append(TGpadIcon('plane'));

TGpadStore.onChange(render);
TGpadStore.load().then(render);
