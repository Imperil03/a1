"""Одна подборка проектов для главной, страниц услуг и каталога."""
from html import escape
from textwrap import indent
import re

from assembly import (ADVERTISING_URL, CASES, CASES_URL, DEVELOPMENT_URL, LINK_ARROW, ROOT,
                      MARKETING_URL, SEO_URL, breadcrumbs, component, data, prefix, read, service_link, version)

# Сетка на страницах услуг сохраняет согласованный объём. У главной своя кинолента.
FEATURED_LIMIT = 6
DEMO_URL = CASES_URL + 'demo/'
DEMO_PAGE = DEMO_URL + 'index.html'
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
    if data('components/cases').get('demo'):
        return prefix(page) + DEMO_URL, ''
    if project.get('url'):
        return escape(project['url']), ' rel="noopener" target="_blank"'
    if 'id' not in project:
        # Проекты только из шоурила пока не имеют отдельных страниц в каталоге.
        return prefix(page) + CASES_URL, ''
    return prefix(page) + detail_url(project), ''


def nested(fragment, spaces):
    return indent(fragment, ' ' * spaces).lstrip()


def media(project, page):
    """Статичная обложка доступна до загрузки видео и при ограничении движения."""
    root = prefix(page)
    path = 'assets/project-led/case-'
    primary = page == detail_url(project) + 'index.html'
    loading = 'fetchpriority="high"' if primary else 'loading="lazy"'
    if 'cover' in project:
        return (f'<div aria-hidden="true" class="project-cover">'
                f'<img alt="" decoding="async" {loading} src="{root}{escape(project["cover"])}" '
                'width="1080" height="720"/></div>')
    if 'video' not in project:
        slug = project['id']
        image = path + slug + '-inset.webp'
        small = path + slug + '-inset-270.webp'
        variants = ''
        # В карточке 16:9 графика занимает 0,76 высоты и ~0,64 ширины.
        # В каталоге, миниатюрах и игре браузер измеряет саму картинку.
        if not primary and (ROOT / small).is_file():
            sizes = 'auto, 100vw' if page.startswith(CASES_URL) else '(max-width: 760px) 66vw, 100vw'
            variants = (f' srcset="{root}{small}?v={version(small)} 270w, {root}{image} 1080w"'
                        f' sizes="{sizes}"')
        if not primary:
            loading += ' fetchpriority="low"'
        return (f'<div aria-hidden="true" class="project-cover project-cover--inset project-cover--{slug}">'
                f'<img alt="" decoding="async" width="1080" height="720" {loading}{variants} src="{root}{image}">\n</div>')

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


def media_preview(project, page):
    if 'video' in project:
        poster = 'assets/project-led/case-' + project['video'] + '-poster.webp'
        return (f'<img alt="" loading="lazy" src="{prefix(page)}{poster}?v={version(poster)}" '
                'width="1080" height="720">')
    return media(project, page)


def render_page(page, assets, shared, *, project, headline, intro, cover, back,
                metric='', jump='', film='', story='', next_link='', theme=''):
    """Один каркас страницы проекта, в том числе для примера полного кейса."""
    root = prefix(page)
    topics = []
    for key in project['categories']:
        if key in TOPICS:
            url, label = TOPICS[key]
            topics.append(f'<li><a {service_link(root, url)}>{escape(label)}{LINK_ARROW}</a></li>')
    related = ('<section class="case-topics" aria-labelledby="case-services-title">'
               '<h2 id="case-services-title">Услуги в проекте</h2><ul>' + ''.join(topics) +
               '</ul></section>' if topics else '')
    source = component(
        'case-detail', assets=assets, **shared, title=escape(project['title']), theme=theme,
        kind='пример кейса' if page == DEMO_PAGE else 'кейс',
        breadcrumbs=breadcrumbs(page, project['title'], parent=(CASES_URL, 'Кейсы')),
        headline=headline, intro=escape(intro), metric=metric, jump=jump, description=escape(project['description']),
        cover=cover, film=film, related=related, story=story, back=back, next_link=next_link)
    return '\n'.join(line for line in source.splitlines() if line.strip()) + '\n'


def render_detail(page, project, following, assets, shared):
    title = escape(project['title'])
    metric = (f'<p class="case-result"><strong>{escape(project["result"])}</strong>'
              f'<span>{escape(project["caption"])}</span></p>')
    next_link = ''
    if following:
        href, target = destination(following, page)
        next_link = (f'<a class="case-next" href="{href}"{target}>'
                     f'<div>{media_preview(following, page)}</div>'
                     f'<span><small>Следующий кейс</small>{escape(following["title"])}</span>{LINK_ARROW}</a>')
    film = (f' role="img" aria-label="{title}" aria-describedby="{project["id"]}-film-description"'
            if 'video' in project else '')
    return render_page(page, assets, shared, project=project, headline=title,
                       intro=project['description'], metric=metric, film=film, cover=media(project, page),
                       back=prefix(page) + CASES_URL + '#' + project['id'], next_link=next_link)


def render_catalog(assets, shared):
    collection = data('components/cases')
    ids = [item['id'] for item in collection['projects']]
    if 'demo' in ids:
        raise ValueError('Адрес cases/demo/ занят образцом страницы проекта')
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
        audit_url=escape(data('components/offices')['max']),
        filters=filters, header=shared['header'], contact=shared['contact'], footer=shared['footer'])
    return '\n'.join(line for line in source.splitlines() if line.strip()) + '\n'
