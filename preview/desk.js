'use strict';

const directions = {
  'colony-os': {
    name: 'Colony OS', title: 'Inference Explorer', icon: 'window', pathIcon: 'folder',
    pathLabel: 'Address', path: 'A:\\colony\\inference', count: '2 files',
    collection: 'Files', detail: 'File properties', status: 'Inference', unit: 'file', color: '#354651',
    art: [
      { id: 'still-thinking', name: 'Still Thinking', format: 'PNG image', tile: 0,
        caption: 'it did say a few seconds.',
        alt: 'A scuffed cardboard ant in a grey cubicle waits next to a beige CRT. Its blue progress bar reads 99%.' },
      { id: 'context-full', name: 'Context Full', format: 'PNG image', tile: 1,
        caption: 'can you paste that again?',
        alt: 'The same cardboard ant peers out of a mountain of continuous-feed paper spilling from an office printer.' }
    ]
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
const formatButtons = [...document.querySelectorAll('[data-mode]')];
const dialog = $('dialog');
const artImage = $('art');
let current;
let filesDirection;
let noticeTimer;

function readView() {
  const [directionId, pieceId, mode] = location.hash.slice(1).split('/');
  const key = Object.hasOwn(directions, directionId) ? directionId : 'colony-os';
  const direction = directions[key];
  const piece = direction.art.find(item => item.id === pieceId) || direction.art[0];
  return { key, direction, piece, mode: mode === 'reply' ? 'reply' : 'pfp' };
}

function viewHash(key, piece, mode) {
  const defaultPiece = directions[key].art[0].id;
  return '#' + key + (piece.id === defaultPiece && mode === 'pfp' ? '' : '/' + piece.id) + (mode === 'reply' ? '/reply' : '');
}

function setLocalView(piece, mode) {
  const hash = viewHash(current.key, piece, mode);
  if (location.hash !== hash) history.replaceState(null, '', hash);
  render();
}

function setIcon(id, icon) {
  $(id).setAttribute('href', '#s-' + icon);
}

function updateFiles(key, direction, selected) {
  const list = $('file-list');
  if (filesDirection !== key) {
    list.replaceChildren();
    for (const piece of direction.art) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'file-choice';
      button.dataset.file = piece.id;
      const thumbnail = document.createElement('span');
      thumbnail.className = 'thumb file-thumb';
      thumbnail.style.setProperty('--thumb-x', (piece.tile * 20) + '%');
      thumbnail.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'file-text';
      const title = document.createElement('strong');
      title.textContent = piece.name;
      const format = document.createElement('small');
      format.textContent = piece.format;
      text.append(title, format);
      button.append(thumbnail, text);
      button.addEventListener('click', () => setLocalView(piece, current.mode));
      list.append(button);
    }
    filesDirection = key;
  }
  for (const button of list.children) button.setAttribute('aria-pressed', String(button.dataset.file === selected.id));
}

function render() {
  current = readView();
  const { key, direction, piece, mode } = current;
  const isReply = mode === 'reply';
  const filename = piece.id + (isReply ? '-reply' : '') + '.png';
  document.body.dataset.theme = key;
  document.title = piece.name + ' · ' + direction.name + ' — ANTS';
  document.querySelector('meta[name="theme-color"]').content = direction.color;
  for (const link of directionLinks) {
    if (link.dataset.direction === key) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const button of formatButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  $('app-title').textContent = direction.title;
  setIcon('app-icon', direction.icon);
  setIcon('path-icon', direction.pathIcon);
  setIcon('viewer-icon', direction.icon);
  $('path-label').textContent = direction.pathLabel;
  $('path-text').textContent = direction.path;
  $('file-count').textContent = direction.count;
  $('files-title').textContent = direction.collection;
  $('detail-label').textContent = direction.detail;
  $('scene-title').textContent = piece.name;
  $('punchline').textContent = '“' + piece.caption + '”';
  $('file-name').textContent = filename;
  $('avatar').style.setProperty('--thumb-x', (piece.tile * 20) + '%');
  $('avatar').parentElement.setAttribute('role', 'img');
  $('avatar').parentElement.setAttribute('aria-label', '48-pixel circular profile preview of ' + piece.name);
  $('status-context').textContent = direction.status + ' / ' + direction.unit + ' ' + (direction.art.indexOf(piece) + 1) + ' of ' + direction.art.length;
  $('dimensions').textContent = '800 × ' + (isReply ? '896' : '800') + ' px · PNG';
  const src = './art/' + filename;
  artImage.alt = piece.alt + (isReply ? ' Caption reads “' + piece.caption + '”' : '');
  artImage.height = isReply ? 896 : 800;
  if (artImage.getAttribute('src') !== src) artImage.src = src;
  $('download').href = src;
  $('download').download = 'ants-' + filename;
  updateFiles(key, direction, piece);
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
  $('dialog-title').textContent = isLink ? 'Share this view' : current.piece.name;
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
  const url = new URL(location.href);
  url.hash = viewHash(current.key, current.piece, current.mode);
  return url.href;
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
for (const button of formatButtons) button.addEventListener('click', () => setLocalView(current.piece, button.dataset.mode));
$('copy').addEventListener('click', copyImage);
$('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrl());
    announce('Link to this view copied.');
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
