"""Одна подборка проектов для главной, страниц услуг и каталога."""
from html import escape
from textwrap import indent
from urllib.parse import quote
import re

from assembly import (ADVERTISING_URL, CASES, CASES_URL, DEVELOPMENT_URL, LINK_ARROW,
                      MARKETING_URL, SEO_URL, breadcrumbs, component, data, prefix, read, version)

# Подборки на главной и в услугах сохраняют согласованный объём.
FEATURED_LIMIT = 6
TOPICS = {
    'seo': (SEO_URL, 'SEO-продвижение'),
    'development': (DEVELOPMENT_URL, 'Разработка сайтов'),
    'ads': (ADVERTISING_URL, 'Контекстная реклама'),
    'complex': (MARKETING_URL, 'Комплексный интернет-маркетинг'),
}


def detail_url(project):
    return CASES_URL + project['id'] + '/'


def destination(project, page):
    """Одинаковое назначение у карточки в подборке, каталоге и ссылки на следующий кейс."""
    if project.get('url'):
        return escape(project['url']), ' rel="noopener" target="_blank"'
    return prefix(page) + detail_url(project), ''


def nested(fragment, spaces):
    return indent(fragment, ' ' * spaces).lstrip()


def media(project, page):
    """Статичная обложка доступна до загрузки видео и при ограничении движения."""
    root = prefix(page)
    path = 'assets/project-led/case-'
    loading = 'fetchpriority="high"' if page == detail_url(project) + 'index.html' else 'loading="lazy"'
    if 'cover' in project:
        return (f'<div aria-hidden="true" class="project-cover">'
                f'<img alt="" decoding="async" {loading} src="{root}{escape(project["cover"])}" '
                'width="1080" height="720"/></div>')
    if 'video' not in project:
        slug = project['id']
        return (f'<div aria-hidden="true" class="project-cover project-cover--inset project-cover--{slug}">'
                f'<img alt="" decoding="async" height="1024" {loading} '
                f'src="{root}{path}{slug}-inset.webp" width="1536"/>\n</div>')

    path += project['video']
    poster, film = path + '-poster.webp', path + '.mp4'
    if page == CASES:
        loading = 'fetchpriority="high"'
    return f'''<div aria-hidden="true" class="project-cover"><img alt="" decoding="async" height="720" {loading} src="{root}{poster}?v={version(poster)}" width="1080"/>
  <video class="project-cover-video" data-case-video-src="{root}{film}?v={version(film)}" height="720" muted playsinline preload="none" width="1080"></video>
</div>
<span id="{project['id']}-film-description" hidden>{escape(project['transcript'])}</span>'''


def render_projects(page):
    catalog = page == CASES
    template = read('tools/components/case-project.html.in' if catalog else
                    'tools/components/case-card.html.in').strip()
    items = []
    projects = data('components/cases')['projects']
    if not catalog:
        projects = projects[:FEATURED_LIMIT]
    for index, project in enumerate(projects):
        slug = project['id']
        fields = {name: escape(project[name]) for name in ('title', 'result', 'caption')}
        cover = media(project, page)
        fields['film'] = f' aria-describedby="{slug}-film-description"' if 'video' in project else ''
        fields['href'], fields['target'] = destination(project, page)
        if catalog:
            action = f'<span class="work-link">Смотреть проект{LINK_ARROW}</span>' if project.get('url') else ''
            card = template.format(**fields, id=slug,
                                   categories=' '.join(project['categories']),
                                   action=action, cover=nested(cover, 4),
                                   lead=' data-lead' if index == 0 and len(projects) >= 3 else '')
        else:
            card = template.format(**fields, cover=nested(cover, 2),
                                   heading_id=' id="case-growth-title"' if slug == 'svarsib' else '')
        items.append(card)
    return '\n'.join(items)


def detail_pages():
    """Готовые внешние кейсы открываем по исходной ссылке, остальные собираем из коллекции."""
    projects = data('components/cases')['projects']
    for index, project in enumerate(projects):
        if not project.get('url'):
            following = projects[(index + 1) % len(projects)] if len(projects) > 1 else None
            yield detail_url(project) + 'index.html', project, following


def render_detail(page, project, following, assets, shared):
    root = prefix(page)
    catalog = root + CASES_URL
    title = escape(project['title'])
    topics = []
    for key in project['categories']:
        if key in TOPICS:
            url, label = TOPICS[key]
            topics.append(f'<a href="{root}{url}">{escape(label)}{LINK_ARROW}</a>')
    related = ('<div class="case-topics"><span>Услуги по теме</span>' + ''.join(topics) + '</div>'
               if topics else '')
    next_link = ''
    if following:
        href, target = destination(following, page)
        next_link = (f'<a class="case-next" href="{href}"{target}>'
                     f'<span>Следующий кейс</span>{escape(following["title"])}{LINK_ARROW}</a>')
    return component(
        'case-detail', assets=assets, **shared, title=title,
        breadcrumbs=breadcrumbs(page, project['title'], parent=(CASES_URL, 'Кейсы')),
        description=escape(project['description']), result=escape(project['result']),
        caption=escape(project['caption']), cover=media(project, page), related=related,
        back=catalog + '#' + project['id'], next_link=next_link) + '\n'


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
    audit_url = data('components/offices')['telegram'] + '?text=' + quote(collection['audit_draft'], safe='')
    source = component(
        'cases-page', breadcrumbs=breadcrumbs(CASES, 'Кейсы'), assets=assets,
        count=len(collection['projects']), projects=render_projects(CASES),
        audit_url=escape(audit_url),
        filters=filters, header=shared['header'], contact=shared['contact'], footer=shared['footer'])
    return '\n'.join(line for line in source.splitlines() if line.strip()) + '\n'
