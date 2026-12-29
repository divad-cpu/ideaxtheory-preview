// The build supplies ZIP headers, the offline index and the central directory.
// Only the requested PDFs are fetched, in groups of three to bound memory use.
(() => {
  const panel = document.querySelector('[data-category-zip]')
  if (!panel) return
  const manifest = new URL(panel.dataset.categoryZip, location.href)
  const status = panel.querySelector('.bundle-status')
  const controls = panel.querySelectorAll('button,input')
  const no = document.documentElement.lang === 'no'
  const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0))
  function clear() {
    const link = status.querySelector('a')
    if (link) URL.revokeObjectURL(link.href)
    status.replaceChildren()
  }
  panel.addEventListener('change', clear)
  panel.addEventListener('click', async event => {
    const button = event.target.closest('button[data-style]')
    if (!button || button.disabled) return
    clear()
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
      const language = panel.querySelector('input:checked').value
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
