"""Approved website formats and the shared, progressively enhanced format picker."""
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
