const uploads = [
  ['paper-trail', 'Paper Trail', 'An ant peeks out from a pile of printer paper.'],
  ['burnt-out', 'Burnt Out', 'Smoke rises beside a soot-covered ant.'],
  ['morning-coffee', 'Morning Coffee', 'An ant waves while holding a steaming teal mug.'],
  ['peeking', 'Peeking', 'An ant peeks around a beige computer monitor.'],
  ['special-delivery', 'Special Delivery', 'An ant holding a parcel gives a thumbs up.'],
  ['deep-in-thought', 'Deep in Thought', 'An ant rests its hand on its chin.']
];
const originals = [
  ['gm', 'GM', 'The ant waves while holding a steaming teal mug.'],
  ['thinking', 'Thinking', 'The ant looks upward with one hand under its chin.'],
  ['cooked', 'Cooked', 'Smoke curls above a slightly singed ant.'],
  ['ship-it', 'Ship It', 'The ant holds a taped parcel and gives a thumbs up.'],
  ['context-full', 'Context Full', 'Two eyes peek out of a pile of perforated printer paper.'],
  ['lurking', 'Lurking', 'The ant peeks around the side of a beige CRT monitor.']
];
const stickers = [...uploads, ...originals];
const id = name => document.getElementById(name);
const list = id('sticker-list');
const download = id('sticker-download');
const feedback = id('sticker-feedback');
const dialog = id('share-dialog');
let selected;
let noticeTimer;

function stickerHash(key) {
  return '#stickers?' + new URLSearchParams({pick: key});
}

function selectSticker(sticker) {
  const [key, name, description] = sticker;
  selected = sticker;
  download.href = './art/stickers/' + key + '.png';
  download.download = 'ants-sticker-' + key + '.png';
  id('sticker-image').src = download.href;
  id('sticker-image').alt = description;
  id('sticker-name').textContent = name;
  id('sticker-format').textContent = uploads.includes(sticker) ? 'PNG · 1254 × 1254' : 'Transparent PNG · 480 × 480';
  feedback.textContent = '';
  for (const tile of list.children) tile.setAttribute('aria-pressed', String(tile.dataset.key === key));
}

function followLink() {
  const [page, query] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  if (page === 'reply') {
    const scene = params.get('scene') || 'still-thinking';
    location.replace('../memes.html#colony-os/' + encodeURIComponent(scene) + '/reply');
    return;
  }
  if (page && page !== 'stickers' && page !== 'main') {
    location.replace('../');
    return;
  }
  selectSticker(stickers.find(([key]) => key === params.get('pick')) || stickers[0]);
}

for (const sticker of stickers) {
  const [key, name] = sticker;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sticker-file';
  button.dataset.key = key;
  const image = document.createElement('img');
  image.alt = '';
  image.width = image.height = 320;
  image.src = './art/stickers/' + (uploads.includes(sticker) ? 'thumbs/' + key + '.webp' : key + '.png');
  const label = document.createElement('span');
  label.textContent = name;
  button.append(image, label);
  button.addEventListener('click', () => {
    selectSticker(sticker);
    history.replaceState(history.state, '', stickerHash(key));
  });
  list.append(button);
}

id('sticker-copy').addEventListener('click', async () => {
  const sticker = selected;
  try {
    await writePngToClipboard(download.href);
    if (sticker === selected) feedback.textContent = sticker[1] + ' copied as an image.';
  } catch {
    if (sticker === selected) feedback.textContent = 'Press and hold or right-click the sticker to copy it. You can also download the PNG.';
  }
});

id('share-page').addEventListener('click', async () => {
  const url = new URL(stickerHash(selected[0]), location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    clearTimeout(noticeTimer);
    id('global-status').textContent = 'Sticker link copied.';
    noticeTimer = setTimeout(() => { id('global-status').textContent = ''; }, 3500);
  } catch {
    const box = id('share-value');
    box.value = url;
    dialog.showModal();
    box.focus();
    box.select();
  }
});
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  id('main').focus();
});
window.addEventListener('hashchange', followLink);
followLink();
