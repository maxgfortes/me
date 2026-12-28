const introScreen = document.getElementById('introScreen');
const introBtn = document.getElementById('introBtn');
const page = document.getElementById('page');
const bgMusic = document.getElementById('bgMusic');
const musicBtn = document.getElementById('musicBtn');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.body.classList.add('locked');

function playMusic() {
    bgMusic.play().catch((err) => console.warn('Não foi possível tocar a música:', err));
}

function updateMusicBtn() {
    const playing = !bgMusic.paused;
    const key = playing ? 'music-pause' : 'music-play';
    const label = translations[currentLang]?.[key] ?? (playing ? 'Pause music' : 'Play music');

    musicBtn.classList.toggle('playing', playing);
    musicBtn.setAttribute('aria-label', label);
    musicBtn.title = label;
}

introBtn.addEventListener('click', () => {
    bgMusic.volume = 0.6;
    playMusic();

    introScreen.classList.add('hidden');
    document.body.classList.remove('locked');
    page.inert = false;
    musicBtn.hidden = false;
});

musicBtn.addEventListener('click', () => {
    if (bgMusic.paused) {
        playMusic();
    } else {
        bgMusic.pause();
    }
});

bgMusic.addEventListener('play', updateMusicBtn);
bgMusic.addEventListener('pause', updateMusicBtn);

const openBtn = document.getElementById('openOverlay');
const overlay = document.getElementById('overlay');
const askArea = document.getElementById('askArea');
const responseArea = document.getElementById('responseArea');
const yesBtn = document.getElementById('yesBtn');
const noBtn = document.getElementById('noBtn');
const backBtn = document.getElementById('backBtn');
const closeBtn = document.getElementById('closeBtn');

const heartsContainer = document.getElementById('heartsContainer');
const heartColors = ['#ff8fa3', '#ff4d6d', '#ffb3c1', '#e0355a', '#ff6b81'];

function spawnHeart() {
    const heart = document.createElement('div');
    heart.className = 'heart-rise';
    heart.innerHTML = '<svg aria-label="Descurtir" class="x1lliihq x1n2onr6 xxk16z8" fill="currentColor" height="24" role="img" viewBox="0 0 48 48" width="24"><title>Descurtir</title><path d="M34.6 3.1c-4.5 0-7.9 1.8-10.6 5.6-2.7-3.7-6.1-5.5-10.6-5.5C6 3.1 0 9.6 0 17.6c0 7.3 5.4 12 10.6 16.5.6.5 1.3 1.1 1.9 1.7l2.3 2c4.4 3.9 6.6 5.9 7.6 6.5.5.3 1.1.5 1.6.5s1.1-.2 1.6-.5c1-.6 2.8-2.2 7.8-6.8l2-1.8c.7-.6 1.3-1.2 2-1.7C42.7 29.6 48 25 48 17.6c0-8-6-14.5-13.4-14.5z"></path></svg>';

    const left = Math.random() * 100;
    const drift = (Math.random() - 0.5) * 140;
    const rotation = (Math.random() - 0.5) * 50;
    const duration = 2 + Math.random() * 1.6;
    const size = 14 + Math.random() * 22;

    heart.style.left = left + '%';
    heart.style.fontSize = size + 'px';
    heart.style.color = heartColors[Math.floor(Math.random() * heartColors.length)];
    heart.style.setProperty('--drift', drift + 'px');
    heart.style.setProperty('--rot', rotation + 'deg');
    heart.style.animationDuration = duration + 's';

    heartsContainer.appendChild(heart);
    setTimeout(() => heart.remove(), duration * 1000);
}

function heartsRain() {
    if (reduceMotion.matches) return;

    const start = Date.now();
    const totalDuration = 6000;

    function loop() {
        const elapsed = Date.now() - start;
        if (elapsed > totalDuration || responseArea.hidden) return;

        const progress = elapsed / totalDuration;
        const intensity = Math.sin(Math.PI * Math.pow(progress, 0.55));

        const minInterval = 35;
        const maxInterval = 450;
        const interval = maxInterval - (maxInterval - minInterval) * intensity;

        spawnHeart();
        setTimeout(loop, interval);
    }

    loop();
}

let scale = 1;

openBtn.addEventListener('click', () => {
    overlay.showModal();
    document.body.classList.add('locked');
});

yesBtn.addEventListener('click', () => {
    askArea.hidden = true;
    responseArea.hidden = false;
    backBtn.focus({ preventScroll: true });
    heartsRain();
});

noBtn.addEventListener('click', () => {
    scale += 0.15;
    yesBtn.style.setProperty('--scale', scale);
});

function resetQuestion() {
    askArea.hidden = false;
    responseArea.hidden = true;
    heartsContainer.replaceChildren();
    scale = 1;
    yesBtn.style.setProperty('--scale', scale);
    document.body.classList.remove('locked');
}

function closeQuestion() {
    overlay.close();
    resetQuestion();
}

backBtn.addEventListener('click', closeQuestion);
closeBtn.addEventListener('click', closeQuestion);
overlay.addEventListener('close', () => {
    if (!overlay.open) resetQuestion();
});

const revealEls = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

revealEls.forEach((el) => revealObserver.observe(el));

const lEnglishBtn = document.getElementById('lEnglish');
const lRussianBtn = document.getElementById('lRussian');
const lPortugueseBtn = document.getElementById('lPortuguese');

const AVAILABLE_LANGS = ['en', 'ru', 'pt'];
const LOCALES_PATH = 'src/locales/';

const translations = {};
let currentLang = 'en';

async function loadTranslations() {
    const entries = await Promise.all(
        AVAILABLE_LANGS.map(async (lang) => {
            const res = await fetch(`${LOCALES_PATH}${lang}.json`);
            if (!res.ok) {
                throw new Error(`Falha ao carregar tradução: ${lang}.json`);
            }
            return [lang, await res.json()];
        })
    );

    entries.forEach(([lang, data]) => {
        translations[lang] = data;
    });
}

function applyLanguage(lang) {
    if (!translations[lang]) return;

    currentLang = lang;
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        const text = translations[lang][key];
        if (text !== undefined) {
            el.innerHTML = text;
        }
    });

    document.querySelectorAll('[data-i18n-label]').forEach((el) => {
        const text = translations[lang][el.dataset.i18nLabel];
        if (text !== undefined) {
            el.setAttribute('aria-label', text);
        }
    });

    const monthYear = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' });
    document.querySelectorAll('.timeline-item time').forEach((el) => {
        el.textContent = monthYear.format(new Date(el.dateTime + '-01T00:00:00Z'));
    });

    lEnglishBtn.setAttribute('aria-pressed', lang === 'en');
    lRussianBtn.setAttribute('aria-pressed', lang === 'ru');
    lPortugueseBtn.setAttribute('aria-pressed', lang === 'pt');

    updateMusicBtn();
    atualizarContador();
}

lEnglishBtn.addEventListener('click', () => applyLanguage('en'));
lRussianBtn.addEventListener('click', () => applyLanguage('ru'));
lPortugueseBtn.addEventListener('click', () => applyLanguage('pt'));

loadTranslations()
    .then(() => applyLanguage(currentLang))
    .catch((err) => console.error(err));


const dataInicial = new Date("2026-05-17T21:21:54");
const counter = document.getElementById('counter');

function atualizarContador() {
    const total = Math.max(0, Math.floor((new Date() - dataInicial) / 1000));
    const valores = [
        ['day', Math.floor(total / 86400)],
        ['hour', Math.floor(total / 3600) % 24],
        ['minute', Math.floor(total / 60) % 60],
        ['second', total % 60],
    ];

    counter.replaceChildren(...valores.map(([unit, valor]) => {
        const nome = new Intl.NumberFormat(currentLang, { style: 'unit', unit, unitDisplay: 'long' })
            .formatToParts(valor)
            .find((part) => part.type === 'unit').value;

        const bloco = document.createElement('div');
        const numero = document.createElement('span');
        const legenda = document.createElement('span');
        numero.className = 'counter-value';
        numero.textContent = valor;
        legenda.className = 'counter-unit';
        legenda.textContent = nome;
        bloco.append(numero, legenda);
        return bloco;
    }));
}

atualizarContador();
setInterval(atualizarContador, 1000);

const bloquear = (e) => e.preventDefault();

['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((tipo) => {
    document.addEventListener(tipo, bloquear, { passive: false });
});

['touchstart', 'touchmove'].forEach((tipo) => {
    document.addEventListener(tipo, (e) => {
        if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false, capture: true });
});

window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
}, { passive: false });

window.addEventListener('keydown', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;

    const zoom = ['+', '-', '=', '_', '0'].includes(e.key) || ['NumpadAdd', 'NumpadSubtract', 'Numpad0'].includes(e.code);
    if (zoom || e.key.toLowerCase() === 'a') e.preventDefault();
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}
