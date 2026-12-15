"""Собрать статические страницы A1. Для проверки результата без записи — --check."""
from base64 import b64encode, urlsafe_b64encode
from html import escape
from textwrap import indent
import json
import zlib

import blog
import careers
import cases
import case_demo
import case_gallery
import prices
import prototype
import reviews
import service
import team
from assembly import (ABOUT, ADVERTISING_URL, BLOG, BLOG_URL, CAREERS, CAREERS_URL, CASES, CASES_URL, CONTACTS, CONTACTS_URL,
                      DEVELOPMENT, DEVELOPMENT_URL, FULL_SERVICE_MENU, HOME, LINK_ARROW, MARKETING_URL, PENDING_SERVICE, PRICES, PRICES_URL,
                      REVIEWS, REVIEWS_URL, ROOT, SEO, SEO_URL, breadcrumbs, component, data, office_data, prefix, read, replace,
                      run, service_link, service_menu_links, services, stamp, version)

# Страницы с готовым дизайном. Разделы прототипа обслуживаются отдельно.
PAGES = (HOME, ABOUT)
COMMON = ('header', 'contact', 'footer')
REEL_PATH = 'assets/home/studio'
REEL_POSTER = REEL_PATH + '-poster.webp'


def styles_and_scripts(page, *, service_groups=None, case_video=False, hero_poster=None):
    root = prefix(page)
    is_case = page.startswith(CASES_URL)
    is_service = service_groups is not None
    is_home = page in case_gallery.VIEWS
    showcase = is_home or is_service
    css = ['base']
    js = ['navigation', 'anchor-scroll', 'heading-reveal']
    with_contact = page not in (CONTACTS, CAREERS, REVIEWS)
    if with_contact:
        css.append('contact')
    if page == PRICES:
        css.append('prices')
        js.append('prices')
    if is_service or is_case:
        css.append('project-cover')
    # Сначала шоурил занимает своё место. Только затем измеряем близость кейсов.
    if is_home:
        gallery = 'case-' + case_gallery.VIEWS[page]
        js += ['home', 'case-gallery', gallery]
    elif is_service or page == CASES or case_video:
        js.append('home-cases')
    if showcase:
        css.append('showcase')
        if is_home or 'offers' in service_groups:
            css.append('services-list')
            js.append('offer-stack')
        css.append('team')
        js.append('team-entrance')
    if is_home:
        css += ['home', 'case-gallery', gallery]
        js += ['home-journey', 'home-process']
    if is_service:
        # Парные модули подключаем целиком. Отдельные ресурсы зависят от состава разделов.
        modules = sorted(service_groups - {'offers'})
        css.append('service')
        js.append('service')
        css.extend(name.removesuffix('.css') for name in modules if not name.endswith('.js'))
        js.extend(name.removesuffix('.js') for name in modules if not name.endswith('.css'))
    elif page == CONTACTS:
        css.append('contacts')
        js.append('contacts')
    elif page == CAREERS:
        css += ['team', 'careers']
        js += ['team-entrance', 'galleries', 'careers']
    elif page in PAGES or is_home:
        css.append('proof')
        js.append('marquee')
    if page == ABOUT:
        css += ['about-scenes', 'service-tap']
        js += ['about-scenes', 'service-tap']
    if page.startswith(BLOG_URL):
        css.append('blog')
        js.append('blog')
        if page.startswith(blog.AUTHORS_URL):
            css.append('blog-author')
            js.append('blog-author')
        elif page != BLOG:
            css.append('blog-article')
    elif is_case:
        css.append('cases')
        if page == CASES:
            css += ['case-catalog', 'case-hunt', 'service-tap']
            js += ['cases', 'case-hunt', 'service-tap']
        else:
            css.append('case-detail')
            if page == cases.DEMO_PAGE:
                css += ['case-story', 'evidence-viewer', 'case-lake']
                js += ['case-story', 'evidence-viewer', 'case-lake']
    elif page == REVIEWS:
        css += ['reviews', 'reviews-page']
        js.append('reviews-page')
    elif page not in (PRICES, CONTACTS, CAREERS):
        css.append('reviews')
        js.append('galleries')
    if is_service or page == CASES:
        css.append('case-grid')
    css += ['cta-motion', 'heading-reveal', 'mobile-menu']
    if with_contact:
        js.append('contact-stroke')
    js += ['cta-motion', 'favicon-blink']
    if len(set(css)) != len(css) or len(set(js)) != len(js):
        raise ValueError(f'Повторный ресурс на странице {page}')

    result = [
        f'<link rel="icon" href="{service.media(root, "assets/favicon.ico")}" sizes="16x16 32x32 48x48">',
        f'<link rel="icon" href="{service.media(root, "assets/favicon.svg")}" type="image/svg+xml" sizes="any">',
        f'<link rel="apple-touch-icon" href="{service.media(root, "assets/apple-touch-icon.png")}" sizes="180x180">',
        f'<link rel="preload" href="{root}assets/onest-variable.woff2" as="font" type="font/woff2" crossorigin>',
    ]
    for name in css:
        path = f'assets/css/{name}.css'
        media = ' media="(max-width: 759px)"' if name == 'mobile-menu' else ''
        result.append(f'<link rel="stylesheet" href="{root}{path}?v={version(path)}"{media}>')
    if is_home:
        hero_poster = REEL_POSTER
    if hero_poster:
        poster = service.media(root, hero_poster)
        result.append(f'<link rel="preload" as="image" href="{poster}" fetchpriority="high">')
    # Вкладки меняют высоту страницы. Собираем их до измерения позиций якорного меню.
    if 'service-variants' in js:
        js.remove('service-variants')
        js.insert(0, 'service-variants')
    for name in js:
        path = f'assets/js/{name}.js'
        priority = ' fetchpriority="high"' if name == 'service-variants' else ''
        result.append(f'<script defer{priority} src="{root}{path}?v={version(path)}"></script>')
    loader = 'assets/footer-critter/load.js'
    result.append(f'<script type="module" src="{root}{loader}?v={version(loader)}"></script>')
    return '\n'.join(result)


def video_control(label, described_by=None):
    return read('tools/components/video-control.html.in').strip().format(
        label=escape(label),
        description=f' aria-describedby="{escape(described_by)}"' if described_by else '')


def city_illustration(root, slug):
    path = f'assets/contacts/city-{slug}.webp'
    return f'{root}{path}?v={version(path)}'


def messenger_icons(root):
    return {key + '_icon': service.media(root, f'assets/contacts/{key}.svg')
            for key in ('max', 'telegram')}


def layout(page, name, spec=None, *, full_menu=FULL_SERVICE_MENU):
    if name == 'cases' and page in case_gallery.VIEWS:
        return case_gallery.section(page)
    root = prefix(page)
    dev = '' if page == DEVELOPMENT else root + DEVELOPMENT_URL
    seo = '' if page == SEO else root + SEO_URL
    contacts = '' if page == CONTACTS else root + CONTACTS_URL
    blog_current = ''
    if page.startswith(BLOG_URL):
        blog_current = ' aria-current="page"' if page == BLOG else ' aria-current="location"'
    cases_current = ''
    if page.startswith(CASES_URL):
        cases_current = ' aria-current="page"' if page == CASES else ' aria-current="location"'
    slots = dict(**office_data(split_address=name == 'footer'), root=root, seo=seo or './', seo_models=seo,
                 current=' aria-current="page"' if page == ABOUT else '',
                 reviews='./' if page == REVIEWS else root + REVIEWS_URL,
                 current_reviews=' aria-current="page"' if page == REVIEWS else '',
                 careers='./' if page == CAREERS else root + CAREERS_URL,
                 current_careers=' aria-current="page"' if page == CAREERS else '',
                 contacts=contacts or './', channels=contacts + '#channels',
                 map_surgut=contacts + '#map-surgut', map_tyumen=contacts + '#map-tyumen',
                 current_contacts=' aria-current="page"' if page == CONTACTS else '',
                 cases_url=root + CASES_URL, cases_current=cases_current,
                 blog_url=root + BLOG_URL, blog_current=blog_current,
                 prices=root + PRICES_URL, prices_current=' aria-current="page"' if page == PRICES else '',
                 marketing_link=service_link(root, MARKETING_URL), pending_service=PENDING_SERVICE,
                 advertising=root + ADVERTISING_URL, development=dev or './')
    if name == 'header':
        for logo in ('mark', 'lockup'):
            for size, divisor in (('small', 4), ('large', 2)):
                asset = f'assets/a1-{logo}-div{divisor}.svg'
                slots[f'{logo}_{size}'] = f'{root}{asset}?v={version(asset)}'
        slots['services_menu'] = (component('services-full', **slots) if full_menu else
                                  component('services-compact', links=service_menu_links(root, page)))
        for key, filename in (('scene', 'scene.js'), ('cube', 'cube.webp'), ('triangle', 'triangle.webp')):
            path = 'assets/menu-wave/' + filename
            slots['wave_' + key] = f'{root}{path}?v={version(path)}'
        options = [
            component('city-option', slug=escape(slug), city=escape(office['city']),
                      illustration=city_illustration(root, slug))
            for slug, office in data('components/offices')['offices'].items()
        ]
        return component(name, city_options='\n'.join(options), **slots)
    if name == 'footer':
        slots.update(messenger_icons(root), arrow=LINK_ARROW,
                     footer_logo=service.media(root, 'assets/a1-lockup-div4.svg'))
        poster = 'assets/footer-critter/still.webp'
        slots['critter_poster'] = f'{root}{poster}?v={version(poster)}'
        scene = 'assets/footer-critter/scene.js'
        slots['critter_scene'] = f'{root}{scene}?v={version(scene)}'
    if name == 'contact':
        variant = 'blog' if page.startswith(BLOG_URL) else (spec or {}).get('contact', 'default')
        content = data('components/contact')[variant]
        max_action = escape(content.get('action', 'Написать в MAX'))
        copy = ''.join(f'<p class="contact-copy">{escape(p)}</p>' for p in content['copy'])
        if len(content['copy']) > 1:
            # В сетке под заголовком для текста выделена одна строка.
            copy = f'<div class="contact-paragraphs">{copy}</div>'
        slots.update(
            source=' data-source-section="contact-title"' if spec is not None else '',
            contact_heading=escape(content.get('heading', 'Обсудим ваш проект?')),
            max_action=max_action,
            max_label=f' aria-label="{max_action} в MAX" title="MAX"' if 'action' in content else '',
            copy=copy)
    if name == 'cases':
        anchor = service.CASES_HEADING if spec is not None else ''
        slots.update(
            cards=indent(case_gallery.grid(page), '      ').lstrip(),
            case_section=f' aria-labelledby="{anchor}" data-source-section="{anchor}"' if anchor else '',
            case_heading=f' id="{anchor}"' if anchor else '')
    html = read(f'tools/components/{name}.html.in').strip().format(**slots)
    return '\n'.join(line for line in html.splitlines() if line.strip())


def proof_list(page, name):
    """Одна коллекция. На главной статусы в сетке, на странице компании — в ленте."""
    about = page == ABOUT
    clients = name == 'clients'
    if clients:
        attrs = ('class="marquee__list clients-grid"' if about else
                 'class="client-grid clients-marquee__list" aria-label="Клиенты"')
    else:
        attrs = 'class="marquee__list credentials-list"' if about else 'class="credential-grid"'
    result = [f'<ul {attrs}>']
    for item in data('components/proof')[name]:
        path = 'assets/onest/' + item['icon']
        if not (ROOT / path).is_file():
            raise FileNotFoundError(path)
        image = f'<img src="{prefix(page)}{escape(path)}" alt="{escape(item.get("name", ""))}" loading="lazy" decoding="async">'
        label = ''
        if not clients:
            caption = item.get('about_caption', item['caption']) if about else item['caption']
            label = f'<strong>{escape(item["title"])}</strong><span>{escape(caption)}</span>'
            if about and item.get('about_link'):
                label = f'<a class="award-link" href="{escape(item["about_link"])}">{label}</a>'
            elif not about:
                label = f'<div>{label}</div>'
        result.append('  <li>' + image + label + '</li>')
    return '\n'.join([*result, '</ul>'])


def insert(source, name, content):
    begin = f'<!-- shared:{name} -->'
    end = f'<!-- /shared:{name} -->'
    start = source.index(begin)
    padding = ' ' * (start - source.rfind('\n', 0, start) - 1)
    return replace(source, begin, end, f'{begin}\n{indent(content, padding)}\n{padding}{end}')


def redirect(page, destination, title, label):
    root = prefix(page)
    url = root + destination
    script = 'assets/js/redirect.js'
    return f'''<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>{escape(title)}</title>
    <link rel="canonical" href="{url}">
    <script src="{root}{script}?v={version(script)}"></script>
    <noscript><meta http-equiv="refresh" content="0; url={url}"></noscript>
  </head>
  <body>
    <a href="{url}">{escape(label)}</a>
  </body>
</html>
'''


def build_service(path, spec):
    shared = {name: layout(path, name, spec) for name in (*COMMON, 'cases')}
    plan = service.sections_for(spec)
    assets = styles_and_scripts(path, service_groups=service.asset_groups(spec, plan),
                                hero_poster=spec['hero']['video']['poster'])
    return service.render(path, spec, plan=plan, assets=assets,
                          shared=shared, video_control=video_control('Воспроизвести видео'))


def map_widget_data(point, city, address):
    """Конструктор 2ГИС передаёт настройки карты и метку GeoJSON в параметре data."""
    lon, lat = map(float, point.split(','))
    description = f'<p><strong>A1-Интернет Эксперт</strong></p><p>{city}, {address}</p>'
    marker = {
        'type': 'Feature',
        'properties': {
            'title': b64encode(b'A1').decode('ascii'),
            'description': b64encode(description.encode()).decode('ascii'),
            'color': '#d34309', 'zIndex': 1000000000,
        },
        'geometry': {'type': 'Point', 'coordinates': [lon, lat]},
    }
    options = {
        'orderedGeometries': [marker],
        'mapPosition': {'lat': lat, 'lon': lon, 'zoom': 16},
        'scrollWheelZoom': False,
    }
    payload = json.dumps(options, separators=(',', ':')).encode()
    return urlsafe_b64encode(zlib.compress(payload)).decode('ascii').rstrip('=')


def build_contacts():
    root = prefix(CONTACTS)
    info = data('components/offices')
    fields = office_data()
    cards, maps = [], []
    card = read('tools/components/contacts-office.html.in').strip()
    widget = read('tools/components/contacts-map.html.in').strip()
    for slug, office in info['offices'].items():
        city = escape(office['city'])
        street = escape(office['address'].replace('улица ', 'ул. ', 1))
        lines = [street, escape(office['details'])] if office.get('details') else [street]
        address = ', '.join(lines)
        cards.append(card.format(
            slug=slug, city=city, address=address, address_lines=',&#10;'.join(lines),
            illustration=city_illustration(root, slug),
            phone=fields[slug + '_phone'], phone_label=fields[slug + '_phone_label']))
        maps.append(widget.format(slug=slug, city=city, address=address,
                                  map_data=map_widget_data(office['point'], city, address)))
    return component(
        'contacts', **fields, **messenger_icons(root), root=root, careers=root + CAREERS_URL,
        breadcrumbs=breadcrumbs(CONTACTS, 'Контакты'),
        header=layout(CONTACTS, 'header'), footer=layout(CONTACTS, 'footer'),
        portrait=version('assets/contacts/butorin.webp'),
        office_cards='\n'.join(cards), office_maps='\n'.join(maps),
        assets=styles_and_scripts(CONTACTS)) + '\n'


def build_pages():
    team_info = data('team')
    review_info = data('reviews')
    teams = {item['file']: item for item in team_info['pages']}
    ratings = {item['file']: item for item in review_info['pages']}
    result = {CONTACTS: build_contacts()}
    result[REVIEWS] = reviews.render_page(
        review_info, assets=styles_and_scripts(REVIEWS),
        header=layout(REVIEWS, 'header'), footer=layout(REVIEWS, 'footer'))
    result[CAREERS] = careers.render(
        assets=styles_and_scripts(CAREERS), header=layout(CAREERS, 'header'),
        footer=layout(CAREERS, 'footer'), team_page=teams[CAREERS], people=team_info['people'])
    for path in PAGES:
        source = insert(read(path), 'assets', styles_and_scripts(path))
        if path == HOME:
            for suffix in ('.mp4', '-1280.mp4', '-mobile.mp4', '-mobile-640.mp4'):
                source = stamp(source, REEL_PATH + suffix)
            source = stamp(source, REEL_POSTER, url=f'poster="{REEL_POSTER}')
            for image in ('director', 'monitor', 'notebook'):
                source = stamp(source, f'assets/home/{image}.webp')
            for image in ('code', 'lens', 'loudspeaker', 'puzzle'):
                source = stamp(source, f'assets/service-characters/{image}-264.webp')
        if path == ABOUT:
            for image in ('northern-lights', 'photographer'):
                asset = f'assets/about-scenes/{image}.webp'
                source = stamp(source, asset, url=prefix(path) + asset)
        for name in COMMON:
            source = insert(source, name, layout(path, name))
        if path == HOME:
            source = insert(source, 'cases', layout(path, 'cases'))
        for name in ('credentials', 'clients'):
            source = insert(source, name, proof_list(path, name))
        source = team.assemble(teams[path], team_info['people'], source)
        result[path] = reviews.assemble(source, ratings[path], review_info)
    for path in case_gallery.PREVIEWS:
        source = case_gallery.rebase(result[HOME], path)
        source = insert(source, 'assets', styles_and_scripts(path))
        result[path] = insert(source, 'cases', layout(path, 'cases'))
    result[CASES] = cases.render_catalog(styles_and_scripts(CASES),
                                         {name: layout(CASES, name) for name in COMMON})
    result[cases.DEMO_PAGE] = case_demo.render(
        styles_and_scripts(cases.DEMO_PAGE), {name: layout(cases.DEMO_PAGE, name) for name in COMMON})
    for path, project, following in cases.detail_pages():
        assets = styles_and_scripts(path, case_video='video' in project)
        result[path] = cases.render_detail(path, project, following, assets,
                                           {name: layout(path, name) for name in COMMON})
    result[PRICES] = prices.render(assets=styles_and_scripts(PRICES),
                                   **{name: layout(PRICES, name) for name in COMMON})
    for path in blog.pages():
        result[path] = blog.render(path, assets=styles_and_scripts(path),
                                   **{name: layout(path, name) for name in COMMON})
    for path, title in ((BLOG, 'Блог'),
                        (blog.article_path('neyroseti-v-seo'), 'Нейросети в SEO')):
        old = 'prototype/' + path
        result[old] = redirect(old, path.removesuffix('index.html'), title, title)
    # Старые закладки на демонстрационный профиль ведут в общий каталог.
    for root in ('', 'prototype/'):
        old = root + blog.author_path('anna-ivanova')
        result[old] = redirect(old, BLOG_URL, 'Блог', 'Все материалы блога')
    for path, spec in services():
        result[path] = build_service(path, spec)
    # Сохраняем старые закладки на четыре ранее опубликованные услуги.
    for url in (DEVELOPMENT_URL, SEO_URL, ADVERTISING_URL, MARKETING_URL):
        old = 'preview/' + url + 'index.html'
        result[old] = redirect(old, url, 'Услуги A1-Интернет Эксперт', 'Перейти на страницу услуги')
    for old in ('preview/company/about/index.html', 'prototype/company/about/index.html'):
        result[old] = redirect(old, 'about_us/', 'О компании A1-Интернет Эксперт', 'О компании')
    old_process = 'preview/process/index.html'
    result[old_process] = redirect(old_process, '#process', 'Как проходит работа над проектом', 'Этапы работы')
    for old_home in ('prototype/index.html', 'preview/hero/index.html'):
        result[old_home] = redirect(old_home, '', 'A1-Интернет Эксперт', 'Перейти на главную A1-Интернет Эксперт')
    old_prices = 'prototype/prices/index.html'
    result[old_prices] = redirect(old_prices, PRICES_URL, 'Цены на услуги', 'Цены')
    old_careers = 'prototype/company/careers/index.html'
    result[old_careers] = redirect(old_careers, CAREERS_URL, 'Вакансии — A1-Интернет Эксперт', 'Вакансии')
    old_reviews = 'prototype/company/reviews/index.html'
    result[old_reviews] = redirect(old_reviews, REVIEWS_URL, 'Отзывы клиентов — A1-Интернет Эксперт', 'Отзывы')
    result.update(prototype.pages(exclude=result))
    return result


if __name__ == '__main__':
    run(__doc__, build_pages)
