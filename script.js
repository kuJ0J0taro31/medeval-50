/* MedEval-50 — interactions: scroll-reveal, count-up stats, animated score bars, example filter. */

document.addEventListener('DOMContentLoaded', () => {
  /* ---- Scroll reveal ---- */
  const revealEls = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => revealObserver.observe(el));

  /* ---- Count-up on hero stats (real project numbers only) ---- */
  const counters = document.querySelectorAll('.stat-num[data-count]');
  const countObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      countObserver.unobserve(el);
      const target = parseInt(el.dataset.count, 10);
      const duration = 900;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });
  counters.forEach((el) => countObserver.observe(el));

  /* ---- Animated score bars on example cards ---- */
  const bars = document.querySelectorAll('.bar-fill[data-width]');
  const barObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      barObserver.unobserve(el);
      requestAnimationFrame(() => {
        el.style.width = el.dataset.width + '%';
      });
    });
  }, { threshold: 0.4 });
  bars.forEach((el) => barObserver.observe(el));

  /* ---- Example category filter ---- */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.example-card');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      cards.forEach((card) => {
        card.classList.toggle('hidden', f !== 'all' && card.dataset.category !== f);
      });
    });
  });

  /* ---- CV link placeholder: replaced when the CV PDF is hosted ---- */
  const cvLink = document.getElementById('cv-link');
  if (cvLink) {
    cvLink.addEventListener('click', (e) => {
      if (cvLink.getAttribute('href') === '#') {
        e.preventDefault();
        cvLink.textContent = 'CV link added soon';
      }
    });
  }
});
