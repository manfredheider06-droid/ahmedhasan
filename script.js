/* Ahmed Hasan — Portfolio 2026 */
(() => {
    const root = document.documentElement;
    root.classList.remove('no-js');

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = !!(window.gsap && window.ScrollTrigger);

    /* Uhr: Ortszeit Gummersbach ------------------------------------------------ */
    const clock = $('#clock');
    if (clock) {
        const fmt = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const tick = () => { clock.textContent = fmt.format(new Date()); };
        tick();
        setInterval(tick, 1000);
    }
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    /* Weiches Scrollen ------------------------------------------------------- */
    let lenis = null;
    if (!reduced && window.Lenis) {
        lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 0.9, autoRaf: !hasGsap });
    }
    const scrollToTarget = (target) => {
        if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    };

    /* Menü -------------------------------------------------------------------- */
    const menu = $('#menu');
    const menuBtn = $('.menu-btn');
    const setMenu = (open) => {
        document.body.classList.toggle('menu-open', open);
        if (menu) {
            if (open) menu.hidden = false;
            menu.setAttribute('aria-hidden', String(!open));
        }
        if (menuBtn) {
            menuBtn.setAttribute('aria-expanded', String(open));
            $('.menu-btn-label', menuBtn).textContent = open ? 'Schließen' : 'Menü';
        }
        if (lenis) open ? lenis.stop() : lenis.start();
    };
    if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

    /* Ankerlinks ---------------------------------------------------------------- */
    $$('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', (e) => {
            const id = link.getAttribute('href');
            const target = id === '#' ? null : $(id);
            if (!target) return;
            e.preventDefault();
            const wasOpen = document.body.classList.contains('menu-open');
            setMenu(false);
            setTimeout(() => scrollToTarget(target), wasOpen ? 350 : 0);
        });
    });

    /* Porträt: Farbfoto unter dem Raster freilegen ------------------------------ */
    const portrait = $('[data-reveal-photo]');
    if (portrait) {
        const move = (e) => {
            const r = portrait.getBoundingClientRect();
            portrait.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
            portrait.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
        };
        portrait.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { move(e); portrait.classList.add('is-revealed'); } });
        portrait.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); });
        portrait.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') portrait.classList.remove('is-revealed'); });
        portrait.addEventListener('click', (e) => { move(e); portrait.classList.toggle('is-revealed'); });
    }

    /* Name passgenau auf Breite setzen --------------------------------------- */
    const stretchEls = $$('.hero .stretch');
    const fitTitle = () => {
        if (!stretchEls.length) return;
        const box = $('.hero-title');
        const available = box.clientWidth;
        stretchEls.forEach((el) => { el.style.setProperty('--fit', '100px'); el.style.fontStretch = '125%'; });
        const widest = Math.max(...stretchEls.map((el) => el.getBoundingClientRect().width));
        const size = Math.floor((available / widest) * 100 * 0.995);
        stretchEls.forEach((el) => { el.style.setProperty('--fit', `${size}px`); el.style.fontStretch = ''; });
    };
    fitTitle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitTitle(); if (hasGsap) window.ScrollTrigger.refresh(); });
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(fitTitle, 150); });

    /* Ohne GSAP oder mit reduzierter Bewegung: hier aufhören -------------------- */
    if (!hasGsap || reduced) return;

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('js');

    if (lenis) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    /* Fortschritt und Kopfzeile ------------------------------------------------ */
    const topbar = $('.topbar');
    const bar = $('.progress span');
    ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
            if (bar) bar.style.transform = `scaleX(${self.progress})`;
            if (!topbar || document.body.classList.contains('menu-open')) return;
            const y = self.scroll();
            topbar.classList.toggle('is-hidden', self.direction === 1 && y > window.innerHeight * 0.6);
        }
    });
    $$('.services, .contact, .footer').forEach((section) => {
        ScrollTrigger.create({ trigger: section, start: 'top 32px', end: 'bottom 32px', toggleClass: { targets: topbar, className: 'is-dark' } });
    });

    /* Einstieg: Name zieht sich zusammen, Porträt steigt -------------------- */
    const intro = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.4 } });
    intro.from('.hero-line .stretch', { yPercent: 105, stagger: 0.12 })
        .from('.hero-portrait', { clipPath: 'inset(100% 0 0 0)', duration: 1.2 }, 0.35)
        .from('.hero-meta > *, .hero-foot > *', { opacity: 0, y: 14, stagger: 0.05, duration: 0.9 }, 0.5);

    const mm = gsap.matchMedia();

    mm.add('(min-width: 761px)', () => {
        gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
            .to('.hero-line[data-line="1"] .stretch', { fontStretch: '70%', xPercent: 4, ease: 'none' }, 0)
            .to('.hero-line[data-line="2"] .stretch', { fontStretch: '70%', xPercent: -4, ease: 'none' }, 0)
            .to('.hero-portrait', { yPercent: -28, rotate: -3, ease: 'none' }, 0);

        /* Leistungen horizontal */
        const track = $('.services-track');
        const pin = $('.services-pin');
        if (track && pin) {
            const distance = () => track.scrollWidth - window.innerWidth;
            gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                scrollTrigger: { trigger: pin, start: `top ${getComputedStyle(root).getPropertyValue('--top').trim() || '64px'}`, end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
            });
        }
    });

    mm.add('(max-width: 760px)', () => {
        gsap.to('.hero-portrait', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });

    /* Manifest: Wort für Wort ausfüllen ------------------------------------- */
    const manifest = $('[data-words]');
    if (manifest) {
        manifest.innerHTML = manifest.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
        gsap.to($$('.w', manifest), {
            opacity: 1,
            stagger: 0.1,
            ease: 'none',
            scrollTrigger: { trigger: manifest, start: 'top 80%', end: 'bottom 45%', scrub: true }
        });
    }

    /* Überschriften: von unten freilegen ------------------------------------ */
    $$('.section-title, .label').forEach((el) => {
        gsap.from(el, { clipPath: 'inset(0 0 100% 0)', y: 30, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    /* Zahlen: Zählwerk -------------------------------------------------------- */
    $$('.odometer').forEach((odo) => {
        const value = odo.dataset.value;
        odo.setAttribute('aria-label', value);
        odo.innerHTML = value.split('').map(() => `<span class="odo-digit" aria-hidden="true"><span class="odo-col">${'0123456789'.split('').map((d) => `<span>${d}</span>`).join('')}</span></span>`).join('');
        const cols = $$('.odo-col', odo);
        gsap.fromTo(cols, { yPercent: 0 }, {
            yPercent: (i) => -Number(value[i]) * 10,
            duration: 1.8,
            ease: 'expo.out',
            stagger: 0.12,
            scrollTrigger: { trigger: odo, start: 'top 85%' }
        });
    });

    /* Laufband reagiert auf Scroll-Tempo ---------------------------------------- */
    const marquee = $('.marquee-track');
    if (marquee) {
        let x = 0;
        let speed = 1;
        let dir = -1;
        ScrollTrigger.create({
            trigger: '.marquee',
            start: 'top bottom',
            end: 'bottom top',
            onUpdate: (self) => {
                dir = self.direction === 1 ? -1 : 1;
                speed = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 8);
            }
        });
        gsap.ticker.add(() => {
            const half = marquee.scrollWidth / 2;
            x += dir * speed * 0.8;
            speed += (1 - speed) * 0.05;
            if (x <= -half) x += half;
            if (x > 0) x -= half;
            marquee.style.transform = `translate3d(${x}px,0,0)`;
        });
    }

    /* Praxis: Karten stapeln sich ------------------------------------------- */
    const cards = $$('.card');
    cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        gsap.to(card, {
            scale: 0.92,
            filter: 'brightness(0.55)',
            ease: 'none',
            scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true }
        });
    });

    /* Stationen ------------------------------------------------------------- */
    $$('.station').forEach((row) => {
        gsap.from(row, { opacity: 0, x: 40, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 90%' } });
    });

    /* Kontakt: Zeilen fahren gegeneinander ein ------------------------------- */
    $$('.contact-line').forEach((line, i) => {
        line.innerHTML = `<span>${line.innerHTML}</span>`;
        gsap.fromTo(line.firstElementChild, { xPercent: i % 2 ? 30 : -30 }, {
            xPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: '.contact-title', start: 'top bottom', end: 'center 55%', scrub: true }
        });
    });

    /* Footer: Name dehnt sich am Ende -------------------------------------- */
    gsap.fromTo('.footer-big', { fontStretch: '125%', xPercent: -6 }, { fontStretch: '62%', xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
})();
