"""Render the marketing approach and the search demand to enquiry film."""
from html import escape

from assembly import version


DECISIONS = (
    ("Проектируем структуру с учётом поискового спроса",
     "Определяем, какие разделы и страницы необходимы сайту, чтобы потенциальные клиенты могли находить ваши товары и услуги через поисковые системы и попадать из рекламы сразу на нужные страницы."),
    ("Помогаем посетителям принять решение",
     "Продумываем содержание каждой страницы: какая информация важна для клиента, какие вопросы у него возникают при выборе товара или услуги и что помогает сформировать доверие к вашей компании."),
    ("Создаём удобный путь от интереса до обращения",
     "Продумываем, как посетитель будет взаимодействовать с сайтом: изучать предложения, сравнивать варианты, рассчитывать стоимость, оформлять заказ или оставлять заявку. Предусматриваем необходимый для этого функционал."),
)


def render_demand(prefix):
    def media(ext):
        path = f"assets/service-development/kitchen-journey.{ext}"
        return escape(f"{prefix}{path}?v={version(path)}")

    decisions = "".join(f"""
          <div class="demand-decision">
            <h3 id="approach-{key}">{escape(title)}</h3>
            <p>{escape(body)}</p>
          </div>""" for key, (title, body) in zip(("search", "answers", "attachment"), DECISIONS, strict=True))
    return f"""<section class="demand-section" aria-labelledby="service-approach-title" data-source-section="service-approach-title">
  <div class="sc-container">
    <h2 class="service-content__title" id="service-approach-title" data-service-reveal>Продумываем, как сайт будет <em>привлекать клиентов</em></h2>
    <div class="demand-layout">
      <p class="demand-lead">Ещё до начала разработки изучаем ваш бизнес, конкурентов, поисковый спрос и потребности потенциальных клиентов. Это помогает понять, каким должен быть будущий сайт, чтобы привлекать заинтересованных посетителей и превращать их в покупателей и заказчиков.</p>
      <figure class="demand-example">
        <a class="demand-film" href="{media('mp4')}" aria-label="Посмотреть ролик «От поискового запроса до заявки»" aria-details="demand-decisions">
          <video id="demand-movie" muted playsinline preload="none" width="1920" height="1080" aria-hidden="true"
                 poster="{media('webp')}" data-summary-start="22.45">
            <source src="{media('webm')}" type="video/webm">
            <source src="{media('mp4')}" type="video/mp4">
            Посмотреть ролик «От поискового запроса до заявки»
          </video>
        </a>
        <figcaption><span>Пример:</span> от поискового запроса до заявки</figcaption>
      </figure>
      <div class="demand-copy">
        <div class="demand-decisions" id="demand-decisions">{decisions}
        </div>
        <p class="demand-outcome"><span>Закладываем основу для эффективного продвижения сайта и привлечения клиентов <em>ещё на этапе проектирования.</em></span></p>
      </div>
    </div>
  </div>
</section>"""
