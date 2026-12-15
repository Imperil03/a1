"""Кинолента главной и две страницы сравнения на общих данных шоурила."""
from html import escape
import re

import cases
from assembly import CASES_URL, HOME, LINK_ARROW, component, data, prefix, version

PREVIEWS = {'test1/index.html': 'filmstrip', 'test2/index.html': 'screens'}
VIEWS = {HOME: 'filmstrip', **PREVIEWS}
FORWARD = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>'


def rebase(source, page):
    """Сохраняем локальные якоря, телефоны, почту и абсолютные адреса главной."""
    root = prefix(page)
    source = re.sub(r'(?<=[" ])assets/', root + 'assets/', source)
    return re.sub(r'(\bhref=")(?=[\w-]+/)', lambda m: m[1] + root, source)


def section(page):
    variant = VIEWS[page]
    spec = data('components/case-gallery')
    collection = data('components/cases')
    catalog = {p['id']: p for p in collection['projects']}
    demo_filmstrip = variant == 'filmstrip' and collection.get('demo')
    root = prefix(page)
    links, labels = [], []

    def asset(name):
        path = 'assets/case-previews/' + name
        return f'{root}{path}?v={version(path)}'

    def scene(key):
        poster = asset(key + '.webp')
        responsive = ''
        if variant == 'filmstrip':
            # Даже узкая панель может раскрыться до ширины кадра без второго запроса.
            sources = [f'{asset(f"{key}-{w}.webp")} {w}w' for w in (480, 800)]
            sources.append(f'{poster} 1280w')
            sizes = ('(max-width: 647px) calc(100vw - 44px), (max-width: 900px) 93.2vw, '
                     '(min-width: 1932px) 990px, 51.26vw')
            responsive = f' srcset="{", ".join(sources)}" sizes="{sizes}"'
        return component('case-gallery-video', poster=poster, movie=asset(key + '.mp4'), responsive=responsive)

    for slug in spec[variant]:
        info = {**catalog.get(slug, {}), **spec['projects'][slug]}
        short, title = escape(info['short']), escape(info['title'])
        # Вымышленные показатели нужны только для макета киноленты.
        if demo_filmstrip and not info.get('result'):
            info.update(info.get('demo_outcome', {}))
        outcome = ''
        if info.get('result'):
            outcome = (f'<div class="outcome"><strong>{escape(info["result"])}</strong>'
                       f'<span>{escape(info["caption"])}</span></div>')
        href, target = cases.destination(info, page)
        common = dict(key=slug, href=href, target=target, title=title, short=short, arrow=LINK_ARROW)
        if variant == 'filmstrip':
            active = ' open' if slug == spec['initial'] else ''
            if not outcome:
                outcome = f'<div class="outcome focus-copy"><span>{escape(info["focus"])}</span></div>'
            links.append(component('case-gallery-strip', **common, active=active, scene=scene(slug)))
            labels.append(f'<a href="{href}"{target} class="panel-caption{active}">'
                          f'<div class="credit"><h3>{title}</h3>{outcome}'
                          f'<span class="go">{LINK_ARROW}</span></div></a>')
        else:
            # Рамки дисплея заданы для каждого окружения в процентах от его изображения.
            x, y, w, h = info['screen']
            links.append(component('case-gallery-device', **common, outcome=outcome,
                                   background=asset(f'set-{slug}.webp'), scene=scene('site-' + slug),
                                   detail=escape(info['detail']), x=x, y=y, w=w, h=h))
            labels.append(f'<button type="button" aria-label="{title}" aria-controls="story-{slug}">'
                          f'<img src="{asset(slug + "-480.webp")}" alt="" width="160" height="90" loading="lazy">'
                          f'<span>{short}</span></button>')

    cards = component('case-gallery-' + variant, stories='\n'.join(links), labels='\n'.join(labels),
                      forward=FORWARD, count=len(links), title_style=' large-titles' if page in PREVIEWS else '')
    return component('cases', case_section=f' data-view="{variant}"', case_heading='',
                     cases_url=root + CASES_URL, cards=cards)
