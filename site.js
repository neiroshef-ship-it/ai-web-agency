'use strict';

const rubles = value => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value);
function downloadText(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── главная: шапка, меню, появление блоков ────────────────────── */
const navToggle = document.querySelector('.nav-toggle');
const siteHeader = document.querySelector('.site-header');

if (navToggle && siteHeader) {
    const setMenu = open => {
        siteHeader.dataset.open = String(open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.textContent = open ? 'Закрыть' : 'Меню';
        document.documentElement.classList.toggle('menu-open', open);
    };
    navToggle.addEventListener('click', () => setMenu(siteHeader.dataset.open !== 'true'));
    siteHeader.addEventListener('click', event => {
        if (event.target.closest('nav a')) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && siteHeader.dataset.open === 'true') setMenu(false);
    });
    window.addEventListener('resize', () => {
        if (innerWidth > 900) setMenu(false);
    }, { passive: true });

    const onScroll = () => { siteHeader.dataset.scrolled = String(window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
}

const reveal = (selector, step = 0) => {
    document.querySelectorAll(selector).forEach((element, index) => {
        element.classList.add('reveal');
        if (step) element.style.setProperty('--rd', (index * step).toFixed(2) + 's');
    });
};
reveal('.hero-band');
reveal('.hero-facts');
reveal('.section-head');
reveal('.case', 0.05);
reveal('.dir', 0.04);
reveal('.price-table');
reveal('.price-aside');
reveal('.finder');
reveal('.steps li', 0.05);
reveal('.about-lead');
reveal('.about-list > div', 0.05);
reveal('.about-tech');
reveal('.faq details', 0.03);
reveal('.contact-intro');
reveal('.contact-form');
reveal('.footer-top');

const revealItems = document.querySelectorAll('.reveal');
if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealItems.forEach(element => element.classList.add('is-in'));
} else {
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
        }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealItems.forEach(element => observer.observe(element));

    // Страховка для резких прыжков (якоря, перетаскивание ползунка):
    // всё, что уже выше линии обзора, показываем без ожидания observer.
    const revealPassed = () => {
        const limit = innerHeight * 0.94;
        for (const element of document.querySelectorAll('.reveal:not(.is-in)')) {
            if (element.getBoundingClientRect().top < limit) {
                element.classList.add('is-in');
                observer.unobserve(element);
            }
        }
    };
    let revealScheduled = false;
    const onRevealScroll = () => {
        if (revealScheduled) return;
        revealScheduled = true;
        requestAnimationFrame(() => {
            revealScheduled = false;
            revealPassed();
        });
    };
    window.addEventListener('scroll', onRevealScroll, { passive: true });
    window.addEventListener('hashchange', revealPassed);
    revealPassed();
}

/* ── подбор решения ────────────────────────────────────────────── */
const finderRoot = document.querySelector('[data-finder]');
if (finderRoot) {
    const finderMain = finderRoot.querySelector('[data-finder-main]');
    const finderBar = finderRoot.querySelector('[data-finder-progress]');
    const finderCount = finderRoot.querySelector('[data-finder-count]');

    const steps = [
        {
            key: 'business',
            title: 'В каком сегменте работает бизнес?',
            options: ['Красота и здоровье', 'Строительство и недвижимость', 'Образование', 'Рестораны и гастрономия', 'Гостиницы и туризм', 'Автомобильный бизнес', 'Профессиональные услуги', 'Другой бизнес']
        },
        {
            key: 'site',
            title: 'Что у вас с сайтом сейчас?',
            options: [
                { label: 'Сайта нет — нужен новый', value: 'new' },
                { label: 'Есть сайт, нужен редизайн', value: 'redesign' },
                { label: 'Есть сайт, нужны доработки', value: 'improve' }
            ]
        },
        {
            key: 'goal',
            title: 'Какая задача главная?',
            options: [
                { label: 'Получать больше заявок', value: 'leads' },
                { label: 'Записывать клиентов', value: 'booking' },
                { label: 'Показать каталог и цены', value: 'catalog' },
                { label: 'Принимать заказы', value: 'orders' },
                { label: 'Автоматизировать обращения', value: 'automate' },
                { label: 'Достойно рассказать о компании', value: 'present' }
            ]
        },
        {
            key: 'feature',
            title: 'Что понадобится дополнительно?',
            options: [
                { label: 'Онлайн-запись', value: 'booking' },
                { label: 'Калькулятор стоимости', value: 'calc' },
                { label: 'Каталог и корзина', value: 'shop' },
                { label: 'CRM и уведомления', value: 'crm' },
                { label: 'Чат-бот или ассистент', value: 'bot' },
                { label: 'Пока ничего', value: 'none' }
            ]
        },
        {
            key: 'budget',
            title: 'На какой бюджет ориентируетесь?',
            options: [
                { label: 'До 10 000 ₽', value: 'b10' },
                { label: '10 000–25 000 ₽', value: 'b25' },
                { label: '25 000–50 000 ₽', value: 'b50' },
                { label: 'Больше 50 000 ₽', value: 'b100' },
                { label: 'Пока не определён', value: 'bunknown' }
            ]
        }
    ];

    const answers = {};
    let stepIndex = 0;

    const recommend = state => {
        const rank = { b10: 1, b25: 2, b50: 3, b100: 4, bunknown: 0 }[state.budget] || 0;

        if (state.site === 'redesign') {
            return {
                title: 'Редизайн существующего сайта',
                price: 'Индивидуальный расчёт',
                service: 'Редизайн сайта',
                why: 'Сохраняем то, что уже работает, и переделываем структуру, оформление и сценарии под текущие задачи бизнеса.'
            };
        }
        if (state.goal === 'orders' || state.feature === 'shop') {
            return {
                title: 'Интернет-магазин',
                price: 'от 39 900 ₽',
                service: 'Интернет-магазин',
                why: 'Каталог, карточки товаров, корзина и оформление заказа. Оплату и доставку подключаем отдельным этапом.'
            };
        }
        if (state.goal === 'automate' || state.feature === 'bot') {
            return {
                title: 'AI-ассистент для бизнеса',
                price: 'от 14 900 ₽',
                service: 'AI-ассистент',
                why: 'Берёт на себя типовые обращения и передаёт человеку сложные диалоги — без ручной обработки каждого сообщения.'
            };
        }
        if (state.goal === 'booking' || state.feature === 'booking') {
            return {
                title: 'Онлайн-запись',
                price: 'от 4 900 ₽',
                service: 'Онлайн-запись',
                why: 'Клиент сам выбирает услугу, специалиста и время. Часть звонков и переписки снимается сразу.'
            };
        }
        if (state.feature === 'calc') {
            return {
                title: 'Бизнес-сайт с калькулятором',
                price: 'от 14 900 ₽ + расчёт',
                service: 'Калькулятор',
                why: 'Сайт объясняет услугу, а калькулятор сразу показывает порядок цен и собирает вводные для точной сметы.'
            };
        }
        if (state.feature === 'crm') {
            return {
                title: 'Бизнес-сайт с CRM-интеграцией',
                price: 'от 14 900 ₽ + интеграция',
                service: 'CRM-интеграция',
                why: 'Заявки попадают сразу в CRM, где с ними работают менеджеры, — без ручного переноса из почты.'
            };
        }
        if (state.goal === 'catalog') {
            return {
                title: 'Многостраничный сайт',
                price: 'от 24 900 ₽',
                service: 'Многостраничный сайт',
                why: 'Разделы услуг и каталог дают клиенту полную картину, а навигация ведёт к нужному разделу.'
            };
        }
        if (state.goal === 'present' && rank <= 1) {
            return {
                title: 'Сайт-визитка',
                price: 'от 4 900 ₽',
                service: 'Сайт-визитка',
                why: 'Компактное представительство компании: деятельность, контакты и способы связи без лишних страниц.'
            };
        }
        if (rank <= 1) {
            return {
                title: 'Лендинг',
                price: 'от 7 900 ₽',
                service: 'Лендинг',
                why: 'Одна страница под услугу или продукт с понятным целевым действием и формой заявки.'
            };
        }
        if (rank === 2) {
            return {
                title: 'Индивидуальный бизнес-сайт',
                price: 'от 14 900 ₽',
                service: 'Индивидуальный бизнес-сайт',
                why: 'Собственная визуальная концепция, сценарии выбора услуги и формы обратной связи.'
            };
        }
        return {
            title: 'Многостраничный сайт',
            price: 'от 24 900 ₽',
            service: 'Многостраничный сайт',
            why: 'Расширенная структура, отдельные разделы услуг и запас по функциональности для развития проекта.'
        };
    };

    const focusHeading = element => {
        element.setAttribute('tabindex', '-1');
        element.focus({ preventScroll: true });
    };

    const renderStep = () => {
        const step = steps[stepIndex];
        finderBar.style.width = ((stepIndex + 1) / steps.length * 100).toFixed(1) + '%';
        finderCount.textContent = `Шаг ${stepIndex + 1} из ${steps.length}`;
        finderMain.replaceChildren();

        const title = document.createElement('h3');
        title.className = 'finder-q';
        title.textContent = step.title;
        finderMain.append(title);

        const list = document.createElement('div');
        list.className = 'finder-options';
        for (const option of step.options) {
            const value = typeof option === 'string' ? option : option.value;
            const label = typeof option === 'string' ? option : option.label;
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = label;
            button.addEventListener('click', () => {
                answers[step.key] = value;
                stepIndex += 1;
                if (stepIndex < steps.length) renderStep();
                else renderResult();
            });
            list.append(button);
        }
        finderMain.append(list);

        if (stepIndex > 0) {
            const back = document.createElement('button');
            back.type = 'button';
            back.className = 'finder-again';
            back.textContent = '← Назад';
            back.addEventListener('click', () => {
                stepIndex -= 1;
                delete answers[steps[stepIndex].key];
                renderStep();
            });
            finderMain.append(back);
        }
        focusHeading(title);
    };

    const renderResult = () => {
        const result = recommend(answers);
        finderBar.style.width = '100%';
        finderCount.textContent = 'Готово';
        finderMain.replaceChildren();

        const label = document.createElement('p');
        label.className = 'result-label';
        label.textContent = 'Предварительная рекомендация';

        const title = document.createElement('h3');
        title.textContent = result.title;

        const price = document.createElement('p');
        price.className = 'result-price';
        price.textContent = result.price;

        const why = document.createElement('p');
        why.textContent = result.why;

        const note = document.createElement('p');
        note.textContent = 'Это ориентир, а не смета. Точный состав работ и стоимость зафиксируем после короткого разговора о задаче.';

        const actions = document.createElement('div');
        actions.className = 'result-actions';

        const discuss = document.createElement('a');
        discuss.className = 'button';
        discuss.href = '#contact';
        discuss.dataset.service = result.service;
        discuss.innerHTML = 'Обсудить решение <span class="arrow" aria-hidden="true">↗</span>';

        const again = document.createElement('button');
        again.type = 'button';
        again.className = 'finder-again';
        again.textContent = 'Пройти заново';
        again.addEventListener('click', () => {
            for (const key of Object.keys(answers)) delete answers[key];
            stepIndex = 0;
            renderStep();
        });

        actions.append(discuss, again);
        finderMain.append(label, title, price, why, note, actions);
        focusHeading(title);
    };

    renderStep();
}

/* предзаполнение услуги из карточек и подбора */
document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-service]');
    const form = document.querySelector('[data-agency]');
    if (!trigger || !form || !form.elements.service) return;
    const service = trigger.dataset.service;
    const option = [...form.elements.service.options].find(item => item.value === service || item.text === service);
    if (option) form.elements.service.value = option.value;
});

/* ── форма заявки ──────────────────────────────────────────────── */
const agencyForm = document.querySelector('[data-agency]');
if (agencyForm) {
    const statusOutput = agencyForm.querySelector('output');
    const submitButton = agencyForm.querySelector('button[type="submit"]');
    const fallbackLink = agencyForm.querySelector('.fallback-link');

    const setStatus = (text, isError = false) => {
        statusOutput.textContent = text;
        statusOutput.classList.toggle('is-error', isError);
    };

    agencyForm.addEventListener('submit', async event => {
        event.preventDefault();
        const data = {
            name: agencyForm.elements.name.value.trim(),
            company: agencyForm.elements.company.value.trim(),
            contact: agencyForm.elements.contact.value.trim(),
            service: agencyForm.elements.service.value,
            budget: agencyForm.elements.budget.value,
            task: agencyForm.elements.task.value.trim(),
            website: agencyForm.elements.website.value.trim()
        };

        statusOutput.textContent = '';
        statusOutput.classList.remove('is-error');
        fallbackLink.hidden = true;

        if (data.website) return;
        if (!data.contact || !data.task) {
            setStatus('Оставьте контакт и короткое описание задачи — этого достаточно, чтобы начать разговор.', true);
            return;
        }

        const subject = 'Обсудить проект — ' + (data.company || data.name || 'сайт');
        const body = [
            `Имя — ${data.name || 'не указано'}`,
            `Компания — ${data.company || 'не указана'}`,
            `Контакт — ${data.contact}`,
            `Услуга — ${data.service || 'не выбрана'}`,
            `Бюджет — ${data.budget || 'не определён'}`,
            '',
            `Задача:\n${data.task}`
        ].join('\n');
        const mailto = 'mailto:neiroshef@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

        submitButton.disabled = true;
        submitButton.textContent = 'Отправляем…';

        try {
            // На Vercel и локально функция доступна по относительному пути;
            // на GitHub Pages — по постоянному адресу проекта Vercel.
            const leadEndpoint = /(^|\.)vercel\.app$/.test(location.hostname) || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
                ? '/api/lead'
                : 'https://ai-web-agency-azure.vercel.app/api/lead';
            const response = await fetch(leadEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const payload = await response.json().catch(() => ({}));
            if (!response.ok || !payload.ok) throw new Error(payload.reason || 'not_sent');
            agencyForm.reset();
            setStatus('Заявка отправлена. Ответим на указанный контакт в рабочее время.');
        } catch (error) {
            fallbackLink.href = mailto;
            fallbackLink.hidden = false;
            setStatus('Серверная отправка сейчас недоступна. Откройте готовое письмо — текст уже заполнен, останется проверить и отправить.', true);
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = 'Отправить заявку <span class="arrow" aria-hidden="true">↗</span>';
        }
    });
}

/* ── Яндекс.Метрика ────────────────────────────────────────────── */
const metrikaId = document.querySelector('meta[name="yandex-metrika"]')?.content;
if (metrikaId) {
    (function (m, e, t, r, i, k, a) {
        m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
        m[i].l = 1 * new Date();
        for (let j = 0; j < document.scripts.length; j++) { if (document.scripts[j].src === r) return; }
        k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(Number(metrikaId), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
}

/* ── демо: запись в салон ──────────────────────────────────────── */
const booking = document.querySelector('[data-booking]');
if (booking) {
    const schedule = {
        hair: { name: 'Уход за волосами', masters: ['Анна', 'Мария'], slots: ['11:00', '13:00', '16:00'], price: 3500 },
        nails: { name: 'Маникюр', masters: ['Елена', 'Вера'], slots: ['10:00', '12:30', '17:00'], price: 2800 },
        brows: { name: 'Дизайн бровей', masters: ['Ольга'], slots: ['11:15', '14:00'], price: 1800 }
    };
    function updateBooking() {
        const choice = schedule[booking.elements.service.value];
        booking.elements.master.replaceChildren(...choice.masters.map(name => new Option(name, name)));
        booking.elements.slot.replaceChildren(...choice.slots.map(slot => new Option(slot, slot)));
        booking.querySelector('output').textContent = '';
    }
    booking.elements.service.addEventListener('change', updateBooking);
    booking.addEventListener('change', () => { booking.querySelector('output').textContent = ''; });
    booking.addEventListener('submit', event => {
        event.preventDefault();
        const choice = schedule[booking.elements.service.value];
        booking.querySelector('output').textContent = `${choice.name} · ${rubles(choice.price)}\n${booking.elements.master.value}, ${booking.elements.slot.value}\nУчебный выбор. Запись в салон не создаётся.`;
    });
    updateBooking();
}

/* ── демо: расчёт ремонта ──────────────────────────────────────── */
const estimate = document.querySelector('[data-estimate]');
if (estimate) {
    function updateEstimate(event) {
        event?.preventDefault();
        const output = document.querySelector('.estimate output');
        if (!estimate.checkValidity()) { output.textContent = 'Площадь от 10 до 500 м²'; return; }
        const base = Number(estimate.elements.area.value) * Number(estimate.elements.rate.value);
        const extra = (Number(estimate.elements.bath.value) - 1) * 95000;
        output.textContent = `${rubles(base + extra)} — ${rubles(Math.round((base + extra) * 1.2))}`;
    }
    estimate.addEventListener('submit', updateEstimate);
    estimate.addEventListener('input', updateEstimate);
    updateEstimate();
}

/* ── демо: подбор курса ────────────────────────────────────────── */
const quiz = document.querySelector('[data-quiz]');
if (quiz) {
    const questions = [
        { title: 'Для чего вам английский?', choices: ['Путешествия', 'Работа', 'Для себя'] },
        { title: 'Как вы чувствуете себя в разговоре?', choices: ['Начинаю с нуля', 'Могу объясниться', 'Говорю, хочу увереннее'] },
        { title: 'Когда удобнее заниматься?', choices: ['По будням утром', 'По будням вечером', 'По выходным'] }
    ];
    const answers = [];
    function renderQuiz() {
        quiz.replaceChildren();
        document.querySelector('progress').value = answers.length;
        const output = quiz.parentElement.querySelector('output');
        output.textContent = '';
        if (answers.length === questions.length) {
            const title = document.createElement('h2');
            title.textContent = 'Ваша отправная точка';
            quiz.append(title);
            output.textContent = `${answers.join(' · ')}\nРекомендуемый формат — ${answers[1] === 'Начинаю с нуля' ? 'базовая группа с разговорной практикой' : 'разговорный курс по вашей цели'}.\nУровень уточняется на вводном занятии. Это подбор интересов, оценку владения языком проводят отдельно.`;
            const restart = document.createElement('button');
            restart.textContent = 'Пройти заново';
            restart.onclick = () => { answers.length = 0; renderQuiz(); };
            quiz.append(restart);
            return;
        }
        const question = questions[answers.length];
        const title = document.createElement('h2');
        title.textContent = question.title;
        quiz.append(title);
        for (const choice of question.choices) {
            const button = document.createElement('button');
            button.textContent = choice;
            button.onclick = () => { answers.push(choice); renderQuiz(); quiz.querySelector('button')?.focus(); };
            quiz.append(button);
        }
        if (answers.length) {
            const back = document.createElement('button');
            back.textContent = 'Назад';
            back.onclick = () => { answers.pop(); renderQuiz(); };
            quiz.append(back);
        }
    }
    renderQuiz();
}

/* ── демо: меню бистро ─────────────────────────────────────────── */
const menu = document.querySelector('[data-menu]');
if (menu) {
    const dishes = [
        { name: 'Томаты, страчателла, базилик', price: 640, category: 'veg', note: 'Молоко · 210 г' },
        { name: 'Тыквенный суп с семечками', price: 480, category: 'veg', note: 'Сливки · 300 г' },
        { name: 'Паста с печёными овощами', price: 720, category: 'veg', note: 'Глютен · 280 г' },
        { name: 'Утка с грушей и пряным соусом', price: 990, category: 'hot', note: 'Птица · 310 г' },
        { name: 'Судак с молодым картофелем', price: 890, category: 'hot', note: 'Рыба · 290 г' }
    ];
    const cart = new Map();
    function updateCart() {
        const lines = [...cart].map(([index, count]) => `${dishes[index].name} × ${count} — ${rubles(dishes[index].price * count)}`);
        document.querySelector('[data-cart]').textContent = lines.join('\n') || 'Выберите блюда из меню.';
        document.querySelector('[data-cart]').style.whiteSpace = 'pre-wrap';
        const total = [...cart].reduce((sum, [index, count]) => sum + dishes[index].price * count, 0);
        document.querySelector('[data-total]').textContent = rubles(total);
        document.querySelector('[data-cart-save]').disabled = !total;
        document.querySelector('[data-cart-clear]').disabled = !total;
        document.querySelector('aside output').textContent = total ? 'Состав обновлён.' : '';
    }
    function renderMenu(filter) {
        menu.replaceChildren();
        dishes.forEach((dish, index) => {
            if (filter !== 'all' && dish.category !== filter) return;
            const row = document.createElement('article');
            row.className = 'dish';
            row.innerHTML = '<div class="plate" aria-hidden="true"></div><div><h3></h3><small></small></div><button></button>';
            row.querySelector('h3').textContent = dish.name;
            row.querySelector('small').textContent = `${dish.note} · ${rubles(dish.price)}`;
            const button = row.querySelector('button');
            button.textContent = '+';
            button.setAttribute('aria-label', 'Добавить ' + dish.name);
            button.onclick = () => { cart.set(index, (cart.get(index) || 0) + 1); updateCart(); };
            menu.append(row);
        });
    }
    document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
        document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        renderMenu(button.dataset.filter);
    });
    document.querySelector('[data-cart-clear]').onclick = () => { cart.clear(); updateCart(); };
    document.querySelector('[data-cart-save]').onclick = () => downloadText('Сезон-заказ.txt', 'Учебный заказ\n' + document.querySelector('[data-cart]').textContent + '\nИтого ' + document.querySelector('[data-total]').textContent);
    renderMenu('all');
}

/* ── демо: подбор номера в отеле ───────────────────────────────── */
const hotel = document.querySelector('[data-hotel]');
if (hotel) {
    const dateString = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(),today.getMonth(),today.getDate()+1);
    hotel.elements.arrival.min = dateString(today);
    hotel.elements.arrival.value = dateString(today);
    hotel.elements.departure.value = dateString(tomorrow);
    hotel.elements.departure.min = dateString(tomorrow);
    function rooms(event) {
        event?.preventDefault();
        const output = hotel.parentElement.querySelector('output');
        const list = document.querySelector('[data-rooms]');
        list.replaceChildren();
        const start = hotel.elements.arrival.value;
        const end = hotel.elements.departure.value;
        if (!start || !end || start < dateString(today) || end <= start) {
            output.textContent = 'Выберите заезд с сегодняшнего дня и выезд позже заезда.';
            return;
        }
        const nights = Math.round((Date.parse(end)-Date.parse(start))/86400000);
        output.textContent = `${nights} ноч. · ${hotel.elements.guests.value} гост. · ${start} — ${end}`;
        const choices = [{ name: 'Лесной стандарт', capacity: 2, price: 6500 }, { name: 'Семейный дом', capacity: 4, price: 11200 }];
        for (const room of choices.filter(room => room.capacity >= Number(hotel.elements.guests.value))) {
            const article = document.createElement('article');
            article.className = 'room';
            article.innerHTML = '<div class="room-art" role="img" aria-label="Схематичная иллюстрация интерьера"></div><div><h2></h2><p></p><button>Сохранить подбор</button></div>';
            article.querySelector('h2').textContent = room.name;
            const description = `До ${room.capacity} гостей · ${rubles(room.price)} за ночь\n${rubles(room.price*nights)} за ${nights} ноч.`;
            article.querySelector('p').textContent = description;
            article.querySelector('p').style.whiteSpace = 'pre-wrap';
            article.querySelector('button').onclick = () => downloadText('Отдых.txt', `Учебный подбор\n${room.name}\n${start} — ${end}\n${description}`);
            list.append(article);
        }
    }
    hotel.addEventListener('submit', rooms);
    hotel.addEventListener('change', () => { document.querySelector('[data-rooms]').replaceChildren(); hotel.parentElement.querySelector('output').textContent = 'Параметры изменены. Нажмите «Подобрать номер».'; });
    rooms();
}

/* ── демо: canvas-арт ──────────────────────────────────────────── */
for (const canvas of document.querySelectorAll('[data-art]')) {
    const ctx = canvas.getContext('2d');
    const type = canvas.dataset.art;
    function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
    function ellipse(x,y,rx,ry,color) { ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill(); }
    function polygon(points,color) { ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],index)=> index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));ctx.closePath();ctx.fill(); }
    if (type === 'agency') {
        rect(0,0,800,700,'#1c3934');
        ctx.save();ctx.translate(90,75);ctx.rotate(-.08);
        rect(0,0,530,360,'#f3f5e9');rect(22,25,100,10,'#234b3f');rect(22,60,270,18,'#234b3f');rect(22,90,220,18,'#234b3f');
        rect(22,145,220,170,'#d7e8ba');ellipse(134,228,70,70,'#446952');rect(270,145,235,11,'#b3c1b6');rect(270,177,190,11,'#b3c1b6');rect(270,247,170,45,'#cee66d');ctx.restore();
        ctx.save();ctx.translate(465,300);ctx.rotate(.12);rect(0,0,220,340,'#d8ed80');rect(22,30,176,160,'#527653');ellipse(110,110,60,60,'#a9c5a5');rect(22,215,160,12,'#294a37');rect(22,245,120,12,'#294a37');rect(22,290,176,30,'#294a37');ctx.restore();
    }
    if (type === 'salon') {
        rect(0,0,800,700,'#d9c4af');ellipse(390,720,260,300,'#b2987d');ellipse(400,295,150,206,'#e9d8c2');ellipse(460,245,125,170,'#b3987c');ellipse(400,280,112,170,'#ead7be');polygon([[335,360],[415,348],[465,540],[310,540]],'#e3c9a9');ellipse(508,552,65,112,'#f0e2d0');ellipse(220,535,75,140,'#bea58a');rect(550,340,90,130,'#75664d');ellipse(595,340,45,18,'#b7bda0');
    }
    if (type === 'build') {
        rect(0,0,800,700,'#d9dfdb');polygon([[0,500],[410,335],[800,510],[800,700],[0,700]],'#c4ad8c');polygon([[0,0],[410,50],[410,335],[0,500]],'#eaece5');polygon([[410,50],[800,0],[800,510],[410,335]],'#a7b6b5');rect(80,100,190,270,'#54747c');rect(95,115,75,235,'#b7d4d7');rect(180,115,75,235,'#c7e0dd');polygon([[350,420],[585,475],[540,565],[300,505]],'#e7e2d5');polygon([[350,420],[350,350],[585,405],[585,475]],'#bcb3a1');rect(635,285,60,150,'#304b4b');ellipse(665,275,90,70,'#799177');
    }
    if (type === 'school') {
        rect(0,0,800,700,'#c6d5ff');ellipse(370,360,240,240,'#e8ecff');ctx.save();ctx.translate(120,150);ctx.rotate(-.12);rect(0,0,400,150,'#1a3986');polygon([[70,140],[70,190],[130,140]],'#1a3986');ctx.fillStyle='#fff';ctx.font='64px Georgia';ctx.fillText('Hello there!',35,95);ctx.restore();ctx.save();ctx.translate(320,380);ctx.rotate(.1);rect(0,0,330,130,'#f4ed75');polygon([[220,120],[270,165],[270,120]],'#f4ed75');ctx.fillStyle='#1a3986';ctx.font='54px Georgia';ctx.fillText('Let’s talk.',35,84);ctx.restore();
    }
    if (type === 'hotel') {
        rect(0,0,800,700,'#b9ccae');ellipse(450,130,65,65,'#e2dfb6');polygon([[0,380],[270,100],[500,380]],'#6b866c');polygon([[230,390],[650,40],[850,400]],'#526e56');rect(0,380,800,320,'#7d9d89');for(let x=10;x<800;x+=65){polygon([[x,440],[x+40,220],[x+80,440]],'#2c543c');}rect(110,400,190,120,'#bcac7e');polygon([[80,400],[205,300],[330,400]],'#344c3a');rect(165,435,70,85,'#e5d7a2');rect(480,430,200,125,'#baa379');polygon([[450,430],[580,325],[710,430]],'#344c3a');rect(530,465,90,80,'#e5d7a2');rect(0,570,800,130,'#91ad98');for(let y=590;y<700;y+=25)rect(80,y,550,2,'#b9ccae');
    }
}
