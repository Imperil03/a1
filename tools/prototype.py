"""Общая навигация прежнего шаблона с актуальными контактами агентства."""
from functools import lru_cache
from textwrap import indent
import re

from assembly import (ADVERTISING_URL, BLOG_URL, CAREERS_URL, CASES_URL, CONTACTS_URL, DEVELOPMENT_URL,
                      FULL_SERVICE_MENU, MARKETING_URL, PENDING_SERVICE, PRICES_URL, REVIEWS_URL, ROOT, SEO_URL,
                      component, office_data, read, replace, service_link, service_menu_links, services, stamp)

PANEL = {'kontekstnaya-reklama/': 'ads', 'seo/': 'seo', 'complex-marketing/': 'complex'}
SCRIPTS = {
    'data-contact-maps': 'contact-maps',
    'data-team-track': 'sliders',
    'data-reviews-track': 'sliders',
}


@lru_cache(maxsize=None)
def available(target):
    if target in ('../' + PRICES_URL, '../' + CAREERS_URL, '../' + CASES_URL,
                  '../' + CONTACTS_URL, '../' + BLOG_URL, '../' + REVIEWS_URL):
        return True
    # В первой сборке HTML услуги ещё не записан, но её маршрут уже известен.
    if target.startswith('../') and any(page == target[3:] + 'index.html' for page, _ in services()):
        return True
    return (ROOT / 'prototype' / target / 'index.html').is_file()


def planned_link(match):
    target = match[1]
    if available(target) and not target.startswith('otraslevaya-ekspertiza/'):
        return f'href="{target}"'
    attrs = 'aria-disabled="true"' if target == 'akcii/' else PENDING_SERVICE
    return f'data-planned-href="{target}" {attrs}'


def navigation(page, name, *, full_menu=FULL_SERVICE_MENU):
    route = page.removeprefix('prototype/').removesuffix('index.html')
    if route.startswith(('blog/', 'cases/')):
        route = route.split('/')[0] + '/'
    motion = route == 'razrabotka-sajtov/'
    label = '<span class="cta-motion__label">{}</span>' if motion else '{}'
    fields = dict(
        **office_data(), contacts='../' + CONTACTS_URL, careers='../' + CAREERS_URL,
        reviews='../' + REVIEWS_URL,
        marketing_link=service_link('../', MARKETING_URL), pending_service=PENDING_SERVICE,
        seo='../' + SEO_URL,
        development='../' + DEVELOPMENT_URL, advertising='../' + ADVERTISING_URL, prices='../' + PRICES_URL,
        cases_url='../' + CASES_URL, blog_url='../' + BLOG_URL,
        company=' class="is-current"' if route.startswith('company/') else '',
        motion=' cta-motion' if motion else '', discuss=label.format('Обсудить проект'),
        consult=label.format('Получить консультацию'),
        arrow_start='<span class="cta-motion__arrow" aria-hidden="true">' if motion else '',
        arrow_end='</span>' if motion else '')
    if name == 'header':
        fields.update(compact_wrap='', compact_catalog='', desktop_catalog='')
        if full_menu:
            fields['desktop_catalog'] = component('prototype-services-full', **fields)
            fields['mobile_catalog'] = component('prototype-mobile-services-full', **fields)
        else:
            fields.update(
                compact_wrap=' company-trigger-wrap',
                compact_catalog=component('prototype-services-compact', links=service_menu_links('../', page)),
                mobile_catalog=component('prototype-mobile-services-compact',
                                         links=service_menu_links('../', page, list_items=True)))
    html = '\n'.join(line.rstrip() for line in component(f'prototype-{name}', **fields).splitlines())

    def link(match):
        target = match[1]
        # Пока дочерней страницы нет, в меню открываем её описание в услуге.
        if target.startswith('kontekstnaya-reklama/') and not available(target):
            anchor = target.rstrip('/').split('/')[-1]
            return f'href="../{ADVERTISING_URL}#{anchor}" data-planned-href="{target}"'
        if target == route or (route == 'cases/' and target == '../' + CASES_URL):
            return match[0] + ' aria-current="page"'
        return planned_link(match)

    html = re.sub(r'href="([\w./-]+/)"', link, html)
    if full_menu and route in PANEL:
        html = html.replace('data-service-panel="web-development">', 'data-service-panel="web-development" hidden>')
        panel = f'data-service-panel="{PANEL[route]}"'
        html = html.replace(panel + ' hidden>', panel + '>')
        if PANEL[route] in ('seo', 'ads'):
            title = 'SEO-продвижение' if PANEL[route] == 'seo' else 'Контекстная реклама'
            html = html.replace(f'<details>\n            <summary>{title}', f'<details open>\n            <summary>{title}')
    return indent(html, '    ').lstrip()


def shared_text_styles():
    """Копируем только роли цветов из основной темы, без её сетки, шрифтов и сбросов."""
    start, end = '/* shared:text-colors */', '/* /shared:text-colors */'
    base = read('assets/css/base.css')
    palette = base[base.index(start):base.index(end) + len(end)]
    return replace(read('prototype/styles.css'), start, end, palette)


def pages(*, exclude=()):
    styles = shared_text_styles()
    contacts = office_data()
    yield 'prototype/styles.css', styles
    for file in sorted((ROOT / 'prototype').rglob('index.html')):
        page = file.relative_to(ROOT).as_posix()
        if page in exclude:  # Переехавшие страницы уже собраны как перенаправления.
            continue
        html = read(page)
        if '<!-- prototype:scripts -->' not in html:
            continue
        for name, start, end in (
            ('header', '<header class="site-header" data-header>', '</aside>'),
            ('footer', '<footer class="site-footer">', '</footer>'),
        ):
            start_pos = html.index(start)
            end_pos = html.index(end, start_pos) + len(end)
            html = html[:start_pos] + navigation(page, name) + html[end_pos:]
        # Собственные кнопки старых страниц используют тот же справочник, что и прайс.
        html = re.sub(r'(data-a1-messenger="(max|telegram)" href=")[^"]*"',
                      lambda m: f'{m[1]}{contacts[m[2]]}"', html)
        html = re.sub(r'<a data-a1-call href="tel:[^"]+" aria-label="[^"]+">',
                      f'<a data-a1-call href="tel:{contacts["phone"]}" aria-label="Позвонить: {contacts["phone_label"]}">',
                      html)
        # Вне шапки и подвала остались мобильные ссылки «Обсудить проект».
        html = html.replace('href="kontakty/"', f'href="../{CONTACTS_URL}#channels"')
        # В карточках услуг тоже есть ссылки на те же планируемые подразделы.
        html = re.sub(r'data-planned-href="([\w./-]+/)" (?:href="#" )?aria-disabled="true"(?: tabindex="-1")?',
                      planned_link, html)
        # Карточки и хлебные крошки прежней темы. Ссылки на Niko M остаются на месте.
        html = html.replace('href="cases/"', f'href="../{CASES_URL}"')
        scripts = ['script', *dict.fromkeys(name for attr, name in SCRIPTS.items() if attr in html)]
        tags = '\n    '.join(f'<script src="{name}.js" defer></script>' for name in scripts)
        html = replace(html, '<!-- prototype:scripts -->', '<!-- /prototype:scripts -->',
                       f'<!-- prototype:scripts -->\n    {tags}\n    <!-- /prototype:scripts -->')
        # Старые страницы разрешают локальные адреса относительно каталога prototype/.
        for asset in re.findall(r'<link rel="stylesheet" href="([\w-]+\.css)(?:\?v=[\w-]+)?"', html):
            html = stamp(html, 'prototype/' + asset, url=asset,
                         source=styles if asset == 'styles.css' else None)
        for asset in (name + '.js' for name in scripts):
            html = stamp(html, 'prototype/' + asset, url=asset)
        yield page, html
