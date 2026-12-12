# От поиска до покупки

Исходники ролика и девяти иллюстраций страницы [«Комплексный интернет-маркетинг»](../../docs/pages/complex-marketing.md). На сайте используются готовые MP4 и WebP. Для обычной сборки сайта и редактирования текста этот этап не нужен.

- [armchair.mjs](armchair.mjs) строит модель кресла, обивку и освещение в Three.js.
- [story.mjs](story.mjs) собирает восемь сцен, четыре схемы задач и пять иллюстраций для шкалы. Переходы заданы в секундах в массиве `times`. При изменении длительности обновите `hero.video.duration` в [данных страницы](../services/complex-marketing.json).
- [render.cjs](render.cjs) готовит ракурсы кресла в Chromium, накладывает графику и текст с локальным Onest и передаёт кадры в FFmpeg. Параметры видео — 960 × 1200, 30 кадров в секунду, H.264 без звука.

Для рендера нужны Node.js, Chromium из Playwright и FFmpeg с libx264. Если `ffmpeg` отсутствует в PATH, укажите путь к нему в переменной окружения `FFMPEG`.

```powershell
Set-Location tools/marketing-film
npm install --no-package-lock
npx playwright install chromium
npm run render
```

Только иллюстрации и постер можно собрать командой `npm run render -- --stills`. Результат сохраняется в `.tmp/marketing-film/` от корня проекта. После проверки перенесите изменённые файлы в `assets/service-marketing/` и выполните из корня `python -B tools/site.py` для обновления версий ресурсов.
