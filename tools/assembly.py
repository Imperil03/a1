"""Общие операции статической сборки A1. Все пути считаются от корня сайта."""
from functools import lru_cache
from hashlib import sha256
from html import escape
from pathlib import Path
from textwrap import indent
import argparse
import json
import re

ROOT = Path(__file__).resolve().parents[1]
ABOUT = 'about_us/index.html'
HOME = 'index.html'
REVIEWS_URL = 'reviews/'
REVIEWS = REVIEWS_URL + 'index.html'
CAREERS_URL = 'careers/'
CAREERS = CAREERS_URL + 'index.html'
CASES_URL = 'cases/'
CASES = CASES_URL + 'index.html'
BLOG_URL = 'blog/'
BLOG = BLOG_URL + 'index.html'
PRICES_URL = 'prices/'
PRICES = PRICES_URL + 'index.html'
CONTACTS_URL = 'kontakty/'
CONTACTS = CONTACTS_URL + 'index.html'
DEVELOPMENT_URL = 'preview/razrabotka-sajtov/'
DEVELOPMENT = DEVELOPMENT_URL + 'index.html'
ADVERTISING_URL = 'preview/kontekstnaya-reklama/'
ADVERTISING = ADVERTISING_URL + 'index.html'
MARKETING_URL = 'preview/complex-marketing/'
MARKETING = MARKETING_URL + 'index.html'
SEO_URL = 'preview/seo/'
SEO = SEO_URL + 'index.html'
LINK_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def component(name, **slots):
    """Сохраняем отступ многострочного фрагмента в готовом HTML."""
    template = read(f'tools/components/{name}.html.in').rstrip()
    for spaces, key in re.findall(r'^([ ]+)\{(\w+)\}$', template, re.M):
        slots[key] = indent(slots[key], spaces).lstrip()
    return template.format(**slots)


def breadcrumbs(page, label, *, parent=None):
    root = prefix(page)
    item = f'<li><a href="{root}{escape(parent[0])}">{escape(parent[1])}</a></li>' if parent else ''
    return component('breadcrumbs', root=root, parent=item, label=escape(label))


def unique_keys(pairs):
    values = {}
    for key, value in pairs:
        if key in values:
            raise ValueError(f'Повтор поля JSON «{key}»')
        values[key] = value
    return values


@lru_cache(maxsize=None)
def data(path):
    return json.loads(read('tools/' + path + '.json'), object_pairs_hook=unique_keys)


def services():
    """Один JSON на услугу, вложенные каталоги повторяют адрес внутри preview/."""
    directory = ROOT / 'tools/services'
    for path in sorted(directory.rglob('*.json')):
        slug = path.relative_to(directory).with_suffix('').as_posix()
        if not re.fullmatch(r'[a-z0-9]+(?:[-/][a-z0-9]+)*', slug) or slug == 'company/about':
            raise ValueError(f'Недопустимый адрес услуги {slug}')
        yield f'preview/{slug}/index.html', data('services/' + slug)


def prefix(page):
    return '../' * (len(Path(page).parts) - 1)


@lru_cache(maxsize=None)
def version(asset, source=None):
    # Для файлов текущей сборки считаем версию до записи на диск, в том числе при --check.
    content = source.encode('utf-8') if source is not None else (ROOT / asset).read_bytes()
    if asset.endswith(('.css', '.js', '.svg')):
        content = content.replace(b'\r\n', b'\n')
    return sha256(content).hexdigest()[:10]


def stamp(text, asset, *, url=None, source=None):
    url = url or asset
    result, edits = re.subn(re.escape(url) + r'(?:\?v=[\w-]+)?(?=")',
                            url + '?v=' + version(asset, source), text)
    if edits != 1:
        raise ValueError(f'Ожидается одно подключение {asset}, найдено {edits}')
    return result


def replace(text, begin, end, block):
    if text.count(begin) != 1 or text.count(end) != 1 or text.index(begin) > text.index(end):
        raise ValueError(f'Нарушены границы блока {begin} … {end}')
    return text[:text.index(begin)] + block + text[text.index(end) + len(end):]


def run(description, render):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument('--check', action='store_true', help='Сравнить результат без записи')
    args = parser.parse_args()
    pages = render()
    changes = {path: text for path, text in pages.items()
               if not (ROOT / path).is_file() or read(path) != text}
    if args.check and changes:
        raise SystemExit('Нужно пересобрать: ' + ', '.join(changes))
    for path, text in changes.items():
        target = ROOT / path
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_bytes(text.encode('utf-8'))
    print(f'Файлов: {len(pages)}, обновлено: {len(changes)}.')
