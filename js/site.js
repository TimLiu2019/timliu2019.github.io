// Photos: grow on hover, drag with the mouse and spring back, click to enlarge.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photos = [...document.querySelectorAll('main figure img')];

  // ---- Full-size view ----
  const box = document.createElement('dialog');
  box.className = 'viewer';
  box.innerHTML = '<button type="button" aria-label="Close">Close</button><img alt=""><p></p>';
  document.body.append(box);
  const big = box.querySelector('img');
  const note = box.querySelector('p');
  box.addEventListener('click', () => box.close());

  function enlarge(img) {
    const caption = img.closest('figure').querySelector('figcaption');
    big.src = img.src;
    big.alt = img.alt;
    note.textContent = caption ? caption.textContent : '';
    box.showModal();
  }

  // ---- Drag and spring back ----
  const STIFFNESS = 0.09;  // higher = snaps back faster
  const FRICTION = 0.86;   // closer to 1 = bounces longer

  photos.forEach(img => {
    const card = img.closest('figure');   // the photo and its caption move together
    img.draggable = false;
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge photo: ' + img.alt);
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enlarge(img); }
    });

    let x = 0, y = 0, vx = 0, vy = 0, startX = 0, startY = 0, frame = 0;
    let down = false, moved = false;

    const draw = () => {
      card.style.setProperty('--x', x + 'px');
      card.style.setProperty('--y', y + 'px');
      card.style.setProperty('--turn', Math.max(-6, Math.min(6, vx * 0.25)) + 'deg');
    };

    function springHome() {
      vx = (vx - x * STIFFNESS) * FRICTION;
      vy = (vy - y * STIFFNESS) * FRICTION;
      x += vx; y += vy;
      if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < 0.4) {
        x = y = vx = vy = 0; draw();
        card.classList.remove('held');
        return;
      }
      draw();
      frame = requestAnimationFrame(springHome);
    }

    img.addEventListener('pointerdown', e => {
      moved = false;
      if (e.pointerType === 'touch' || e.button !== 0) return;  // touch still scrolls the page
      cancelAnimationFrame(frame);
      down = true;
      startX = e.clientX - x; startY = e.clientY - y;
      img.setPointerCapture(e.pointerId);
    });
    img.addEventListener('pointermove', e => {
      if (!down) return;
      const nx = e.clientX - startX, ny = e.clientY - startY;
      if (!moved && Math.hypot(nx - x, ny - y) < 5) return;
      moved = true;
      card.classList.add('held');
      vx = nx - x; vy = ny - y; x = nx; y = ny;
      draw();
    });
    const release = () => {
      if (!down) return;
      down = false;
      if (calm) { x = y = vx = vy = 0; draw(); card.classList.remove('held'); }
      else if (x || y) springHome();
    };
    img.addEventListener('pointerup', release);
    img.addEventListener('pointercancel', release);
    img.addEventListener('click', () => { if (!moved) enlarge(img); });
  });

  // ---- Photos fade in as you scroll to them ----
  if (!calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(items => items.forEach(i => {
      if (i.isIntersecting) { i.target.classList.remove('waiting'); seen.unobserve(i.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('main figure').forEach(f => {
      if (f.getBoundingClientRect().top > innerHeight) { f.classList.add('waiting'); seen.observe(f); }
    });
  }

  // ---- Random background shapes (different every visit) ----
  const PAGE_SHAPES = 70;   // more = busier
  const HEADER_SHAPES = 12;
  const kinds = [
    '<circle cx="50" cy="50" r="48" fill="F"/>',
    '<circle cx="50" cy="50" r="40" fill="none" stroke="F" stroke-width="15"/>',
    '<path d="M50 6 96 90H4Z" fill="F"/>',
    '<rect x="8" y="8" width="84" height="84" rx="16" fill="F"/>',
    '<path d="M36 4h28v32h32v28H64v32H36V64H4V36h32Z" fill="F"/>',
    '<path d="M50 2 92 26v48L50 98 8 74V26Z" fill="F"/>',
    '<path d="M2 60a48 48 0 0 1 96 0Z" fill="F"/>',
    '<path d="M4 50q12-34 24 0t24 0 24 0 24 0" fill="none" stroke="F" stroke-width="11" stroke-linecap="round"/>'
  ];
  const blues = [['#8fc0ff', '#4f8dfb'], ['#9fe3fb', '#4aaef0'], ['#b9d3ff', '#7fa6f7'], ['#7fd0f5', '#5b83f2']];
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);
  const near = 'IntersectionObserver' in window && new IntersectionObserver(items =>
    items.forEach(i => i.target.classList.toggle('near', i.isIntersecting)));
  let id = 0;

  function scatter(parent, count, strength) {
    const layer = document.createElement('div');
    layer.className = 'shapes';
    layer.setAttribute('aria-hidden', 'true');
    for (let n = 0; n < count; n++) {
      const [light, dark] = pick(blues), g = 'g' + id++, turn = between(-60, 60);
      const size = between(36, 170);
      const edge = Math.random();   // most sit near the left and right edges
      const side = edge < .85;
      const left = edge < .43 ? between(-5, 3) : side ? between(90, 99) : between(10, 85);
      // fainter behind text, and on narrow screens where the text fills the page
      const see = between(.5, 1) * (side && innerWidth > 1000 ? strength : Math.min(strength, .25));
      layer.insertAdjacentHTML('beforeend',
        `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="left:${left}%;top:${(n + Math.random()) / count * 100}%;opacity:${see};--from:${turn}deg;--to:${turn + between(-50, 50)}deg;--time:${between(6, 14)}s">
          <linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
          ${pick(kinds).replace('F', `url(#${g})`)}</svg>`);
    }
    parent.prepend(layer);
    if (near) layer.querySelectorAll('svg').forEach(s => near.observe(s));
  }
  scatter(document.body, PAGE_SHAPES, .7);
  scatter(document.querySelector('header'), HEADER_SHAPES, .32);
})();
