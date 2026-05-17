import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const fixturePath = path.join(repoRoot, "tests", "fixtures", "dictionary.json");
const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "spikapotam-openai-unit-"));
const dictionaryPath = path.join(tempDir, "dictionary.json");

let app;
let appBaseUrl;
let mockOpenAiServer;
let mockOpenAiBaseUrl;
let realtimeRequestCount = 0;

before(async () => {
  mockOpenAiServer = createMockOpenAiServer();
  await new Promise((resolve) => mockOpenAiServer.listen(0, "127.0.0.1", resolve));
  mockOpenAiBaseUrl = `http://127.0.0.1:${mockOpenAiServer.address().port}`;

  process.env.DICTIONARY_PATH = dictionaryPath;
  process.env.OPENAI_API_KEY = "unit-test-key";
  process.env.OPENAI_BASE_URL = mockOpenAiBaseUrl;
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "0";
  process.env.OPENAI_FETCH_TIMEOUT_MS = "2000";
  process.env.REALTIME_FETCH_TIMEOUT_MS = "2000";

  await fs.copyFile(fixturePath, dictionaryPath);
  app = await import(`../../server.mjs?openai=${Date.now()}`);
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  appBaseUrl = `http://127.0.0.1:${app.server.address().port}`;
});

beforeEach(async () => {
  realtimeRequestCount = 0;
  await fs.copyFile(fixturePath, dictionaryPath);
});

after(async () => {
  if (app?.server.listening) {
    await new Promise((resolve, reject) =>
      app.server.close((error) => (error ? reject(error) : resolve()))
    );
  }
  if (mockOpenAiServer?.listening) {
    await new Promise((resolve, reject) =>
      mockOpenAiServer.close((error) => (error ? reject(error) : resolve()))
    );
  }
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("OpenAI-backed API", () => {
  test("создает сценарий, нормализует его и сохраняет для следующих запросов", async () => {
    const scenarioResponse = await postJson("/api/scenario", {});

    assert.equal(scenarioResponse.source.assistant, "Spikapotam");
    assert.equal(scenarioResponse.scenario.characterVoice, "marin");
    assert.equal(scenarioResponse.scenario.starterGreek, "γεια σου;");
    assert.equal(scenarioResponse.scenario.conversationPlan[0].assistantQuestionGreek, "γεια σου;");
    assert.equal(scenarioResponse.scenario.topicBrief, "Сцена в кофейне.");
    assert.deepEqual(
      scenarioResponse.scenario.targetWords.slice(0, 4),
      ["γεια", "σου", "σας", "καλημέρα"]
    );

    const progressResponse = await postJson("/api/scenario/progress", {
      scenarioId: scenarioResponse.id,
      currentStepIndex: 0,
      transcript: "γεια σου",
      recentDialogue: "Собеседник: γεια σου;"
    });

    assert.deepEqual(progressResponse, {
      currentStepIndex: 0,
      nextStepIndex: 1,
      completesCurrentStep: true,
      answerType: "answers_current_step",
      reason: "Ответ закрывает текущий шаг."
    });
  });

  test("импорт слов фильтрует дубли и сохраняет добавления", async () => {
    const result = await postJson("/api/words/import", { text: "μήλο και ναι" });

    assert.deepEqual(
      result.added.map((word) => [word.greek, word.russian, word.tag]),
      [["μήλο", "яблоко", "еда"]]
    );
    assert.equal(result.words[0].greek, "μήλο");

    const persisted = JSON.parse(await fs.readFile(dictionaryPath, "utf8"));
    assert.equal(persisted[0].greek, "μήλο");
  });

  test("перевод возвращает текст модели и прячет upstream-ошибки за публичным 502", async () => {
    const translated = await postJson("/api/translate", { text: "γεια σου" });
    assert.equal(translated.translation, "Привет.");

    const originalConsoleError = console.error;
    console.error = () => {};
    let failed;
    try {
      failed = await postRaw("/api/translate", { text: "fail-upstream" });
    } finally {
      console.error = originalConsoleError;
    }
    assert.equal(failed.status, 502);
    assert.equal(failed.body.error, "Не удалось перевести текст.");
  });

  test("assistant-help использует сохраненный сценарий", async () => {
    const scenarioResponse = await postJson("/api/scenario", {});
    const help = await postJson("/api/assistant-help", {
      scenarioId: scenarioResponse.id,
      assistantText: "γεια σου;",
      currentStepIndex: 0,
      recentDialogue: "Собеседник: γεια σου;"
    });

    assert.deepEqual(help, {
      source: { assistant: "Spikapotam" },
      explanationRu: "Собеседник здоровается.",
      replyRu: "Поздороваться в ответ.",
      replyGreek: "γεια σου"
    });
  });

  test("realtime session отправляет SDP и конфигурацию на OpenAI", async () => {
    const scenarioResponse = await postJson("/api/scenario", {});
    const response = await fetch(
      `${appBaseUrl}/api/realtime/session/${encodeURIComponent(scenarioResponse.id)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: "v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\n"
      }
    );

    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/sdp/);
    assert.equal(await response.text(), "v=0\r\nmock-answer\r\n");
    assert.equal(realtimeRequestCount, 1);
  });

  test("создание сценария требует минимум 20 слов", async () => {
    await fs.writeFile(
      dictionaryPath,
      JSON.stringify([{ greek: "γεια", russian: "привет" }], null, 2),
      "utf8"
    );

    const response = await postRaw("/api/scenario", {});
    assert.equal(response.status, 400);
    assert.match(response.body.error, /минимум 20/);
  });
});

function createMockOpenAiServer() {
  return http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/realtime/calls") {
      realtimeRequestCount += 1;
      const body = await readRawBody(req);
      assert.match(req.headers.authorization || "", /^Bearer unit-test-key$/);
      assert.match(body.toString("utf8"), /name="session"/);
      res.writeHead(200, {
        "Content-Type": "application/sdp",
        "Cache-Control": "no-store"
      });
      res.end("v=0\r\nmock-answer\r\n");
      return;
    }

    if (req.method !== "POST" || req.url !== "/responses") {
      sendJson(res, 404, { error: "not found" });
      return;
    }

    const body = JSON.parse((await readRawBody(req)).toString("utf8") || "{}");
    const userText = body.input?.findLast?.((item) => item.role === "user")?.content || "";
    if (String(userText).includes("fail-upstream")) {
      sendJson(res, 500, { error: "upstream failed" });
      return;
    }

    const schemaName = body?.text?.format?.name || "";
    if (schemaName === "greek_lesson_scenario") {
      sendJson(res, 200, { output_text: JSON.stringify(mockScenario()) });
      return;
    }
    if (schemaName === "greek_lesson_progress") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          completesCurrentStep: true,
          answerType: "answers_current_step",
          reason: "Ответ закрывает текущий шаг."
        })
      });
      return;
    }
    if (schemaName === "greek_dictionary_import") {
      sendJson(res, 200, {
        output_text: JSON.stringify({
          words: [
            { greek: "ναι", russian: "да", tag: "ответ" },
            { greek: "μήλο", russian: "яблоко", tag: "еда" }
          ]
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
  return {
    topicTitle: "Заказ в кофейне: утренний чай",
    topicBrief: "Сцена в кофейне. Собеседник говорит на русском.",
    characterName: "Мария",
    characterRole: "бариста",
    characterGender: "female",
    characterPersonality: "спокойная",
    learnerMission: "Заказать чай.",
    starterGreek: "άγνωστο;",
    conversationPlan: [
      {
        assistantMove: "Поздороваться.",
        assistantQuestionGreek: "γεια σου;",
        learnerTask: "Поздороваться.",
        completionSignal: "Ученик поздоровался."
      },
      {
        assistantMove: "Спросить напиток.",
        assistantQuestionGreek: "τσάι;",
        learnerTask: "Попросить чай.",
        completionSignal: "Ученик попросил чай."
      },
      {
        assistantMove: "Спросить количество.",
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
    targetWords: ["άγνωστο"],
    difficulty: "easy"
  };
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

async function postJson(pathname, payload) {
  const response = await fetch(`${appBaseUrl}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  assert.equal(response.status, 200);
  return response.json();
}

async function postRaw(pathname, payload) {
  const response = await fetch(`${appBaseUrl}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return {
    status: response.status,
    body: await response.json()
  };
}
