"""Проверка ссылок, ресурсов и подключений статического сайта без сетевых запросов."""
from collections import Counter, defaultdict
from hashlib import sha256
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
import re

from assembly import ABOUT, DEVELOPMENT, HOME, ROOT, read

BASE = 'https://imperil03.github.io/a1/'
DESIGNED = {HOME, DEVELOPMENT, ABOUT}
FILES = {HOME} | {p.relative_to(ROOT).as_posix() for folder in ('assets', 'prototype', 'preview', 'about_us')
                  for p in (ROOT / folder).rglob('*') if p.is_file()}
PAGES = {file for file in FILES if file.endswith('.html')}
MEDIA = {'src', 'poster', 'data-menu-art', 'data-case-video-src', 'data-trial-src'}


class Page(HTMLParser):
    def __init__(self, name):
        super().__init__()
        self.base = urljoin(BASE, name)
        self.ids = Counter()
        self.links = []
        self.controls = set()
        self.resources = Counter()
        self.company = []
        self.headings = 0
        self.is_service = False
        self.hero = {}
        self.feed(read(name))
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
        if tag == 'body':
            self.is_service = 'service-page' in classes
        for name in ('hero-category', 'hero-statement'):
            if name in classes:
                self.hero[name] = (tag, attrs.get('role'))
        if 'id' in attrs:
            self.ids[attrs['id']] += 1
        for key in ('aria-controls', 'aria-labelledby', 'aria-describedby'):
            self.controls.update(attrs.get(key, '').split())
        if 'company-link' in attrs.get('class', '').split():
            self.company.append((urljoin(self.base, attrs['href']), attrs.get('target', '_self')))
        for key in MEDIA | {'href'}:
            if attrs.get(key):
                self.links.append(urljoin(self.base, attrs[key]))
        if 'srcset' in attrs:
            for source in attrs['srcset'].split(','):
                self.links.append(urljoin(self.base, source.split()[0]))
        if (tag == 'script' and attrs.get('src')) or (tag == 'link' and attrs.get('rel') == 'stylesheet'):
            asset = attrs.get('src') or attrs['href']
            self.resources[urlsplit(urljoin(self.base, asset)).path] += 1


def inspect(pages):
    references = set()
    for name, page in pages.items():
        for key, count in (page.ids | page.resources).items():
            if count > 1:
                yield f'{name} — повтор {key}'
        if name in DESIGNED:
            if page.company != [(BASE + 'about_us/', '_self')]:
                yield f'{name} — проверьте ссылку «О компании»'
            if page.headings != 1:
                yield f'{name} — найдено H1 {page.headings}'
            if page.is_service:
                if page.hero.get('hero-category') != ('h1', None):
                    yield f'{name} — название услуги над слоганом должно быть H1'
                if page.hero.get('hero-statement') != ('p', None):
                    yield f'{name} — маркетинговый слоган должен быть абзацем без роли заголовка'
            for key in page.controls - page.ids.keys():
                yield f'{name} — нет элемента с id="{key}"'
        for link in page.links:
            references.add((name, link))

    for path in FILES:
        if path.endswith('.css'):
            for url in re.findall(r"""url\(\s*['"]?([^'")\s]+)""", read(path)):
                references.add((path, urljoin(BASE + path, url)))

    for name, link in sorted(references):
        if not link.startswith(BASE):
            continue
        parts = urlsplit(link[len(BASE):])
        path = unquote(parts.path)
        if not path or path.endswith('/'):
            path += 'index.html'
        if path not in FILES:
            yield f'{name} — не найден {path}'
        elif path in pages and parts.fragment and unquote(parts.fragment) not in pages[path].ids:
            yield f'{name} — не найден {path}#{parts.fragment}'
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
