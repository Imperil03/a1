"""Тестовые главные. Варианты подменяют только общую подборку кейсов."""
from html import escape
import re

from assembly import CASES_URL, LINK_ARROW, component, data, prefix, version
from cases import DEMO_URL

PAGES = {'test1/index.html': 'filmstrip', 'test2/index.html': 'screens'}
FORWARD = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>'


def rebase(source, page):
    """Сохраняем локальные якоря, телефоны, почту и абсолютные адреса главной."""
    root = prefix(page)
    source = re.sub(r'(?<=[" ])assets/', root + 'assets/', source)
    return re.sub(r'(\bhref=")(?=[\w-]+/)', lambda m: m[1] + root, source)


def section(page):
    variant = PAGES[page]
    spec = data('components/cases-preview')
    catalog = {p['id']: p for p in data('components/cases')['projects']}
    root = prefix(page)
    links, labels = [], []

    def asset(name):
        path = 'assets/case-previews/' + name
        return f'{root}{path}?v={version(path)}'

    def scene(key):
        return component('case-preview-video', poster=asset(key + '.webp'), movie=asset(key + '.mp4'))

    for slug in spec[variant]:
        info = {**catalog.get(slug, {}), **spec['projects'][slug]}
        short, title = escape(info['short']), escape(info['title'])
        # Проекты только из шоурила имеют пояснение вместо неподтверждённого результата.
        outcome = ''
        if info.get('result'):
            outcome = (f'<div class="outcome"><strong>{escape(info["result"])}</strong>'
                       f'<span>{escape(info["caption"])}</span></div>')
        common = dict(key=slug, href=root + DEMO_URL, title=title, short=short, arrow=LINK_ARROW)
        if variant == 'filmstrip':
            active = ' open' if slug == 'helix' else ''
            if not outcome:
                outcome = f'<div class="outcome focus-copy"><span>{escape(info["focus"])}</span></div>'
            links.append(component('case-preview-strip', **common, active=active, scene=scene(slug)))
            labels.append(f'<a href="{root}{DEMO_URL}" class="panel-caption">'
                          f'<div class="credit"><h3>{title}</h3>{outcome}'
                          f'<span class="go">{LINK_ARROW}</span></div></a>')
        else:
            # Рамки дисплея заданы для каждого окружения в процентах от его изображения.
            x, y, w, h = info['screen']
            links.append(component('case-preview-device', **common, outcome=outcome,
                                   background=asset(f'set-{slug}.webp'), scene=scene('site-' + slug),
                                   detail=escape(info['detail']), x=x, y=y, w=w, h=h))
            labels.append(f'<button type="button" aria-label="{title}" aria-controls="story-{slug}">'
                          f'<img src="{asset(slug + ".webp")}" alt="" width="160" height="90" loading="lazy">'
                          f'<span>{short}</span></button>')

    cards = component('case-preview-' + variant, stories='\n'.join(links), labels='\n'.join(labels),
                      forward=FORWARD, count=len(links))
    return component('cases', case_section=f' data-view="{variant}"', case_heading='',
                     cases_url=root + CASES_URL, cards=cards)
