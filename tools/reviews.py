"""Статический блок отзывов A1. Для проверки без записи добавьте --check."""
import argparse
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
START = '<!-- reviews:begin -->'
END = '<!-- reviews:end -->'
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"></path></svg>'


def image(prefix, name, size, alt=''):
    path = 'assets/reviews/' + name
    if not (ROOT / path).is_file():
        raise FileNotFoundError(path)
    return (f'<img src="{escape(prefix + path)}" alt="{escape(alt)}" '
            f'width="{size[0]}" height="{size[1]}">')


def platform_html(item, prefix):
    # Не выводим рейтинг и ссылку, если они не указаны в исходных данных.
    url = item['url']
    start = (f'<a class="reviews-platform" href="{escape(url)}">'
             if url else '<span class="reviews-platform">')
    end = '</a>' if url else '</span>'
    rating = ''
    if item['score']:
        value = escape(item['score'])
        rating = f'<span class="review-platform-rating" aria-label="{value} из 5">{value}</span>'
    logo = image(prefix, item['icon'], (28, 28))
    return f'<li>{start}{logo}<span>{escape(item["name"])}</span>{rating}{end}</li>'


def card_html(item, platform, prefix, direct, index):
    author = escape(item['author'])
    initials = escape(''.join(part[0] for part in item['author'].split()[:2]))
    stars = image(prefix, 'stars-five.svg', (108, 20), '5 из 5')
    stamp = f'<time datetime="{escape(item["date"])}">{escape(item["display_date"])}</time>'
    logo = image(prefix, platform['icon'], (18, 18))
    quote = escape(item['quote'])
    cite = escape(item['cite'])
    disclosure = ''
    if item.get('full_quote'):
        disclosure = f'''
              <details class="review-disclosure" name="a1-reviews">
                <summary><span class="review-more">Читать полностью</span><span class="review-close">Свернуть</span></summary>
                <blockquote cite="{cite}">{escape(item["full_quote"])}</blockquote>
              </details>'''
    href = cite if direct else escape(platform['url'])
    label = escape(platform['direct_label'] if direct else platform['source_label'])
    return f'''          <li class="review-card">
            <header class="review-author">
              <span class="review-initials" data-tone="{index % 3}" aria-hidden="true">{initials}</span>
              <div class="review-meta"><strong>{author}</strong>{stars}{stamp}</div>
            </header>
            <blockquote class="review-excerpt" cite="{cite}">{quote}</blockquote>
            <div class="review-actions">
              <a class="review-source" href="{href}">{logo}{label}{ARROW}</a>{disclosure}
            </div>
          </li>'''


def render_reviews(page, data):
    # Страницы с <base> могут разрешать ресурсы от другого каталога.
    prefix = page.get('asset_prefix', '../' * (len(Path(page['file']).parts) - 1))
    platforms = data['platforms']
    sources = '\n'.join('            ' + platform_html(p, prefix) for p in platforms.values())
    direct = set(page.get('direct_sources', []))
    cards = '\n'.join(card_html(item, platforms[item['platform']], prefix, item['cite'] in direct, index)
                      for index, item in enumerate(data['reviews']))
    more = ''
    if page.get('all_reviews'):
        more = f'\n      <a class="text-link service-all-reviews" href="{prefix}prototype/company/reviews/">Все отзывы</a>'
    return f'''{START}
      <h2 id="reviews-title">{escape(page["title"])}</h2>
      <div class="reviews-layout">
        <div class="reviews-sidebar">
          <ul aria-label="Площадки отзывов" class="reviews-platforms" role="list">
{sources}
          </ul>
          <div class="review-navigation" role="group" aria-label="Навигация по отзывам" hidden>
            <span class="review-announcement" role="status" aria-live="polite" aria-atomic="true"></span>
            <div class="track-controls">
              <button type="button" aria-controls="review-track" aria-label="Предыдущий отзыв" data-track-prev>{ARROW}</button>
              <button type="button" aria-controls="review-track" aria-label="Следующий отзыв" data-track-next>{ARROW}</button>
            </div>
          </div>
        </div>
        <ul aria-label="Отзывы клиентов" class="review-track" data-reviews-controller="enhanced" id="review-track" tabindex="0">
{cards}
        </ul>
      </div>{more}
      {END}'''


def assemble(source, page, data):
    if source.count(START) != 1 or source.count(END) != 1:
        raise ValueError(f'{page["file"]} — проверьте границы блока отзывов')
    left, rest = source.split(START)
    _, right = rest.split(END)
    result = left + render_reviews(page, data) + right
    for asset in ('assets/css/reviews.css', 'assets/js/galleries.js'):
        version = sha256((ROOT / asset).read_bytes().replace(b'\r\n', b'\n')).hexdigest()[:10]
        result, edits = re.subn(re.escape(asset) + r'(?:\?v=[\w-]+)?(?=")', asset + '?v=' + version, result)
        if edits != 1:
            raise ValueError(f'{page["file"]} — ожидается одно подключение {asset}')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))
    patches = {}
    for page in data['pages']:
        path = ROOT / page['file']
        source = path.read_text(encoding='utf-8')
        result = assemble(source, page, data)
        if result != source:
            patches[path] = result
    if args.check and patches:
        raise SystemExit('Нужно пересобрать отзывы на ' + ', '.join(str(p.relative_to(ROOT)) for p in patches))
    for path, text in patches.items():
        path.write_bytes(text.encode('utf-8'))
    print(f'Проверено страниц: {len(data["pages"])}, отзывов: {len(data["reviews"])}, обновлено страниц: {len(patches)}.')


if __name__ == '__main__':
    main()
