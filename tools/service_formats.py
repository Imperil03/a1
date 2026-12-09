"""Approved website formats and homepage-style service rows."""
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
        "Для компаний, которым необходимо представить свои услуги, продукцию и направления деятельности, привлекать клиентов через интернет.",
        "страницы услуг, информацию о компании, каталог продукции, кейсы и формы заявок.",
        "От 100 000 ₽", "Срок разработки — от 8 недель", "corporate"),
    SiteFormat("Интернет-магазин", "internet-magaziny",
        "Для продажи товаров через интернет, управления ассортиментом и приёма заказов.",
        "каталог товаров, фильтры, корзину, онлайн-оплату, оформление доставки и интеграции с учётными системами.",
        "От 150 000 ₽", "Срок разработки — от 12 недель", "shop"),
    SiteFormat("Сайт-каталог", "sajty-katalogi",
        "Для производителей и поставщиков, которым важно представить ассортимент продукции и получать запросы от покупателей.",
        "категории продукции, карточки товаров, характеристики, фильтры и формы запроса стоимости.",
        "От 150 000 ₽", "Срок разработки — по согласованию", "catalog"),
    SiteFormat("Лендинг", "landing-page",
        "Одностраничный сайт для продвижения отдельной услуги, продукта, мероприятия или рекламного предложения.",
        "презентацию продукта или услуги, преимущества, условия покупки, формы заявок и аналитику.",
        "От 60 000 ₽", "Срок разработки — от 5 недель", "landing"),
    SiteFormat("Сайт-визитка", "sajty-vizitki",
        "Компактный сайт для небольших компаний и частных специалистов.",
        "информацию о компании или специалисте, основные услуги, примеры работ и контакты.",
        "От 60 000 ₽", "Срок разработки — от 4 недель", "profile"),
    SiteFormat("Веб-сервисы и порталы", "veb-servisy",
        "Индивидуальные решения для автоматизации бизнес-процессов, взаимодействия с клиентами и сотрудниками.",
        "личные кабинеты, системы бронирования, онлайн-калькуляторы, корпоративные порталы и образовательные платформы.",
        "Индивидуальный расчёт", "Стоимость и сроки по согласованию", "portal"),
)

INCLUDES_LABEL = "Может включать:"

# Small two-colour symbols use the same 60-unit grid and stroke as the homepage.
FORMAT_SYMBOLS = {
    "corporate": '<rect x="6" y="10" width="48" height="34" rx="3"/><path d="M6 18h48m-40-4h.1m4 0h.1M21 51h18m-9-7v7"/><path class="offer-symbol-accent" d="M21 37V26l9-4 9 4v11m-20 0h22m-15-9v4m8-4v4"/>',
    "shop": '<path d="M13 21h34l3 30H10zm9 2v-7a8 8 0 0 1 16 0v7"/><path class="offer-symbol-accent" d="m23 35 5 5 10-12"/>',
    "catalog": '<rect x="6" y="10" width="48" height="39" rx="3"/><path d="M6 18h48M19 19v29m-9-21h5m-5 7h5m9-10h10v7H24zm14 0h10v7H38zm-14 12h10v7H24z"/><path class="offer-symbol-accent" d="M38 36h10v7H38z"/>',
    "landing": '<rect x="9" y="8" width="42" height="44" rx="3"/><path d="M9 16h42m-34 8h20m-20 6h14"/><g class="offer-symbol-accent"><rect x="17" y="36" width="26" height="9" rx="2"/><path d="M23 40.5h12m-3-2.5 3 2.5-3 2.5"/></g>',
    "profile": '<rect x="5" y="13" width="50" height="34" rx="3"/><circle cx="19" cy="25" r="4"/><path d="M12 37c1-7 13-7 14 0m6-14h15m-15 6h10"/><path class="offer-symbol-accent" d="M32 36h15"/>',
    "portal": '<rect x="5" y="10" width="50" height="39" rx="3"/><path d="M5 18h50M18 18v31m-9-24h5m-5 7h5m-5 7h5"/><rect x="23" y="23" width="11" height="10" rx="1.5"/><rect class="offer-symbol-accent" x="39" y="23" width="11" height="10" rx="1.5"/><rect x="23" y="37" width="27" height="7" rx="1.5"/>',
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
        rows.append(f"""
          <li class="offer" style="--offer-stack-order: {order}">
            <a class="offer-link" href="{href}" aria-label="{label}" aria-describedby="{row_id}-terms" title="{label}">
              <svg class="offer-symbol" viewBox="0 0 60 60" aria-hidden="true" focusable="false">{FORMAT_SYMBOLS[item.scene]}</svg>
              <h3 class="offer-title">{escape(item.title)}</h3>
              <div class="offer-copy"><p>{escape(item.audience)}</p><p><strong>{INCLUDES_LABEL}</strong> {escape(item.features)}</p></div>
              <div class="offer-price" id="{row_id}-terms"><strong>{escape(item.price)}</strong><span class="format-timing">{escape(item.timing)}</span></div>
              <span class="offer-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
            </a>
          </li>""")
    return f'<div class="services-lab format-row-group" data-service-sheets><ul class="offers-grid services-list format-rows">{"".join(rows)}</ul></div>'
