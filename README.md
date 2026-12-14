# A1-Интернет Эксперт

Статический сайт агентства. Публикуется из корня ветки `main` репозитория [Imperil03/a1](https://github.com/Imperil03/a1) на GitHub Pages. Текущие страницы сохраняют `noindex, nofollow`. Перенос на коммерческий домен, подключение CMS и открытие для поиска требуют отдельного решения.

| Страница | Где редактировать |
|---|---|
| [Главная](https://imperil03.github.io/a1/) | [index.html](index.html) вне границ общих блоков и [home.css](assets/css/home.css) |
| [О компании](https://imperil03.github.io/a1/about_us/) | [about_us/index.html](about_us/index.html) вне границ общих блоков и [about-scenes.css](assets/css/about-scenes.css) |
| [Отзывы](reviews/index.html) | [Письма](tools/review-letters.json), [площадки и отзывы](tools/reviews.json), [шаблон](tools/components/reviews-page.html.in) и [правила раздела](docs/pages/reviews.md). HTML собирается через `tools/site.py`. |
| [Вакансии](careers/index.html) | [Открытые позиции](tools/careers.json), [шаблон](tools/components/careers.html.in), [профили команды](tools/team.json) и [особенности отклика](docs/pages/careers.md). HTML собирается через `tools/site.py`. |
| [Кейсы](cases/index.html) | [Проекты](tools/components/cases.json), [каталог](tools/components/cases-page.html.in), [страница проекта](tools/components/case-detail.html.in) и [правила](docs/pages/cases.md). Данные общие для каталога, главной и услуг. |
| [Блог](blog/index.html) | [Рубрики и карточки](tools/blog.json), [сотрудники](tools/team.json), [тексты статей](tools/blog/), [шаблоны](tools/components/blog.html.in) и [правила раздела](docs/pages/blog.md). Каталог, статьи и профили авторов собирает `tools/site.py`. |
| [Разработка сайтов](https://imperil03.github.io/a1/razrabotka-sajtov/) | [Данные услуги](tools/services/razrabotka-sajtov.json) и [единый шаблон](docs/pages/service-template.md). HTML страницы целиком генерируется. |
| [SEO-продвижение](https://imperil03.github.io/a1/seo/) | [Данные услуги](tools/services/seo.json) и [особенности страницы](docs/pages/seo-promotion.md). Стоимость каждого формата указана в его карточке. |
| [Контекстная реклама](https://imperil03.github.io/a1/kontekstnaya-reklama/) | [Данные услуги](tools/services/kontekstnaya-reklama.json) и [особенности страницы](docs/pages/contextual-advertising.md). HTML собирается тем же шаблоном. |
| [Комплексный интернет-маркетинг](https://imperil03.github.io/a1/complex-marketing/) | [Данные услуги](tools/services/complex-marketing.json) и [состав страницы](docs/pages/complex-marketing.md). HTML собирается общим шаблоном. |
| [Цены](https://imperil03.github.io/a1/prices/) | [Тексты и цены](tools/prices.json), [шаблон](tools/components/prices.html.in) и [правила каталога](docs/pages/prices.md). HTML собирается через `tools/site.py`. |
| [Контакты](kontakty/index.html) | [Офисы и каналы связи](tools/components/offices.json), [шаблон и реквизиты](tools/components/contacts.html.in) и [порядок офисов](docs/pages/contacts.md). HTML собирается через `tools/site.py`. |
| Остальные действующие разделы | `prototype/` до поэтапного переноса. Разделы используют прежнюю тему. |

## Продолжение работы на другом компьютере

Прочитайте [AGENTS.md](AGENTS.md) и [DESIGN.md](DESIGN.md). Для новой услуги начните с [правил шаблона](docs/pages/service-template.md) и [решений по разработке сайтов](docs/pages/web-development.md). История переписки и рабочие папки с другого компьютера для сборки не требуются.

Для первого запуска склонируйте репозиторий и перейдите в него.

```powershell
git clone https://github.com/Imperil03/a1.git
Set-Location a1
```

Если копия уже есть, проверьте `git status -sb`, выполните `git fetch origin main` и сравните `git log --oneline --left-right HEAD...origin/main`. Сохраните незавершённые изменения в других копиях и ветках.

Если репозиторий клонировали только для одной рабочей ветки, `git fetch origin main` может обновить лишь `FETCH_HEAD`. Сравните `git rev-parse origin/main` с первым полем `git ls-remote origin refs/heads/main`. Если значения расходятся или локальной ссылки нет, получите её явно и повторите сравнение веток.

```powershell
git fetch origin refs/heads/main:refs/remotes/origin/main
git log --oneline --left-right HEAD...origin/main
```

После сверки в чистой копии на `main` без собственных коммитов выполните `git merge --ff-only origin/main`.

## Сборка и проверка

Достаточно Python 3.10 или новее со стандартной библиотекой. Команды выполняются из корня. Для первого знакомства с готовой копией можно начать со второй команды.

```powershell
python -B tools/site.py
python -B tools/site.py --check
python -B tools/check_site.py
python -B tools/test_services.py
```

1. Сборщик обновляет HTML, общие компоненты, версии ресурсов и палитру старой темы. В Git входят и исходные данные, и результат сборки. GitHub Pages отдаёт готовые файлы.
2. `--check` выявляет расхождения без записи.
3. Проверка сайта находит битые локальные ссылки, якоря, ссылки на SVG, повторы идентификаторов, подключений и одинаковых файлов. Отдельно проверяются забытые файлы в каталогах стилей и скриптов. Для услуг проверяются H1, слоган, меню, разделы и подписи иллюстраций.
4. Тесты собирают услуги по данным проекта и отдельно проверяют вложенный адрес, другое число этапов, необязательные блоки и ошибки входных данных.

## Локальный просмотр

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Откройте [главную](http://127.0.0.1:4173/), [разработку сайтов](http://127.0.0.1:4173/razrabotka-sajtov/), [SEO-продвижение](http://127.0.0.1:4173/seo/), [контекстную рекламу](http://127.0.0.1:4173/kontekstnaya-reklama/) и [о компании](http://127.0.0.1:4173/about_us/). Для загрузки внешних символов SVG, модулей и видео используйте HTTP. Если порт занят, выберите свободный.

## Устройство проекта

Адрес услуги совпадает с путём её JSON относительно `tools/services/` без расширения. На GitHub Pages это, например, `/a1/seo/`. Старые адреса четырёх услуг в `preview/` сохраняются как перенаправления. Параметры и якоря переносит [redirect.js](assets/js/redirect.js).

В шапке три услуги, на главной четыре карточки. Комплексный маркетинг убран только из компактного меню. [Порядок работы с меню и сохранённым каталогом](docs/pages/service-template.md#меню-услуг) одинаков для обеих тем.

- [tools/site.py](tools/site.py) — единая точка сборки. [tools/assembly.py](tools/assembly.py) отвечает за пути, данные и версии, [tools/service.py](tools/service.py) за разделы услуг. Новые JSON в [tools/services/](tools/services/) подхватываются автоматически.
- [tools/components/](tools/components/) — шапка, подвал, кейсы, контакты и шаблоны услуг. Для главной и страницы компании границы общих фрагментов в HTML отмечены комментариями. Ручные правки внутри границ сотрутся при сборке.
- [tools/team.json](tools/team.json) и [tools/reviews.json](tools/reviews.json) — сотрудники, профили, площадки и отзывы. Вывод формируют `tools/team.py` и `tools/reviews.py`. Пересобирайте всё через `tools/site.py`. Логотипы и сертификаты берутся из `tools/components/proof.json`.
- В [assets/css/](assets/css/) общие переменные и сетка находятся в `base.css`. Главная и услуги используют один [шаблон «Наши кейсы»](tools/components/cases.html.in) и `showcase.css`. Стили обложек в `project-cover.css` общие также для каталога и страниц проектов.
- Общие стили и сценарии услуг находятся в `service.css` и `service.js`. По составу разделов сборщик добавляет нужные модули. Правила описаны в [шаблоне услуг](docs/pages/service-template.md).
- [tools/prototype.py](tools/prototype.py) обслуживает прежнюю тему и её навигацию. `prototype/index.html` ведёт к главной, `prototype/company/about/` и `preview/company/about/` — к `about_us/`, а `prototype/company/careers/` — к [вакансиям](http://127.0.0.1:4173/careers/). Старые адреса сохраняются для действующих ссылок.
- [docs/](docs/) — инструкции, согласованные решения и брифы для будущих страниц. Для городских версий действует [SEO-архитектура](docs/seo-architecture.md).

## Изображения и видео

Шапка подбирает версию логотипа по ширине окна и плотности экрана. Исходники `assets/a1-test-mark.svg` и `assets/a1-test-lockup.svg` остаются для сильного увеличения. У составных обложек в `assets/project-led/` исходный передний план имеет размер 1080 × 720. Для маленьких карточек браузер может выбрать копию шириной 270 px. Фоны сохраняют исходную геометрию.

В карточках услуг на главной используются миниатюры персонажей шириной 264 px. Для первого экрана каждой услуги остаётся исходный WebP шириной 528 px. Если изменились только персонажи, достаточно запустить `node tools/prepare-media.cjs --characters-only` и `python -B tools/site.py`.

Готовые размеры входят в репозиторий. Только после замены исходников этих изображений установите Sharp в локальную папку и обновите файлы из корня проекта.

```powershell
npm install --prefix .tmp --no-save sharp@0.34.2
node tools/prepare-media.cjs
python -B tools/site.py
```

На главной и страницах услуг сборщик даёт высокий приоритет постеру первого экрана. Видеофайл запрашивает плеер при показе. При обновлении роликов сохраняйте монтаж, звук, размеры и частоту кадров. У MP4 блок `moov` должен идти перед `mdat` для быстрого начала воспроизведения.

## Отдельная сборка сцены футера

Для изменения сцены нужны Node.js и npm. Из [tools/footer-critter/](tools/footer-critter/) выполните `npm ci` и `npm run build`. Из корня выполните `python -B tools/site.py`, чтобы обновить версию модуля в подвале. Сохраните загрузчик, резервное изображение и лицензии.

## Проверка выпуска

Проверьте тексты, переходы, мобильное меню, видео, клавиатуру, ограничение движения, галереи, раскрытия и подвал. Для общих компонентов откройте все затронутые страницы. До отправки проверьте `git diff --check`, состав коммита и свежесть `origin/main`. После отправки сверьте коммит на GitHub и содержимое опубликованных адресов, включая версии CSS, JS и SVG. Укажите в отчёте, что проверено локально и что подтверждено на Pages.
