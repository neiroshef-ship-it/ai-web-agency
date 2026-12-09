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

const navToggle = document.querySelector('.nav-toggle');
const siteHeader = document.querySelector('.site-header');
if (navToggle && siteHeader) {
    const setMenu = open => {
        siteHeader.dataset.open = String(open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.textContent = open ? 'Закрыть' : 'Меню';
    };
    navToggle.addEventListener('click', () => setMenu(siteHeader.dataset.open !== 'true'));
    siteHeader.addEventListener('click', event => {
        if (event.target.closest('nav a')) setMenu(false);
    });
    document.addEventListener('click', event => {
        if (siteHeader.dataset.open === 'true' && !event.target.closest('.site-header')) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') setMenu(false);
    });
}

const agency = document.querySelector('[data-agency]');
if (agency) {
    const output = agency.querySelector('output');
    const button = agency.querySelector('button[type="submit"]');
    const fallback = agency.querySelector('.fallback-link');
    agency.addEventListener('submit', async event => {
        event.preventDefault();
        const company = agency.elements.company.value.trim();
        const task = agency.elements.task.value.trim();
        const contact = agency.elements.contact.value.trim();
        const website = agency.elements.website.value.trim();
        output.textContent = '';
        fallback.hidden = true;
        if (website) return;
        if (!company || !task) {
            output.textContent = 'Укажите компанию и задачу — этого достаточно, чтобы начать разговор.';
            return;
        }
        const body = `Компания — ${company}\nКонтакт — ${contact || 'не указан'}\nЗадача — ${task}`;
        const mailto = 'mailto:neiroshef@gmail.com?subject=' + encodeURIComponent('Обсудить сайт — ' + company) + '&body=' + encodeURIComponent(body);
        button.disabled = true;
        button.textContent = 'Отправляем…';
        try {
            const response = await fetch('/api/lead', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ company, task, contact })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.ok) throw new Error(data.reason || 'not_sent');
            agency.reset();
            output.textContent = 'Заявка отправлена. Ответим на указанный контакт в рабочее время.';
        } catch (error) {
            fallback.href = mailto;
            fallback.hidden = false;
            output.textContent = 'Серверная отправка сейчас недоступна. Откройте готовое письмо — текст уже заполнен, останется проверить и отправить.';
        } finally {
            button.disabled = false;
            button.textContent = 'Отправить заявку';
        }
    });
}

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
