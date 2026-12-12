"""Проверки шаблона без создания тестовых страниц на диске."""
from copy import deepcopy
from runpy import run_path
from unittest import TestCase, main

from assembly import DEVELOPMENT, ROOT, read, services, unique_keys
from check_site import Page
from service import SECTIONS

# site — также имя встроенного модуля Python.
build_service = run_path(str(ROOT / 'tools/site.py'))['build_service']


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
                self.assertEqual(page.hero['hero-category'], ('h1', None))
                self.assertEqual(page.hero['hero-statement'], ('p', None))
                self.assertEqual(page.menu, [anchor for key, anchor, *_ in SECTIONS if key in spec])
                self.assertEqual(page.sections, ['service-hero-title', *page.menu, 'contact-title'])
                self.assertEqual(page.controls - page.ids.keys(), set())
                self.assertEqual(page.stage_count, len(spec['process']['items']))
                self.assertEqual(page.stage_art, page.stage_count)
                self.assertEqual(max(page.resources.values()), 1)
                self.assertEqual(max(page.ids.values()), 1)
                for asset in ('css/service.css', 'js/service.js', 'js/galleries.js', 'js/heading-reveal.js'):
                    self.assertEqual(source.count(f'assets/{asset}?v='), 1)

    def test_another_service_at_a_different_depth(self):
        path = 'preview/group/example/index.html'
        spec = self.spec
        spec['hero']['heading'] = 'A & B'
        spec['hero']['slogan'] = ['Первая строка', 'Вторая строка']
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
        self.assertIn('A &lt; B', source)
        self.assertIn('src="../../../assets/js/service.js?v=', source)
        self.assertIn('href="../../../prototype/razrabotka-sajtov/"', source)
        self.assertIn('ролик «Другой пример»', source)
        self.assertNotIn('data-summary-start=', source)
        self.assertEqual(source.count('class="offer-price"'), 2)
        self.assertIn('--stage-count: 3', source)
        self.assertEqual(page.stage_count, 3)
        self.assertNotIn('service-stage-5', source)
        self.assertNotIn('service-platforms', source)
        self.assertNotIn('service-after-launch-title', source)
        self.assertEqual(page.menu, page.sections[1:-1])
        self.assertEqual(page.controls - page.ids.keys(), set())

    def test_invalid_data(self):
        self.spec['process']['items'] = []
        with self.assertRaisesRegex(ValueError, 'process.items'):
            build_service(DEVELOPMENT, self.spec)
        with self.assertRaises(ValueError):
            unique_keys([('title', 'A'), ('title', 'B')])


if __name__ == '__main__':
    main()
