// Only editorial images and diagrams. Keep players, table anchors and card links intact.
(() => {
  const dialog = document.createElement('dialog')
  if (!dialog.showModal) return
  const no = document.documentElement.lang === 'no'
  const openLabel = no ? 'Forstørr bildet' : 'Enlarge image'
  const fitLabel = no ? 'Tilpass' : 'Fit'
  const closeLabel = no ? 'Lukk' : 'Close'
  const zoomLabel = no ? 'Vis i full størrelse' : 'View full size'
  dialog.className = 'art-viewer'
  dialog.setAttribute('aria-label', no ? 'Bildevisning' : 'Image viewer')
  dialog.innerHTML = `
    <div class="art-tools">
      <button type="button" data-fit>${fitLabel}</button>
      <button type="button" data-size title="${zoomLabel}" aria-label="${zoomLabel}">1:1</button>
      <button type="button" data-more aria-label="${no ? 'Zoom inn' : 'Zoom in'}">+</button>
      <button type="button" data-close autofocus>${closeLabel} ×</button>
    </div>
    <div class="art-stage" tabindex="0"></div>
    <p class="art-caption"></p>`
  document.body.append(dialog)
  const stage = dialog.querySelector('.art-stage')
  const caption = dialog.querySelector('.art-caption')
  const more = dialog.querySelector('[data-more]')
  const fit = dialog.querySelector('[data-fit]')
  const actual = dialog.querySelector('[data-size]')
  let origin, width, height

  function resize(pixels) {
    const picture = stage.firstElementChild
    const fraction = (offset, view, total) => (offset + view / 2) / total
    const x = fraction(stage.scrollLeft, stage.clientWidth, stage.scrollWidth)
    const y = fraction(stage.scrollTop, stage.clientHeight, stage.scrollHeight)
    picture.style.width = pixels ? pixels+'px' : ''
    picture.style.height = pixels ? pixels*height/width+'px' : ''
    picture.classList.toggle('art-fit', !pixels)
    fit.setAttribute('aria-pressed', String(!pixels))
    actual.setAttribute('aria-pressed', String(pixels === width))
    more.disabled = pixels >= Math.max(width, stage.clientWidth)*4
    stage.scrollLeft = stage.scrollWidth*x - stage.clientWidth/2
    stage.scrollTop = stage.scrollHeight*y - stage.clientHeight/2
  }
  function zoom() {
    const rendered = Math.min(stage.clientWidth, stage.clientHeight*width/height)
    const current = parseFloat(stage.firstElementChild.style.width) || rendered
    resize(Math.min(Math.round(current*1.6), Math.max(width, stage.clientWidth)*4))
  }
  fit.onclick = () => resize(0)
  actual.onclick = () => resize(width)
  more.onclick = zoom
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  stage.onclick = event => {
    if (event.target === stage) dialog.close()
    else if (stage.firstElementChild.classList.contains('art-fit')) zoom()
    else resize(0)
  }
  dialog.onclose = () => {
    stage.replaceChildren()
    origin.focus({preventScroll:true})
  }

  for (const source of document.querySelectorAll('main.article > img.article-cover, .illustration > img, .illustration > svg')) {
    const raster = source instanceof HTMLImageElement
    const description = source.closest('figure')?.querySelector('figcaption')?.textContent || ''
    const name = source.alt || source.querySelector('title')?.textContent || description
    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'art-expand'
    trigger.title = openLabel
    trigger.setAttribute('aria-label', openLabel+' — '+name)
    trigger.setAttribute('aria-haspopup','dialog')
    trigger.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/></svg>'
    if (source.classList.contains('article-cover')) {
      const holder = document.createElement('div')
      holder.className = 'art-cover'
      source.before(holder)
      holder.append(source)
    }
    source.after(trigger)
    source.classList.add('art-open')
    function show() {
      if (dialog.open) return
      const picture = source.cloneNode(true)
      picture.removeAttribute('class')
      picture.removeAttribute('loading')
      picture.removeAttribute('id')
      picture.removeAttribute('width')
      picture.removeAttribute('height')
      picture.style.removeProperty('max-width')
      picture.style.removeProperty('margin')
      if (raster) {
        width = source.naturalWidth
        height = source.naturalHeight
        if (!width) return
      } else {
        width = source.viewBox.baseVal.width
        height = source.viewBox.baseVal.height
        // Leave fragment identifiers and accessible names on the original diagram.
        picture.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
        picture.removeAttribute('aria-labelledby')
        picture.removeAttribute('aria-describedby')
        picture.setAttribute('aria-label',name)
      }
      origin = trigger
      caption.textContent = description || name
      picture.classList.add('art-fit')
      stage.replaceChildren(picture)
      dialog.showModal()
      resize(0)
    }
    source.addEventListener('click',show)
    trigger.addEventListener('click',show)
  }
})()
