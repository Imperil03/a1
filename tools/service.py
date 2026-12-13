"""Общий шаблон услуг. Данные каждой страницы находятся в tools/services/."""
from html import escape as esc
from itertools import groupby
from textwrap import indent
import re

import reviews
import service_selection as selection
import team
from assembly import LINK_ARROW, breadcrumbs, component, data, prefix, version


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


def folded_steps(section, heading_id, root):
    stages = [component('service-step', n=n, order=n-1, heading=esc(item['heading']),
                        result=esc(item['result']), work=paragraphs(item['work']))
              for n, item in enumerate(section['items'], 1)]
    return (f'{intro(section, heading_id)}\n<div data-service-sheets>\n'
            '  <ol class="service-steps services-list offers-grid" role="list">\n'
            + indent('\n'.join(stages), '    ') + '\n  </ol>\n</div>')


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
            f'<a href="{root}{esc(link["path"])}">{esc(link["label"])} {LINK_ARROW}</a>'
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


def paragraphs(lines):
    return '\n'.join(f'<p>{esc(line)}</p>' for line in lines)


def section_heading(section, heading_id):
    title = esc(section['heading'])
    if accent := section.get('accent'):
        title = title.replace(esc(accent), f'<em>{esc(accent)}</em>', 1)
    return f'<h2 class="service-content__title" id="{heading_id}">{title}</h2>'


def lead(section, heading_id):
    return (f'<header class="service-lead">{section_heading(section, heading_id)}\n'
            f'  <div>{paragraphs(section["copy"])}</div>\n</header>')


def action(section):
    return (f'<a class="sc-button sc-button--primary" href="#contact-title">{esc(section["action"])} '
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a>')


def tasks(section, heading_id, root):
    cards = [f'''<li>
  <img src="{media(root, item["image"])}" width="380" height="380" alt="" loading="lazy" decoding="async">
  <h3><a href="#{esc(item["target"])}">{esc(item["heading"])}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M6 19h13V6"/></svg></a></h3>
  <p>{esc(item["copy"])}</p>
</li>''' for item in section['items']]
    return (intro(section, heading_id) + '\n<ul class="service-tasks__list" role="list">\n'
            + indent('\n'.join(cards), '  ') + '\n</ul>')


def quality(section, heading_id, root):
    items = [f'<li><h3>{esc(item["heading"])}</h3><p>{esc(item["copy"])}</p></li>'
             for item in section['items']]
    return component('service-quality', heading=section_heading(section, heading_id),
                     intro=esc(section['intro']), copy=paragraphs(section['copy']),
                     image=media(root, section['image']), items='\n'.join(items), note=esc(section['note']))


def landing(section, heading_id, root):
    examples = []
    for item in section['items']:
        before, after = item['before'], item['after']
        examples.append(component('service-example', heading=esc(item['heading']), copy=esc(item['copy']),
                                  before=media(root, before['image']), before_alt=esc(before['alt']),
                                  after=media(root, after['image']), after_alt=esc(after['alt'])))
    return component('service-landing', intro=intro(section, heading_id), copy=paragraphs(section['copy']),
                     items='\n'.join(examples), note=esc(section['note']))


def checklist(column):
    description = f'<p>{esc(column["intro"])}</p>' if 'intro' in column else ''
    items = ''.join(f'<li>{esc(label)}</li>' for label in column['items'])
    return f'<h3>{esc(column["heading"])}</h3>{description}<ul>{items}</ul>'


def assessment(section, heading_id, root):
    criteria, outcomes = section['columns']
    items = []
    for text, links in zip(criteria['items'], section['connections'], strict=True):
        if not links or any(i < 0 or i >= len(outcomes['items']) for i in links):
            raise ValueError('Проверьте связи между критериями и результатами оценки')
        targets = ' '.join(map(str, links))
        items.append(f'<li data-outcomes="{targets}">{esc(text)}</li>')
    return component('service-comparison', lead=lead(section, heading_id),
                     criteria=esc(criteria['heading']), items='\n'.join(items),
                     image=media(root, section['image']), outcomes=checklist(outcomes),
                     closing=paragraphs(section['closing']), action=action(section))


def reporting(section, heading_id, root):
    columns = [f'''<div class="service-checklist">
  {checklist(col)}
  <img src="{media(root, col["image"])}" width="820" height="820" alt="" loading="lazy" decoding="async">
</div>''' for col in section['columns']]
    return (lead(section, heading_id) + '\n<div class="report-sheets" data-service-switch>\n'
            + indent('\n'.join(columns), '  ') + '\n</div>\n'
            + f'<div class="service-conclusion">{paragraphs(section["closing"])}</div>')


def item_heading(item, root):
    heading = esc(item['heading'])
    if 'path' not in item:
        return f'<h3>{heading}</h3>'
    planned = f' data-planned-href="{esc(item["planned"])}"' if 'planned' in item else ''
    return (f'<h3 id="{esc(item["id"])}"><a href="{root}{esc(item["path"])}"{planned}>{heading}'
            f'{LINK_ARROW}</a></h3>')


def channels(section, heading_id, root):
    cards = [f'''<article>
  <img src="{media(root, item["image"])}" width="840" height="630" alt="" loading="lazy" decoding="async">
  {item_heading(item, root)}
  {paragraphs(item["copy"])}
</article>''' for item in section['items']]
    return (f'{lead(section, heading_id)}\n<div class="service-channels">\n'
            + indent('\n'.join(cards), '  ') + f'\n</div>\n<p class="service-note">{esc(section["note"])}</p>')


def pricing(section, heading_id, root):
    rows = [f'''<li>
  {item_heading(item, root)}
  <p>{esc(item["copy"])}</p>
  <strong>{esc(item["price"])}</strong>
</li>''' for item in section['items']]
    expenses = section['expenses']
    return component('service-pricing', lead=lead(section, heading_id), prices='\n'.join(rows),
                     expenses=checklist(expenses), image=media(root, expenses['image']),
                     note=esc(expenses['note']), action=action(section))


def item_list(items):
    rows = ' '.join(f'<li>{esc(item)}</li>' for item in items)
    return f'<ul class="sc-list" role="list">{rows}</ul>'


def disclosure(extra):
    return f'''<details class="sc-fold">
  <summary><h3>{esc(extra["heading"])}</h3></summary>
  {item_list(extra["items"])}
</details>'''


def estimate(section):
    return f'''<div class="sc-estimate">
  <p>{esc(section["note"])}</p>
  {action(section)}
</div>'''


def scenarios(section, heading_id, root):
    rows = [f'''  <li>
    <div>
      <h3>{esc(item["heading"])}</h3>
      <p>{esc(item["audience"])}</p>
      <p>{esc(item["work"])}</p>
    </div>
    <img src="{media(root, item["image"])}" width="960" height="640" alt="" loading="lazy" decoding="async">
  </li>''' for item in section['items']]
    return (f'{intro(section, heading_id)}\n<ul class="sc-scenarios" role="list">\n'
            + '\n'.join(rows) + f'\n</ul>\n<p class="sc-note">{esc(section["note"])}</p>')


def path_marker(n, suffix=''):
    return f'''<span class="sc-pin" aria-hidden="true">{n:02}{suffix}</span>
<span class="sc-connector" aria-hidden="true"><i></i></span>'''


def diagnostics(section, heading_id, root):
    icons = data('components/service-icons')
    columns = []
    for n, group in enumerate(section['columns'], 1):
        rows = []
        for i, text in enumerate(group['items']):
            row = esc(text)
            if 'icons' in group:
                symbol = icons[group['icons'][i]]
                row = f'<svg viewBox="0 0 24 24" aria-hidden="true">{symbol}</svg>{row}'
            if 'emphasis' in group:
                part = esc(group['emphasis'][i])
                if part not in row:
                    raise ValueError(f'Проверьте выделение в диагностике «{part}»')
                row = row.replace(part, f'<strong>{part}</strong>', 1)
            rows.append(f'<li>{row}</li>')
        columns.append(f'''<li class="sc-branch">
  {path_marker(n)}
  <div class="sc-branch-body">
    <h3>{esc(group["heading"])}</h3>
    <ul class="sc-list" role="list">{"".join(rows)}</ul>
  </div>
</li>''')
    return component('service-diagnostics', id=heading_id, heading=esc(section['heading']),
                     subtitle=esc(section['subtitle']), intro=esc(section['intro']),
                     columns='\n'.join(columns), action=estimate(section))


def directions(section, heading_id, root):
    icons = data('components/service-icons')
    folds = []
    for item in section['items']:
        paragraphs = ''.join(f'<p>{p.replace("{root}", root)}</p>' for p in item['copy_html'])
        opened = ' open' if not folds else ''
        folds.append(f'''  <details class="sc-fold" id="{esc(item["id"])}"{opened}>
    <summary><svg viewBox="0 0 24 24" aria-hidden="true">{icons[item["icon"]]}</svg><h3>{esc(item["heading"])}</h3></summary>
    <div>{paragraphs}</div>
  </details>''')
    return (f'{intro(section, heading_id)}\n<div class="sc-directions">\n'
            + '\n'.join(folds) + '\n</div>')


def team_context(details, root):
    manager, staff = details['groups']
    photo = details['photo']
    return '\n' + indent(component(
        'service-team-context', lead=esc(details['lead']), copy=paragraphs(details['copy']),
        image=media(root, photo['path']), alt=esc(photo['alt']),
        responsibility=esc(manager['heading']), duties=item_list(manager['items']),
        heading=esc(staff['heading']), roles=item_list(staff['items'])), '        ')


def timeline(section, heading_id, root):
    steps = []
    for n, item in enumerate(section['items'], 1):
        example = item['example']
        steps.append(f'''<li class="beat">
  <div class="sc-step-copy">
    {path_marker(n, '.')}
    <h3 id="service-stage-{n}">{esc(item["heading"])}</h3>
    <p>{esc(item["work"])}</p>
  </div>
  <figure>
    <img src="{media(root, example['path'])}" width="1120" height="716" alt="{esc(example['alt'])}" loading="lazy" decoding="async">
    <figcaption>{esc(section["caption"])}</figcaption>
  </figure>
</li>''')
    return component('service-timeline', intro=intro(section, heading_id),
                     count=len(steps), steps='\n'.join(steps))
def report(section, heading_id, root):
    summary = section['summary']
    return component('service-report', intro=intro(section, heading_id), heading=esc(summary['heading']),
                     items=item_list(summary['items']), focus=section['focus_html'],
                     extra=disclosure(section['extra']), note=esc(section['note']))


def retainer(section, heading_id, root):
    offer = section['offer']
    included = section['included']
    return component('service-retainer', intro=intro(section, heading_id), heading=esc(offer['heading']),
                     description=esc(offer['description']), price=esc(offer['price']),
                     included=esc(included['heading']), items=item_list(included['items']),
                     extra=disclosure(section['extra']), action=estimate(section))


def director(section, root):
    quote = ''.join(f'<p>{p}</p>' for p in section['quote_html'])
    return component('service-director', author=esc(section['name']), role=esc(section['role']),
                     label=esc(section['label']), portrait=media(root, section['portrait']), quote=quote)


# Порядок разделов и ссылок в закреплённом меню задаётся один раз.
CASES_HEADING = 'service-cases-title'
SECTIONS = (
    ('journey', 'seo-growth-title', 'sc-choice sc-journey', selection.journey),
    ('models', 'seo-formats-title', 'sc-choice sc-models', selection.models),
    ('potential', 'seo-assessment-title', 'sc-choice sc-assessment', selection.assessment),
    ('needs', 'seo-scenarios-title', 'sc-choice sc-choice-scenarios', selection.scenarios),
    ('scenarios', 'service-scenarios-title', 'sc-block sc-tasks', scenarios),
    ('diagnostics', 'service-diagnostics-title', 'sc-block sc-diagnosis', diagnostics),
    ('directions', 'service-directions-title', 'sc-block sc-scope', directions),
    ('formats', 'site-types-title', 'delivery-formats', formats),
    ('tasks', 'service-tasks-title', 'service-tasks', tasks),
    ('approach', 'service-approach-title', 'demand-section', approach),
    ('quality', 'service-quality-title', 'service-quality service-dark', quality),
    ('landing', 'service-landing-title', 'service-landing', landing),
    ('assessment', 'service-assessment-title', 'service-assessment', assessment),
    ('channels', 'service-channels-title', 'service-formats', channels),
    ('cases', CASES_HEADING, '', None),
    ('process', 'service-process-title', 'sc-service-process delivery-process', process),
    ('implementation', 'seo-delivery-title', 'sc-choice sc-implementation', selection.implementation),
    ('results', 'seo-reporting-title', 'sc-choice sc-choice-report', selection.report),
    ('rates', 'seo-pricing-title', 'sc-choice sc-choice-pricing', selection.pricing),
    ('handover', 'service-after-launch-title', 'delivery-handover', handover),
    ('report', 'service-report-title', 'sc-block sc-report', report),
    ('retainer', 'service-pricing-title', 'sc-block sc-pricing', retainer),
    ('reporting', 'service-reporting-title', 'service-reporting service-dark', reporting),
    ('pricing', 'service-pricing-title', 'service-pricing', pricing),
    ('team', 'service-project-team-title', 'home-section team-section', None),
    ('benefits', 'seo-reasons-title', 'sc-choice sc-benefits', selection.benefits),
    ('reviews', 'reviews-title', 'home-section reviews-section', None),
    ('faq', 'service-faq-title', 'home-section faq-section', faq),
    ('reading', 'seo-reading-title', 'sc-choice sc-reading', selection.reading),
)


def sections_for(spec):
    if ('models' in spec) != ('rates' in spec):
        raise ValueError('Для сравнения нужны форматы и отдельный прайс')
    by_key = {row[0]: row for row in SECTIONS if row[0] in spec}
    steps = spec.get('process', {})
    if 'process' in by_key:
        key, anchor, classes, _ = by_key['process']
        if steps.get('variant') == 'timeline':
            by_key[key] = (key, anchor, 'sc-block sc-workflow', timeline)
        elif steps.get('variant') == 'accordion':
            by_key[key] = ((key, anchor, 'sc-choice sc-choice-scope', selection.scope)
                           if 'result_label' in steps else (key, anchor, classes, folded_steps))
    order = spec.get('order', list(by_key))
    if len(set(order)) != len(order) or set(order) != by_key.keys():
        raise ValueError('Проверьте состав и порядок разделов услуги в order')
    sections = [by_key[key] for key in order]
    if len({row[1] for row in sections}) != len(sections):
        raise ValueError('Разделы услуги используют одинаковый якорь')
    return sections


def asset_groups(spec, sections):
    """Набор ресурсов зависит от компонентов, в том числе в смешанных услугах."""
    groups = set()
    for key, _, classes, renderer in sections:
        if renderer in (formats, folded_steps, selection.models):
            groups.add('offers')
        if renderer in (formats, approach, process, handover):
            groups.add('service-delivery')
        if renderer in (tasks, quality, landing, assessment, channels, folded_steps, reporting, pricing):
            groups.add('service-advertising')
        if 'sc-block' in classes.split() or 'director' in spec[key] or (key == 'team' and 'details' in spec[key]):
            groups.add('service-marketing')
        if 'sc-choice' in classes.split():
            groups.add('service-selection')
    return groups


def render(page, spec, *, plan, assets, shared, video_control):
    for section in ('hero', 'cases', 'process', 'team', 'reviews', 'faq'):
        if section not in spec:
            raise ValueError(f'{page} — отсутствует раздел {section}')
    for section in ('journey', 'models', 'potential', 'needs', 'implementation', 'results', 'rates', 'benefits',
                    'formats', 'approach', 'tasks', 'quality', 'landing', 'assessment',
                    'channels', 'process', 'reporting', 'pricing', 'faq',
                    'scenarios', 'diagnostics', 'directions'):
        field = {'approach': 'points', 'assessment': 'columns', 'reporting': 'columns',
                 'diagnostics': 'columns'}.get(section, 'items')
        if section in spec and not spec[section][field]:
            raise ValueError(f'{page} — нет данных в {section}.{field}')
    root = prefix(page)
    links, sections = [], []
    for key, heading_id, classes, renderer in plan:
        section = spec[key]
        if key == 'rates':
            section = dict(section, models=spec['models']['items'])
        links.append(f'<a href="#{heading_id}">{esc(section["nav"])}</a>')
        if key == 'cases':
            sections.append((False, shared['cases']))
            continue
        if key == 'team':
            people = data('team')['people']
            if 'members' in section:
                by_name = {person['name']: person for person in people}
                people = [by_name[name] for name in section['members']]
            context = team_context(section['details'], root) if 'details' in section else ''
            content = team.render_team(dict(section, file=page, heading_id=heading_id), people,
                                       before_intro=context)
        elif key == 'reviews':
            content = reviews.render_reviews(dict(section, file=page), data('reviews'))
        else:
            content = renderer(section, heading_id, root)
        if 'director' in section:
            content += '\n' + director(section['director'], root)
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
    short_name = hero.get('short_name', hero['heading'])
    accent, continuation = map(esc, hero['slogan'])
    movie = hero['video']
    if duration := movie.get('duration'):
        video_control = component('service-seek', button=video_control, duration=int(duration),
                                  time=f'{duration // 60}:{duration % 60:02}')
    price_link = ''
    if 'rates' in spec and hero.get('price_link'):
        price_link = (f' <a class="sc-price-jump" href="#seo-pricing-title">'
                      f'{esc(hero["price_link"])} {selection.ARROW}</a>')
    return component('service', assets=assets, header=shared['header'], footer=shared['footer'],
                     breadcrumbs=breadcrumbs(page, short_name),
                     contact=shared['contact'], title=esc(spec['title']), description=esc(spec['description']),
                     hero_variant=' service-opening--compact' if hero.get('compact') else '',
                     short_name=esc(short_name), heading=esc(hero['heading']),
                     accent=accent, continuation=continuation,
                     facts_variant=' hero-facts--long' if hero.get('long_facts') else '',
                     price_link=price_link, lead=esc(hero['lead']), action=esc(hero['action']), film_label=esc(movie['label']),
                     poster=media(root, movie['poster']), film=media(root, movie['mp4']),
                     wait_for_view=' data-wait-for-view' if movie.get('wait_for_view') else '',
                     film_width=int(movie['width']), film_height=int(movie['height']), video_control=video_control,
                     facts='\n'.join(fact(item) for item in hero['facts']),
                     links=''.join(links), sections='\n'.join(groups)) + '\n'
