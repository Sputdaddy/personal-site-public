/* Applies the stored theme before first paint. Blocking external script (the
   CSP forbids inline scripts). The OS color preference is never consulted:
   a first visit is art-directed light. */
(function () {
  try {
    if (localStorage.getItem('window-theme') === 'dark') {
      document.documentElement.classList.add('dark')
    }
  } catch {
    /* Storage can throw in private mode; the light default is already correct. */
  }
})()
