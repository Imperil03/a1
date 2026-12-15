"""Проверка ссылок, ресурсов и подключений статического сайта без сетевых запросов."""
from collections import Counter, defaultdict
from hashlib import sha256
from functools import lru_cache
from html.parser import HTMLParser
from xml.etree import ElementTree
from urllib.parse import unquote, urljoin, urlsplit
import re

import blog
import cases
import case_gallery
from assembly import (ABOUT, BLOG_URL, CAREERS, CAREERS_URL, CASES, CASES_URL, CONTACTS, CONTACTS_URL,
                      HOME, PRICES, REVIEWS, REVIEWS_URL, ROOT, data, read, services)

BASE = 'https://imperil03.github.io/a1/'
SERVICES = dict(services())
CASE_DETAILS = {page for page, _, _ in cases.detail_pages()}
DESIGNED = {HOME, ABOUT, CAREERS, CASES, CONTACTS, PRICES, REVIEWS, *SERVICES, cases.DEMO_PAGE,
            *CASE_DETAILS, *case_gallery.PREVIEWS, *blog.pages()}
FOLDERS = {'assets', 'prototype', 'preview', 'about_us', 'prices', CASES_URL, CONTACTS_URL,
           CAREERS_URL, BLOG_URL, REVIEWS_URL, *(path.split('/')[0] for path in SERVICES)}
FOLDERS.update(page.split('/')[0] for page in case_gallery.PREVIEWS)
FILES = {HOME} | {p.relative_to(ROOT).as_posix() for folder in FOLDERS
                  for p in (ROOT / folder).rglob('*') if p.is_file()}
PAGES = {file for file in FILES if file.endswith('.html')}
MEDIA = {'src', 'poster', 'data-wave-src', 'data-cube', 'data-triangle', 'data-case-video-src',
         'data-case-small-src', 'data-critter-src'}


class Page(HTMLParser):
    def __init__(self, name, source=None):
        super().__init__()
        self.base = urljoin(BASE, name)
        self.ids = Counter()
        self.links = []
        self.anchors = []
        self.placeholders = 0
        self.new_tabs = set()
        self.controls = set()
        self.resources = Counter()
        self.company = []
        self.headings = 0
        self.is_service = False
        self.hero = {}
        self.sections = []
        self.menu = []
        self.h2 = set()
        self.stage_count = 0
        self.stage_art = 0
        self.stage_details = 0
        self.robots = ''
        self.in_menu = False
        self.feed(read(name) if source is None else source)
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'base':
            self.base = urljoin(self.base, attrs['href'])
            return
        if tag == 'img' and not attrs.get('src') and not attrs.get('srcset'):
            raise ValueError(f'{self.base} — у изображения нет источника')
        if tag == 'h1':
            self.headings += 1
        classes = attrs.get('class', '').split()
        if tag == 'meta' and attrs.get('name') == 'robots':
            self.robots = attrs.get('content', '')
        if tag == 'h2':
            self.h2.add(attrs.get('id'))
        if 'beat' in classes and tag == 'li':
            self.stage_count += 1
        if tag == 'details' and attrs.get('id', '').startswith('service-stage-'):
            self.stage_details += 1
        if 'stage-art' in classes and tag == 'svg' and attrs.get('aria-label'):
            self.stage_art += 1
        if tag == 'body':
            self.is_service = 'service-page' in classes
        if tag == 'section' and 'data-source-section' in attrs:
            self.sections.append(attrs['data-source-section'])
        if tag == 'div' and attrs.get('id') == 'service-index-links':
            self.in_menu = True
        if tag == 'a' and attrs.get('href') == '#':
            if attrs.get('aria-disabled') != 'true' or attrs.get('tabindex') != '-1':
                raise ValueError(f'{self.base} — ссылка-заглушка доступна для перехода')
            self.placeholders += 1
            # Пустой якорь не является переходом на саму страницу или на её <base>.
            del attrs['href']
        if tag == 'a' and attrs.get('href'):
            destination = urljoin(self.base, attrs['href'])
            self.anchors.append(destination)
            if attrs.get('target') == '_blank':
                self.new_tabs.add(destination)
        if tag == 'a' and self.in_menu and 'href' in attrs:
            self.menu.append(attrs['href'].removeprefix('#'))
        for name in ('hero-category', 'hero-statement'):
            if name in classes:
                self.hero[name] = (tag, attrs.get('role'))
        if 'id' in attrs:
            self.ids[attrs['id']] += 1
        for key in ('aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-details'):
            self.controls.update(attrs.get(key, '').split())
        if 'company-link' in attrs.get('class', '').split():
            self.company.append((urljoin(self.base, attrs['href']), attrs.get('target', '_self')))
        for key in MEDIA | {'href'}:
            if attrs.get(key):
                self.links.append(urljoin(self.base, attrs[key]))
        if 'srcset' in attrs:
            for source in attrs['srcset'].split(','):
                self.links.append(urljoin(self.base, source.split()[0]))
        # Считаем непосредственно подключённые ресурсы, без preload и версии в URL.
        if tag == 'script' and attrs.get('src'):
            asset = attrs['src']
        elif tag == 'link' and 'stylesheet' in (attrs.get('rel') or '').lower().split():
            asset = attrs['href']
        else:
            return
        self.resources[unquote(urlsplit(urljoin(self.base, asset)).path)] += 1

    def handle_endtag(self, tag):
        if tag == 'div':
            self.in_menu = False


@lru_cache(maxsize=None)
def svg_ids(path):
    root = ElementTree.parse(ROOT / path)
    return {node.attrib['id'] for node in root.iter() if 'id' in node.attrib}


def inspect(pages):
    contacts = data('components/offices')
    messengers = {contacts['max'], contacts['telegram']}
    for name in DESIGNED - pages.keys():
        yield f'{name} — нет собранной страницы'
    references = set()
    for name, page in pages.items():
        for key, count in (page.ids | page.resources).items():
            if count > 1:
                yield f'{name} — повтор {key}'
        if not name.startswith('prototype/') and page.is_service != (name in SERVICES):
            yield f'{name} — страница услуги и файл в tools/services не соответствуют друг другу'
        if name in DESIGNED:
            if page.company != [(BASE + 'about_us/', '_self')]:
                yield f'{name} — проверьте ссылку «О компании»'
            if page.headings != 1:
                yield f'{name} — найдено H1 {page.headings}'
            if set(page.robots.lower().replace(' ', '').split(',')) != {'noindex', 'nofollow'}:
                yield f'{name} — предпросмотр должен оставаться закрытым от индексации'
            if page.is_service:
                spec = SERVICES[name]
                variant = spec['process'].get('variant')
                folded = variant == 'accordion'
                stages = len(spec['process']['items'])
                if (page.stage_count != stages or not stages or
                        any(f'service-stage-{i}' not in page.ids for i in range(1, stages + 1)) or
                        page.stage_art != (0 if variant in ('accordion', 'timeline', 'rows') else stages) or
                        page.stage_details != (stages if folded else 0)):
                    yield f'{name} — проверьте раскрытия или подписи иллюстраций этапов'
                if set(page.menu) - page.h2:
                    yield f'{name} — пункты меню услуги должны вести к H2'
                if not page.menu or page.sections != ['service-hero-title', *page.menu, 'contact-title']:
                    yield f'{name} — порядок разделов и ссылок меню не совпадает'
                if len(page.sections) != len(set(page.sections)):
                    yield f'{name} — повторный раздел услуги'
                expected = ({'hero-statement': ('h1', None)} if spec['hero'].get('statement_as_h1')
                            else {'hero-category': ('h1', None), 'hero-statement': ('p', None)})
                if page.hero != expected:
                    yield f'{name} — проверьте назначение H1 в первом экране'
            for key in page.controls - page.ids.keys():
                yield f'{name} — нет элемента с id="{key}"'
        for link in page.links:
            references.add((name, link))

    # Файлы из этих каталогов подключаются в HTML через сборщик.
    # У сцены футера собственный загрузчик модулей в assets/footer-critter/.
    connected = {asset for page in pages.values() for asset in page.resources}
    for path in FILES:
        if (path.startswith(('assets/css/', 'assets/js/')) and path.endswith(('.css', '.js'))
                and urlsplit(BASE + path).path not in connected):
            yield f'{path} — ресурс не подключён ни на одной странице'
        if path.endswith('.css'):
            for url in re.findall(r"""url\(\s*['"]?([^'")\s]+)""", read(path)):
                references.add((path, urljoin(BASE + path, url)))

    for name, link in sorted(references):
        if not link.startswith(BASE):
            url = urlsplit(link)
            if url.hostname in ('max.ru', 't.me', 'telegram.me') and link not in messengers:
                yield f'{name} — ссылка на мессенджер не совпадает с контактами A1'
            continue
        parts = urlsplit(link[len(BASE):])
        path = unquote(parts.path)
        if not path or path.endswith('/'):
            path += 'index.html'
        if path not in FILES:
            yield f'{name} — не найден {path}'
        elif path.endswith('.svg') and parts.fragment and unquote(parts.fragment) not in svg_ids(path):
            yield f'{name} — не найдена иллюстрация {path}#{parts.fragment}'
        elif path in pages and parts.fragment and unquote(parts.fragment) not in pages[path].ids:
            yield f'{name} — не найден {path}#{parts.fragment}'
        elif path in DESIGNED and name in pages and link in pages[name].new_tabs:
            yield f'{name} — внутренняя страница открывается в новой вкладке {path}'
        elif path.startswith('preview/') and path.removeprefix('preview/') in SERVICES:
            yield f'{name} — ссылка на старый адрес услуги {path}'
        elif path.startswith('prototype/blog/'):
            yield f'{name} — ссылка на прежнюю версию блога'
        elif path == 'prototype/complex-marketing/index.html':
            yield f'{name} — ссылка на прежнюю версию комплексного маркетинга'
        elif path == 'prototype/razrabotka-sajtov/index.html':
            yield f'{name} — ссылка на прежнюю версию разработки сайтов'
        elif path == 'prototype/prices/index.html':
            yield f'{name} — ссылка на прежнюю версию цен'
        elif path == 'prototype/seo/index.html':
            yield f'{name} — ссылка на прежнюю версию SEO-продвижения'
        elif path == 'prototype/kontekstnaya-reklama/index.html':
            yield f'{name} — ссылка на прежнюю версию контекстной рекламы'
        elif path == 'prototype/kontakty/index.html' and name != path:
            yield f'{name} — ссылка на прежнюю версию контактов'
        elif path == 'prototype/company/careers/index.html':
            yield f'{name} — ссылка на прежнюю версию вакансий'
        elif path == 'prototype/company/reviews/index.html':
            yield f'{name} — ссылка на прежнюю версию отзывов'
        elif path in ('preview/company/about/index.html', 'prototype/company/about/index.html'):
            yield f'{name} — ссылка на прежний адрес компании'


def duplicates():
    # Не читаем большие медиафайлы, если у них даже нет совпадений по размеру.
    sizes = defaultdict(list)
    for path in FILES:
        if path.endswith(('.svg', '.png', '.jpg', '.webp', '.mp4', '.webm', '.woff2', '.js', '.css')):
            sizes[(ROOT / path).stat().st_size].append(path)
    for group in sizes.values():
        if len(group) < 2:
            continue
        by_hash = {}
        for path in sorted(group):
            digest = sha256((ROOT / path).read_bytes()).digest()
            if digest in by_hash:
                yield f'Одинаковые файлы {path} и {by_hash[digest]}'
            by_hash[digest] = path


if __name__ == '__main__':
    pages = {name: Page(name) for name in sorted(PAGES)}
    errors = [*inspect(pages), *duplicates()]
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'Проверено HTML-страниц: {len(pages)}. Локальные ссылки и подключения в порядке.')
