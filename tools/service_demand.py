"""Render three marketing decisions with their corresponding example objects."""
from html import escape


DECISIONS = (
    ("Находим востребованные направления",
     "Изучая поисковый спрос, выявляем услуги, под которые стоит создать отдельные страницы. Например, лазерную резку нержавеющей стали. Это помогает охватить больше целевых запросов."),
    ("Помогаем покупателю принять решение",
     "Заказчику важно знать, с какими материалами работает компания и от чего зависит стоимость работ. Предусматриваем ответы на эти вопросы на странице услуги."),
    ("Упрощаем обращение в компанию",
     "В металлообработке для расчёта стоимости часто нужен чертёж. Добавляем возможность отправить его прямо с сайта, чтобы сократить путь от выбора услуги до заявки."),
)


def icon(paths):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{paths}</svg>'


SEARCH = icon('<circle cx="10" cy="10" r="6.2"/><path d="m15 15 5 5"/>')
PAGE = icon('<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8M13 3l6 6h-6zM8 14h4m6 0v7m-3.5-3.5h7"/>')
QUESTION = icon('<path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.4 10 10 0 0 1-4-.9l-4.8 1.2 1.2-4.3a8.3 8.3 0 0 1-1-4.4 8.5 8.5 0 0 1 17.1 0Z"/>')
LAYERS = icon('<path d="m3 9 9-5 9 5-9 5zM3 13l9 5 9-5m-18 4 9 5 9-5"/>')
CALC = icon('<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 7h8M8.5 12h1m4 0h1m-6 4h1m4 0h1"/>')
PHONE = icon('<path d="m7 3 3 4.5-2 2a13.5 13.5 0 0 0 6.5 6.5l2-2 4.5 3c-.6 2.6-2.4 4.4-5 3.7C9.9 19.2 4.8 14.1 3.3 8 2.6 5.4 4.4 3.6 7 3Z"/>')
CHECK = icon('<circle cx="12" cy="12" r="9"/><path pathLength="1" d="m7.5 12 3 3 6-7"/>')
ARROW = icon('<path d="M4 12h15m-6-6 6 6-6 6"/>')


def render_demand(prefix):
    drawing = escape(prefix + "assets/service-development/demand-detail.svg")
    search = f"""
          <div class="demand-query-source">
            <p class="demand-object-label">Что ищут потенциальные клиенты</p>
            <ul class="demand-queries">
              <li><span class="demand-query">{SEARCH}Лазерная резка металла</span></li>
              <li><span class="demand-query demand-query-match" data-send="page">{SEARCH}Лазерная резка нержавейки</span></li>
              <li><span class="demand-query demand-query-match" data-send="page">{SEARCH}Лазерная резка нержавеющей стали</span></li>
            </ul>
          </div>
          <div class="demand-page-slip">
            <span class="demand-page-symbol" data-receive="page">{PAGE}</span>
            <div data-result="page"><span class="demand-object-label">Дополнительная страница сайта</span>
              <strong>Лазерная резка нержавеющей стали</strong></div>
          </div>"""
    answers = f"""
          <div class="demand-questions">
            <span class="demand-question" data-send="material">{QUESTION}С каким металлом работаете?</span>
            <span class="demand-question" data-send="price">{QUESTION}От чего зависит цена?</span>
          </div>
          <div class="demand-content-sheet">
            <strong class="demand-object-title">Что важно знать перед заказом</strong>
            <dl class="demand-answers">
              <div><dt><span data-receive="material">{LAYERS}</span>Материалы и толщина</dt>
                <dd data-result="material">Работаем с листовой нержавеющей сталью. Укажите марку и толщину листа — уточним возможность обработки.</dd></div>
              <div><dt><span data-receive="price">{CALC}</span>Расчёт стоимости</dt>
                <dd data-result="price">Рассчитываем по толщине металла, контуру детали и объёму заказа.</dd></div>
            </dl>
          </div>"""
    attachment = f"""
          <div class="demand-drawing" data-send="drawing">
            <div class="demand-print"><img src="{drawing}" alt="" width="216" height="144" loading="lazy" decoding="async">
              <span>Чертёж детали</span></div>
          </div>
          <div class="demand-quote-form">
            <strong class="demand-object-title">Получить расчёт стоимости</strong>
            <span class="demand-phone-example">{PHONE}Контактный телефон</span>
            <div class="demand-file">
              <span class="demand-file-thumb" data-receive="drawing"><img src="{drawing}" width="216" height="144" alt="" loading="lazy" decoding="async"></span>
              <span class="demand-file-info" data-result="drawing"><b>Чертёж детали.dxf</b><span>Файл прикреплён</span></span>
              <span class="demand-file-check" data-confirm>{CHECK}</span>
            </div>
            <span class="demand-send-example">Отправить на расчёт {ARROW}</span>
          </div>"""
    examples = (("search", search), ("answers", answers), ("attachment", attachment))
    pairs = "".join(f"""
        <article class="demand-pair">
          <div class="demand-decision"><div class="demand-copy">
            <h3 id="approach-{key}">{escape(title)}</h3><p>{escape(body)}</p>
          </div></div>
          <figure class="demand-visual" data-example="{key}" aria-labelledby="approach-{key}">{graphic}
          </figure>
        </article>""" for (title, body), (key, graphic) in zip(DECISIONS, examples, strict=True))
    return f"""
<section class="demand-section" aria-labelledby="service-approach-title" data-source-section="service-approach-title">
  <div class="sc-container">
    <header class="demand-intro">
      <h2 class="service-content__title" id="service-approach-title">Продумываем, как сайт будет <em>привлекать клиентов</em></h2>
      <p>Ещё до начала разработки изучаем ваш рынок, конкурентов, поисковый спрос и потребности покупателей. На основе этих данных определяем, какие направления бизнеса стоит раскрыть на сайте, какие страницы создать, чем их наполнить и как упростить обращение в компанию.</p>
    </header>
    <p class="demand-example-label">Как это работает: условный пример сайта металлообрабатывающей компании</p>
    <div class="demand-composition" data-marketing-example>{pairs}
    </div>
    <p class="demand-outcome"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20 20 4M7 4h13v13"/></svg><span>Закладываем основу для продвижения и получения заявок <em>ещё на этапе разработки.</em></span></p>
  </div>
</section>"""
