"""Демонстрационная история «12 у озера» для общей страницы проекта."""
from html import escape as e
from urllib.parse import quote

from assembly import CASES_URL, LINK_ARROW, component, data, prefix, version
from cases import DEMO_PAGE, render_page

DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16m-7-7 7 7 7-7"/></svg>'
ZOOM = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>'


def number(value):
    return f'{value:,}'.replace(',', ' ').replace('.', ',')


def lines(items):
    return '\n'.join(items)


def money(value):
    return number(value) + ' ₽'


def pct(value):
    return f'{value:g}'.replace('.', ',') + '%'


def photo(name):
    path = f'assets/case-lake/{name}.webp'
    return f'{prefix(DEMO_PAGE)}{path}?v={version(path)}'


def booking_stats(d):
    years = [dict(row) for row in d['years']]
    for rec in years:
        if not rec['site'] or len(rec['site']) != len(d['months']):
            raise ValueError('Число месяцев и значений графика должно совпадать')
        rec['direct'] = rec['site'][-1]
        if not 0 < rec['direct'] <= rec['orders'] <= rec['cards'] <= rec['visits']:
            raise ValueError(f'Проверьте данные бронирования за {rec["year"]} год')
        rec['total'] = rec['direct'] + rec['agent']
        rec['share'] = round(rec['direct'] * 100 / rec['total'])
        rec['commission'] = rec['agent'] * d['bill'] * d['fee'] // 100
        rec['rate'] = rec['direct'] * 100 / rec['visits']
    return years


def icon(name):
    shapes = {
        'prev': '<path d="M20 12H4m7-7-7 7 7 7"/>',
        'next': '<path d="M4 12h16m-7-7 7 7-7 7"/>',
        'search': '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
        'paw': '<path d="M12 10c-2 0-7 5-7 8s4 2 7 2 7 1 7-2-5-8-7-8Z"/><ellipse cx="4" cy="10" rx="1.6" ry="2.3"/><ellipse cx="20" cy="10" rx="1.6" ry="2.3"/><ellipse cx="9" cy="5.5" rx="1.6" ry="2.6"/><ellipse cx="15" cy="5.5" rx="1.6" ry="2.6"/>',
        'reset': '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    }
    return f'<svg aria-hidden="true" viewBox="0 0 24 24">{shapes[name]}</svg>'


def gallery(d):
    slides = []
    for i, (name, alt) in enumerate(d['images']):
        attr = 'fetchpriority="high"' if not i else 'loading="lazy" hidden'
        slides.append(f'<img data-scene="{name}" src="{photo(name)}" {attr} decoding="async" width="1536" height="1024" alt="{e(alt)}">')
    return f'''<div class="lake-gallery" role="group" aria-label="Фотографии отеля">
      <div class="lake-pictures" aria-live="polite">{lines(slides)}</div>
      <div class="lake-arrows" hidden>
        <button type="button" aria-label="Предыдущее фото">{icon("prev")}</button>
        <button type="button" aria-label="Следующее фото">{icon("next")}</button>
      </div>
    </div>'''


def comparison(old, now):
    periods, figures = [], []
    for row in (old, now):
        periods.append(f'<button type="button" aria-pressed="{str(row is now).lower()}" data-period="Сентябрь {row["year"]}" data-counts="{row["direct"]} {row["agent"]}">Сентябрь {row["year"]}</button>')
    for label,key in [('На сайте отеля','direct'),('Через агрегаторы','agent')]:
        dots = ''.join('<i></i>' if i < now[key] else '<i class="is-empty"></i>' for i in range(max(now[key], old[key])))
        figures.append(f'<div class="case-channel"><strong>{now[key]}</strong><span>{label}</span><div class="case-dots" style="--rows:4" aria-hidden="true">{dots}</div></div>')
    return component('case-comparison',heading='Где гости бронировали дома',
       intro='В сентябре 2025 года сайт приносил отелю примерно каждую четвёртую бронь. Через год гости оформляли на сайте уже три поездки из пяти.',
       periods=lines(periods),figures=lines(figures),unit='Одна бронь',period='Сентябрь 2026')


def highlights(now, saved):
    facts = [('outcome',pct(now['share']),'броней оформляют на сайте'),
             ('conversion',pct(now['rate']),'визитов заканчиваются бронью'),
             ('money',money(saved),'экономия на комиссии за месяц')]
    return '<div class="case-facts">' + ''.join(f'<a href="#{key}"><strong>{v}</strong><span>{label}</span>{DOWN}</a>' for key,v,label in facts)+'</div>'


def segmented(name, options, current=0):
    buttons = ''.join(f'<button type="button" aria-pressed="{str(i==current).lower()}" data-choice="{i}">{e(t)}</button>' for i,t in enumerate(options))
    return f'<div class="case-segments" role="group" aria-label="{e(name)}" hidden>{buttons}</div>'


def website_pair(d):
    pairs = []
    for i,(part,label,before,after) in enumerate(d['screens']):
        images = []
        for key,name,caption in [('before','Было',before),('after','Стало',after)]:
            alt = f'{name}. {label} — «12 у озера»'
            url = photo(f'{key}-{part}')
            images.append(f'''<figure>
              <a class="case-shot" data-enlarge data-fit data-description="{alt}" href="{url}" aria-label="{alt}. Увеличить">
                <span>{name} {ZOOM}</span>
                <span class="case-window"><img width="1248" height="960" src="{url}" alt="{alt}" loading="lazy"></span>
              </a>
              <figcaption>{e(caption)}</figcaption>
            </figure>''')
        pairs.append(f'<div data-option="{i}"><h3 class="lake-static">{label}</h3><div class="case-pair">{lines(images)}</div></div>')
    return f'''<div class="lake-compare" data-tabs>
      {segmented("Как менялся сайт",[s[1] for s in d["screens"]])}
      <div aria-live="polite">{lines(pairs)}</div>
    </div>'''


def campaign(d):
    panels=[]
    for i,(name,query,pic,heading,copy,house,pet) in enumerate(d['campaigns']):
        panels.append(f'''<div class="lake-intent" data-option="{i}">
           <p class="lake-query">{icon('search')}<span>{e(query)}</span></p>
           <div class="lake-destination">
             <img width="1536" height="1024" src="{photo(pic)}" alt="{e(heading)}" loading="lazy">
             <div><h3>{e(heading)}</h3><p>{e(copy)}</p>
               <a href="#booking" data-trip="{house}" data-pet="{int(pet)}">Проверить цену {DOWN}</a>
             </div>
           </div>
        </div>''')
    return f'''<div class="lake-campaign" data-tabs>
       {segmented("Выберите интерес гостя",[item[0] for item in d['campaigns']])}
       <div aria-live="polite">{lines(panels)}</div>
    </div>'''


def booking(d):
    names = ''.join(f'<option value="{h["id"]}" data-photo="{h["image"]}" data-description="{e(h["info"])}" data-rate="{h["rate"]}" data-weekday="{h["weekday"]}">Дом «{h["name"]}»</option>' for h in d['houses'])
    return f'''<div class="lake-booking" data-deposit="{d["deposit"]}" data-fee="{d["pet"]}">
      <div class="lake-room">
        <img src="{photo('lodge')}" alt="Дом «Мыс»" width="1536" height="1024" loading="lazy">
        <div><span>12 у озера</span><strong>Дом «Мыс»</strong><p>42 м² · У самой воды · Камин</p></div>
      </div>
      <div class="lake-book-controls">
        <div class="lake-options" hidden>
          <label>Дом<select name="house">{names}</select></label>
          <label>Даты поездки<select name="dates">
           <option value="2">18–20 сентября · 2 ночи</option><option value="3">18–21 сентября · 3 ночи</option><option value="4">18–22 сентября · 4 ночи</option>
          </select></label>
          <label class="lake-check"><input name="dog" type="checkbox" checked>{icon('paw')}Едем с собакой</label>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <dl class="lake-bill">
            <div><dt id="stay">14 000 ₽ × 2 ночи</dt><dd id="rental">28 000 ₽</dd></div>
            <div id="extra-charge" hidden><dt id="extra-stay"></dt><dd id="extra-price"></dd></div>
            <div id="pet-charge"><dt>За собаку</dt><dd>{money(d["pet"])}</dd></div>
            <div class="lake-all"><dt>За всю поездку</dt><dd id="bill">30 000 ₽</dd></div>
            <div><dt>Сейчас, 30%</dt><dd id="deposit">9 000 ₽</dd></div>
            <div><dt>При заселении</dt><dd id="rest">21 000 ₽</dd></div>
          </dl>
        </div>
      </div>
    </div>'''


def line_chart(d, old, now):
    cap = 90
    paths, labels = [], []
    for row in (old,now):
        pts = ' '.join(f'{100*(i+.5)/len(d["months"]):.4f},{100-v*100/cap:.4f}' for i,v in enumerate(row['site']))
        paths.append(f'<polyline vector-effect="non-scaling-stroke" points="{pts}"/>')
    for i,(month,a,b) in enumerate(zip(d['months'],old['site'],now['site'],strict=True)):
        labels.append(f'''<li><span>{month}</span>
          <div class="lake-point past{' below' if a <= b else ''}" style="--height:{100*a/cap:.4f}%"><b><span class="lake-sr">2025 год, </span>{a}</b></div>
          <div class="lake-point present{' below' if b < a else ''}" style="--height:{100*b/cap:.4f}%"><b><span class="lake-sr">2026 год, </span>{b}</b></div>
        </li>''')
    return f'''<figure class="lake-timeline" data-enter>
      <figcaption>Брони через сайт по месяцам</figcaption>
      <div class="lake-key" aria-hidden="true"><span>2026</span><span>2025</span></div>
      <div class="lake-axis">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">{''.join(paths)}</svg>
        <ol>{lines(labels)}</ol>
      </div>
    </figure>'''


def funnel(old, now):
    stages = [('Открыли карточку дома','visits','cards','от всех визитов'),
              ('Начали бронирование','cards','orders','от открывших карточку'),
              ('Внесли предоплату','orders','direct','от начавших оформление')]
    rows = []
    for label,start,end,base in stages:
        striped=[]
        for rec in (old,now):
            ratio=100*rec[end]/rec[start]
            striped.append(f'''<div class="lake-funnel-row">
              <span>{rec['year']}</span><div><i style="--portion:{ratio:.3f}%"></i></div>
              <b>{pct(round(ratio,1))}</b><span>{number(rec[end])} из {number(rec[start])}</span>
            </div>''')
        rows.append(f'<div><h3>{label}</h3><p>{base}</p>{lines(striped)}</div>')
    return f'<div class="lake-funnel" data-enter>{lines(rows)}</div>'


def economics(old, now, saved):
    pairs=[]
    for row in (old,now):
        pairs.append(f'''<div class="lake-money-row">
          <span>Сентябрь {row["year"]}</span>
          <i style="--portion:{100*row['commission']/old['commission']:.2f}%"></i>
          <strong>{money(row['commission'])}</strong>
        </div>''')
    return f'''<figure class="lake-money" data-enter>
      <figcaption>Комиссия за бронирования</figcaption>{lines(pairs)}
      <div class="lake-saved"><strong>{money(saved)}</strong><span>отель сэкономил на комиссии за сентябрь</span></div>
    </figure>'''


def calc(d, old, now, saved):
    controls=[]
    for key,label,lo,hi,step,val,kind in [
        ('moved','Брони с площадок на сайт',1,80,1,old['agent']-now['agent'],''),
        ('average','Средний чек',5000,100000,1000,d['bill'],' ₽'),
        ('percent','Комиссия площадки',5,30,1,d['fee'],'%')]:
        controls.append(f'''<div class="lake-slider"><label for="{key}">{label}</label>
          <output for="{key}">{number(val)}{kind}</output>
          <input type="range" min="{lo}" max="{hi}" step="{step}" value="{val}" id="{key}" data-suffix="{kind}">
        </div>''')
    return f'''<noscript><p>При 28 бронях, чеке 30 000 ₽ и комиссии 15% за месяц экономия составит 126 000 ₽.</p></noscript>
    <div class="lake-calculator" hidden>
      <div class="lake-ranges">{lines(controls)}</div>
      <div class="lake-balance">
        <p>Экономия на комиссии за месяц</p>
        <output id="budget" for="moved average percent" aria-live="polite">{money(saved)}</output>
        <p id="formula">28 × 30 000 ₽ × 15%</p>
        <button type="button" id="restore">{icon('reset')}Вернуть цифры отеля</button>
      </div>
    </div>'''


def text(*items):
    return ''.join(f'<p>{e(p)}</p>' for p in items)


def render(assets, shared):
    d = data('cases/demo')
    old, now = booking_stats(d)
    saved = old['commission'] - now['commission']
    links, chapters = [], []

    def chapter(key, label, heading, content):
        links.append(f'<a href="#{key}">{e(label)}</a>')
        chapters.append(component('case-chapter', anchor=key, heading=e(heading), content=content))


    chapter('task','Задача отеля','За одну бронь отель платил в среднем 4 500 ₽ комиссии',
        text('«12 у озера» — загородный отель на берегу Ладоги в Карелии. У собственника двенадцать домов, свой причал и постоянные гости. Даже те, кто уже отдыхал здесь и знал отель по имени, часто бронировали через посредников.',
             'В сентябре 2025 года из ста броней 76 пришли через агрегаторы. При среднем чеке 30 000 ₽ и комиссии 15% за один месяц площадкам заплатили 342 000 ₽.')+
        f'''<figure class="lake-spread"><img src="{photo('aerial')}" width="1536" height="1024" loading="lazy" alt="Лесные домики и причал загородного отеля на Ладоге">
        <figcaption>Одни дома стоят у самой воды, другие — выше на склоне. На старом сайте они отличались в основном номером и ценой за сутки.</figcaption></figure>'''+
        text('Владелец хотел сохранить поток новых гостей с площадок и дать тем, кто уже выбрал отель, удобный способ забронировать напрямую. Скидку за бронь на сайте решили не вводить.'))

    chapter('guest','Путь гостя','Двое взрослых, две ночи и собака',
        text('Мы открыли сайт с телефона после девяти вечера, когда администратор уже не отвечал. Попробовали найти дом на выходные с 18 по 20 сентября. С нами едет золотистый ретривер.')+
        f'''<div class="lake-guest">
          <img width="1536" height="1024" src="{photo('dog')}" loading="lazy" alt="Золотистый ретривер сидит на террасе у озера">
          <div><h3>Что хотелось узнать до оплаты</h3>
          <ul><li>Свободен ли дом у воды на наши даты?</li>
          <li>Можно ли с большой собакой?</li>
          <li>Сколько стоят обе ночи со всеми доплатами?</li></ul></div>
        </div>'''+
        text('Фотографии нам понравились. На странице дома мы нашли цену «от 9 500 ₽» и ссылку на прайс. Оказалось, что это стоимость буднего дня. Чтобы узнать цену на выходные и условия для гостей с собакой, нужно было отправить заявку и дождаться звонка. Только после разговора администратор присылал ссылку на предоплату.',
             'На площадке бронирования все три ответа были видны сразу. А ещё там можно было закрепить дом за собой в тот же вечер. Стало понятно, с чего начинать переделку.'))

    chapter('screens','Было и стало','Что изменилось на сайте',
        text('За двенадцать недель мы переделали сайт и связали его с календарём отеля. В мае открыли бронирование онлайн. Вот как теперь выглядит та же поездка с собакой.')+website_pair(d))

    chapter('booking','Стоимость поездки','Сколько спишут с карты сегодня?',
        text('Полную цену теперь видно до ввода номера телефона. Выберите дом, измените даты или укажите, что едете с собакой.')+booking(d)+
        text('За собаку отель берёт 2 000 ₽ один раз за поездку. Плата за питомца не меняется, если задержаться ещё на день. Начиная с воскресенья действует тариф буднего дня.')+
        f'''<aside class="lake-observation"><h3>Почему мы дважды меняли кнопку оплаты</h3>
        <p>После запуска гости всё ещё звонили и спрашивали, какую сумму спишут с карты. На экране было две цифры и кнопка «Перейти к оплате».</p>
        <p>Тогда мы вынесли предоплату на саму кнопку. Теперь при цене поездки 30 000 ₽ гость видит «Оплатить 9 000 ₽». Рядом указан остаток при заселении.</p>
        <a href="#screens" class="lake-return" data-checkout>Посмотреть экран оплаты {DOWN}</a></aside>''')

    chapter('integration','Как работает бронь','Как избежать двойной брони',
        text('Если гость выбирает последний свободный дом, важно, чтобы в эти же минуты его не забронировали на другой площадке. Для этого связали сайт с системой, в которой администраторы ведут календарь отеля.')+
        '''<ol class="case-steps">
          <li><h3>При выборе дат</h3><p>Сайт запрашивает свободные дома и тариф на каждую ночь. Если подходящих домов нет, предлагает ближайшие свободные выходные. Условия поездки сохраняются.</p></li>
          <li><h3>Пока гость платит</h3><p>Система повторно проверяет дом и на 15 минут снимает его с продажи во всех каналах. Если оплата не прошла, у гостя есть время повторить попытку. Затем дом снова становится доступным.</p></li>
          <li><h3>После оплаты</h3><p>Бронь появляется в календаре с пометкой «Сайт». На почту гостю приходят даты, адрес, схема проезда и условия отмены. Администратору не нужно вручную переносить данные из письма.</p></li>
        </ol>''')

    chapter('marketing','Поиск и реклама','Каждому запросу — свой первый экран',
        text('Раньше все объявления вели на главную. Посетителю, который искал дом с камином, приходилось открывать дома по очереди и рассматривать фотографии.',
             'Мы собрали частые вопросы гостей и сделали отдельные страницы под разные поездки. Их можно найти в поиске. На эти же страницы направили людей из рекламы. Выберите, что важно для отдыха.')+campaign(d)+
        text('В объявлениях перестали показывать минимальную цену буднего дня тем, кто ищет дом на выходные. В рекламе и на сайте гость видит один и тот же тариф.'))

    chapter('conversion','Где был рост','Стало проще дойти до оплаты',
        text('В сентябре 2025 года на сайт зашли 3 000 раз. В сентябре 2026-го — 3 200. Визитов прибавилось около 7%, а прямых броней стало втрое больше. Посмотрели, на каком шаге гости стали реже передумывать.')+funnel(old, now)+
        text('Заметнее всего изменились два шага. Карточку дома раньше открывали трое из десяти посетителей, теперь — каждый второй. Из тех, кто начал оформлять поездку, предоплату раньше вносили двое из десяти, теперь — трое.',
             'Доля визитов, которые закончились бронью, выросла с 0,8% до 2,25%. Брони считали по уникальным номерам в календаре отеля. Если гость повторял платёж, второй брони в отчёте не появлялось.'))

    chapter('season','Динамика','Сохранился ли рост после лета?',
        text('В апреле, до запуска, через сайт оформили на шесть броней меньше, чем годом ранее. В мае ситуация изменилась. Чтобы учесть сезонный спрос, сопоставили одни и те же месяцы двух лет.')+line_chart(d, old, now)+
        text('В августе на сайте оформили 82 брони. В сентябре — 72. Сезон пошёл на спад, но прямых броней всё равно было в три раза больше, чем в сентябре прошлого года.')+
        '''<aside class="lake-observation"><h3>Почему мы отдельно смотрели сентябрь</h3>
          <p>Летом свободные дома быстро заканчиваются. Даже отличный сайт не продаст ещё один дом, если все заняты. В сентябре оставались свободные даты, и было видно, как часто посетители доходят до оплаты.</p></aside>''')

    chapter('money','Деньги отеля','Сколько отель сэкономил на комиссии',
        text('На сайте стало на 48 броней больше. Получил ли отель 48 дополнительных поездок? Для ответа посмотрим, что произошло с бронированиями через площадки в том же месяце.')+
        '''<dl class="lake-deltas">
          <div><dt>Через сайт</dt><dd>+48</dd><dd class="lake-from">с 24 до 72</dd></div>
          <div><dt>Через площадки</dt><dd>−28</dd><dd class="lake-from">с 76 до 48</dd></div>
          <div><dt>Всего броней</dt><dd>+20</dd><dd class="lake-from">со 100 до 120</dd></div>
        </dl>'''+
        text('Всего у отеля прибавилось 20 броней. При среднем чеке 30 000 ₽ стоимость всех забронированных поездок выросла с 3 млн до 3,6 млн ₽.',
             'При этом через агрегаторы оформили на 28 броней меньше. Комиссия с каждой составляла 4 500 ₽. Умножаем 28 на 4 500 ₽ и получаем экономию за сентябрь.')+economics(old, now, saved)+
        text('В расчёте учли подтверждённые брони за вычетом отмен. Экономия касается только комиссии площадок. Чтобы узнать прибыль отеля, нужно дополнительно учесть затраты на проживание гостей, рекламу, оплату картой, разработку и обслуживание сайта.'))

    chapter('estimate','Ваш расчёт','Сколько вы можете сэкономить?',
        text('Сколько гостей, которые обычно бронируют через посредника, могли бы оформить поездку у вас на сайте? Укажите их число, средний чек и комиссию площадки.')+calc(d, old, now, saved)+
        text('Полученную сумму можно сравнить с расходами на привлечение и обслуживание прямых броней. Важно учесть и комиссии за онлайн-оплату, и стоимость сервиса бронирования.'))


    message = 'Здравствуйте! Хочу обсудить прямые бронирования на сайте своего отеля. Ссылка на сайт — '
    dest = data('components/offices')['telegram'] + '?text=' + quote(message, safe='')
    story = component('case-story', highlights=highlights(now, saved), comparison=comparison(old, now),
                      links=lines(links), chapters=lines(chapters), pitch=e(d['pitch']),
                      contact_url=e(dest), arrow=LINK_ARROW)
    accent, text_part = map(e, d['headline'])
    return render_page(DEMO_PAGE, assets, shared, project=d, theme=' lake-study',
                       headline=f'<em>{accent}</em> {text_part}', intro=d['intro'],
                       jump=f'<a class="case-jump" href="#outcome">К результатам {DOWN}</a>',
                       cover=gallery(d), story=story, back=prefix(DEMO_PAGE) + CASES_URL)
