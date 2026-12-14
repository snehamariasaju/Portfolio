/*
 * ScrollStack for the Experience section.
 * Vanilla-JS port of the React Bits <ScrollStack /> component (window-scroll mode),
 * so it works with the pre-built React bundle in js/app.js without touching it.
 * Edit OPTIONS below; names and meanings match the component's props.
 */
(() => {
  const OPTIONS = {
    itemDistance: 100,     // gap between cards before they stack, px
    itemStackDistance: 24, // how far each card rests below the previous one, px
    stackPosition: 120,    // where the stack pins from the top of the viewport (px or '15%')
    itemScale: 0.05,       // shrink per card stacked on top
    baseScale: 0.8,        // smallest a buried card can shrink to
    dimAmount: 0.2,        // darkening per card stacked on top (0 to 1)
    blurAmount: 0,         // blur per card stacked on top, px
    tiltAmount: 0,         // 3D lean-back of buried cards, degrees
    rotationAmount: 0,     // alternating left/right turn of buried cards, degrees
    holdDistance: 120,     // how long the finished stack stays pinned, px of scrolling
    smoothScroll: false,   // eased mouse-wheel scrolling (affects the whole page, so off by default)
    snap: false,           // glide the nearest card onto the stack when scrolling stops
    onStackComplete: null  // called when the last card lands on the stack
  };

  const resolveOffset = (value, size) => {
    if (typeof value === 'number') return value;
    const text = String(value).trim();
    if (text.endsWith('%')) return (parseFloat(text) / 100) * size;
    return parseFloat(text) || 0;
  };

  const scrollsInside = (node, stop, delta) => {
    for (let el = node; el && el !== stop; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight + 1) continue;
      const overflow = getComputedStyle(el).overflowY;
      if (overflow !== 'auto' && overflow !== 'scroll') continue;
      if (delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    return false;
  };

  function scrollStack(root, cards, settings) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const cache = new Map();
    const n = cards.length;
    let frame = 0, glide = 0, rest = 0;
    let complete = false, gliding = false, pressed = false;
    let current = 0, goal = 0, written = 0, last = 0;
    let points = [], reach = 0;

    // Zero-height marker: a stable (non-sticky) reference for where the first card sits in the flow.
    const anchor = document.createElement('div');
    anchor.className = 'scroll-stack__anchor';
    anchor.setAttribute('aria-hidden', 'true');
    cards[0].before(anchor);
    // Spacer after the last card: how long the finished stack stays pinned before scrolling away.
    const end = document.createElement('div');
    end.className = 'scroll-stack__end';
    end.setAttribute('aria-hidden', 'true');
    cards[n - 1].after(end);
    root.classList.add('scroll-stack');

    cards.forEach(card => {
      card.classList.add('scroll-stack-card');
      const shade = document.createElement('span');
      shade.className = 'scroll-stack-card__shade';
      shade.setAttribute('aria-hidden', 'true');
      card.appendChild(shade);
    });

    const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
    const writeScroll = value => {
      written = value;
      scrollTo({ top: value, behavior: 'instant' });
    };
    const write = (key, value, apply) => {
      if (cache.get(key) === value) return;
      cache.set(key, value);
      apply(value);
    };

    // Sticky positions + margins. The bottom margins keep every card pinned until the last one lands.
    const layout = stackTop => {
      const { itemStackDistance: off, itemDistance, holdDistance } = settings;
      write('end', `${holdDistance}px`, v => { end.style.height = v; });
      cards.forEach((card, i) => {
        const gap = i === 0 ? 0 : itemDistance - (n - i) * off;
        const bottom = (n - 1 - i) * off;
        write('top' + i, `${stackTop + i * off}px`, v => { card.style.top = v; });
        write('z' + i, String(i + 1), v => { card.style.zIndex = v; });
        write('mt' + i, `${gap}px`, v => { card.style.marginTop = v; });
        write('mb' + i, `${bottom}px`, v => { card.style.marginBottom = v; });
      });
    };

    const update = () => {
      frame = 0;
      const viewHeight = innerHeight;
      const stackTop = resolveOffset(settings.stackPosition, viewHeight);
      const off = settings.itemStackDistance;
      layout(stackTop);

      const heights = cards.map(c => c.offsetHeight);
      const tops = cards.map(c => c.getBoundingClientRect().top);

      // Scroll positions where each card lands on the stack (used by snap).
      let flow = anchor.getBoundingClientRect().top + scrollY;
      points = heights.map((h, i) => {
        const point = flow - stackTop - i * off;
        flow += h + settings.itemDistance;
        return point;
      });
      reach = Math.max(40, (heights[0] + settings.itemDistance - off) / 2);

      // How far each later card has slid over the ones before it (0 to 1 per card).
      const depths = cards.map(() => 0);
      let lastCover = 0;
      for (let j = 1; j < n; j++) {
        const pinBefore = stackTop + (j - 1) * off;
        const start = pinBefore + heights[j - 1];
        const span = Math.max(1, start - pinBefore - off);
        const cover = Math.min(1, Math.max(0, (start - tops[j]) / span));
        for (let i = 0; i < j; i++) depths[i] += cover;
        lastCover = cover;
      }

      const dimStep = Math.min(Math.max(settings.dimAmount, 0), 1);
      cards.forEach((card, i) => {
        const depth = depths[i];
        const lean = Math.min(depth, 1);
        const scale = Math.max(Math.min(settings.baseScale, 1), 1 - depth * settings.itemScale);
        const tilt = -lean * settings.tiltAmount;
        const turn = lean * settings.rotationAmount * (i % 2 ? -1 : 1);
        const blur = depth * settings.blurAmount;
        const dim = 1 - Math.pow(1 - dimStep, depth);
        const transform = depth < 0.0005
          ? ''
          : `perspective(1200px) rotateX(${tilt.toFixed(2)}deg) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        write('transform' + i, transform, v => { card.style.transform = v; });
        write('filter' + i, blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : '', v => { card.style.filter = v; });
        write('dim' + i, dim.toFixed(3), v => { card.style.setProperty('--scroll-stack-dim', v); });
      });

      const done = n > 1 && lastCover >= 0.999;
      if (done !== complete) {
        complete = done;
        if (done) {
          settings.onStackComplete?.();
          root.dispatchEvent(new CustomEvent('scrollstack:complete'));
        }
      }
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    // ---- optional smooth wheel scrolling + snap ----
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.abs(scrollY - written) > 2) { gliding = false; glide = 0; settleSoon(); return; }
      current += (goal - current) * (1 - Math.pow(0.9, dt * 60));
      if (Math.abs(goal - current) < 0.5) current = goal;
      writeScroll(current);
      if (current === goal) { gliding = false; glide = 0; settleSoon(); return; }
      glide = requestAnimationFrame(step);
    };

    const glideTo = value => {
      goal = Math.min(Math.max(value, 0), maxScroll());
      if (motion.matches) { writeScroll(goal); return; }
      if (gliding) return;
      gliding = true;
      current = scrollY;
      written = current;
      last = performance.now();
      glide = requestAnimationFrame(step);
    };

    const settle = () => {
      rest = 0;
      if (!settings.snap || gliding || pressed || !points.length) return;
      const now = scrollY;
      const nearest = points.reduce((b, p) => (Math.abs(p - now) < Math.abs(b - now) ? p : b));
      const gap = Math.abs(nearest - now);
      if (gap > 1 && gap < reach) glideTo(nearest);
    };

    const settleSoon = () => {
      clearTimeout(rest);
      if (settings.snap) rest = setTimeout(settle, 140);
    };

    const onScroll = () => { schedule(); if (!gliding) settleSoon(); };

    const onWheel = event => {
      if (!settings.smoothScroll || motion.matches || event.defaultPrevented || event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      if (!delta || scrollsInside(event.target, document.body, delta)) return;
      const base = gliding ? goal : scrollY;
      if ((delta < 0 && base <= 0) || (delta > 0 && base >= maxScroll() - 0.5)) return;
      event.preventDefault();
      clearTimeout(rest);
      glideTo(base + delta);
    };

    const onPress = () => { pressed = true; clearTimeout(rest); };
    const onRelease = () => { if (!pressed) return; pressed = false; settleSoon(); };

    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    cards.forEach(c => observer.observe(c));
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('wheel', onWheel, { passive: false });
    addEventListener('pointerdown', onPress, { passive: true });
    addEventListener('pointerup', onRelease, { passive: true });
    addEventListener('pointercancel', onRelease, { passive: true });
    addEventListener('resize', schedule);
    update();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      clearTimeout(rest);
      observer.disconnect();
      removeEventListener('scroll', onScroll);
      removeEventListener('wheel', onWheel);
      removeEventListener('pointerdown', onPress);
      removeEventListener('pointerup', onRelease);
      removeEventListener('pointercancel', onRelease);
      removeEventListener('resize', schedule);
    };
  }

  const start = () => {
    const root = document.querySelector('#experience');
    const cards = root ? [...root.querySelectorAll(':scope > .job')] : [];
    if (!cards.length) return requestAnimationFrame(start);
    if (root.classList.contains('scroll-stack')) return;
    scrollStack(root, cards, OPTIONS);
  };
  start();
})();
