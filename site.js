document.querySelector('.to-top').addEventListener('click', () => {
  document.querySelector('.mast .brand').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
