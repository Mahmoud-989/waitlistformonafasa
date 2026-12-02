document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Toggle Logic
    // The "light-theme" class lives on <html> (NOT <body>): the colour variables in css/style.css are
    // defined on :root.light-theme, so they only change when the class is on <html>.
    // A tiny script in <head> already added the class for a saved light choice (no flash on load);
    // here we only sync the button icon and handle clicks.
    const themeBtn = document.getElementById('theme-toggle');
    const root = document.documentElement;

    updateThemeIcon(root.classList.contains('light-theme'));

    themeBtn.addEventListener('click', () => {
        root.classList.toggle('light-theme');
        const isLight = root.classList.contains('light-theme');

        // Save to local storage (can throw in private mode, the toggle must still work)
        try { localStorage.setItem('theme-v2', isLight ? 'light' : 'dark'); } catch (e) { }

        // Update the button icon
        updateThemeIcon(isLight);
    });

    function updateThemeIcon(isLight) {
        if (isLight) {
            themeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
        } else {
            themeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
        }
    }

    // 2. Mobile Menu Logic
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.querySelector('.nav-links');
    
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });

        // Close menu when a link is clicked
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
            });
        });
    }

    // 3. Scroll Reveal Animations (Intersection Observer)
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15 // Trigger when 15% of the element is visible
    };

    const scrollObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Add the visible class to trigger CSS animation
                entry.target.classList.add('visible');
                // Unobserve after animating once
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Select all elements with the .reveal class
    document.querySelectorAll('.reveal').forEach(el => {
        scrollObserver.observe(el);
    });
    
    // 4. Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)';
        } else {
            navbar.style.boxShadow = 'none';
        }
    });

    // 5. Language Switch (Arabic <-> English)
    // <html lang> and <html dir> are the single source of truth: the CSS reads them to show
    // the .a (Arabic) or .e (English) spans and to flip the layout RTL <-> LTR.
    // Before a choice is made the page is Arabic/RTL by default; 5b shows the language picker on every page load.
    const langBtn = document.getElementById('lang-toggle');
    const LANG_TEXT = {
        ar: {
            title: 'منافسة | Monafasa — مش لازم التمرين يبقى ممل، حوّله للعبة',
            description: 'منافسة منصة لياقة اجتماعية بتحوّل التمرين الفردي للعبة تفاعلية.'
        },
        en: {
            title: "Monafasa | Training doesn't have to be boring, turn it into a game",
            description: 'Monafasa is a social fitness platform designed to turn solo workouts into interactive play.'
        }
    };

    function applyLang(lang) {
        const html = document.documentElement;
        html.lang = lang;
        html.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.title = LANG_TEXT[lang].title;

        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.setAttribute('content', LANG_TEXT[lang].description);

        // Attributes can't hold two <span>s, so placeholder + aria-label are swapped here
        document.querySelectorAll('[data-ar-placeholder]').forEach(el => {
            el.placeholder = lang === 'ar' ? el.dataset.arPlaceholder : el.dataset.enPlaceholder;
        });
        document.querySelectorAll('[data-ar-label]').forEach(el => {
            el.setAttribute('aria-label', lang === 'ar' ? el.dataset.arLabel : el.dataset.enLabel);
        });
    }

    // Sync title / placeholder / aria-label with the language the <head> script already picked
    applyLang(document.documentElement.lang === 'en' ? 'en' : 'ar');

    if (langBtn) {
        langBtn.addEventListener('click', () => {
            const next = document.documentElement.lang === 'ar' ? 'en' : 'ar';
            applyLang(next);
        });
    }

    // 5b. Language picker (shown on EVERY page load; nothing is remembered between visits)
    // The <head> script adds html.lang-pending on every load; the CSS then shows #lang-gate full-screen.
    // Until the visitor picks a language, everything behind it is inert (can't be clicked or tabbed to).
    const langGate = document.getElementById('lang-gate');
    const siteParts = document.querySelectorAll('header, main, footer, #mobile-bar');

    function chooseLang(lang) {
        applyLang(lang);

        siteParts.forEach(el => { el.inert = false; });
        langGate.classList.add('is-leaving');           // fade the picker out (0.4s, see CSS)

        // Replay the hero entrance so the site "appears" right after the choice
        const heroItems = document.querySelectorAll('#hero .reveal');
        heroItems.forEach(el => el.classList.remove('visible'));
        void document.body.offsetHeight;                // force a reflow so the animation restarts
        requestAnimationFrame(() => heroItems.forEach(el => el.classList.add('visible')));

        setTimeout(() => {                              // after the fade, remove the picker for good
            document.documentElement.classList.remove('lang-pending');
            langGate.classList.remove('is-leaving');
        }, 450);
    }

    if (langGate && document.documentElement.classList.contains('lang-pending')) {
        siteParts.forEach(el => { el.inert = true; });
        const firstChoice = langGate.querySelector('.lang-choice');
        if (firstChoice) firstChoice.focus();
        langGate.querySelectorAll('.lang-choice').forEach(btn => {
            btn.addEventListener('click', () => chooseLang(btn.dataset.lang));
        });
    }

    // The browser's Back button can restore the page from memory with the picker already closed.
    // Reload in that case, so the picker really does appear every time the site is opened.
    window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

    // 6. Sticky mobile join bar: hide it while the real waitlist form is on screen
    const mobileBar = document.getElementById('mobile-bar');
    const ctaSection = document.getElementById('cta');
    if (mobileBar && ctaSection) {
        new IntersectionObserver(entries => {
            mobileBar.classList.toggle('is-hidden', entries[0].isIntersecting);
        }, { threshold: 0.2 }).observe(ctaSection);
    }

    // 7. Demo clips: the native controls only show while a clip is hovered, focused or tapped,
    // so they don't cover the small portrait clips. Without JS they are simply always visible.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.demo-video').forEach(video => {
        if (reduceMotion) {
            video.autoplay = false;
            video.pause();
            return;                                     // keep the controls, let the visitor press play
        }
        video.controls = false;
        ['pointerenter', 'focus', 'click'].forEach(ev => video.addEventListener(ev, () => { video.controls = true; }));
        ['pointerleave', 'blur'].forEach(ev => video.addEventListener(ev, e => {
            if (e.pointerType !== 'touch' && document.activeElement !== video) video.controls = false;
        }));
    });

    // 8. Waitlist form -> Google Sheet
    // One field takes an email OR a WhatsApp number. The value is posted to a Google Apps Script web app
    // (apps-script/Code.gs) that appends a row to the sheet. Paste the web app URL (ends in /exec) below.
    const WAITLIST_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzdisbxybxWgeyrvaO-x8RXgbak0F9jT_84S27s8KMpA7llQHLdVkbb-oyx2MpKWQxR/exec';

    const waitlistForm = document.getElementById('waitlist-form');
    if (waitlistForm) {
        const contactInput = waitlistForm.elements.contact;
        const honeypot = waitlistForm.elements.website;
        const statusEl = document.getElementById('waitlist-status');
        const submitBtn = waitlistForm.querySelector('button[type="submit"]');

        const WAITLIST_MSG = {
            ar: {
                invalid: 'اكتب إيميل صحيح أو رقم واتساب صحيح (مثال: 01012345678 أو +201012345678).',
                sending: 'ثواني…',
                success: 'تمام! اتسجّلت في قائمة الانتظار، وهنتواصل معاك قريب.',
                duplicate: 'إنت مسجّل عندنا قبل كده، وهنتواصل معاك قريب.',
                error: 'حصلت مشكلة وماقدرناش نسجّلك. جرّب تاني كمان شوية.'
            },
            en: {
                invalid: 'Enter a valid email or WhatsApp number (e.g. +201012345678).',
                sending: 'One moment…',
                success: "You're on the waitlist! We'll be in touch soon.",
                duplicate: "You're already on the list. We'll be in touch soon.",
                error: "Something went wrong and we couldn't sign you up. Please try again in a moment."
            }
        };

        const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        const PHONE_RE = /^\+?\d{8,15}$/;

        // Arabic-Indic digits (٠١٢٣…) are what an Arabic keyboard types: turn them into 0-9 first
        function toLatinDigits(s) {
            return s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660)
                    .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0);
        }

        // -> { type: 'email' | 'whatsapp', value } or null when it is neither
        function classifyContact(raw) {
            const v = toLatinDigits(raw).trim();
            if (EMAIL_RE.test(v)) return { type: 'email', value: v.toLowerCase() };
            const phone = v.replace(/[\s\-().]/g, '');
            if (PHONE_RE.test(phone)) return { type: 'whatsapp', value: phone };
            return null;
        }

        function showStatus(text, kind) {
            statusEl.textContent = text;
            statusEl.className = 'form-status' + (kind ? ' is-' + kind : '');
        }

        contactInput.addEventListener('input', () => contactInput.removeAttribute('aria-invalid'));

        waitlistForm.addEventListener('submit', async e => {
            e.preventDefault();
            if (submitBtn.disabled) return;

            const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
            const msg = WAITLIST_MSG[lang];

            // A bot filled the hidden field: pretend it worked, store nothing
            if (honeypot && honeypot.value) { showStatus(msg.success, 'success'); return; }

            const contact = classifyContact(contactInput.value);
            if (!contact) {
                contactInput.setAttribute('aria-invalid', 'true');
                showStatus(msg.invalid, 'error');
                contactInput.focus();
                return;
            }

            if (!WAITLIST_ENDPOINT) {
                console.error('Waitlist: WAITLIST_ENDPOINT is empty in js/script.js. Paste the Apps Script web app URL.');
                showStatus(msg.error, 'error');
                return;
            }

            submitBtn.disabled = true;
            showStatus(msg.sending, '');
            try {
                // text/plain keeps this a "simple" request (no CORS preflight), which Apps Script requires
                const res = await fetch(WAITLIST_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ contact: contact.value, lang })
                });
                const data = await res.json();
                if (!data.ok) throw new Error(data.error || 'rejected');
                showStatus(data.duplicate ? msg.duplicate : msg.success, 'success');
                waitlistForm.reset();
            } catch (err) {
                console.error('Waitlist signup failed:', err);
                showStatus(msg.error, 'error');
            } finally {
                submitBtn.disabled = false;
            }
        });
    }
});
