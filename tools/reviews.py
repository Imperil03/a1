"""Общая подборка отзывов и полная страница с письмами компаний."""
from html import escape
import re
from textwrap import dedent
from urllib.parse import urlencode

from assembly import (REVIEWS, REVIEWS_URL, ROOT, breadcrumbs, component, data,
                      prefix as page_prefix, replace)

START = '<!-- reviews:begin -->'
END = '<!-- reviews:end -->'


ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"></path></svg>'


def image(prefix, name, size, alt=''):
    path = 'assets/reviews/' + name
    if not (ROOT / path).is_file():
        raise FileNotFoundError(path)
    return (f'<img src="{escape(prefix + path)}" alt="{escape(alt)}" '
            f'width="{size[0]}" height="{size[1]}">')


def platform_html(item, prefix, *, search=False):
    url = item['url']
    attrs = ''
    if search and not url:
        # Пока у Google нет прямой ссылки, ищем агентство по адресу из контактов.
        office = data('components/offices')['offices']['surgut']
        query = f'A1-Интернет Эксперт, {office["city"]}, {office["address"]}'
        url = 'https://www.google.com/maps/search/?' + urlencode({'api': 1, 'query': query})
        attrs = ' aria-label="Google Maps — найти A1 в Сургуте" title="Найти A1 в Сургуте"'
    start = (f'<a class="reviews-platform" href="{escape(url)}"{attrs}>'
             if url else '<span class="reviews-platform">')
    end = '</a>' if url else '</span>'
    rating = ''
    if item['score']:
        value = escape(item['score'])
        rating = f'<span class="review-platform-rating" aria-label="{value} из 5">{value}</span>'
    logo = image(prefix, item['icon'], (28, 28))
    return f'<li>{start}{logo}<span>{escape(item["name"])}</span>{rating}{end}</li>'


def card_html(item, platform, prefix, direct, *, full=False):
    author = escape(item['author'])
    stars = image(prefix, 'stars-five.svg', (108, 20), '5 из 5')
    stamp = f'<time datetime="{escape(item["date"])}">{escape(item["display_date"])}</time>'
    logo = image(prefix, platform['icon'], (18, 18))
    quote = escape(item.get('full_quote', item['quote']) if full else item['quote'])
    cite = escape(item['cite'])
    disclosure = ''
    if not full and item.get('full_quote'):
        disclosure = f'''
              <details class="review-disclosure" name="a1-reviews">
                <summary><span class="review-more">Читать полностью</span><span class="review-close">Свернуть</span></summary>
                <blockquote cite="{cite}">{escape(item["full_quote"])}</blockquote>
              </details>'''
    href = cite if direct else escape(platform['url'])
    label = escape(platform['direct_label'] if direct else platform['source_label'])
    source = f' data-review-card="{escape(item["platform"])}"' if full else ''
    return f'''          <li class="review-card"{source}>
            <header class="review-meta"><strong>{author}</strong>{stars}{stamp}</header>
            <blockquote class="review-excerpt" cite="{cite}">{quote}</blockquote>
            <div class="review-actions">
              <a class="review-source" href="{href}">{logo}{label}{ARROW}</a>{disclosure}
            </div>
          </li>'''


def render_reviews(page, data):
    prefix = page_prefix(page['file'])
    platforms = data['platforms']
    sources = '\n'.join('            ' + platform_html(p, prefix) for p in platforms.values())
    direct = set(page.get('direct_sources', []))
    cards = '\n'.join(card_html(item, platforms[item['platform']], prefix, item['cite'] in direct)
                      for item in data['reviews'])
    more = ''
    if page.get('all_reviews'):
        more = f'\n      <a class="text-link service-all-reviews" href="{prefix}{REVIEWS_URL}">Все отзывы</a>'
    return f'''{START}
      <h2 id="reviews-title">{escape(page["title"])}</h2>
      <div class="reviews-layout">
        <div class="reviews-sidebar">
          <ul aria-label="Площадки отзывов" class="reviews-platforms" role="list">
{sources}
          </ul>
          <div class="review-navigation" data-gallery-controls role="group" aria-label="Навигация по отзывам" hidden>
            <span class="review-announcement" role="status" aria-live="polite" aria-atomic="true"></span>
            <div class="track-controls">
              <button type="button" aria-controls="review-track" aria-label="Предыдущий отзыв" data-track-prev>{ARROW}</button>
              <button type="button" aria-controls="review-track" aria-label="Следующий отзыв" data-track-next>{ARROW}</button>
            </div>
          </div>
        </div>
        <ul aria-label="Отзывы клиентов" class="review-track" data-gallery="reviews" id="review-track" tabindex="0">
{cards}
        </ul>
      </div>{more}
      {END}'''


def assemble(source, page, data):
    return replace(source, START, END, render_reviews(page, data))


def letter_html(letter, prefix, lazy):
    path = 'prototype/assets/reviews/letters/' + letter['file']
    if not (ROOT / path).is_file():
        raise FileNotFoundError(path)
    width, height = letter['size']
    return component(
        'review-letter', company=escape(letter['company']), url=escape(prefix + path),
        caption=re.sub(r'(?<=[а-яё])(?=[А-ЯЁ])', '<wbr>', escape(letter['company'])),
        width=width, height=height, loading=' loading="lazy"' if lazy else '',
        paragraphs='\n'.join(f'<p>{escape(text)}</p>' for text in letter['text']),
        role=escape(letter['role']), author=escape(letter['author']))


def render_page(info, *, assets, header, footer):
    prefix = page_prefix(REVIEWS)
    letters = data('review-letters')
    platforms = info['platforms']
    available = {item['platform'] for item in info['reviews']}
    filters, sources, cards = [], [], []
    for key, platform in platforms.items():
        sources.append(platform_html(platform, prefix, search=key == 'google'))
        if key in available:
            filters.append(
                f'<button type="button" data-review-filter="{escape(key)}" aria-pressed="false" '
                f'aria-controls="review-track" data-url="{escape(platform["url"])}">'
                f'{escape(platform["name"])}</button>')
    for item in info['reviews']:
        platform = platforms[item['platform']]
        cards.append(dedent(card_html(item, platform, prefix, 'direct_label' in platform, full=True)))
    return component(
        'reviews-page', assets=assets, header=header, footer=footer,
        breadcrumbs=breadcrumbs(REVIEWS, 'Отзывы', parent=('about_us/', 'О компании')),
        logos=''.join(image(prefix, p['icon'], (28, 28)) for p in platforms.values()),
        letters='\n'.join(letter_html(item, prefix, i >= 4) for i, item in enumerate(letters)),
        sources='\n'.join(sources), filters='\n'.join(filters), cards='\n'.join(cards),
        write_url=escape(platforms['2gis']['url']), arrow=ARROW) + '\n'
