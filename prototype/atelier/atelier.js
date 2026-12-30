// Прототип. Четыре варианта мастерской на одной странице, ?variant=A, B, C или D.
const app = document.querySelector('#app');
const panel = document.querySelector('#switcher');
const modal = document.querySelector('#modal');
const query = new URLSearchParams(location.search);
const names = ['Портрет', 'Коллекция', 'Письмо', 'Мастерская'];
const keys = ['A', 'B', 'C', 'D'];
let variant = keys.includes(query.get('variant')) ? query.get('variant') : 'D';
let count = [0, 1, 3, 5].includes(Number(query.get('count') ?? 3))
  ? Number(query.get('count') ?? 3)
  : 3;
let current = 0,
  photo = 0,
  local = false,
  filter = false;
const bears = window.exampleBears;
const pen = `<svg aria-hidden="true" width="55" height="46" viewBox="0 0 65 50" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><path d="M5 40C20 39 15 16 5 26S19 53 38 32 48 8 42 13 55 28 62 17"/><path d="M21 43Q48 6 52 6C59 3 54 13 21 43Z" fill="var(--paper)"/><path d="m49 13 3-4M48 11l2 1"/></svg>`;
const sprig = `<svg class="sprig" aria-hidden="true" viewBox="0 0 90 95" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 86Q45 67 53 25M27 75Q39 50 24 39M31 71Q51 53 73 55M39 58Q34 33 43 21M41 59Q58 55 69 33M22 80Q5 54 15 46Q26 56 22 80ZM18 83Q41 66 51 78Q36 91 18 83ZM45 61Q71 68 77 51Q53 47 45 61ZM41 56Q28 31 45 16Q49 32 41 56Z"/><g id="blossom"><path d="M56 22C39 17 48 6 55 15C53 1 67 6 60 16C71 5 75 20 62 20C74 27 61 35 58 23C54 35 43 27 56 22Z"/><circle cx="58" cy="19" r="2"/></g><use href="#blossom" transform="translate(31 22) scale(.7)"/><use href="#blossom" transform="translate(-18 22) scale(.7)"/></svg>`;
const arrow =
  '<svg aria-hidden="true" width="25" height="16" viewBox="0 0 25 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 8h22m-7-7 7 7-7 7"/></svg>';
const list = () => bears.slice(0, count || 3).map((_, i) => i);
const sold = (i) => count === 0 || (count >= 3 && i === count - 1);
const name = (i) => bears[i][0];
const price = (i) => `${bears[i][1]} ₽`;
function picture(i, p = 0) {
  const alt =
    i < 0
      ? 'Швейный стол в мастерской'
      : `${name(i)}${['', ' в профиль', ', крупный план'][p]}`;
  if (local && i === 0)
    return `<span class="picture real"><img src="local/${[1, 0, 2][p]}.jpg" alt="${alt}"></span>`;
  const baseCell = i === 0 ? p : i - 1;
  const cell = i === -1 ? 3 : baseCell;
  return `<span class="picture sample pos${cell}"><img alt="${alt}" src="${i > 0 ? 'friends' : 'first'}.png"></span>`;
}
function status(i) {
  return `<span class="state ${sold(i) ? 'sold' : ''}">${sold(i) ? 'Уже дома' : 'Ищет дом'}</span>`;
}
function info(i) {
  const cost = sold(i) ? '' : `<strong>${price(i)}</strong>`;
  return `<div class="info">${cost}<span>${bears[i][2]} см</span>${status(i)}</div>`;
}
function card(i) {
  return `<a class="card" href="#${bears[i][4]}">${picture(i)}<div class="cardline"><h3>${name(i)}</h3>${arrow}</div>${info(i)}</a>`;
}
const about = `<section id="about">${picture(-1)}<div><div class="eyebrow">О мастерице</div><h2>Меня зовут Анфиса</h2><p>Я шью мишек Тедди вручную, каждого в единственном экземпляре. Мой любимый момент — когда пришиваю ушки. Иногда достаточно подвинуть одно на пару стежков, и у мишки появляется совсем другой характер.</p><em>Анфиса</em></div></section>`;
const welcome = () =>
  `<div class="empty"><h2>Все мишки уже дома</h2><p>Пока я шью новых мишек, загляните в альбом тех, кто уже нашёл дом.</p></div>`;
const heart = `<svg class="heart" aria-hidden="true" viewBox="0 0 48 50"><path d="M26 45C20 35 4 22 4 13C4 2 16 1 22 18C30-3 44 0 41 11C38 21 29 33 26 45Z" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const logo = `<span class="signature">Anfisa<span>Soul Bears</span></span><svg aria-hidden="true" viewBox="0 0 70 70" width="53" height="53" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M13 25C-4 15 12-3 23 13Q35 8 47 13C57-2 73 15 58 24C76 78-5 78 13 25Z"/><path d="M14 25L17 20M58 24L55 20M35 43V48Q31 54 27 49M35 48Q39 54 43 49"/><g fill="currentColor" stroke="none"><circle cx="25" cy="33" r="3"/><circle cx="45" cy="33" r="3"/><path d="M28 40C28 35 42 35 42 40S28 49 28 40Z"/></g></svg>`;
function albumCards(ids) {
  return `<div class="scraps">${ids.map(card).join('')}</div>`;
}
function archive() {
  return `<section class="archive">${welcome()}${albumCards(list())}</section>${about}`;
}
function variantD() {
  const i = current;
  const more = list().filter((n) => n !== i);
  const collection = more.length
    ? `<section class="companions"><h2>Ещё мишки ${heart}</h2>${albumCards(more)}</section>`
    : '';
  const paging = more.length
    ? `<div class="pager"><button data-step="-1" aria-label="Предыдущий мишка">${arrow}</button><span>0${i + 1} / 0${list().length}</span><button data-step="1" aria-label="Следующий мишка">${arrow}</button></div>`
    : '';
  const caption =
    local && i === 0
      ? 'Для Розали я связала маленький цветок. Узнаете его по лепесткам цвета спелой малины.'
      : bears[i][3];
  return `<section class="desk"><div class="spread">
<div class="print"><a href="#${bears[i][4]}">${picture(i)}${heart}</a>${paging}</div>
<div class="note"><div class="eyebrow">Мишки Тедди ручной работы</div>
<h1>${name(i)} ${heart}</h1>${info(i)}
<p>${caption}</p>
<a class="cta" href="#${bears[i][4]}">Рассмотреть ${arrow}</a>
</div></div></section>${collection}${about}`;
}
function home() {
  if (!count) return archive();
  return { A: variantA, B: variantB, C: variantC, D: variantD }[variant]();
}
function variantA() {
  const i = current;
  const pager =
    list().length > 1
      ? `<div class="pager"><button aria-label="Предыдущий мишка" data-step="-1">${arrow}</button><span>0${i + 1} <i></i> 0${list().length}</span><button aria-label="Следующий мишка" data-step="1">${arrow}</button></div>`
      : '';
  const others =
    count === 1
      ? ''
      : `<section class="all"><h2>Все мишки</h2><div class="grid">${list().map(card).join('')}</div></section>`;
  return `<section class="hero">
<div class="intro"><span class="eyebrow">Мишки Тедди ручной работы</span>
<h1>${name(i)}${sprig}</h1>${info(i)}
<p>${bears[i][3]}</p>
<a class="cta" href="#${bears[i][4]}">${sold(i) ? 'Посмотреть историю' : 'Познакомиться'} ${arrow}</a>
${pager}</div>
<a class="portrait" href="#${bears[i][4]}">${picture(i)}<span class="stamp"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="arc" d="M50,50m-37,0a37,37 0 1,1 74,0a37,37 0 1,1 -74,0"/></defs><text><textPath href="#arc" textLength="230">В ЕДИНСТВЕННОМ ЭКЗЕМПЛЯРЕ • </textPath></text><path d="M50 66C42 57 25 46 37 38Q44 33 50 43Q58 32 65 39C75 49 58 59 50 66Z"/></svg></span></a>
</section>${others}${about}`;
}
function variantB() {
  const filters =
    count > 1
      ? `<div class="filters"><button data-filter="all" aria-pressed="${!filter}">Все · ${count}</button><button data-filter="free" aria-pressed="${filter}">Ищут дом · ${list().filter((i) => !sold(i)).length}</button></div>`
      : '<span>Ручная работа</span>';
  const cards = list()
    .filter((i) => !filter || !sold(i))
    .map((i) =>
      count === 1
        ? `<div>${card(i)}</div><div><p>${bears[i][3]}</p><a href="#rosalie" class="cta">Познакомиться ${arrow}</a></div>`
        : card(i),
    )
    .join('');
  return `<section class="catalog"><div class="cataloghead"><h1>Мишки Тедди</h1>${filters}</div>
<div class="grid ${count === 1 ? 'solo' : ''}">${cards}</div></section>${about}`;
}
function variantC() {
  const entries = list()
    .map(
      (i) =>
        `<div class="entry"><a href="#${bears[i][4]}">${picture(i)}</a><div><h3>${name(i)}</h3>${info(i)}<p>${bears[i][3]}</p><a href="#${bears[i][4]}">Рассмотреть ${arrow}</a></div></div>`,
    )
    .join('');
  return `<section class="letter"><div><div class="eyebrow">Письмо из мастерской</div><h1>Здравствуйте!</h1><p>Меня зовут Анфиса. Я шью мишек Тедди и собираю здесь их истории. ${count ? 'Может быть, один из них сегодня уедет домой с вами?' : 'Все мишки уже дома. Оставлю здесь фотографии на память.'}</p><em>С теплом, Анфиса</em></div><a class="snapshot" href="#rosalie">${picture(0, 1)}<span>${name(0)} ${arrow}</span>${info(0)}</a></section>
<section class="album"><h2>Из моего альбома</h2>${entries}</section>${about}`;
}
const selected = () => list().find((i) => location.hash === '#' + bears[i][4]);
function gallery(i) {
  const buttons = [0, 1, 2]
    .map(
      (p) =>
        `<button data-photo="${p}" aria-pressed="${photo === p}" aria-label="Фото ${p + 1}">${picture(i, p)}</button>`,
    )
    .join('');
  const thumbs = i === 0 ? `<div class="thumbs">${buttons}</div>` : '';
  return `<button class="enlarge" data-zoom aria-label="Увеличить фото">${picture(i, photo)}<span>＋</span></button>${thumbs}`;
}
function detail(i) {
  const action = sold(i)
    ? `<p>Этот мишка уже нашёл дом. Я шью каждого в единственном экземпляре.</p><a class="cta" href="#home">К другим мишкам ${arrow}</a>`
    : `<button class="cta" data-chat>Хочу забрать домой ${arrow}</button><small>В Telegram откроется черновик. Вы сами отправите сообщение мастерице.</small><button class="link" data-copy>Скопировать сообщение</button>`;
  return `<a class="back" href="#home">← Все мишки</a><section class="detail"><div id="gallery">${gallery(i)}</div><div class="details"><h1>${name(i)}</h1>${info(i)}
<p>${bears[i][3]}</p>
${action}
</div></section>`;
}
function switcher() {
  if (!['localhost', '127.0.0.1', ''].includes(location.hostname)) return;
  const labels = ['Все дома', '1 мишка', '', '3 мишки', '', '5 мишек'];
  const options = [0, 1, 3, 5]
    .map(
      (n) =>
        `<option value="${n}" ${n === count ? 'selected' : ''}>${labels[n]}</option>`,
    )
    .join('');
  panel.innerHTML = `<button data-move="-1" aria-label="Предыдущий вариант">←</button><button data-board>${variant} · ${names[keys.indexOf(variant)]}</button><button data-move="1" aria-label="Следующий вариант">→</button><select aria-label="Состав витрины">${options}</select><button data-board aria-label="Мудборд" title="Мудборд и данные примера">◐</button>`;
}
function render() {
  const mark = variant === 'D' ? logo : pen + 'Anfisa Soul Bears';
  document.body.className = variant;
  const i = selected();
  app.innerHTML = `<header><a class="brand" href="#home">${mark}</a><nav><a href="#home">Мишки</a><a href="#about">О мастерице</a><button data-help>Как забрать</button></nav></header><main>${i === undefined ? home() : detail(i)}</main>`;
  switcher();
  if (location.hash === '#about')
    document.querySelector('#about').scrollIntoView();
  else window.scrollTo(0, 0);
}
function save() {
  const url = new URL(location.href);
  url.searchParams.set('variant', variant);
  url.searchParams.set('count', count);
  if (selected() === undefined && location.hash !== '#about') url.hash = 'home';
  history.replaceState(null, '', url);
  render();
}
function move(by) {
  variant = keys[(keys.indexOf(variant) + by + keys.length) % keys.length];
  save();
}
function openDialog(body, cls = '') {
  modal.className = cls;
  modal.innerHTML = `<button class="close" aria-label="Закрыть" data-close>×</button>${body}`;
  modal.showModal();
}
function message(i) {
  return `Здравствуйте, Анфиса! Мне понравился мишка ${name(i)}. Подскажите, можно ли забрать домой? https://example.com/bears/${bears[i][4]}`;
}
function board() {
  const swatches = ['--paper', '--ink', '--accent', '--leaf']
    .map(
      (t) =>
        `<span style="--swatch:var(${t})">${getComputedStyle(document.body).getPropertyValue(t)}</span>`,
    )
    .join('');
  openDialog(
    `<div class="eyebrow">Мудборд · ${variant}</div><h2>${names[keys.indexOf(variant)]}</h2><p>${{ A: 'Портрет в овальной рамке, вышитое сердечко и имя крупным кеглем. Сначала взгляд, затем история.', B: 'Разворот выставочного каталога. Сравниваем лица, размеры и цены на одном экране.', C: 'Письмо на льняной бумаге и фотокарточки с подписями от руки. Знакомимся через голос мастерицы.', D: 'Как в альбоме Анфисы. Снимок на рабочем столе, записка на кремовой бумаге и сердечко от руки рядом с именем.' }[variant]}</p><div class="samples">${picture(0, 2)}${picture(-1)}${picture(1)}</div><div class="colors">${swatches}</div><h3>${variant === 'D' ? 'Розали · Marck Script' : 'Розали · Cormorant Garamond'}</h3><p>Текст — ${variant === 'D' ? 'Lora' : 'Manrope'}. <em>Подписи — ${variant === 'D' ? 'Marck Script' : 'Caveat'}.</em></p><small>${local ? 'Три кадра Розали загружены локально. Остальные изображения созданы для примера.' : 'Все изображения созданы для примера.'} Имена, цены, размеры, истории и доступность вымышлены.</small>`,
  );
}
let startX = 0;
app.addEventListener(
  'touchstart',
  (e) => {
    startX = e.touches[0].clientX;
  },
  { passive: true },
);
app.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  if (selected() === 0 && e.target.closest('#gallery') && Math.abs(dx) > 45) {
    photo = (photo + (dx < 0 ? 1 : 2)) % 3;
    document.querySelector('#gallery').innerHTML = gallery(0);
  }
});
async function handleDetail(d, b, i) {
  if ('photo' in d) {
    photo = Number(d.photo);
    document.querySelector('#gallery').innerHTML = gallery(i);
  }
  if ('zoom' in d) openDialog(picture(i, photo), 'zoom');
  if ('chat' in d)
    openDialog(
      `<div class="eyebrow">Прототип · Telegram</div><h2>Чат с Анфисой</h2><label>Черновик<textarea rows="5" readonly>${message(i)}</textarea></label><button class="cta" data-copy>Скопировать сообщение</button><small>Это пример перехода. Telegram не открывается, сообщение не отправлено.</small>`,
    );
  if ('copy' in d) {
    try {
      await navigator.clipboard.writeText(message(i));
      b.textContent = 'Сообщение скопировано';
    } catch {
      openDialog(
        `<label>Скопируйте текст вручную<textarea readonly rows="6">${message(i)}</textarea></label>`,
      );
      modal.querySelector('textarea').select();
    }
  }
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  const i = selected();
  if ('move' in d) move(Number(d.move));
  if ('step' in d) {
    current = (current + Number(d.step) + list().length) % list().length;
    render();
  }
  if ('board' in d) board();
  if ('filter' in d) {
    filter = d.filter === 'free';
    render();
  }
  if ('help' in d)
    openDialog(
      '<h2>Как забрать мишку</h2><p>Выберите мишку и нажмите «Хочу забрать домой». В Telegram проверьте черновик и отправьте его мне.</p><p>Я подтвержу, что мишка свободен, и мы договоримся об оплате и доставке по России. Сам переход в чат ничего за вами не закрепляет.</p>',
    );
  handleDetail(d, b, i);
  if ('close' in d) modal.close();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal || modal.className === 'zoom') modal.close();
});
panel.addEventListener('change', (e) => {
  count = Number(e.target.value);
  current = 0;
  photo = 0;
  filter = false;
  save();
});
window.addEventListener('hashchange', () => {
  photo = 0;
  render();
});
window.addEventListener('keydown', (e) => {
  if (
    modal.open ||
    panel.hidden ||
    !panel.children.length ||
    e.target.closest('input,textarea,select,[contenteditable]') ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if (['ArrowRight', 'ArrowLeft'].includes(e.key))
    move(e.key === 'ArrowRight' ? 1 : -1);
});
const probe = new Image();
probe.onload = () => {
  local = true;
  render();
};
probe.onerror = () => render();
probe.src = 'local/1.jpg';
