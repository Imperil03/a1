# Вечерняя панорама двух городов

Ролик для страницы [«Контакты»](../../docs/pages/contacts.md). Слева помещены югорский мост через Обь и сургутская школа с часами. Справа видны Мост Влюблённых, набережная Туры и монастырь. География двух городов совмещена художественно. Ориентиры сверены по [фотографии моста](https://commons.wikimedia.org/wiki/File:Yugra_Bridge.jpg), [порталу Югры](https://leto.visitugra.ru/) и [материалам Visit Tyumen](https://visittyumen.ru/places/most-vlyublyennykh/).

Базовый рисунок и постер — [two-cities.webp](../../assets/contacts/two-cities.webp). Описание для Imagegen и источники ориентиров сохранены [вместе с ним](../../assets/contacts/two-cities.webp.json). В кадре неподвижная камера. [scene.js](scene.js) задаёт геометрию, свет, движение катера и отражённой модели. [river.frag](river.frag) рассчитывает поверхность воды, кильватерный след, свет фар, переход к ночи и сияние. Координаты заданы для постера 1536 × 1024. При замене рисунка нужно скорректировать положение воды и мостов.

## Повторный рендер

При обычной сборке достаточно Python и готовых файлов. Для изменения фильма нужны Node.js, Playwright с Chromium, WebGL 2, Three.js 0.187 и FFmpeg с libx264. В корне проекта выполните следующие команды. Если подходящие зависимости уже установлены, можно сразу использовать их пути.

```powershell
npm install --prefix .tmp/film-tools playwright three@0.187.0
& ./.tmp/film-tools/node_modules/.bin/playwright.cmd install chromium
$env:NODE_PATH = (Resolve-Path .tmp/film-tools/node_modules).Path
$env:THREE_DIR = (Resolve-Path .tmp/film-tools/node_modules/three/build).Path
node tools/contacts-film/render.cjs 0 4 8 12
node tools/contacts-film/render.cjs
python -B tools/site.py
```

Первая команда рендера выводит отдельные кадры в `.tmp/` по указанным секундам. Без аргументов создаются два зацикленных MP4 в `assets/contacts/` длительностью 16 секунд при 30 кадрах в секунду, 1296 × 864 и 720 × 480. Путь к установленному браузеру можно передать через `CHROME_EXE`, к FFmpeg через `FFMPEG`. Для повторного использования зависимостей футера по умолчанию проверяется `tools/footer-critter/node_modules/three/build`.

На сайте загружается одна версия фильма. До 759 px включительно используется мобильная. В режиме уменьшенного движения и экономии трафика воспроизведение начинается только вручную. Прокрутка за границу экрана или скрытие вкладки приостанавливает видео. Ручная пауза сохраняется при возвращении.
