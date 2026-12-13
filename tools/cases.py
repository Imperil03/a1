"""Одна подборка проектов для главной, страниц услуг и каталога."""
from html import escape
from textwrap import indent
import re

from assembly import CASES, CASES_URL, breadcrumbs, component, data, prefix, read, version

# «Избранные кейсы» на главной и в услугах сохраняют согласованный объём.
FEATURED_LIMIT = 6


def nested(fragment, spaces):
    return indent(fragment, ' ' * spaces).lstrip()


def media(project, page):
    """Статичная обложка доступна до загрузки видео и при ограничении движения."""
    root = prefix(page)
    path = 'assets/project-led/case-'
    if 'cover' in project:
        return (f'<div aria-hidden="true" class="project-cover">'
                f'<img alt="" decoding="async" loading="lazy" src="{root}{escape(project["cover"])}" '
                'width="1080" height="720"/></div>')
    if 'video' not in project:
        slug = project['id']
        return (f'<div aria-hidden="true" class="project-cover project-cover--inset project-cover--{slug}">'
                f'<img alt="" decoding="async" height="1024" loading="lazy" '
                f'src="{root}{path}{slug}-inset.webp" width="1536"/>\n</div>')

    path += project['video']
    poster, film = path + '-poster.webp', path + '.mp4'
    loading = 'fetchpriority="high"' if page == CASES else 'loading="lazy"'
    return f'''<div aria-hidden="true" class="project-cover"><img alt="" decoding="async" height="720" {loading} src="{root}{poster}?v={version(poster)}" width="1080"/>
  <video class="project-cover-video" data-case-video-src="{root}{film}?v={version(film)}" height="720" muted playsinline preload="none" width="1080"></video>
</div>
<span id="{project['id']}-film-description" hidden>{escape(project['transcript'])}</span>'''


def render_projects(page):
    catalog = page == CASES
    template = read('tools/components/case-project.html.in' if catalog else
                    'tools/components/case-card.html.in').strip()
    root = prefix(page)
    items = []
    projects = data('components/cases')['projects']
    if not catalog:
        projects = projects[:FEATURED_LIMIT]
    for index, project in enumerate(projects):
        slug = project['id']
        fields = {name: escape(project[name]) for name in ('title', 'description', 'result', 'caption')}
        cover = media(project, page)
        fields['film'] = f' aria-describedby="{slug}-film-description"' if 'video' in project else ''
        url = escape(project.get('url', ''))
        target = ' rel="noopener" target="_blank"' if url else ''
        if catalog:
            link = (f'<a class="work-link" href="{url}"{target}>Смотреть проект'
                    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>') if url else ''
            card = template.format(**fields, id=slug, categories=' '.join(project['categories']),
                                   link=link, cover=nested(cover, 4),
                                   lead=' data-lead' if index == 0 and len(projects) >= 3 else '')
        else:
            card = template.format(**fields, cover=nested(cover, 2), target=target,
                                   href=url or f'{root}{CASES_URL}#{slug}',
                                   heading_id=' id="case-growth-title"' if slug == 'svarsib' else '')
        items.append(card)
    return '\n'.join(items)


def render_catalog(assets, shared):
    collection = data('components/cases')
    ids = [item['id'] for item in collection['projects']]
    if not ids or len(set(ids)) != len(ids) or not all(re.fullmatch(r'[a-z][a-z0-9-]*', key)
                                                       for key in (*ids, *collection['categories'])):
        raise ValueError('Проверьте идентификаторы кейсов и направлений')
    used = {category for project in collection['projects'] for category in project['categories']}
    if used != set(collection['categories']) or 'all' in used:
        raise ValueError('Направления кейсов должны совпадать с фильтрами каталога')
    for project in collection['projects']:
        if 'cover' in project and 'video' in project:
            raise ValueError('Выберите обложку или видео для проекта ' + project['id'])
    categories = {'all': 'Все', **collection['categories']}
    filters = '\n'.join(
        f'<button type="button" data-filter="{key}" aria-pressed="{str(key == "all").lower()}" '
        f'aria-controls="cases-list">{escape(label)}</button>' for key, label in categories.items())
    source = component(
        'cases-page', breadcrumbs=breadcrumbs(CASES, 'Кейсы'), assets=assets,
        count=len(collection['projects']), projects=render_projects(CASES),
        filters=filters, header=shared['header'], contact=shared['contact'], footer=shared['footer'])
    return '\n'.join(line for line in source.splitlines() if line.strip()) + '\n'
