"""Каталог цен. Все направления и суммы доступны в исходном HTML."""
from html import escape
from textwrap import indent

from assembly import ADVERTISING_URL, DEVELOPMENT_URL, PRICES, data, prefix, read

LINKS = {
    'complex': 'prototype/complex-marketing/',
    'development': DEVELOPMENT_URL,
    'seo': 'prototype/seo/',
    'ads': ADVERTISING_URL,
}


def actions(item, spec):
    amount, currency, period = item['price'].partition('₽')
    if not currency or period not in ('', ' в месяц'):
        raise ValueError(f'Проверьте стоимость «{item["title"]}»')
    price = escape(amount.strip()) + ' ₽'
    if period:
        price += f' <span>{escape(period.strip())}</span>'
    order = escape(spec['order'])
    return f'''<div class="price-item__actions">
  <strong class="price-item__price">{price}</strong>
  <a class="button price-item__order" href="{escape(spec['telegram'])}" target="_blank" rel="noopener noreferrer" aria-label="{order} — {escape(item['title'])}">{order}</a>
</div>'''


def section_html(section, spec):
    key = section['id']
    slug = escape(key)
    group = escape(section.get('group', key))
    title = escape(section['title'])
    if key in LINKS:
        path = prefix(PRICES) + LINKS[key]
        title = (f'<a href="{path}"><span>{title}</span>'
                 '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg></a>')
    featured = ' price-section--featured' if key == 'complex' else ''
    priced = ' price-section__heading--priced' if 'price' in section else ''
    lines = [
        f'<section class="price-section{featured}" id="price-{slug}" '
        f'aria-labelledby="price-{slug}-title" data-price-section="{group}">',
        f'  <div class="price-section__heading{priced}">',
        f'    <h2 id="price-{slug}-title">{title}</h2>',
        f'    <p>{escape(section["intro"])}</p>',
    ]
    if priced:
        lines.append(indent(actions(section, spec), '    '))
    lines.append('  </div>')
    if not priced:
        lines.append('  <ul class="price-list">')
        for item in section['items']:
            anchor = f' id="price-{escape(item["id"])}"' if 'id' in item else ''
            lines.extend([f'    <li{anchor}>', '      <div class="price-item__copy">',
                          f'        <h3>{escape(item["title"])}</h3>'])
            if item.get('description'):
                lines.append(f'        <p>{escape(item["description"])}</p>')
            lines.extend(['      </div>', indent(actions(item, spec), '      '), '    </li>'])
        lines.append('  </ul>')
    return '\n'.join([*lines, '</section>'])


def render(*, assets, header, footer):
    spec = data('prices')
    factors = spec['factors']
    filters = [('all', 'catalog', spec['all'])]
    filters.extend((s['id'], s['id'], s['filter']) for s in spec['sections'] if 'filter' in s)
    controls = '\n'.join(
        f'<a href="#price-{escape(target)}" data-price-filter-value="{escape(key)}">{escape(label)}</a>'
        for key, target, label in filters)
    cards = '\n'.join(
        f'<article><h3>{escape(item["title"])}</h3><p>{escape(item["description"])}</p></article>'
        for item in factors['items'])
    catalog = '\n'.join(section_html(s, spec) for s in spec['sections'])
    return read('tools/components/prices.html.in').format(
        root=prefix(PRICES), assets=indent(assets, '    ').lstrip(),
        header=indent(header, '    ').lstrip(), footer=indent(footer, '    ').lstrip(),
        heading=escape(spec['heading']), action=escape(spec['action']), telegram=escape(spec['telegram']),
        intro='\n            '.join(f'<p>{escape(p)}</p>' for p in spec['intro']),
        filter_heading=escape(spec['filter_heading']), filters=indent(controls, '              ').lstrip(),
        sections=indent(catalog, '            ').lstrip(), factors_heading=escape(factors['heading']),
        factors=indent(cards, '            ').lstrip(), note=escape(factors['note']))
