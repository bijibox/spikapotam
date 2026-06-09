# Spikapotam

Локальное приложение для голосовой практики греческого языка:

- сценарий практики заранее готовит Spikapotam;
- голосовая тренировка работает через локальный backend;
- собеседник говорит только по-гречески;
- журнал тренировки показывает реплики собеседника и ученика, перевод каждой реплики и разбор речи ученика;
- активный словарь хранится в `data/dictionary.json`;
- новые греческие слова из речи попадают в очередь добавления, а кнопка `Добавить слова` обрабатывает их через Spikapotam.

## Запуск

1. Создайте `.env` на основе `.env.example`.
2. Укажите `OPENAI_API_KEY`.
3. Запустите:

```bash
npm run dev
```

Откройте `http://localhost:5173`.

## Тесты

```bash
npm run test:unit
npm run test:e2e
npm test
```

E2E-тесты запускают приложение с временным словарём и мок-сервером OpenAI, поэтому реальные API-вызовы не выполняются.

## Настройки

```bash
HOST=127.0.0.1
PORT=5173
SCENARIO_MODEL=gpt-5.5
SCENARIO_REASONING_EFFORT=medium
SCENARIO_SERVICE_TIER=priority
SCENARIO_TEMPERATURE=1.35
WORD_IMPORT_MODEL=gpt-5.4-mini
WORD_IMPORT_REASONING_EFFORT=none
WORD_IMPORT_MAX_OUTPUT_TOKENS=2400
TRANSLATION_MODEL=gpt-5.4-mini
TRANSLATION_REASONING_EFFORT=none
TRANSLATION_MAX_OUTPUT_TOKENS=160
ASSISTANT_HELP_MODEL=gpt-5.4-mini
ASSISTANT_HELP_REASONING_EFFORT=none
ASSISTANT_HELP_MAX_OUTPUT_TOKENS=520
REALTIME_FEMALE_VOICE=marin
REALTIME_MALE_VOICE=cedar
REALTIME_VAD_TYPE=semantic_vad
REALTIME_VAD_EAGERNESS=low
REALTIME_VAD_SILENCE_MS=2500
```

API key используется только сервером. Браузер не получает ключ.

При создании сценария Spikapotam выбирает пол собеседника. Голосовая тренировка берёт
`REALTIME_FEMALE_VOICE` для женского собеседника и `REALTIME_MALE_VOICE` для мужского.

## Определение конца реплики

Ученику нужны длинные паузы, поэтому распознавание конца реплики настроено терпеливо:

- `REALTIME_VAD_TYPE` — `semantic_vad` (по умолчанию) или `server_vad`;
- `REALTIME_VAD_EAGERNESS` — для `semantic_vad`: `low` (по умолчанию, ждёт дольше), `medium`, `high`, `auto`;
- `REALTIME_VAD_SILENCE_MS` — для `server_vad`: длительность тишины в миллисекундах до конца реплики (по умолчанию 2500).

Дополнительно клиент склеивает куски распознанной речи: после паузы у ученика есть
ещё ~2,5 секунды, чтобы продолжить фразу, прежде чем собеседник начнёт отвечать.

## Активный словарь

Файл активного словаря: `data/dictionary.json`.

Приложение читает его через backend. Добавление, удаление и счётчики произнесённых слов в интерфейсе сразу обновляют этот файл.

Для импорта слов используется отдельная быстрая модель `WORD_IMPORT_MODEL`. Чтобы не передавать профиль reasoning, установите `WORD_IMPORT_REASONING_EFFORT=off`; любое другое значение будет передано как `reasoning.effort`.

Для переводов используется отдельная быстрая модель `TRANSLATION_MODEL`.
Для подсказки «Что это значит» используется `ASSISTANT_HELP_MODEL`; если переменная не задана, берётся модель перевода.
