"""Страница вакансий. Краткие и полные условия собираются из одной записи."""
from html import escape
from textwrap import indent

import team
from assembly import (ADVERTISING_URL, CAREERS, DEVELOPMENT_URL, MARKETING_URL,
                      SEO_URL, data, prefix, read, service_link, version)


def vacancies():
    template = read('tools/components/vacancy.html.in').strip()
    for job in data('careers'):
        fields = {key: escape(value) for key, value in job.items() if isinstance(value, str)}
        fields['intro'] = '\n'.join(f'<p>{escape(text)}</p>' for text in job['intro'])
        for key in ('tasks', 'requirements', 'conditions'):
            fields[key] = '\n'.join(f'          <li>{escape(item)}</li>' for item in job[key])
        yield template.format(**fields)


def render(*, assets, header, footer, team_page, people):
    root = prefix(CAREERS)
    return read('tools/components/careers.html.in').format(
        root=root, assets=indent(assets, '    ').lstrip(),
        header=indent(header, '    ').lstrip(), footer=indent(footer, '    ').lstrip(),
        development=root + DEVELOPMENT_URL, seo=root + SEO_URL,
        advertising=root + ADVERTISING_URL, marketing_link=service_link(root, MARKETING_URL),
        chair=version('assets/careers/chair.webp'), break_art=version('assets/careers/break.webp'),
        vacancies=indent('\n'.join(vacancies()), '            ').lstrip(),
        team=indent(team.render_team(team_page, people), '    ').lstrip())
