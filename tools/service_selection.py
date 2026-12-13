"""Разделы услуг с выбором формата и предварительной оценкой."""
import re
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


def heading(section, heading_id):
    title = title_html(section['heading'])
    if section.get('accent'):
        accent = esc(section['accent'])
        title = title.replace(accent, f'<em>{accent}</em>', 1)
    parts = [f'<h2 class="service-content__title" id="{heading_id}">{title}</h2>']
    if section.get("intro"):
        intro = section["intro"]
        if isinstance(intro, list):
            parts.append(f'<div class="sc-intro-copy">{paragraphs(intro)}</div>')
        else:
            parts.append(f'<p class="sc-intro-copy">{esc(intro)}</p>')
    if note := section.get('plan_note'):
        parts.append(f'<div class="sc-plan-note"><h3>{esc(note["heading"])}</h3>'
                     f'<p>{esc(note["copy"])}</p></div>')
    return f'<header class="sc-service-section-intro">\n{lines(parts)}\n</header>'


def image_url(path, root):
    return f'{root}{esc(path)}?v={version(path)}'


def journey(section, heading_id, root):
    example = section['example']
    queries, results = [], []
    for i, item in enumerate(section['items']):
        title = esc(item['title'])
        queries.append(f'''<button type="button" disabled aria-pressed="{str(i == 0).lower()}" aria-controls="seo-search-preview">
  <span>{esc(item['query'])}</span>{ARROW}<span>{title}</span>
</button>''')
        results.append(f'''<div aria-hidden="{str(i != 0).lower()}" data-view="{esc(item['view'])}">
  <strong>{title}</strong>
  <p>{esc(item['snippet'])}</p>
</div>''')
    others = [f'<li><strong>{esc(row["title"])}</strong><span>{esc(row["snippet"])}</span></li>'
              for row in example['others']]
    story = component('service-search', subheading=esc(section['subheading']),
                      copy=paragraphs(section['copy']), queries=lines(queries, 6),
                      query_label=esc(example['queries']), page_label=esc(example['pages']),
                      caption=esc(example['caption']), query=esc(section['items'][0]['query']),
                      brand=esc(example['brand']), badge=esc(example['badge']),
                      image=image_url(example['image'], root), results=lines(results, 10),
                      others=lines(others, 8), closing=esc(section['closing']))
    return f'{heading(section, heading_id)}\n{story}'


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
    explanation = cost['intro']
    copy = paragraphs(explanation if isinstance(explanation, list) else [explanation])
    if cost.get('items'):
        copy += '\n    ' + checklist(cost['items'])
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
    {copy}
    <p>{esc(cost["note"])}</p>
  </details>
  {component('service-action', action=esc(section["action"]))}
</div>'''


def assessment(section, heading_id, root):
    return component('service-assessment', intro=heading(section, heading_id),
                     list_heading=esc(section['list_heading']), outcome=esc(section['outcome']),
                     inputs=lines([f'<li>{esc(text)}</li>' for text in section['items']], 0),
                     outputs=checklist(section['results']),
                     scenarios_heading=esc(section['scenarios_heading']), plus=PLUS,
                     scenarios=lines([f'<li>{esc(text)}</li>' for text in section['scenarios']], 0),
                     action=esc(section['action']), arrow=ARROW, note=esc(section['note']))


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
        opened = ' open' if n == 1 else ''
        body = work_body(item['work'])
        if item.get('result'):
            body += (f'\n<p class="sc-work-result">{TICK}<span><strong>{esc(section["result_label"])}</strong> '
                     f'{esc(item["result"])}</span></p>')
        items.append(f'''<li class="beat">
  <details id="service-stage-{n}"{opened}>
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
    before, after = example['before'], example['after']
    intro = heading(dict(section, intro=[section['intro'], section['description']]), heading_id)
    return component('service-implementation', intro=intro, note=esc(example['note']),
                     before=esc(before['label']), after=esc(after['label']),
                     before_alt=esc(before['alt']), after_alt=esc(after['alt']),
                     brand=esc(example['brand']), contacts=esc(before['bottom']),
                     old_title=esc(before['title']), old_copy=esc(before['copy']),
                     nav=''.join(f'<span>{esc(label)}</span>' for label in after['nav']),
                     new_title=esc(after['title']), image=image_url(after['image'], root),
                     action=esc(after['action']), demo=esc(after['demo']), form=esc(after['form']),
                     phone=esc(after['phone']), arrow=ARROW,
                     before_copy=esc(before['caption']), after_copy=esc(after['caption']),
                     list_heading=esc(section['list_heading']), benefits=checklist(section['items']),
                     conditions=paragraphs(section['note']))


def report_metric(item, root):
    return component('service-evidence', url=image_url(item['image'], root),
                     value=esc(item['value']), unit=esc(item['unit']), period=esc(item['period']),
                     alt=esc(item['alt']), action=esc(item['expand']))


def rank_columns(chart):
    # Одна шкала для всех дат. Сохраняем в HTML подписи и значения при отключённой анимации.
    columns = []
    total = chart['total']
    months = ('янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек')
    for date, top3, top10 in chart['rows']:
        if not 0 <= top3 <= top10 <= total or total <= 0:
            raise ValueError(f'Проверьте количество запросов на {date}')
        bars = [f'<span class="sc-rank__bar" style="--height:{100 * count / total:.3f}%">'
                f'<span class="sc-rank__label">{esc(label)} </span><b>{count}</b></span>'
                for label, count in zip(chart['columns'][1:], (top3, top10), strict=True)]
        day, month, year = date.split('.')
        columns.append(f'''<li>
  <div class="sc-rank__bars">{''.join(bars)}</div>
  <time class="sc-rank__date" datetime="{esc(year)}-{esc(month)}-{esc(day)}">{esc(day)} {months[int(month) - 1]} <span>{esc(year)}</span></time>
</li>''')
    return '\n'.join(columns)


def report(section, heading_id, root):
    example = section['example']
    work, chart = example['work'], example['positions']
    changes = [f'<div><dt>{esc(name)}</dt><dd>{esc(text)}</dd></div>' for name, text in work['items']]
    return component('service-seo-report', intro=heading(section, heading_id),
                     title=esc(example['title']), source=esc(example['source']),
                     source_label=esc(example['source_label']), arrow=ARROW,
                     metrics='\n'.join(report_metric(example[key], root) for key in ('traffic', 'leads')),
                     chart_title=esc(chart['title']), chart_note=esc(chart['note']),
                     top_three=esc(chart['columns'][1]), top_ten=esc(chart['columns'][2]),
                     columns=rank_columns(chart), work_title=esc(work['title']),
                     changes='\n'.join(changes), list_heading=esc(section['list_heading']),
                     plus=PLUS, items=checklist(section['items']), note=esc(section['note']))
