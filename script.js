(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Nav: scrolled state + mobile menu ---------- */
    const nav = document.getElementById('nav');
    const menuBtn = document.getElementById('menuBtn');
    const navLinks = document.getElementById('navLinks');

    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const setMenu = (open) => {
        navLinks.classList.toggle('open', open);
        menuBtn.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', (e) => {
        if (!nav.contains(e.target)) setMenu(false);
    });

    /* ---------- Reveal on scroll ---------- */
    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const siblings = [...entry.target.parentElement.children].filter(el => el.classList.contains('reveal'));
                entry.target.style.setProperty('--d', `${Math.min(siblings.indexOf(entry.target), 6) * 0.08}s`);
                entry.target.classList.add('in');
                io.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(el => io.observe(el));
    } else {
        reveals.forEach(el => el.classList.add('in'));
    }

    /* ---------- Counters ---------- */
    const counters = document.querySelectorAll('.count');
    const runCounter = (el) => {
        const to = Number(el.dataset.to);
        if (reduceMotion) { el.textContent = to; return; }
        const start = performance.now();
        const dur = 1400;
        const tick = (now) => {
            const p = Math.min((now - start) / dur, 1);
            el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
        const co = new IntersectionObserver((entries) => {
            entries.forEach(e => { if (e.isIntersecting) { runCounter(e.target); co.unobserve(e.target); } });
        }, { threshold: 0.6 });
        counters.forEach(c => co.observe(c));
    } else {
        counters.forEach(c => (c.textContent = c.dataset.to));
    }

    /* ---------- Typed roles ---------- */
    const typed = document.getElementById('typed');
    const roles = ['Full Stack Developer', 'Co-founder @ PagaPRO', 'Co-founder @ NexVanta', 'CCNA 1 certified', 'Cybersecurity next'];
    if (typed && !reduceMotion) {
        let r = 0, i = roles[0].length, deleting = true;
        const loop = () => {
            const word = roles[r];
            typed.textContent = word.slice(0, i);
            let delay = deleting ? 35 : 75;
            if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; delay = 300; }
            else if (!deleting && i === roles[r].length) { deleting = true; delay = 2200; }
            i += deleting ? -1 : 1;
            setTimeout(loop, delay);
        };
        setTimeout(loop, 2400);
    }

    /* ---------- Local clock (Kosovo) ---------- */
    const clock = document.getElementById('clock');
    const tickClock = () => {
        try {
            clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Belgrade' }).format(new Date());
        } catch { clock.textContent = ''; }
    };
    tickClock();
    setInterval(tickClock, 30_000);
    document.getElementById('year').textContent = new Date().getFullYear();

    /* ---------- Card spotlight ---------- */
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - r.left}px`);
            card.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
    });

    /* ---------- Network topology canvas ---------- */
    const canvas = document.getElementById('network');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, nodes = [], packets = [], raf = null, visible = true;
    const mouse = { x: -9999, y: -9999 };
    const LIME = '212, 255, 58';
    const PALE = '236, 240, 226';

    const resize = () => {
        const rect = canvas.getBoundingClientRect();
        W = rect.width; H = rect.height;
        canvas.width = W * DPR; canvas.height = H * DPR;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        const count = Math.round(Math.min(90, Math.max(34, (W * H) / 19000)));
        nodes = Array.from({ length: count }, (_, k) => ({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.25,
            vy: (Math.random() - 0.5) * 0.25,
            r: k % 9 === 0 ? 2.6 : 1.4,
            hub: k % 9 === 0,
        }));
        packets = [];
    };

    const LINK = () => Math.min(170, W / 7);

    const step = () => {
        ctx.clearRect(0, 0, W, H);
        const link = LINK();

        for (const n of nodes) {
            n.x += n.vx; n.y += n.vy;
            if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
            if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
            const dx = mouse.x - n.x, dy = mouse.y - n.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 200 * 200) { n.x += dx * 0.0025; n.y += dy * 0.0025; }
        }

        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dx = a.x - b.x, dy = a.y - b.y;
                const d = Math.hypot(dx, dy);
                if (d > link) continue;
                const near = Math.hypot(mouse.x - (a.x + b.x) / 2, mouse.y - (a.y + b.y) / 2) < 180;
                const alpha = (1 - d / link) * (near ? 0.55 : 0.16);
                ctx.strokeStyle = `rgba(${near ? LIME : PALE}, ${alpha})`;
                ctx.lineWidth = near ? 1 : 0.6;
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                if ((a.hub || b.hub) && packets.length < 14 && Math.random() < 0.0016) {
                    packets.push({ a, b, t: 0, speed: 0.008 + Math.random() * 0.01 });
                }
            }
        }

        for (const n of nodes) {
            ctx.fillStyle = n.hub ? `rgba(${LIME}, .9)` : `rgba(${PALE}, .45)`;
            ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
            if (n.hub) {
                ctx.strokeStyle = `rgba(${LIME}, .25)`;
                ctx.beginPath(); ctx.arc(n.x, n.y, 7, 0, Math.PI * 2); ctx.stroke();
            }
        }

        packets = packets.filter(p => {
            p.t += p.speed;
            if (p.t >= 1 || Math.hypot(p.a.x - p.b.x, p.a.y - p.b.y) > link) return false;
            const x = p.a.x + (p.b.x - p.a.x) * p.t;
            const y = p.a.y + (p.b.y - p.a.y) * p.t;
            ctx.fillStyle = `rgba(${LIME}, 1)`;
            ctx.shadowColor = `rgba(${LIME}, 1)`; ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            return true;
        });

        if (visible) raf = requestAnimationFrame(step);
    };

    resize();
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });

    const hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

    if (reduceMotion) {
        visible = false; step();
    } else {
        new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(step);
            if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
        }).observe(hero);
    }
})();
