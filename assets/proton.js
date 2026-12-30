(() => {
  const demo = document.getElementById('proton');
  if (!demo) return;
  const no = document.documentElement.lang !== 'en';
  const labels = no
    ? ['Følg det gule protonet', 'Protonet skifter partner', 'To vannmolekyler']
    : ['Follow the yellow proton', 'The proton changes partners', 'Two water molecules'];
  const play = no ? 'Trykk på pilen' : 'Tap the arrow';
  const pause = no ? 'Pause' : 'Pause';
  const replay = no ? 'Spill igjen' : 'Replay';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const atom = (id, x, y, r, colour, letter) =>
    `<g id="pt-${id}" transform="translate(${x} ${y})">
      <circle r="${r}" fill="url(#pt-${colour})"/>
      <text y="5" fill="#061b16" font-size="${r===20?17:14}">${letter}</text></g>`;
  const gradient = (id, light, base, edge) =>
    `<radialGradient id="pt-${id}" cx="32%" cy="23%" r="80%">
      <stop stop-color="${light}"/><stop offset=".54" stop-color="${base}"/><stop offset="1" stop-color="${edge}"/>
    </radialGradient>`;
  demo.innerHTML = `
    <div class="pt-equation">H₃O⁺ + OH⁻
      <button type="button" aria-label="${no?'Spill av reaksjonen':'Play reaction'}">
        <svg width="50" height="24" viewBox="0 0 50 24" aria-hidden="true"><path d="M4 12H45M35 3L45 12L35 21" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>2H₂O
    </div>
    <div class="pt-hint"></div>
    <svg class="pt-scene" viewBox="0 0 360 148" aria-hidden="true" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold">
      <defs>
        ${gradient('oxygen','#e5faff','#84d9ff','#398abd')}
        ${gradient('hydrogen','#fff','#ccf9de','#7ac59d')}
        ${gradient('gold','#fffbd4','#ffda64','#e59023')}
      </defs>
      <g stroke="#92c9b1" stroke-width="6" stroke-linecap="round">
        <line id="pt-old" y1="76" y2="76" stroke="#ffd26a"/>
        <line id="pt-new" y1="76" y2="76" stroke="#ffd26a"/>
      </g>
      <g id="pt-left">
        <path d="M-29 -36L0 0L-29 36" fill="none" stroke="#92c9b1" stroke-width="6"/>
        ${atom('a',-29,-36,13,'hydrogen','H')}${atom('b',-29,36,13,'hydrogen','H')}
        ${atom('c',0,0,20,'oxygen','O')}
        <text class="pt-charge" x="17" y="-20" fill="#fff" font-size="20">+</text>
      </g>
      <g id="pt-right">
        <path d="M0 0L12 45" stroke="#92c9b1" stroke-width="6"/>
        ${atom('d',12,45,13,'hydrogen','H')}${atom('e',0,0,20,'oxygen','O')}
        <text class="pt-charge" x="17" y="-20" fill="#fff" font-size="20">−</text>
      </g>
      <circle id="pt-halo" cy="76" r="18" stroke="#ffda64" fill="#ffda64" fill-opacity=".1"/>
      ${atom('moving',0,0,14,'gold','H')}
    </svg>
    <div class="pt-state" aria-live="polite"></div>
    <input type="range" min="0" max="100" value="0" aria-label="${no?'Reaksjonsforløp':'Reaction progress'}">
    <div class="pt-scale"><span>${no?'Før':'Before'}</span><span>${no?'Overføring':'Transfer'}</span><span>${no?'Etter':'After'}</span></div>`;
  const get = id => demo.querySelector('#pt-' + id);
  const button = demo.querySelector('button');
  const slider = demo.querySelector('input');
  const state = demo.querySelector('.pt-state');
  const hint = demo.querySelector('.pt-hint');
  const smooth = x => (x = Math.min(1, Math.max(0,x)), x*x*(3-2*x));
  let progress = 0, frame = 0;
  function draw(t) {
    progress = t;
    const approach = smooth(Math.min(t,1-t)/.4);
    const transfer = smooth((t-.32)/.36);
    const left = 78 + 46*approach, right = 360-left;
    const x = left+46 + (right-left-92)*transfer;
    get('left').setAttribute('transform',`translate(${left} 76) rotate(${23*transfer})`);
    get('right').setAttribute('transform',`translate(${right} 76)`);
    get('moving').setAttribute('transform',`translate(${x} 76)`);
    get('halo').setAttribute('cx',x);
    for (const [id,origin,strength] of [['old',left,1-transfer],['new',right,transfer]]) {
      const line = get(id);
      line.setAttribute('x1',origin);
      line.setAttribute('x2',x);
      line.setAttribute('opacity',strength);
      line.setAttribute('stroke-dasharray',strength<.9?'3 8':'none');
    }
    demo.querySelectorAll('.pt-charge').forEach(el=>el.setAttribute('opacity',1-transfer));
    slider.value = Math.round(100*t);
    const title = labels[t<.32?0:t>.68?2:1];
    if (state.textContent !== title) state.textContent = title;
    const action = frame ? pause : t===1 ? replay : reduced.matches ? (no?'Neste trinn':'Next step') : play;
    hint.textContent = action;
    button.setAttribute('aria-label',action===play?(no?'Spill av reaksjonen':'Play reaction'):action);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  button.onclick = () => {
    if (frame) { stop(); draw(progress); return; }
    if (reduced.matches) { draw(progress===1?0:progress<.5?.5:1); return; }
    const start = performance.now() - (progress===1?0:progress)*4400;
    function tick(now) {
      const t = Math.min(1,Math.max(0,(now-start)/4400));
      frame = t<1 ? requestAnimationFrame(tick) : 0;
      draw(t);
    }
    frame = requestAnimationFrame(tick);
  };
  slider.oninput = () => { stop(); draw(slider.valueAsNumber/100); };
  reduced.onchange = () => { stop(); draw(progress); };
  draw(0);
})();
