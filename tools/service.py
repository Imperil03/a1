"""Общий шаблон услуг. Данные каждой страницы находятся в tools/services/."""
from html import escape as esc
from itertools import groupby, pairwise
from textwrap import indent
import json
import re

import reviews
import service_landing
import service_selection as selection
import team
from assembly import LINK_ARROW, PENDING_SERVICE, ZOOM, breadcrumbs, component, data, prefix, service_link, version


def media(root, path):
    if not re.fullmatch(r'assets/[\w./-]+', path) or '..' in path:
        raise ValueError(f'Некорректный путь к ресурсу {path}')
    return f'{root}{path}?v={version(path)}'


def film_sources(root, movie, *, example=False):
    """Браузер запрашивает только первый подходящий файл при запуске плеера."""
    sources = []
    if movie.get('compact_mp4'):
        # На узком экране ширина портретного плеера ограничена 420 px.
        condition = ('(max-width: 560px), (max-width: 1600px) and (max-resolution: 1dppx)' if example
                     else '(max-width: 999px), (max-resolution: 1dppx)')
        sources.append(f'<source media="{condition}" src="{media(root, movie["compact_mp4"])}" type="video/mp4">')
    for ext in ('webm', 'mp4'):
        if movie.get(ext):
            sources.append(f'<source src="{media(root, movie[ext])}" type="video/{ext}">')
    return '\n'.join(sources)


def hero_character(hero, root, search_label=None):
    name = hero.get('character')
    if not name:
        return ''
    if not re.fullmatch('[a-z0-9-]+', name):
        raise ValueError('Проверьте имя персонажа услуги')
    src = media(root, f'assets/service-characters/{name}.webp')
    if hero.get('lens_label') or hero.get('inspect_label') or search_label:
        lens = hero.get('lens_label')
        effect = 'lens' if lens else 'search' if search_label else 'inspect'
        label = lens or search_label or hero['inspect_label']
        glass = '<canvas width="220" height="220" aria-hidden="true"></canvas>' if lens else ''
        return (f'<button type="button" class="service-listener service-listener--{name}" '
                f'data-service-{effect} disabled aria-label="{esc(label)}" '
                f'style="background-image: url(\'{src}\')"><span aria-hidden="true"></span>'
                f'{glass}</button>')
    return (f'<div class="service-listener service-listener--{name}" aria-hidden="true" '
            f'style="background-image: url(\'{src}\')"><span></span></div>')


def ad_secrets(settings, root):
    if not settings:
        return ''
    scenes = component('service-ad-secrets',
                       lines=esc(json.dumps(settings['lines'], ensure_ascii=False)),
                       headphones=media(root, settings['headphones']),
                       products=media(root, settings['products']),
                       funnel_label=esc(settings['funnel_label']),
                       chase_label=esc(settings['chase_label']))
    return '\n' + indent(scenes, '    ')


def hero_title(hero):
    # Строки анимируются по отдельности. Цвет может меняться и внутри строки.
    accent, continuation = hero['slogan']
    words = esc(accent + ' ' + continuation).split(' ')
    boundary = len(accent.split(' '))
    breaks = hero.get('slogan_breaks', [boundary])
    lines = []
    for start, end in pairwise([0, *breaks, len(words)]):
        if type(end) is not int or end <= start or end > len(words):
            raise ValueError('Проверьте позиции переносов в hero.slogan_breaks')
        classes = 'type-line'
        text = ' '.join(words[start:end])
        if end <= boundary:
            classes += ' type-line--accent'
        elif start < boundary:
            text = (f'<span class="type-line--accent">{" ".join(words[start:boundary])}</span> '
                    f'{" ".join(words[boundary:end])}')
        lines.append(f'<span class="{classes}">{text}</span>')
    statement = ' '.join(lines)
    if hero.get('statement_as_h1'):
        return f'<h1 class="hero-statement" id="service-hero-title">{statement}</h1>'
    return (f'<h1 class="hero-category" id="service-hero-title">{esc(hero["heading"])}</h1>\n'
            f'<p class="hero-statement">{statement}</p>')


def hero_facts(hero):
    layout = hero.get('facts_layout')
    if not layout:
        return ''
    if layout not in ('metrics', 'labels', 'wide-last'):
        raise ValueError('Неизвестная раскладка hero.facts_layout')
    if len(hero.get('facts', [])) != 3:
        raise ValueError('Для первого экрана нужны три преимущества в hero.facts')
    rows = [f'<div><dt>{esc(item["value"])}</dt><dd>{esc(item["description"])}</dd></div>'
            for item in hero['facts']]
    return (f'<dl class="service-facts service-facts--{layout}" aria-label="Преимущества">\n'
            + indent('\n'.join(rows), '  ') + '\n</dl>')


def intro(section, heading_id):
    return f'''<div class="sc-service-section-intro">
  <h2 class="service-content__title" id="{heading_id}">{esc(section["heading"])}</h2>
  <p class="sc-intro-copy">{esc(section["intro"])}</p>
</div>'''


def formats(section, heading_id, root):
    icons = data('components/service-icons')
    rows = []
    for order, item in enumerate(section['items']):
        icon = item['icon']
        terms = 'web-format-' + esc(item.get('id', icon)) + '-terms'
        copy = selection.paragraphs([item['audience'], item['features']])
        timing = f'<span class="format-timing">{esc(item["timing"])}</span>' if item.get('timing') else ''
        rows.append(component('service-offer', anchor='', order=order, terms=terms, icon=icons[icon],
                              title=esc(item['title']), copy=copy, price=esc(item['price']), timing=timing))
    answers = ''.join(f'<p>{esc(p)}</p>' for p in section['answer'])
    offers = indent('\n'.join(rows), '    ')
    return f'''{selection.heading(section, heading_id)}
<div class="services-lab" data-service-sheets>
  <ul class="offers-grid services-list format-rows">
{offers}
  </ul>
</div>
<div class="delivery-estimate">
  <details>
    <summary><h3 id="service-pricing-title">{esc(section["question"])}</h3></summary>
    {answers}
  </details>
  {component('service-action', action=esc(section["action"]))}
</div>'''


def approach(section, heading_id, root):
    movie = section['video']
    title = movie['title']
    summary = (f' data-summary-start="{float(movie["summary_start"])}"'
               if 'summary_start' in movie else '')
    points = [f'''<div class="demand-decision">
  <h3 id="{esc(p["id"])}">{esc(p["heading"])}</h3>
  <p>{esc(p["copy"])}</p>
</div>''' for p in section['points']]
    return component('service-approach', id=heading_id, heading=section['heading_html'],
                     points='\n'.join(points),
                     label=esc(f'ролик «{title}»'), caption=esc(movie.get('caption', title[:1].lower() + title[1:])),
                     width=int(movie['width']), height=int(movie['height']), summary=summary,
                     mp4=media(root, movie['mp4']), poster=media(root, movie['poster']),
                     sources=film_sources(root, movie, example=True))


def process_rows(section, heading_id, root):
    participation = section['participation']
    stages = [f'''<li class="beat" id="service-stage-{n}">
  <span aria-hidden="true">{n:02}</span>
  <h3>{esc(item["heading"])}</h3>
  <p>{esc(item["work"])}</p>
</li>''' for n, item in enumerate(section['items'], 1)]
    return component('service-process-rows', title=section_heading(section, heading_id),
                     target=esc(participation['target']), label=esc(participation['label']),
                     arrow=LINK_ARROW, stages='\n'.join(stages))


def folded_steps(section, heading_id, root):
    stages = [component('service-step', n=n, order=n-1, heading=esc(item['heading']),
                        label=esc(section['label']), result=esc(item['result']), work=paragraphs(item['work']))
              for n, item in enumerate(section['items'], 1)]
    return (f'{intro(section, heading_id)}\n<div data-service-sheets>\n'
            '  <ol class="service-steps services-list offers-grid" role="list">\n'
            + indent('\n'.join(stages), '    ') + '\n  </ol>\n</div>')


def stage_scene(scene, spec, root):
    """Рисунки и сценарии принадлежат этапам, примеры не зависят от адреса страницы."""
    name = scene['name']
    if name not in ('questions', 'route', 'editor', 'phone', 'lead', 'crawler'):
        raise ValueError(f'Неизвестный пример этапа — {name}')
    slots = {key: esc(value) for key, value in scene.items() if key != 'name' and isinstance(value, str)}
    if name in ('questions', 'phone', 'crawler'):
        slots['projector'] = media(root, spec['process']['example_image'])
    if name in ('phone', 'lead'):
        slots['item'] = esc(spec['process']['example_item'])
    if name == 'questions':
        slots['findings'] = '\n'.join(
            f'<li><b>{esc(label)}</b><span>{esc(fact)}</span>'
            f'<b hidden>{esc(feature)}</b><span hidden>{esc(task)}</span></li>'
            for label, fact, feature, task in scene['findings'])
    elif name == 'route':
        slots['sections'] = '\n'.join(
            f'<div class="route-place route-{key}">{esc(label)}</div>'
            for key, label in zip(('home', 'nav', 'service'), scene['sections'], strict=True))
    elif name == 'editor':
        slots.setdefault('stamp', '')
        slots['facts'] = '\n'.join(
            f'<li><b>{esc(label)}</b> {esc(detail)}</li>'
            for label, detail in scene['facts'])
    elif name == 'phone':
        lead = next((i for i, item in enumerate(spec['process']['items'], 1)
                     if item.get('scene', {}).get('name') == 'lead'), None)
        slots['submit'] = (f'<a class="phone-submit" href="#service-stage-{lead}" '
                           'aria-label="Отправить — перейти к проверке заявки">Отправить</a>'
                           if lead else '<span class="phone-submit">Отправить</span>')
        slots['hint'] = ('«Отправить» ведёт к проверке заявки.' if lead
                         else 'Теперь видны и номер, и кнопка.')
    return component('service-scene-' + name, root=root, **slots)


def process(section, heading_id, root, spec):
    sprite = media(root, section['sprite'])
    label = esc(section.get('label', 'Результат этапа:'))
    stages = []
    for n, stage in enumerate(section['items'], 1):
        name = esc(stage['heading'])
        scene = stage.get('scene')
        extra = ''
        if scene:
            extra = '\n' + indent(stage_scene(scene, spec, root), '    ')
        exhibit = 'exhibit scene-host' if scene else 'exhibit'
        stages.append(f'''<li class="beat">
  <div class="chapter">
    <h3 id="service-stage-{n}"><span class="num" aria-hidden="true">{n:02}.</span> <span class="name">{name}</span></h3>
    <div class="work"><p>{esc(stage["work"])}</p></div>
    <p class="outcome"><span class="result-label">{label}</span> {esc(stage["result"])}</p>
  </div>
  <div class="{exhibit}">{extra}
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
        image = (f'<img src="{media(root, note["image"])}" width="560" height="560" '
                 'alt="" loading="lazy" decoding="async">')
        if note.get('bug_label'):
            image = (f'<button type="button" data-warranty-bug disabled '
                     f'aria-label="{esc(note["bug_label"])}">{image}</button>')
        warranty = f'''<div class="delivery-warranty">
  <h3>{note["heading_html"]}</h3>
  {image}
  <p>{esc(note["copy"])}</p>
</div>'''
    articles = []
    for article in section['follow_up']:
        links = '\n    '.join(
            f'<a {service_link(root, link["path"])}>{esc(link["label"])} {LINK_ARROW}</a>'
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
        # Старый якорь объединённого вопроса также открывает этот ответ.
        alias = f' id="{esc(item["summary_id"])}"' if item.get('summary_id') else ''
        paragraphs = ''.join(f'<p>{p.replace("{root}", root)}</p>' for p in item['answer_html'])
        questions.append(f'''  <details id="{esc(item["id"])}">
    <summary{alias}>{esc(item["question"])}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16"/><path class="svc-plus-line" d="M12 4v16"/></svg></summary>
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


def action(section):
    return (f'<a class="sc-button sc-button--primary" href="#contact-title">{esc(section["action"])} '
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a>')


def evolution(section, heading_id, root):
    periods = [f"""<div class="direct-period">
  <img src="{media(root, item['image'])}" width="700" height="700" alt="" loading="lazy" decoding="async">
  <h3>{esc(item['heading'])}</h3>
  <p>{esc(item['copy'])}</p>
</div>""" for item in section['periods']]
    actions = [component('service-direct-action', problem=esc(item['problem']),
                         heading=esc(item['heading']), copy=esc(item['copy']),
                         why=esc(item['why']), plus=selection.PLUS)
               for item in section['items']]
    takeaway = esc(section['takeaway'])
    for phrase in section['highlights']:
        highlight = esc(phrase)
        takeaway = takeaway.replace(highlight, f'<strong>{highlight}</strong>', 1)
    return component('service-evolution', intro=selection.heading(section, heading_id), takeaway=takeaway,
                     periods='\n'.join(periods),
                     subheading=esc(section['subheading']), actions='\n'.join(actions),
                     closing=esc(section['closing']))


def tasks(section, heading_id, root):
    initial = section.get('initial', 1)
    if not 1 <= initial <= len(section['items']):
        raise ValueError('Проверьте номер начальной задачи в tasks.initial')
    rows = []
    for number, item in enumerate(section['items'], 1):
        parts = [f'<div class="task-part"><h3>{esc(part["heading"])}</h3><p>{esc(part["copy"])}</p></div>'
                 for part in item['parts']]
        links = [f'<a href="#{esc(link["target"])}">{esc(link["label"])} {LINK_ARROW}</a>'
                 for link in item['links']]
        rows.append(component('service-task', number=number, heading=esc(item['heading']),
                              plus=selection.PLUS, image=media(root, item['image']),
                              parts='\n'.join(parts), links='\n'.join(links)))
    return (selection.heading(section, heading_id) + '\n'
            + f'<div class="sc-needs task-picker" data-needs data-initial-tab="{initial}" aria-labelledby="{heading_id}">\n'
            + selection.lines(rows) + '\n</div>')


def rubles(amount):
    return f'{amount:,.0f}'.replace(',', '\u00a0') + '\u00a0₽'


def quality(section, heading_id, root):
    # Цены, проценты и точки строятся из одних и тех же двух наборов данных.
    budget = section['budget']
    campaigns = section['items']
    if budget <= 0 or len(campaigns) != 2:
        raise ValueError('Для сравнения нужны две кампании с одинаковым положительным бюджетом')

    columns = []
    for campaign in campaigns:
        count, qualified = campaign['leads'], campaign['qualified']
        if not 0 < qualified <= count:
            raise ValueError('Проверьте количество целевых заявок')
        share = f'{qualified / count:.0%}'
        dots = '<i class="is-qualified"></i>' * qualified + '<i></i>' * (count - qualified)
        columns.append({
            'leads': str(count),
            'cost': rubles(budget / count),
            'qualified': (f'{qualified} <span class="quality-share">({share})</span>'
                          f'<span class="quality-dots" aria-hidden="true">{dots}</span>'),
            'qualified_cost': rubles(budget / qualified),
        })
    rows = []
    for key in ('leads', 'cost', 'qualified', 'qualified_cost'):
        cells = ''.join(f'<td>{col[key]}</td>' for col in columns)
        rows.append(f'<tr><th scope="row">{esc(section["labels"][key])}</th>{cells}</tr>')

    result = esc(section['result'])
    for phrase in section['highlights']:
        highlight = esc(phrase)
        result = result.replace(highlight, f'<em>{highlight}</em>', 1)
    flow = section['flow']
    return component('service-quality', heading=section_heading(section, heading_id),
                     intro=paragraphs(section['intro']), label=esc(section['label']),
                     caption=esc(section['caption'].format(budget=rubles(budget))),
                     names=''.join(f'<th scope="col">{esc(item["name"])}</th>' for item in campaigns),
                     rows='\n'.join(rows), result=result, note=esc(section['note']),
                     back=media(root, flow['back']), front=media(root, flow['front']))


def landing(section, heading_id, root):
    return service_landing.render(section, heading_id, media(root, section['image']), media(root, section['catalog']))


def assessment(section, heading_id, root):
    criteria, outcomes = section['criteria'], section['outcomes']
    icons = data('components/service-icons')
    inputs = [f'<li><svg viewBox="0 0 24 24" aria-hidden="true">{icons[key]}</svg><span>{esc(item)}</span></li>'
              for key, item in zip(criteria['icons'], criteria['items'], strict=True)]
    return component('service-comparison', title=section_heading(section, heading_id), plus=selection.PLUS,
                     criteria=esc(criteria['heading']), inputs='<ul class="sc-checklist">' + ''.join(inputs) + '</ul>',
                     heading=esc(outcomes['heading']), outcomes=selection.checklist(outcomes['items']),
                     closing=paragraphs(section['closing']),
                     action=component('service-action', action=esc(section['action'])))


def reporting(section, heading_id, root, comparison):
    # В сводке делим общие расходы на все целевые заявки, не усредняем цены кампаний.
    example = section['example']
    budget, campaigns = comparison['budget'], comparison['items']
    spend = budget * len(campaigns)
    leads = sum(item['leads'] for item in campaigns)
    qualified = sum(item['qualified'] for item in campaigns)
    unqualified = leads - qualified
    average = ('≈\u00a0' if spend % qualified else '') + rubles(spend / qualified)
    ticks = '<i></i>' * qualified + '<i class="is-other"></i>' * unqualified

    metric = comparison['labels']['qualified_cost']
    labels = example['rows']
    other = [item['leads'] - item['qualified'] for item in campaigns]
    rows = []
    for key, label, values in (
        ('spend', labels['spend'], [rubles(budget)] * len(campaigns)),
        ('leads', labels['leads'], [item['leads'] for item in campaigns]),
        ('qualified', labels['qualified'], [item['qualified'] for item in campaigns]),
        ('unqualified', labels['unqualified'], other),
        ('cost', metric, [rubles(budget / item['qualified']) for item in campaigns]),
    ):
        cells = ''.join(f'<td>{value}</td>' for value in values)
        rows.append(f'<tr class="monthly-{key}"><th scope="row">{esc(label)}</th>{cells}</tr>')

    summary = []
    for row in section['summary']:
        answer = esc(row['answer'])
        if highlight := row.get('highlight'):
            detail = highlight.format(unqualified=other[0], all_unqualified=unqualified)
            answer += f' <strong>{esc(detail)}</strong>'
        summary.append(f'<div><h3>{esc(row["question"])}</h3><p>{answer}</p></div>')
    groups = [f'<div><h3>{esc(group["heading"])}</h3>{item_list(group["items"])}</div>'
              for group in section['groups']]
    return component(
        'service-monthly', intro=selection.heading(section, heading_id), image=media(root, section['image']),
        label=esc(comparison['label']), title=esc(example['heading']), metric=esc(metric),
        totals=esc(example['totals']), campaigns=esc(example['campaigns']),
        spend_label=esc(example['spend']), spend=rubles(spend), leads_label=esc(example['leads']), leads=leads,
        qualified=f'{qualified} {esc(example["qualified"])}',
        unqualified=f'{unqualified} {esc(example["unqualified"])}', average=average, ticks=ticks,
        names=''.join(f'<th scope="col">{esc(item["name"])}</th>' for item in campaigns),
        rows='\n'.join(rows), summary='\n'.join(summary), details=esc(section['details']),
        plus=selection.PLUS, groups='\n'.join(groups), closing=paragraphs(section['closing']))


def channels(section, heading_id, root):
    rows = []
    for item in section['items']:
        title = esc(item['heading'])
        example = item['example']
        copy = paragraphs(item['copy'])
        if 'path' in item:
            copy += (f'\n<a href="{root}{esc(item["path"])}" data-planned-href="{esc(item["planned"])}" '
                     f'aria-label="{title} — стоимость в прайсе">Смотреть в прайсе {LINK_ARROW}</a>')
        rows.append(component('service-channel', id=esc(item['id']), icon=selection.symbol(item['icon']),
                              heading=title, situation=esc(item['situation']), plus=selection.PLUS,
                              copy=copy, zoom=ZOOM,
                              image=media(root, example['image']), alt=esc(example['alt'])))
    return (selection.heading(section, heading_id) + '\n<div class="service-channels">\n'
            + selection.lines(rows) + '\n</div>')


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
        paragraphs = ''.join(f'<p>{p}</p>' for p in item['copy_html'])
        paragraphs = paragraphs.replace('{root}', root).replace('{pending_service}', PENDING_SERVICE)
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
    ('evolution', 'ads-evolution-title', 'sc-choice service-evolution', evolution),
    ('tasks', 'service-tasks-title', 'sc-choice service-tasks', tasks),
    ('approach', 'service-approach-title', 'demand-section', approach),
    ('quality', 'service-quality-title', 'service-quality service-dark', quality),
    ('landing', 'service-landing-title', 'sc-choice service-landing', landing),
    ('assessment', 'service-assessment-title', 'sc-choice service-assessment', assessment),
    ('channels', 'service-channels-title', 'sc-choice service-formats', channels),
    ('cases', CASES_HEADING, '', None),
    ('process', 'service-process-title', 'delivery-process', process),
    ('implementation', 'seo-delivery-title', 'sc-choice sc-implementation', selection.implementation),
    ('results', 'seo-reporting-title', 'sc-choice sc-choice-report', selection.report),
    ('handover', 'service-after-launch-title', 'delivery-handover', handover),
    ('report', 'service-report-title', 'sc-block sc-report', report),
    ('retainer', 'service-pricing-title', 'sc-block sc-pricing', retainer),
    ('reporting', 'service-reporting-title', 'sc-choice service-reporting service-dark', reporting),
    ('pricing', 'service-pricing-title', 'sc-choice sc-models', selection.models),
    ('team', 'service-project-team-title', 'home-section team-section', None),
    ('benefits', 'seo-reasons-title', 'sc-choice sc-benefits', selection.benefits),
    ('reviews', 'reviews-title', 'home-section reviews-section', None),
    ('faq', 'service-faq-title', 'home-section faq-section', faq),
)


def sections_for(spec):
    by_key = {row[0]: row for row in SECTIONS if row[0] in spec}
    steps = spec.get('process', {})
    if 'process' in by_key:
        key, anchor, classes, _ = by_key['process']
        if steps.get('variant') == 'timeline':
            by_key[key] = (key, anchor, 'sc-block sc-workflow', timeline)
        elif steps.get('variant') == 'rows':
            by_key[key] = (key, anchor, classes, process_rows)
        elif steps.get('variant') == 'accordion':
            by_key[key] = ((key, anchor, 'sc-choice sc-choice-scope', selection.scope)
                           if steps.get('layout') == 'scope' or 'result_label' in steps
                           else (key, anchor, classes, folded_steps))
    order = spec.get('order', list(by_key))
    if len(set(order)) != len(order) or set(order) != by_key.keys():
        raise ValueError('Проверьте состав и порядок разделов услуги в order')
    sections = [by_key[key] for key in order]
    if len({row[1] for row in sections}) != len(sections):
        raise ValueError('Разделы услуги используют одинаковый якорь')
    return sections


def has_bug(spec):
    hero = spec['hero']
    inspect = hero.get('character') and hero.get('inspect_label') and not hero.get('lens_label')
    warranty = (spec.get('handover') or {}).get('warranty') or {}
    return bool(inspect or warranty.get('bug_label'))


def asset_groups(spec, sections):
    """Набор ресурсов зависит от компонентов, в том числе в смешанных услугах."""
    groups = set()
    hero = spec['hero']
    movie = hero['video']
    if hero.get('character') and hero.get('lens_label'):
        groups.add('service-lens')
    if has_bug(spec):
        groups.add('service-bug')
    if spec.get('ad_secrets'):
        groups.add('service-ad-secrets')
    if movie.get('duration') and movie.get('controls', True):
        groups.add('service-marketing')
    for key, _, classes, renderer in sections:
        if key == 'process' and spec[key].get('strip'):
            groups.add('service-strip')
        if renderer in (formats, folded_steps, selection.models):
            groups.add('offers')
        if renderer in (formats, approach, process, handover):
            groups.add('service-delivery')
        if renderer is process and any(item.get('scene') for item in spec[key]['items']):
            groups.add('service-scenes')
        if renderer is selection.implementation:
            groups.add('service-implementation')
        if renderer in (selection.journey, selection.assessment, selection.scope,
                        selection.implementation, selection.report):
            groups.add('service-seo.css')
        if renderer in (tasks, quality, landing, assessment, channels, process_rows, folded_steps, reporting, evolution):
            groups.add('service-advertising')
        if renderer is landing:
            groups.add('service-landing')
        if renderer is channels:
            groups.add('evidence-viewer')
        if 'sc-block' in classes.split() or 'director' in spec[key] or (key == 'team' and 'details' in spec[key]):
            groups.add('service-marketing')
        if renderer in (tasks, landing, selection.scenarios):
            groups.update(('service-variants.css', 'service-variants.js'))
        if (renderer in (selection.benefits, selection.scenarios)
                or (renderer is selection.scope and any(item.get('result') for item in spec[key]['items']))
                or (renderer is selection.models and any(item.get('additional') for item in spec[key]['items']))):
            groups.add('service-variants-extra.css')
        if 'sc-choice' in classes.split():
            groups.add('service-selection.css')
        if renderer in (selection.journey, selection.assessment, selection.report):
            groups.add('service-selection.js')
    if hero.get('compact') and 'service-marketing' not in groups:
        groups.add('service-marketing.css')
    # Подсказки подключаются после модулей, которые активируют кнопки пасхалок.
    if groups & {'service-lens', 'service-bug', 'service-ad-secrets'} or 'journey' in spec:
        groups.add('service-tap')
    return groups


def brand_strip(strip, root):
    brands = data('components/service-brands')
    items = []
    seen = set()
    for item in strip['items']:
        key = item['brand']
        if key in seen or key not in brands:
            raise ValueError(f'Повторный или неизвестный логотип в ленте {strip["id"]}: {key}')
        seen.add(key)
        brand = brands[key]
        content = (f'<img src="{root}{esc(brand["src"])}" width="{brand["width"]:d}" height="{brand["height"]:d}" '
                   f'alt="{esc(brand["alt"])}" loading="lazy" decoding="async">')
        if caption := brand.get('caption'):
            text = esc(caption).replace('\u00a0', '&nbsp;')
            content = f'<span>{content}{text}</span>'
        # Один и тот же логотип может быть ссылкой только в одной из услуг.
        if item.get('pending'):
            content = f'<a {PENDING_SERVICE}>{content}</a>'
        elif href := item.get('href'):
            label = esc(item['label'])
            content = f'<a href="{esc(href)}" aria-label="{label}" title="{label}">{content}</a>'
        items.append(f'<li class="brand-{esc(key)}">{content}</li>')
    return component('service-strip', id=esc(strip['id']), label=esc(strip['label']), items='\n'.join(items))


def render(page, spec, *, plan, assets, shared, video_control):
    for section in ('hero', 'cases', 'process', 'team', 'reviews', 'faq'):
        if section not in spec:
            raise ValueError(f'{page} — отсутствует раздел {section}')
    for section in ('journey', 'models', 'potential', 'needs', 'implementation', 'results', 'benefits',
                    'formats', 'approach', 'tasks', 'quality', 'landing', 'evolution',
                    'channels', 'process', 'reporting', 'pricing', 'faq',
                    'scenarios', 'diagnostics', 'directions'):
        field = {'approach': 'points', 'implementation': 'example', 'results': 'example',
                 'reporting': 'summary', 'diagnostics': 'columns'}.get(section, 'items')
        if section in spec and not spec[section][field]:
            raise ValueError(f'{page} — нет данных в {section}.{field}')
    root = prefix(page)
    links, sections = [], []
    for key, heading_id, classes, renderer in plan:
        section = spec[key]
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
        elif renderer is process:
            content = process(section, heading_id, root, spec)
        elif renderer is reporting:
            content = reporting(section, heading_id, root, spec['quality'])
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
            sections.append((True, brand_strip(section['strip'], root)))

    groups = []
    for in_content, group in groupby(sections, key=lambda pair: pair[0]):
        content = '\n'.join(block for _, block in group)
        if in_content:
            content = '<div class="service-content">\n' + indent(content, '  ') + '\n</div>'
        groups.append(content)

    hero = spec['hero']
    short_name = hero.get('short_name', hero['heading'])
    movie = hero['video']
    controls = movie.get('controls', True)
    if not controls:
        video_control = ''
    elif duration := movie.get('duration'):
        video_control = component('service-seek', button=video_control, duration=int(duration),
                                  time=f'{duration // 60}:{duration % 60:02}')
    price_link = ''
    if hero.get('price_link'):
        price_anchor = next(anchor for key, anchor, *_ in plan if key in ('models', 'formats', 'pricing', 'retainer'))
        price_link = (f' <a class="sc-price-jump" href="#{price_anchor}">'
                      f'{esc(hero["price_link"])} {selection.ARROW}</a>')
    hero_variant = ' service-opening--compact' if hero.get('compact') else ''
    facts = hero_facts(hero)
    if facts:
        hero_variant += ' service-opening--facts'
        if len(hero.get('slogan_breaks', [])) == 2:
            hero_variant += ' service-opening--three-lines'
    return component('service', assets=assets, header=shared['header'], footer=shared['footer'],
                     breadcrumbs=breadcrumbs(page, short_name),
                     contact=shared['contact'], title=esc(spec['title']), description=esc(spec['description']),
                     hero_variant=hero_variant, hero_facts='\n' + indent(facts, '              ') if facts else '',
                     short_name=esc(short_name), hero_title=hero_title(hero),
                     controls=' controls' if controls else '',
                     price_link=price_link, lead=esc(hero['lead']),
                     action=component('service-action', action=esc(hero['action'])), film_label=esc(movie['label']),
                     poster=media(root, movie['poster']), film_sources=film_sources(root, movie),
                     listener=hero_character(hero, root, spec.get('ad_secrets', {}).get('search_label')),
                     secrets=ad_secrets(spec.get('ad_secrets'), root),
                     bug='\n' + indent(component('service-bug'), '    ') if has_bug(spec) else '',
                     wait_for_view=' data-wait-for-view' if movie.get('wait_for_view') else '',
                     film_width=int(movie['width']), film_height=int(movie['height']),
                     video_control='\n' + indent(video_control, '                  ') if controls else '',
                     links=''.join(links), sections='\n'.join(groups)) + '\n'
