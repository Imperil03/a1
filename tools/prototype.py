"""Сверить архивный прототип с коммитом до дизайна или восстановить через --restore."""

import argparse
from hashlib import sha256
from io import BytesIO
import re
from subprocess import check_output
from zipfile import ZipFile

from assembly import ROOT

REVISION = '4c852b69f091536932962a528a104f84ead948d6'
# В исходном макете это были примеры контактных данных. Текст оставляем как в макете.
PLACEHOLDERS = {'tel:+73462000000', 'tel:+73452000000', 'mailto:hello@a1-reklama.ru', 'https://t.me/a1reklama'}


def snapshot():
    # Отдельная команда. Сборка основного сайта не требует истории Git.
    archive = check_output(['git', '-c', 'core.autocrlf=false', 'archive', '--format=zip',
                            REVISION, 'prototype'], cwd=ROOT)
    with ZipFile(BytesIO(archive)) as source:
        files = {}
        for name in source.namelist():
            if name.endswith('/') or name.startswith(('prototype/_next/', 'prototype/test/', 'prototype/team/team-')):
                continue
            if name in ('prototype/apple-icon', 'prototype/index.txt', 'prototype/assets/a1-rekvizity.txt'):
                continue
            content = source.read(name)
            if name.endswith(('.css', '.js', '.html', '.svg')):
                content = content.replace(b'\r\n', b'\n').rstrip() + b'\n'
                content = re.sub(rb'[ \t]+(?=\n)', b'', content)
            files[name] = content

    def link(match):
        target = match[1]
        # У внутренних страниц есть <base>, у главной относительные ссылки от prototype/.
        section = target.endswith('/') and not target.startswith(('.', '/')) and '://' not in target
        if target in PLACEHOLDERS or (section and 'prototype/' + target + 'index.html' not in files):
            return f'data-planned-href="{target}" aria-disabled="true" tabindex="-1"'
        return match[0]

    def versioned(match):
        asset = files['prototype/' + match[2]]
        return f'{match[1]}="{match[2]}?v={sha256(asset).hexdigest()[:10]}"'

    for path, content in files.items():
        if not path.endswith('.html'):
            continue
        html = content.decode('utf-8').replace('<meta charset="utf-8">',
            '<meta charset="utf-8">\n    <meta name="robots" content="noindex, nofollow">', 1)
        html = re.sub(r'\bhref="([^"]+)"', link, html)
        html = re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=[\w-]+)?"', versioned, html)
        files[path] = html.encode('utf-8')
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--restore', action='store_true', help='Восстановить файлы в prototype/')
    args = parser.parse_args()
    changes = []
    for name, content in snapshot().items():
        path = ROOT / name
        current = path.read_bytes() if path.is_file() else None
        if current and name.endswith(('.css', '.js', '.svg', '.html')):
            current = current.replace(b'\r\n', b'\n')
        if current != content:
            changes.append(name)
            if args.restore:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(content)
    if changes and not args.restore:
        raise SystemExit('Отличия от исходного прототипа:\n' + '\n'.join(changes))
    print(f'Архивный прототип {REVISION[:7]}. Восстановлено файлов: {len(changes)}.')
