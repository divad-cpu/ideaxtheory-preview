document.addEventListener('DOMContentLoaded', () => {
  const input = document.querySelector('[data-search]');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-card]')];
  const status = document.querySelector('[data-search-status]');
  const empty = document.querySelector('[data-search-empty]');
  if (!input) return;
  let category = 'all';
  function update() {
    const query = input.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const card of cards) {
      card.hidden = !(card.dataset.search.includes(query) &&
        (category === 'all' || card.dataset.category === category));
      if (!card.hidden) visible += 1;
    }
    if (status) status.textContent = document.documentElement.lang === 'no'
      ? `${visible} av ${cards.length} artikler` : `${visible} of ${cards.length} articles`;
    if (empty) empty.hidden = visible > 0;
  }
  input.addEventListener('input', update);
  for (const button of buttons) button.addEventListener('click', () => {
    category = button.dataset.filter;
    for (const candidate of buttons) candidate.setAttribute('aria-pressed', String(candidate === button));
    update();
  });
  update();
});
