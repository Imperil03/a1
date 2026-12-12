"""Render the marketing approach and the search demand to enquiry film."""
from html import escape


DECISIONS = (
    ("Находим востребованные направления",
     "Для угловых кухонь, кухонь с островом и моделей до потолка создаём отдельные страницы. Из поиска покупатель сразу попадает в нужную подборку."),
    ("Помогаем покупателю принять решение",
     "Показываем кухни в интерьере. Покупатель может сравнить планировки и выбрать фасады — например, натуральный дуб или матовую эмаль."),
    ("Упрощаем обращение в компанию",
     "Материал фасадов уже указан в форме. Покупатель выбирает планировку, вводит размеры кухни и отправляет заявку на расчёт."),
)


def render_demand(prefix):
    media = escape(prefix + "assets/service-development/kitchen-journey")
    decisions = "".join(f"""
        <div class="demand-decision">
          <h3 id="approach-{key}">{escape(title)}</h3>
          <p>{escape(body)}</p>
        </div>""" for key, (title, body) in zip(("search", "answers", "attachment"), DECISIONS, strict=True))
    return f"""
<section class="demand-section" aria-labelledby="service-approach-title" data-source-section="service-approach-title">
  <div class="sc-container">
    <h2 class="service-content__title" id="service-approach-title" data-service-reveal>Продумываем, как сайт будет <em>привлекать клиентов</em></h2>
    <div class="demand-layout">
      <p class="demand-lead">Ещё до начала разработки изучаем ваш рынок, конкурентов, поисковый спрос и потребности покупателей. На основе этих данных определяем, какие направления бизнеса стоит раскрыть на сайте, какие страницы создать, чем их наполнить и как упростить обращение в компанию.</p>
      <a class="demand-film" href="{media}.mp4?v=65ce2e814b" aria-label="Посмотреть ролик «От поискового спроса до заявки»" aria-details="demand-decisions">
        <video id="demand-movie" muted playsinline preload="none" width="1920" height="1080" aria-hidden="true"
               poster="{media}.webp?v=cc2d524b55">
          <source src="{media}.webm?v=66b6f48e32" type="video/webm">
          <source src="{media}.mp4?v=65ce2e814b" type="video/mp4">
          Посмотреть ролик «От поискового спроса до заявки»
        </video>
      </a>
      <div class="demand-copy">
        <div class="demand-decisions" id="demand-decisions">{decisions}
        </div>
        <p class="demand-outcome"><span>Закладываем основу для продвижения и получения заявок <em>ещё на этапе разработки.</em></span></p>
      </div>
    </div>
  </div>
</section>"""
