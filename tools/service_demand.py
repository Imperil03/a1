"""Render the annotated metalworking page from the approved marketing-design brief."""
from html import escape


DECISIONS = (
    ("Находим востребованные направления",
     "Изучая поисковый спрос, выявляем услуги, под которые стоит создать отдельные страницы. Например, лазерную резку нержавеющей стали. Это помогает охватить больше целевых запросов."),
    ("Помогаем покупателю принять решение",
     "Заказчику важно знать, с какими материалами работает компания и от чего зависит стоимость работ. Предусматриваем ответы на эти вопросы на странице услуги."),
    ("Упрощаем обращение в компанию",
     "В металлообработке для расчёта стоимости часто нужен чертёж. Добавляем возможность отправить его прямо с сайта, чтобы сократить путь от выбора услуги до заявки."),
)


def render_demand(prefix):
    decisions = "".join(f"""
          <article class="demand-decision" data-point="{number}">
            <span class="demand-number" aria-hidden="true">{number}</span>
            <div><h3>{escape(title)}</h3><p>{escape(body)}</p></div>
          </article>""" for number, (title, body) in enumerate(DECISIONS, 1))
    photo = escape(prefix + "assets/service-development/demand-example-laser.webp")
    return f"""
<section class="demand-section" aria-labelledby="service-approach-title" data-source-section="service-approach-title">
  <div class="sc-container">
    <header class="demand-intro">
      <h2 class="service-content__title" id="service-approach-title">Продумываем, как сайт будет <em>привлекать клиентов</em></h2>
      <p>Ещё до начала разработки изучаем ваш рынок, конкурентов, поисковый спрос и потребности покупателей. На основе этих данных определяем, какие направления бизнеса стоит раскрыть на сайте, какие страницы создать, чем их наполнить и как упростить обращение в компанию.</p>
    </header>
    <p class="demand-example-label">Как это работает: условный пример сайта металлообрабатывающей компании</p>
    <div class="demand-composition" data-marketing-example>
      <div class="demand-decisions">{decisions}
      </div>
      <div class="demand-visual" role="img" aria-label="Условный пример страницы лазерной резки нержавеющей стали: отдельная страница, информация о материалах и расчёте стоимости, действие для отправки чертежа.">
        <div class="demand-browser">
          <div class="demand-bar"><span class="demand-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="demand-address">/lazernaya-rezka/nerzhaveyushchaya-stal/</span></div>
          <div class="demand-masthead">
            <span class="demand-brand">МЕТАЛЛ <b>/</b> ПРО</span>
            <div class="demand-nav"><span>Услуги</span><span>О компании</span><span>Контакты</span></div>
          </div>
          <div class="demand-hero">
            <div class="demand-hero-copy">
              <span class="demand-crumb">Услуги / Металлообработка</span>
              <div class="demand-page-title"><span class="demand-marker" data-point="1" aria-hidden="true">1</span>Лазерная резка нержавеющей стали</div>
              <p class="demand-page-lead">Раскрой листового металла по чертежам заказчика.</p>
              <span class="demand-page-action"><span class="demand-marker" data-point="3" aria-hidden="true">3</span>Отправить чертёж на расчёт <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span>
            </div>
            <div class="demand-photo"><img src="{photo}" alt="" width="724" height="724" loading="lazy" decoding="async"></div>
          </div>
          <div class="demand-page-content">
            <div class="demand-page-heading"><span class="demand-marker" data-point="2" aria-hidden="true">2</span>Что важно знать перед заказом</div>
            <div class="demand-answers">
              <div><b>Материалы и толщина</b><p>Укажите марку стали и толщину листа — уточним возможность обработки.</p></div>
              <div><b>Расчёт стоимости</b><p>Рассчитываем по толщине металла, контуру детали и объёму заказа.</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <p class="demand-outcome"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20 20 4M7 4h13v13"/></svg><span>Закладываем основу для продвижения и получения заявок <em>ещё на этапе разработки.</em></span></p>
  </div>
</section>"""
