"""Render the marketing approach and the kitchen buyer's journey film."""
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
    <h2 class="service-content__title" id="service-approach-title">Продумываем, как сайт будет <em>привлекать клиентов</em></h2>
    <div class="demand-layout">
      <p class="demand-lead">Ещё до начала разработки изучаем ваш рынок, конкурентов, поисковый спрос и потребности покупателей. На основе этих данных определяем, какие направления бизнеса стоит раскрыть на сайте, какие страницы создать, чем их наполнить и как упростить обращение в компанию.</p>
      <figure class="demand-film">
        <video id="demand-movie" controls muted playsinline preload="none" width="1920" height="1080"
               aria-label="От поиска кухни до заявки" aria-describedby="demand-film-caption" aria-details="demand-decisions"
               poster="{media}.webp">
          <source src="{media}.webm" type="video/webm">
          <source src="{media}.mp4" type="video/mp4">
          <a href="{media}.mp4">Посмотреть ролик «От поиска кухни до заявки»</a>
        </video>
        <figcaption>
          <span id="demand-film-caption">На примере сайта производителя кухонь на заказ</span>
          <span class="demand-film-tools">
            <span class="demand-runtime" aria-label="20 секунд">0:20</span>
            <button type="button" class="demand-toggle" aria-controls="demand-movie" aria-label="Воспроизвести ролик" title="Воспроизвести ролик" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path class="demand-play" d="m8 5 11 7-11 7z"/><path class="demand-pause" d="M8 5v14m8-14v14"/></svg>
            </button>
            <button type="button" class="demand-fullscreen" aria-controls="demand-movie" aria-label="Развернуть ролик на весь экран" title="Развернуть ролик на весь экран" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>
            </button>
          </span>
        </figcaption>
      </figure>
      <div class="demand-decisions" id="demand-decisions">{decisions}
      </div>
    </div>
    <p class="demand-outcome">Закладываем основу для продвижения и получения заявок <em>ещё на этапе разработки.</em></p>
  </div>
</section>"""
