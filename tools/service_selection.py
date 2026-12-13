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


def search_example(example):
    first = example["items"][0]
    options = [f'<option value="{esc(item["layout"])}" data-page="{esc(item["page"])}">{esc(item["query"])}</option>'
               for item in example["items"]]
    return component('service-search', label=esc(example["label"]), static_label=esc(example["static_label"]),
                     caption=esc(example["caption"]),
                     layout=esc(first["layout"]), page=esc(first["page"]), options='\n'.join(options))


def journey(section, heading_id, root):
    steps = [f'''<li>
  <h3><span>{n:02}.</span> {esc(item["title"])}</h3>
  <p>{esc(item["copy"])}</p>
</li>''' for n, item in enumerate(section['items'], 1)]
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-journey__copy">
    <h3>{esc(section["subheading"])}</h3>
    {paragraphs(section["copy"])}
{indent(search_example(section["example"]), '    ') if section.get('example') else ''}
  </div>
  <ol class="sc-journey__steps">
{lines(steps, 4)}
  </ol>
</div>
<p class="sc-journey__closing">{esc(section["closing"])}</p>'''


def models(section, heading_id, root):
    icons = data('components/service-icons')
    items, extras = [], []
    for item in section['items']:
        key = esc(item['id'])
        label = esc(f'{item["title"]} — {section["action"]}')
        extra = item.get('additional')
        row = component('service-offer', anchor=f' id="model-{key}"', order=0 if extra else len(items),
                        target='#contact-title', label=label, terms=f'rate-{key}',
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
    return f'''<div id="seo-pricing-title">
{indent(heading(section, heading_id), '  ')}
</div>
<div data-service-sheets>
  <ul class="sc-models__list offers-grid services-list">
{lines(items, 4)}
  </ul>
</div>
{lines(extras, 0)}
<div class="sc-models__estimate">
  <details class="sc-factors">
    <summary><h3>{esc(cost["factors"])}</h3>{PLUS}</summary>
    <p>{esc(cost["intro"])}</p>
    <p>{esc(cost["note"])}</p>
  </details>
  {component('service-action', action=esc(section["action"]))}
</div>'''


def assessment(section, heading_id, root):
    # В данных номера выводов начинаются с единицы, как в брифе.
    links = section['connections']
    reverse = [[] for _ in section['results']]
    for i, targets in enumerate(links, 1):
        if (not targets or any(type(n) is not int or not 1 <= n <= len(reverse) for n in targets)
                or len(set(targets)) != len(targets)):
            raise ValueError(f'Некорректные связи для пункта {i} в {heading_id}')
        for n in targets:
            reverse[n - 1].append(i)
    if not all(reverse) or len(links) != len(section['items']):
        raise ValueError(f'Проверьте связи обеих колонок в {heading_id}')

    def column(side, labels, targets, other, icons):
        rows = []
        for n, (label, related, icon) in enumerate(zip(labels, targets, icons, strict=True), 1):
            refs = ' '.join(f'{heading_id}-{other}-{i}' for i in related)
            rows.append(f'''<li>
  <button type="button" class="sc-signal" aria-describedby="{refs}" disabled>
    {symbol(icon) if icon else ''}<span id="{heading_id}-{side}-{n}">{esc(label)}</span>
    <i aria-hidden="true"></i>
  </button>
</li>''')
        return '\n'.join(rows)

    return component('service-assessment', intro=heading(section, heading_id),
                     list_heading=esc(section['list_heading']), outcome=esc(section['outcome']),
                     inputs=column('input', section['items'], links, 'output', section['icons']),
                     outputs=column('output', section['results'], reverse, 'input', [None] * len(reverse)),
                     scenarios_heading=esc(section['scenarios_heading']), plus=PLUS,
                     scenarios='\n'.join(f'<li>{esc(text)}</li>' for text in section['scenarios']),
                     action=esc(section['action']), arrow=ARROW, routes=symbol('routes'), note=esc(section['note']))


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


def capture(item, root, action):
    path = item['image']
    return component('service-evidence', url=f'{root}{esc(path)}?v={version(path)}',
                     alt=esc(item['alt']), action=esc(action),
                     width=int(item['width']), height=int(item['height']))


def switch(example, name, keys, selected):
    options = []
    for key in keys:
        checked = ' checked' if key == selected else ''
        options.append(f'<label><input type="radio" name="{name}" value="{key}"{checked}>'
                       f'<span>{esc(example[key]["label"])}</span></label>')
    return f'<div class="sc-switch">\n{lines(options)}\n</div>'


def comparison(example, root):
    versions = ('before', 'after')
    states = []
    for key in versions:
        item = example[key]
        states.append(f'''<div class="sc-example-state sc-example-{key}">
{indent(capture(item, root, example["expand"]), '  ')}
  <p>{esc(item["caption"])}</p>
</div>''')
    return f'''<fieldset class="sc-example">
  <legend>{esc(example["title"])}</legend>
  <p class="sc-example__note">{esc(example["note"])}</p>
{indent(switch(example, "example", versions, "after"), '  ')}
  <div class="sc-comparison" aria-live="polite">
{lines(states, 4)}
  </div>
</fieldset>'''


def implementation(section, heading_id, root):
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-implementation__copy">
    <p>{esc(section["description"])}</p>
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
  </div>
{indent(comparison(section["example"], root), '  ')}
</div>
<div class="sc-implementation__note sc-pair">{paragraphs(section["note"])}</div>'''


def report_chart(item, root):
    return f'''<p class="sc-report__measure"><strong>{esc(item["value"])}</strong> {esc(item["unit"])}</p>
<p class="sc-report__period">{esc(item["period"])}</p>
{capture(item, root, item["expand"])}'''


def report_table(item):
    columns = ''.join(f'<th scope="col">{esc(c)}</th>' for c in item['columns'])
    rows = [f'<tr><th scope="row">{esc(date)}</th><td>{int(top3)}</td><td>{int(top10)}</td></tr>'
            for date, top3, top10 in item['rows']]
    return f'''<table>
  <caption>{esc(item["title"])}</caption>
  <thead><tr>{columns}</tr></thead>
  <tbody>
{lines(rows, 4)}
  </tbody>
</table>
<p class="sc-report__explanation">{esc(item["note"])}</p>'''


def report_example(example, root):
    keys = ('traffic', 'positions', 'leads', 'work')
    work = example['work']
    changes = [f'<div><dt>{esc(name)}</dt><dd>{esc(text)}</dd></div>' for name, text in work['items']]
    panels = {
        'traffic': report_chart(example['traffic'], root),
        'positions': report_table(example['positions']),
        'leads': report_chart(example['leads'], root),
        'work': f'<h4>{esc(work["title"])}</h4>\n<dl>\n{lines(changes)}\n</dl>'
    }
    views = [f'''<div class="sc-report__view sc-report__{key}">
{indent(panels[key], '  ')}
</div>''' for key in keys]
    return f'''<fieldset class="sc-report-example">
  <legend>{esc(example["title"])}</legend>
{indent(switch(example, "report-view", keys, "traffic"), '  ')}
  <div class="sc-report__panels" aria-live="polite">
{lines(views, 4)}
  </div>
  <a class="sc-report__case" href="{esc(example["source"])}" target="_blank" rel="noopener">{esc(example["source_label"])}{ARROW}</a>
</fieldset>'''


def report(section, heading_id, root):
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-report-list">
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
    <p>{esc(section["note"])}</p>
  </div>
{indent(report_example(section["example"], root), '  ')}
</div>'''
