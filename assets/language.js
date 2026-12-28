// Only explicit use of the language switch saves a preference.
(() => {
  const root = new URL('../', document.currentScript.src)
  const link = document.querySelector('.languages a[hreflang]')
  if (!link || root.origin !== location.origin) return

  function remember(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return
    const choice = link.hreflang === 'nb' ? 'no' : link.hreflang
    if (choice !== 'en' && choice !== 'no') return
    try {
      document.cookie = 'ixt_lang=' + choice + '; Path=' + root.pathname +
        '; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '')
    } catch {
      // The ordinary link still works if the browser blocks cookies.
    }
  }
  link.addEventListener('click', remember)
  link.addEventListener('auxclick', remember)

  // Static previews have no country routing. Never redirect a language-specific URL.
  if (location.pathname !== root.pathname || document.documentElement.lang !== 'no') return
  try {
    if (document.cookie.split(';').some(item => item.trim() === 'ixt_lang=en')) {
      const target = new URL('en/index.html', root)
      target.search = location.search
      target.hash = location.hash
      location.replace(target.href)
    }
  } catch {
    // Leave the static homepage usable when storage is disabled.
  }
})()
