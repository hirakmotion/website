/* "Where it stands": timeline tabs over one stage, plus the bench video and the "We're cooking" drawing.
   The video plays only while its step is selected and on screen, and never by itself when the visitor asked for reduced motion.
   The drawing moves under the same rule: selected, on screen, and no reduced motion.
   Markup: [data-timeline] > [role=tablist] > button[role=tab] + [role=tabpanel]; video[data-tl-video] with button[data-tl-play]; svg[data-tl-anim].
   Without JavaScript a <noscript> style in home.html lists every step, and the video keeps its native controls. */
(function () {
  const root = document.querySelector('[data-timeline]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  const mark = root.querySelector('.tl-mark');
  const video = root.querySelector('[data-tl-video]'), btn = root.querySelector('[data-tl-play]');
  const drawing = root.querySelector('[data-tl-anim]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let current = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
  let wanted = !calm.matches, inView = false;   // wanted: the visitor's own play/pause choice, kept across steps and scrolling

  function label() {
    btn.textContent = wanted ? 'Pause' : 'Play';
    btn.setAttribute('aria-label', wanted ? 'Pause video' : 'Play video');
  }
  function sync() {
    label();
    drawing.classList.toggle('is-live', inView && !calm.matches && panels[current].contains(drawing));
    if (!wanted || !inView || !panels[current].contains(video)) { video.pause(); return; }
    const p = video.play();
    if (p) p.catch(err => { if (err.name === 'NotAllowedError') { wanted = false; label(); } });   // autoplay blocked: offer Play
  }
  function select(i, focus) {
    current = i;
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1;
      panels[k].classList.toggle('is-on', k === i);
    });
    mark.style.transform = `translateX(${i * 100 / (tabs.length - 1)}%)`;   // the marker box is as wide as the rule
    if (focus) tabs[i].focus();
    sync();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', e => {
      const n = tabs.length;
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); select(to, true);
    });
  });
  video.muted = true; video.controls = false; btn.hidden = false;
  btn.addEventListener('click', () => { wanted = !wanted; sync(); });
  calm.addEventListener('change', () => { if (calm.matches) wanted = false; sync(); });
  if ('IntersectionObserver' in window) {
    // every step shares the same stage area, so watching the video covers them all
    new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.35 }).observe(video);
  } else inView = true;
  select(current);
})();
