# Как Telegram открывает чат мастерицы с текстом о выбранном мишке?

Для кнопки «Хочу забрать домой» подходит `https://t.me/<username>?text=<draft_text>`. Подставляем публичное имя личного аккаунта мастерицы без `@`. Если покупатель может писать в этот чат, Telegram вставит текст в поле ввода. Покупатель может изменить его и сам нажимает «Отправить». По клику на сайте нельзя считать сообщение отправленным. [Telegram о ссылках на аккаунты](https://core.telegram.org/api/links#public-username-links) и [переходе в чат](https://telegram.org/faq#q-how-does-t-me-work).

Параметр `profile` откроет [профиль](https://core.telegram.org/api/links#public-username-links). Ссылка [`t.me/share/url`](https://core.telegram.org/api/links#share-links) предложит выбрать получателя. Оба варианта для этой кнопки не подходят.

## Как передать имя и адрес мишки

Вымышленный пример для страницы с собственным адресом. Кодируем весь черновик один раз как значение `text`. Так [encodeURIComponent](https://tc39.es/ecma262/multipage/global-object.html#sec-encodeuricomponent-uricomponent) сохраняет кириллицу в UTF-8, а знаки `&` и `#` внутри адреса остаются частью сообщения.

```js
const username = 'example_bear_maker'
const bear = 'Лёва'
const page = 'https://example.org/bears/leva'
const draft = `Здравствуйте! Хочу забрать домой мишку «${bear}». Он свободен?\n${page}`
const link = `https://t.me/${username}?text=${encodeURIComponent(draft)}`
```

[По правилам Telegram](https://core.telegram.org/api/links#public-username-links) клиент проверяет UTF-8, добавляет пробел перед начальным `@` и обрезает текст до `message_length_max` кодовых точек. Поэтому лучше использовать короткий текст и прямой адрес мишки.

## Если приложения нет

На [iOS](https://developer.apple.com/documentation/Xcode/allowing-apps-and-websites-to-link-to-your-content) и [Android](https://developer.android.com/training/app-links/about) без приложения HTTPS-ссылка ведёт на веб-страницу `t.me`. У Telegram есть [веб-клиенты](https://telegram.org/apps#web-apps), но [описание ссылки](https://core.telegram.org/api/links#public-username-links) не гарантирует автоматический переход в них или сохранение черновика после входа. Для обсуждения предлагаю оставить на странице доступными для копирования публичное имя мастерицы и текст с адресом мишки.

## Что проверить вручную перед запуском

Проверки на устройствах пока не проводились.

1. В Safari на iPhone и Chrome на Android открыть по очереди двух мишек с аккаунта вне контактов мастерицы. Убедиться, что открывается нужный чат, можно написать, черновик соответствует выбранному мишке, ничего не отправилось автоматически.
2. Проверить обратную ссылку из черновика и повторный переход при уже набранном сообщении. Уточнить, что происходит с прежним черновиком.
3. Повторить без приложения. Зафиксировать, что предлагает страница, доступен ли переход в Telegram Web, сохранились ли получатель и текст после входа и можно ли восстановить их вручную.
