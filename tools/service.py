"""Общий шаблон услуг. Данные каждой страницы находятся в tools/services/."""
from html import escape as esc
from itertools import groupby
from textwrap import indent
import re

import reviews
import team
from assembly import data, prefix, read, version


def component(name, **slots):
    """Сохраняем отступ многострочного фрагмента в готовом HTML."""
    template = read(f'tools/components/{name}.html.in').rstrip()
    for spaces, key in re.findall(r'^([ ]+)\{(\w+)\}$', template, re.M):
        slots[key] = indent(slots[key], spaces).lstrip()
    return template.format(**slots)


def media(root, path):
    if not re.fullmatch(r'assets/[\w./-]+', path) or '..' in path:
        raise ValueError(f'Некорректный путь к ресурсу {path}')
    return f'{root}{path}?v={version(path)}'


def fact(item):
    value = esc(item["value"])
    if item.get("nowrap"):
        value = f'<span class="nowrap">{value}</span>'
    return f'<div><dt>{value}</dt><dd>{esc(item["description"])}</dd></div>'


def intro(section, heading_id):
    return f'''<div class="sc-service-section-intro delivery-intro">
  <h2 class="service-content__title" id="{heading_id}">{esc(section["heading"])}</h2>
  <p class="sc-intro-copy">{esc(section["intro"])}</p>
</div>'''


def formats(section, heading_id, root):
    icons = data('components/service-icons')
    rows = []
    for order, item in enumerate(section['items']):
        icon = item['icon']
        terms = 'web-format-' + esc(item.get('id', icon)) + '-terms'
        target = root + item['path'] if 'path' in item else '#contact-title'
        action = item.get('action', section['action'])
        title = esc(item['title'])
        label = f'{title} — {esc(action)}'
        rows.append(f'''<li class="offer" style="--offer-stack-order: {order}">
  <a class="offer-link" href="{esc(target)}" aria-label="{label}" aria-describedby="{terms}" title="{label}">
    <svg class="offer-symbol" viewBox="0 0 60 60" aria-hidden="true" focusable="false">{icons[icon]}</svg>
    <h3 class="offer-title">{title}</h3>
    <div class="offer-copy"><p>{esc(item["audience"])}</p><p><strong>{esc(section["includes"])}</strong> {esc(item["features"])}</p></div>
    <div class="offer-price" id="{terms}"><strong>{esc(item["price"])}</strong><span class="format-timing">{esc(item["timing"])}</span></div>
    <span class="offer-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
  </a>
</li>''')
    answers = ''.join(f'<p>{esc(p)}</p>' for p in section['answer'])
    offers = indent('\n'.join(rows), '    ')
    return f'''{intro(section, heading_id)}
<div class="services-lab format-row-group" data-service-sheets>
  <ul class="offers-grid services-list format-rows">
{offers}
  </ul>
</div>
<div class="delivery-estimate">
  <details class="sc-service-cost-factors">
    <summary><h3 id="service-pricing-title">{esc(section["question"])}</h3></summary>
    {answers}
  </details>
  <a class="sc-button sc-button--primary" href="#contact-title">{esc(section["action"])} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a>
</div>'''


def approach(section, heading_id, root):
    movie = section['video']
    title = movie['title']
    sources = [f'<source src="{media(root, movie[ext])}" type="video/{ext}">'
               for ext in ('webm', 'mp4') if ext in movie]
    summary = (f' data-summary-start="{float(movie["summary_start"])}"'
               if 'summary_start' in movie else '')
    points = [f'''<div class="demand-decision">
  <h3 id="{esc(p["id"])}">{esc(p["heading"])}</h3>
  <p>{esc(p["copy"])}</p>
</div>''' for p in section['points']]
    return component('service-approach', id=heading_id, heading=section['heading_html'],
                     outcome=section['outcome_html'], points='\n'.join(points),
                     label=esc(f'ролик «{title}»'), caption=esc(movie.get('caption', title[:1].lower() + title[1:])),
                     width=int(movie['width']), height=int(movie['height']), summary=summary,
                     mp4=media(root, movie['mp4']), poster=media(root, movie['poster']), sources='\n'.join(sources))


def process(section, heading_id, root):
    sprite = media(root, section['sprite'])
    stages = []
    for n, stage in enumerate(section['items'], 1):
        name = esc(stage['heading'])
        stages.append(f'''<li class="beat">
  <div class="chapter">
    <h3 id="service-stage-{n}"><span class="num" aria-hidden="true">{n:02}.</span> <span class="name">{name}</span></h3>
    <div class="work"><p>{esc(stage["work"])}</p></div>
    <p class="outcome"><span class="result-label">Результат этапа:</span> {esc(stage["result"])}</p>
  </div>
  <div class="exhibit">
    <button type="button" class="hero-image" aria-haspopup="dialog" aria-label="Увеличить иллюстрацию. {name}">
      <svg class="stage-art" role="img" aria-label="{esc(stage["alt"])}" width="1200" height="820" viewBox="0 0 1200 820"><use href="{sprite}#{esc(stage["symbol"])}"/></svg>
      <span aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/></svg></span>
    </button>
  </div>
</li>''')
    return component('service-process', intro=intro(section, heading_id), count=len(stages),
                     stages='\n'.join(stages))


def handover(section, heading_id, root):
    icons = data('components/service-icons')
    items = [f'''<li>
  <svg viewBox="0 0 32 32" aria-hidden="true">{icons[i["icon"]]}</svg>
  <span>{i["label_html"]}</span>
</li>''' for i in section['items']]
    warranty = ''
    if note := section.get('warranty'):
        warranty = f'''<div class="delivery-warranty">
  <h3>{note["heading_html"]}</h3>
  <img src="{media(root, note["image"])}" width="560" height="560" alt="" loading="lazy" decoding="async">
  <p>{esc(note["copy"])}</p>
</div>'''
    articles = []
    for article in section['follow_up']:
        links = '\n    '.join(
            f'<a href="{root}{esc(link["path"])}">{esc(link["label"])} '
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg></a>'
            for link in article['links'])
        articles.append(f'''<article>
  <h3>{esc(article["heading"])}</h3>
  <p>{esc(article["copy"])}</p>
  <div class="delivery-follow-up__links">
    {links}
  </div>
</article>''')
    return component('service-handover', id=heading_id, heading=section['heading_html'],
                     intro=esc(section['intro']), list_heading=esc(section['list_heading']),
                     items='\n'.join(items), warranty=warranty, follow_up='\n'.join(articles))


def faq(section, heading_id, root):
    questions = []
    for item in section['items']:
        paragraphs = ''.join(f'<p>{p.replace("{root}", root)}</p>' for p in item['answer_html'])
        questions.append(f'''  <details id="{esc(item["id"])}">
    <summary>{esc(item["question"])}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16"/><path class="svc-plus-line" d="M12 4v16"/></svg></summary>
    <div class="faq-answer">{paragraphs}</div>
  </details>''')
    return (f'<header class="faq-intro"><h2 id="{heading_id}">{esc(section["heading"])}</h2></header>\n'
            '<div class="faq-list">\n' + '\n'.join(questions) + '\n</div>')


# Порядок разделов и ссылок в закреплённом меню задаётся один раз.
CASES_HEADING = 'service-cases-title'
SECTIONS = (
    ('formats', 'site-types-title', 'delivery-formats', formats),
    ('approach', 'service-approach-title', 'demand-section', approach),
    ('cases', CASES_HEADING, '', None),
    ('process', 'service-process-title', 'sc-service-process delivery-process', process),
    ('handover', 'service-after-launch-title', 'delivery-handover', handover),
    ('team', 'service-project-team-title', 'home-section team-section', None),
    ('reviews', 'reviews-title', 'home-section reviews-section', None),
    ('faq', 'service-faq-title', 'home-section faq-section', faq),
)


def render(page, spec, *, assets, shared, video_control):
    required = (('formats', 'items'), ('approach', 'points'), ('process', 'items'), ('faq', 'items'))
    for section, field in required:
        if not spec[section][field]:
            raise ValueError(f'{page} — нет данных в {section}.{field}')
    root = prefix(page)
    links, sections = [], []
    for key, heading_id, classes, renderer in SECTIONS:
        if key == 'handover' and key not in spec:
            continue
        section = spec[key]
        links.append(f'<a href="#{heading_id}">{esc(section["nav"])}</a>')
        if key == 'cases':
            sections.append((False, shared['cases']))
            continue
        if key == 'team':
            content = team.render_team(dict(section, file=page, heading_id=heading_id), data('team')['people'])
        elif key == 'reviews':
            content = reviews.render_reviews(dict(section, file=page), data('reviews'))
        else:
            content = renderer(section, heading_id, root)
        in_content = 'home-section' not in classes.split()
        anchor = '' if in_content else f' id="{key}"'
        wrapper = 'sc-container' if in_content else 'section-inner'
        block = f'''<section class="{classes}"{anchor} data-source-section="{heading_id}" aria-labelledby="{heading_id}">
  <div class="{wrapper}">
{indent(content, '    ')}
  </div>
</section>'''
        sections.append((in_content, block))
        if key == 'process' and section.get('strip'):
            if not re.fullmatch(r'[a-z0-9-]+', section['strip']):
                raise ValueError(f'{page} — неверное имя ленты платформ')
            sections.append((True, component(section['strip'], root=root)))

    groups = []
    for in_content, group in groupby(sections, key=lambda pair: pair[0]):
        content = '\n'.join(block for _, block in group)
        if in_content:
            content = '<div class="service-content">\n' + indent(content, '  ') + '\n</div>'
        groups.append(content)

    hero = spec['hero']
    movie = hero['video']
    accent, continuation = hero['slogan']
    return component('service', root=root, assets=assets, header=shared['header'], footer=shared['footer'],
                     contact=shared['contact'], title=esc(spec['title']), description=esc(spec['description']),
                     heading=esc(hero['heading']), accent=esc(accent), continuation=esc(continuation),
                     lead=esc(hero['lead']), action=esc(hero['action']), film_label=esc(movie['label']),
                     poster=media(root, movie['poster']), film=media(root, movie['mp4']),
                     film_width=int(movie['width']), film_height=int(movie['height']), video_control=video_control,
                     facts='\n'.join(fact(item) for item in hero['facts']),
                     links=''.join(links), sections='\n'.join(groups)) + '\n'
