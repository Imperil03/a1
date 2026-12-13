"""Общий компонент команды для tools/site.py."""
from html import escape
import blog
from assembly import ROOT, prefix as page_prefix, replace

START = '<!-- team:begin -->'
END = '<!-- team:end -->'


def render_person(person, prefix):
    name = person["name"]
    first, surname = name.split(" ", 1)
    if person.get("portrait"):
        asset = "assets/onest/" + person["portrait"]
        if not (ROOT / asset).is_file():
            raise FileNotFoundError(asset)
        portrait = f'''<div class="person-photo person-photo--{escape(person["crop"])}">
              <img src="{escape(prefix + asset)}" alt="{escape(name)}" width="{int(person["width"])}" height="{int(person["height"])}" loading="lazy" decoding="async" draggable="false">
            </div>'''
    else:
        initials = escape(first[0] + surname[0])
        portrait = f'<div class="person-placeholder" aria-hidden="true"><span>{initials}</span></div>'
    description = f'<p>{escape(person["description"])}</p>' if person.get("description") else ''
    return f'''        <li>
          <figure>
            {portrait}
            <figcaption><strong>{escape(first)} <b>{escape(surname)}</b></strong><span>{escape(person["role"])}</span>{description}</figcaption>
          </figure>
        </li>'''


def render_team(page, people, *, before_intro=""):
    prefix = page_prefix(page["file"])
    if page.get("layout") == "directory":
        return render_directory(page, people, prefix)
    if page.get("layout") == "portraits":
        # На вакансиях показываем сотрудников с фотографией в порядке страницы «О компании».
        people = [{**person, "description": person["profile"]["description"]}
                  for person in people if person.get("portrait")]
        people.sort(key=lambda person: person["profile"]["order"])
    heading_id = escape(page["heading_id"])
    cards = "\n".join(render_person(person, prefix) for person in people)
    return f'''{START}
      <header class="section-heading">
        <h2 id="{heading_id}">{escape(page["heading"])}</h2>{before_intro}
        <div class="project-team-intro">
          <p>{escape(page["intro"])}</p>
          <div class="project-team-actions">
            <a class="text-link" href="{prefix}about_us/">Подробнее о компании<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"></path></svg></a>
            <div class="team-navigation" data-gallery-controls role="group" aria-label="Навигация по команде" hidden>
              <span class="team-announcement" role="status" aria-atomic="true" aria-live="off"></span>
              <button type="button" aria-controls="project-people" aria-label="Предыдущие сотрудники" data-track-prev>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
              </button>
              <button type="button" aria-controls="project-people" aria-label="Следующие сотрудники" data-track-next>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        </div>
      </header>
      <ul class="people-grid" data-gallery="team" id="project-people" aria-labelledby="{heading_id}" tabindex="0">
{cards}
      </ul>
      {END}'''


def render_directory(page, people, prefix):
    """Тот же состав команды с подробным описанием и выбором профиля."""
    rows = []
    publications = {person['name']: blog.url(page['file'], blog.author_path(slug))
                    for slug, person in blog.authors().items()}
    for person in sorted(people, key=lambda p: p['profile']['order']):
        profile = {**person, **person['profile']}
        name = escape(profile['name'])
        if profile.get('portrait'):
            image = 'assets/onest/' + profile['portrait']
            if not (ROOT / image).is_file():
                raise FileNotFoundError(image)
            media = (f'<figure class="about-person-card__media">'
                     f'<img src="{escape(prefix + image)}" width="{int(profile["width"])}" '
                     f'height="{int(profile["height"])}" loading="lazy" decoding="async" alt="{name}"></figure>')
        else:
            media = '<div class="about-person-card__media about-person-card__media--placeholder" aria-hidden="true"></div>'
        author_link = ''
        if person['name'] in publications:
            href = escape(publications[person['name']])
            author_link = f'''
                    <a class="person-articles" href="{href}" aria-label="Статьи автора — {name}">Статьи автора<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>'''
        rows.append(f'''              <li>
                <article class="about-person-card">
                  {media}
                  <div class="about-person-card__copy">
                    <h3>{name}</h3>
                    <p class="about-person-card__role">{escape(profile["role"])}</p>
                    <p class="about-person-card__phrase">{escape(profile["description"])}</p>{author_link}
                  </div>
                </article>
              </li>''')
    items = '\n'.join(rows)
    return f'''{START}
          <div class="about-reading-column">
            <h2 id="{escape(page["heading_id"])}">{escape(page["heading"])}</h2>
          </div>
          <div class="team-directory">
            <div class="team-view" hidden>
              <div class="team-view__photos"></div>
              <div class="team-view__caption" aria-hidden="true"><strong></strong><p></p></div>
            </div>
            <ul class="about-team__grid" aria-label="Команда A1-Интернет Эксперт">
{items}
            </ul>
          </div>
          {END}'''


def assemble(page, people, source):
    return replace(source, START, END, render_team(page, people))
