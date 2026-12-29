document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('header .article-menu');
  if (menu) {
    const closeOutside = event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', event => {
      if (menu.open && event.key === 'Escape') {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) menu.open = false;
    });
  }
  const input = document.querySelector('input[data-search]');
  if (!input) return;
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-card]')];
  const groups = [...document.querySelectorAll('.topic-group')];
  const status = document.querySelector('[data-search-status]');
  const empty = document.querySelector('[data-search-empty]');
  const tags = document.querySelector('select[data-tag]');
  const no = document.documentElement.lang === 'no';
  let category = 'all';
  if (tags) {
    const requested = new URLSearchParams(location.search).get('tag');
    if ([...tags.options].some(option => option.value === requested)) tags.value = requested;
  }
  function update() {
    const query = input.value.trim().toLocaleLowerCase();
    const tag = tags?.value;
    let visible = 0;
    for (const card of cards) {
      const data = card.dataset;
      card.hidden = !(data.search.includes(query) &&
        (!tag || data.tags.split(' ').includes(tag)) && (category === 'all' || data.category === category));
      if (!card.hidden) visible++;
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-card]:not([hidden])');
    if (status) status.textContent = no
      ? `${visible} av ${cards.length} artikler` : `${visible} of ${cards.length} articles`;
    if (empty) empty.hidden = visible > 0;
    if (tags) {
      const link = document.querySelector('.languages a');
      const url = new URL(link.href);
      if (tag) url.searchParams.set('tag',tag);
      else url.searchParams.delete('tag');
      if (document.querySelector('#explore')) url.hash = tag ? 'explore' : '';
      link.href = url.href;
    }
  }
  // Returning to the archive on the same page must also clear local filters.
  if (document.querySelector('#explore')) {
    for (const link of document.querySelectorAll('a[data-archive]')) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        input.value = '';
        if (tags) tags.value = '';
        buttons.find(button => button.dataset.filter === 'all')?.click();
      });
    }
  }
  input.addEventListener('input', update);
  tags?.addEventListener('change', () => {
    const url = new URL(location.href);
    if (tags.value) url.searchParams.set('tag',tags.value);
    else url.searchParams.delete('tag');
    history.replaceState(null,'',url);
    update();
  });
  for (const button of buttons) button.addEventListener('click', () => {
    category = button.dataset.filter;
    for (const candidate of buttons) candidate.setAttribute('aria-pressed', String(candidate === button));
    update();
  });
  update();
});
