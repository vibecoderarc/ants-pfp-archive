'use strict';

const colonyFiles = [
  { id: 'still-thinking', name: 'Still Thinking', folder: 'inference',
    caption: 'it did say a few seconds.',
    alt: 'A scuffed cardboard ant in a grey cubicle waits beside a beige CRT. Its blue progress bar reads 99%.' },
  { id: 'context-full', name: 'Context Full', folder: 'inference',
    caption: 'can you paste that again?',
    alt: 'The cardboard ant peers out of a mountain of continuous-feed paper spilling from an office printer.' },
  { id: 'sell-signal', name: 'Sell Signal', folder: 'trading',
    caption: "you're welcome for the pump.",
    alt: 'The ant points a pencil at the exact spot on a projected chart where a flat line shoots straight up.' },
  { id: 'paper-hands', name: 'Paper Hands', folder: 'trading',
    caption: 'they came like this.',
    alt: 'The smirking ant holds up both palms. Each hand is folded from dot-matrix paper, with feed holes at the cuffs.' },
  { id: 'rate-limited', name: 'Rate Limited', folder: 'inference',
    caption: 'i asked it one question.',
    alt: 'At a service counter, the ant holds a queue ticket numbered 429 beside a red take-a-number dispenser.' },
  { id: 'model-collapse', name: 'Model Collapse', folder: 'inference',
    caption: 'trained on my own replies.',
    alt: 'The orange ant stands by a photocopier and three paper copies of its face. Each copy looks streakier than the last.' },
  { id: 'rug-check', name: 'Rug Check', folder: 'trading',
    caption: 'the floor was temporary.',
    alt: 'The cardboard ant tilts in a break room as a faded blue rug buckles around the wheel of an office chair.' },
  { id: 'cold-storage', name: 'Cold Storage', folder: 'trading',
    caption: 'self custody is going well.',
    alt: 'Inside a frosty staff refrigerator, the ant sits beside a floppy disk frozen upright in a block of ice.' }
];

const isArchive = document.body.dataset.edition === 'archive';
const imageDirectory = new URL('./art/', document.currentScript.src);
const folders = {
  all: { title: 'All files', path: 'A:\\colony\\pfps' },
  inference: { title: 'Inference', path: 'A:\\colony\\pfps\\inference' },
  trading: { title: 'Trading floor', path: 'A:\\colony\\pfps\\trading-floor' }
};

const directions = {
  'colony-os': {
    name: 'Colony OS', title: 'Inference Explorer', icon: 'window', pathIcon: 'folder',
    pathLabel: 'Address', path: 'A:\\colony\\inference', count: '2 files',
    collection: 'Files', detail: 'File properties', status: 'Inference', unit: 'file', color: '#354651',
    art: isArchive ? colonyFiles : colonyFiles.slice(0, 2)
  },
  'night-terminal': {
    name: 'Night Terminal', title: 'After Hours Terminal', icon: 'terminal', pathIcon: 'terminal',
    pathLabel: 'cwd', path: '~/desk/after-hours', count: '2 captures',
    collection: 'Capture index', detail: 'Selected capture', status: 'After hours', unit: 'capture', color: '#191d18',
    art: [
      { id: 'sold-here', name: 'Sold Here', format: 'Flash capture', tile: 2,
        caption: 'the second i sold.',
        alt: 'A scuffed orange ant puppet smirks beside an old trading monitor. A green chart takes off just after a small white sell marker.' },
      { id: 'round-trip', name: 'Round Trip', format: 'Flash capture', tile: 3,
        caption: 'all that just to break even.',
        alt: 'The flash-lit orange ant waits in a scratched steel elevator with the floor display back at zero.' }
    ]
  },
  'save-state': {
    name: 'Save State', title: 'Memory Card', icon: 'card', pathIcon: 'card',
    pathLabel: 'CARD 01', path: '/colony/saves', count: '2 slots used',
    collection: 'Select a save', detail: 'Selected save', status: 'Memory card', unit: 'slot', color: '#3e463c',
    art: [
      { id: 'exit-liquidity', name: 'Exit Liquidity', format: 'Slot 01', tile: 4,
        caption: "turns out i'm the exit.",
        alt: 'A low-poly ant gives the camera a sideways look. Behind him a door and its handle have been painted on a brick wall beneath an exit sign.' },
      { id: 'early-again', name: 'Early Again', format: 'Slot 02', tile: 5,
        caption: "so early the map hasn't loaded.",
        alt: 'A fully rendered low-poly ant waits under a hazy mauve sky. Only a wireframe tree and a few grid lines have loaded around him.' }
    ]
  }
};

const $ = (id) => document.getElementById(id);
const directionLinks = [...document.querySelectorAll('[data-direction]')];
const folderLinks = [...document.querySelectorAll('[data-folder]')];
const formatButtons = [...document.querySelectorAll('[data-mode]')];
const dialog = $('dialog');
const artImage = $('art');
let current;
let shownList;
let noticeTimer;

function readView() {
  const [directionId, pieceId, mode] = location.hash.slice(1).split('/');
  const key = !isArchive && Object.hasOwn(directions, directionId) ? directionId : 'colony-os';
  const direction = directions[key];
  const requested = direction.art.find(item => item.id === pieceId);
  const requestedFolder = new URL(location.href).searchParams.get('folder');
  let folder = isArchive && Object.hasOwn(folders, requestedFolder) ? requestedFolder : 'all';
  if (requested && requested.folder !== folder) folder = 'all';
  const files = folder === 'all' ? direction.art : direction.art.filter(item => item.folder === folder);
  return { key, direction, folder, files, piece: requested || files[0], mode: mode === 'reply' ? 'reply' : 'pfp' };
}

function viewHash(key, piece, mode) {
  const defaultPiece = directions[key].art[0].id;
  return '#' + key + (piece.id === defaultPiece && mode === 'pfp' ? '' : '/' + piece.id) + (mode === 'reply' ? '/reply' : '');
}

function urlFor(piece, mode, folder) {
  const url = new URL(location.pathname, location.href);
  if (isArchive && folder !== 'all') url.searchParams.set('folder', folder);
  url.hash = viewHash(current.key, piece, mode);
  return url;
}

function setLocalView(piece, mode, folder = current.folder) {
  const url = urlFor(piece, mode, folder);
  if (location.href !== url.href) history.replaceState(null, '', url);
  render();
}

function setIcon(id, icon) {
  $(id).setAttribute('href', '#s-' + icon);
}

function tilePosition(piece, direction) {
  const index = direction === directions['colony-os'] ? direction.art.indexOf(piece) : piece.tile;
  const gaps = isArchive ? colonyFiles.length - 1 : 5;
  return (100 * index / gaps) + '%';
}

function updateFiles(view) {
  const { key, direction, folder, files, piece: selected } = view;
  const listId = key + '/' + folder;
  const list = $('file-list');
  if (shownList !== listId) {
    list.replaceChildren();
    for (const piece of files) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'file-choice';
      button.dataset.file = piece.id;
      const thumbnail = document.createElement('span');
      thumbnail.className = 'thumb file-thumb';
      thumbnail.style.setProperty('--thumb-x', tilePosition(piece, direction));
      thumbnail.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'file-text';
      const title = document.createElement('strong');
      title.textContent = piece.name;
      const format = document.createElement('small');
      format.textContent = isArchive ? folders[piece.folder].title : (piece.format || 'PNG image');
      text.append(title, format);
      button.append(thumbnail, text);
      button.addEventListener('click', () => setLocalView(piece, current.mode));
      list.append(button);
    }
    shownList = listId;
  }
  for (const button of list.children) {
    const active = button.dataset.file === selected.id;
    button.setAttribute('aria-pressed', String(active));
    if (isArchive && active && list.scrollWidth > list.clientWidth) {
      const rail = list.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.left < rail.left) list.scrollLeft += item.left - rail.left - 4;
      else if (item.right > rail.right) list.scrollLeft += item.right - rail.right + 4;
    }
  }
}

function render() {
  current = readView();
  const { key, direction, folder, files, piece, mode } = current;
  const isReply = mode === 'reply';
  const filename = piece.id + (isReply ? '-reply' : '') + '.png';
  document.body.dataset.theme = key;
  document.title = piece.name + ' · ' + direction.name + ' — ANTS';
  document.querySelector('meta[name="theme-color"]').content = direction.color;
  for (const link of directionLinks) {
    if (link.dataset.direction === key) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const link of folderLinks) {
    if (link.dataset.folder === folder) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const button of formatButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  $('app-title').textContent = direction.title;
  setIcon('app-icon', direction.icon);
  setIcon('path-icon', direction.pathIcon);
  setIcon('viewer-icon', direction.icon);
  $('path-label').textContent = direction.pathLabel;
  $('path-text').textContent = isArchive ? folders[folder].path : direction.path;
  $('file-count').textContent = isArchive ? files.length + ' files' : direction.count;
  $('files-title').textContent = direction.collection;
  $('detail-label').textContent = direction.detail;
  $('scene-title').textContent = piece.name;
  $('punchline').textContent = '“' + piece.caption + '”';
  $('file-name').textContent = filename;
  $('avatar').style.setProperty('--thumb-x', tilePosition(piece, direction));
  $('avatar').parentElement.setAttribute('role', 'img');
  $('avatar').parentElement.setAttribute('aria-label', '48-pixel circular profile preview of ' + piece.name);
  const status = isArchive ? folders[folder].title : direction.status;
  $('status-context').textContent = status + ' / ' + direction.unit + ' ' + (files.indexOf(piece) + 1) + ' of ' + files.length;
  $('dimensions').textContent = '800 × ' + (isReply ? '896' : '800') + ' px · PNG';
  const src = new URL(filename, imageDirectory).href;
  artImage.alt = piece.alt + (isReply ? ' Caption reads “' + piece.caption + '”' : '');
  artImage.height = isReply ? 896 : 800;
  if (artImage.src !== src) artImage.src = src;
  $('download').href = src;
  $('download').download = 'ants-' + filename;
  updateFiles(current);
}

function announce(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3500);
}

function openDialog(kind) {
  const isLink = kind === 'link';
  const help = $('dialog-help');
  const preview = $('dialog-image');
  $('dialog-title').textContent = isLink ? (isArchive ? 'Share this file' : 'Share this view') : current.piece.name;
  $('share-fallback').hidden = !isLink;
  help.hidden = kind !== 'copy';
  help.textContent = kind === 'copy' ? 'Press and hold the image, or right-click it, then choose Copy Image. You can also download the PNG below.' : '';
  preview.hidden = isLink;
  $('dialog-download').hidden = isLink;
  if (isLink) {
    $('share-url').value = shareUrl();
  } else {
    preview.src = $('download').href;
    preview.alt = artImage.alt;
    $('dialog-download').href = $('download').href;
    $('dialog-download').download = $('download').download;
  }
  if (!dialog.open) dialog.showModal();
  if (isLink) {
    $('share-url').focus();
    $('share-url').select();
  }
}

function shareUrl() {
  return urlFor(current.piece, current.mode, current.folder).href;
}

async function copyImage() {
  const url = $('download').href;
  const name = current.piece.name;
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return openDialog('copy');
  try {
    const imageData = fetch(url).then(async response => {
      if (!response.ok) throw new Error('The image could not be loaded.');
      const blob = await response.blob();
      return blob.type === 'image/png' ? blob : blob.slice(0, blob.size, 'image/png');
    });
    // WebKit requires the clipboard request to begin inside the click gesture.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': imageData })]);
    announce(name + ' copied as an image.');
  } catch {
    if ($('download').href === url) openDialog('copy');
  }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  $('desk-content').focus();
});
function stepFile(offset) {
  const files = current.files;
  const index = (files.indexOf(current.piece) + offset + files.length) % files.length;
  setLocalView(files[index], current.mode);
}

for (const link of folderLinks) link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const folder = link.dataset.folder;
  const piece = folder === 'all' || current.piece.folder === folder
    ? current.piece : current.direction.art.find(item => item.folder === folder);
  setLocalView(piece, current.mode, folder);
});
if (isArchive) {
  $('prev-file').addEventListener('click', () => stepFile(-1));
  $('next-file').addEventListener('click', () => stepFile(1));
  $('file-list').addEventListener('keydown', event => {
    const offset = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    stepFile(offset);
    $('file-list').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
}
for (const button of formatButtons) button.addEventListener('click', () => setLocalView(current.piece, button.dataset.mode));
$('copy').addEventListener('click', copyImage);
$('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrl());
    announce(isArchive ? 'File link copied.' : 'Link to this view copied.');
  } catch {
    openDialog('link');
  }
});
$('open-art').addEventListener('click', () => openDialog('art'));
$('close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  render();
});
render();
