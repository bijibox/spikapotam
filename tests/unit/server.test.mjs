import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const fixturePath = path.join(repoRoot, "tests", "fixtures", "dictionary.json");
const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "spikapotam-unit-"));
const dictionaryPath = path.join(tempDir, "dictionary.json");

process.env.DICTIONARY_PATH = dictionaryPath;
process.env.OPENAI_API_KEY = "";
process.env.HOST = "127.0.0.1";
process.env.PORT = "0";

const app = await import(`../../server.mjs?unit=${Date.now()}`);

let baseUrl;

before(async () => {
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  const address = app.server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

beforeEach(async () => {
  await fs.copyFile(fixturePath, dictionaryPath);
});

after(async () => {
  await new Promise((resolve, reject) => {
    app.server.close((error) => (error ? reject(error) : resolve()));
  });
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("словарные функции", () => {
  test("normalizeGreekWord делает сравнение устойчивым к регистру, ударениям и конечной сигме", () => {
    assert.equal(app.normalizeGreekWord(" Καλημέρας! "), "καλημερασ");
    assert.equal(app.normalizeGreekWord("ΤΣΆΙ;"), "τσαι");
    assert.equal(app.normalizeGreekWord("hello"), "");
  });

  test("normalizeKnownWords принимает разные имена полей, убирает дубли и нормализует счетчик", () => {
    const words = app.normalizeKnownWords([
      { el: "Γεια", ru: "привет", type: "этикет", spokenCount: "3" },
      { greek: "γεια", russian: "дубль", spokenCount: 10 },
      { word: "νερό", translation: "вода", usageCount: "-2" },
      ""
    ]);

    assert.equal(words.length, 2);
    assert.deepEqual(
      words.map((word) => [word.greek, word.russian, word.tag, word.spokenCount]),
      [
        ["Γεια", "привет", "этикет", 3],
        ["νερό", "вода", "", 0]
      ]
    );
    assert.ok(words.every((word) => Date.parse(word.addedAt)));
  });

  test("mergeDictionaryWords добавляет только новые нормализованные слова в начало списка", () => {
    const existing = [{ greek: "καλημέρα", russian: "доброе утро" }];
    const { added, words } = app.mergeDictionaryWords(existing, [
      { greek: "Καλημερα", russian: "дубль" },
      { greek: "νερό", russian: "вода", spokenCount: "4" },
      { greek: "τσάι", russian: "чай", spokenCount: "-1" }
    ]);

    assert.deepEqual(
      added.map((word) => [word.greek, word.spokenCount]),
      [
        ["νερό", 4],
        ["τσάι", 0]
      ]
    );
    assert.deepEqual(
      words.map((word) => word.greek),
      ["νερό", "τσάι", "καλημέρα"]
    );
  });

  test("incrementSpokenWordCounts считает отдельные слова и фразы без учета ударений", () => {
    const result = app.incrementSpokenWordCounts(
      [
        { greek: "καλημέρα", spokenCount: 1 },
        { greek: "ένα νερό", spokenCount: 0 },
        { greek: "νερό", spokenCount: 2 }
      ],
      "Καλημερα, θέλω ένα νερο και ένα νερό."
    );

    assert.deepEqual(result.updated, [
      { greek: "καλημέρα", increment: 1, spokenCount: 2 },
      { greek: "ένα νερό", increment: 2, spokenCount: 2 },
      { greek: "νερό", increment: 2, spokenCount: 4 }
    ]);
  });

  test("getUnknownGreekWords учитывает известные фразы как цельные выражения", () => {
    const vocabulary = app.buildKnownGreekVocabulary([
      { greek: "θέλω" },
      { greek: "ένα νερό" }
    ]);

    assert.deepEqual(app.getUnknownGreekWords("θέλω ένα νερό και καφέ", vocabulary), [
      "και",
      "καφέ"
    ]);
  });
});

describe("сценарии и промпты", () => {
  test("buildSafeStarter выбирает безопасное приветствие из словаря", () => {
    assert.equal(
      app.buildSafeStarter([{ greek: "γεια" }, { greek: "σου" }, { greek: "νερό" }]),
      "γεια σου;"
    );
    assert.equal(app.buildSafeStarter([{ greek: "νερό" }, { greek: "καφέ" }]), "");
  });

  test("normalizeConversationPlan не подменяет греческие вопросы вне словаря", () => {
    const knownWords = [
      { greek: "γεια" },
      { greek: "σου" },
      { greek: "ναι" },
      { greek: "ή" },
      { greek: "όχι" },
      { greek: "ευχαριστώ" },
      { greek: "πόσο" }
    ];
    const scenario = {
      conversationPlan: [
        {
          assistantMove: "Начать",
          assistantQuestionGreek: "άγνωστο;",
          learnerTask: "Поздороваться",
          completionSignal: "Есть приветствие"
        },
        {
          assistantMove: "Спросить",
          assistantQuestionGreek: "ναι ή όχι;",
          learnerTask: "Ответить",
          completionSignal: "Ответ дан"
        },
        {
          assistantMove: "Финал",
          assistantQuestionGreek: "ευχαριστώ;",
          learnerTask: "Поблагодарить",
          completionSignal: "Финал"
        },
        {
          assistantMove: "Цена",
          assistantQuestionGreek: "πόσο;",
          learnerTask: "Спросить цену",
          completionSignal: "Цена"
        }
      ]
    };

    const plan = app.normalizeConversationPlan(scenario, knownWords);

    assert.equal(plan.length, 4);
    assert.equal(plan[0].assistantQuestionGreek, "άγνωστο;");
    assert.equal(plan[1].assistantQuestionGreek, "ναι ή όχι;");
  });

  test("винный сценарий без κρασί в активном словаре не проходит проверку", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords, "Заказ вина");
    draft.topicTitle = "Заказ вина: выбор напитка к ужину";
    draft.topicBrief = "Вечер в кафе, нужно заказать вино к ужину.";
    draft.learnerMission = "Поздороваться и заказать вино к еде.";

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(
      validation.errors.some((error) => error.code === "mission_key_word_not_in_dictionary")
    );
  });

  test("греческий вопрос собеседника не может говорить от лица ученика", async () => {
    const knownWords = [
      ...(await app.readDictionary()),
      { greek: "καλησπέρα" },
      { greek: "τι" },
      { greek: "πίνω" }
    ];
    const draft = makeValidScenarioDraft(knownWords);
    draft.starterGreek = "καλησπέρα σας τι πίνω;";
    draft.conversationPlan[0].assistantQuestionGreek = "καλησπέρα σας τι πίνω;";

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(
      validation.errors.some((error) => error.code === "assistant_question_wrong_perspective")
    );
  });

  test("cleanScenarioBrief удаляет инструкции говорить по-русски", () => {
    assert.equal(
      app.cleanScenarioBrief("Вы в кафе. Собеседник говорит по-русски. Нужно купить чай.", "Кафе"),
      "Вы в кафе. Нужно купить чай."
    );
    assert.equal(app.cleanScenarioBrief("Говорить на русском.", "Кафе"), "Кафе");
  });

  test("пол собеседника нормализуется и влияет на голос", () => {
    assert.equal(app.normalizeCharacterGender("male"), "мужской");
    assert.equal(app.normalizeCharacterGender("женщина"), "женский");
    assert.equal(app.selectRealtimeVoice({ characterGender: "male" }), "cedar");
    assert.equal(app.selectRealtimeVoice({ characterGender: "female" }), "marin");
  });

  test("buildRealtimeTurnDetection по умолчанию слушает терпеливо и не создаёт ответы сам", () => {
    assert.deepEqual(app.buildRealtimeTurnDetection(), {
      type: "semantic_vad",
      eagerness: "low",
      create_response: false,
      interrupt_response: true
    });
  });

  test("buildRealtimeTurnDetection поддерживает server_vad с настраиваемой тишиной", () => {
    assert.deepEqual(
      app.buildRealtimeTurnDetection({ type: "server_vad", silenceDurationMs: 3000 }),
      {
        type: "server_vad",
        silence_duration_ms: 3000,
        create_response: false,
        interrupt_response: true
      }
    );
  });

  test("normalizeLessonBrief ограничивает пользовательские настройки безопасными значениями", () => {
    const lessonBrief = app.normalizeLessonBrief({
      topicFamily: "Несуществующая тема",
      goal: `  ${"я".repeat(220)}  `,
      difficulty: "hard",
      durationMinutes: 9,
      supportMode: "strict",
      generationMode: "unknown",
      preferredStepCount: 99
    });

    assert.equal(lessonBrief.topicFamily, "");
    assert.equal(lessonBrief.goal.length, 180);
    assert.equal(lessonBrief.difficulty, "easy");
    assert.equal(lessonBrief.durationMinutes, 8);
    assert.equal(lessonBrief.supportMode, "balanced");
    assert.equal(lessonBrief.generationMode, "fast");
    assert.equal(lessonBrief.dialogueMode, "free");
    assert.equal(lessonBrief.preferredStepCount, 6);
    assert.equal(app.normalizeLessonBrief({ preferredStepCount: "" }).preferredStepCount, 5);
  });

  test("выбор темы исключает недавнюю выполнимую семью", async () => {
    const knownWords = await app.readDictionary();
    const selected = app.selectScenarioTopicFamily(knownWords, [
      {
        topicFamily: "Заказ в кофейне",
        topicTitle: "Заказ в кофейне: прошлый урок",
        category: "food",
        focusConcepts: ["τσαι"]
      }
    ]);

    assert.notEqual(selected, "Заказ в кофейне");
    assert.equal(app.isTopicFamilyFeasible(selected, knownWords), true);
  });

  test("видимый выбор A или B обязан принимать оба варианта", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords);
    const choice = draft.conversationPlan[1];
    choice.assistantQuestionGreek = "καφέ ή τσάι;";
    choice.slots[0].promptGreek = "καφέ ή τσάι;";
    choice.slots[0].acceptedGreek = ["καφέ"];

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(validation.errors.some((error) => error.code === "choice_slot_missing_option"));
  });

  test("короткий ответ на выбор принимается и переводит к недостающей детали", async () => {
    const knownWords = await app.readDictionary();
    const goals = [
      {
        id: "order",
        labelRu: "Заказать кофе и воду.",
        required: true,
        slots: [
          {
            id: "drink",
            labelRu: "выбрать напиток",
            required: true,
            promptGreek: "καφέ ή τσάι;",
            acceptedGreek: ["καφέ", "τσάι"]
          },
          {
            id: "water",
            labelRu: "назвать воду",
            required: true,
            promptGreek: "νερό;",
            acceptedGreek: ["νερό"]
          }
        ],
        exampleRepliesGreek: ["καφέ και νερό παρακαλώ"]
      }
    ];
    const result = app.sanitizeScenarioTurnAssessment({
      parsed: {
        turnKind: "answer",
        dialogueAction: "follow_user",
        understoodIntentRu: "Выбран кофе.",
        goalUpdates: [],
        nextFocusGoalId: "order",
        assistantReplyGreek: "καφέ ή τσάι;",
        assistantReplyRu: "Кофе или чай?",
        introducedPhrase: { greek: "", russian: "" },
        review: {
          languageVerdict: "natural",
          taskVerdict: "not_applicable",
          whatWorkedRu: "Ответ естественный.",
          correctionRu: "",
          betterGreek: "καφέ παρακαλώ",
          explanationRu: "Выбран кофе.",
          missingCriteriaRu: []
        }
      },
      scenario: { starterGreek: "καφέ ή τσάι;" },
      knownWords,
      turnId: "turn-1",
      goals,
      progress: { activeGoalId: "order", coveredSlotsByGoal: {} },
      transcript: "Καφέ παρακαλώ.",
      recentDialogue: "Собеседник: καφέ ή τσάι;\nПользователь: Καφέ παρακαλώ."
    });

    assert.deepEqual(result.goalUpdates, [{ goalId: "order", coveredSlotIds: ["drink"] }]);
    assert.equal(result.review.languageVerdict, "natural");
    assert.equal(result.review.taskVerdict, "partial");
    assert.equal(result.assistantReplyGreek, "νερό;");
  });

  test("ответ собеседника допускает только одну объявленную новую фразу", async () => {
    const knownWords = await app.readDictionary();
    const goals = [
      {
        id: "chat",
        labelRu: "Продолжить знакомство.",
        required: false,
        slots: [
          {
            id: "hello",
            labelRu: "поздороваться",
            required: false,
            promptGreek: "γεια σου;",
            acceptedGreek: ["γεια"]
          }
        ],
        exampleRepliesGreek: ["γεια σου"]
      }
    ];
    const parsed = {
      turnKind: "new_direction",
      dialogueAction: "follow_user",
      understoodIntentRu: "Продолжить знакомство.",
      goalUpdates: [],
      nextFocusGoalId: "chat",
      assistantReplyGreek: "τι κάνεις;",
      assistantReplyRu: "Как дела?",
      introducedPhrase: { greek: "τι κάνεις", russian: "как дела" },
      review: {
        languageVerdict: "natural",
        taskVerdict: "not_applicable",
        whatWorkedRu: "Ответ понятен.",
        correctionRu: "",
        betterGreek: "",
        explanationRu: "",
        missingCriteriaRu: []
      }
    };

    const result = app.sanitizeScenarioTurnAssessment({
      parsed,
      scenario: { starterGreek: "γεια σου;" },
      knownWords,
      turnId: "turn-new-phrase",
      goals,
      progress: { activeGoalId: "chat", coveredSlotsByGoal: {} },
      transcript: "γεια σου",
      recentDialogue: "Собеседник: γεια σου;\nПользователь: γεια σου"
    });

    assert.equal(result.assistantReplyGreek, "τι κάνεις;");
    assert.deepEqual(result.introducedPhrase, { greek: "τι κάνεις", russian: "как дела" });
  });

  test("не кофейная тема не проходит с напиточным набором целей", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(
      knownWords,
      "Поиск дороги к пляжу, аптеке или остановке"
    );

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(validation.errors.some((error) => error.code === "topic_vocabulary_mismatch"));
  });

  test("realtime получает только контракт точного озвучивания", async () => {
    const knownWords = await app.readDictionary();
    const scenario = makeValidScenarioDraft(knownWords);
    const instructions = app.buildRealtimeInstructions(scenario, knownWords, {
      topicFamily: "Заказ в кофейне",
      goal: "Уверенно попросить чай",
      difficulty: "easy",
      durationMinutes: 5,
      supportMode: "guided",
      dialogueMode: "guided",
      preferredStepCount: 4
    });

    assert.match(instructions, /Режим разговора: guided/);
    assert.match(instructions, /произнеси её дословно один раз/i);
    assert.doesNotMatch(instructions, /строгий план/i);
  });

  test("finish_scenario отклоняет draft с неизвестными греческими словами", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords);
    draft.conversationPlan[1].assistantQuestionGreek = "άγνωστο;";

    const tools = app.createScenarioAgentToolExecutor({ draft, knownWords });
    const result = tools.finish_scenario();

    assert.equal(result.ok, false);
    assert.equal(result.errors[0].code, "unknown_greek_word");
    assert.equal(result.errors[0].path, "conversationPlan[1].assistantQuestionGreek");
  });

  test("starterGreek и первый вопрос плана должны совпадать", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords);
    draft.starterGreek = "καλημέρα;";

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(validation.errors.some((error) => error.code === "starter_plan_mismatch"));
  });

  test("targetWords меньше 5 блокируют финал", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords);
    draft.targetWords = ["γεια", "σου", "τσάι"];

    const tools = app.createScenarioAgentToolExecutor({ draft, knownWords });
    const result = tools.finish_scenario();

    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => error.code === "invalid_target_words_length"));
  });

  test("prompt-инструкции в русских полях становятся blocking error", async () => {
    const knownWords = await app.readDictionary();
    const draft = makeValidScenarioDraft(knownWords);
    draft.topicBrief = "Сцена в кофейне. Собеседник говорит по-русски.";

    const validation = app.validateScenarioDraft(draft, knownWords);

    assert.equal(validation.ok, false);
    assert.ok(
      validation.errors.some((error) =>
        error.code.startsWith("forbidden_instruction_in_topic_brief")
      )
    );
  });

  test("agent generation делает restart при повторяющихся validation errors", async () => {
    const knownWords = await app.readDictionary();
    const events = [];

    await assert.rejects(
      app.generateScenarioWithAgent(knownWords, (event) => events.push(event), {
        maxRestarts: 1,
        maxFixCycles: 2,
        maxToolCalls: 20,
        transportRetries: 0,
        topicFamily: "Заказ в кофейне",
        callAgent: async ({ draft }) => makeRepeatingInvalidToolCalls(draft.topicFamily)
      }),
      /Не удалось создать сценарий/
    );

    assert.ok(events.some((event) => event.type === "restart_started"));
    assert.ok(events.some((event) => event.reason === "repeated_validation_errors"));
  });

  test("withOptionalReasoning выключает reasoning только явными отключающими значениями", () => {
    assert.deepEqual(app.withOptionalReasoning({ model: "x" }, "off"), { model: "x" });
    assert.deepEqual(app.withOptionalReasoning({ model: "x" }, "low"), {
      model: "x",
      reasoning: { effort: "low" }
    });
  });
});

describe("защита и HTTP API", () => {
  test("resolvePublicPath запрещает выход из public", () => {
    assert.throws(() => app.resolvePublicPath("/../server.mjs"), /Доступ к файлу запрещён/);
    assert.match(app.resolvePublicPath("/"), /public[/\\]index\.html$/);
  });

  test("enforceSameOriginRequest блокирует cross-site и чужой Origin", () => {
    assert.throws(
      () => app.enforceSameOriginRequest({ headers: { "sec-fetch-site": "cross-site" } }),
      /другого сайта/
    );
    assert.throws(
      () =>
        app.enforceSameOriginRequest({
          headers: { origin: "http://evil.test", host: "localhost:5173" }
        }),
      /другого источника/
    );
    assert.doesNotThrow(() =>
      app.enforceSameOriginRequest({
        headers: { origin: "http://localhost:5173", host: "localhost:5173" }
      })
    );
  });

  test("GET /api/status и /api/words возвращают состояние без OpenAI", async () => {
    const status = await getJson("/api/status");
    const words = await getJson("/api/words");

    assert.deepEqual(status, {
      ok: true,
      hasOpenAIKey: false,
      assistantName: "Spikapotam"
    });
    assert.equal(words.words.length, 23);
  });

  test("POST /api/words/spoken обновляет счетчики в файле словаря", async () => {
    const result = await postJson("/api/words/spoken", {
      transcript: "καλημερα, ναι και ναι"
    });

    assert.deepEqual(result.updated, [
      { greek: "καλημέρα", increment: 1, spokenCount: 1 },
      { greek: "ναι", increment: 2, spokenCount: 2 },
      { greek: "και", increment: 1, spokenCount: 1 }
    ]);

    const persisted = JSON.parse(await fs.readFile(dictionaryPath, "utf8"));
    assert.equal(persisted.find((word) => word.greek === "ναι").spokenCount, 2);
  });

  test("POST /api/words/remove удаляет слово нормализованно", async () => {
    const result = await postJson("/api/words/remove", { greek: "ΚΑΛΗΜΕΡΑ" });

    assert.equal(result.words.length, 22);
    assert.equal(result.words.some((word) => word.greek === "καλημέρα"), false);
  });

  test("POST API блокирует cross-site до выполнения обработчика", async () => {
    const response = await fetch(`${baseUrl}/api/words/spoken`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site"
      },
      body: JSON.stringify({ transcript: "ναι" })
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.match(body.error, /другого сайта/);
  });

  test("некорректный JSON и запросы без ключа возвращают понятные ошибки", async () => {
    const malformed = await fetch(`${baseUrl}/api/words/spoken`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{"
    });
    const malformedBody = await malformed.json();
    assert.equal(malformed.status, 400);
    assert.match(malformedBody.error, /Некорректный JSON/);

    const translation = await postRaw("/api/translate", { text: "γεια" });
    assert.equal(translation.status, 401);
    assert.match(translation.body.error, /ключ OpenAI/);
  });

  test("static слой отдает index, HEAD без тела и 404 для отсутствующего файла", async () => {
    const page = await fetch(`${baseUrl}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Spikapotam · Разговорный греческий/);

    const head = await fetch(`${baseUrl}/styles.css`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");

    const missing = await fetch(`${baseUrl}/missing.js`);
    assert.equal(missing.status, 404);
  });
});

async function getJson(pathname) {
  const response = await fetch(`${baseUrl}${pathname}`);
  assert.equal(response.status, 200);
  return response.json();
}

async function postJson(pathname, payload) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  assert.equal(response.status, 200);
  return response.json();
}

async function postRaw(pathname, payload) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return {
    status: response.status,
    body: await response.json()
  };
}

function makeValidScenarioDraft(knownWords, topicFamily = "Заказ в кофейне") {
  const draft = app.createEmptyScenarioDraft({
    runId: "unit-run",
    attempt: 1,
    seed: "unit-seed",
    topicFamily,
    knownWords
  });
  Object.assign(draft, {
    topicTitle: `${topicFamily}: чай у стойки`,
    topicBrief: "Утро в маленькой кофейне, нужно заказать чай.",
    characterName: "Мария",
    characterRole: "бариста",
    characterGender: "женский",
    characterPersonality: "спокойная и внимательная",
    learnerMission: "Поздороваться, попросить чай и уточнить количество.",
    starterGreek: "γεια σου;",
    conversationPlan: [
      makeGoalStep("goal-1", {
        assistantMove: "Поздороваться и открыть заказ.",
        assistantQuestionGreek: "γεια σου;",
        learnerTask: "Поздороваться.",
        completionSignal: "Ученик поздоровался.",
        acceptedGreek: ["γεια"],
        exampleGreek: "γεια σου"
      }),
      makeGoalStep("goal-2", {
        assistantMove: "Уточнить напиток.",
        assistantQuestionGreek: "τσάι;",
        learnerTask: "Попросить чай.",
        completionSignal: "Ученик попросил чай.",
        acceptedGreek: ["τσάι"],
        exampleGreek: "θέλω τσάι"
      }),
      makeGoalStep("goal-3", {
        assistantMove: "Уточнить количество.",
        assistantQuestionGreek: "ένα;",
        learnerTask: "Назвать количество.",
        completionSignal: "Ученик назвал количество.",
        acceptedGreek: ["ένα"],
        exampleGreek: "ένα"
      }),
      makeGoalStep("goal-4", {
        assistantMove: "Закрыть заказ.",
        assistantQuestionGreek: "ευχαριστώ;",
        learnerTask: "Поблагодарить.",
        completionSignal: "Ученик поблагодарил.",
        acceptedGreek: ["ευχαριστώ"],
        exampleGreek: "ευχαριστώ"
      })
    ],
    targetWords: ["γεια", "σου", "καλημέρα", "ευχαριστώ", "ναι", "τσάι", "ένα", "θέλω"],
    difficulty: "easy"
  });
  return draft;
}

function makeGoalStep(id, step) {
  const { acceptedGreek, exampleGreek, ...base } = step;
  return {
    ...base,
    id,
    required: true,
    slots: [
      {
        id: `${id}-main`,
        labelRu: step.learnerTask,
        required: true,
        promptGreek: step.assistantQuestionGreek,
        acceptedGreek
      }
    ],
    exampleRepliesGreek: [exampleGreek]
  };
}

function makeRepeatingInvalidToolCalls(topicFamily) {
  const valid = makeValidScenarioDraft(
    [
      { greek: "γεια" },
      { greek: "σου" },
      { greek: "σας" },
      { greek: "καλημέρα" },
      { greek: "ευχαριστώ" },
      { greek: "ναι" },
      { greek: "όχι" },
      { greek: "τσάι" },
      { greek: "ένα" }
    ],
    topicFamily
  );
  return [
    {
      name: "set_topic",
      arguments: {
        topicTitle: valid.topicTitle,
        topicBrief: valid.topicBrief,
        difficulty: valid.difficulty
      }
    },
    {
      name: "set_character",
      arguments: {
        characterName: valid.characterName,
        characterRole: valid.characterRole,
        characterGender: valid.characterGender,
        characterPersonality: valid.characterPersonality
      }
    },
    { name: "set_learner_mission", arguments: { learnerMission: valid.learnerMission } },
    { name: "set_starter_greek", arguments: { starterGreek: valid.starterGreek } },
    { name: "set_conversation_plan", arguments: { steps: valid.conversationPlan } },
    { name: "set_target_words", arguments: { targetWords: ["γεια", "σου", "τσάι"] } }
  ];
}
