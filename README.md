# A1-Интернет Эксперт

Статический сайт агентства. Публикуется из корня ветки `main` репозитория [Imperil03/a1](https://github.com/Imperil03/a1) на GitHub Pages. Текущие страницы сохраняют `noindex, nofollow`. Перенос на коммерческий домен, подключение CMS и открытие для поиска требуют отдельного решения.

**Если открываете проект впервые**, начните с [AGENTS.md](AGENTS.md) и [инструкции для другого компьютера](#продолжение-работы-на-другом-компьютере). [PRODUCT.md](PRODUCT.md) описывает аудиторию, [DESIGN.md](DESIGN.md) — общие правила интерфейса. Готовые страницы и медиа уже в Git. Для локального просмотра и проверки достаточно Python 3.10 или новее.

## Карта исходников

| Страница | Где редактировать |
|---|---|
| [Главная](https://imperil03.github.io/a1/) | [Решения по блокам и проверка](docs/pages/home.md), [index.html](index.html) вне вставок сборщика, [home.css](assets/css/home.css), [home.js](assets/js/home.js) |
| [О компании](https://imperil03.github.io/a1/about_us/) | [about_us/index.html](about_us/index.html) вне границ общих блоков и [about-scenes.css](assets/css/about-scenes.css) |
| [Отзывы](reviews/index.html) | [Письма](tools/review-letters.json), [площадки и отзывы](tools/reviews.json), [шаблон](tools/components/reviews-page.html.in) и [правила раздела](docs/pages/reviews.md). HTML собирается через `tools/site.py`. |
| [Вакансии](careers/index.html) | [Открытые позиции](tools/careers.json), [шаблон](tools/components/careers.html.in), [профили команды](tools/team.json) и [особенности отклика](docs/pages/careers.md). HTML собирается через `tools/site.py`. |
| [Кейсы](cases/index.html) | [Проекты каталога](tools/components/cases.json), [подборки для главной, услуг и каталога](tools/components/case-gallery.json), [каталог](tools/components/cases-page.html.in), [страница проекта](tools/components/case-detail.html.in) и [правила](docs/pages/cases.md). |
| [Блог](blog/index.html) | [Рубрики и карточки](tools/blog.json), [сотрудники](tools/team.json), [тексты статей](tools/blog/), [шаблоны](tools/components/blog.html.in) и [правила раздела](docs/pages/blog.md). Каталог, статьи и профили авторов собирает `tools/site.py`. |
| [Разработка сайтов](https://imperil03.github.io/a1/razrabotka-sajtov/) | [Данные услуги](tools/services/razrabotka-sajtov.json) и [единый шаблон](docs/pages/service-template.md). HTML страницы целиком генерируется. |
| [SEO-продвижение](https://imperil03.github.io/a1/seo/) | [Данные услуги](tools/services/seo.json) и [особенности страницы](docs/pages/seo-promotion.md). Стоимость каждого формата указана в его карточке. |
| [Контекстная реклама](https://imperil03.github.io/a1/kontekstnaya-reklama/) | [Данные услуги](tools/services/kontekstnaya-reklama.json) и [особенности страницы](docs/pages/contextual-advertising.md). HTML собирается тем же шаблоном. |
| [Комплексный интернет-маркетинг](https://imperil03.github.io/a1/complex-marketing/) | [Данные услуги](tools/services/complex-marketing.json) и [состав страницы](docs/pages/complex-marketing.md). HTML собирается общим шаблоном. |
| [Цены](https://imperil03.github.io/a1/prices/) | [Тексты и цены](tools/prices.json), [шаблон](tools/components/prices.html.in) и [правила каталога](docs/pages/prices.md). HTML собирается через `tools/site.py`. |
| [Контакты](kontakty/index.html) | [Офисы и каналы связи](tools/components/offices.json), [шаблон и реквизиты](tools/components/contacts.html.in) и [порядок офисов](docs/pages/contacts.md). HTML собирается через `tools/site.py`. |
| [Прототип до дизайна](https://imperil03.github.io/a1/prototype/) | 16 самостоятельных страниц в `prototype/`. Снимок от [1 сентября 2026 года](https://github.com/Imperil03/a1/tree/4c852b69f091536932962a528a104f84ead948d6/prototype). |

## Продолжение работы на другом компьютере

Работайте из корня Git-репозитория, где рядом находятся `AGENTS.md`, `index.html`, `assets/` и `tools/site.py`. Для главной есть [карта блоков](docs/pages/home.md). Для услуги начните с [правил шаблона](docs/pages/service-template.md) и [решений по разработке сайтов](docs/pages/web-development.md). История переписки, локальные макеты и папки с другого компьютера для сборки не требуются.

Для первого запуска склонируйте репозиторий и перейдите в него.

```powershell
git clone --branch main https://github.com/Imperil03/a1.git
Set-Location a1
```

Если копия уже есть, сначала проверьте её состояние. Параллельно могут обновляться страницы и общие компоненты.

```powershell
git status -sb
git fetch origin main
git rev-parse origin/main
git ls-remote origin refs/heads/main
git log --oneline --left-right HEAD...origin/main
```

Если репозиторий клонировали только для одной рабочей ветки, `git fetch origin main` может обновить лишь `FETCH_HEAD`. Сравните `git rev-parse origin/main` с первым полем `git ls-remote origin refs/heads/main`. Если значения расходятся или локальной ссылки нет, получите её явно и повторите сравнение веток.

```powershell
git fetch origin refs/heads/main:refs/remotes/origin/main
git log --oneline --left-right HEAD...origin/main
```

В выводе `git log` знак `<` отмечает собственные коммиты текущей ветки, `>` — новые коммиты в `origin/main`. Пустой вывод означает совпадение коммитов. Незакоммиченные изменения видны отдельно в `git status -sb`.

- В чистой ветке `main`, которая только отстаёт, выполните `git merge --ff-only origin/main`.
- Если есть свои правки или коммиты, сохраните их в своей ветке. Для отдельной задачи можно начать чистую рабочую ветку от `origin/main`. Не откатывайте чужие изменения ради совпадения с более старой копией.
- Перед первой правкой выполните `python -B tools/site.py --check`. Так можно отличить исходное расхождение сборки от последствий своих изменений.

## Сборка и проверка

Команды выполняются из корня. В Windows вместо `python` можно использовать `py -3`, в macOS и Linux — `python3`. Для проверки готовой копии без перезаписи HTML начните со второй команды.

```powershell
python -B tools/site.py
python -B tools/site.py --check
python -B tools/check_site.py
python -B tools/test_services.py
git diff --check
git diff --cached --check
```

1. Сборщик обновляет HTML, общие компоненты и версии ресурсов готового сайта. В Git входят и исходные данные, и результат сборки. GitHub Pages отдаёт готовые файлы.
2. `--check` выявляет расхождения без записи.
3. Проверка сайта находит битые локальные ссылки, якоря, ссылки на SVG, повторы идентификаторов, подключений и одинаковых файлов. Отдельно проверяются забытые файлы в каталогах стилей и скриптов. Для услуг проверяются H1, слоган, меню, разделы и подписи иллюстраций.
4. Несмотря на название, `tools/test_services.py` проверяет также главную, меню, контакты, кейсы, прайс и другие общие компоненты. Для услуг проверяются вложенные адреса, разное число этапов, необязательные блоки и ошибки входных данных.

## Локальный просмотр

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Откройте [главную](http://127.0.0.1:4173/), [разработку сайтов](http://127.0.0.1:4173/razrabotka-sajtov/), [SEO-продвижение](http://127.0.0.1:4173/seo/), [контекстную рекламу](http://127.0.0.1:4173/kontekstnaya-reklama/) и [о компании](http://127.0.0.1:4173/about_us/). Для загрузки внешних символов SVG, модулей и видео используйте HTTP. Если порт занят, выберите свободный.

## Устройство проекта

Адрес услуги совпадает с путём её JSON относительно `tools/services/` без расширения. На GitHub Pages это, например, `/a1/seo/`. Старые адреса четырёх услуг в `preview/` сохраняются как перенаправления. Параметры и якоря переносит [redirect.js](assets/js/redirect.js).

Ссылки на услуги открывают разработку сайтов, SEO-продвижение и контекстную рекламу. У остальных направлений стоит заглушка `#`. Четвёртая карточка на главной и сама страница комплексного маркетинга сохранены. [Порядок работы с меню и сохранённым каталогом](docs/pages/service-template.md#меню-услуг) относится к готовому сайту.

- [tools/site.py](tools/site.py) — единая точка сборки. [tools/assembly.py](tools/assembly.py) отвечает за пути, данные и версии, [tools/service.py](tools/service.py) за разделы услуг. Новые JSON в [tools/services/](tools/services/) подхватываются автоматически.
- [tools/components/](tools/components/) — шапка, подвал, кейсы, контакты и шаблоны услуг. На главной и странице компании сборщик заменяет фрагменты между комментариями `shared:…` и `/shared:…`, а также `team:begin` и `team:end`, `reviews:begin` и `reviews:end`. Ручные правки внутри этих границ сотрутся.
- [offices.json](tools/components/offices.json) — общие контакты готового сайта. Из него [office_data()](tools/assembly.py) получает адреса, телефон, почту и ссылки на MAX и Telegram. Основной канал для заявки — MAX Эдуарда Буторина. [contact.json](tools/components/contact.json) задаёт текст для каждого варианта блока обсуждения. Изменение текста одной кнопки не требует замены адреса мессенджера.
- [tools/team.json](tools/team.json) и [tools/reviews.json](tools/reviews.json) — сотрудники, профили, площадки и отзывы. Вывод формируют `tools/team.py` и `tools/reviews.py`. Пересобирайте всё через `tools/site.py`. Логотипы и сертификаты берутся из `tools/components/proof.json`.
- В [assets/css/](assets/css/) общие переменные и сетка находятся в `base.css`. Главная и услуги используют один [шаблон «Наши кейсы»](tools/components/cases.html.in) и `showcase.css`. На главной [киноленту](tools/case_gallery.py) оформляют `case-gallery.css` и `case-filmstrip.css`. Обложки оформлены в `project-cover.css`, сетка услуг и каталога — в `case-grid.css`. Порядок карточек и размеры постеров определены в [case_covers.py](tools/case_covers.py).
- Общие стили и сценарии услуг находятся в [service.css](assets/css/service.css) и [service.js](assets/js/service.js). По составу разделов сборщик добавляет нужные модули. [Как устроен первый экран и что проверить на разных размерах окна](docs/pages/service-template.md#первый-экран-с-преимуществами).
- [Готовый сайт](https://imperil03.github.io/a1/) и [исходный прототип](https://imperil03.github.io/a1/prototype/) открываются отдельно. Перенаправления для старых ссылок `preview/` собирает [tools/site.py](tools/site.py). Каталог `prototype/` остаётся без изменений.
- Архив сохраняет исходные тексты, меню и стили. Примерные контакты и пункты без страниц показаны без активных переходов. Для сверки с историей выполните `python -B tools/prototype.py`. Для восстановления добавьте `--restore`. Только этим двум командам нужен коммит `4c852b6` в локальной истории.
- [docs/](docs/) — инструкции, согласованные решения и брифы для будущих страниц. Для городских версий действует [SEO-архитектура](docs/seo-architecture.md).

## Изображения и видео

Значок сайта рисуется из [векторного знака A1](assets/favicon.svg). После его изменения запустите `node tools/prepare-media.cjs --icons-only`, затем `python -B tools/site.py`. Первая команда создаёт [ICO](assets/favicon.ico) в размерах 16, 32 и 48 px и [значок для домашнего экрана](assets/apple-touch-icon.png) 180 × 180 px. Вторая обновляет ссылки с версиями во всех страницах с актуальным дизайном.

В [киноленте главной](docs/pages/cases.md#кинолента-на-главной) браузер выбирает постер шириной 480, 800 или 1280 px. После замены оригиналов в `assets/case-previews/` запустите `node tools/prepare-media.cjs --filmstrip-only` и `python -B tools/site.py`.

Шапка подбирает версию логотипа по ширине окна и плотности экрана. Исходники `assets/a1-test-mark.svg` и `assets/a1-test-lockup.svg` остаются для сильного увеличения. У составных обложек в `assets/project-led/` исходный передний план имеет размер 1080 × 720. Для маленьких карточек браузер может выбрать копию шириной 270 px. Фоны сохраняют исходную геометрию.

В карточках услуг на главной используются миниатюры персонажей шириной 264 px. Для первого экрана каждой услуги остаётся исходный WebP шириной 528 px. Если изменились только персонажи, достаточно запустить `node tools/prepare-media.cjs --characters-only` и `python -B tools/site.py`.

Готовые размеры входят в репозиторий. Только после замены исходников этих изображений установите Sharp в локальную папку и обновите файлы из корня проекта.

```powershell
npm install --prefix .tmp --no-save sharp@0.34.2
node tools/prepare-media.cjs
python -B tools/site.py
```

На главной и страницах услуг сборщик даёт высокий приоритет постеру первого экрана. Видеофайл запрашивает плеер при показе. При обновлении роликов сохраняйте монтаж, звук, размеры и частоту кадров. У MP4 блок `moov` должен идти перед `mdat` для быстрого начала воспроизведения.

Для обновления компактных версий нужен FFmpeg с libx264 и ffprobe. Команда `python -B tools/prepare_video.py` проверяет размеры, частоту, длительность и число кадров. Ключи `--write --only studio.mp4` пересобирают вариант одного исходника, `--write` без `--only` пересобирает все версии. Запускайте эту команду после замены исходного видео, затем выполняйте `python -B tools/site.py` и обычные проверки. Публикуйте исходный ролик и облегчённую пару вместе. Для повседневной сборки сайта FFmpeg не нужен.

## Отдельная сборка сцены футера

Для изменения сцены нужны Node.js и npm. Из [tools/footer-critter/](tools/footer-critter/) выполните `npm ci` и `npm run build`. Из корня выполните `python -B tools/site.py`, чтобы обновить версию модуля в подвале. Сохраните загрузчик, резервное изображение и лицензии.

## Проверка выпуска

1. Проверьте тексты, переходы, мобильное меню, видео, клавиатуру, ограничение движения, галереи, раскрытия и подвал. Для общих компонентов откройте все затронутые страницы.
2. Просмотрите `git status -sb`, `git diff --check`, `git diff --cached --check` и `git diff --cached --stat`. Включите исходники и связанные результаты сборки. Исключите локальные сравнения, временные проверки, мастер-файлы видео и журналы.
3. Перед публикацией по запросу пользователя снова получите `origin/main`. Если в ветке появились параллельные правки, сохраните их и повторите сборку. Для публикации из рабочей ветки сверьте весь список `git log --oneline origin/main..HEAD` и `git diff --stat origin/main...HEAD`. Каждый отправляемый коммит должен относиться к согласованным изменениям.
4. После отправки сверьте `git rev-parse HEAD` и `git ls-remote origin refs/heads/main`. Если ветка уже ушла вперёд, проверьте, что она содержит отправленный коммит. Дождитесь успешного запуска [pages build and deployment](https://github.com/Imperil03/a1/actions) для нужной версии.
5. Откройте затронутые страницы на [GitHub Pages](https://imperil03.github.io/a1/) по обычным адресам без параметров. Сверьте HTML с отправленным коммитом, проверьте ссылки, версии CSS, JS, SVG и медиа. Для услуг повторите [проверку первого экрана](docs/pages/service-template.md#первый-экран-с-преимуществами) на опубликованных страницах.
6. Если видна старая версия, сравните `?v=` в ссылке на изменённый ресурс с версией в собранном HTML. [Сборщик](tools/assembly.py) берёт первые десять знаков SHA-256 содержимого, предварительно заменяя CRLF на LF в CSS, JS и SVG. Для диагностики можно открыть страницу с `?v=<короткий SHA коммита>`. Затем проверьте обычный адрес ещё раз.

В отчёте отделяйте локальную сборку от публикации. После выпуска дайте ссылки на изменённые страницы и успешный запуск GitHub Pages для отправленного коммита. Если правки остались локально, укажите это и дайте ссылки на локальный просмотр.
