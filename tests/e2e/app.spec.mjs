import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const fixturePath = path.join(repoRoot, "tests", "fixtures", "dictionary.json");
const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "spikapotam-e2e-"));
const dictionaryPath = path.join(tempDir, "dictionary.json");

let appModule;
let appBaseUrl;
let mockOpenAiServer;
let mockOpenAiBaseUrl;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  mockOpenAiServer = createMockOpenAiServer();
  await new Promise((resolve) => mockOpenAiServer.listen(0, "127.0.0.1", resolve));
  mockOpenAiBaseUrl = `http://127.0.0.1:${mockOpenAiServer.address().port}`;

  process.env.DICTIONARY_PATH = dictionaryPath;
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_BASE_URL = mockOpenAiBaseUrl;
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "0";
  process.env.OPENAI_FETCH_TIMEOUT_MS = "2000";
  process.env.SCENARIO_AGENT_MAX_RESTARTS = "1";
  process.env.SCENARIO_AGENT_MAX_FIX_CYCLES = "2";
  process.env.SCENARIO_AGENT_MAX_TOOL_CALLS = "20";
  process.env.SCENARIO_AGENT_TRANSPORT_RETRIES = "0";

  await fs.copyFile(fixturePath, dictionaryPath);
  appModule = await import(`../../server.mjs?e2e=${Date.now()}`);
  await new Promise((resolve) => appModule.server.listen(0, "127.0.0.1", resolve));
  appBaseUrl = `http://127.0.0.1:${appModule.server.address().port}`;
});

test.beforeEach(async () => {
  await fs.copyFile(fixturePath, dictionaryPath);
});

test.afterAll(async () => {
  if (appModule?.server.listening) {
    await new Promise((resolve, reject) =>
      appModule.server.close((error) => (error ? reject(error) : resolve()))
    );
  }
  if (mockOpenAiServer?.listening) {
    await new Promise((resolve, reject) =>
      mockOpenAiServer.close((error) => (error ? reject(error) : resolve()))
    );
  }
  await fs.rm(tempDir, { recursive: true, force: true });
});

test("загружает словарь и фильтрует список слов", async ({ page }) => {
  await page.goto(appBaseUrl);

  await expect(page.getByRole("heading", { name: /Что хотите сказать по-гречески увереннее/ })).toBeVisible();
  await expect(page.locator("#voiceDetail")).toHaveText("Сервис готов");
  await expect(page.locator("#readinessStatus")).toHaveText("Можно начинать");
  await expect(page.locator("#readinessWordCount")).toHaveText("23");
  await expect(page.locator("#wordCount")).toHaveText("23");
  await expect(page.getByRole("button", { name: /Удивите меня/ })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByLabel("Быстрый сюжет")).toBeChecked();
  await openContextDrawer(page, "words");
  await expect(page.getByText("καλημέρα")).toBeVisible();

  await page.getByPlaceholder("Найти слово или перевод").fill("чай");

  await expect(page.getByText("τσάι")).toBeVisible();
  await expect(page.getByText("νερό")).toHaveCount(0);
});

test("собирает персональный урок и автоматически готовит первую попытку", async ({ page }) => {
  await page.goto(appBaseUrl);

  await page.getByLabel("Ваша цель необязательно").fill("Хочу спокойно купить хлеб и уточнить количество");
  await page.getByRole("button", { name: /Магазин/ }).click();
  await page.getByLabel("Длительность").selectOption("12");
  await page.getByLabel("Больше").check();
  await page.getByLabel("По шагам").check();
  await page.getByLabel("Продуманный сюжет").check();
  await page.getByRole("button", { name: "Собрать мой урок" }).click();

  await expect(page.locator("#trainingTitle")).toContainText("Покупка в продуктовом магазине");
  await expect(page.locator("#characterName")).toHaveText("Мария");
  await expect(page.locator("#targetWordsList")).toContainText("ψωμί");
  await expect(page.locator("#learnerChecklist li")).toHaveCount(4);
  await expect(page.locator("#currentStepTitle")).toHaveText("Поздороваться.");
  await expect(page.locator("#trainingSummary")).toContainText("12 минут");
  await expect(page.locator("#assistantTranscript")).toHaveText("γεια σου;");
  await expect(page.locator("#currentStepQuestion")).toHaveText("Поздоровайтесь коротко.");
  await expect(page.getByRole("button", { name: "Начать урок" })).toBeEnabled();

  await openContextDrawer(page, "plan");
  await expect(page.locator("#trainingList")).toContainText("Попытка 1 · готов к старту · 0/4 шагов · 0 записей");
  await page.getByRole("button", { name: "Закрыть материалы" }).click();

  const translateButton = page.locator("#translateAssistantButton");
  await expect(translateButton).toBeEnabled();
  await translateButton.click();

  await expect(page.locator("#assistantTranslation")).toHaveText("Привет.");
});

test("позволяет быстро пересобрать урок без отдельного шага создания тренировки", async ({ page }) => {
  await page.goto(appBaseUrl);

  await page.getByRole("button", { name: "Собрать мой урок" }).click();
  await expect(page.getByRole("button", { name: "Начать урок" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Новый урок" })).toBeVisible();

  await page.getByRole("button", { name: "Новый урок" }).click();
  await expect(page.getByRole("heading", { name: /Что хотите сказать/ })).toBeVisible();
  await expect(page.getByLabel("Ваша цель необязательно")).toHaveValue("");
  await expect(page.getByRole("button", { name: /Удивите меня/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Свободно")).toBeChecked();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("spikapotam.recentScenarios.v1") || "[]").length)
  ).toBeGreaterThan(0);
  await page.getByRole("button", { name: /В городе/ }).click();
  await page.getByRole("button", { name: "Собрать мой урок" }).click();

  await expect(page.locator("#trainingTitle")).toContainText("Поиск дороги");
  await expect(page.getByRole("button", { name: "Начать урок" })).toBeEnabled();
  await openContextDrawer(page, "plan");
  await expect(page.locator("#trainingList")).toContainText("Попытка 1");
  await expect(page.locator("#trainingList")).not.toContainText("Попытка 2");
});

test("импортирует новое слово и удаляет его из активного словаря", async ({ page }) => {
  await page.goto(appBaseUrl);

  await openContextDrawer(page, "words");
  await page.getByPlaceholder("Например: μήλο, θέλω νερό").fill("μήλο");
  await page.getByRole("button", { name: "Добавить слова" }).click();

  await expect(page.locator("#wordCount")).toHaveText("24");
  await expect(page.locator("#wordsList").getByText("μήλο", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Удалить μήλο" }).click();

  await expect(page.locator("#wordCount")).toHaveText("23");
  await expect(page.locator("#wordsList").getByText("μήλο", { exact: true })).toHaveCount(0);
});

test("сохраняет удобный мобильный поток без горизонтальной прокрутки", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(appBaseUrl);

  await expect(page.getByRole("heading", { name: /Что хотите сказать/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Собрать мой урок" })).toBeVisible();

  const setupLayout = await page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    createButtonTop: document.querySelector("#createScenarioButton")?.getBoundingClientRect().top || 0
  }));
  expect(setupLayout.scrollWidth).toBeLessThanOrEqual(setupLayout.width);
  expect(setupLayout.createButtonTop).toBeLessThan(setupLayout.height * 2);

  await page.getByRole("button", { name: "Собрать мой урок" }).click();
  await expect(page.getByRole("button", { name: "Начать урок" })).toBeVisible();
  const lessonLayout = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(lessonLayout.scrollWidth).toBeLessThanOrEqual(lessonLayout.width);
});

test("показывает разбор голосовой реплики сразу в свободном разговоре", async ({ page }) => {
  await installFakeRealtime(page);
  await page.goto(appBaseUrl);
  await page.getByRole("button", { name: /Кафе/ }).click();
  await page.getByRole("button", { name: "Собрать мой урок" }).click();

  await expect(page.locator("#trainingProgressPill")).toHaveText("Свободный разговор");
  await page.getByRole("button", { name: "Начать урок" }).click();
  await expect(page.locator("#assistantTranscript")).toHaveText("γεια σου;");

  await page.evaluate(() => {
    window.__fakeRealtimeChannel.emit({
      type: "conversation.item.input_audio_transcription.completed",
      transcript: "γεια σου"
    });
  });
  await expect(page.getByRole("button", { name: "Я закончил" })).toBeEnabled();
  await page.getByRole("button", { name: "Я закончил" }).click();

  await expect(page.locator("#latestTurnReview")).toBeVisible();
  await expect(page.locator("#latestTurnReview")).toContainText("Язык: естественно");
  await expect(page.locator("#latestTurnReview")).toContainText("Задача: выполнена");
  await expect(page.locator("#assistantTranscript")).toHaveText("τσάι;");

  await page.evaluate(() => {
    window.__fakeRealtimeChannel.emit({
      type: "conversation.item.input_audio_transcription.completed",
      transcript: "ναι"
    });
  });
  await expect(page.getByRole("button", { name: "Я закончил" })).toBeEnabled();
  await page.getByRole("button", { name: "Я закончил" }).click();
  await expect(page.locator("#latestTurnReview")).toContainText("Язык: естественно");

  await page.locator(".journal-workspace").evaluate((element) => {
    element.open = true;
  });
  await expect(page.locator(".chat-message--learner .chat-review")).toHaveCount(2);
});

async function openContextDrawer(page, name) {
  const dialog = page.getByRole("dialog", { name: "Материалы" });
  if (!(await dialog.isVisible())) {
    await page.getByRole("button", { name: "Материалы" }).click();
  }
  await page.locator(`button[data-context-tab="${name}"]`).click();
}

async function installFakeRealtime(page) {
  await page.addInitScript(() => {
    class FakeDataChannel extends EventTarget {
      constructor() {
        super();
        this.readyState = "connecting";
        this.responseSerial = 0;
      }

      emit(payload) {
        this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(payload) }));
      }

      open() {
        this.readyState = "open";
        this.dispatchEvent(new Event("open"));
      }

      send(raw) {
        const event = JSON.parse(raw);
        if (event.type !== "response.create") return;
        const responseId = `response-${++this.responseSerial}`;
        const metadata = event.response?.metadata || {};
        const instructions = event.response?.instructions || "";
        const reply = instructions.match(/Точная реплика:\s*([^\n]+)/u)?.[1]?.trim() || "γεια σου;";
        queueMicrotask(() => {
          this.emit({ type: "response.created", response: { id: responseId, metadata } });
          this.emit({
            type: "response.output_audio_transcript.done",
            response_id: responseId,
            item_id: `item-${responseId}`,
            transcript: reply
          });
          this.emit({
            type: "response.done",
            response: {
              id: responseId,
              metadata,
              output: [
                {
                  id: `item-${responseId}`,
                  content: [{ type: "audio", transcript: reply }]
                }
              ]
            }
          });
        });
      }

      close() {
        this.readyState = "closed";
        this.dispatchEvent(new Event("close"));
      }
    }

    class FakePeerConnection extends EventTarget {
      constructor() {
        super();
        this.connectionState = "new";
      }

      createDataChannel() {
        const channel = new FakeDataChannel();
        window.__fakeRealtimeChannel = channel;
        return channel;
      }

      addTrack() {}
      async createOffer() {
        return { type: "offer", sdp: "v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\n" };
      }
      async setLocalDescription() {}
      async setRemoteDescription() {
        this.connectionState = "connected";
        window.__fakeRealtimeChannel.open();
      }
      close() {
        this.connectionState = "closed";
      }
    }

    Object.defineProperty(window, "RTCPeerConnection", { value: FakePeerConnection });
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => ({
          getTracks: () => [{ stop() {} }]
        })
      }
    });
  });
}

function createMockOpenAiServer() {
  return http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/realtime/calls") {
      await readRawBody(req);
      res.writeHead(200, { "Content-Type": "application/sdp" });
      res.end("v=0\r\nmock-answer\r\n");
      return;
    }
    if (req.method !== "POST" || req.url !== "/responses") {
      sendJson(res, 404, { error: "not found" });
      return;
    }

    const body = await readJsonBody(req);
    const schemaName = body?.text?.format?.name || "";
    if (Array.isArray(body.tools) && body.tools.some((tool) => tool.name === "set_topic")) {
      sendJson(res, 200, {
        output: mockScenarioAgentOutput(body)
      });
      return;
    }

    if (schemaName === "greek_lesson_scenario") {
      sendJson(res, 500, { error: "direct scenario generation is disabled in tests" });
      return;
    }

    if (schemaName === "greek_dictionary_import") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          words: [{ greek: "μήλο", russian: "яблоко", tag: "еда" }]
        })
      });
      return;
    }

    if (schemaName === "greek_lesson_progress") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          completesCurrentStep: true,
          answerType: "answers_current_step",
          deviationType: "none",
          shouldReanchor: false,
          reanchorQuestion: "",
          partialCredit: 1,
          reason: "Ответ закрывает шаг."
        })
      });
      return;
    }

    if (schemaName === "greek_lesson_turn") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          turnKind: "answer",
          dialogueAction: "follow_user",
          understoodIntentRu: "Ученик ответил.",
          goalUpdates: [{ goalId: "goal-1", coveredSlotIds: ["goal-1-main"] }],
          nextFocusGoalId: "goal-2",
          assistantReplyGreek: "τσάι;",
          assistantReplyRu: "Чай?",
          introducedPhrase: { greek: "", russian: "" },
          review: {
            languageVerdict: "natural",
            taskVerdict: "complete",
            whatWorkedRu: "Ответ понятен и уместен.",
            correctionRu: "",
            betterGreek: "γεια σου",
            explanationRu: "Ответ относится к вопросу.",
            missingCriteriaRu: []
          }
        })
      });
      return;
    }

    if (schemaName === "greek_assistant_help") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          explanationRu: "Собеседник здоровается.",
          replyRu: "Поздороваться в ответ.",
          replyGreek: "γεια σου"
        })
      });
      return;
    }

    sendJson(res, 200, { output_text: "Привет." });
  });
}

function mockScenario() {
  return makeMockScenario("Заказ в кофейне");
}

function mockScenarioAgentOutput(body) {
  const userText = body.input?.findLast?.((item) => item.role === "user")?.content || "";
  const topicFamily =
    String(userText).match(/Chosen topic family for this run: ([^\n]+)/)?.[1]?.trim() ||
    "Заказ в кофейне";
  const scenario = makeMockScenario(topicFamily);
  return [
    toolCall("set_topic", {
      topicTitle: scenario.topicTitle,
      topicBrief: scenario.topicBrief,
      difficulty: scenario.difficulty
    }),
    toolCall("set_character", {
      characterName: scenario.characterName,
      characterRole: scenario.characterRole,
      characterGender: scenario.characterGender,
      characterPersonality: scenario.characterPersonality
    }),
    toolCall("set_learner_mission", {
      learnerMission: scenario.learnerMission
    }),
    toolCall("set_starter_greek", {
      starterGreek: scenario.starterGreek
    }),
    toolCall("set_conversation_plan", {
      steps: scenario.conversationPlan
    }),
    toolCall("set_target_words", {
      targetWords: scenario.targetWords
    })
  ];
}

function toolCall(name, args) {
  return {
    type: "function_call",
    call_id: `call_${name}`,
    name,
    arguments: JSON.stringify(args)
  };
}

function makeMockScenario(topicFamily) {
  const variants = {
    "Покупка в продуктовом магазине": {
      suffix: "хлеб в небольшом магазине",
      brief: "Нужно купить хлеб и назвать количество.",
      role: "продавец",
      mission: "Поздороваться, попросить хлеб и назвать количество.",
      focus: "ψωμί",
      prompt: "ψωμί;",
      task: "Попросить хлеб.",
      example: "θέλω ψωμί",
      targetWords: ["γεια", "σου", "ψωμί", "θέλω", "ένα", "ευχαριστώ", "παρακαλώ"]
    },
    "Поиск дороги к пляжу, аптеке или остановке": {
      suffix: "дорога в городе",
      brief: "Нужно спросить дорогу и уточнить направление.",
      role: "прохожая",
      mission: "Поздороваться и спросить дорогу.",
      focus: "πού",
      prompt: "πού;",
      task: "Спросить дорогу.",
      example: "πού δρόμος",
      targetWords: ["γεια", "σου", "πού", "δρόμος", "πάω", "ευχαριστώ", "παρακαλώ"]
    },
    "Заказ в кофейне": {
      suffix: "чай у стойки",
      brief: "Нужно заказать чай и назвать количество.",
      role: "бариста",
      mission: "Поздороваться, попросить чай и назвать количество.",
      focus: "τσάι",
      prompt: "τσάι;",
      task: "Попросить чай.",
      example: "θέλω τσάι",
      targetWords: ["γεια", "σου", "τσάι", "θέλω", "ένα", "ευχαριστώ", "παρακαλώ"]
    }
  };
  const variant =
    variants[topicFamily] ||
    (/рынк/u.test(topicFamily)
      ? variants["Покупка в продуктовом магазине"]
      : variants["Заказ в кофейне"]);
  return {
    topicTitle: `${topicFamily}: ${variant.suffix}`,
    topicBrief: variant.brief,
    characterName: "Мария",
    characterRole: variant.role,
    characterGender: "женский",
    characterPersonality: "спокойная и внимательная",
    learnerMission: variant.mission,
    starterGreek: "γεια σου;",
    conversationPlan: [
      makeMockGoal("goal-1", {
        assistantMove: "Поздороваться.",
        assistantQuestionGreek: "γεια σου;",
        learnerTask: "Поздороваться.",
        completionSignal: "Ученик поздоровался.",
        acceptedGreek: ["γεια"],
        exampleGreek: "γεια σου"
      }),
      makeMockGoal("goal-2", {
        assistantMove: "Продолжить разговор по теме.",
        assistantQuestionGreek: variant.prompt,
        learnerTask: variant.task,
        completionSignal: "Ученик выразил основную просьбу.",
        acceptedGreek: [variant.focus],
        exampleGreek: variant.example
      }),
      makeMockGoal("goal-3", {
        assistantMove: "Уточнить количество.",
        assistantQuestionGreek: "ένα;",
        learnerTask: "Назвать количество.",
        completionSignal: "Ученик назвал количество.",
        acceptedGreek: ["ένα"],
        exampleGreek: "ένα"
      }),
      makeMockGoal("goal-4", {
        assistantMove: "Закрыть заказ.",
        assistantQuestionGreek: "ευχαριστώ;",
        learnerTask: "Поблагодарить.",
        completionSignal: "Ученик поблагодарил.",
        acceptedGreek: ["ευχαριστώ"],
        exampleGreek: "ευχαριστώ"
      })
    ],
    targetWords: variant.targetWords,
    difficulty: "easy"
  };
}

function makeMockGoal(id, step) {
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

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}
