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
  await expect(page.locator("#readinessWordCount")).toHaveText("20");
  await expect(page.locator("#wordCount")).toHaveText("20");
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

  await page.getByLabel("Ваша цель необязательно").fill("Хочу спокойно заказать чай и уточнить количество");
  await page.getByRole("button", { name: /Магазин/ }).click();
  await page.getByLabel("Длительность").selectOption("12");
  await page.getByLabel("Больше").check();
  await page.getByLabel("Продуманный сюжет").check();
  await page.getByRole("button", { name: "Собрать мой урок" }).click();

  await expect(page.locator("#trainingTitle")).toContainText("Покупка в продуктовом магазине");
  await expect(page.locator("#characterName")).toHaveText("Мария");
  await expect(page.locator("#targetWordsList")).toContainText("τσάι");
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

  await expect(page.locator("#wordCount")).toHaveText("21");
  await expect(page.locator("#wordsList").getByText("μήλο", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Удалить μήλο" }).click();

  await expect(page.locator("#wordCount")).toHaveText("20");
  await expect(page.locator("#wordsList").getByText("μήλο", { exact: true })).toHaveCount(0);
});

test("сохраняет удобный мобильный поток без горизонтальной прокрутки", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(appBaseUrl);

  await expect(page.getByRole("heading", { name: /Что хотите сказать/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Собрать мой урок" })).toBeVisible();

  const setupLayout = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    createButtonTop: document.querySelector("#createScenarioButton")?.getBoundingClientRect().top || 0
  }));
  expect(setupLayout.scrollWidth).toBeLessThanOrEqual(setupLayout.width);
  expect(setupLayout.createButtonTop).toBeLessThan(1350);

  await page.getByRole("button", { name: "Собрать мой урок" }).click();
  await expect(page.getByRole("button", { name: "Начать урок" })).toBeVisible();
  const lessonLayout = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(lessonLayout.scrollWidth).toBeLessThanOrEqual(lessonLayout.width);
});

async function openContextDrawer(page, name) {
  const dialog = page.getByRole("dialog", { name: "Материалы" });
  if (!(await dialog.isVisible())) {
    await page.getByRole("button", { name: "Материалы" }).click();
  }
  await page.locator(`button[data-context-tab="${name}"]`).click();
}

function createMockOpenAiServer() {
  return http.createServer(async (req, res) => {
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
  return {
    topicTitle: `${topicFamily}: чай у стойки`,
    topicBrief: "Утро в маленькой кофейне, нужно заказать чай.",
    characterName: "Мария",
    characterRole: "бариста",
    characterGender: "женский",
    characterPersonality: "спокойная и внимательная",
    learnerMission: "Поздороваться, попросить чай и уточнить количество.",
    starterGreek: "γεια σου;",
    conversationPlan: [
      {
        assistantMove: "Поздороваться.",
        assistantQuestionGreek: "γεια σου;",
        learnerTask: "Поздороваться.",
        completionSignal: "Ученик поздоровался."
      },
      {
        assistantMove: "Уточнить напиток.",
        assistantQuestionGreek: "τσάι;",
        learnerTask: "Попросить чай.",
        completionSignal: "Ученик попросил чай."
      },
      {
        assistantMove: "Уточнить количество.",
        assistantQuestionGreek: "ένα;",
        learnerTask: "Назвать количество.",
        completionSignal: "Ученик назвал количество."
      },
      {
        assistantMove: "Закрыть заказ.",
        assistantQuestionGreek: "ευχαριστώ;",
        learnerTask: "Поблагодарить.",
        completionSignal: "Ученик поблагодарил."
      }
    ],
    targetWords: ["γεια", "σου", "τσάι", "ένα", "νερό", "καφέ", "ευχαριστώ", "παρακαλώ"],
    difficulty: "easy"
  };
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}
