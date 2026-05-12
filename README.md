# Forum Currency Calculator Widget Miniapp

Компактная widget-версия miniapp для экономического форума. Виджет можно встроить на сайт через iframe или открыть как отдельный статический `index.html`.

## Что внутри

- `index.html` - разметка виджета.
- `styles.css` - адаптивные стили под iframe/webview.
- `miniapp-sdk.js` - общий bridge для host-приложения и miniapp-платформы.
- `app.js` - логика валютного калькулятора.
- `manifest.json` - описание miniapp и поддерживаемого контракта.

## Интеграция

```html
<iframe
  src="https://example.com/forum-currency-calculator/index.html"
  width="100%"
  height="520"
  title="Forum Currency Calculator"
></iframe>
```

Miniapp поддерживает `standalone`, `launch_token` и `host_bridge`, как B2B Matchmaking:

```txt
https://example.com/forum-currency-calculator/index.html?launch_token=TOKEN&api_base=http://localhost:8086
```

## События

- `MINIAPP_READY`
- `MINIAPP_CONTEXT_REQUESTED`
- `MINIAPP_OPENED`
- `MINIAPP_RESIZE`
- `CURRENCY_CONVERSION_CALCULATED`
- `MINIAPP_CLOSE_REQUESTED`

Курсы внутри `app.js` являются индикативными demo-значениями. Для продакшена можно заменить источник на backend endpoint платформы и оставить тот же UI/SDK-контракт.
