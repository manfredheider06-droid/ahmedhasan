/* Ahmed Hasan: Startseite
   Porträt, Zählwerk, Laufband überall. Weiches Scrollen und Scroll-Effekte
   nur am Desktop mit Maus. Auf dem Handy bleibt die Seite ruhig und fest. */
(() => {
    const root = document.documentElement;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const { gsap, ScrollTrigger, Lenis } = window;
    const hasGsap = Boolean(gsap && ScrollTrigger);

    /* Porträt: Farbfoto unter dem Raster freilegen ------------------------ */
    const portrait = $('[data-reveal-photo]');
    if (portrait) {
        let lastPointer = 'mouse';
        const setSpot = (e) => {
            const r = portrait.getBoundingClientRect();
            if (!r.width || e.clientX === undefined) return;
            portrait.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
            portrait.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
        };
        portrait.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
        portrait.addEventListener('pointerenter', (e) => {
            if (e.pointerType !== 'mouse') return;
            setSpot(e);
            portrait.classList.add('is-revealed');
        });
        portrait.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setSpot(e); });
        portrait.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') portrait.classList.remove('is-revealed'); });
        portrait.addEventListener('click', (e) => {
            if (lastPointer === 'mouse') return;
            setSpot(e);
            portrait.classList.toggle('is-revealed');
        });
    }

    /* Zählwerk: Ziffern rollen ein, sobald die Zahlen sichtbar werden ----- */
    const odometers = $$('.odometer');
    if (odometers.length) {
        const rows = '01234567890123456789'.split('').map((d) => `<span>${d}</span>`).join('');
        odometers.forEach((odo) => {
            const value = (odo.dataset.value || odo.textContent).trim();
            const digits = [...value].map((d, i) => `<span class="odo-digit"><span class="odo-col" style="--n:${Number(d) + 10};--d:${i}">${rows}</span></span>`).join('');
            odo.innerHTML = `<span class="visually-hidden">${value}</span><span aria-hidden="true" style="display:inline-flex">${digits}</span>`;
        });
        const start = (el) => el.classList.add('is-counted');
        if ('IntersectionObserver' in window && !reduced) {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    start(entry.target);
                    io.unobserve(entry.target);
                });
            }, { threshold: 0.6 });
            odometers.forEach((odo) => io.observe(odo));
        } else {
            odometers.forEach(start);
        }
    }

    /* Laufband: läuft immer, beim Scrollen schneller und in Scrollrichtung - */
    const marquee = $('.marquee');
    const marqueeTrack = marquee ? $('.marquee-track', marquee) : null;
    if (marquee && marqueeTrack && !reduced) {
        marquee.classList.add('is-driven');
        let half = 0;
        let x = 0;
        let boost = 0;
        let dir = -1;
        let lastY = window.scrollY;
        let lastT = 0;
        let frame = 0;
        let running = false;
        const measure = () => { half = marqueeTrack.scrollWidth / 2; };
        window.addEventListener('scroll', () => {
            const y = window.scrollY;
            const dy = y - lastY;
            lastY = y;
            if (!dy) return;
            dir = dy > 0 ? -1 : 1;
            boost = Math.min(boost + Math.abs(dy) * 0.06, 7);
        }, { passive: true });
        window.addEventListener('resize', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        const loop = (t) => {
            const dt = lastT ? Math.min((t - lastT) / 1000, 0.05) : 0;
            lastT = t;
            if (!half) measure();
            x += dir * 48 * (1 + boost) * dt;
            boost *= Math.pow(0.04, dt);
            if (half) {
                if (x <= -half) x += half;
                if (x > 0) x -= half;
            }
            marqueeTrack.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
            frame = window.requestAnimationFrame(loop);
        };
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !running) {
                running = true;
                lastT = 0;
                frame = window.requestAnimationFrame(loop);
            } else if (!entry.isIntersecting && running) {
                running = false;
                window.cancelAnimationFrame(frame);
            }
        });
        io.observe(marquee);
    }

    if (reduced || !hasGsap) return;

    /* Ab hier nur Desktop mit Maus ------------------------------------------ */
    gsap.registerPlugin(ScrollTrigger);

    let lenis = null;
    if (finePointer && Lenis) {
        lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, autoRaf: false, anchors: false });
        window.siteLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    const topbarHeight = () => {
        const bar = $('.topbar');
        return bar ? bar.offsetHeight : 64;
    };

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1001px) and (pointer: fine)', () => {
        root.classList.add('motion');

        /* Name zieht sich beim Runterscrollen zusammen, Porträt steigt */
        gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
            .to('.hero-line[data-line="1"] .stretch', { fontStretch: '70%', xPercent: 4, ease: 'none' }, 0)
            .to('.hero-line[data-line="2"] .stretch', { fontStretch: '70%', xPercent: -4, ease: 'none' }, 0)
            .to('.hero-portrait', { yPercent: -26, rotate: -3, ease: 'none' }, 0);

        /* Über mich: Text füllt sich Wort für Wort */
        const about = $('[data-words]');
        const aboutOriginal = about ? about.innerHTML : '';
        if (about) {
            const text = about.textContent.trim();
            const spoken = document.createElement('span');
            spoken.className = 'visually-hidden';
            spoken.textContent = text;
            const shown = document.createElement('span');
            shown.setAttribute('aria-hidden', 'true');
            text.split(/\s+/).forEach((word, i) => {
                if (i) shown.append(' ');
                const w = document.createElement('span');
                w.className = 'w';
                w.textContent = word;
                shown.append(w);
            });
            about.replaceChildren(spoken, shown);
            gsap.to($$('.w', about), { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: about, start: 'top 80%', end: 'bottom 50%', scrub: true } });
        }

        /* Leistungen: Karten laufen seitwärts, solange der Abschnitt steht */
        const services = $('.services');
        const pin = $('.services-pin');
        const track = $('.services-track');
        if (services && pin && track) {
            services.classList.add('is-horizontal');
            const distance = () => Math.max(0, track.scrollWidth - pin.clientWidth);
            gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                scrollTrigger: { trigger: pin, start: () => `top ${topbarHeight()}px`, end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
            });
        }

        /* Erfahrung: die untere Karte schiebt die obere nach hinten */
        const cards = $$('.card');
        cards.forEach((card, i) => {
            const next = cards[i + 1];
            if (!next) return;
            gsap.fromTo(card, { scale: 1, filter: 'brightness(1)' }, { scale: 0.93, filter: 'brightness(0.6)', ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true } });
        });

        /* Kontakt: Zeilen fahren gegeneinander ein */
        $$('.contact-line > span').forEach((line, i) => {
            gsap.fromTo(line, { xPercent: i % 2 ? 22 : -22 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.contact-title', start: 'top bottom', end: 'center 55%', scrub: true } });
        });

        /* Footer: Name staucht sich am Ende zusammen */
        gsap.fromTo('.footer-big', { fontStretch: '125%', xPercent: -6 }, { fontStretch: '62%', xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

        return () => {
            root.classList.remove('motion');
            if (services) services.classList.remove('is-horizontal');
            if (about) about.innerHTML = aboutOriginal;
        };
    });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
})();
