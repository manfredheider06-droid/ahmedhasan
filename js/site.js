/* Ahmed Hasan: Grundfunktionen
   Uhr, Menü, Schnellsuche (Strg/⌘ + K), Kopieren, Kopfzeile, Fortschritt. */
(() => {
    const root = document.documentElement;
    root.classList.remove('no-js');
    root.classList.add('has-js');

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const topbar = $('.topbar');

    /* Uhrzeit in Gummersbach ------------------------------------------------ */
    const clocks = $$('[data-clock]');
    if (clocks.length) {
        const fmt = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
        const tick = () => {
            const now = fmt.format(new Date());
            clocks.forEach((el) => { if (el.textContent !== now) el.textContent = now; });
        };
        tick();
        setInterval(tick, 10000);
    }
    $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

    /* Ansage für Screenreader und kurze Einblendung ----------------------- */
    const live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('role', 'status');
    const toastEl = document.createElement('p');
    toastEl.className = 'toast';
    toastEl.setAttribute('aria-hidden', 'true');
    document.body.append(live, toastEl);
    let toastTimer;
    const announce = (message, showToast) => {
        live.textContent = '';
        window.setTimeout(() => { live.textContent = message; }, 40);
        if (!showToast) return;
        toastEl.textContent = message;
        toastEl.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 2400);
    };

    /* In die Zwischenablage ------------------------------------------------ */
    const copyText = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
            document.body.append(area);
            area.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            area.remove();
            return ok;
        }
    };

    $$('[data-copy]').forEach((btn) => {
        const label = btn.textContent;
        let timer;
        btn.addEventListener('click', async () => {
            btn.style.minWidth = `${btn.offsetWidth}px`;
            const ok = await copyText(btn.dataset.copy);
            btn.textContent = ok ? 'Kopiert' : 'Hat nicht geklappt';
            btn.dataset.state = ok ? 'copied' : 'error';
            announce(ok ? 'E-Mail-Adresse kopiert' : 'Kopieren hat nicht geklappt. Bitte die Adresse markieren.', false);
            clearTimeout(timer);
            timer = window.setTimeout(() => {
                btn.textContent = label;
                delete btn.dataset.state;
            }, 2500);
        });
    });

    /* Scrollen zu Abschnitten -------------------------------------------- */
    const scrollToEl = (el) => {
        const lenis = window.siteLenis;
        if (el.id === 'top') {
            if (lenis) lenis.scrollTo(0, { duration: 1.2 });
            else window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
            return;
        }
        /* Lenis und der Browser halten beide den scroll-padding-top aus dem CSS ein */
        if (lenis) lenis.scrollTo(el, { duration: 1.2 });
        else el.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    };

    /* Vollbild-Menü -------------------------------------------------------- */
    const menu = $('#menu');
    const menuBtn = $('.menu-btn[aria-controls="menu"]');
    const menuLabel = menuBtn ? $('.menu-btn-label', menuBtn) : null;
    const outside = [$('#main'), $('.footer')].filter(Boolean);
    const isMenuOpen = () => root.classList.contains('menu-open');

    const setMenu = (open) => {
        if (!menu || !menuBtn || open === isMenuOpen()) return;
        root.classList.toggle('menu-open', open);
        menu.hidden = false;
        menu.inert = !open;
        outside.forEach((el) => { el.inert = open; });
        menuBtn.setAttribute('aria-expanded', String(open));
        if (menuLabel) menuLabel.textContent = open ? 'Schließen' : 'Menü';
        const lenis = window.siteLenis;
        if (lenis) { if (open) lenis.stop(); else lenis.start(); }
        if (open) {
            const first = $('nav a', menu);
            window.setTimeout(() => first && first.focus({ preventScroll: true }), 80);
        } else if (menu.contains(document.activeElement)) {
            menuBtn.focus({ preventScroll: true });
        }
    };

    if (menu && menuBtn) {
        menu.inert = true;
        menuBtn.addEventListener('click', () => setMenu(!isMenuOpen()));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isMenuOpen()) setMenu(false); });
    }

    /* Ankerlinks: weich scrollen, Menü vorher schließen ------------------ */
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        const hash = link.getAttribute('href');
        const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
        if (!target) return;
        e.preventDefault();
        const wasOpen = isMenuOpen();
        setMenu(false);
        window.setTimeout(() => {
            scrollToEl(target);
            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
            history.replaceState(null, '', hash === '#top' ? window.location.pathname : hash);
        }, wasOpen ? 300 : 0);
    });

    /* Schnellsuche --------------------------------------------------------- */
    const palette = $('#palette');
    if (palette && typeof palette.showModal === 'function') {
        const input = $('.palette-input', palette);
        const items = $$('.palette-item', palette);
        const empty = $('.palette-empty', palette);
        let visible = items;
        let active = 0;

        const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
        if (/mac|iphone|ipad/i.test(platform)) $$('[data-kbd]').forEach((k) => { k.textContent = '⌘ K'; });

        const norm = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const haystacks = new Map(items.map((it) => [it, norm(`${it.textContent} ${it.dataset.keywords || ''}`)]));

        const setActive = (index, reveal) => {
            items.forEach((it) => it.setAttribute('aria-selected', 'false'));
            if (!visible.length) { input.removeAttribute('aria-activedescendant'); return; }
            active = (index + visible.length) % visible.length;
            const item = visible[active];
            item.setAttribute('aria-selected', 'true');
            input.setAttribute('aria-activedescendant', item.id);
            if (reveal) item.scrollIntoView({ block: 'nearest' });
        };

        const filter = () => {
            const terms = norm(input.value.trim()).split(/\s+/).filter(Boolean);
            visible = items.filter((it) => {
                const hit = terms.every((t) => haystacks.get(it).includes(t));
                it.hidden = !hit;
                return hit;
            });
            empty.hidden = visible.length > 0;
            setActive(0, true);
        };

        const open = () => {
            if (palette.open) return;
            setMenu(false);
            input.value = '';
            filter();
            palette.showModal();
            input.focus();
            if (window.siteLenis) window.siteLenis.stop();
        };
        const close = () => {
            if (palette.open) palette.close();
            if (window.siteLenis) window.siteLenis.start();
        };
        palette.addEventListener('close', () => { if (window.siteLenis) window.siteLenis.start(); });
        palette.addEventListener('click', (e) => { if (e.target === palette) close(); });

        const run = async (item) => {
            if (!item) return;
            const action = item.dataset.action;
            close();
            if (action === 'copy') {
                const ok = await copyText(item.dataset.value || '');
                announce(ok ? 'E-Mail-Adresse kopiert' : 'Kopieren hat nicht geklappt', true);
                return;
            }
            if (action.startsWith('#')) {
                const target = document.getElementById(action.slice(1));
                if (target) window.setTimeout(() => scrollToEl(target), 60);
                return;
            }
            window.location.href = action;
        };

        input.addEventListener('input', filter);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1, true); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1, true); }
            else if (e.key === 'Enter') { e.preventDefault(); run(visible[active]); }
        });
        items.forEach((item) => {
            item.addEventListener('click', () => run(item));
            item.addEventListener('pointermove', () => {
                const index = visible.indexOf(item);
                if (index !== -1 && index !== active) setActive(index, false);
            });
        });

        $$('[data-palette-open]').forEach((btn) => btn.addEventListener('click', open));
        document.addEventListener('keydown', (e) => {
            const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
            if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (palette.open) close(); else open();
            } else if (e.key === '/' && !palette.open && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                open();
            }
        });
    }

    /* Kopfzeile passt sich dem Abschnitt darunter an, Fortschrittsbalken --- */
    const bar = $('.progress span');
    const themed = $$('[data-theme]');
    let queued = false;
    const update = () => {
        queued = false;
        const y = window.scrollY;
        const max = root.scrollHeight - window.innerHeight;
        if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0})`;
        if (!topbar) return;
        topbar.classList.toggle('is-scrolled', y > 8);
        if (!themed.length) return;
        const probe = topbar.offsetHeight / 2;
        let theme = 'light';
        themed.forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.top <= probe && r.bottom > probe) theme = el.dataset.theme;
        });
        topbar.classList.toggle('is-dark', theme === 'dark');
        topbar.classList.toggle('is-signal', theme === 'signal');
    };
    const queue = () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
})();
