(() => {
  const eventLabels = {
    open: 'Registration open',
    closed: 'Registration closed',
    upcoming: 'Upcoming',
    live: 'In progress',
    today: 'Today',
    past: 'Past event',
  };
  const featuredGroup = document.querySelector('[data-featured-seminars]');
  const events = [...document.querySelectorAll('[data-event-timing]')].map(element => ({
    element,
    start: Number(element.dataset.eventStart) * 1000,
    end: Number(element.dataset.eventEnd) * 1000,
    cutoff: Number(element.dataset.eventCutoff) * 1000,
    scheduled: element.dataset.eventScheduled === 'true',
    registration: element.dataset.eventRegistration === 'true',
    status: element.querySelector('[data-event-status]'),
    registrationBlock: element.querySelector('[data-registration]'),
    registrationLink: element.querySelector('[data-registration-link]'),
  }));
  const featured = events.filter(event => event.element.parentElement === featuredGroup);
  if (events.length) {
    let timer;
    const updateEvents = () => {
      clearTimeout(timer);
      const now = Date.now();
      let nextChange = Infinity;
      events.forEach(event => {
        let state = 'past';
        if (now < event.cutoff) state = event.registration ? 'open' : 'upcoming';
        else if (now < event.start) state = 'closed';
        else if (now < event.end) state = event.scheduled ? 'live' : 'today';
        if (event.status.textContent !== eventLabels[state]) event.status.textContent = eventLabels[state];
        if (event.registrationLink) {
          if (state === 'open') event.registrationLink.href = event.registrationLink.dataset.registrationUrl;
          else event.registrationLink.removeAttribute('href');
          event.registrationBlock.hidden = state !== 'open';
        }
        for (const boundary of [event.cutoff, event.start, event.end]) {
          if (boundary > now) nextChange = Math.min(nextChange, boundary);
        }
      });

      // Featured seminars are ordered by start time, newest first.
      const current = featured.find(event => event.start <= now && now < event.end);
      const upcoming = featured.filter(event => now < event.start).pop();
      const selected = current || upcoming || featured[0];
      featured.forEach(event => { event.element.hidden = event !== selected; });

      if (Number.isFinite(nextChange)) timer = setTimeout(updateEvents, Math.min(nextChange - now, 2147483647));
    };
    events.forEach(({ registrationLink }) => registrationLink?.addEventListener('click', event => {
      updateEvents();
      if (!registrationLink.hasAttribute('href')) event.preventDefault();
    }));
    updateEvents();
    window.addEventListener('pageshow', updateEvents);
    document.addEventListener('visibilitychange', updateEvents);
  }
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  if (menu && nav) {
    menu.hidden = false;
    document.documentElement.classList.add('has-js');
    const closeMenu = () => { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); };
    menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
    nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('click', e => { if (!e.target.closest('.site-header')) closeMenu(); });
  }
  const search = document.querySelector('#seminar-search');
  const year = document.querySelector('#seminar-year');
  if (search && year) {
    document.querySelector('[data-filter-controls]').hidden = false;
    const cards = [...document.querySelectorAll('[data-event-card]')];
    const filter = () => {
      const terms = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
      let visible = 0;
      cards.forEach(card => { const match = (!year.value || card.dataset.year === year.value) && terms.every(term => card.dataset.search.includes(term)); card.hidden = !match; if (match) visible++; });
      document.querySelector('#result-count').textContent = `${visible} ${visible === 1 ? 'event' : 'events'}`;
      document.querySelector('#empty-results').hidden = visible !== 0;
    };
    search.addEventListener('input', filter);
    year.addEventListener('change', filter);
  }
})();
