"""Content and artwork for the website formats, with a shared service-card renderer."""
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
    size: str = "compact"


FORMATS = (
    SiteFormat("Корпоративный сайт", "korporativnye-sajty",
        "Для компаний с несколькими направлениями деятельности, услугами или сложным продуктом.",
        "Страницы услуг, информация о компании, кейсы, каталог продукции, формы обращения.",
        "От 100 000 ₽", "Срок — от 8 недель.", "corporate", "lead"),
    SiteFormat("Интернет-магазин", "internet-magaziny",
        "Для онлайн-продаж, управления ассортиментом и автоматизации обработки заказов.",
        "Каталог, фильтры, корзина, онлайн-оплата, доставка и интеграции.",
        "От 150 000 ₽", "Срок — от 12 недель.", "shop", "feature"),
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
        "Стоимость и сроки рассчитываются индивидуально.", "", "portal", "wide"),
)


def render_format_card(item, title_html, artwork):
    """Render the common card with a trusted heading/link and an inline illustration."""
    price = escape(item.price)
    if item.price.startswith("От "):
        price = f'<small>От</small> {escape(item.price.removeprefix("От "))}'
    timing = f'<span>{escape(item.timing)}</span>' if item.timing else ""
    return f"""
          <li class="delivery-format delivery-format--{escape(item.size)}">
            <h3 class="format-name">{title_html}</h3>
            <div class="format-art" aria-hidden="true">{artwork}</div>
            <details class="format-detail">
              <summary>{escape(item.audience)}</summary>
              <p>{escape(item.features)}</p>
            </details>
            <p class="format-terms"><strong>{price}</strong>{timing}</p>
          </li>"""


def render_web_format_cards(prefix, linked_name=None):
    art_dir = Path(__file__).with_name("service_format_art")
    media_url = prefix + "assets/service-development/formats/"
    cards = []
    for item in FORMATS:
        artwork = (art_dir / f"{item.scene}.svg").read_text(encoding="utf-8").strip()
        title = linked_name(prefix, item.slug, item.title) if linked_name else escape(item.title)
        cards.append(render_format_card(item, title, artwork.replace("{{media}}", media_url)))
    return "".join(cards)
