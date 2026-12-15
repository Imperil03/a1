"""Проверки шаблона без создания тестовых страниц на диске."""
from base64 import b64decode, urlsafe_b64decode
from copy import deepcopy
from html import escape
from runpy import run_path
from unittest import TestCase, main
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit
from xml.etree import ElementTree
import json
import re
import zlib

import blog
import cases
import case_gallery
import case_covers
import prototype
import reviews
from assembly import (ABOUT, ADVERTISING, ADVERTISING_URL, BLOG, BLOG_URL, CAREERS, CAREERS_URL, CASES, CASES_URL,
                      CONTACTS, CONTACTS_URL, DEVELOPMENT, DEVELOPMENT_URL, HOME, MARKETING, MARKETING_URL, PRICES,
                      PRICES_URL, REVIEWS, REVIEWS_URL, ROOT, SEO, SEO_URL, data, read, services, unique_keys, version)
from check_site import BASE, CASE_DETAILS, DESIGNED, PAGES, SERVICES, Page
from service import sections_for

# site — также имя встроенного модуля Python.
site_builder = run_path(str(ROOT / 'tools/site.py'))
build_service = site_builder['build_service']


class ServiceTests(TestCase):
    def setUp(self):
        self.spec = deepcopy(dict(services())[DEVELOPMENT])

    def test_publishable_pages(self):
        for path, spec in services():
            with self.subTest(path=path):
                source = build_service(path, spec)
                self.assertTrue(source == read(path), 'Пересоберите страницу через tools/site.py')
                page = Page(path, source)
                self.assertEqual(page.headings, 1)
                hero = spec['hero']
                name = escape(hero.get('short_name', hero['heading']))
                if hero.get('statement_as_h1'):
                    self.assertEqual(page.hero, {'hero-statement': ('h1', None)})
                    self.assertIn('<h1 class="hero-statement" id="service-hero-title">', source)
                else:
                    self.assertEqual(page.hero['hero-category'], ('h1', None))
                    self.assertEqual(page.hero['hero-statement'], ('p', None))
                    self.assertIn(f'id="service-hero-title">{escape(hero["heading"])}</h1>', source)
                self.assertIn(f'aria-current="page">{name}</li>', source)
                menu_button = source.partition('aria-controls="service-index-links"')[2].partition('</button>')[0]
                self.assertIn(f'<span>{name}</span>', menu_button)
                self.assertEqual(page.menu, [row[1] for row in sections_for(spec)])
                self.assertEqual(page.sections, ['service-hero-title', *page.menu, 'contact-title'])
                self.assertEqual(page.controls - page.ids.keys(), set())
                self.assertEqual(page.stage_count, len(spec['process']['items']))
                variant = spec['process'].get('variant')
                folded = variant == 'accordion'
                self.assertEqual(page.stage_details, page.stage_count if folded else 0)
                self.assertEqual(page.stage_art, 0 if variant in ('accordion', 'timeline', 'rows') else page.stage_count)
                self.assertEqual(max(page.resources.values()), 1)
                self.assertEqual(max(page.ids.values()), 1)
                for asset in ('css/service.css', 'js/service.js', 'js/galleries.js', 'js/heading-reveal.js'):
                    self.assertEqual(source.count(f'assets/{asset}?v='), 1)

    def test_service_opening(self):
        title_lines = {
            DEVELOPMENT: ['Разрабатываем', 'сайты с учётом', 'SEO и рекламы'],
            SEO: ['SEO-продвижение', 'с фокусом', 'на заявки'],
            ADVERTISING: ['Контекстная', 'реклама', 'в Яндекс.Директе'],
        }
        for path, spec in services():
            with self.subTest(path=path):
                opening = read(path).split('class="service-opening', 1)[1].split('</section>', 1)[0]
                hero = spec['hero']
                self.assertIn(f'<p class="hero-description">{escape(hero["lead"])}</p>', opening)
                self.assertIn('class="hero-reel-slot"', opening)
                if path == MARKETING:
                    self.assertNotIn('service-opening--facts', opening)
                    self.assertNotIn('service-facts', opening)
                if path not in title_lines:
                    continue
                self.assertIn('service-opening--facts', opening)
                self.assertEqual(opening.count('aria-label="Преимущества"'), 1)
                self.assertLess(opening.index('class="service-action '), opening.index('<dl'))
                facts = re.findall(r'<dt>(.*?)</dt><dd>(.*?)</dd>', opening)
                self.assertEqual(len(facts), 3)
                self.assertEqual(facts, [(escape(f['value']), escape(f['description'])) for f in hero['facts']])
                title = ElementTree.fromstring(re.search(r'<h1\b.*?</h1>', opening, re.S).group())
                accent = [node.text for node in title.iter('span') if 'type-line--accent' in node.get('class', '').split()]
                self.assertEqual(' '.join(accent), hero['slogan'][0])
                self.assertEqual(''.join(title.itertext()), ' '.join(hero['slogan']))
                self.assertEqual([''.join(line.itertext()) for line in title], title_lines[path])

    def test_service_facts_and_title_data(self):
        hero = self.spec['hero']
        hero['facts'][0] = {'value': 'A & B', 'description': 'A < B'}
        self.assertIn('<dt>A &amp; B</dt><dd>A &lt; B</dd>', build_service(DEVELOPMENT, self.spec))
        hero['facts'].pop()
        with self.assertRaisesRegex(ValueError, 'hero.facts'):
            build_service(DEVELOPMENT, self.spec)
        hero.pop('facts_layout')
        self.assertNotIn('service-facts', build_service(DEVELOPMENT, self.spec))
        hero['slogan_breaks'] = [4, 1]
        with self.assertRaisesRegex(ValueError, 'hero.slogan_breaks'):
            build_service(DEVELOPMENT, self.spec)

    def test_home_opening_with_facts(self):
        opening = read(HOME).split('id="hero"', 1)[1].split('</section>', 1)[0]
        self.assertEqual(opening.count('class="hero-director"'), 1)
        self.assertEqual(opening.count('class="hero-facts"'), 1)
        self.assertEqual(re.findall(r'<dt>(.*?)</dt>\s*<dd>(.*?)</dd>', opening), [
            ('с 2013 г', 'работаем в digital'),
            ('300+', 'реализованных проектов'),
            ('6 месяцев', 'гарантия после запуска сайта'),
        ])
        self.assertLess(opening.index('hero-description'), opening.index('hero-facts'))
        self.assertNotIn('<canvas', opening)
        for path in ('assets/css/home.css', 'assets/js/home.js'):
            self.assertNotIn('film-light', read(path))

    def test_home_studio_reel(self):
        opening = read(HOME).split('id="hero"', 1)[1].split('</section>', 1)[0]
        clapper = re.findall(r'<svg class="director-clapper".*?</svg>', opening, re.S)
        self.assertEqual(len(clapper), 1)
        board = ElementTree.fromstring(clapper[0])
        self.assertEqual(board.get('aria-hidden'), 'true')
        self.assertEqual(board.get('focusable'), 'false')
        self.assertIsNotNone(board.find('g[@class="clapper-arm"]'))
        self.assertNotIn('href=', clapper[0])
        self.assertEqual(opening.count('<video '), 1)
        movie = opening.split('<video ', 1)[1].split('</video>', 1)[0]
        self.assertNotIn('<img src="assets/home/studio-poster', opening)
        self.assertIn('loop muted playsinline', movie)
        self.assertNotIn('controls', movie)
        self.assertNotIn('autoplay', movie)
        self.assertNotIn('<button', opening)
        self.assertNotIn('type="range"', opening)
        self.assertIn('media="(max-width: 759px)"', movie)
        self.assertIn('data-compact media="(max-width: 759px)"', movie)
        self.assertEqual(movie.count('<source '), 4)
        self.assertIn('preload="none"', movie)
        for project in ('Каменного мыса', 'Сургутнефтегаз Маркет', 'Хеликса', 'ApparelBoats', 'Кожа'):
            self.assertIn(project, movie)
        self.assert_fast_start(movie, 4)
        for name in ('director.webp', 'studio-mobile-640.mp4', 'studio-mobile.mp4', 'studio-1280.mp4', 'studio.mp4'):
            asset = 'assets/home/' + name
            self.assertEqual(opening.count(f'src="{asset}?v={version(asset)}"'), 1)
        old = read('preview/hero/index.html')
        self.assertIn('rel="canonical" href="../../"', old)
        self.assertIn('assets/js/redirect.js?v=', old)

    def test_case_previews_share_home(self):
        home = read(HOME)
        for path in case_gallery.PREVIEWS:
            with self.subTest(path=path):
                source = read(path)
                expected = case_gallery.rebase(home, path)
                without_preview = source
                # За пределами этих двух вставок обе страницы повторяют главную.
                for name in ('assets', 'cases'):
                    expected = site_builder['insert'](expected, name, '')
                    without_preview = site_builder['insert'](without_preview, name, '')
                self.assertTrue(expected == without_preview, 'Вне блока кейсов есть отличия от главной')

    def test_home_case_gallery(self):
        spec = data('components/case-gallery')
        for path, variant in case_gallery.VIEWS.items():
            with self.subTest(path=path):
                source = read(path)
                project_block = source.split('<!-- shared:cases -->')[1].split('<!-- /shared:cases -->')[0]
                self.assertEqual(project_block.count('>Наши кейсы</h2>'), 1)
                self.assertEqual(project_block.count('class="case-more"'), 1)
                self.assertIn(f'data-view="{variant}"', project_block)
                self.assertEqual(re.findall(r'data-key="([^"]+)"', project_block), spec[variant])
                self.assertEqual(project_block.count('data-case-video-src='), 5)
                self.assertEqual(project_block.count('muted playsinline preload="none"'), 5)
                self.assertNotRegex(project_block, r'<video[^>]*\s(?:src=|autoplay)')
                small = len(spec[variant]) if variant == 'filmstrip' else 0
                self.assertEqual(project_block.count('data-case-small-src='), small)
                self.assert_fast_start(project_block, 5 + small)
                if data('components/cases').get('demo'):
                    count = 10 if variant == 'filmstrip' else 5
                    self.assertEqual(Page(path, project_block).anchors.count(BASE + cases.DEMO_URL), count)
                for ext in ('css', 'js'):
                    for name in ('case-gallery', 'case-' + variant, 'heading-reveal'):
                        self.assertEqual(source.count(f'assets/{ext}/{name}.{ext}?v='), 1)
                other = 'case-screens' if variant == 'filmstrip' else 'case-filmstrip'
                for unused in ('home-cases.js', 'project-cover.css', other, 'assets/project-led/'):
                    self.assertNotIn(unused, source)
                self.assertNotIn('.tmp/', source)
                self.assertEqual('large-titles' in project_block, path == 'test1/index.html')
                if variant == 'filmstrip':
                    self.assertIn(f'class="strip open" data-key="{spec["initial"]}"', project_block)
                    self.assertEqual(project_block.count('class="strip open"'), 1)
                    self.assertEqual(project_block.count('class="panel-caption open"'), 1)
                    self.assertEqual(project_block.count('loading="lazy"'), 5)
                    for project in data('components/cases')['projects']:
                        if project['id'] in spec[variant]:
                            for field in ('title', 'result', 'caption'):
                                self.assertIn(escape(project[field]), project_block)

    def test_filmstrip_demo_outcomes(self):
        projects = data('components/case-gallery')['projects']
        with patch.dict(data('components/cases'), demo=True):
            demo = case_gallery.section(HOME)
            demo_grid = case_gallery.grid(DEVELOPMENT)
        with patch.dict(data('components/cases'), demo=False):
            regular = case_gallery.section(HOME)
            regular_grid = case_gallery.grid(DEVELOPMENT)
        for slug in ('helix', 'market', 'ski'):
            with self.subTest(slug=slug):
                project = projects[slug]
                metric = project['demo_outcome']
                result = f'<strong>{escape(metric["result"])}</strong><span>{escape(metric["caption"])}</span>'
                focus = f'<span>{escape(project["focus"])}</span>'
                for sample, live in ((demo, regular), (demo_grid, regular_grid)):
                    self.assertIn(result, sample)
                    self.assertNotIn(focus, sample)
                    self.assertIn(focus, live)
                    self.assertNotIn(result, live)

    def test_filmstrip_covers(self):
        block = case_gallery.section(HOME)
        for name in data('components/case-gallery')['filmstrip']:
            stem = 'assets/case-previews/' + name
            last_size = 0
            for width in (480, 800, 1280):
                asset = stem + (f'-{width}' if width < 1280 else '') + '.webp'
                self.assertIn(f'{asset}?v={version(asset)} {width}w', block)
                size = (ROOT / asset).stat().st_size
                self.assertGreater(size, last_size)
                last_size = size

    def test_home_service_characters_and_stack(self):
        source = read(HOME)
        self.assertIn('data-services-layout="list" id="services"', source)
        self.assertIn('assets/js/offer-stack.js?v=', source)
        offers = source.split('id="services"', 1)[1].split('</section>', 1)[0]
        self.assertNotIn('service-next', offers)
        self.assertNotIn('Обсудить проект', offers)
        self.assertNotIn('Посмотреть ориентировочные цены', offers)
        rows = offers.split('<article class="offer">')[1:]
        names = ('code', 'lens', 'loudspeaker', 'puzzle')
        self.assertEqual(len(rows), len(names))
        for row, name in zip(rows, names, strict=True):
            image = f'assets/service-characters/{name}-264.webp'
            self.assertIn(f'offer-actor--{name}', row)
            self.assertIn(f'src="{image}?v={version(image)}"', row)
            self.assertIn('loading="lazy"', row)
            self.assertLess((ROOT / image).stat().st_size,
                            (ROOT / f'assets/service-characters/{name}.webp').stat().st_size)
        self.assertNotIn('.hero-facts', read('assets/css/showcase.css'))

    def test_service_hero_characters(self):
        pages = dict(services())
        for path, character in ((SEO, 'lens'), (ADVERTISING, 'loudspeaker'),
                                (DEVELOPMENT, 'code'), (MARKETING, 'puzzle')):
            with self.subTest(path=path):
                opening = read(path).split('class="service-opening', 1)[1].split('</section>', 1)[0]
                asset = f'assets/service-characters/{character}.webp'
                self.assertEqual(pages[path]['hero']['character'], character)
                self.assertEqual(opening.count('assets/service-characters/'), 1)
                self.assertIn(f'../{asset}?v={version(asset)}', opening)
                if path == SEO:
                    self.assertIn('class="service-listener service-listener--lens" data-service-lens', opening)
                    self.assertIn(f'aria-label="{pages[path]["hero"]["lens_label"]}"', opening)
                    self.assertIn('<canvas ', opening)
                elif path == DEVELOPMENT:
                    self.assertIn('class="service-listener service-listener--code" data-service-inspect', opening)
                    self.assertIn(f'aria-label="{pages[path]["hero"]["inspect_label"]}"', opening)
                    self.assertNotIn('data-service-lens', opening)
                elif path == ADVERTISING:
                    self.assertIn('class="service-listener service-listener--loudspeaker" data-service-search disabled', opening)
                    self.assertIn(f'aria-label="{pages[path]["ad_secrets"]["search_label"]}"', opening)
                    self.assertNotIn('headphones.webp', opening)
                else:
                    self.assertIn(f'service-listener--{character}" aria-hidden="true"', opening)
                    self.assertNotIn('data-service-lens', opening)
                self.assertNotIn('career-faces', opening)
        self.spec['hero'].pop('character')
        self.assertNotIn('service-listener', build_service(DEVELOPMENT, self.spec))
        self.spec['hero']['character'] = '../example'
        with self.assertRaisesRegex(ValueError, 'персонажа'):
            build_service(DEVELOPMENT, self.spec)

    def test_tap_hints(self):
        # Подсказки должны видеть уже созданные и включённые кнопки.
        controls = {
            DEVELOPMENT: ('service-bug',),
            SEO: ('service-lens', 'service-selection'),
            ADVERTISING: ('service-ad-secrets',),
            ABOUT: ('about-scenes',),
            CASES: ('case-hunt',),
        }
        for page in (HOME, ABOUT, CASES, cases.DEMO_PAGE, *dict(services())):
            with self.subTest(page=page):
                source = read(page)
                for ext in ('js', 'css'):
                    path = f'assets/{ext}/service-tap.{ext}'
                    self.assertEqual(source.count(f'{path}?v={version(path)}'), int(page in controls))
                for module in controls.get(page, ()):
                    self.assertLess(source.index(f'js/{module}.js?'), source.index('js/service-tap.js?'))
                self.assertNotIn('Псс… я кнопка!', source)
                self.assertNotIn('Ещё раз?', source)

    def test_advertising_secrets(self):
        spec = deepcopy(dict(services())[ADVERTISING])
        settings = spec.pop('ad_secrets')
        source = read(ADVERTISING)
        self.assertEqual(source.count('<template id="ad-secrets"'), 1)
        self.assertIn(escape(json.dumps(settings['lines'], ensure_ascii=False)), source)
        for name, count in (('search', 2), ('funnel', 3), ('chase', 2)):
            self.assertEqual(len(settings['lines'][name]), count)
            self.assertIn(f'aria-label="{settings[name + "_label"]}"', source)
        for name in ('headphones', 'products'):
            path = settings[name]
            self.assertIn(f"background-image: url('../{path}?v={version(path)}')", source)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'assets/{ext}/service-ad-secrets.{ext}?'), 1)
        for other in (HOME, DEVELOPMENT, SEO, MARKETING):
            self.assertNotIn('service-ad-secrets.', read(other))
        plain = build_service(ADVERTISING, spec)
        self.assertNotIn('ad-secrets', plain)
        self.assertNotIn('data-service-search', plain)
        self.assertIn('service-listener--loudspeaker" aria-hidden="true"', plain)
        self.assertIn('class="lead-flow"', plain)
        self.assertIn('id="retargeting"', plain)

    def test_development_bug_controls(self):
        """Персонаж и гарантия могут использовать общий рисунок вместе или по отдельности."""
        for inspect, seal in ((True, True), (False, True), (True, False), (False, False)):
            with self.subTest(inspect=inspect, seal=seal):
                spec = deepcopy(self.spec)
                if not inspect:
                    del spec['hero']['inspect_label']
                if not seal:
                    del spec['handover']['warranty']['bug_label']
                source = build_service(DEVELOPMENT, spec)
                self.assertEqual(source.count('data-service-inspect disabled'), int(inspect))
                self.assertEqual(source.count('data-warranty-bug disabled aria-label="Поймать баг"'), int(seal))
                self.assertEqual(source.count('<template id="service-bug">'), int(inspect or seal))
                self.assertEqual(source.count('assets/service-development/warranty.webp?'), 1)
                for ext in ('css', 'js'):
                    self.assertEqual(source.count(f'assets/{ext}/service-bug.{ext}?'), int(inspect or seal))

    def test_service_resources_follow_sections(self):
        for path, modules in ((DEVELOPMENT, {'delivery', 'strip', 'bug'}), (ADVERTISING, {'advertising', 'selection', 'variants', 'strip'}),
                              (MARKETING, {'marketing'}), (SEO, {'selection', 'implementation', 'lens', 'strip'})):
            with self.subTest(page=path):
                source = read(path)
                for name in ('delivery', 'advertising', 'marketing', 'selection', 'implementation', 'variants', 'lens', 'strip', 'bug'):
                    for ext in ('css', 'js'):
                        needed = name in modules and not (path == ADVERTISING and name == 'selection' and ext == 'js')
                        self.assertEqual(source.count(f'assets/{ext}/service-{name}.{ext}?'), int(needed))
                for asset in ('css/services-list.css', 'js/offer-stack.js'):
                    self.assertEqual(f'assets/{asset}?' in source, 'offers-grid' in source)
                self.assertEqual(source.count('assets/css/service-seo.css?'), int(path == SEO))
                self.assertEqual(source.count('assets/css/service-variants-extra.css?'), int(path == SEO))

        # На новом адресе сочетание блоков определяет зависимости независимо от названия услуги.
        spec = self.spec
        spec['tasks'] = dict(services())[ADVERTISING]['tasks']
        source = build_service('mixed/index.html', spec)
        for name in ('delivery', 'advertising', 'selection'):
            self.assertEqual(source.count(f'assets/css/service-{name}.css?'), 1)

        self.assertNotIn('assets/js/service-selection.js', source)

        self.assertIn('assets/js/service-variants.js', source)
        # Отдельный блок преимуществ использует только стили, без сценария вкладок.
        del spec['tasks']
        spec['benefits'] = {'nav': 'Опыт', 'heading': 'Опыт', 'year': '2013',
                            'items': [{'title': 'Работаем с 2013 года', 'copy': 'Пример'}]}
        source = build_service('mixed/index.html', spec)
        self.assertEqual(source.count('assets/css/service-variants-extra.css?'), 1)
        self.assertNotIn('assets/css/service-variants.css?', source)
        self.assertNotIn('assets/js/service-variants.js', source)
        self.assertIn('benefit-proof-year', source)

    def test_another_service_at_a_different_depth(self):
        path = 'group/example/index.html'
        spec = self.spec
        spec['hero'].pop('statement_as_h1', None)
        spec['hero'].pop('slogan_breaks', None)
        spec['hero']['heading'] = 'A & B'
        spec['hero']['slogan'] = ['Первая строка', 'Вторая строка']
        spec['formats']['intro'] = 'Варианты A & B'
        spec['formats']['items'] = spec['formats']['items'][:2]
        spec['formats']['items'][0]['price'] = 'A < B'
        spec['process']['items'] = spec['process']['items'][:3]
        spec['process'].pop('strip', None)
        spec.pop('handover', None)
        spec.pop('contact', None)
        spec['approach']['video'] = dict(spec['approach']['video'], title='Другой пример')
        spec['approach']['video'].pop('webm', None)
        spec['approach']['video'].pop('summary_start', None)
        source = build_service(path, spec)
        page = Page(path, source)
        self.assertIn('id="service-hero-title">A &amp; B</h1>', source)
        self.assertIn('<p class="sc-intro-copy">Варианты A &amp; B</p>', source)
        self.assertIn('A &lt; B', source)
        self.assertIn('src="../../assets/js/service.js?v=', source)
        self.assertIn('href="../../razrabotka-sajtov/"', source)
        self.assertIn('href="../../seo/"', source)
        self.assertIn('href="../../kontekstnaya-reklama/"', source)
        self.assertIn('ролик «Другой пример»', source)
        self.assertNotIn('data-summary-start=', source)
        self.assertEqual(source.count('class="offer-price"'), 2)
        self.assertIn('--stage-count: 3', source)
        self.assertEqual(page.stage_count, 3)
        self.assertNotIn('service-stage-5', page.ids)
        self.assertNotIn('href="#service-stage-5"', source)
        self.assertNotIn('service-platforms', source)
        self.assertNotIn('service-strip.', source)
        self.assertNotIn('service-after-launch-title', source)
        self.assertEqual(page.menu, page.sections[1:-1])
        self.assertEqual(page.controls - page.ids.keys(), set())

    def test_development_hero(self):
        self.assertEqual(Page(DEVELOPMENT).hero, {'hero-statement': ('h1', None)})
        self.assertEqual(' '.join(self.spec['hero']['slogan']), 'Разрабатываем сайты с учётом SEO и рекламы')

    def test_service_price_rows_and_home_links(self):
        for path, key, count in ((DEVELOPMENT, 'formats', 6), (SEO, 'models', 5), (ADVERTISING, 'pricing', 4)):
            with self.subTest(path=path):
                source = read(path)
                spec = dict(services())[path][key]
                rows = source.split('<div class="offer-row">')[1:]
                self.assertEqual(len(rows), count)
                self.assertNotIn('class="offer-link"', source)
                self.assertNotIn('class="offer-arrow"', source)
                for row, item in zip(rows, spec['items'], strict=True):
                    card = row.split('</li>', 1)[0]
                    self.assertNotRegex(card, r'<(?:a|button|summary)\b|\b(?:tabindex|onclick)=')
                    self.assertIn(f'<strong>{escape(item["price"])}</strong>', card)
                    self.assertIn('class="offer-symbol"', card)
                estimate = rows[-1].split('</li>', 1)[1].split('</section>', 1)[0]
                self.assertIn('href="#contact-title"', estimate)
                self.assertIn(f'>{escape(spec["action"])}<', estimate)
        home = read(HOME)
        self.assertEqual(home.count('class="offer-link"'), 4)
        self.assertEqual(home.count('class="offer-arrow"'), 4)
        for target in (DEVELOPMENT_URL, SEO_URL, ADVERTISING_URL, '#'):
            self.assertRegex(home, rf'class="offer-link"\s+href="{re.escape(target)}"')

    def test_development_formats(self):
        source = read(DEVELOPMENT).split('id="site-types-title"', 1)[1].split('</section>', 1)[0]
        self.assertNotIn('sc-intro-copy', source)
        self.assertNotIn('Возможное наполнение', source)
        self.assertNotIn('Стоимость и сроки по согласованию', source)
        cards = source.split('class="offer-row"')[1:]
        self.assertEqual(len(cards), 6)
        for card, item in zip(cards, self.spec['formats']['items'], strict=True):
            card = card.split('</li>', 1)[0]
            self.assertIn(escape(item['title']), card)
            self.assertEqual(re.findall(r'<p>(.*?)</p>', card), [escape(item['audience']), escape(item['features'])])
            self.assertIn(f'<strong>{escape(item["price"])}</strong>', card)
            if item['icon'] == 'portal':
                self.assertNotIn('format-timing', card)
            else:
                self.assertIn(f'<span class="format-timing">{escape(item["timing"])}</span>', card)

    def test_development_estimate_approach_and_stages(self):
        source = read(DEVELOPMENT)
        estimate = source.split('class="delivery-estimate"', 1)[1].split('</section>', 1)[0]
        self.assertIn('id="service-pricing-title"', estimate)
        self.assertEqual(estimate.count('<p>'), 2)
        self.assertIn('href="#contact-title"', estimate)
        self.assertIn('>Рассчитать проект<', estimate)
        self.assertEqual(source.count('class="demand-decision"'), 3)
        self.assertNotIn('demand-outcome', source)
        process = self.spec['process']
        self.assertIn(escape(process['intro']), source)
        self.assertEqual(source.count('class="result-label">Результат</span>'), 6)
        for stage in process['items']:
            self.assertIn(escape(stage['work']), source)
            self.assertIn(escape(stage['result']), source)

    def test_illustrated_stage_labels(self):
        process = self.spec['process']
        process['label'] = 'A & B'
        self.assertEqual(build_service(DEVELOPMENT, self.spec).count('class="result-label">A &amp; B</span>'), 6)
        del process['label']
        self.assertEqual(build_service(DEVELOPMENT, self.spec).count('class="result-label">Результат этапа:</span>'), 6)

    def test_interactive_development_stages(self):
        """У каждой сцены есть запасная схема. Окно для увеличения общее и изначально пустое."""
        source = read(DEVELOPMENT)
        story = source.split('data-stage-story', 1)[1].split('<dialog', 1)[0]
        steps = self.spec['process']['items']
        self.assertEqual([s['scene']['name'] for s in steps],
                         ['questions', 'route', 'editor', 'phone', 'lead', 'crawler'])
        self.assertEqual(story.count('class="exhibit scene-host"'), 6)
        self.assertEqual(story.count('class="hero-image"'), 6)
        self.assertEqual(story.count('class="lead-proof"'), 1)
        self.assertEqual(story.count('class="proof-send"'), 1)
        self.assertEqual(story.count('data-example="'), 6)
        self.assertEqual(source.count('class="process-dialog"'), 1)
        self.assertEqual(source.count('<div class="process-dialog__view"></div>'), 1)
        self.assertEqual(source.count('data-example="'), 6)
        projector = self.spec['process']['example_image']
        self.assertEqual(story.count(f'{projector}?v={version(projector)}'), 3)
        research, route, editor, phone, lead, scan = story.split('<li class="beat">')[1:]
        self.assertIn('первый сайт', research)
        self.assertNotIn('цену крупнее', research)
        self.assertNotIn('объявлени', route.lower())
        self.assertIn('Аренда проекторов', route)
        self.assertIn('Вернуть штамп', editor)
        self.assertIn('data-stamp="ВОДА"', editor)
        copy = steps[2]['scene']
        self.assertIn(escape(copy['draft']), editor)
        self.assertIn(escape(copy['result']), editor)
        for label, detail in copy['facts']:
            self.assertIn(f'<b>{escape(label)}</b> {escape(detail)}', editor)
        self.assertNotIn('digital-проектов', editor)
        self.assertNotIn('a1-test-mark.svg', phone)
        self.assertIn(projector, phone)
        for scene in (phone, lead):
            self.assertIn(escape(self.spec['process']['example_item']), scene)
        self.assertIn('Телефон', phone)
        self.assertIn('<b>1С</b>', lead)
        self.assertNotIn('Аналитика', lead)
        self.assertIn('Аренда проекторов', scan)
        self.assertNotIn('a1-test-lockup', scan)
        self.assertNotIn('hero-development', scan)
        self.assertEqual(story.count('href="#service-stage-5"'), 1)
        self.assertNotIn('<form', story)
        self.assertNotIn('<input', story)
        self.assertIn('<code>noindex</code>', story)
        self.assertIn('name="robots" content="noindex, nofollow"', source)
        for stage in steps:
            self.assertIn('#' + stage['symbol'] + '"', story)
            self.assertIn(escape(stage['alt']), story)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'assets/{ext}/service-scenes.{ext}?'), 1)
        for path, _ in services():
            if path != DEVELOPMENT:
                self.assertNotIn('service-scenes.', read(path))

    def test_stage_examples_support_shorter_process_and_independent_copy(self):
        steps = self.spec['process']['items']
        del steps[4:]
        self.spec['hero']['lead'] = 'A & B'
        steps[2]['scene']['facts'][0][1] = 'Залы A & B'
        source = build_service('group/example/index.html', self.spec)
        self.assertEqual(source.count('>A &amp; B<'), 1)
        self.assertIn('Залы A &amp; B', source)
        self.assertIn('src="../../assets/service-development/projector.webp?v=', source)
        self.assertNotIn('href="#service-stage-5"', source)
        self.assertIn('href="../../assets/blog/covers.svg#cursor"', source)
        for item in steps:
            del item['scene']
        plain = build_service(DEVELOPMENT, self.spec)
        self.assertNotIn('service-scenes.', plain)
        self.assertNotIn('scene-host', plain)
        self.assertEqual(Page(DEVELOPMENT, plain).stage_art, 4)

    def test_header_dropdowns(self):
        expected = [BASE + path for path in (DEVELOPMENT_URL, SEO_URL, ADVERTISING_URL)]
        for path in DESIGNED:
            with self.subTest(path=path):
                source = site_builder['layout'](path, 'header', full_menu=False)
                company = source.split('id="company-menu">', 1)[1].split('</details>', 1)[0]
                self.assertEqual(Page(path, company).links, [
                    BASE + 'about_us/', BASE + REVIEWS_URL, BASE + CAREERS_URL])
                self.assertIn('>Компания</summary>', source)
                compact = source.split('id="services-catalog">', 1)[1].split('</details>', 1)[0]
                self.assertEqual(Page(path, compact).anchors, expected)
                self.assertNotIn('target=', compact)
                self.assertNotIn('catalog-panel', compact)
                self.assertEqual(compact.count('aria-current="page"'), int(path in (DEVELOPMENT, SEO, ADVERTISING)))
                self.assertEqual(Page(path, source).links.count(BASE + PRICES_URL), 1)

                # Полная версия остаётся готова к включению после заполнения подразделов.
                source = site_builder['layout'](path, 'header', full_menu=True)
                catalog = source.split('id="services-catalog">', 1)[1].split('</details>', 1)[0]
                self.assertNotIn('target=', catalog)
                self.assertNotIn(BASE + MARKETING_URL, Page(path, catalog).anchors)
                self.assertEqual(Page(path, catalog).placeholders, 2)
                self.assertEqual(catalog.count('catalog-destination'), 48)
                self.assertEqual(catalog.count('data-catalog-panel=')
                                 + catalog.count('class="catalog-direct ')
                                 + catalog.count('class="catalog-pending"'), 10)
                for label in ('Мобильные приложения', 'Геомаркетинг'):
                    self.assertIn(f'<span class="catalog-pending">{label}</span>', catalog)
                for old in ('data-menu-art', 'catalog-description', 'catalog-order',
                            'Направления', 'catalog-consult', 'Цены'):
                    self.assertNotIn(old, company + catalog)
                self.assertFalse(any(href.startswith(BASE + PRICES_URL)
                                     for href in Page(path, company + catalog).links))
                self.assertEqual(Page(path, source).links.count(BASE + PRICES_URL), 1)

        old = 'prototype/seo/index.html'
        header = prototype.navigation(old, 'header', full_menu=False)
        desktop = header.split('id="services-menu"', 1)[1].split('</div>', 1)[0]
        mobile = header.split('class="mobile-services"', 1)[1].split('</nav>', 1)[0]
        for menu in (desktop, mobile):
            self.assertEqual(Page('prototype/index.html', menu).anchors, expected)
            self.assertNotIn('target=', menu)
        self.assertIn('data-service-tab=', prototype.navigation(old, 'header', full_menu=True))

    def test_service_urls_and_old_bookmarks(self):
        for slug in ('razrabotka-sajtov', 'seo', 'kontekstnaya-reklama', 'complex-marketing'):
            with self.subTest(slug=slug):
                path = slug + '/index.html'
                self.assertIn(path, SERVICES)
                old = 'preview/' + path
                self.assertEqual(Page(old).anchors, [BASE + slug + '/'])
                self.assertIn(f'rel="canonical" href="../../{slug}/"', read(old))
                self.assertIn('assets/js/redirect.js?v=', read(old))
                self.assertIn('noindex, nofollow', read(old))
        offers = read(HOME).split('id="services"', 1)[1].split('</section>', 1)[0]
        self.assertNotIn('target="_blank"', offers)
        self.assertEqual(Page(HOME, offers).anchors, [BASE + path for path in
                         (DEVELOPMENT_URL, SEO_URL, ADVERTISING_URL)])
        self.assertEqual(Page(HOME, offers).placeholders, 1)

    def test_service_placeholders(self):
        ready = [BASE + url for url in (DEVELOPMENT_URL, SEO_URL, ADVERTISING_URL)]
        for path in PAGES:
            source = read(path)
            if path not in DESIGNED and '<!-- prototype:scripts -->' not in source:
                continue  # Старые закладки ведут прямо на сохранённые страницы.
            with self.subTest(path=path):
                self.assertNotIn(BASE + MARKETING_URL, Page(path, source).anchors)
                marker = 'class="footer-services"' if path in DESIGNED else 'aria-label="Услуги в подвале"'
                services_nav = source.split(marker, 1)[1].split('</nav>', 1)[0]
                # В прежней теме ссылки разрешаются относительно <base>.
                nav = Page(path if path in DESIGNED else 'prototype/index.html', services_nav)
                self.assertEqual(nav.anchors, ready)
                self.assertEqual(nav.placeholders, 13 if path in DESIGNED else 7)
        for path in (HOME, CAREERS, PRICES, 'cases/nadja/index.html',
                     blog.article_path('celi-v-analitike'), blog.article_path('istochnik-zayavki')):
            with self.subTest(path=path):
                content = read(path).split('<main', 1)[1].split('</main>', 1)[0]
                self.assertEqual(Page(path, content).placeholders, 1)

    def test_anchor_navigation(self):
        for path in DESIGNED:
            with self.subTest(path=path):
                source = read(path)
                for asset in ('css/base.css', 'js/anchor-scroll.js', 'js/heading-reveal.js'):
                    resource = 'assets/' + asset
                    self.assertEqual(source.count(f'{resource}?v={version(resource)}"'), 1)

    def test_wave_navigation(self):
        phone = data('components/offices')['phone']
        for path in DESIGNED:
            with self.subTest(path=path):
                source = site_builder['layout'](path, 'header')
                actions = source.split('class="mobile-actions">', 1)[1].split('</div>', 1)[0]
                contacts = CONTACTS if path == CONTACTS else CONTACTS_URL
                self.assertEqual(Page(path, actions).links, [BASE + contacts + '#channels', 'tel:' + phone])
                self.assertIn('class="mobile-branch"', source)
                self.assertEqual(source.count('class="menu-wave"'), 1)
                header = Page(path, source)
                self.assertNotRegex(source, r'\s(?:src|href)="[^"]*assets/menu-wave/')
                for filename in ('scene.js', 'cube.webp', 'triangle.webp'):
                    asset = 'assets/menu-wave/' + filename
                    self.assertIn(BASE + asset + '?v=' + version(asset), header.links)
                css = 'assets/css/mobile-menu.css'
                self.assertIn(f'{css}?v={version(css)}" media="(max-width: 759px)"', read(path))

    def test_city_choices(self):
        offices = data('components/offices')['offices']
        for path in DESIGNED:
            with self.subTest(path=path):
                header = site_builder['layout'](path, 'header')
                options = header.split('id="city-menu"', 1)[1].split('</details>', 1)[0]
                self.assertEqual(options.count('data-city='), len(offices))
                self.assertEqual(options.count('loading="lazy"'), len(offices))
                for slug, office in offices.items():
                    city = escape(office['city'])
                    self.assertIn(f'data-city="{city}" value="{slug}"', options)
                    self.assertIn(f'<span>{city}</span>', options)
                    art = f'assets/contacts/city-{slug}.webp'
                    self.assertIn(BASE + art + '?v=' + version(art), Page(path, options).links)

    def test_development_navigation(self):
        for path in (HOME, ABOUT, *dict(services())):
            with self.subTest(path=path):
                page = Page(path)
                target = BASE + DEVELOPMENT_URL
                self.assertGreaterEqual(page.links.count(target), 3 if path == HOME else 2)
        for anchor in ('site-types-title', 'service-stage-5'):
            self.assertIn(BASE + DEVELOPMENT + '#' + anchor, Page(DEVELOPMENT).anchors)
        # Меню старой темы на компьютере и телефоне используют разные ссылки.
        path = 'prototype/seo/index.html'
        href = f'href="../{DEVELOPMENT_URL}"'
        self.assertEqual(prototype.navigation(path, 'header').count(href), 2)
        self.assertEqual(prototype.navigation(path, 'footer').count(href), 1)

    def test_public_contacts(self):
        info = data('components/offices')
        self.assertTrue(info['max'].startswith('https://max.ru/u/'))
        self.assertEqual(info['telegram'], 'https://t.me/EduardButorin')
        phones = {info['phone'], *(o['phone'] for o in info['offices'].values() if 'phone' in o)}
        messengers = re.compile(r'<a\b([^>]*href="https://(?:t\.me|telegram\.me|max\.ru)/[^"]+"[^>]*)>(.*?)</a>', re.S)
        for path in PAGES:
            with self.subTest(path=path):
                html = read(path)
                self.assertNotRegex(html, r'00-00-00|hello@a1-reklama\.ru|Университетская, 25|Республики, 61')
                for phone in re.findall(r'href="tel:([^"]+)"', html):
                    if path in (CONTACTS, 'prototype/kontakty/index.html') and phone in ('+73462758252', '+73462604516'):
                        continue  # Бухгалтерия и реквизиты.
                    self.assertIn(phone, phones)
                for tag, label in messengers.findall(html):
                    href = re.search(r'href="([^"]+)"', tag)[1]
                    channel = 'telegram' if 'Telegram' in re.sub('<[^>]+>', '', label) else 'max'
                    self.assertEqual(href, info[channel])
                    if 'primary' in tag:
                        self.assertEqual(channel, 'max')
                if path in DESIGNED:
                    footer = html.split('<footer ', 1)[1]
                    self.assertIn(f'mailto:{info["email"]}', footer)
                    self.assertIn(f'tel:{info["offices"]["surgut"]["phone"]}', footer)
                    self.assertIn(f'tel:{info["phone"]}', footer)
                    self.assertLess(footer.index(info['max']), footer.index(info['telegram']))

    def test_shared_contact_and_home_clients(self):
        source = read(HOME)
        self.assertIn('class="client-grid clients-marquee__list" aria-label="Клиенты"', source)
        self.assertNotIn('<h3 id="clients-title">', source)
        for page in DESIGNED - {CONTACTS, CAREERS, REVIEWS}:
            with self.subTest(page=page):
                contact = read(page).partition('id="contact"')[2].partition('</section>')[0]
                self.assertEqual(contact.count('<p class="response-time">Обычно отвечаем за 15 минут</p>'), 1)
                self.assertIn('class="contact-portrait"', contact)
                self.assertIn('class="contact-actions"', contact)
                self.assertNotIn('contact-dialogue-01.webp', contact)
                self.assertNotIn('contact-conversation', contact)
                self.assertEqual(contact.count('<a '), 3)
                info = data('components/offices')
                self.assertEqual(re.findall(r'href="([^"]+)"', contact),
                                 [info['max'], info['telegram'], 'tel:' + info['phone']])

    def test_site_icons(self):
        assets = ('assets/favicon.ico', 'assets/favicon.svg', 'assets/apple-touch-icon.png')
        for path in DESIGNED:
            with self.subTest(path=path):
                page = Page(path)
                for asset in assets:
                    self.assertEqual(page.links.count(f'{BASE}{asset}?v={version(asset)}'), 1)
                source = read(path)
                self.assertIn('type="image/svg+xml" sizes="any"', source)
                self.assertEqual(source.count('rel="apple-touch-icon"'), 1)
                script = 'assets/js/favicon-blink.js'
                self.assertEqual(page.links.count(f'{BASE}{script}?v={version(script)}'), 1)

        ico = (ROOT / assets[0]).read_bytes()
        self.assertEqual(ico[:6], bytes((0, 0, 1, 0, 3, 0)))
        for i, size in enumerate((16, 32, 48)):
            entry = 6 + i * 16
            self.assertEqual(ico[entry:entry + 2], bytes((size, size)))
            offset = int.from_bytes(ico[entry + 12:entry + 16], 'little')
            self.assertEqual(ico[offset + 16:offset + 24], size.to_bytes(4, 'big') * 2)
        self.assertEqual((ROOT / assets[2]).read_bytes()[16:24], (180).to_bytes(4, 'big') * 2)

    def test_home_assets(self):
        """Вне общего блока ресурсов у главной нет дополнительных подключений."""
        source = read(HOME)
        resources = Page(HOME, source).resources
        expected = Page(HOME, site_builder['styles_and_scripts'](HOME)).resources
        self.assertEqual(resources, expected)
        self.assertEqual(set(resources.values()), {1})
        self.assertEqual(source.count('as="font"'), 1)
        root = urlsplit(BASE).path + 'assets/'
        for asset in ('css/home.css', 'css/mobile-menu.css', 'css/heading-reveal.css',
                      'js/home.js', 'js/home-process.js', 'js/home-journey.js',
                      'js/heading-reveal.js', 'footer-critter/load.js'):
            self.assertEqual(resources[root + asset], 1, asset)

    def test_responsive_brand(self):
        for path in DESIGNED:
            with self.subTest(path=path):
                header = read(path).split('class="brand-art">', 1)[1].split('</picture>', 1)[0]
                for logo in ('mark', 'lockup'):
                    original = f'assets/a1-test-{logo}.svg'
                    self.assertIn(original, header)
                    for factor in (2, 4):
                        asset = f'assets/a1-{logo}-div{factor}.svg'
                        self.assertEqual(header.count(f'{asset}?v={version(asset)}'), 1)
                        self.assertLess((ROOT / asset).stat().st_size, (ROOT / original).stat().st_size)

    def test_first_screen_posters(self):
        posters = {path: spec['hero']['video']['poster'] for path, spec in SERVICES.items()}
        posters[HOME] = 'assets/home/studio-poster.webp'
        for path, poster in posters.items():
            with self.subTest(path=path):
                source = read(path)
                href = source.split('poster="', 1)[1].split('"', 1)[0]
                self.assertTrue(href.endswith(f'{poster}?v={version(poster)}'))
                self.assertEqual(source.count(f'rel="preload" as="image" href="{href}" fetchpriority="high"'), 1)
                self.assertNotIn('as="video"', source)
                self.assertIn('preload="none"', source.split('<video ', 1)[1].split('>', 1)[0])
        home = read(HOME)
        self.assertLess(home.index('assets/js/home.js?'), home.index('assets/js/case-gallery.js?'))
        self.assertLess(home.index('assets/js/case-gallery.js?'), home.index('assets/js/case-filmstrip.js?'))

    def test_development_media(self):
        source = read(DEVELOPMENT)
        videos = re.findall(r'<video\b[^>]*>', source)
        self.assertEqual(len(videos), 2 + len(case_covers.grid_keys(data('components/case-gallery'))))
        for tag in videos:
            self.assertIn('preload="none"', tag)
            self.assertNotIn('autoplay', tag)
        self.assertIn('loading="lazy"', videos[1])
        for cover in videos[2:]:
            self.assertIn('data-case-video-src=', cover)
            self.assertNotIn(' src=', cover)

        demo = source.split('id="demand-movie"', 1)[1].split('</video>', 1)[0]
        self.assertEqual(re.findall(r'type="video/(\w+)"', demo), ['mp4', 'webm', 'mp4'])
        self.assertIn('kitchen-journey-960.mp4?v=', demo)
        self.assert_fast_start(source, 2 * len(videos))

    def test_advertising_media(self):
        source = read(ADVERTISING)
        hero, *covers = re.findall(r'<video\b[^>]*>', source)
        self.assertEqual(len(covers), len(case_covers.grid_keys(data('components/case-gallery'))))
        for tag in (hero, *covers):
            self.assertIn('preload="none"', tag)
            self.assertNotIn('autoplay', tag)
        self.assertIn('data-wait-for-view', hero)
        for cover in covers:
            self.assertIn('data-case-video-src=', cover)
            self.assertNotIn(' src=', cover)
        self.assert_fast_start(source, 2 * (1 + len(covers)))
        self.assertLess(source.index('assets/js/service-variants.js?'), source.index('assets/js/service.js?'))
        self.assertEqual(source.count('assets/service-advertising/hero.mp4?'), 1)

    def test_responsive_video_variants(self):
        pairs = [('assets/home/studio-1280.mp4', 'assets/home/studio.mp4'),
                 ('assets/home/studio-mobile-640.mp4', 'assets/home/studio-mobile.mp4')]
        for path, spec in services():
            opening = read(path).split('<video ', 1)[1].split('</video>', 1)[0]
            movie = spec['hero']['video']
            self.assertIn('preload="none"', opening)
            self.assertNotIn(' src=', opening.split('>', 1)[0])
            self.assertEqual(re.findall(r'<source [^>]*?src="(?:\.\./)*(assets/[^?]+)', opening),
                             [movie['compact_mp4'], movie['mp4']])
            self.assertIn('<source media=', opening)
            pairs.append((movie['compact_mp4'], movie['mp4']))
        example = data('services/razrabotka-sajtov')['approach']['video']
        pairs.append((example['compact_mp4'], example['webm']))
        for project in case_covers.grid_keys(data('components/case-gallery')):
            prefix = 'assets/case-previews/' + project
            pairs.append((prefix + '-640.mp4', prefix + '.mp4'))
        for compact, full in pairs:
            with self.subTest(compact=compact):
                self.assertLess((ROOT / compact).stat().st_size, (ROOT / full).stat().st_size)

    def test_video_loading_across_pages(self):
        for path in PAGES:
            source = read(path)
            for video in re.findall(r'<video\b[^>]*>', source):
                with self.subTest(path=path):
                    self.assertIn('preload="none"', video)
                    self.assertNotIn('autoplay', video)
                    if 'data-case-video-src=' in video:
                        self.assertNotIn(' src=', video)
            self.assertNotIn('rel="preload" as="video"', source)

    def assert_fast_start(self, source, expected):
        # Для быстрого старта браузеру нужны данные о дорожках до первого кадра.
        movies = set(re.findall(r'(assets/[\w./-]+\.mp4)\?v=', source))
        self.assertEqual(len(movies), expected)
        for movie in sorted(movies):
            with self.subTest(movie=movie), (ROOT / movie).open('rb') as stream:
                while header := stream.read(8):
                    size, kind = int.from_bytes(header[:4], 'big'), header[4:]
                    if kind in (b'moov', b'mdat'):
                        self.assertEqual(kind, b'moov')
                        break
                    self.assertGreaterEqual(size, 8)
                    stream.seek(size - 8, 1)
                else:
                    self.fail('В MP4 нет заголовка дорожек')

    def test_service_player_assets_follow_video_options(self):
        spec = self.spec
        spec['hero']['video']['duration'] = 12
        source = build_service(DEVELOPMENT, spec)
        self.assertIn('class="sc-playback"', source)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'/service-marketing.{ext}?'), 1)
        spec['hero']['video']['controls'] = False
        spec['hero']['compact'] = True
        source = build_service(DEVELOPMENT, spec)
        self.assertNotIn('class="sc-playback"', source)
        self.assertIn('/service-marketing.css?', source)
        self.assertNotIn('/service-marketing.js?', source)

    def test_repeated_assets_ignore_url_versions(self):
        source = '''<link rel="preload" as="style" href="assets/css/home.css">
          <link rel="stylesheet" href="assets/css/home.css?v=1">
          <link rel="StyleSheet" href="./assets/css/home.css?v=2">
          <script src="assets/js/home.js"></script>
          <script src="./assets/js/%68ome.js?v=2"></script>'''
        root = urlsplit(BASE).path + 'assets/'
        self.assertEqual(Page(HOME, source).resources,
                         {root + 'css/home.css': 2, root + 'js/home.js': 2})

    def test_home_system_and_process(self):
        """Кадры пути покупателя и оглавление этапов доступны до запуска сценариев."""
        source = read(HOME)
        page = Page(HOME, source)
        for name in ('monitor', 'notebook'):
            path = f'assets/home/{name}.webp'
            self.assertIn(f'{path}?v={version(path)}', source)
        block = source.split('id="system"', 1)[1].split('</section', 1)[0]
        self.assertEqual(block.count('name="journey"'), 3)
        self.assertNotIn('карты', block.lower())
        for stage in ('promotion', 'site', 'analytics'):
            self.assertIn(f'id="journey-{stage}"', block)
            self.assertIn(f'<label for="journey-{stage}">', block)
            self.assertIn(f'id="{stage}-caption"', block)
        for text in ('консультация онлайн', 'Реклама', 'Получить консультацию', 'Отправить заявку',
                     'Заявка отправлена', 'Яндекс Директ', 'Отправка формы', 'Пример расчёта',
                     'Расходы на рекламу', 'Получено заявок', 'Стоимость заявки'):
            self.assertIn(text, block)
        self.assertEqual(block.count('class="journey-organic"'), 2)
        self.assertIn('Путь заявки</strong>', block)
        self.assertNotIn('Путь заявки', block.split('<figcaption>', 1)[1].split('</figcaption>', 1)[0])
        self.assertNotIn('<form', block)
        amounts = [int(block.split(f'data-{key}>', 1)[1].split('</b>', 1)[0]
                       .replace('&nbsp;', '').replace(' ₽', '')) for key in ('spend', 'leads', 'price')]
        spend, leads, price = amounts
        self.assertEqual((spend, leads), (12000, 8))
        self.assertEqual(price * leads, spend)

        process = source.split('id="process"', 1)[1].split('</section', 1)[0]
        self.assertEqual(process.count('class="process-step"'), 6)
        self.assertEqual(process.count('data-note="'), 6)
        self.assertIn('aria-controls="book-pages"', process)
        self.assertEqual(process.count('href="#book-envelope"'), leads)
        self.assertIn(f'{price:,} ₽ за заявку'.replace(',', ' '), process.replace('\u00a0', ' '))
        for number in range(1, 7):
            anchor = f'process-board-step-{number}'
            self.assertEqual(page.ids[anchor], 1)
            self.assertIn(page.base + '#' + anchor, page.links)
            self.assertIn(f'assets/home/work.svg#step-{number}', process)
            self.assertIn(f'data-note="{number}"', process)

    def test_prices_components_and_assets(self):
        """В прайсе по одному общему блоку и только нужные ресурсы."""
        source = read(PRICES)
        page = Page(PRICES, source)
        normalized = ' '.join(source.split())
        for name in ('header', 'contact', 'footer'):
            with self.subTest(component=name):
                expected = site_builder['layout'](PRICES, name)
                self.assertEqual(normalized.count(' '.join(expected.split())), 1)
        self.assertEqual(source.count('class="price-directory"'), 1)
        self.assertEqual(source.count('class="price-factors"'), 1)
        self.assertEqual(source.count('as="font"'), 1)
        self.assertNotIn('data-motion-tempo', source)
        self.assertNotIn('data-price-section', source)
        resources = (
            'css/base.css', 'css/mobile-menu.css', 'css/contact.css', 'css/prices.css', 'css/cta-motion.css',
            'css/heading-reveal.css', 'js/navigation.js', 'js/anchor-scroll.js', 'js/heading-reveal.js',
            'js/prices.js', 'js/contact-stroke.js', 'js/cta-motion.js', 'js/favicon-blink.js', 'footer-critter/load.js',
        )
        root = urlsplit(BASE).path + 'assets/'
        self.assertCountEqual(page.resources.elements(), [root + asset for asset in resources])

    def test_shared_breadcrumbs(self):
        for path in (PRICES, CONTACTS, CASES, REVIEWS, cases.DEMO_PAGE, *CASE_DETAILS, *dict(services())):
            with self.subTest(path=path):
                source = read(path)
                self.assertEqual(source.count('aria-label="Хлебные крошки"'), 1)
                self.assertEqual(source.count('class="breadcrumb-list"'), 1)

    def test_footer_services_and_contacts(self):
        for path in DESIGNED:
            with self.subTest(path=path):
                footer = read(path).split('<footer ', 1)[1].split('</footer>', 1)[0]
                catalog = footer.split('class="footer-services">', 1)[1].split('</nav>', 1)[0]
                self.assertNotIn('<img', catalog)
                self.assertNotIn('<details', catalog)
                groups = re.findall(r'<h3>(.*?)</h3>\s*<ul>(.*?)</ul>', catalog, re.S)
                expected = (
                    ('Сайты и приложения', 5, [DEVELOPMENT_URL]),
                    ('Маркетинг и реклама', 5, [SEO_URL, ADVERTISING_URL]),
                    ('Аудит и экспертиза', 3, []),
                    ('Интеграции и поддержка', 3, []),
                )
                for (title, items), (label, count, urls) in zip(groups, expected, strict=True):
                    self.assertEqual(title, label)
                    self.assertEqual(items.count('<li>'), count)
                    self.assertEqual(Page(path, items).anchors, [BASE + url for url in urls])
                    self.assertEqual(items.count('<svg '), len(urls))
                self.assertEqual(footer.count('data-office='), 2)
                self.assertIn('data-office-list', footer)
                menu = footer.split('aria-label="Разделы сайта"', 1)[1].split('</nav>', 1)[0]
                self.assertNotIn('<h2', menu)
                self.assertEqual(Page(path, menu).anchors, [BASE + url for url in (
                    'about_us/', CASES_URL, BLOG_URL, REVIEWS_URL, CAREERS_URL, PRICES_URL, CONTACTS_URL)])
                channels = footer.split('class="footer-contact__channels">', 1)[1].split('</div>', 1)[0]
                for key in ('max', 'telegram'):
                    icon = f'assets/contacts/{key}.svg'
                    link = channels.split(f'href="{data("components/offices")[key]}"', 1)[1].split('</a>', 1)[0]
                    self.assertIn(f'{icon}?v={version(icon)}', link)

    def test_shared_footer_scene(self):
        poster = 'assets/footer-critter/still.webp'
        scene = 'assets/footer-critter/scene.js'
        # В заголовке расширенного WebP флаг альфа-канала защищает от возврата заливки.
        header = (ROOT / poster).read_bytes()[:30]
        self.assertEqual(header[8:16], b'WEBPVP8X')
        self.assertTrue(header[20] & 0x10, 'У резервного кадра должна быть прозрачность')
        for path in DESIGNED:
            with self.subTest(path=path):
                source = read(path)
                self.assertEqual(source.count('data-critter-host='), 1)
                self.assertEqual(source.count('data-critter-fallback='), 1)
                self.assertEqual(source.count(f'{poster}?v={version(poster)}'), 1)
                self.assertEqual(source.count(f'{scene}?v={version(scene)}'), 1)
                self.assertNotIn(scene, source.split('</head>', 1)[0])
                self.assertEqual(source.count('assets/footer-critter/load.js?v='), 1)

    def test_prices(self):
        source = read(PRICES)
        page = Page(PRICES, source)
        spec = data('prices')
        sections = spec['sections']
        rows = [[item for group in section.get('groups', [section]) for item in group['items']]
                for section in sections]
        self.assertEqual([len(items) for items in rows], [13, 11, 4, 3, 2, 1, 6, 1, 1])
        self.assertEqual(source.count('class="price-item__price"'), 42)
        self.assertEqual(source.count('class="price-group"'), 8)
        self.assertEqual(source.count('class="price-description"'), 39)
        self.assertEqual(source.count('<summary class="price-line"'), 39)
        self.assertEqual(source.count('class="price-more"'), 4)
        self.assertNotIn('Только цены', source)
        self.assertNotIn('Уточнить стоимость', source)
        self.assertNotIn('Найти услугу', source)
        self.assertNotIn('price-closing', source)
        self.assertNotIn('telegram', spec)
        for section in sections:
            part = source.split(f'id="price-{section["id"]}"', 1)[1].split('</section>', 1)[0]
            links = re.findall(r'<a class="[^"]*price-action[^"]*"[^>]*href="([^"]+)"', part)
            self.assertEqual(links, [data('components/offices')['max']])
        self.assertLess(source.index('id="price-factors-title"'), source.index('id="contact-title"'))
        self.assertIn('data-contact-layout="dialogue"', source)
        self.assertNotIn('Рассчитать стоимость проекта', source)
        self.assertEqual([s['id'] for s in sections[:3]], ['development', 'seo', 'ads'])
        self.assertEqual(sections[-1]['id'], 'complex')
        self.assertEqual(source.count('class="price-section"'), len(sections))
        self.assertIn('href="#price-catalog"', source)
        for section in sections:
            self.assertIn('price-' + section['id'], page.ids)
            self.assertIn(f'href="#price-{section["id"]}"', source)
        for path in (HOME, ABOUT, CASES, PRICES, *dict(services())):
            with self.subTest(path=path):
                self.assertGreaterEqual(Page(path).links.count(BASE + PRICES_URL), 2)
        old_theme = 'prototype/seo/index.html'
        href = f'href="../{PRICES_URL}"'
        self.assertEqual(prototype.navigation(old_theme, 'header').count(href), 2)
        self.assertEqual(prototype.navigation(old_theme, 'footer').count(href), 1)

    def test_advertising(self):
        spec = dict(services())[ADVERTISING]
        page = Page(ADVERTISING)
        source = read(ADVERTISING)
        self.assertEqual(page.hero, {'hero-statement': ('h1', None)})
        self.assertNotIn('Агентство контекстной рекламы', source)
        self.assertEqual(spec['hero']['short_name'], 'Контекстная реклама')
        self.assertEqual(' '.join(spec['hero']['slogan']), 'Контекстная реклама в Яндекс.Директе')
        opening = source.partition('class="service-opening')[2].partition('</section>')[0]
        self.assertIn('muted loop playsinline', opening)
        self.assertNotIn(' controls', opening)
        self.assertNotIn('showreel-control', opening)
        self.assertIn('href="#service-pricing-title"', opening)
        self.assertEqual(page.stage_details, 0)
        self.assertEqual(page.menu[:7], [
            'service-pricing-title', 'ads-evolution-title', 'service-tasks-title', 'service-quality-title',
            'service-landing-title', 'service-assessment-title', 'service-channels-title',
        ])
        self.assertEqual(source.count('data-service-sheets'), 1)
        self.assertEqual(source.count('class="offer-row"'), 4)
        self.assertIn('<ol class="process-rows" role="list">', source)
        self.assertEqual(source.count('class="landing-view '), 4)
        self.assertEqual(source.count('class="sample-before"'), 4)
        self.assertEqual(source.count('class="sample-after"'), 4)
        self.assertNotIn('data-service-map', source)
        self.assertEqual(len(spec['faq']['items']), 9)
        self.assertIn('<dt>Отчёт без воды</dt><dd>Какая реклама дала заявки</dd>', opening)
        for i in range(1, 6):
            self.assertIn('service-stage-' + str(i), page.ids)
        for path in (HOME, ABOUT, PRICES, *dict(services()), 'prototype/seo/index.html'):
            links = Page(path).links
            with self.subTest(path=path):
                self.assertGreaterEqual(links.count(BASE + ADVERTISING_URL), 3 if path == HOME else 2)
        full = site_builder['layout'](HOME, 'header', full_menu=True)
        for anchor in ('audit-direct', 'retargeting', 'reklama-v-rsya', 'tovarnaya-reklama'):
            self.assertIn(BASE + ADVERTISING_URL + '#' + anchor, Page(HOME, full).anchors)
            self.assertIn(anchor, page.ids)
            if anchor == 'audit-direct':
                self.assertNotIn(BASE + PRICES_URL + '#price-audit-direct', page.links)
            else:
                self.assertIn(BASE + PRICES_URL + '#price-' + anchor, page.links)

    def test_advertising_assessment(self):
        section = dict(services())[ADVERTISING]['assessment']
        source = read(ADVERTISING)
        block = source.split('data-source-section="service-assessment-title"', 1)[1].split('</section>', 1)[0]
        visible, checks = block.split('<details class="assessment-inputs" id="service-assessment-checks">')
        self.assertIn('Оценим, стоит ли <em>запускать рекламу</em>', visible.replace('\u00a0', ' '))
        self.assertNotIn('sc-intro-copy', block)
        self.assertIn('Что вы узнаете', visible)
        self.assertIn('данных для прогноза достаточно', visible)
        self.assertIn('href="#contact-title"', visible)
        self.assertIn('Запросить оценку', visible)
        self.assertIn(escape(section['closing'][0]), visible)
        self.assertIn('href="#service-assessment-checks"', source)
        self.assertIn('<summary><span>Что проверим до запуска</span>', checks.replace('\u00a0', ' '))
        for part, key, amount in ((visible, 'outcomes', 4), (checks, 'criteria', 5)):
            self.assertEqual(part.count('<li>'), amount)
            self.assertEqual(len(section[key]['items']), amount)
            for text in section[key]['items']:
                self.assertIn(escape(text), part)

    def test_advertising_pricing(self):
        pricing = dict(services())[ADVERTISING]['pricing']
        block = read(ADVERTISING).split('data-source-section="service-pricing-title"', 1)[1].split('</section>', 1)[0]
        heading, rows = block.split('</header>', 1)
        self.assertIn('id="service-pricing-title">Стоимость контекстной рекламы</h2>', heading)
        self.assertNotIn('<p', heading)
        offers, details = rows.split('<details class="sc-factors">', 1)
        self.assertEqual(re.findall(r'<strong>(.*?)</strong>', offers),
                         ['от 25 000 ₽', 'от 30 000 ₽', 'от 30 000 ₽/мес.', 'от 30 000 ₽'])
        self.assertEqual(re.findall(r'<p>(.*?)</p>', offers),
                         [escape(row['copy']) for row in pricing['items']])
        summary, body = details.split('</summary>', 1)
        self.assertIn('<h3>Из чего складываются расходы на рекламу</h3>', summary)
        self.assertTrue(body.lstrip().startswith('<ul class="sc-checklist">'))
        self.assertEqual(body.count('<li>'), 4)
        self.assertEqual(re.findall(r'<p>(.*?)</p>', body), [escape(pricing['cost']['note'])])
        self.assertIn('href="#contact-title"', body)
        self.assertIn(escape(pricing['action']), body)

    def test_advertising_channels(self):
        source = read(ADVERTISING)
        block = source.split('data-source-section="service-channels-title"', 1)[1].split('</section>', 1)[0]
        items = dict(services())[ADVERTISING]['channels']['items']
        self.assertEqual([item['id'] for item in items], [
            'poiskovaya-reklama', 'reklama-v-rsya', 'retargeting', 'tovarnaya-reklama',
        ])
        self.assertEqual(block.count('data-enlarge'), 4)
        self.assertEqual(block.count('Смотреть в прайсе'), 3)
        self.assertNotIn('sc-intro-copy', block)
        self.assertNotIn('service-note', block)
        for item in items:
            with self.subTest(channel=item['id']):
                row = block.split(f'<details id="{item["id"]}">', 1)[1].split('</details>', 1)[0]
                image = item['example']['image']
                url = f'../{image}?v={version(image)}'
                self.assertIn(escape(item['situation']), row)
                self.assertEqual(re.findall(r'<p>(.*?)</p>', row), [escape(p) for p in item['copy']])
                self.assertIn(f'href="{url}"', row)
                self.assertIn(f'src="{url}"', row)
                self.assertTrue(item['example']['alt'].strip())
                self.assertIn(f'alt="{escape(item["example"]["alt"])}"', row)
                self.assertIn('loading="lazy"', row)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'/evidence-viewer.{ext}?'), 1)
            for other in (DEVELOPMENT, SEO, MARKETING):
                self.assertNotIn(f'/evidence-viewer.{ext}?', read(other))

    def test_advertising_landing(self):
        spec = deepcopy(dict(services())[ADVERTISING])
        source = read(ADVERTISING)
        landing = source.split('data-source-section="service-landing-title"', 1)[1].split('</section>', 1)[0]
        block = spec['landing']
        self.assertIn('<p>' + escape(block['intro'][0]) + '</p>', landing)
        self.assertIn(escape(block['team']), landing)
        self.assertIn(escape(block['note']), landing)
        self.assertNotIn('name="landing-example" open', landing)
        self.assertEqual(landing.count('class="art-zoom"'), 4)
        self.assertEqual(landing.count('class="draw-art '), 8)
        self.assertEqual(landing.count('class="draw-sprite"'), 4)
        self.assertEqual(landing.count('class="draw-field"'), 7)
        self.assertEqual(landing.count('class="draw-handset"'), 2)
        self.assertIn('class="landing-zoom"', landing)
        self.assertIn(block['catalog'], landing)
        self.assertIn(block['image'], landing)
        for item, row in zip(block['items'], landing.split('<details name="landing-example">')[1:], strict=True):
            for key in ('heading', 'before', 'after'):
                self.assertIn(escape(item[key]), row)
            self.assertIn('Условный пример', row)
            self.assertEqual(row.count('class="draw-art draw-' + item['view']), 2)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'/service-landing.{ext}?'), 1)
            for other in (DEVELOPMENT, SEO, MARKETING):
                self.assertNotIn(f'/service-landing.{ext}?', read(other))
        example = landing.split('id="landing-solution-4"', 1)[1].split('</details>', 1)[0]
        before, after = example.split('class="sample-after"')
        self.assertIn('Что показывает аналитика', before)
        self.assertIn('5 полей', before)
        self.assertIn('2 поля', after)
        self.assertEqual(re.findall(r'class="sample-field">([^<]+)', before),
                         ['Имя', 'Телефон', 'Электронная почта', 'Модель ноутбука', 'Описание проблемы'])
        self.assertEqual(re.findall(r'class="sample-field">([^<]+)', after), ['Телефон', 'Модель ноутбука'])
        self.assertIn('Узнать стоимость', after)
        self.assertNotIn('<input', example)
        self.assertNotIn('href="#faq-site-work"', landing)
        self.assertGreater(landing.index('class="service-note"'), landing.rindex('</details>'))
        self.assertIn('id="faq-site-work"', source)

    def test_advertising_process_and_contact(self):
        spec = dict(services())[ADVERTISING]['process']
        source = read(ADVERTISING)
        process = source.split('data-source-section="service-process-title"', 1)[1].split('</section>', 1)[0]
        self.assertEqual(spec['variant'], 'rows')
        self.assertIn('Как запускаем и ведём <em>рекламу</em>', process.replace('\u00a0', ' '))
        self.assertIn('href="#faq-participation"', process)
        self.assertIn('<details id="faq-participation">', source)
        for old in ('<details', 'step-result', 'sc-intro-copy', 'data-service-sheets'):
            self.assertNotIn(old, process)
        rows = re.findall(r'<li class="beat" id="service-stage-(\d+)">(.*?)</li>', process, re.S)
        self.assertEqual(len(rows), 5)
        for i, ((anchor, row), item) in enumerate(zip(rows, spec['items'], strict=True), 1):
            self.assertEqual(anchor, str(i))
            self.assertIn(f'<span aria-hidden="true">{i:02}</span>', row)
            self.assertIn(f'<h3>{escape(item["heading"])}</h3>', row)
            self.assertIn(f'<p>{escape(item["work"])}</p>', row)
        contact = source.split('id="contact-title"', 1)[1].split('</section>', 1)[0]
        self.assertIn('Обсудим рекламу вашего бизнеса?', contact)
        self.assertEqual(re.findall(r'<p class="contact-copy">(.*?)</p>', contact), [
            'Обсудим ваши задачи, оценим возможности рекламы и сориентируем по бюджету.'
        ])
        self.assertIn('aria-label="Обсудить рекламу в MAX"', contact)

    def test_advertising_report(self):
        source = read(ADVERTISING)
        report = source.split('data-source-section="service-reporting-title"', 1)[1].split('</section>', 1)[0]
        visible, extra = report.split('<details', 1)
        visible = visible.replace('\u00a0', ' ')
        self.assertNotIn('sc-intro-copy', visible)
        self.assertIn('Условный пример', visible)
        self.assertIn('aria-controls="report-total">Итоги</button>', visible)
        self.assertIn('aria-controls="report-campaigns">По кампаниям</button>', visible)
        totals, campaigns = visible.split('id="report-campaigns"')
        self.assertIn('id="report-total"', totals)
        self.assertEqual(re.findall(r'<strong>(.*?)</strong>', totals), ['20 000 ₽', '30', '≈ 1 667 ₽'])
        self.assertEqual(totals.count('<i></i>'), 12)
        self.assertEqual(totals.count('<i class="is-other"></i>'), 18)
        self.assertIn('12 целевых', totals)
        self.assertIn('18 нецелевых', totals)
        self.assertEqual(re.findall(r'<td>([^<]+)</td><td>([^<]+)</td>', campaigns), [
            ('10 000 ₽', '10 000 ₽'), ('20', '10'), ('4', '8'), ('16', '2'), ('2 500 ₽', '1 250 ₽')
        ])
        self.assertIn('16 из 18 нецелевых заявок.', visible)
        self.assertIn('План на следующий месяц', visible)
        self.assertIn('Если есть данные о сделках', visible)
        self.assertNotIn('href="#service-quality-title"', visible)
        self.assertEqual(visible.split('class="monthly-findings"')[1].count('<h3>'), 3)
        self.assertEqual(extra.count('class="sc-list"'), 3)
        self.assertEqual(extra.count('<li>'), 12)
        self.assertIn('Доступ к рекламному кабинету остаётся у вас.', extra)

    def test_report_uses_the_quality_example(self):
        spec = deepcopy(dict(services())[ADVERTISING])
        spec['quality']['budget'] = 16000
        updated = build_service(ADVERTISING, spec).split('class="monthly-example"', 1)[1].split('</figure>', 1)[0]
        updated = updated.replace('\u00a0', ' ')
        self.assertIn('<strong>32 000 ₽</strong>', updated)
        self.assertIn('<strong>≈ 2 667 ₽</strong>', updated)
        self.assertIn('<td>4 000 ₽</td><td>2 000 ₽</td>', updated)

        spec['quality']['budget'] = 12000
        a, b = spec['quality']['items']
        a.update(leads=21, qualified=5)
        b.update(leads=14, qualified=10)
        changed = build_service(ADVERTISING, spec).split('class="monthly-example"', 1)[1].split('<details', 1)[0]
        changed = changed.replace('\u00a0', ' ')
        self.assertIn('<strong>1 600 ₽</strong>', changed)
        self.assertIn('<strong>35</strong>', changed)
        self.assertIn('16 из 20 нецелевых заявок.', changed)
        self.assertEqual(changed.count('</i>'), 35)

    def test_advertising_tasks(self):
        spec = deepcopy(dict(services())[ADVERTISING])
        section = spec['tasks']
        source = read(ADVERTISING)
        page = Page(ADVERTISING, source)
        block = source.split('data-source-section="service-tasks-title"', 1)[1].split('</section>', 1)[0]
        self.assertNotIn('sc-intro-copy', block)
        self.assertEqual(section['items'][2]['heading'], 'Много нецелевых обращений')
        self.assertEqual(section['initial'], 1)
        self.assertIn('data-initial-tab="1"', block)
        self.assertEqual(len(section['items']), 6)
        self.assertEqual(block.count('<details name="service-tasks">'), 6)
        self.assertNotIn(' open>', block)
        self.assertEqual(block.count('class="task-part"'), 12)
        self.assertEqual(block.count('<a href="#'), 8)
        for task, row in zip(section['items'], block.split('<details name="service-tasks">')[1:], strict=True):
            summary, answer = row.split('</summary>', 1)
            self.assertIn(escape(task['heading']), summary)
            self.assertIn(task['image'], summary)
            self.assertEqual(len(task['parts']), 2)
            for part in task['parts']:
                self.assertIn(f'<h3>{escape(part["heading"])}</h3><p>{escape(part["copy"])}</p>', answer)
            for link in task['links']:
                target = link['target']
                self.assertIn(f'<a href="#{target}">{escape(link["label"])} ', answer)
                self.assertIn(target, page.ids)
                self.assertIn(BASE + ADVERTISING + '#' + target, page.links)
        section['initial'] = 7
        with self.assertRaisesRegex(ValueError, 'tasks.initial'):
            build_service(ADVERTISING, spec)

    def test_advertising_quality_example(self):
        spec = deepcopy(dict(services())[ADVERTISING])
        section = spec['quality']
        block = read(ADVERTISING).split('data-source-section="service-quality-title"', 1)[1].split('</section>', 1)[0]
        self.assertIn('Оцениваем рекламу по стоимости <em>целевой заявки</em>', block.replace('\u00a0', ' '))
        self.assertLess(block.index('class="quality-intro"'), block.index('<table'))
        self.assertEqual(len(section['intro']), 1)
        self.assertIn('<table class="quality-table">', block)
        self.assertIn('<th scope="col">Кампания А</th><th scope="col">Кампания Б</th>', block)
        table_caption = block.split('<caption>')[1].split('</caption>')[0]
        self.assertIn('Условный пример', table_caption)
        self.assertIn('На каждую кампанию потратили 10 000 ₽.', table_caption.replace('\u00a0', ' '))
        rows = re.findall(r'<tr>(.*?)</tr>', block.split('<tbody>')[1])
        self.assertEqual(len(rows), 4)
        expected = [('20', '10'), ('500 ₽', '1 000 ₽'), ('4 (20%)', '8 (80%)'), ('2 500 ₽', '1 250 ₽')]
        for row, pair in zip(rows, expected, strict=True):
            values = [re.sub(r'<[^>]+>', '', cell).replace('\u00a0', ' ') for cell in re.findall(r'<td>(.*?)</td>', row)]
            self.assertEqual(values, list(pair))
        dots = re.findall(r'<span class="quality-dots" aria-hidden="true">(.*?)</span>', rows[2])
        self.assertEqual([(s.count('</i>'), s.count('is-qualified')) for s in dots], [(20, 4), (10, 8)])
        caption = block.split('<figcaption>')[1].split('</figcaption>')[0]
        a, b = section['items']
        self.assertEqual(re.findall(r'<em>(.*?)</em>', caption.replace('\u00a0', ' ')), ['Вдвое больше целевых заявок'])
        self.assertEqual(b['qualified'], a['qualified'] * 2)
        self.assertEqual(re.sub(r'</?em>', '', caption), escape(section['result']))
        for line in [*section['intro'], section['note']]:
            self.assertIn(f'<p>{escape(line)}</p>', block)
        section['items'][0]['qualified'] = 0
        with self.assertRaisesRegex(ValueError, 'целевых заявок'):
            build_service(ADVERTISING, spec)

    def test_advertising_evolution(self):
        section = dict(services())[ADVERTISING]['evolution']
        block = read(ADVERTISING).split('data-source-section="ads-evolution-title"', 1)[1]
        block = block.split('</section>', 1)[0]
        self.assertNotIn('name="direct-goal"', block)
        self.assertNotIn('мастерск', block)
        self.assertNotIn('direct-transition', block)
        self.assertNotIn('direct-context', block)
        intro, remainder = block.split('<div class="direct-timeline">', 1)
        timeline, method = remainder.split('<div class="direct-method">', 1)
        self.assertRegex(intro, r'</h2>\s*<p class="sc-intro-copy">')
        self.assertIn(f'<p class="sc-intro-copy">{escape(section["intro"])}</p>', intro)
        self.assertEqual(block.count(escape(section['intro'])), 1)
        context = method.split('<div class="direct-actions">', 1)[0]
        self.assertRegex(context, r'</h3>\s*<p class="direct-takeaway">')
        for phrase in section['highlights']:
            self.assertIn(f'<strong>{escape(phrase)}</strong>', context)
        statement = escape(section['takeaway'])
        self.assertIn(statement, context.replace('<strong>', '').replace('</strong>', ''))
        self.assertEqual(block.replace('<strong>', '').replace('</strong>', '').count(statement), 1)
        self.assertEqual(re.findall(r'<h3>(.*?)</h3>', timeline), ['Раньше', 'Сегодня'])
        periods = timeline.split('<div class="direct-period">')[1:]
        for period, part in zip(section['periods'], periods, strict=True):
            self.assertIn(escape(period['copy']), part)
            self.assertIn(period['image'], part)
        self.assertIn(f'<h3>{escape(section["subheading"])}</h3>', method)
        self.assertEqual(method.count('<details name="direct-method">'), 3)
        closing = f'<p class="service-note">{escape(section["closing"])}</p>'
        self.assertEqual(block.count(closing), 1)
        self.assertGreater(block.index(closing), block.rindex('</details>'))
        rows = method.split('<details name="direct-method">')[1:]
        for step, row in zip(section['items'], rows, strict=True):
            summary, body = row.split('</summary>', 1)
            self.assertEqual(re.sub('<[^>]+>', '', summary).strip(), escape(step['heading']))
            self.assertEqual(re.findall(r'<p[^>]*>(.*?)</p>', body.split('</details>', 1)[0]),
                             [escape(step[key]) for key in ('problem', 'copy', 'why')])

    def test_marketing(self):
        spec = deepcopy(dict(services())[MARKETING])
        source = build_service(MARKETING, spec)
        page = Page(MARKETING, source)
        self.assertEqual(page.menu, [
            'service-scenarios-title', 'service-diagnostics-title', 'service-directions-title',
            'service-cases-title', 'service-project-team-title', 'service-process-title',
            'service-report-title', 'service-pricing-title', 'reviews-title', 'service-faq-title',
        ])
        self.assertEqual(page.stage_count, 5)
        self.assertEqual(source.count('data-reading-path'), 2)
        self.assertEqual(source.count('class="sc-branch"'), 3)
        self.assertEqual(source.count('class="sc-pin"'), 8)
        self.assertEqual(source.count('class="sc-connector"'), 8)
        self.assertEqual(source.count('/service-marketing/salon-'), page.stage_count)
        self.assertEqual(source.count('/service-marketing/task-'), 4)
        self.assertIn('type="range" min="0" max="36"', source)
        self.assertNotIn('class="sc-playback"', read(DEVELOPMENT))
        for stage in spec['process']['items']:
            self.assertTrue(stage['example']['alt'])
        self.assertEqual(source.count('id="direction-'), 7)
        self.assertEqual(source.count('<details id="faq-'), 8)
        self.assertEqual(source.count('100 000 ₽'), 2)
        self.assertNotIn('class="offer-price"', source)
        self.assertLess(source.index('class="sc-director"'), source.index('id="reviews-title"'))
        href = f'href="../{MARKETING_URL}"'
        for full_menu in (False, True):
            self.assertNotIn(href, prototype.navigation('prototype/seo/index.html', 'header', full_menu=full_menu))
        self.assertNotIn(href, prototype.navigation('prototype/seo/index.html', 'footer'))
        spec['order'].append('faq')
        with self.assertRaisesRegex(ValueError, 'order'):
            build_service(MARKETING, spec)
        spec['order'].pop()
        spec['process']['items'] = []
        with self.assertRaisesRegex(ValueError, 'process.items'):
            build_service(MARKETING, spec)

    def test_seo_structure_and_copy(self):
        page = Page(SEO)
        source = read(SEO)
        self.assertNotIn('hero-category', page.hero)
        self.assertEqual(page.hero['hero-statement'], ('h1', None))
        self.assertIn('<h1 class="hero-statement" id="service-hero-title">'
                      '<span class="type-line type-line--accent">SEO-продвижение</span> '
                      '<span class="type-line">с фокусом</span> '
                      '<span class="type-line">на заявки</span></h1>', source)
        opening = source.split('<section class="service-opening', 1)[1].split('</section>', 1)[0]
        self.assertIn('muted loop playsinline', opening)
        self.assertNotIn(' controls', opening)
        self.assertNotIn('showreel-control', opening)
        self.assertIn('href="#seo-formats-title"', opening)
        self.assertEqual(page.stage_details, 8)
        self.assertEqual(page.sections[1:4], ['seo-formats-title', 'seo-growth-title', 'seo-assessment-title'])
        self.assertEqual(page.menu[-1], 'service-faq-title')
        self.assertNotIn('seo-pricing-title', page.menu)
        self.assertNotIn('seo-reading-title', page.ids)
        self.assertNotIn('Полезные материалы по SEO-продвижению', source)
        self.assertNotIn('data-search-example', source)
        story = source.split('class="sc-search-story"', 1)[1].split('</section>', 1)[0]
        journey = dict(services())[SEO]['journey']
        self.assertIn('с 12-го места на 1-е', opening)
        self.assertIn('preload="none" data-wait-for-view', opening)
        covers = len(case_covers.grid_keys(data('components/case-gallery')))
        self.assertEqual(source.count('<video '), 1 + covers)
        self.assertEqual(source.count('data-case-video-src='), covers)
        self.assertNotIn('assets/js/service-advertising.js', source)
        self.assertNotIn('assets/css/service-advertising.css', source)
        self.assertIn('угловые кухни на заказ', opening)
        self.assertIn(escape(journey['intro']), story)
        self.assertIn('data-search-flow', story)
        self.assertIn(escape(journey['description']), story)
        intro, figure = story.split('<figure', 1)
        self.assertIn('<details class="sc-seo-tip">', intro)
        self.assertIn('<summary>Как работает SEO?', intro)
        self.assertIn('<strong>SEO — это поисковая оптимизация сайта.</strong>', intro)
        self.assertIn(escape(journey['explanation']['copy']), intro)
        self.assertIn(f'aria-label="{escape(journey["explanation"]["close"])}"', intro)
        self.assertEqual(figure.count('<button'), 2)
        self.assertNotIn('aria-pressed', figure)
        self.assertIn('class="sc-flow__guest"', figure)
        guest = journey['guest']
        self.assertIn(f'{guest}?v={version(guest)}', figure)
        self.assertNotIn('<button', figure.split('<svg', 1)[1])
        self.assertNotIn('Нажмите на карточку', story)
        self.assertNotIn('flow-answer', story)
        self.assertEqual([item['name'] for item in journey['items']], ['Яндекс', 'Google'])
        for item in journey['items']:
            self.assertIn(f'aria-label="{escape(item["label"])}"', story)
            self.assertIn(f'{item["image"]}?v={version(item["image"])}', story)
        self.assertEqual(story.count('data-page='), 3)
        self.assertEqual(story.count('href="#flow-person"'), 4)
        for title in ['Каталог', 'Услуги', 'Цены', 'Ваш сайт']:
            self.assertIn(f'>{title}</text>', story)
        for removed in ('<video', 'search-process', 'кухн', 'типограф', 'data-print-map', 'Повторить', 'Пауза', '<h3'):
            self.assertNotIn(removed, story)
        self.assertEqual(page.menu, [
            'seo-formats-title', 'seo-growth-title', 'seo-assessment-title', 'service-cases-title',
            'service-process-title', 'seo-delivery-title', 'seo-reporting-title',
            'service-project-team-title', 'reviews-title', 'service-faq-title',
        ])
        self.assertIn('>Как работает SEO</a>', source)
        self.assertNotIn('seo-reasons-title', source)
        self.assertNotIn('seo-scenarios-title', source)
        self.assertIn('class="sc-analysis__situations"', source)
        self.assertIn('id="additional-geo"', source)
        self.assertIn('Обсудим продвижение вашего сайта?', source)
        self.assertNotIn('data-enlarge', source)
        self.assertNotIn('name="report-view"', source)
        self.assertIn('data-service-sheets', source)
        self.assertNotIn('class="benefit-proof-year"', source)
        self.assertNotIn('sc-studio', source)
        self.assertNotIn('service-before-morpheus', source)
        self.assertEqual(source.count('assets/js/service-selection.js?v='), 1)
        process = dict(services())[SEO]['process']
        intro = source.split('id="service-process-title"', 1)[1].split('</header>', 1)[0]
        self.assertIsInstance(process['intro'], str)
        self.assertIn(f'<p class="sc-intro-copy">{escape(process["intro"])}</p>', intro)
        self.assertEqual(intro.count('<p'), 1)
        self.assertNotIn('sc-plan-note', intro)
        for n, item in enumerate(process['items'], 1):
            self.assertIn(f'<details id="service-stage-{n}">', source)
            fold = source.split(f'id="service-stage-{n}"', 1)[1].split('</details>', 1)[0]
            self.assertIn(f'>{n:02}.</span>', fold)
            self.assertIn(f'<span class="sc-work-title">{escape(item["heading"])}</span>', fold)
            self.assertNotIn('Результат:', fold)
            self.assertEqual(fold.split('sc-work-body', 1)[1].count('<p>'), 2)
        for item in dict(services())[SEO]['models']['items']:
            card = source.split(f'<li id="model-{item["id"]}"', 1)[1].split('</li>', 1)[0]
            self.assertIn(f'<strong>{item["price"]}</strong>', card)
            self.assertIn(f'<p>{escape(item["copy"])}</p>', card)
            self.assertIn(f'id="rate-{item["id"]}"', card)
            self.assertNotIn('href=', card)
        self.assertEqual(source.count('<details id="faq-'), 11)
        self.assertIn('faq-monthly', page.ids)
        self.assertIn('faq-ongoing', page.ids)
        combined = source.split('<details id="faq-monthly">', 1)[1].split('</details>', 1)[0]
        self.assertIn('<summary id="faq-ongoing">', combined)
        self.assertIn('faq-leads-forecast', page.ids)
        self.assertEqual(source.count('<li id="model-'), 5)
        self.assertEqual(source.count('₽/мес.'), 5)
        self.assertNotIn('Сколько стоит продвижение сайта', source)
        self.assertEqual(source.count('Что влияет на стоимость'), 1)
        self.assertNotIn('hero-development.mp4', source)
        self.assertNotIn('от 3 месяцев', source)

        def block(html, name):
            start = html.index(f'id="{name}"')
            return html[start:html.index('</section>', start)]

        for name in ('cases', 'reviews'):
            self.assertEqual(block(source, name), block(read(DEVELOPMENT), name))

    def test_director_first_in_every_team(self):
        for path in (HOME, ABOUT, CAREERS, *SERVICES):
            with self.subTest(path=path):
                directory = path == ABOUT
                grid = 'about-team__grid' if directory else 'people-grid'
                cards = read(path).split(f'<ul class="{grid}"', 1)[1].split('</ul>', 1)[0]
                director = '<h3>Эдуард Буторин</h3>' if directory else '<strong>Эдуард <b>Буторин</b></strong>'
                self.assertIn(director, cards.split('</li>', 1)[0])
                self.assertEqual(cards.count(director), 1)

    def test_seo_team_and_contact(self):
        spec = dict(services())[SEO]['team']
        source = read(SEO)
        team = source.split('id="team"', 1)[1].split('</section>', 1)[0]
        self.assertIn(escape(spec['intro']), team)
        self.assertNotIn('Специалист по Яндекс Директу', team)
        people = {person['name']: person for person in data('team')['people']}
        cards = team.split('<figure>')[1:]
        for name, card in zip(spec['members'], cards, strict=True):
            first, surname = name.split(' ', 1)
            self.assertIn(f'<strong>{escape(first)} <b>{escape(surname)}</b></strong>', card)
            self.assertIn(f'<span>{escape(people[name]["role"])}</span>', card)
        contact = source.split('id="contact-title"', 1)[1].split('</section>', 1)[0]
        self.assertIn('Обсудим продвижение вашего сайта?', contact)
        self.assertEqual(re.findall(r'<p class="contact-copy">(.*?)</p>', contact), [
            'Расскажите о своём бизнесе или просто пришлите ссылку на сайт. '
            'Оценим перспективы продвижения, предложим подходящий формат работы и сориентируем по стоимости.'
        ])
        self.assertNotIn('Первичная консультация бесплатна', contact)

    def test_service_strips(self):
        strips = [
            (DEVELOPMENT, 'service-platforms', 'Платформы и сервисы', 'service-after-launch-title',
             ['Битрикс24', 'amoCRM', '1С-Битрикс', 'WordPress', 'Joomla!', 'MODX', 'Tilda', 'Laravel']),
            (SEO, 'seo-tools', 'Инструменты SEO', 'seo-delivery-title',
             ['Яндекс Метрика', 'Google Search Console', 'Топвизор', 'Яндекс Вебмастер',
              'Keys.so', 'Screaming Frog', 'Яндекс Вордстат', 'Google Analytics']),
            (ADVERTISING, 'direct-tools', 'Инструменты контекстной рекламы', 'service-reporting-title',
             ['Яндекс Вордстат', 'Keys.so', '', 'Яндекс Метрика', 'Callibri', 'Calltouch', 'Битрикс24', 'amoCRM']),
        ]
        for path, anchor, label, following, names in strips:
            with self.subTest(page=path):
                source = read(path)
                self.assertEqual(source.count('data-platform-strip'), 1)
                start = source.index('data-source-section="service-process-title"')
                end = source.index(f'data-source-section="{following}"')
                strip = source[source.index('</section>', start):end]
                self.assertIn(f'id="{anchor}" data-platform-strip', strip)
                self.assertIn(f'aria-label="{label}"', strip)
                self.assertEqual(re.findall(r'alt="([^"]*)"', strip), names)
                self.assertEqual(strip.count('loading="lazy"'), 8)
                self.assertNotIn('<h2', strip)
                self.assertNotIn(anchor, Page(path).menu)
                if path == DEVELOPMENT:
                    self.assertEqual(strip.count('href="#" aria-disabled="true" tabindex="-1"'), 2)
                    self.assertIn('href="https://www.1c-bitrix.ru/partners/321338.php"', strip)
                else:
                    self.assertNotIn('<a ', strip)
                if path == ADVERTISING:
                    self.assertIn('Яндекс&nbsp;Директ</span>', strip)
                if path == SEO:
                    self.assertEqual(strip.count('src="../assets/service-seo/tools/'), 8)

    def test_strip_rejects_unknown_or_duplicate_brands(self):
        items = self.spec['process']['strip']['items']
        for key in (items[0]['brand'], 'missing-brand'):
            with self.subTest(brand=key), self.assertRaisesRegex(ValueError, 'логотип'):
                items[-1] = {'brand': key}
                build_service(DEVELOPMENT, self.spec)

    def test_seo_assessment(self):
        spec = dict(services())[SEO]['potential']
        block = read(SEO).split('data-source-section="seo-assessment-title"', 1)[1].split('</section>', 1)[0]
        self.assertNotIn('data-analysis-map', block)
        self.assertIn('<h3>Что вы узнаете</h3>', block)
        plan, details = block.split('class="sc-forecast__brief"')
        self.assertIn('href="#contact-title"', plan)
        self.assertIn('Оценить потенциал SEO', plan)
        message, folder = plan.split('class="sc-forecast__folder"', 1)
        paragraphs = re.findall(r'<p\b[^>]*>(.*?)</p>', message, re.S)
        self.assertEqual(len(paragraphs), 1)
        self.assertIn('<strong>до начала продвижения.', paragraphs[0])
        self.assertEqual(re.sub('<[^>]+>', '', paragraphs[0]).strip(), escape(spec['promise']['text']))
        self.assertEqual(folder.count('<li>'), 3)
        for result in spec['results']:
            self.assertIn(escape(result), folder)
        for name, items in [('criteria', spec['items']), ('situations', spec['scenarios'])]:
            fold = details.split(f'<details class="sc-analysis__{name}">', 1)[1].split('</details>', 1)[0]
            self.assertEqual(fold.count('<li>'), len(items))
            for item in items:
                self.assertIn(escape(item), fold)
        self.assertIn('Вы хотите понять, насколько оправданны текущие расходы на SEO.', details)

    def test_seo_implementation(self):
        spec = dict(services())[SEO]['implementation']
        example = spec['example']
        block = read(SEO).split('data-source-section="seo-delivery-title"', 1)[1].split('</section>', 1)[0]
        self.assertIn('<em>Сами внедряем</em> изменения на сайте', block)
        for absent in ('Кожа', 'case-estee', 'Показать ещё раз', '<button', '<input', '<form', '<video',
                       'Создание лендинга', 'demo-progress', 'sc-delivery-intro'):
            self.assertNotIn(absent, block)
        header, demo = block.split('data-delivery-demo', 1)
        self.assertEqual(header.count('<p '), 1)
        self.assertIn(escape(spec['intro']), re.sub('<[^>]+>', '', header))
        self.assertNotIn('<strong>', header)
        demo, footer = demo.split('<p class="sc-delivery-terms">', 1)
        self.assertTrue(footer.startswith(escape(spec['terms']) + '</p>'))
        text = re.sub('<[^>]+>', '', demo)
        self.assertIn('Задачи SEO-специалиста', text)
        self.assertEqual(len(example['tasks']), 4)
        self.assertEqual(demo.count('class="demo-unit '), len(example['tasks']))
        self.assertEqual(demo.count('class="demo-check"'), len(example['tasks']))
        self.assertIn('class="demo-wire"', demo)
        for task in example['tasks']:
            self.assertIn(escape(task), text)
        self.assertIn('Условный пример', text)
        self.assertIn('Имплантация зубов', text)
        self.assertIn(f'role="img" aria-label="{escape(example["label"])}"', demo)
        sprite = example['sprite']
        self.assertEqual(demo.count(f'{sprite}?v={version(sprite)}'), 4)
        for field in ('price', 'includes', 'portfolio', 'question', 'answer', 'phone', 'action'):
            self.assertIn(escape(example[field]), text)
        details = footer.split('<details class="sc-contractor">', 1)[1].split('</details>', 1)[0]
        self.assertEqual(details.count('<p>'), 1)
        self.assertIn(escape(spec['contractor']['question']), details)
        for answer in spec['contractor']['answer']:
            self.assertIn(f'<p>{escape(answer)}</p>', details)

    def test_seo_report(self):
        report = dict(services())[SEO]['results']
        example = report['example']
        block = read(SEO).split('data-source-section="seo-reporting-title"', 1)[1].split('</section>', 1)[0]
        self.assertIn('Вы видите, <em>за что платите</em>', block)
        self.assertEqual(len(report['intro']), 3)
        for paragraph in report['intro']:
            self.assertIn(f'<p>{escape(paragraph)}</p>', block)
        self.assertIn('Пример отчёта', block)
        self.assertIn('<time datetime="2026-07">Июль 2026</time>', block)
        self.assertIn('Стоматология · Имплантация зубов', block)
        self.assertIn('Условные данные', block.split('<table', 1)[0])
        for removed in ('Кожа', 'estee', 'Calltouch', 'Яндекс', 'Посмотреть кейс',
                        'href=', 'evidence-', 'sc-rank', '<details', '<button'):
            self.assertNotIn(removed, block)
        self.assertEqual(re.findall(r'<th scope="col">([^<]+)</th>', block),
                         ['Показатель', 'Июнь', 'Июль', 'Динамика'])
        rows = re.findall(r'<tr>(.*?)</tr>', block.split('<tbody>')[1], re.S)
        self.assertIn('один раз в месяц', block)
        expected = [('Обратились в клинику', '75', '96', '+28%'),
                    ('Посетители из поиска', '2 000', '2 400', '+20%'),
                    ('Запросы в топ-10', '61', '84', '+37,7%')]
        for row, (label, previous, current, growth) in zip(rows, expected, strict=True):
            self.assertIn(f'<th scope="row">{label}</th>', row)
            self.assertEqual(re.findall(r'<span [^>]*>([^<]*)</span>', row), [previous, current])
            self.assertIn(f'<td>{growth}</td>', row)
        self.assertEqual(re.findall(r'<h4>(.*?)</h4>', block),
                         ['Что сделали', 'Что изменилось', 'План на август'])
        self.assertEqual(block.count('<li>'), 5)
        for task in example['work']['items']:
            self.assertIn(f'<span>{escape(task)}</span>', block)
        self.assertIn(escape(example['summary']['copy']), block)
        leads, visitors = example['metrics'][:2]
        self.assertIn(f'на {leads["current"] - leads["previous"]} обращение из поиска больше, чем в июне', block)
        rates = [100 * leads[key] / visitors[key] for key in ('previous', 'current')]
        self.assertEqual(rates, [3.75, 4])
        self.assertIn('выросла с 3,75% до 4%', block)
        self.assertIn(escape(example['plan']['copy']), block)
        self.assertIn('оценим эффективность изменений в форме записи.', block)

    def test_seo_report_calculates_months_and_growth(self):
        spec = deepcopy(dict(services())[SEO])
        example = spec['results']['example']
        example['period'] = '2027-01'
        metric = example['metrics'][0]
        metric.update(previous=80, current=90)
        source = build_service(SEO, spec)
        self.assertIn('<time datetime="2027-01">Январь 2027</time>', source)
        self.assertIn('<th scope="col">Декабрь</th>', source)
        self.assertIn('<span style="--share:0.8889">80</span>', source)
        self.assertIn('<td>+12,5%</td>', source)
        metric['previous'] = 0
        with self.assertRaisesRegex(ValueError, 'значения показателя'):
            build_service(SEO, spec)

    def test_models_include_their_prices(self):
        spec = deepcopy(dict(services())[SEO])
        spec['models']['items'][0].update(title='Марка & проект', price='A < B')
        source = build_service(SEO, spec)
        self.assertEqual(source.count('>Марка &amp; проект</h3>'), 1)
        self.assertEqual(source.count('A &lt; B'), 1)
        spec['models']['items'] = []
        with self.assertRaisesRegex(ValueError, 'models.items'):
            build_service(SEO, spec)

    def test_seo_navigation(self):
        for path in (HOME, ABOUT, PRICES, *dict(services())):
            page = Page(path)
            url = BASE + SEO_URL
            self.assertGreaterEqual(page.links.count(url), 3 if path == HOME else 2)
            full = Page(path, site_builder['layout'](path, 'header', full_menu=True))
            for model in ('positions', 'traffic', 'leads', 'geo'):
                self.assertIn((BASE + SEO if path == SEO else url) + '#model-' + model, full.anchors)
                self.assertIn('model-' + model, Page(SEO).ids)
        old = 'prototype/kontakty/index.html'
        self.assertEqual(prototype.navigation(old, 'header').count(f'href="../{SEO_URL}"'), 2)
        self.assertIn(f'href="../{SEO_URL}"', prototype.navigation(old, 'footer'))

    def test_reviews_page(self):
        source = read(REVIEWS)
        page = Page(REVIEWS, source)
        info, letters = data('reviews'), data('review-letters')
        self.assertIn('<h1>Отзывы</h1>', source)
        self.assertLess(source.index('id="letters-title"'), source.index('id="client-reviews-title"'))
        self.assertEqual(source.split('<main ', 1)[1].split('</main>')[0].count('<h2 '), 2)
        self.assertEqual(source.count('class="letter-open"'), len(letters))
        self.assertEqual(len({item['file'] for item in letters}), 8)
        for letter in letters:
            path = 'prototype/assets/reviews/letters/' + letter['file']
            self.assertEqual(page.links.count(BASE + path), 2)  # ссылка и скан
            for text in [*letter['text'], letter['author'], letter['role']]:
                self.assertIn(escape(text), source)
        self.assertEqual(source.count('data-review-card="'), len(info['reviews']))
        for item in info['reviews']:
            self.assertIn(escape(item.get('full_quote', item['quote'])), source)
            self.assertIn(escape(item['display_date']), source)
            self.assertIn(escape(item['author']), source)
        for key, platform in info['platforms'].items():
            present = any(item['platform'] == key for item in info['reviews'])
            self.assertEqual(f'data-review-filter="{key}"' in source, present)
            if platform['url']:
                self.assertIn(platform['url'], page.links)
        self.assertNotIn('assets/js/galleries.js', source)
        for ext in ('css', 'js'):
            self.assertEqual(source.count(f'assets/{ext}/heading-reveal.{ext}'), 1)

    def test_google_maps_without_score(self):
        info = deepcopy(data('reviews'))
        google = info['platforms']['google']
        google.update(url=None, score=None)
        search = reviews.platform_html(google, '../', search=True)
        link = Page(REVIEWS, search).links[0]
        self.assertEqual(urlsplit(link).path, '/maps/search/')
        address = data('components/offices')['offices']['surgut']['address']
        self.assertIn(address, parse_qs(urlsplit(link).query)['query'][0])
        self.assertNotIn('review-platform-rating', search)
        google['url'] = 'https://example.org/maps/a1/'
        direct = reviews.platform_html(google, '../', search=True)
        self.assertIn(google['url'], direct)
        self.assertNotIn('/maps/search/', direct)
        self.assertNotIn('review-platform-rating', direct)

    def test_reviews_navigation(self):
        for path in DESIGNED:
            with self.subTest(path=path):
                show_more = SERVICES.get(path, {}).get('reviews', {}).get('all_reviews')
                expected = 3 if path in (HOME, ABOUT) or show_more else 2
                self.assertGreaterEqual(Page(path).links.count(BASE + REVIEWS_URL), expected)
        self.assertEqual(read(REVIEWS).count('aria-current="page">Отзывы</a>'), 2)
        self.assertEqual(Page('prototype/seo/index.html').links.count(BASE + REVIEWS_URL), 3)
        old = 'prototype/company/reviews/index.html'
        self.assertIn(BASE + REVIEWS_URL, Page(old).links)
        self.assertIn('assets/js/redirect.js', read(old))

    def test_blog_catalog_and_navigation(self):
        source = read(BLOG)
        posts = data('blog')['articles']
        self.assertEqual(source.count('data-topic="'), 6)
        self.assertNotIn('type="search"', source)
        self.assertNotIn('data-keywords=', source)
        self.assertNotIn('Поиск по блогу', source)
        self.assertEqual(source.count('class="post-card"'), len(posts))
        self.assertGreaterEqual(len(posts), 10)
        self.assertIn('<h1>Блог <span>A1-Интернет Эксперт</span></h1>', source)
        for page in (HOME, ABOUT, PRICES, CAREERS, CASES, CONTACTS, *dict(services()), *blog.pages()):
            with self.subTest(page=page):
                self.assertGreaterEqual(Page(page).links.count(BASE + BLOG_URL), 2)
                self.assertNotIn('prototype/blog/', read(page))
        self.assertEqual(Page('prototype/seo/index.html').links.count(BASE + BLOG_URL), 3)
        for page in (BLOG, blog.article_path('neyroseti-v-seo')):
            legacy = 'prototype/' + page
            self.assertIn(BASE + page.removesuffix('index.html'), Page(legacy).links)
            self.assertIn('assets/js/redirect.js', read(legacy))
        for root in ('', 'prototype/'):
            previous = root + blog.author_path('anna-ivanova')
            self.assertIn(BASE + BLOG_URL, Page(previous).links)
            self.assertIn('assets/js/redirect.js', read(previous))

    def test_about_scenes(self):
        """У панорамы и фотоальбома есть статичные версии, у авторов реальные адреса."""
        source = read(ABOUT)
        page = Page(ABOUT, source)
        expected = Page(ABOUT, site_builder['styles_and_scripts'](ABOUT)).resources
        self.assertEqual(page.resources, expected)
        self.assertEqual(set(page.resources.values()), {1})
        root = urlsplit(BASE).path + 'assets/'
        for file in ('css/about-scenes.css', 'js/about-scenes.js', 'js/galleries.js',
                     'js/heading-reveal.js', 'css/heading-reveal.css'):
            self.assertEqual(page.resources[root + file], 1, file)
        for name in ('northern-lights', 'photographer'):
            asset = f'assets/about-scenes/{name}.webp'
            self.assertEqual(page.links.count(f'{BASE}{asset}?v={version(asset)}'), 1)
        self.assertIn('class="studio-switch"', source)
        self.assertIn('class="instant-camera"', source)
        self.assertNotIn('class="scene-pointer"', source)
        self.assertIn('class="team-mark"', source)
        self.assertEqual(source.count('class="principle-art '), 5)
        self.assertEqual(source.count('class="office-shot"'), 8)
        self.assertEqual(source.count('class="person-articles"'), len(blog.authors()))
        for slug in blog.authors():
            self.assertEqual(page.links.count(BASE + blog.author_path(slug).removesuffix('index.html')), 1)
        articles = data('blog')['articles']
        for slug in ('struktura-sajta', 'poisk-i-rsya', 'celi-v-analitike', 'neyroseti-v-seo'):
            cover = articles[slug]['cover']
            self.assertIn(f'covers.svg#{cover}-motion', source)
            self.assertIn(BASE + blog.article_path(slug).removesuffix('index.html'), page.links)

    def test_blog_authors(self):
        people = {person['name']: person for person in data('team')['people']}
        articles = data('blog')['articles']
        self.assertEqual(set(blog.authors()), {item['author'] for item in articles.values()})
        keys = list(blog.authors())
        self.assertNotIn('blog-author.', read(BLOG))
        for key, name in data('blog')['authors'].items():
            with self.subTest(author=key):
                person = people[name]
                path = blog.author_path(key)
                profile = Page(path)
                html = read(path)
                self.assertIn('<h1>' + escape(name) + '</h1>', html)
                self.assertIn(escape(person['role']), html)
                self.assertIn(escape(person['profile']['description']), html)
                self.assertNotIn('blog-article.css', html)
                self.assertIn('assets/onest/' + person['portrait'], html)
                for ext in ('css', 'js'):
                    self.assertEqual(html.count(f'assets/{ext}/blog-author.{ext}?v='), 1)
                self.assertEqual(html.count('class="portrait-mode"'), 1)
                selection = [slug for slug, item in articles.items() if item['author'] == key]
                self.assertIn(f'class="post-grid" data-count="{len(selection)}"', html)
                self.assertEqual(html.count('class="post-card"'), len(selection))
                nav = html.split('<nav class="author-nav"', 1)[1].split('</nav>', 1)[0]
                self.assertEqual(nav.count('aria-current="page"'), 1)
                self.assertEqual(nav.count('class="author-label"'), len(keys))
                for other in keys:
                    target = BASE + blog.author_path(other).removesuffix('index.html')
                    self.assertEqual(target in profile.links, key != other)
                index = keys.index(key)
                for other in (keys[index - 1], keys[(index + 1) % len(keys)]):
                    href = blog.url(path, blog.author_path(other))
                    self.assertIn(f'class="author-step" href="{href}"', nav)
                for slug, item in articles.items():
                    address = BASE + blog.article_path(slug).removesuffix('index.html')
                    self.assertEqual(address in profile.links, item['author'] == key)

    def test_blog_articles(self):
        listing = Page(BLOG)
        for slug, item in data('blog')['articles'].items():
            with self.subTest(slug=slug):
                path = blog.article_path(slug)
                address = BASE + path.removesuffix('index.html')
                self.assertIn(address, listing.links)
                author = blog.authors()[item['author']]
                profile = BASE + blog.author_path(item['author']).removesuffix('index.html')
                self.assertIn(profile, listing.links)
                self.assertGreaterEqual(Page(path).links.count(profile), 3)
                html = read(path)
                self.assertGreaterEqual(html.count(escape(author['name'])), 2)
                self.assertEqual(html.count('assets/onest/' + author['portrait']), 2)
                self.assertNotIn('Анна Иванова', html)
                self.assertIn('<h1>' + escape(item['title']) + '</h1>', html.replace('\u00a0', ' '))
                self.assertNotIn('blog-author.', html)
                self.assertEqual(html.count('class="post-card"'), 3)
                chapters = html.count('class="chapter"')
                self.assertGreater(chapters, 0)
                self.assertNotIn('href="#contents"', html)
                self.assertNotIn('К содержанию', html)
                self.assertEqual(chapters, html.split('class="post-contents"')[1].split('</details>')[0].count('<li>'))
                for ext, asset in (('css', 'heading-reveal'), ('js', 'heading-reveal'),
                                   ('js', 'blog'), ('css', 'blog'), ('css', 'blog-article')):
                    self.assertEqual(html.count(f'assets/{ext}/{asset}.{ext}?v='), 1)
                for related in item['related']:
                    self.assertIn(f'href="../../blog/{related}/"', html)
        main = read(blog.article_path('neyroseti-v-seo'))
        self.assertEqual(main.count('class="chapter"'), 6)
        self.assertIn('id="publication"', main)
        self.assertIn('<table class="article-table">', main)
        self.assertIn('data-checklist', main)

    def test_contacts(self):
        info = data('components/offices')
        source = read(CONTACTS)
        page = Page(CONTACTS, source)
        self.assertIn('channels', page.ids)
        self.assertIn('requisites', page.ids)
        self.assertIn('all-requisites', page.ids)
        self.assertNotIn('aria-controls="all-requisites"', source)
        self.assertNotIn('requisites-toggle', source)
        self.assertEqual(source.count('<table '), 1)
        self.assertEqual(source.count('<tbody>'), 4)
        self.assertIn('>hr@a1-reklama.ru<', source)
        self.assertGreaterEqual(page.links.count(BASE + CAREERS_URL), 3)
        self.assertIn('data-copy-all', source)
        for unused in ('<video', 'two-cities', 'contact-stroke.js', 'css/contact.css',
                       'id="contact"', 'class="contacts-requests"', 'Открыть в Яндекс Картах',
                       'assets/contacts/office-'):
            self.assertNotIn(unused, source)
        for asset in ('css/heading-reveal.css', 'js/heading-reveal.js',
                      'contacts/butorin.webp', 'js/contacts.js'):
            self.assertEqual(source.count('assets/' + asset + '?v='), 1)
        self.assertIn('assets/onest/butorin.jpg', source)
        self.assertIn('Руководитель A1-Интернет Эксперт', source.replace('<br>', ''))
        self.assertEqual(source.count('scope="rowgroup"'), 4)
        self.assertEqual(source.count('scope="row"'), 25)
        self.assertIn('>Адрес регистрации</th>', source)
        self.assertNotIn('КПП', source.split('<section id="all-requisites"')[0])
        for href in ('tel:' + info['phone'], 'mailto:' + info['email'], info['telegram'], info['max']):
            self.assertIn(href, page.links)
        actions = source.split('class="channel-actions"', 1)[1].split('</div>', 1)[0]
        for asset in ('assets/contacts/telegram.svg', 'assets/contacts/max.svg'):
            self.assertEqual(actions.count(f'{asset}?v={version(asset)}'), 1)
        self.assertEqual(re.findall(r'href="([^"]+)"', actions), [info['max'], info['telegram'], 'tel:' + info['phone']])
        quick = source.split('class="contacts-quick"', 1)[1].split('</div>', 1)[0]
        self.assertIn(f'href="{info["max"]}"', quick)
        self.assertNotIn(info['telegram'], quick)
        self.assertIn('mailto:hr@a1-reklama.ru?subject=', source)
        billing = source.split('id="documents-title"', 1)[1].split('</section>', 1)[0]
        self.assertLess(billing.index('href="tel:'), billing.index('href="mailto:'))
        self.assertIn('доб. 5', billing)
        self.assertIn('mailto:iavdonenkova@a1-reklama.ru?subject=', billing)
        for slug, office in info['offices'].items():
            self.assertIn(slug, page.ids)
            self.assertIn('map-' + slug, page.ids)
            self.assertIn('tel:' + office.get('phone', info['phone']), page.links)
            block = source.split(f'id="map-{slug}"', 1)[1].split('</figure>', 1)[0]
            self.assertIn('loading="lazy"', block)
            self.assertNotIn('<a ', block)
            address = office['address'].replace('улица ', 'ул. ', 1)
            if office.get('details'):
                address += ', ' + office['details']
            card = source.split(f'id="{slug}"', 1)[1].split('</article>', 1)[0]
            self.assertIn(f'data-value="{escape(address)}"', card)
            self.assertIn(f'>{escape(address)}</span>', card.replace('&#10;', ' '))
            self.assertIn(f'src="../assets/contacts/city-{slug}.webp?v=', card)
            self.assertEqual(card.count('<img '), 1)
            self.assertIn('alt=""', card)
            self.assertIn('loading="lazy"', card)
            self.assertIn(f'title="2ГИС — {office["city"]}, {escape(address)}"', block)
            self.assertNotIn(escape(address), block.split('</iframe>', 1)[1])
            self.assertIn('Коснитесь карты для управления', block)
            self.assertIn('https://platform.2gis.ru/api/map-constructor/widget?data=', block)
            encoded = block.split('widget?data=', 1)[1].split('"', 1)[0]
            config = json.loads(zlib.decompress(urlsafe_b64decode(encoded + '===')))
            lon, lat = map(float, office['point'].split(','))
            self.assertEqual(config['mapPosition'], {'lat': lat, 'lon': lon, 'zoom': 16})
            self.assertFalse(config['scrollWheelZoom'])
            marker, = config['orderedGeometries']
            self.assertEqual(marker['geometry'], {'type': 'Point', 'coordinates': [lon, lat]})
            self.assertEqual(b64decode(marker['properties']['title']), b'A1')
            popup = b64decode(marker['properties']['description']).decode()
            self.assertIn(office['city'], popup)
            self.assertIn(address, popup)
        self.assertEqual(source.count('<iframe '), len(info['offices']))
        self.assertEqual(source.count('class="office-select"'), len(info['offices']))
        for path in (HOME, ABOUT, PRICES, *dict(services()), 'prototype/seo/index.html'):
            with self.subTest(path=path):
                links = Page(path).links
                self.assertGreaterEqual(links.count(BASE + CONTACTS_URL), 2)
                self.assertIn(BASE + CONTACTS_URL + '#channels', links)
                for slug in info['offices']:
                    self.assertIn(BASE + CONTACTS_URL + '#map-' + slug, links)

    def test_service_case_grid_matches_home(self):
        gallery = data('components/case-gallery')
        keys = case_covers.grid_keys(gallery)
        self.assertEqual(keys, ['apparelboats', 'kozha', 'helix', 'market', 'ski', 'nadja'])
        self.assertEqual(gallery['filmstrip'], keys[:5])
        home = case_gallery.section(HOME)
        self.assertNotIn('nadja', home)
        credits = re.findall(r'<h3>(.*?)</h3><div class="outcome[^"]*">(.*?)</div>', home)
        self.assertEqual(len(credits), len(gallery['filmstrip']))
        nadja = next(p for p in data('components/cases')['projects'] if p['id'] == 'nadja')
        credits.append((escape(nadja['title']), case_covers.metric(nadja)))
        for path in SERVICES:
            with self.subTest(path=path):
                block = read(path).split('id="cases"', 1)[1].split('</section>', 1)[0]
                self.assertEqual(re.findall(r'data-key="([^"]+)"', block), keys)
                self.assertEqual(block.count('class="project-case"'), len(keys))
                self.assertEqual(block.count(' data-initial'), 1)
                self.assertIn(f'data-key="{gallery["initial"]}" data-initial', block)
                self.assertNotIn('assets/project-led/', block)
                self.assertNotIn('case-gallery', block)
                self.assertEqual(block.count('muted playsinline preload="none"'), len(keys))
                self.assertNotRegex(block, r'<video[^>]*\s(?:src=|autoplay)')
                self.assertEqual(block.count('data-case-small-src='), len(keys))
                self.assert_fast_start(block, 2 * len(keys))
                for key, (title, result) in zip(keys, credits):
                    card = block.split(f'data-key="{key}"', 1)[1].split('</a>', 1)[0]
                    self.assertIn(f'<h3>{title}</h3>', card)
                    self.assertIn(f'<div class="case-result">{result}</div>', card)
                    self.assertIn('loading="lazy"', card)
                    self.assertIn('sizes="auto,', card)
                    for suffix in ('.mp4', '-640.mp4', '.webp', '-480.webp', '-800.webp'):
                        asset = f'assets/case-previews/{key}{suffix}'
                        self.assertIn(f'{asset}?v={version(asset)}', card)
                    for tag in ('<button', '<a ', '<h2'):
                        self.assertNotIn(tag, card)

    def test_shared_cases(self):
        collection = data('components/cases')
        projects = list(cases.catalog_projects())
        catalog = read(CASES)
        self.assertEqual(catalog.count('class="work"'), len(projects))
        self.assertEqual(catalog.count('<a class="work"'), len(projects))
        self.assertNotIn('work-permalink', catalog)
        self.assertNotIn('clipboard', read('assets/js/cases.js'))
        expected_filters = {'all', *(k for _, p, _ in projects for k in p['categories'])}
        self.assertEqual(set(re.findall(r'data-filter="(.*?)"', catalog)), expected_filters)
        for record in collection['projects']:
            if record.get('archived'):
                self.assertNotIn(f'id="{record["id"]}"', catalog)
        self.assertEqual(catalog.count('href="../cases/" aria-current="page"'), 2)
        self.assertIn('class="cases-pages" aria-label="Страницы кейсов" hidden', catalog)
        self.assertIn('class="hunt-trigger" type="button" hidden', catalog)
        self.assertIn('aria-controls="case-hunt"', catalog)
        self.assertEqual(catalog.count('id="case-hunt"'), 1)
        self.assertIn('aria-label="Сыграть в «Поймай кнопку»"', catalog)
        game = catalog.split('<dialog id="case-hunt"', 1)[1].split('</dialog>', 1)[0]
        self.assertIn('class="hunt-board"', game)
        self.assertIn('class="hunt-runner" type="button"', game)
        self.assertIn('>Оставить заявку</button>', game)
        self.assertNotIn('<form', game)
        self.assertIn('Кажется, мы потеряли клиента', game)
        self.assertIn('Хорошо, что это всего лишь игра. Проверьте, насколько легко оставить заявку на вашем сайте.', game)
        self.assertIn('Получить бесплатный аудит', game)
        self.assertNotIn('hunt-tidy', game)
        self.assertNotIn('hunt-ready', game)
        audit_link, = Page(CASES, game).links
        self.assertEqual(audit_link, data('components/offices')['max'])
        pitch = read(cases.DEMO_PAGE).split('class="case-conversion"', 1)[1].split('</div>', 1)[0]
        self.assertIn('Обсудить в MAX', pitch)
        self.assertIn(f'href="{audit_link}"', pitch)
        self.assertNotIn('<img', game)
        self.assertNotIn('<video', game)
        self.assertNotIn('Чей результат?', catalog)
        for path in (CASES, *dict(services())):
            with self.subTest(path=path):
                source = read(path)
                block = source.split('id="cases"', 1)[1].split('</section>', 1)[0]
                self.assertIn('assets/css/project-cover.css?', source)
                self.assertIn('assets/js/home-cases.js?', source)
                self.assertEqual('assets/css/case-catalog.css?' in source, path == CASES)
                self.assertNotIn('assets/css/case-detail.css?', source)
                self.assertEqual('assets/js/case-hunt.js?' in source, path == CASES)
                self.assertEqual('assets/css/case-hunt.css?' in source, path == CASES)
                self.assertEqual('assets/css/showcase.css?' in source, path != CASES)
                self.assertNotIn('showreel-control', block)
                self.assertNotIn('case-film-controls', block)
                self.assertIn('muted playsinline preload="none"', block)
                self.assertEqual(block.count('class="case-more"'), int(path != CASES))
                self.assertEqual(source.count('assets/css/case-grid.css?'), 1)
                expected_count = len(projects) if path == CASES else len(case_covers.grid_keys(data('components/case-gallery')))
                self.assertEqual(block.count('class="case-result"'), expected_count)
                if collection.get('demo'):
                    self.assertEqual(Page(path, block).anchors.count(BASE + cases.DEMO_URL), expected_count)
                    self.assertNotRegex(block, r'<a class="(?:work|project-case)"[^>]*target=')
                if path != CASES:
                    self.assertIn('>Наши кейсы</h2>', block)
                    self.assertNotIn('class="case-description"', block)
                    self.assertEqual('showreel-control' in source, SERVICES[path]['hero']['video'].get('controls', True))
                    continue
                self.assertEqual(re.findall(r'<a class="work" id="(.*?)"', block), [k for k, _, _ in projects])
                self.assertEqual(block.count('data-case-video-src='),
                                 sum(featured or 'video' in p for _, p, featured in projects))
                for key, item, featured in projects:
                    card = block.split(f'<a class="work" id="{key}"', 1)[1].split('</a>', 1)[0]
                    self.assertNotIn('<a ', card)
                    self.assertNotIn('<button', card)
                    self.assertIn('class="project-case work-media"', card)
                    self.assertIn(escape(item['title']), card)
                    self.assertIn(case_covers.metric(item), card)
                    self.assertIn(f'data-categories="{" ".join(item["categories"])}"', card)
                    if featured:
                        self.assertIn(f'assets/case-previews/{key}.mp4?v=', card)
                        self.assertIn(f'assets/case-previews/{key}.webp?v=', card)
                        self.assertNotIn('assets/project-led/', card)
                        self.assertNotRegex(card, r'<video[^>]*\s(?:src=|autoplay)')
                    if 'description' in item:
                        self.assertNotIn(escape(item['description']), card)
        for path in DESIGNED:
            for component in ('header', 'footer'):
                with self.subTest(path=path, component=component):
                    source = site_builder['layout'](path, component)
                    self.assertEqual(Page(path, source).links.count(BASE + CASES_URL), 1)
        href = f'href="../{CASES_URL}"'
        for component, count in (('header', 2), ('footer', 1)):
            self.assertEqual(prototype.navigation('prototype/seo/index.html', component).count(href), count)

    def test_responsive_case_covers(self):
        for project in data('components/cases')['projects']:
            if 'video' in project or 'cover' in project:
                continue
            file = 'assets/project-led/case-' + project['id'] + '-inset'
            small = file + '-270.webp'
            if not (ROOT / small).is_file():
                continue
            self.assertLess((ROOT / small).stat().st_size, (ROOT / (file + '.webp')).stat().st_size)
            for path in (CASES, *SERVICES):
                with self.subTest(path=path, project=project['id']):
                    markup = cases.media(project, path)
                    self.assertIn(f'{small}?v={version(small)} 270w', markup)
                    self.assertIn(f'{file}.webp 1080w', markup)
                    self.assertIn('loading="lazy"', markup)
            full = cases.media(project, cases.detail_url(project) + 'index.html')
            self.assertIn('fetchpriority="high"', full)
            self.assertNotIn(small, full)

    def test_case_details(self):
        projects = data('components/cases')['projects']
        self.assertEqual(CASE_DETAILS, {
            f'cases/{item["id"]}/index.html' for item in projects if not item.get('url')
        })
        for index, project in enumerate(projects):
            if project.get('url'):
                continue
            path = f'cases/{project["id"]}/index.html'
            following = projects[(index + 1) % len(projects)]
            with self.subTest(path=path):
                source = read(path)
                page = Page(path, source)
                self.assertIn(f'<h1 id="project-title">{escape(project["title"])}</h1>', source)
                for key in ('description', 'result', 'caption'):
                    self.assertIn(escape(project[key]), source)
                fragment = '' if project.get('archived') else '#' + project['id']
                self.assertIn(BASE + CASES_URL + fragment, page.links)
                if len(projects) > 1:
                    target = BASE + cases.DEMO_URL if data('components/cases').get('demo') else (
                        following.get('url') or BASE + CASES_URL + following['id'] + '/')
                    self.assertIn(target, page.links)
                self.assertNotIn('assets/js/cases.js?', source)
                self.assertIn('assets/css/project-cover.css?', source)
                self.assertNotIn('assets/css/showcase.css?', source)
                self.assertNotIn('assets/css/case-catalog.css?', source)
                self.assertIn('assets/css/case-detail.css?', source)
                self.assertEqual(source.count('class="case-result"'), 1)
                self.assertNotIn('assets/js/case-hunt.js?', source)
                self.assertNotIn('assets/css/case-hunt.css?', source)
                self.assertEqual('assets/js/home-cases.js?' in source, 'video' in project)

    def test_case_demo(self):
        source = read(cases.DEMO_PAGE)
        page = Page(cases.DEMO_PAGE, source)
        self.assertEqual(page.headings, 1)
        self.assertNotIn('class="case-next"', source)
        self.assertNotIn(BASE + cases.DEMO_URL, page.links)
        self.assertIn('<a class="case-back" href="../../cases/">', source)
        self.assertIn('name="robots" content="noindex, nofollow"', source)
        self.assertIn('<title>Загородный отель «12 у озера» — пример кейса', source)
        self.assertEqual(source.count('data-scene="'), 4)
        self.assertEqual(source.count('class="case-chapter"'), 10)
        self.assertEqual(source.count('data-enlarge'), 6)
        self.assertEqual(source.count('class="case-pair"'), 3)
        self.assertIn('data-counts="24 76"', source)
        self.assertIn('data-counts="72 48"', source)
        self.assertIn('id="budget"', source)
        self.assertIn('id="bill"', source)
        for module in ('case-lake', 'case-story', 'evidence-viewer', 'heading-reveal'):
            self.assertEqual(source.count(f'assets/js/{module}.js?'), 1)
            self.assertEqual(source.count(f'assets/css/{module}.css?'), 1)

    def test_switch_case_destinations(self):
        collection = data('components/cases')
        gallery = data('components/case-gallery')
        catalog = {row['id']: row for row in collection['projects']}
        for demo in (True, False):
            with patch.dict(collection, demo=demo):
                expected = []
                for slug in case_covers.grid_keys(gallery):
                    if demo:
                        expected.append(BASE + cases.DEMO_URL)
                    elif slug in catalog:
                        expected.append(catalog[slug].get('url') or BASE + CASES_URL + slug + '/')
                    else:
                        expected.append(BASE + CASES_URL)
                subset = expected[:len(gallery['filmstrip'])]
                self.assertEqual(Page(HOME, case_gallery.section(HOME)).anchors,
                                 [BASE + CASES_URL, *subset, *subset])
                for path in SERVICES:
                    self.assertEqual(Page(path, case_gallery.grid(path)).anchors, expected)
                cards = cases.catalog_cards(list(cases.catalog_projects()))
                self.assertEqual(Page(CASES, cards).anchors[:len(expected)], expected)
                if demo:
                    self.assertNotIn('target="_blank"', cards)
                else:
                    self.assertNotIn('записей на анализы через сайт', cards)
                    self.assertIn('Сургут и Тюмень', cards)

    def test_cases_catalog_growth(self):
        collection = deepcopy(data('components/cases'))
        projects = collection['projects']
        sample = next(p for p in projects if p['id'] == 'apparelboats')
        featured = case_gallery.grid(DEVELOPMENT)
        with patch.dict(data('components/cases'), collection):
            size = len(list(cases.catalog_projects()))
            self.assertEqual(size, 6)
            for count in (7, 8, 10, 11, 21):
                with self.subTest(count=count):
                    while size < count:
                        size += 1
                        projects.append(dict(sample, id=f'test-{size}',
                                             cover='assets/project-led/case-estee-poster.webp'))
                    cards = cases.catalog_cards(list(cases.catalog_projects()))
                    self.assertEqual(cards.count('<a class="work"'), count)
                    self.assertEqual(cards.count(' data-initial '), 1)
                    if collection.get('demo'):
                        self.assertEqual(Page(CASES, cards).anchors, [BASE + cases.DEMO_URL] * count)
                    else:
                        self.assertIn(f'href="../cases/test-{count}/"', cards)
                    self.assertNotRegex(cards, r'<a class="work"[^>]*\bhidden\b')
                    self.assertEqual(cards.count('src="../assets/project-led/case-estee-poster.webp"'), count - 6)
                    self.assertEqual(case_gallery.grid(DEVELOPMENT), featured)
                    self.assertNotIn('test-7', case_gallery.grid(DEVELOPMENT))

    def test_careers(self):
        source = read(CAREERS)
        page = Page(CAREERS, source)
        self.assertEqual(page.headings, 1)
        self.assertIn('<h1 id="careers-title">', source)
        self.assertIn('mailto:hr@a1-reklama.ru', page.links)
        self.assertIn('vacancies', page.ids)
        self.assertIn('application', page.ids)
        self.assertIn('action="mailto:hr@a1-reklama.ru"', source)
        self.assertNotIn('type="file"', source)
        self.assertRegex(source, r'<label>Электронная почта\s*<input type="email" name="email" autocomplete="email">')
        for field in ('name', 'contact'):
            self.assertRegex(source, rf'<input [^>]*name="{field}"[^>]*\brequired\b')
        self.assertEqual(source.count('href="./" aria-current="page">Вакансии'), 2)
        traits = source.split('id="fit-intro"', 1)[1].split('</ul>', 1)[0]
        self.assertEqual(traits.count('<li>'), 9)
        self.assertNotIn('<input', traits)
        projects = source.split('class="project-stream"', 1)[1].split('</section>', 1)[0]
        self.assertEqual(projects.count('class="project-icon"'), 4)
        self.assertNotIn('<img', projects)
        self.assertEqual(source.count('class="career-eyes"'), 2)
        self.assertEqual(source.count('<details class="vacancy"'), 3)
        for job in data('careers'):
            anchor = 'job-' + job['id']
            self.assertIn(anchor, page.ids)
            card = source.split(f'id="{anchor}"', 1)[1].split('</details>', 1)[0]
            self.assertIn(f'data-application-role="{escape(job["title"])}"', card)
            self.assertEqual(card.count(escape(job['salary'])), 2)
            self.assertIn(escape(job['format']), card)
            for field in ('intro', 'tasks', 'requirements', 'conditions'):
                for line in job[field]:
                    self.assertIn(escape(line), card)
        team = source.split('id="team"', 1)[1].split('</section>', 1)[0]
        portraits = [p for p in data('team')['people'] if p.get('portrait')]
        portraits.sort(key=lambda p: p['profile']['order'])
        cards = team.split('<figure>')[1:]
        self.assertTrue(portraits)
        self.assertEqual(len(cards), len(portraits))
        self.assertNotIn('person-placeholder', team)
        for person, card in zip(portraits, cards):
            with self.subTest(employee=person['name']):
                self.assertIn(f'assets/onest/{person["portrait"]}" alt="{escape(person["name"])}"', card)
                self.assertIn(f'<span>{escape(person["role"])}</span>', card)
                self.assertIn(f'<p>{escape(person["profile"]["description"])}</p>', card)
        for name in ('careers', 'heading-reveal'):
            for ext in ('css', 'js'):
                self.assertEqual(source.count(f'assets/{ext}/{name}.{ext}?v='), 1)
        for path in (HOME, ABOUT, CASES, PRICES, CONTACTS, *dict(services()), BLOG, 'prototype/seo/index.html'):
            with self.subTest(path=path):
                self.assertGreaterEqual(Page(path).links.count(BASE + CAREERS_URL), 2)
        old = Page('prototype/company/careers/index.html')
        self.assertIn(BASE + CAREERS_URL, old.links)

    def test_invalid_data(self):
        self.spec['process']['items'] = []
        with self.assertRaisesRegex(ValueError, 'process.items'):
            build_service(DEVELOPMENT, self.spec)
        with self.assertRaises(ValueError):
            unique_keys([('title', 'A'), ('title', 'B')])


if __name__ == '__main__':
    main()
