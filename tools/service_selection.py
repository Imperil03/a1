"""Разделы услуг с выбором формата, предварительной оценкой и отдельным прайсом."""
import re
from html import escape as esc
from textwrap import indent

from assembly import data, version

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
        parts.append(f'<p class="sc-intro-copy">{esc(section["intro"])}</p>')
    return f'<header class="sc-service-section-intro">\n{lines(parts)}\n</header>'


def image(path, root):
    return (f'<img src="{root}{esc(path)}?v={version(path)}" width="720" height="900" '
            'alt="" loading="lazy" decoding="async">')


def journey(section, heading_id, root):
    subheading = esc(section['subheading']).replace(' —', '&nbsp;—')
    steps = [f'''<li>
  {symbol(item["icon"])}
  <div><h3>{esc(item["title"])}</h3><p>{esc(item["copy"])}</p></div>
</li>''' for item in section['items']]
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-journey__copy">
    <h3>{subheading}</h3>
    {paragraphs(section["copy"])}
  </div>
  <ol class="sc-journey__steps">
{lines(steps, 4)}
  </ol>
</div>'''


def models(section, heading_id, root):
    items = []
    for order, item in enumerate(section['items']):
        key = esc(item['id'])
        items.append(f'''<li id="model-{key}" class="offer" style="--offer-stack-order: {order}">
  <a class="offer-link" href="#rate-{key}" aria-labelledby="model-name-{key} model-price-link">
    {symbol(item["icon"])}
    <h3 class="offer-title" id="model-name-{key}">{title_html(item["title"])}</h3>
    <div class="offer-copy"><p>{esc(item["copy"])}</p></div>
    <span class="offer-arrow">{ARROW}</span>
  </a>
</li>''')
    return f'''{heading(section, heading_id)}
<div data-service-sheets>
  <ul class="sc-models__list offers-grid services-list">
{lines(items, 4)}
  </ul>
</div>
<a class="sc-choice-link" id="model-price-link" href="#seo-pricing-title">{esc(section["link"])} {ARROW}</a>'''


def assessment(section, heading_id, root):
    checks = [f'<li>{symbol(icon)}<span>{esc(label)}</span></li>'
              for icon, label in zip(section['icons'], section['items'], strict=True)]
    return f'''{heading(section, heading_id)}
<div class="sc-analysis">
  <div class="sc-analysis__inputs">
    <h3>{esc(section["list_heading"])}</h3>
    <ul>
{lines(checks, 6)}
    </ul>
  </div>
  {ARROW}
  <div class="sc-analysis__plan">
    <h3>{esc(section["outcome"])}</h3>
    {checklist(section["results"])}
    <a class="sc-button sc-button--primary" href="#contact-title">{esc(section["action"])} {ARROW}</a>
  </div>
</div>
<div class="sc-analysis__note">
  {symbol("routes")}
  <div>{paragraphs(section["note"])}</div>
</div>'''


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
        items.append(f'''<li class="beat">
  <details id="service-stage-{n}"{opened}>
    <summary>
      <span class="sc-work-number" aria-hidden="true">{n:02}.</span>
      <span class="sc-work-title">{esc(item["heading"])}</span>
      {PLUS}
    </summary>
    <div class="sc-work-body">
{indent(work_body(item["work"]), '      ')}
      <p class="sc-work-result">{TICK}<span><strong>{esc(section["result_label"])}</strong> {esc(item["result"])}</span></p>
    </div>
  </details>
</li>''')
    return f'{heading(section, heading_id)}\n<ol class="sc-work" role="list">\n{lines(items)}\n</ol>'


def comparison(example, root):
    # Радиокнопки переключают пример без сценариев. В макете сайта нет ложных ссылок.
    states = []
    for key in ('before', 'after'):
        item = example[key]
        states.append(f'''<div class="sc-example-state sc-example-{key}">
  <div class="sc-example-site">
    <div class="sc-example-bar">{esc(example["brand"])}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20M2 12h20M2 18h20"/></svg></div>
    <div class="sc-example-page">
      <div>
        <strong>{esc(item["title"])}</strong>
        <span>{esc(item["action"])} {ARROW}</span>
      </div>
      <img src="{root}{esc(example["image"])}?v={version(example["image"])}" alt="" width="860" height="646" loading="lazy">
    </div>
  </div>
  <p>{esc(item["caption"])}</p>
</div>''')
    return f'''<fieldset class="sc-example">
  <legend>{esc(example["title"])}</legend>
  <div class="sc-switch">
    <label><input type="radio" name="example" value="before"><span>{esc(example["before"]["label"])}</span></label>
    <label><input type="radio" name="example" value="after" checked><span>{esc(example["after"]["label"])}</span></label>
  </div>
  <div class="sc-query">{symbol("find")}{esc(example["query"])}</div>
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


def report(section, heading_id, root):
    example = section['example']
    fields = [f'<div><dt>{esc(label)}</dt><dd>{esc(value)}</dd></div>'
              for label, value in example['items']]
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-report-list">
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
  </div>
  <div class="sc-report-example">
    <h3>{esc(example["title"])}</h3>
    <dl>
{lines(fields, 6)}
    </dl>
    <p>{esc(section["note"][0])}</p>
  </div>
</div>
<p class="sc-report-outcome">{esc(section["note"][1])}</p>'''


def pricing(section, heading_id, root):
    rows = [f'''<li id="rate-{esc(item["id"])}">
  <h3><a href="#model-{esc(item["id"])}">{title_html(item["title"])}</a></h3>
  <strong>{esc(item["price"])}</strong>
</li>''' for item in section['models']]
    return f'''{heading(section, heading_id)}
<ul class="sc-prices">
{lines(rows)}
</ul>
<details class="sc-factors">
  <summary><h3>{esc(section["factors"])}</h3>{PLUS}</summary>
  {checklist(section["items"])}
</details>
<p class="sc-choice-pricing__note">{esc(section["note"])}</p>'''


def reading(section, heading_id, root):
    return f'''{heading(section, heading_id)}
<a class="sc-reading__link" href="{root}{esc(section["path"])}">
  {image(section["image"], root)}
  <div>
    <h3>{esc(section["article"])}</h3>
    <span class="sc-choice-link">{esc(section["action"])} {ARROW}</span>
  </div>
</a>'''
