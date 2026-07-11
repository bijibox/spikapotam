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
let directScenarioRequestCount = 0;
let scenarioAgentRequestCount = 0;
let scenarioAgentMode = "valid";
let latestScenarioAgentRequest = null;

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
  process.env.SCENARIO_AGENT_MAX_RESTARTS = "1";
  process.env.SCENARIO_AGENT_MAX_FIX_CYCLES = "2";
  process.env.SCENARIO_AGENT_MAX_TOOL_CALLS = "20";
  process.env.SCENARIO_AGENT_TRANSPORT_RETRIES = "0";

  await fs.copyFile(fixturePath, dictionaryPath);
  app = await import(`../../server.mjs?openai=${Date.now()}`);
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  appBaseUrl = `http://127.0.0.1:${app.server.address().port}`;
});

beforeEach(async () => {
  realtimeRequestCount = 0;
  directScenarioRequestCount = 0;
  scenarioAgentRequestCount = 0;
  scenarioAgentMode = "valid";
  latestScenarioAgentRequest = null;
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
    assert.match(scenarioResponse.scenario.topicTitle, /: чай у стойки$/);
    assert.equal(scenarioResponse.scenario.topicBrief, "Утро в маленькой кофейне, нужно заказать чай.");
    assert.equal(latestScenarioAgentRequest.model, "gpt-5.6-luna");
    assert.equal(latestScenarioAgentRequest.reasoning.effort, "medium");
    assert.equal(latestScenarioAgentRequest.service_tier, "priority");
    assert.equal("temperature" in latestScenarioAgentRequest, false);
    assert.deepEqual(
      scenarioResponse.scenario.targetWords.slice(0, 4),
      ["γεια", "σου", "τσάι", "ένα"]
    );
    assert.equal(directScenarioRequestCount, 0);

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
      deviationType: "none",
      shouldReanchor: false,
      reanchorQuestion: "",
      partialCredit: 1,
      reason: "Ответ закрывает текущий шаг."
    });
  });

  test("передает нормализованный lesson brief в запрос агента", async () => {
    const scenarioResponse = await postJson("/api/scenario", {
      topicFamily: "  заказ В кофейне ",
      goal: "  Попросить чай без перехода на русский  ",
      difficulty: "MEDIUM",
      durationMinutes: "12",
      supportMode: "GUIDED",
      preferredStepCount: 6
    });

    assert.deepEqual(scenarioResponse.lessonBrief, {
      topicFamily: "Заказ в кофейне",
      goal: "Попросить чай без перехода на русский",
      difficulty: "medium",
      durationMinutes: 12,
      supportMode: "guided",
      generationMode: "fast",
      preferredStepCount: 6
    });

    const userPrompt =
      latestScenarioAgentRequest.input.findLast((item) => item.role === "user")?.content || "";
    assert.match(userPrompt, /Normalized lesson brief:/);
    assert.match(userPrompt, /"topicFamily": "Заказ в кофейне"/);
    assert.match(userPrompt, /"goal": "Попросить чай без перехода на русский"/);
    assert.match(userPrompt, /"difficulty": "medium"/);
    assert.match(userPrompt, /"durationMinutes": 12/);
    assert.match(userPrompt, /"supportMode": "guided"/);
    assert.match(userPrompt, /"generationMode": "fast"/);
    assert.match(userPrompt, /"preferredStepCount": 6/);
    assert.match(userPrompt, /Creative direction for this attempt/);
    assert.match(userPrompt, /"suggestedCharacterName":/);
  });

  test("режим продуманного сюжета использует Terra high", async () => {
    const scenarioResponse = await postJson("/api/scenario", {
      generationMode: "thoughtful"
    });

    assert.equal(scenarioResponse.lessonBrief.generationMode, "thoughtful");
    assert.equal(latestScenarioAgentRequest.model, "gpt-5.6-terra");
    assert.equal(latestScenarioAgentRequest.reasoning.effort, "high");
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

  test("невалидный agent draft не сохраняется в scenarioStore", async () => {
    const beforeSize = app.getScenarioStoreSize();
    scenarioAgentMode = "invalid";

    const originalConsoleError = console.error;
    console.error = () => {};
    let response;
    try {
      response = await postRaw("/api/scenario", {});
    } finally {
      console.error = originalConsoleError;
    }

    assert.equal(response.status, 502);
    assert.match(response.body.error, /Не удалось создать сценарий/);
    assert.equal(app.getScenarioStoreSize(), beforeSize);
    assert.equal(directScenarioRequestCount, 0);
  });

  test("исчерпанная квота OpenAI не маскируется под ошибку плана и не ретраится", async () => {
    scenarioAgentMode = "quota";

    const originalConsoleError = console.error;
    console.error = () => {};
    let response;
    try {
      response = await postRaw("/api/scenario", {});
    } finally {
      console.error = originalConsoleError;
    }

    assert.equal(response.status, 502);
    assert.match(response.body.error, /Квота OpenAI исчерпана/);
    assert.equal(scenarioAgentRequestCount, 1);
  });
});

function createMockOpenAiServer() {
  return http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/realtime/calls") {
      realtimeRequestCount += 1;
      const body = await readRawBody(req);
      assert.match(req.headers.authorization || "", /^Bearer unit-test-key$/);
      const bodyText = body.toString("utf8");
      assert.match(bodyText, /name="session"/);
      assert.match(bodyText, /"type":"semantic_vad"/);
      assert.match(bodyText, /"eagerness":"low"/);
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
    if (Array.isArray(body.tools) && body.tools.some((tool) => tool.name === "set_topic")) {
      scenarioAgentRequestCount += 1;
      latestScenarioAgentRequest = body;
      if (scenarioAgentMode === "quota") {
        sendJson(res, 429, {
          error: {
            message: "quota exceeded",
            type: "insufficient_quota",
            code: "insufficient_quota"
          }
        });
        return;
      }
      sendJson(res, 200, {
        output: mockScenarioAgentOutput(body, scenarioAgentMode)
      });
      return;
    }
    if (schemaName === "greek_lesson_scenario") {
      directScenarioRequestCount += 1;
      sendJson(res, 500, { error: "direct scenario generation is disabled in tests" });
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
  return makeMockScenario("Заказ в кофейне");
}

function mockScenarioAgentOutput(body, mode) {
  const userText = body.input?.findLast?.((item) => item.role === "user")?.content || "";
  const topicFamily =
    String(userText).match(/Chosen topic family for this run: ([^\n]+)/)?.[1]?.trim() ||
    "Заказ в кофейне";
  const scenario = makeMockScenario(topicFamily);
  if (mode === "invalid") {
    scenario.targetWords = ["γεια", "σου", "τσάι"];
  }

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
    characterPersonality: "спокойная",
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
    targetWords: ["γεια", "σου", "τσάι", "ένα", "νερό", "καφέ", "ευχαριστώ", "παρακαλώ"],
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
