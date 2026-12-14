"""Иллюстрации «До / После» для рекламы. Надписи остаются текстом, поля не собирают данные."""
from html import escape as esc

from assembly import component, data
import service_selection as selection


def icon(key):
    glyph = data('components/landing-icons')[key]
    return f'<svg class="draw-{esc(key)}" viewBox="0 0 24 24" aria-hidden="true">{glyph}</svg>'


def brand(name, menu=()):
    nav = ''.join(f'<span>{esc(label)}</span>' for label in menu) or icon('menu')
    return (f'<div class="draw-brand"><span class="draw-logo">{icon("bolt")}</span>{esc(name)}'
            f'<span class="draw-right">{nav}</span></div>')


def action(label, phone=False):
    mark = icon('phone') if phone else ''
    arrow = '' if phone else icon('arrow')
    return f'<span class="draw-action">{mark}{esc(label)}{arrow}</span>'


def title(text):
    return '<br>'.join(esc(line) for line in text) if isinstance(text, list) else esc(text)


def picture(url, alt, kind):
    return (f'<img class="{kind}" src="{url}" alt="{esc(alt)}" '
            'width="1254" height="1254" loading="lazy" decoding="async">')


def destination(shot, laptop, catalog):
    if 'categories' not in shot:
        return 'hero', laptop + action(shot['action'])
    # Четыре фрагмента одной сетки 2 × 2 используют один файл.
    categories = shot['categories']
    if len(categories) != 4:
        raise ValueError('Для каталога сервисного центра нужны четыре подписи')
    tiles = [f'<span class="draw-tile"><span class="draw-tech item-{n}">{catalog}</span>'
             f'<span>{esc(label)}</span></span>' for n, label in enumerate(categories)]
    return 'catalog', '<div class="draw-tiles">' + ''.join(tiles) + '</div>'


def content(shot, laptop):
    kind, summary = 'brief', laptop
    if 'steps' in shot:
        rows = [f'<span class="draw-item"><span>{icon(step["icon"])}</span>{esc(step["label"])}</span>'
                for step in shot['steps']]
        kind, summary = 'details', '<div class="draw-list">' + ''.join(rows) + '</div>'
    return kind, summary + f'<span class="draw-copy">{esc(shot["copy"])}</span>' + action(shot['action'])


def handset(shot, name, laptop):
    bar = (f'<div class="draw-status" aria-hidden="true">9:41<i></i>'
           f'<span>{icon("signal")}{icon("charge")}</span></div>')
    heading = title(shot['title'])
    if 'menu' in shot:
        services = ''.join(f'<span>{esc(s)}{icon("chev")}</span>' for s in shot['services'])
        screen = (f'<div class="draw-minified">{brand(name, shot["menu"])}'
                  f'<div class="draw-tiny-banner"><span>{heading}</span>{laptop}</div>'
                  f'<div class="draw-tiny-list"><strong>{esc(shot["list_title"])}</strong>{services}</div>'
                  f'<div class="draw-magnifier" aria-hidden="true">{esc(shot["menu"][-1])}</div></div>')
    else:
        screen = (f'{brand(name)}<div class="draw-sheet"><span class="draw-h">{heading}</span>'
                  f'{laptop}{action(shot["action"], phone=True)}</div>')
    return f'<div class="draw-handset"><div class="draw-glass">{bar}{screen}</div></div>'


def form(shot):
    fields = [f'<span class="draw-field">{icon(field["icon"])}'
              f'<span class="sample-field">{esc(field["label"])}</span><i aria-hidden="true">*</i></span>'
              for field in shot['fields']]
    return 'fields', '<div class="draw-stack">' + ''.join(fields) + '</div>' + action(shot['action'])


def count(shot):
    amount = len(shot.get('fields', ()))
    if not amount:
        return ''
    noun = 'полей' if 11 <= amount % 100 <= 14 else {1: 'поле', 2: 'поля', 3: 'поля', 4: 'поля'}.get(amount % 10, 'полей')
    return f'<span class="count-fields">{amount} {noun}</span>'


def screen(view, shot, side, name, laptop, catalog):
    if view == 'phone':
        body = handset(shot, name, laptop)
    else:
        if view == 'destination':
            kind, contents = destination(shot, laptop, catalog)
        elif view == 'content':
            kind, contents = content(shot, laptop)
        elif view == 'form':
            kind, contents = form(shot)
        else:
            raise ValueError(f'Неизвестный вид примера сайта: {view}')
        body = (f'<div class="draw-page">{brand(name)}<div class="draw-box draw-{kind}">'
                f'<span class="draw-h">{title(shot["title"])}</span>{contents}</div></div>')
    return f'<div class="draw-art draw-{view} {side}-draw">{body}</div>'


def render(section, heading_id, image, catalog):
    laptop = picture(image, section['image_alt'], 'draw-laptop')
    devices = picture(catalog, '', 'draw-sprite')
    examples = []
    for number, item in enumerate(section['items'], 1):
        view = item['view']
        before, after = item['screens']
        caption = f'{selection.symbol("search")}<span>{esc(section["example"])}</span>'
        if finding := item.get('finding'):
            caption = (f'{selection.symbol("tracking")}<span><strong>{esc(finding["heading"])}</strong>'
                       f'{esc(finding["copy"])}</span>')
        examples.append(component(
            'service-example', number=number, heading=esc(item['heading']), plus=selection.PLUS,
            view=esc(view), caption=caption, label=esc(section['label']), zoom=icon('expand'),
            before=screen(view, before, 'before', section['brand'], laptop, devices),
            after=screen(view, after, 'after', section['brand'], laptop, devices),
            before_count=count(before), after_count=count(after),
            change_from=esc(item['before']), change_to=esc(item['after'])))
    return component('service-landing', intro=selection.heading(section, heading_id), id=heading_id,
                     items='\n'.join(examples), team=esc(section['team']), note=esc(section['note']))
