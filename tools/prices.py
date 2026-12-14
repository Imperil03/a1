"""Статический прайс A1. Все суммы и описания доступны без JavaScript."""
from html import escape
from textwrap import indent

from assembly import (ADVERTISING_URL, DEVELOPMENT_URL, LINK_ARROW, MARKETING_URL, PRICES,
                      SEO_URL, breadcrumbs, component, data, prefix, service_link)

LINKS = {
    'development': DEVELOPMENT_URL,
    'seo': SEO_URL,
    'ads': ADVERTISING_URL,
    'complex': MARKETING_URL,
}


def row_html(item, row_id):
    amount, currency, period = item['price'].partition('₽')
    if not currency or period not in ('', ' в месяц'):
        raise ValueError(f'Проверьте стоимость «{item["title"]}»')
    price = escape(amount.strip().lower()) + ' ₽'
    if period:
        price += f' <span>{escape(period.strip())}</span>'

    values = (f'<span class="price-name">{escape(item["title"])}</span> '
              f'<strong class="price-item__price">{price}</strong>')
    anchor = f' id="price-{escape(item["id"])}"' if 'id' in item else ''
    if item.get('description'):
        body = f'''<details>
  <summary class="price-line" aria-controls="{row_id}">{values}</summary>
  <p class="price-description" id="{row_id}">{escape(item["description"])}</p>
</details>'''
    else:
        body = f'<div class="price-line">{values}</div>'
    return f'<li class="price-row"{anchor}>\n{indent(body, "  ")}\n</li>'


def section_html(section, spec):
    key = section['id']
    anchor = 'price-' + escape(key)
    title = escape(section['title'])
    lines = [
        f'<section class="price-section" id="{anchor}" aria-labelledby="{anchor}-title">',
        '  <div class="price-heading">',
        f'    <h2 id="{anchor}-title">{title}</h2>',
    ]
    if key in LINKS:
        link = service_link(prefix(PRICES), LINKS[key])
        more = escape(spec['more'])
        lines.append(f'    <a class="price-more" {link} aria-label="{more} — {title}">{more}{LINK_ARROW}</a>')
    lines.extend(['  </div>', f'  <p class="price-intro">{escape(section["intro"])}</p>'])

    # У коротких направлений один список без промежуточного заголовка.
    for index, group in enumerate(section.get('groups', [section]), start=1):
        if 'heading' in group:
            lines.append(f'  <h3 class="price-group">{escape(group["heading"])}</h3>')
        lines.append('  <ul class="price-list">')
        for number, item in enumerate(group['items'], start=1):
            row_id = f'{anchor}-description-{index}-{number}'
            lines.append(indent(row_html(item, row_id), '    '))
        lines.append('  </ul>')

    if section.get('note'):
        lines.append(f'  <p class="price-note">{escape(section["note"])}</p>')
    url = escape(data('components/offices')['max'])
    lines.extend([
        f'  <a class="button button-primary price-action cta-motion" data-cta-arrow="diagonal" '
        f'href="{url}" target="_blank" rel="noopener noreferrer" '
        f'aria-label="{escape(section["action"])} — написать Эдуарду Буторину в MAX">',
        f'    <span class="cta-motion__label">{escape(section["action"])}</span>'
        f'<span class="cta-motion__arrow" aria-hidden="true">{LINK_ARROW}</span>',
        '  </a>',
        '</section>',
    ])
    return '\n'.join(lines)


def render(*, assets, header, contact, footer):
    spec = data('prices')
    factors = spec['factors']
    nav = [('catalog', spec['all'])]
    nav.extend((s['id'], s['nav']) for s in spec['sections'])
    links = '\n'.join(f'<a href="#price-{escape(key)}">{escape(label)}</a>' for key, label in nav)
    cards = '\n'.join(
        f'<article><h3>{escape(item["title"])}</h3><p>{escape(item["description"])}</p></article>'
        for item in factors['items'])
    catalog = '\n'.join(section_html(s, spec) for s in spec['sections'])
    return component(
        'prices', assets=assets, header=header, footer=footer, contact=contact,
        breadcrumbs=breadcrumbs(PRICES, 'Цены'), heading=escape(spec['heading']),
        intro='\n'.join(f'<p>{escape(p)}</p>' for p in spec['intro']),
        nav_heading=escape(spec['nav_heading']), links=links, sections=catalog,
        factors_heading=escape(factors['heading']), factors=cards,
        note_heading=escape(factors['note_heading']), note=escape(factors['note'])) + '\n'
