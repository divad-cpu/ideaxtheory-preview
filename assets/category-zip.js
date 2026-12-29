// The build supplies ZIP headers, the offline index and the central directory.
// Only the requested PDFs are fetched, in groups of three to bound memory use.
(() => {
  const panel = document.querySelector('[data-category-zip], [data-downloads]')
  if (!panel) return
  const menu = panel.querySelector('.bundle-menu')
  const status = panel.querySelector('.bundle-status')
  const no = document.documentElement.lang === 'no'
  const pageLanguage = no ? 'no' : 'en'
  function downloadLanguage() {
    const value = panel.querySelector('input:checked').value
    return value === 'auto' ? pageLanguage : value
  }
  const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0))
  function clear() {
    const link = status.querySelector('a')
    if (link) URL.revokeObjectURL(link.href)
    status.replaceChildren()
  }
  function addTouchFeedback(item) {
    // Give immediate touch feedback without delaying scrolling or the native click.
    item.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.pointerType === 'touch') item.classList.add('is-pressed')
    })
    const release = () => item.classList.remove('is-pressed')
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
      item.addEventListener(type, release)
    }
  }
  panel.querySelectorAll('.bundle-actions :is(a,button)').forEach(addTouchFeedback)
  if (menu) {
    const picker = document.createElement('div')
    const selection = document.createElement('span')
    picker.className = 'bundle-picker'
    selection.className = 'bundle-selection'
    selection.setAttribute('aria-hidden', 'true')
    menu.before(picker)
    picker.append(selection, menu)
    const names = new Map(Array.from(menu.options, option => [option, option.text]))
    const total = Array.from(menu.options).filter(option => !option.value.startsWith('article-')).reduce((sum, option) =>
      sum + Number(option.dataset.count || 0), 0)
    const automatic = document.createElement('input')
    automatic.type = 'radio'
    automatic.name = 'pdf-language'
    automatic.value = 'auto'
    const label = document.createElement('label')
    label.style.flexBasis = '100%'
    const caption = document.createTextNode('')
    label.append(automatic, caption)
    const languages = panel.querySelector('.bundle-languages')
    languages.prepend(label)
    const hint = document.createElement('small')
    hint.id = 'pdf-language-hint'
    hint.style.cssText = 'display:block;color:var(--muted);font-size:.875rem;line-height:1.5;white-space:pre-line'
    languages.after(hint)
    languages.setAttribute('aria-describedby', hint.id)
    hint.setAttribute('aria-live', 'polite')
    hint.setAttribute('aria-atomic', 'true')
    const languageNames = no
      ? {no: 'norsk', en: 'engelsk', both: 'begge språk'}
      : {no: 'Norwegian', en: 'English', both: 'both languages'}

    let storageAvailable = true
    function describeSelection(collection, count) {
      const heading = no ? 'Valgt samling · ' : 'Selected collection · '
      const language = downloadLanguage()
      const name = languageNames[language] + ' (' + count + ')'
      const prefix = automatic.checked
        ? (no ? 'PDF-menyen følger sidespråket · ' : 'The PDF menu follows the page language · ')
        : (no ? 'Du har valgt ' : 'You chose ')
      const suffix = '.'
      let storage = ''
      if (!storageAvailable) {
        storage = no ? ' Nettleseren kan ikke lagre språkvalget ditt.' : ' Your browser can’t save your language choice.'
      } else if (!automatic.checked) {
        storage = no ? ' Nettleseren husker valget.' : ' Your browser remembers this choice.'
      }
      // Read the localized labels after the selected collection's actions are ready.
      const group = panel.querySelector('.bundle-actions[data-language="'+language+'"]')
      const archives = Array.from(group.children, action =>
        action.querySelector('span').textContent + ' ' + action.querySelector('small').textContent)
      const summary = heading + collection + '\n' + prefix + name + suffix + storage
      if (hint.textContent === summary + '\n' + archives.join(' ')) return
      const title = document.createElement('strong')
      title.style.cssText = 'color:var(--accent);font-size:inherit;font-weight:650'
      title.textContent = collection
      const active = title.cloneNode(false)
      active.style.whiteSpace = 'nowrap'
      active.textContent = name
      const sizes = document.createElement('span')
      sizes.className = 'bundle-sizes'
      sizes.style.cssText = 'display:flex;flex-wrap:wrap;gap:0 1rem'
      archives.forEach((archive, index) => {
        // Reuse the download link or the delegated ZIP builder for this selection.
        const action = group.children[index]
        const item = action.cloneNode(false)
        item.style.cssText = active.style.cssText + ';font-family:inherit;line-height:inherit;background:none;border:0;padding:0;min-height:2.5rem;display:inline-flex;align-items:center;cursor:pointer;text-decoration:underline;text-underline-offset:.2em'
        item.setAttribute('aria-label', (no ? 'Last ned ' : 'Download ') + archive)
        const icon = action.querySelector('svg').cloneNode(true)
        icon.style.cssText = 'width:1em;height:1em;flex:none;margin-inline-end:.35em'
        item.append(icon, archive)
        addTouchFeedback(item)
        if (index) sizes.append(' ')
        sizes.append(item)
      })
      hint.replaceChildren(heading, title, '\n' + prefix, active, suffix + storage + '\n', sizes)
    }

    function updateCounts() {
      const selected = menu.selectedOptions[0]
      const count = selected.value === 'all' ? total : Number(selected.dataset.count)
      caption.data = (no ? 'Følg sidespråket · Norsk' : 'Follow page language · English') + ' (' + count + ')'
      // Manual language groups are shown by the existing radio styles.
      const pageGroup = panel.querySelector('[data-language="'+pageLanguage+'"]')
      pageGroup.style.display = automatic.checked ? 'flex' : ''
      const multiplier = panel.querySelector('input:checked').value === 'both' ? 2 : 1
      for (const [option, name] of names) {
        const count = option.value === 'all' ? total : Number(option.dataset.count)
        option.text = name + ' (' + count * multiplier + ')'
      }
      selection.textContent = selected.text.replace(/ (\(\d+\))$/, '\u00a0$1')
      describeSelection(selection.textContent, count * multiplier)
    }
    // Only a manual change overrides the page language. Keep this separate from ixt_lang.
    const preference = 'ideaxtheory.pdfLanguage'
    const radios = Array.from(panel.querySelectorAll('input[name="pdf-language"]'))
    for (const radio of radios) {
      radio.autocomplete = 'off'
      radio.addEventListener('change', () => {
        try {
          if (radio === automatic) localStorage.removeItem(preference)
          else localStorage.setItem(preference, radio.value)
          storageAvailable = true
        } catch {
          storageAvailable = false
        }
        updateCounts()
      })
    }
    const rows = Array.from(panel.querySelectorAll('.bundle-actions'), group => {
      const language = group.dataset.language
      const radio = panel.querySelector('input[value="'+language+'"]')
      const text = radio.parentElement.lastChild
      const original = text.textContent
      const links = Array.from(group.querySelectorAll('a'))
      return {group, language, text, original, links}
    })
    function selectCollection() {
      clear()
      const option = menu.selectedOptions[0]
      const all = option.value === 'all'
      const sizes = all ? null : JSON.parse(option.dataset.sizes)
      for (const {group, language, text, original, links} of rows) {
        if (all) {
          text.textContent = original
          group.replaceChildren(...links)
          continue
        }
        const count = Number(option.dataset.count) * (language === 'both' ? 2 : 1)
        text.textContent = original.replace(/\(\d+\)$/, '('+count+')')
        group.replaceChildren(...links.map((link, i) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.dataset.style = i
          button.append(...link.cloneNode(true).childNodes)
          const size = 'ZIP · '+sizes[language][i]
          button.querySelector('small').textContent = size
          const style = button.querySelector('span').textContent
          button.setAttribute('aria-label', [style, names.get(option), text.textContent, size].join(' – '))
          addTouchFeedback(button)
          return button
        }))
      }
      updateCounts()
    }
    menu.addEventListener('change', selectCollection)
    function restoreLanguage() {
      try {
        const saved = localStorage.getItem(preference)
        const radio = radios.find(input => input.value === saved) || automatic
        radio.checked = true
        storageAvailable = true
      } catch {
        storageAvailable = false
      }
      selectCollection()
    }
    automatic.checked = true
    window.addEventListener('pageshow', restoreLanguage)
    restoreLanguage()
    menu.hidden = false
  }
  panel.addEventListener('change', clear)
  panel.addEventListener('click', async event => {
    const button = event.target.closest('button[data-style]')
    if (!button || button.disabled) return
    clear()
    const controls = panel.querySelectorAll('button,input,select')
    const path = menu ? panel.dataset.downloads + menu.value + '.json' : panel.dataset.categoryZip
    const manifest = new URL(path, location.href)
    controls.forEach(el => { el.disabled = true })
    status.textContent = no ? 'Klargjør ZIP-fil …' : 'Preparing ZIP …'
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 180000)
    const get = async url => {
      const response = await fetch(url, {signal:controller.signal, mode:'same-origin'})
      if (!response.ok) throw Error('Unavailable file')
      return response
    }
    try {
      const data = await (await get(manifest)).json()
      const language = downloadLanguage()
      const spec = data.groups[language][button.dataset.style]
      const chunks = []
      let done = 0
      for (let i = 0; i < spec.parts.length; i += 3) {
        const group = await Promise.all(spec.parts.slice(i,i+3).map(async ([header,name,expected]) => {
          const response = await get(new URL('../documents/'+name, manifest))
          const bytes = await response.arrayBuffer()
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
          if (Array.from(digest,v=>v.toString(16).padStart(2,'0')).join('') !== expected) throw Error('PDF mismatch')
          status.textContent = (no ? 'Henter PDF-er' : 'Fetching PDFs')+' · '+(++done)+' / '+spec.parts.length
          return [decode(header),new Blob([bytes])]
        }))
        chunks.push(...group.flat())
      }
      const zip = new Blob([...chunks,decode(spec.tail)], {type:'application/zip'})
      if (zip.size !== spec.size) throw Error('ZIP size mismatch')
      const link = document.createElement('a')
      link.download = spec.name
      link.href = URL.createObjectURL(zip)
      link.textContent = no ? 'Lagre ZIP-filen' : 'Save ZIP file'
      status.replaceChildren(no ? 'Filen er klar. ' : 'File ready. ',link)
      link.click()
    } catch {
      controller.abort()
      status.textContent = no ? 'Kunne ikke hente alle PDF-ene. Prøv igjen.' : 'Could not fetch all PDFs. Please try again.'
    } finally {
      clearTimeout(timer)
      controls.forEach(el => { el.disabled = false })
    }
  })
  panel.hidden = false
})()
