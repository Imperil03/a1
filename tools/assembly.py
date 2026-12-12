"""Общие операции статической сборки A1. Все пути считаются от корня сайта."""
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re

ROOT = Path(__file__).resolve().parents[1]
ABOUT = 'about_us/index.html'
HOME = 'index.html'
DEVELOPMENT = 'preview/razrabotka-sajtov/index.html'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


@lru_cache(maxsize=None)
def data(path):
    return json.loads(read('tools/' + path + '.json'))


def prefix(page):
    return '../' * (len(Path(page).parts) - 1)


@lru_cache(maxsize=None)
def version(asset, source=None):
    # Для файлов текущей сборки считаем версию до записи на диск, в том числе при --check.
    content = source.encode('utf-8') if source is not None else (ROOT / asset).read_bytes()
    if asset.endswith(('.css', '.js')):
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
