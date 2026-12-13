"""Одна подборка проектов для главной, страниц услуг и каталога."""
from html import escape
from textwrap import indent
import re

from assembly import CASES, CASES_URL, data, prefix, read, version


def nested(fragment, spaces):
    return indent(fragment, ' ' * spaces).lstrip()


def media(project, page, video_control):
    """Обложка и управление отдельны, чтобы кнопка не оказалась внутри ссылки."""
    root = prefix(page)
    path = 'assets/project-led/case-'
    if 'video' not in project:
        slug = project['id']
        return (f'<div aria-hidden="true" class="project-cover project-cover--inset project-cover--{slug}">'
                f'<img alt="" decoding="async" height="1024" loading="lazy" '
                f'src="{root}{path}{slug}-inset.webp" width="1536"/>\n</div>', '')

    path += project['video']
    poster, film = path + '-poster.webp', path + '.mp4'
    loading = 'fetchpriority="high"' if page == CASES else 'loading="lazy"'
    cover = f'''<div aria-hidden="true" class="project-cover"><img alt="" decoding="async" height="720" {loading} src="{root}{poster}?v={version(poster)}" width="1080"/>
  <video class="project-cover-video" data-case-video-src="{root}{film}?v={version(film)}" height="720" muted playsinline preload="none" width="1080"></video>
</div>'''
    description = project['id'] + '-film-description'
    control = video_control('Воспроизвести ролик о клинике «Кожа»', description)
    controls = f'''<div class="case-film-controls">
  {nested(control, 2)}
  <span id="{description}" hidden>{escape(project['transcript'])}</span>
</div>'''
    return cover, controls


def render_projects(page, video_control):
    catalog = page == CASES
    template = read('tools/components/case-project.html.in' if catalog else
                    'tools/components/case-card.html.in').strip()
    root = prefix(page)
    items = []
    for project in data('components/cases')['projects']:
        slug = project['id']
        fields = {name: escape(project[name]) for name in ('title', 'description', 'result', 'caption')}
        cover, controls = media(project, page, video_control)
        url = escape(project.get('url', ''))
        target = ' rel="noopener" target="_blank"' if url else ''
        if catalog:
            link = (f'<a class="work-link" href="{url}"{target}>Смотреть проект'
                    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>') if url else ''
            card = template.format(**fields, id=slug, categories=' '.join(project['categories']),
                                   link=link, cover=nested(cover, 4), controls=nested(controls, 4),
                                   motion=' data-case-motion' if controls else '')
        else:
            card = template.format(**fields, cover=nested(cover, 2), target=target,
                                   href=url or f'{root}{CASES_URL}#{slug}',
                                   modifier=' project-case--estee' if controls else '',
                                   heading_id=' id="case-growth-title"' if slug == 'svarsib' else '')
            if controls:
                card = (f'<div class="case-motion-card" data-case-motion>\n  {nested(card, 2)}\n'
                        f'  {nested(controls, 2)}\n</div>')
        items.append(card)
    return '\n'.join(items)


def render_catalog(assets, shared, video_control):
    collection = data('components/cases')
    ids = [item['id'] for item in collection['projects']]
    if not ids or len(set(ids)) != len(ids) or not all(re.fullmatch(r'[a-z][a-z0-9-]*', key)
                                                       for key in (*ids, *collection['categories'])):
        raise ValueError('Проверьте идентификаторы кейсов и направлений')
    used = {category for project in collection['projects'] for category in project['categories']}
    if used != set(collection['categories']) or 'all' in used:
        raise ValueError('Направления кейсов должны совпадать с фильтрами каталога')
    categories = {'all': 'Все', **collection['categories']}
    filters = '\n'.join(
        f'<button type="button" data-filter="{key}" aria-pressed="{str(key == "all").lower()}" '
        f'aria-controls="cases-list">{escape(label)}</button>' for key, label in categories.items())
    source = read('tools/components/cases-page.html.in').format(
        root=prefix(CASES), assets=nested(assets, 4), count=len(collection['projects']),
        projects=nested(render_projects(CASES, video_control), 10), filters=nested(filters, 12),
        header=nested(shared['header'], 4), contact=nested(shared['contact'], 6),
        footer=nested(shared['footer'], 4))
    return '\n'.join(line for line in source.splitlines() if line.strip()) + '\n'
