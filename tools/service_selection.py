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
    items = [f'''<li id="model-{esc(item["id"])}">
  {symbol(item["icon"])}
  <h3>{title_html(item["title"])}</h3>
  <p>{esc(item["copy"])}</p>
</li>''' for item in section['items']]
    return f'''{heading(section, heading_id)}
<ul class="sc-models__list">
{lines(items)}
</ul>
<a class="sc-choice-link" href="#seo-pricing-title">{esc(section["link"])} {ARROW}</a>'''


def assessment(section, heading_id, root):
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div>
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
  </div>
  <div class="sc-choice-note">
    {symbol("routes")}
    {paragraphs(section["note"])}
  </div>
</div>
<div class="sc-assessment__outcome sc-pair">
  <h3>{esc(section["outcome"])}</h3>
  {checklist(section["results"])}
  <a class="sc-button sc-button--primary" href="#contact-title">{esc(section["action"])} {ARROW}</a>
</div>'''


def points(section, heading_id, root):
    items = []
    for item in section['items']:
        icon = symbol(item['icon']) if item.get('icon') else ''
        items.append(f'''<li>
  {icon}<h3>{esc(item["title"])}</h3>
  <p>{esc(item["copy"])}</p>
</li>''')
    return f'{heading(section, heading_id)}\n<ul class="sc-points">\n{lines(items)}\n</ul>'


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
        items.append(f'''<li class="beat"><details id="service-stage-{n}"{opened}>
  <summary>
    <span class="sc-work-number">{n:02}.</span>
    <span class="sc-work-title">{esc(item["heading"])}</span>
    <span class="sc-work-result"><strong>{esc(section["result_label"])}</strong> {esc(item["result"])}</span>
    {PLUS}
  </summary>
  <div class="sc-work-body">
{indent(work_body(item["work"]), '    ')}
  </div>
</details></li>''')
    return f'{heading(section, heading_id)}\n<ol class="sc-work" role="list">\n{lines(items)}\n</ol>'


def implementation(section, heading_id, root):
    images = [image(path, root) for path in section['images']]
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div class="sc-implementation__copy">
    <p>{esc(section["description"])}</p>
    <div class="sc-implementation__art">
{lines(images, 6)}
    </div>
  </div>
  <div>
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
  </div>
</div>
<div class="sc-implementation__note sc-pair">{paragraphs(section["note"])}</div>'''


def report(section, heading_id, root):
    return f'''{heading(section, heading_id)}
<div class="sc-pair">
  <div>
    <h3>{esc(section["list_heading"])}</h3>
    {checklist(section["items"])}
  </div>
  <div class="sc-choice-note">
    {symbol("traffic")}
    {paragraphs(section["note"])}
  </div>
</div>'''


def pricing(section, heading_id, root):
    rows = [f'''<li>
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
