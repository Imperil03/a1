"""Подборки главной, услуг и каталога, адаптивные обложки и подписи."""
from html import escape

from assembly import ROOT, component, data, version


def grid_keys(spec):
    keys = [*spec['filmstrip'], *spec.get('grid_extra', [])]
    if len(keys) != len(set(keys)):
        raise ValueError('Повтор проекта в подборке кейсов')
    return keys


def projects(spec, variant='filmstrip'):
    """Порядок и обложки задаёт шоурил, подтверждённые результаты — каталог."""
    collection = data('components/cases')
    catalog = {p['id']: p for p in collection['projects']}
    keys = grid_keys(spec) if variant == 'grid' else spec[variant]
    for slug in keys:
        info = {**catalog.get(slug, {}), **spec['projects'][slug]}
        if info.get('archived'):
            raise ValueError(f'Архивный проект {slug} попал в подборку')
        if variant != 'screens' and collection.get('demo') and not info.get('result'):
            info.update(info.get('demo_outcome', {}))
        yield slug, info


def asset(root, name):
    path = 'assets/case-previews/' + name
    return f'{root}{path}?v={version(path)}'


def scene(root, key, variant):
    poster = asset(root, key + '.webp')
    responsive = ''
    grid = variant == 'grid'
    if variant in ('filmstrip', 'grid'):
        sources = [f'{asset(root, f"{key}-{w}.webp")} {w}w' for w in (480, 800)]
        sources.append(f'{poster} 1280w')
        if grid:
            sizes = ('auto, (max-width: 647px) calc(100vw - 44px), (max-width: 760px) 93.2vw, '
                     '(max-width: 1259px) 46vw, (min-width: 1932px) 580px, 30vw')
        else:
            # Даже узкая панель может раскрыться до ширины кадра без второго запроса.
            sizes = ('(max-width: 647px) calc(100vw - 44px), (max-width: 900px) 93.2vw, '
                     '(min-width: 1932px) 990px, 51.26vw')
        responsive = f' srcset="{", ".join(sources)}" sizes="{sizes}"'
    compact = key + '-640.mp4'
    small = (f' data-case-small-src="{asset(root, compact)}"'
             if (ROOT / 'assets/case-previews' / compact).is_file() else '')
    return component('case-gallery-video', poster=poster, movie=asset(root, key + '.mp4'), small=small,
                     responsive=responsive, cover_class='project-cover' if grid else 'scene',
                     video_class=' class="project-cover-video"' if grid else '')


def metric(info):
    value = info.get('result')
    caption = info['caption'] if value else info['focus']
    result = f'<strong>{escape(value)}</strong>' if value else ''
    return f'{result}<span>{escape(caption)}</span>'
