"""Сборка общей галереи команды. По умолчанию обновляет страницы, с --check только проверяет."""
import argparse
import json
import re
from hashlib import sha256
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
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
    return f'''        <li>
          <figure>
            {portrait}
            <figcaption><strong>{escape(first)} <b>{escape(surname)}</b></strong><span>{escape(person["role"])}</span></figcaption>
          </figure>
        </li>'''


def render_team(page, people):
    prefix = "../" * (len(Path(page["file"]).parts) - 1)
    heading_id = escape(page["heading_id"])
    cards = "\n".join(render_person(person, prefix) for person in people)
    return f'''{START}
      <header class="section-heading">
        <h2 id="{heading_id}">{escape(page["heading"])}</h2>
        <div class="project-team-intro">
          <p>{escape(page["intro"])}</p>
          <div class="project-team-actions">
            <a class="text-link" href="{prefix}prototype/company/about/" rel="noopener" target="_blank">Подробнее о компании<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"></path></svg></a>
            <div class="team-navigation" role="group" aria-label="Навигация по команде" hidden>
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
      <ul class="people-grid" id="project-people" aria-labelledby="{heading_id}" tabindex="0">
{cards}
      </ul>
      {END}'''


def assemble(page, people, source):
    if source.count(START) != 1 or source.count(END) != 1:
        raise ValueError(f'{page["file"]} — проверьте границы блока команды')
    left, rest = source.split(START)
    _, right = rest.split(END)
    result = left + render_team(page, people) + right
    for asset in ("assets/css/team.css", "assets/js/galleries.js"):
        version = sha256((ROOT / asset).read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:10]
        result, edits = re.subn(re.escape(asset) + r"(?:\?v=[\w-]+)?(?=\")", asset + "?v=" + version, result)
        if edits != 1:
            raise ValueError(f'{page["file"]} — ожидается одно подключение {asset}')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = json.loads(Path(__file__).with_name("team.json").read_text(encoding="utf-8"))
    patches = {}
    for page in data["pages"]:
        path = ROOT / page["file"]
        source = path.read_text(encoding="utf-8")
        result = assemble(page, data["people"], source)
        if result != source:
            patches[path] = result
    if args.check and patches:
        raise SystemExit("Нужно пересобрать команду: " + ", ".join(str(p.relative_to(ROOT)) for p in patches))
    for path, text in patches.items():
        path.write_bytes(text.encode("utf-8"))
    print(f'Команда A1. Страниц {len(data["pages"])}, сотрудников {len(data["people"])}, обновлено {len(patches)}.')


if __name__ == "__main__":
    main()
