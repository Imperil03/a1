"""Статический каталог блога, профили и статьи A1."""
from datetime import date
from functools import lru_cache
from html import escape
from math import ceil
from pathlib import PurePosixPath
import re

from assembly import (ADVERTISING_URL, BLOG, BLOG_URL, DEVELOPMENT_URL, LINK_ARROW,
                      MARKETING_URL, SEO_URL, breadcrumbs, component, data, prefix, read, service_link, version)

AUTHORS_URL = BLOG_URL + 'authors/'
MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
TOPICS = {
    'seo': (SEO_URL, 'SEO-продвижение сайтов'),
    'web': (DEVELOPMENT_URL, 'Разработка сайтов'),
    'tech': (DEVELOPMENT_URL, 'Разработка сайтов'),
    'ads': (ADVERTISING_URL, 'Контекстная реклама'),
    'analytics': (MARKETING_URL, 'Комплексный интернет-маркетинг'),
}
BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4q0-1.5 1.5-1.5h11Q19 2.5 19 4v17l-7-4.5Z"/></svg>'
CHAPTER = re.compile(r'^<h2 id="([a-z0-9-]+)" data-toc="([^"]+)">([^<]+)</h2>$', re.M)
SHORT_WORD = re.compile(r'\b(а|и|в|во|к|с|у|о|на|по|от|до|из|за|не|без|для|про) (?=\w)', re.I)


def keep_together(text):
    """Не оставляем короткий предлог или союз в конце строки заголовка и лида."""
    return SHORT_WORD.sub(r'\1' + '\u00a0', text)


def entry_path(directory, slug):
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
        raise ValueError(f'Недопустимый адрес в блоге: {slug}')
    return f'{directory}{slug}/index.html'


def article_path(slug):
    return entry_path(BLOG_URL, slug)


def author_path(slug):
    return entry_path(AUTHORS_URL, slug)


@lru_cache(maxsize=None)
def authors():
    """Публичные имена, должности, описания и фотографии из общего справочника."""
    people = {person['name']: person for person in data('team')['people']}
    result = {}
    for slug, name in data('blog')['authors'].items():
        if name not in people:
            raise ValueError(f'Нет автора «{name}» в tools/team.json')
        result[slug] = people[name]
    return result


def pages():
    yield BLOG
    for slug in authors():
        yield author_path(slug)
    for slug in data('blog')['articles']:
        yield article_path(slug)


def url(page, target=BLOG):
    return prefix(page) + target.removesuffix('index.html')


@lru_cache(maxsize=None)
def body(slug):
    return read(f'tools/blog/{slug}.html.in')


def metadata(item, slug):
    published = date.fromisoformat(item['date'])
    label = f'{published.day} {MONTHS[published.month - 1]} {published.year}'
    text = re.sub(r'<[^>]*>', ' ', body(slug))
    minutes = ceil(len((item['lead'] + ' ' + text).split()) / 165)
    return (f'<time datetime="{published}">{label}</time>',
            f'<span class="read-time"><svg viewBox="0 0 24 24" aria-hidden="true">'
            f'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>{minutes} мин</span>')


def portrait(page, person, *, lazy=False):
    if not person.get('portrait'):
        initials = ''.join(word[0] for word in person['name'].split()[:2])
        return f'<span class="author-photo" aria-hidden="true">{escape(initials)}</span>'
    path = 'assets/onest/' + person['portrait']
    loading = ' loading="lazy"' if lazy else ''
    return (f'<span class="author-photo photo-{escape(person["crop"])}">'
            f'<img src="{prefix(page)}{escape(path)}?v={version(path)}" alt="" '
            f'width="{person["width"]}" height="{person["height"]}"{loading} decoding="async"></span>')


def author_line(page, item, *, compact=False):
    key = item['author']
    author = authors()[key]
    name = escape(author['name'])
    target = author_path(key)
    if page == target:
        return ''
    if compact:
        return f'<a href="{url(page, target)}">{name}</a>'
    return (f'<a class="post-author" rel="author" href="{url(page, target)}">{portrait(page, author)}'
            f'<span>{name}<small>{escape(author["role"])}</small></span></a>')


def category_link(page, key):
    return (f'<a class="post-topic" href="{url(page)}?category={key}#materials">'
            f'{escape(data("blog")["categories"][key])}</a>')


def sprite_url(page):
    sprite = 'assets/blog/covers.svg'
    return f'{prefix(page)}{sprite}?v={version(sprite)}'


def cards(page, slugs):
    src = sprite_url(page)
    result = []
    for slug in slugs:
        item = data('blog')['articles'][slug]
        published, duration = metadata(item, slug)
        result.append(component(
            'blog-card', src=src, art=escape(item['cover']), slug=slug,
            heading='h2' if page == BLOG else 'h3', href=url(page, article_path(slug)),
            title=escape(item['title']), description=escape(item['description']),
            author=author_line(page, item, compact=True), published=published, duration=duration,
            category=item['category'], topic=category_link(page, item['category']), bookmark=BOOKMARK))
    return '\n'.join(result)


def catalog(info):
    topics = {'all': 'Все материалы', **info['categories']}
    tabs, options = [], []
    for key, name in topics.items():
        pressed = 'true' if key == 'all' else 'false'
        tabs.append(f'<button type="button" data-topic="{key}" aria-controls="post-grid" '
                    f'aria-pressed="{pressed}">{escape(name)}</button>')
        options.append(f'<option value="{key}">{escape(name)}</option>')
    title = escape(info['title']).split(' ', 1)
    return component('blog-catalog', title=f'{title[0]} <span>{title[1]}</span>', lead=escape(info['lead']),
                     mascot=component('blog-mascot'), tabs='\n'.join(tabs), options='\n'.join(options),
                     count=len(info['articles']), cards=cards(BLOG, info['articles']), bookmark=BOOKMARK)


def chapters(slug, page):
    # В начале файла — короткий ответ. Из H2 одновременно строим главу и пункт оглавления.
    text = body(slug).format(development=prefix(page) + DEVELOPMENT_URL, seo=prefix(page) + SEO_URL)
    summary, *parts = CHAPTER.split(text)
    if not parts or len(parts) != 4 * text.count('<h2'):
        raise ValueError(f'{slug}: у каждой главы должен быть H2 с id и data-toc')
    links, sections = [], []
    for index in range(0, len(parts), 4):
        key, label, title, copy = parts[index:index + 4]
        number = index // 4 + 1
        links.append(f'<li><a href="#{key}"><span aria-hidden="true">{number:02}</span>{escape(label)}</a></li>')
        sections.append(component('blog-chapter', key=key, title=keep_together(title), copy=copy.strip()))
    return summary.strip(), '\n'.join(links), '\n'.join(sections)


def article(page, slug, item):
    summary, toc, sections = chapters(slug, page)
    published, duration = metadata(item, slug)
    service_url, service_name = TOPICS[item['category']]
    if len(set(item['related'])) != 3 or slug in item['related']:
        raise ValueError(f'{slug}: нужны три другие статьи по теме')
    person = authors()[item['author']]
    profile = component('blog-byline', author_name=escape(person['name']), role=escape(person['role']),
                        specialty=escape(person['profile']['description']), portrait=portrait(page, person, lazy=True),
                        author=url(page, author_path(item['author'])), arrow=LINK_ARROW)
    detail = ('<p>Развиваем структуру сайта, расширяем его видимость по целевым запросам '
              'и привлекаем поисковый трафик.</p>' if item['category'] == 'seo' else '')
    return component('blog-article', slug=slug, title=escape(keep_together(item['title'])),
                     lead=escape(keep_together(item['lead'])),
                     author=author_line(page, item), published=published, duration=duration,
                     topic=category_link(page, item['category']), bookmark=BOOKMARK,
                     toc=toc, summary=summary, chapters=sections, profile=profile,
                     service_link=service_link(prefix(page), service_url), service_name=service_name, service_detail=detail,
                     arrow=LINK_ARROW, catalog=url(page), cards=cards(page, item['related']))


def author_navigation(page, slug):
    """Обычные ссылки между профилями работают и без сценариев."""
    people = authors()
    if len(people) < 2:
        return ''
    keys = list(people)
    index = keys.index(slug)

    def neighbor(step, label):
        other = keys[(index + step) % len(keys)]
        name = escape(people[other]['name'])
        return (f'<a class="author-step" href="{url(page, author_path(other))}" aria-label="{label} — {name}">'
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>')

    items = []
    for key, person in people.items():
        label = f'<span class="author-label">{escape(person["name"])}</span>'
        content = portrait(page, person) + label
        if key == slug:
            items.append(f'<li><span aria-current="page">{content}</span></li>')
        else:
            items.append(f'<li><a href="{url(page, author_path(key))}">{content}</a></li>')
    return component('blog-author-nav', previous=neighbor(-1, 'Предыдущий автор'),
                     following=neighbor(1, 'Следующий автор'), profiles='\n'.join(items))


def render(page, **shared):
    info = data('blog')
    parent = (BLOG_URL, 'Блог')
    if page == BLOG:
        title, description = info['title'], info['lead']
        crumbs = breadcrumbs(page, 'Блог')
        content = catalog(info)
    elif page.startswith(AUTHORS_URL):
        slug = PurePosixPath(page).parent.name
        author = authors()[slug]
        title, description = author['name'], author['profile']['description']
        crumbs = breadcrumbs(page, title, parent=parent)
        articles = [key for key, item in info['articles'].items() if item['author'] == slug]
        art = component('blog-author-portrait', portrait=portrait(page, author), sprite=sprite_url(page))
        content = component('blog-author', author_name=escape(title), role=escape(author['role']),
                            art=art, specialty=escape(description), count=len(articles),
                            navigation=author_navigation(page, slug),
                            catalog=url(page), arrow=LINK_ARROW, cards=cards(page, articles))
    else:
        slug = PurePosixPath(page).parent.name
        item = info['articles'][slug]
        title, description = item['title'], item['description']
        crumbs = breadcrumbs(page, item['short'], parent=parent)
        content = article(page, slug, item)
    heading = title if page == BLOG else title + ' — ' + info['title']
    html = component('blog', **shared, title=escape(heading), description=escape(description),
                     breadcrumbs=crumbs, content=content)
    # Пустые подстановки описания услуги оставляют только отступ.
    return '\n'.join(line for line in html.splitlines() if line.strip()) + '\n'
