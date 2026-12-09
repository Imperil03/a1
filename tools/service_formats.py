"""Approved website formats, homepage-style service rows and the saved demo picker."""
from html import escape
from pathlib import Path
from typing import NamedTuple


class SiteFormat(NamedTuple):
    title: str
    slug: str
    audience: str
    features: str
    price: str
    timing: str
    scene: str


FORMATS = (
    SiteFormat("Корпоративный сайт", "korporativnye-sajty",
        "Для компаний с несколькими направлениями деятельности, услугами или сложным продуктом.",
        "Страницы услуг, информация о компании, кейсы, каталог продукции, формы обращения.",
        "От 100 000 ₽", "Срок — от 8 недель.", "corporate"),
    SiteFormat("Интернет-магазин", "internet-magaziny",
        "Для онлайн-продаж, управления ассортиментом и автоматизации обработки заказов.",
        "Каталог, фильтры, корзина, онлайн-оплата, доставка и интеграции.",
        "От 150 000 ₽", "Срок — от 12 недель.", "shop"),
    SiteFormat("Сайт-каталог", "sajty-katalogi",
        "Для производителей, поставщиков и компаний с большим ассортиментом продукции, которым не обязательно принимать оплату через сайт.",
        "Категории продукции, карточки товаров, характеристики, фильтры и запрос стоимости.",
        "От 150 000 ₽", "Срок — по согласованию.", "catalog"),
    SiteFormat("Лендинг", "landing-page",
        "Для продвижения отдельной услуги, продукта, мероприятия или рекламного предложения.",
        "Презентация предложения, преимущества, условия, формы заявки и аналитика.",
        "От 60 000 ₽", "Срок — от 5 недель.", "landing"),
    SiteFormat("Сайт-визитка", "sajty-vizitki",
        "Компактный сайт для небольших компаний и специалистов.",
        "Информация о компании, основные услуги, примеры работ и контакты.",
        "От 60 000 ₽", "Срок — от 4 недель.", "profile"),
    SiteFormat("Веб-сервисы и порталы", "veb-servisy",
        "Индивидуальная разработка для нестандартных бизнес-задач и автоматизации процессов.",
        "Личные кабинеты, системы бронирования, калькуляторы, корпоративные порталы и образовательные платформы.",
        "Стоимость и сроки рассчитываются индивидуально.", "", "portal"),
)

# Small two-colour symbols use the same 60-unit grid and stroke as the homepage.
FORMAT_SYMBOLS = {
    "corporate": '<rect x="6" y="10" width="48" height="34" rx="3"/><path d="M6 18h48m-40-4h.1m4 0h.1M21 51h18m-9-7v7"/><path class="offer-symbol-accent" d="M21 37V26l9-4 9 4v11m-20 0h22m-15-9v4m8-4v4"/>',
    "shop": '<path d="M13 21h34l3 30H10zm9 2v-7a8 8 0 0 1 16 0v7"/><path class="offer-symbol-accent" d="m23 35 5 5 10-12"/>',
    "catalog": '<rect x="6" y="10" width="48" height="39" rx="3"/><path d="M6 18h48M19 19v29m-9-21h5m-5 7h5m9-10h10v7H24zm14 0h10v7H38zm-14 12h10v7H24z"/><path class="offer-symbol-accent" d="M38 36h10v7H38z"/>',
    "landing": '<rect x="9" y="8" width="42" height="44" rx="3"/><path d="M9 16h42m-34 7h15m-15 6h11m-11 15h26"/><path class="offer-symbol-accent" d="m33 36 10-11m-10 0h10v10"/>',
    "profile": '<rect x="5" y="13" width="50" height="34" rx="3"/><circle cx="19" cy="25" r="4"/><path d="M12 37c1-7 13-7 14 0m6-14h15m-15 6h10"/><path class="offer-symbol-accent" d="M32 36h15"/>',
    "portal": '<rect x="5" y="10" width="50" height="39" rx="3"/><path d="M5 18h50M18 18v31m-9-24h5m-5 7h5m9 9h25"/><path class="offer-symbol-accent" d="m24 35 7-8 6 4 10-9m-7 0h7v7"/>',
}


def development_page_url(prefix, slug):
    path = Path("prototype") / "razrabotka-sajtov" / slug
    if (Path(__file__).resolve().parents[1] / path / "index.html").is_file():
        return f"{prefix}{path.as_posix()}/"
    return None


def render_web_format_rows(prefix):
    rows = []
    for order, item in enumerate(FORMATS):
        detail_url = development_page_url(prefix, item.slug)
        href = escape(detail_url or "#contact-title")
        action = "Подробнее" if detail_url else "Получить предварительную оценку"
        label = escape(f"{item.title} — {action}")
        row_id = f"web-format-{item.scene}"
        if item.timing:
            terms = (f'<span class="offer-price-caption">Стоимость</span><strong>{escape(item.price)}</strong>'
                     f'<span class="format-timing">{escape(item.timing)}</span>')
        else:
            terms = f'<strong class="format-individual">{escape(item.price)}</strong>'
        rows.append(f"""
          <li class="offer" style="--offer-stack-order: {order}">
            <a class="offer-link" href="{href}" aria-label="{label}" aria-describedby="{row_id}-terms" title="{label}">
              <svg class="offer-symbol" viewBox="0 0 60 60" aria-hidden="true" focusable="false">{FORMAT_SYMBOLS[item.scene]}</svg>
              <h3 class="offer-title">{escape(item.title)}</h3>
              <div class="offer-copy"><p>{escape(item.audience)}</p><p>{escape(item.features)}</p></div>
              <div class="offer-price" id="{row_id}-terms">{terms}</div>
              <span class="offer-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
            </a>
          </li>""")
    return f'<div class="services-lab format-row-group" data-service-sheets><ul class="offers-grid services-list format-rows">{"".join(rows)}</ul></div>'


ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>'
PLAYBACK = """<button class="format-playback" type="button" hidden aria-label="Приостановить анимацию">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="format-pause-icon" d="M9 6v12m6-12v12"/>
              <path class="format-play-icon" d="m8 5 11 7-11 7z"/></svg>
          </button>"""


def render_terms(item):
    price = escape(item.price)
    if item.price.startswith("От "):
        price = f'<small>От</small> {escape(item.price.removeprefix("От "))}'
    timing = f'<span>{escape(item.timing)}</span>' if item.timing else ""
    return f'<p class="format-terms"><strong>{price}</strong>{timing}</p>'


def render_format_picker(items, group_id, label, title_for, artwork_for):
    """Use native radios for selection. JS adds compact navigation and playback controls."""
    group = escape(group_id)
    label = escape(label)
    options, panels = [], []
    for row, item in enumerate(items, 1):
        key = escape(item.scene)
        panel = f"{group}-{key}"
        title = escape(item.title)
        options.append(f'<option value="{key}">{title}</option>')
        artwork = artwork_for(item).replace("{{id}}", panel)
        panels.append(f"""
        <input class="format-radio" type="radio" name="{group}" id="{panel}-choice"
               value="{key}" aria-controls="{panel}" style="--format-row: {row}"{" checked" if row == 1 else ""}>
        <label class="format-choice" for="{panel}-choice" style="--format-row: {row}">
          <span>{title}</span>{ARROW}
        </label>
        <article class="format-panel" id="{panel}" aria-labelledby="{panel}-title">
          <div class="format-stage">
            <div class="format-film" aria-hidden="true">{artwork}</div>
            {PLAYBACK}
          </div>
          <div class="format-caption">
            <div class="format-copy">
              <h3 class="format-name" id="{panel}-title">{title_for(item)}</h3>
              <div class="format-detail"><p>{escape(item.audience)}</p><p>{escape(item.features)}</p></div>
            </div>
            {render_terms(item)}
          </div>
        </article>""")
    return f"""
    <fieldset class="format-picker" data-format-picker aria-label="{label}">
      <div class="format-picker-grid" style="--format-count: {len(panels)}; --compact-rows: {(len(panels) + 1) // 2}">
        <div class="format-compact" hidden>
          <select aria-label="{label}">{"".join(options)}</select>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </div>{"".join(panels)}
      </div>
    </fieldset>"""


def render_web_format_picker(prefix, linked_name=None):
    art_dir = Path(__file__).with_name("service_format_art")
    media = escape(prefix + "assets/service-development/showcase/")

    def artwork(item):
        source = (art_dir / f"{item.scene}.svg").read_text(encoding="utf-8")
        return source.strip().replace("{{media}}", media)

    def heading(item):
        return linked_name(prefix, item.slug, item.title) if linked_name else escape(item.title)

    return render_format_picker(FORMATS, "site-format", "Выбор формата сайта", heading, artwork)
