document.documentElement.classList.remove('no-js');

const header = document.querySelector('.site-header');
const cursorGlow = document.querySelector('.cursor-glow');
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header beim Scrollen
const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobiles Menü
const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    if (!menuToggle) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
};
if (menuToggle) {
    menuToggle.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });
}
if (nav) nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));

// Einblende-Animationen
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            currentObserver.unobserve(entry.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach((element) => observer.observe(element));
} else {
    revealItems.forEach((element) => element.classList.add('is-visible'));
}

// Zähler
const numbersSection = document.querySelector('.numbers-section');
if (numbersSection && 'IntersectionObserver' in window && !reducedMotion) {
    const counters = numbersSection.querySelectorAll('.counter');
    counters.forEach((counter) => { counter.textContent = '0'; });
    const counterObserver = new IntersectionObserver((entries, currentObserver) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        currentObserver.disconnect();
        counters.forEach((counter) => {
            const target = Number(counter.dataset.target);
            const duration = 1400;
            const start = performance.now();
            const update = (now) => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                counter.textContent = Math.round(eased * target);
                if (progress < 1) requestAnimationFrame(update);
            };
            requestAnimationFrame(update);
        });
    }, { threshold: 0.35 });
    counterObserver.observe(numbersSection);
}

// Aktiver Menüpunkt
if (nav && 'IntersectionObserver' in window) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((link) => {
        const section = document.querySelector(link.getAttribute('href'));
        if (section) sectionObserver.observe(section);
    });
}

// Lichtschein am Mauszeiger
if (cursorGlow && window.matchMedia('(pointer: fine)').matches && !reducedMotion) {
    window.addEventListener('pointermove', (event) => {
        cursorGlow.style.opacity = '1';
        cursorGlow.style.left = `${event.clientX}px`;
        cursorGlow.style.top = `${event.clientY}px`;
    }, { passive: true });
}

// Jahreszahl im Footer
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
