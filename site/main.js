// The 3D dog is the heaviest file: fetch it last, and never for people who asked for less motion or less data
{
  const dog = document.currentScript.dataset.dog, still = matchMedia('(prefers-reduced-motion: reduce)');
  const fetchDog = () => {
    if (still.matches || navigator.connection?.saveData) return;
    still.removeEventListener('change', fetchDog);
    document.body.append(Object.assign(document.createElement('script'), { src: dog }));
  };
  addEventListener('load', () => { still.addEventListener('change', fetchDog); fetchDog(); });
}
(() => {
  const reduce = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const hasIO = 'IntersectionObserver' in window;
  // A motion failure must never stop the form code further down
  const safely = fn => { try { fn(); } catch (err) { console.error(err); } };

  // Scroll reveal, once per element (no hijacking). The request form is left out: it stays still
  safely(() => {
    if (reduce.matches || !hasIO) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('section > h2, .card, .steps li, .person, .shop-copy').forEach(el => {
      el.classList.add('reveal');
      io.observe(el);
    });
  });

  // Parallax: depth layers move on scroll, the hero also on mouse; transforms only, one frame at a time
  safely(() => {
    // Furthest travel, as a share of the stage height (pets: measured from the arch, so their
    // paws stay on the sage step) or of the gift box's own height (less than the gap to the shop text)
    const ARCH = .025, PUPPY = .045, KITTEN = .06, SHOP = .06;
    // Starts at the layer's own depth, then slows down; never reaches max
    const soft = (x, max) => max > 0 ? x / (1 + Math.abs(x) / max) : 0;

    const stage = document.querySelector('.stage');
    const base = +(stage?.querySelector('.arch')?.dataset.depth || 0);
    const layers = [...document.querySelectorAll('[data-depth]')].map(el => ({
      el, depth: +el.dataset.depth || 0, section: el.closest('section'), hero: !!stage?.contains(el), live: true,
      share: el.matches('.puppy') ? PUPPY : el.matches('.kitten') ? KITTEN : el.matches('.shop-art') ? SHOP : 0
    }));
    let px = 0, py = 0, ticking = false;

    const render = () => {
      ticking = false;
      if (reduce.matches) {
        layers.forEach(l => { l.el.style.transform = ''; l.el.style.willChange = ''; });
        return;
      }
      // Read every position first, then write
      const sy = Math.max(0, scrollY), mid = innerHeight / 2, stageH = stage ? stage.offsetHeight : 0;
      const moves = layers.map(l => {
        if (!l.live) return null;
        if (l.hero) {
          const own = l.depth - base, pull = py * 30 - sy;
          return [px * l.depth * 40, soft(pull * base, stageH * ARCH) + soft(pull * own, stageH * l.share)];
        }
        if (!l.section) return null;
        // At rest when its section is centred in the viewport
        const box = l.section.getBoundingClientRect();
        return [0, soft((box.top + box.height / 2 - mid) * l.depth, l.el.offsetHeight * l.share)];
      });
      layers.forEach((l, i) => {
        l.el.style.willChange = moves[i] ? 'transform' : '';
        if (moves[i]) l.el.style.transform = `translate3d(${moves[i][0].toFixed(2)}px, ${moves[i][1].toFixed(2)}px, 0)`;
      });
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };

    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; queue();
    }, { passive: true });
    reduce.addEventListener?.('change', queue);

    // A layer moves only while its section is in view
    if (hasIO) {
      const io = new IntersectionObserver(es => {
        es.forEach(e => layers.forEach(l => { if (l.section === e.target) l.live = e.isIntersecting; }));
        queue();
      });
      new Set(layers.map(l => l.section)).forEach(s => { if (s) io.observe(s); });
    }
    render();
  });

  // Sticky request bar: hidden (and out of the tab order) while the hero button or the request
  // section is on screen. Without IntersectionObserver it stays visible
  safely(() => {
    const bar = document.querySelector('.mbar');
    const spots = [document.querySelector('.hero .cta .btn'), document.getElementById('request')].filter(Boolean);
    if (!bar) return;
    if (!spots.length) bar.classList.add('ready'); // no request button of its own on this page: the bar always shows
    if (!spots.length || !hasIO) return;
    const header = document.querySelector('.nav');
    const top = header ? Math.round(header.offsetHeight) : 0; // behind the sticky header is not on screen
    const seen = new Set(spots.filter(el => {
      const r = el.getBoundingClientRect();
      return r.bottom > top && r.top < innerHeight;
    }));
    const update = () => { bar.hidden = seen.size > 0; };
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      update();
    }, { rootMargin: `-${top}px 0px 0px 0px` });
    spots.forEach(el => io.observe(el));
    update(); // measured above, so the bar does not wait for the observer's first callback
    bar.classList.add('ready'); // ends the hold in styles.css
  });

  // Prototype form: validates, sends nothing. Only on the request page
  const form = document.getElementById('req-form');
  if (!form) return;
  // Preselect the service from the Care page links; only a listed service counts
  const wanted = new URLSearchParams(location.search).get('service');
  if (['vet', 'groom'].includes(wanted)) form.querySelector('[name=service]').value = wanted;
  const status = form.querySelector('.status');
  const date = form.querySelector('[name=date]');
  const phone = form.querySelector('[name=phone]');
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  // Today in Davao City: Asia/Manila is UTC+8 all year
  const setMin = () => { date.min = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10); };
  setMin();
  form.addEventListener('submit', e => {
    e.preventDefault();
    status.textContent = '';
    setMin(); // the page may have been open past midnight
    form.querySelectorAll('[name=address], [name=phone]').forEach(i => { i.value = i.value.trim(); });
    // Any format passes; only a number that is too short is stopped. Set again on every submit
    const digits = phone.value.replace(/\D/g, '').length;
    phone.setCustomValidity(phone.value && digits < 10 ? 'Enter a mobile number with at least 10 digits.' : '');
    if (!form.checkValidity()) {
      // Jump first: Chrome closes the error message if the page is still scrolling smoothly
      form.querySelector(':invalid').scrollIntoView({ block: 'center', behavior: 'instant' });
      form.reportValidity();
      return;
    }
    status.textContent = 'Prototype only: request not sent. In the live site, your provider will confirm or suggest another time.';
    status.scrollIntoView({ block: 'nearest' }); // smooth or instant, as set in styles.css
  });
  // Off in the HTML: without this handler a submit would put the answers in the URL
  form.querySelector('[type=submit]').disabled = false;
})();
