"""Общие проекты шоурила для киноленты главной, сетки услуг и страниц сравнения."""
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


def projects(spec, variant='filmstrip'):
    """Порядок и обложки задаёт шоурил, подтверждённые результаты — каталог."""
    collection = data('components/cases')
    catalog = {p['id']: p for p in collection['projects']}
    for slug in spec[variant]:
        info = {**catalog.get(slug, {}), **spec['projects'][slug]}
        if variant == 'filmstrip' and collection.get('demo') and not info.get('result'):
            info.update(info.get('demo_outcome', {}))
        yield slug, info


def asset(root, name):
    path = 'assets/case-previews/' + name
    return f'{root}{path}?v={version(path)}'


def scene(root, key, variant):
    poster = asset(root, key + '.webp')
    responsive = ''
    grid = variant == 'grid'
    if variant in ('filmstrip', 'grid'):
        sources = [f'{asset(root, f"{key}-{w}.webp")} {w}w' for w in (480, 800)]
        sources.append(f'{poster} 1280w')
        if grid:
            sizes = ('auto, (max-width: 647px) calc(100vw - 44px), (max-width: 760px) 93.2vw, '
                     '(max-width: 1259px) 46vw, (min-width: 1932px) 580px, 30vw')
        else:
            # Даже узкая панель может раскрыться до ширины кадра без второго запроса.
            sizes = ('(max-width: 647px) calc(100vw - 44px), (max-width: 900px) 93.2vw, '
                     '(min-width: 1932px) 990px, 51.26vw')
        responsive = f' srcset="{", ".join(sources)}" sizes="{sizes}"'
    return component('case-gallery-video', poster=poster, movie=asset(root, key + '.mp4'),
                     responsive=responsive, cover_class='project-cover' if grid else 'scene',
                     video_class=' class="project-cover-video"' if grid else '')


def grid(page):
    spec = data('components/case-gallery')
    cards = []
    for slug, info in projects(spec):
        href, target = cases.destination(info, page)
        result = f'<strong>{escape(info["result"])}</strong>' if info.get('result') else ''
        caption = info['caption'] if result else info['focus']
        cards.append(component('case-card', href=href, target=target, key=slug, arrow=LINK_ARROW,
                               initial=' data-initial' if slug == spec['initial'] else '',
                               cover=scene(prefix(page), slug, 'grid'), title=escape(info['title']),
                               result=result, caption=escape(caption)))
    return '\n'.join(cards)


def section(page):
    variant = VIEWS[page]
    spec = data('components/case-gallery')
    root = prefix(page)
    links, labels = [], []
    for slug, info in projects(spec, variant):
        short, title = escape(info['short']), escape(info['title'])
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
            links.append(component('case-gallery-strip', **common, active=active, scene=scene(root, slug, variant)))
            labels.append(f'<a href="{href}"{target} class="panel-caption{active}">'
                          f'<div class="credit"><h3>{title}</h3>{outcome}'
                          f'<span class="go">{LINK_ARROW}</span></div></a>')
        else:
            # Рамки дисплея заданы для каждого окружения в процентах от его изображения.
            x, y, w, h = info['screen']
            links.append(component('case-gallery-device', **common, outcome=outcome,
                                   background=asset(root, f'set-{slug}.webp'), scene=scene(root, 'site-' + slug, variant),
                                   detail=escape(info['detail']), x=x, y=y, w=w, h=h))
            labels.append(f'<button type="button" aria-label="{title}" aria-controls="story-{slug}">'
                          f'<img src="{asset(root, slug + "-480.webp")}" alt="" width="160" height="90" loading="lazy">'
                          f'<span>{short}</span></button>')

    cards = component('case-gallery-' + variant, stories='\n'.join(links), labels='\n'.join(labels),
                      forward=FORWARD, count=len(links), title_style=' large-titles' if page in PREVIEWS else '')
    return component('cases', case_section=f' data-view="{variant}"', case_heading='',
                     cases_url=root + CASES_URL, cards=cards)
