"""Сборка и проверка компактных MP4 сайта A1. Запускается отдельно от site.py."""
import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from assembly import ROOT, data, services
from case_covers import grid_keys


def variants():
    yield 'assets/home/studio.mp4', 'assets/home/studio-1280.mp4', 1280, 24
    yield 'assets/home/studio-mobile.mp4', 'assets/home/studio-mobile-640.mp4', 640, 25
    for _, spec in services():
        for name, width in (('hero', 720), ('approach', 960)):
            movie = spec.get(name, {}).get('video', {})
            if movie.get('compact_mp4'):
                crf = 22 if movie['mp4'].endswith('/hero-development.mp4') else 20
                yield movie['mp4'], movie['compact_mp4'], width, crf
    for key in grid_keys(data('components/case-gallery')):
        path = 'assets/case-previews/' + key
        yield path + '.mp4', path + '-640.mp4', 640, 21


def probe(path):
    output = subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_entries',
        'stream=width,height,r_frame_rate,nb_frames,codec_name,pix_fmt,duration', str(path)])
    stream, = json.loads(output)['streams']
    return stream


def verify(source, compact, width):
    ref, sample = probe(source), probe(compact)
    fields = ('r_frame_rate', 'nb_frames', 'duration', 'codec_name', 'pix_fmt')
    if any(ref[key] != sample[key] for key in fields):
        raise ValueError(f'Изменились кадры или формат {compact}')
    if sample['width'] != width or width * ref['height'] != sample['height'] * ref['width']:
        raise ValueError(f'Проверьте размер и пропорции {compact}')
    if compact.stat().st_size >= source.stat().st_size:
        raise ValueError(f'Компактная версия тяжелее исходного файла {compact}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Пересобрать версии из исходников')
    parser.add_argument('--only', help='Имя исходного файла, например studio.mp4')
    args = parser.parse_args()
    count = 0
    for original, target, width, crf in variants():
        if args.only and Path(original).name != args.only:
            continue
        source, output = ROOT / original, ROOT / target
        if source == output or not output.resolve().is_relative_to(ROOT / 'assets'):
            raise ValueError(target)
        if args.write:
            with TemporaryDirectory(dir=output.parent) as directory:
                temp = Path(directory) / output.name
                subprocess.run([
                    'ffmpeg', '-hide_banner', '-nostdin', '-loglevel', 'error', '-threads', '2',
                    '-i', str(source), '-vf', f'scale={width}:-2:flags=lanczos',
                    '-an', '-map_metadata', '-1', '-pix_fmt', 'yuv420p', '-c:v', 'libx264',
                    '-preset', 'slow', '-crf', str(crf), '-threads', '4', '-movflags', '+faststart',
                    str(temp)], check=True)
                verify(source, temp, width)
                temp.replace(output)
        else:
            verify(source, output, width)
        count += 1
        print(f'{target}: {output.stat().st_size:,} байт')
    if not count:
        parser.error('Исходный ролик не найден')


if __name__ == '__main__':
    main()
