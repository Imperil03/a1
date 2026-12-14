"""Разделы услуг с выбором формата и предварительной оценкой."""
import re
from datetime import date
from html import escape as esc
from textwrap import indent

from assembly import component, data, version

ARROW = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
PLUS = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>'
TICK = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>'


def symbol(name):
    paths = data('components/service-icons')[name]
    return f'<svg class="offer-symbol" aria-hidden="true" viewBox="0 0 60 60">{paths}</svg>'


def paragraphs(values):
    return ''.join(f'<p>{esc(p)}</p>' for p in values)


def lines(items, spaces=2):
    return indent('\n'.join(items), ' ' * spaces)


def title_html(title):
    # Короткие составные названия переносим целиком, пока позволяет ширина колонки.
    return re.sub(r'\bSEO-\w+', r'<span class="sc-term">\g<0></span>', esc(title))


def checklist(values):
    items = ''.join(f'<li>{TICK}<span>{esc(item)}</span></li>' for item in values)
    return f'<ul class="sc-checklist">{items}</ul>'


def section_title(section, heading_id):
    title = title_html(section['heading'])
    if section.get('accent'):
        accent = esc(section['accent'])
        title = title.replace(accent, f'<em>{accent}</em>', 1)
    return f'<h2 class="service-content__title" id="{heading_id}">{title}</h2>'


def heading(section, heading_id):
    parts = [section_title(section, heading_id)]
    if section.get("intro"):
        intro = section["intro"]
        if isinstance(intro, list):
            parts.append(f'<div class="sc-intro-copy">{paragraphs(intro)}</div>')
        else:
            parts.append(f'<p class="sc-intro-copy">{esc(intro)}</p>')
    return f'<header class="sc-service-section-intro">\n{lines(parts)}\n</header>'


def image_url(path, root):
    return f'{root}{esc(path)}?v={version(path)}'


def journey(section, heading_id, root):
    tip = section['explanation']
    sources = [f'''<button type="button" disabled aria-label="{esc(item['label'])}">
  <img src="{image_url(item['image'], root)}" alt="{esc(item['name'])}" decoding="async">
</button>''' for item in section['items']]
    catalog, services, pricing = section['pages']
    return component('service-search', title=section_title(section, heading_id), intro=esc(section['intro']),
                     tip_title=esc(tip['title']), definition=esc(tip['definition']),
                     copy=esc(tip['copy']), close=esc(tip['close']),
                     guest=image_url(section['guest'], root), sources=lines(sources, 6),
                     description=esc(section['description']), catalog=esc(catalog),
                     services=esc(services), pricing=esc(pricing), site=esc(section['site']))


def models(section, heading_id, root):
    icons = data('components/service-icons')
    items, extras = [], []
    for item in section['items']:
        key = esc(item['id'])
        label = esc(f'{item["title"]} — {item.get("action", section["action"])}')
        extra = item.get('additional')
        anchor = esc(item.get('anchor', 'model-' + item['id']))
        target = root + item['path'] if 'path' in item else '#contact-title'
        planned = f' data-planned-href="{esc(item["planned"])}"' if 'planned' in item else ''
        row = component('service-offer', anchor=f' id="{anchor}"', order=0 if extra else len(items),
                        target=esc(target), planned=planned, label=label, terms=f'rate-{key}',
                        icon=icons[item['icon']], title=title_html(item['title']),
                        copy=paragraphs([item['copy']]), price=esc(item['price']), timing='')
        if extra:
            extras.append(f'''<div class="sc-models__extra">
  <p id="additional-{key}">{esc(extra)}</p>
  <ul class="services-list" aria-labelledby="additional-{key}">
{indent(row, '    ')}
  </ul>
</div>''')
        else:
            items.append(row)
    cost = section['cost']
    intro = heading(section, heading_id)
    if heading_id == 'seo-formats-title':
        intro = '<div id="seo-pricing-title">\n' + indent(intro, '  ') + '\n</div>'
    details = []
    if explanation := cost.get('intro'):
        details.append(paragraphs(explanation if isinstance(explanation, list) else [explanation]))
    if cost.get('items'):
        details.append(checklist(cost['items']))
    details.append(f'<p>{esc(cost["note"])}</p>')
    return f'''{intro}
<div data-service-sheets>
  <ul class="sc-models__list offers-grid services-list">
{lines(items, 4)}
  </ul>
</div>
{lines(extras, 0)}
<div class="sc-models__estimate">
  <details class="sc-factors">
    <summary><h3>{esc(cost["factors"])}</h3>{PLUS}</summary>
{lines(details, 4)}
  </details>
  {component('service-action', action=esc(section["action"]))}
</div>'''


def assessment(section, heading_id, root):
    promise = section['promise']
    before, accent, after = promise['text'].partition(promise['accent'])
    if not accent:
        raise ValueError('Проверьте акцент во вступлении к оценке потенциала SEO')
    return component('service-assessment', title=section_title(section, heading_id),
                     before=esc(before), accent=esc(accent), after=esc(after),
                     list_heading=esc(section['list_heading']), outcome=esc(section['outcome']),
                     inputs=lines([f'<li>{esc(text)}</li>' for text in section['items']], 0),
                     outputs=checklist(section['results']),
                     scenarios_heading=esc(section['scenarios_heading']), plus=PLUS,
                     scenarios=lines([f'<li>{esc(text)}</li>' for text in section['scenarios']], 0),
                     action=esc(section['action']), arrow=ARROW)


def scenarios(section, heading_id, root):
    diagrams = data('components/service-diagrams')
    items = []
    for i, item in enumerate(section['items']):
        opened = ' open' if i == 0 else ''
        items.append(f'''<details{opened}>
  <summary>{esc(item["title"])}{PLUS}</summary>
  <div class="sc-solution" id="solution-{i + 1}">
    <svg class="sc-diagram" aria-hidden="true" viewBox="0 0 520 190">{diagrams[item["diagram"]]}</svg>
    <p>{esc(item["copy"])}</p>
  </div>
</details>''')
    return f'''{heading(section, heading_id)}
<div class="sc-needs" data-needs aria-labelledby="{heading_id}">
{lines(items)}
</div>'''


def benefits(section, heading_id, root):
    first, *others = section['items']
    year = esc(section['year'])
    title = esc(first['title']).replace(year, f'<span class="benefit-proof-year">{year}</span>', 1)
    reasons = [f'''<article class="benefit-reason">
  <h3>{esc(item["title"])}</h3>
  <p>{esc(item["copy"])}</p>
</article>''' for item in others]
    return f'''{heading(section, heading_id)}
<div class="benefit-layout">
  <article class="benefit-proof">
    <h3>{title}</h3>
    <p>{esc(first["copy"])}</p>
  </article>
  <div class="benefit-reasons">
{lines(reasons, 4)}
  </div>
</div>'''


def work_body(blocks):
    result = []
    for block in blocks:
        if isinstance(block, list):
            items = ''.join(f'<li>{esc(item)}</li>' for item in block)
            result.append(f'<ul>{items}</ul>')
        elif block.endswith(':'):
            result.append(f'<p><strong>{esc(block)}</strong></p>')
        else:
            result.append(f'<p>{esc(block)}</p>')
    return '\n'.join(result)


def scope(section, heading_id, root):
    items = []
    for n, item in enumerate(section['items'], 1):
        body = work_body(item['work'])
        if item.get('result'):
            body += (f'\n<p class="sc-work-result">{TICK}<span><strong>{esc(section["result_label"])}</strong> '
                     f'{esc(item["result"])}</span></p>')
        items.append(f'''<li class="beat">
  <details id="service-stage-{n}">
    <summary>
      <span class="sc-work-number" aria-hidden="true">{n:02}.</span>
      <span class="sc-work-title">{esc(item["heading"])}</span>
      {PLUS}
    </summary>
    <div class="sc-work-body">
{indent(body, '      ')}
    </div>
  </details>
</li>''')
    return f'{heading(section, heading_id)}\n<ol class="sc-work" role="list">\n{lines(items)}\n</ol>'


def implementation(section, heading_id, root):
    example = section['example']
    contractor = section['contractor']
    if len(example['tasks']) != 4:
        raise ValueError('Для примера внедрения нужны четыре задачи')
    tasks = [f'<li><span class="demo-check">{TICK}</span>{esc(task)}</li>' for task in example['tasks']]
    sprite = f'<img src="{image_url(example["sprite"], root)}" alt="" loading="lazy" decoding="async">'
    return component('service-implementation', title=section_title(section, heading_id),
                     lead=title_html(section['intro']), terms=esc(section['terms']),
                     tasks_heading=title_html(example['heading']), tasks=lines(tasks, 8),
                     label=esc(example['label']), caption=esc(example['caption']),
                     service=esc(example['title']), sprite=sprite,
                     price_before='<br>'.join(map(esc, example['price_before'])),
                     price=esc(example['price']), includes=esc(example['includes']),
                     about=esc(example['about']), about_copy=esc(example['about_copy']),
                     portfolio=esc(example['portfolio']),
                     faq_before=esc(example['faq_before']), question=esc(example['question']),
                     answer=esc(example['answer']), send=esc(example['send']), phone=esc(example['phone']),
                     fields=''.join(f'<span>{esc(name)}</span>' for name in example['fields']),
                     action=esc(example['action']), arrow=ARROW, plus=PLUS,
                     contractor_question=esc(contractor['question']),
                     contractor_answer=paragraphs(contractor['answer']))


def report_row(metric):
    previous, current = metric['previous'], metric['current']
    if not (isinstance(previous, int) and isinstance(current, int) and previous > 0 and current >= 0):
        raise ValueError(f'Проверьте значения показателя «{metric["label"]}» в отчёте')
    # Длины полос сравнимы внутри строки. За основу берём большее из двух значений.
    scale = max(previous, current)
    cells = []
    for value in (previous, current):
        number = f'{value:,}'.replace(',', '\u00a0')
        cells.append(f'<td><span style="--share:{value / scale:.4f}">{number}</span></td>')
    growth = f'{(current - previous) * 100 / previous:+.1f}'.removesuffix('.0').replace('.', ',')
    return f'''<tr>
  <th scope="row">{esc(metric['label'])}</th>
  {cells[0]}
  {cells[1]}
  <td>{growth}%</td>
</tr>'''


def report(section, heading_id, root):
    example = section['example']
    work, summary, plan = example['work'], example['summary'], example['plan']
    if not example['metrics'] or not work['items']:
        raise ValueError('Для примера отчёта нужны показатели и выполненные работы')
    months = ('Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
              'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь')
    period = date.fromisoformat(example['period'] + '-01')
    return component('service-seo-report', intro=heading(section, heading_id),
                     title=esc(example['title']), period=period.strftime('%Y-%m'), year=period.year,
                     subject=esc(example['subject']), note=esc(example['note']),
                     previous_month=months[period.month - 2], month=months[period.month - 1],
                     comparison=esc(example['comparison']), metric_heading=esc(example['metric_heading']),
                     growth_heading=esc(example['growth_heading']),
                     rows=lines([report_row(metric) for metric in example['metrics']], 8),
                     work_title=esc(work['title']), changes=checklist(work['items']),
                     summary_title=esc(summary['title']), summary_copy=esc(summary['copy']),
                     plan_title=esc(plan['title']), plan_copy=esc(plan['copy']))
