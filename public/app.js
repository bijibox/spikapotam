const els = {
  newConversationButton: document.querySelector("#newConversationButton"),
  startButton: document.querySelector("#startButton"),
  stopButton: document.querySelector("#stopButton"),
  clearFeedbackButton: document.querySelector("#clearFeedbackButton"),
  resetWordsButton: document.querySelector("#resetWordsButton"),
  addWordButton: document.querySelector("#addWordButton"),
  wordImportInput: document.querySelector("#wordImportInput"),
  wordSearchInput: document.querySelector("#wordSearchInput"),
  wordCount: document.querySelector("#wordCount"),
  wordsList: document.querySelector("#wordsList"),
  feedbackList: document.querySelector("#feedbackList"),
  scenarioGenerationPanel: document.querySelector("#scenarioGenerationPanel"),
  generationStatus: document.querySelector("#generationStatus"),
  generationAttempt: document.querySelector("#generationAttempt"),
  generationSteps: document.querySelector("#generationSteps"),
  generationErrors: document.querySelector("#generationErrors"),
  characterName: document.querySelector("#characterName"),
  characterRole: document.querySelector("#characterRole"),
  topicTitle: document.querySelector("#topicTitle"),
  learnerMission: document.querySelector("#learnerMission"),
  targetWordsList: document.querySelector("#targetWordsList"),
  learnerChecklist: document.querySelector("#learnerChecklist"),
  currentStepPanel: document.querySelector("#currentStepPanel"),
  currentStepTitle: document.querySelector("#currentStepTitle"),
  currentStepQuestion: document.querySelector("#currentStepQuestion"),
  currentStepReason: document.querySelector("#currentStepReason"),
  routeMode: document.querySelector("#routeMode"),
  addNeededWordsButton: document.querySelector("#addNeededWordsButton"),
  voiceState: document.querySelector("#voiceState"),
  voiceDetail: document.querySelector("#voiceDetail"),
  userTranscript: document.querySelector("#userTranscript"),
  assistantTranscript: document.querySelector("#assistantTranscript"),
  assistantTranslation: document.querySelector("#assistantTranslation"),
  translateAssistantButton: document.querySelector("#translateAssistantButton"),
  remoteAudio: document.querySelector("#remoteAudio"),
  voiceOrbit: document.querySelector(".voice-orbit")
};

const COPY = {
  buttons: {
    createScenario: "Создать сценарий",
    addWords: "Добавить слова",
    startPractice: "Начать",
    showTranslation: "Перевод",
    hideTranslation: "Скрыть перевод",
    showMeaning: "Что это значит",
    showSuggestedReply: "Что сказать?",
    showGreekReply: "Перевод",
    hideHint: "Скрыть"
  },
  status: {
    inactive: "Ожидает запуска",
    connecting: "Подключение",
    live: "Идёт тренировка",
    listening: "Слушает",
    processing: "Обрабатывает",
    completed: "Сценарий завершён"
  }
};

const EMPTY_TRANSCRIPT = "Ожидает реплику";
const REALTIME_RESPONSE_TIMEOUT_MS = 90_000;
const JOURNAL_ENTRY_LIMIT = 100;
const CACHE_ENTRY_LIMIT = 200;
const FIXED_ASSISTANT_WORDS = ["δεν", "καταλαβαίνω"];

const state = {
  words: [],
  scenario: null,
  scenarioGeneration: {
    runId: "",
    active: false,
    attempt: 0,
    status: "",
    events: [],
    validationErrors: [],
    partialDraft: null,
    restartCount: 0
  },
  pc: null,
  dc: null,
  localStream: null,
  creatingScenario: false,
  startingRealtime: false,
  loadingDictionary: false,
  importingWords: false,
  translatingAssistant: false,
  translatingJournalEntryIds: new Set(),
  removingWordKeys: new Set(),
  modelRequestCount: 0,
  realtimeSessionSerial: 0,
  stoppingRealtime: false,
  realtimeResponseInFlight: false,
  activeRealtimeResponseId: "",
  activeRealtimeRequest: null,
  realtimeResponseQueue: [],
  realtimeRequestsById: new Map(),
  realtimeResponseTimer: null,
  responseMeta: new Map(),
  journalEntries: new Map(),
  audioEntries: new Map(),
  audioTranscriptBuffers: new Map(),
  reviewEntries: new Map(),
  planStepIndex: 0,
  planStepStatuses: [],
  planProgressSerial: 0,
  activeTurnId: 0,
  lastPlanProgress: null,
  routeMode: "scenario",
  deviationCount: 0,
  lastBlockingReason: "",
  lastReanchorQuestion: "",
  pendingScenarioWords: [],
  assistantTranslationSource: "",
  assistantTranslationText: "",
  assistantTranslationPending: null,
  assistantTranslationFailed: false,
  translationCache: new Map(),
  assistantHelpCache: new Map(),
  scenarioFinished: false,
  finalReplyRequested: false
};

init();

async function init() {
  bindEvents();
  refreshStatus();
  await loadDictionary();
}

function bindEvents() {
  els.newConversationButton.addEventListener("click", createScenarioWithProgress);
  els.startButton.addEventListener("click", startRealtime);
  els.stopButton.addEventListener("click", stopRealtime);
  els.clearFeedbackButton.addEventListener("click", () => {
    if (isModelBusy()) return;
    els.feedbackList.replaceChildren();
    state.responseMeta.clear();
    state.realtimeRequestsById.clear();
    state.journalEntries.clear();
    state.audioEntries.clear();
    state.audioTranscriptBuffers.clear();
    state.reviewEntries.clear();
    state.translationCache.clear();
    state.assistantHelpCache.clear();
  });
  els.resetWordsButton.addEventListener("click", () => loadDictionary());
  els.addWordButton.addEventListener("click", addWordsFromImport);
  els.addNeededWordsButton.addEventListener("click", addWordsFromImport);
  els.translateAssistantButton.addEventListener("click", toggleAssistantTranslation);
  els.wordImportInput.addEventListener("keydown", submitWordOnShortcut);
  els.wordImportInput.addEventListener("input", syncControls);
  els.wordSearchInput.addEventListener("input", renderWords);
  syncControls();
}

function hasRealtimeSession() {
  return Boolean(state.pc || state.dc || state.localStream);
}

function isRealtimeResponseBusy() {
  return Boolean(
    state.realtimeResponseInFlight ||
      state.activeRealtimeResponseId ||
      state.realtimeResponseQueue.length
  );
}

function isModelBusy() {
  return state.modelRequestCount > 0 || isRealtimeResponseBusy();
}

async function withModelRequest(task) {
  state.modelRequestCount += 1;
  syncControls();
  try {
    return await task();
  } finally {
    state.modelRequestCount = Math.max(0, state.modelRequestCount - 1);
    syncControls();
  }
}

function syncControls() {
  const modelBusy = isModelBusy();
  const realtimeActive = hasRealtimeSession();

  els.newConversationButton.disabled =
    state.creatingScenario || state.startingRealtime || modelBusy;
  els.newConversationButton.setAttribute("aria-busy", String(state.creatingScenario));
  els.newConversationButton.textContent = state.creatingScenario
    ? state.scenarioGeneration.status || "Создаю сценарий"
    : COPY.buttons.createScenario;

  els.startButton.disabled = state.startingRealtime || realtimeActive || modelBusy;
  els.startButton.setAttribute("aria-busy", String(state.startingRealtime));
  els.startButton.textContent = state.startingRealtime
    ? COPY.status.connecting
    : COPY.buttons.startPractice;

  els.stopButton.disabled = !(state.startingRealtime || realtimeActive);
  els.clearFeedbackButton.disabled = modelBusy;

  els.resetWordsButton.disabled = state.loadingDictionary || state.importingWords || modelBusy;
  els.resetWordsButton.setAttribute("aria-busy", String(state.loadingDictionary));
  els.resetWordsButton.textContent = state.loadingDictionary ? "Обновление" : "Обновить список";

  els.addWordButton.disabled =
    state.importingWords || state.loadingDictionary || modelBusy || !els.wordImportInput.value.trim();
  els.addWordButton.setAttribute("aria-busy", String(state.importingWords));
  els.addWordButton.textContent = state.importingWords ? "Добавление" : COPY.buttons.addWords;
  els.addNeededWordsButton.hidden = !state.pendingScenarioWords.length;
  els.addNeededWordsButton.disabled =
    state.importingWords ||
    state.loadingDictionary ||
    modelBusy ||
    !els.wordImportInput.value.trim();
  els.addNeededWordsButton.setAttribute("aria-busy", String(state.importingWords));
  els.addNeededWordsButton.textContent = state.importingWords
    ? "Добавление"
    : "Добавить и продолжить";

  updateAssistantTranslationButton(modelBusy);
  syncJournalTranslationButtons(modelBusy);
  syncJournalHelpButtons(modelBusy);
  syncWordRemoveButtons(modelBusy);
}

function syncJournalTranslationButtons(modelBusy = isModelBusy()) {
  for (const entry of state.journalEntries.values()) {
    updateJournalTranslationButton(entry, modelBusy);
  }
}

function syncJournalHelpButtons(modelBusy = isModelBusy()) {
  for (const entry of state.journalEntries.values()) {
    updateJournalHelpButton(entry, modelBusy);
  }
}

function syncWordRemoveButtons(modelBusy = isModelBusy()) {
  const dictionaryBusy = state.loadingDictionary || state.importingWords || modelBusy;
  for (const button of els.wordsList.querySelectorAll("[data-word-key]")) {
    const removing = state.removingWordKeys.has(button.dataset.wordKey);
    button.disabled = dictionaryBusy || removing;
    button.setAttribute("aria-busy", String(removing));
  }
}

async function refreshStatus() {
  try {
    const status = await getJson("/api/status");
    els.voiceDetail.textContent = status.hasOpenAIKey
      ? "Сервис готов"
      : "Ключ OpenAI не настроен";
  } catch (error) {
    addFeedback("Ошибка", error.message, "error");
  }
}

async function createScenarioWithProgress(options = {}) {
  const { stopActiveSession = true, allowWhileStarting = false } = options;
  if (state.creatingScenario || (!allowWhileStarting && state.startingRealtime) || isModelBusy()) {
    return false;
  }

  state.creatingScenario = true;
  resetScenarioGeneration();
  state.scenarioGeneration.active = true;
  state.scenarioGeneration.status = "Создаю сценарий";
  renderScenarioGenerationPanel();
  syncControls();
  if (stopActiveSession) stopRealtime();
  try {
    addFeedback("Сценарий", "Запускаю генерацию сценария.");
    const result = await withModelRequest(() => streamScenarioGeneration());
    state.scenario = result;
    resetPlanProgress(result.scenario);
    renderScenario(result.scenario);
    addFeedback(
      "Сценарий",
      [
        result.scenario.topicTitle,
        `Собеседник: ${result.scenario.characterName}, ${result.scenario.characterRole}`,
        formatCharacterGender(result.scenario.characterGender)
          ? `Пол: ${formatCharacterGender(result.scenario.characterGender)}`
          : "",
        result.scenario.characterVoice ? `Голос: ${result.scenario.characterVoice}` : ""
      ]
        .filter(Boolean)
        .join("\n")
    );
    state.scenarioGeneration.status = "Сценарий готов";
    state.scenarioGeneration.active = false;
    renderScenarioGenerationPanel();
    return true;
  } catch (error) {
    addFeedback("Не удалось создать сценарий", error.message, "error");
    state.scenarioGeneration.status = "Ошибка генерации";
    state.scenarioGeneration.active = false;
    renderScenarioGenerationPanel();
    return false;
  } finally {
    state.creatingScenario = false;
    syncControls();
  }
}

const createScenario = createScenarioWithProgress;

async function streamScenarioGeneration() {
  const response = await fetch("/api/scenario", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson"
    },
    body: "{}"
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || response.statusText);
  }
  if (!response.body) {
    throw new Error("Сервер не вернул поток генерации.");
  }

  let finalPayload = null;
  await readNdjsonStream(response, (event) => {
    const payload = handleScenarioGenerationEvent(event);
    if (payload) finalPayload = payload;
  });

  if (!finalPayload) {
    throw new Error("Генерация завершилась без готового сценария.");
  }
  return finalPayload;
}

async function readNdjsonStream(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    let newlineIndex = buffer.indexOf("\n");
    while (newlineIndex >= 0) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (line) onEvent(JSON.parse(line));
      newlineIndex = buffer.indexOf("\n");
    }
    if (done) break;
  }

  const tail = buffer.trim();
  if (tail) onEvent(JSON.parse(tail));
}

function handleScenarioGenerationEvent(event) {
  state.scenarioGeneration.events.push(event);
  if (state.scenarioGeneration.events.length > 80) {
    state.scenarioGeneration.events.shift();
  }
  if (event.runId) state.scenarioGeneration.runId = event.runId;
  if (event.attempt) state.scenarioGeneration.attempt = event.attempt;
  if (event.label) state.scenarioGeneration.status = event.label;
  if (event.draft) {
    state.scenarioGeneration.partialDraft = event.draft;
    renderPartialScenarioDraft(event.draft);
  }

  if (event.type === "run_started") {
    state.scenarioGeneration.status = event.label || "Создаю сценарий";
  }
  if (event.type === "attempt_started") {
    state.scenarioGeneration.validationErrors = [];
  }
  if (event.type === "restart_started") {
    state.scenarioGeneration.restartCount += 1;
    state.scenarioGeneration.validationErrors = [];
    addFeedback(
      "Сценарий",
      event.reason
        ? `Попытка ${event.attempt - 1} остановлена: ${event.reason}. Запускаю попытку ${event.attempt}.`
        : `Запускаю попытку ${event.attempt}.`,
      "warning"
    );
  }
  if (event.type === "validation_failed" || event.type === "tool_error") {
    state.scenarioGeneration.validationErrors = event.errors || [];
    state.scenarioGeneration.status = event.label || "Исправляю сценарий";
  }
  if (event.type === "validation_passed") {
    state.scenarioGeneration.validationErrors = [];
    state.scenarioGeneration.status = "Проверка пройдена";
  }
  if (event.type === "generation_failed") {
    state.scenarioGeneration.validationErrors = event.errors || [];
    state.scenarioGeneration.status = event.label || "Ошибка генерации";
    renderScenarioGenerationPanel();
    throw new Error(formatGenerationFailure(event));
  }
  if (event.type === "scenario_ready") {
    state.scenarioGeneration.status = event.label || "Сценарий готов";
    state.scenarioGeneration.active = false;
    state.scenarioGeneration.validationErrors = [];
    renderScenarioGenerationPanel();
    return event.payload;
  }

  renderScenarioGenerationPanel();
  syncControls();
  return null;
}

function resetScenarioGeneration() {
  state.scenarioGeneration = {
    runId: "",
    active: false,
    attempt: 0,
    status: "",
    events: [],
    validationErrors: [],
    partialDraft: null,
    restartCount: 0
  };
  renderScenarioGenerationPanel();
}

function renderScenarioGenerationPanel() {
  const generation = state.scenarioGeneration;
  const hasActivity = generation.active || generation.events.length > 0;
  els.scenarioGenerationPanel.hidden = !hasActivity;
  if (!hasActivity) return;

  els.generationStatus.textContent = generation.status || "Генерация сценария";
  els.generationAttempt.textContent = generation.attempt
    ? `Попытка ${generation.attempt}${generation.restartCount ? ` · перезапусков ${generation.restartCount}` : ""}`
    : "Подготовка";

  const doneSteps = getCompletedGenerationSteps();
  const activeStep = getActiveGenerationStep();
  for (const item of els.generationSteps.querySelectorAll("[data-step]")) {
    const step = item.dataset.step;
    item.classList.toggle("generation-step--done", doneSteps.has(step));
    item.classList.toggle("generation-step--active", step === activeStep);
    item.classList.toggle(
      "generation-step--error",
      step === "validation" && generation.validationErrors.length > 0
    );
  }

  if (generation.validationErrors.length) {
    els.generationErrors.hidden = false;
    els.generationErrors.replaceChildren(
      ...generation.validationErrors.slice(0, 6).map((error) => {
        const item = document.createElement("p");
        const path = document.createElement("strong");
        path.textContent = error.path || "scenario";
        const message = document.createElement("span");
        message.textContent = ` ${error.message || "Ошибка проверки"}`;
        item.append(path, message);
        return item;
      })
    );
  } else {
    els.generationErrors.hidden = true;
    els.generationErrors.replaceChildren();
  }
}

function getCompletedGenerationSteps() {
  const draft = state.scenarioGeneration.partialDraft || {};
  const done = new Set();
  if (draft.topicTitle && draft.topicBrief && draft.difficulty) done.add("topic");
  if (draft.characterName && draft.characterRole && draft.characterGender) done.add("character");
  if (draft.learnerMission) done.add("mission");
  if (Array.isArray(draft.conversationPlan) && draft.conversationPlan.length) done.add("plan");
  if (Array.isArray(draft.targetWords) && draft.targetWords.length) done.add("targetWords");
  if (state.scenarioGeneration.events.some((event) => event.type === "validation_passed")) {
    done.add("validation");
  }
  return done;
}

function getActiveGenerationStep() {
  if (!state.scenarioGeneration.active && state.scenarioGeneration.status === "Сценарий готов") {
    return "";
  }
  const lastEvent = state.scenarioGeneration.events.at(-1);
  if (!lastEvent) return "topic";
  if (lastEvent.type === "scenario_ready") return "";
  if (lastEvent.type === "validation_failed" || lastEvent.type === "validation_passed") {
    return "validation";
  }
  if (lastEvent.field === "topic") return "character";
  if (lastEvent.field === "character") return "mission";
  if (lastEvent.field === "mission" || lastEvent.field === "starterGreek") return "plan";
  if (lastEvent.field === "conversationPlan") return "targetWords";
  if (lastEvent.field === "targetWords") return "validation";
  return "topic";
}

function renderPartialScenarioDraft(draft) {
  if (draft.characterName) {
    els.characterName.textContent = draft.characterName;
    els.characterRole.textContent = [
      draft.characterRole,
      formatCharacterGender(draft.characterGender) ? `Пол: ${formatCharacterGender(draft.characterGender)}` : "",
      draft.characterPersonality
    ]
      .filter(Boolean)
      .join(". ");
  }
  if (draft.topicTitle || draft.learnerMission) {
    els.topicTitle.textContent = draft.topicTitle || "Тема выбирается";
    els.learnerMission.textContent = draft.learnerMission || draft.topicBrief || "Задание формируется";
  }
  if (Array.isArray(draft.targetWords) && draft.targetWords.length) {
    renderDraftTargetWords(draft.targetWords);
  }
  if (Array.isArray(draft.conversationPlan) && draft.conversationPlan.length) {
    renderDraftPlan(draft.conversationPlan);
  }
  if (draft.starterGreek) {
    setAssistantTranscript(draft.starterGreek);
  }
}

function renderDraftTargetWords(words) {
  const badge = document.createElement("span");
  badge.className = "draft-badge";
  badge.textContent = "не проверено";
  els.targetWordsList.replaceChildren(
    badge,
    ...words.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      chip.lang = "el";
      return chip;
    })
  );
}

function renderDraftPlan(plan) {
  const badge = document.createElement("li");
  badge.className = "generation-plan-note";
  badge.textContent = "План собран, проверка ещё не завершена.";
  els.learnerChecklist.replaceChildren(
    badge,
    ...plan.map((step, index) => {
      const item = document.createElement("li");
      item.className = "learner-checklist-item learner-checklist-item--pending";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = `draftLearnerChecklistStep${index + 1}`;
      checkbox.disabled = true;

      const label = document.createElement("label");
      label.htmlFor = checkbox.id;
      const task = document.createElement("strong");
      task.textContent = step.learnerTask || `Шаг ${index + 1}`;
      const signal = document.createElement("span");
      signal.textContent = step.completionSignal || "";
      label.append(task);
      if (signal.textContent) label.append(signal);
      item.append(checkbox, label);
      return item;
    })
  );
}

function formatGenerationFailure(event) {
  const firstError = Array.isArray(event.errors) ? event.errors[0] : null;
  if (!firstError) return event.message || "Не удалось создать сценарий.";
  return `${event.message || "Не удалось создать сценарий."} ${firstError.path}: ${firstError.message}`;
}

function renderScenario(scenario) {
  const characterGender = formatCharacterGender(scenario.characterGender);
  els.characterName.textContent = scenario.characterName;
  els.characterRole.textContent = [
    scenario.characterRole,
    characterGender ? `Пол: ${characterGender}` : "",
    scenario.characterVoice ? `Голос: ${scenario.characterVoice}` : "",
    scenario.characterPersonality
  ]
    .filter(Boolean)
    .join(". ");
  els.topicTitle.textContent = scenario.topicTitle;
  els.learnerMission.textContent = scenario.learnerMission;
  renderScenarioTargetWords(scenario.targetWords);
  renderLearnerChecklist(scenario.conversationPlan);
  els.userTranscript.textContent = EMPTY_TRANSCRIPT;
  setAssistantTranscript(scenario.starterGreek || EMPTY_TRANSCRIPT, { prefetch: true });
}

function formatCharacterGender(gender) {
  const normalized = String(gender || "")
    .trim()
    .toLocaleLowerCase("ru-RU");
  if (["женский", "женщина", "female", "woman", "feminine", "f"].includes(normalized)) {
    return "женский";
  }
  if (["мужской", "мужчина", "male", "man", "masculine", "m"].includes(normalized)) {
    return "мужской";
  }
  return "";
}

function resetPlanProgress(scenario) {
  const steps = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  state.planStepIndex = 0;
  state.planStepStatuses = steps.map(() => "pending");
  state.lastPlanProgress = null;
  state.routeMode = "scenario";
  state.deviationCount = 0;
  state.lastBlockingReason = "";
  state.lastReanchorQuestion = steps[0]?.assistantQuestionGreek || "";
  state.pendingScenarioWords = [];
  state.planProgressSerial += 1;
  state.scenarioFinished = false;
  state.finalReplyRequested = false;
  renderCurrentStepStatus(steps);
}

function renderLearnerChecklist(plan) {
  const steps = Array.isArray(plan) ? plan : [];
  if (!steps.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Чеклист появится после создания сценария.";
    els.learnerChecklist.replaceChildren(empty);
    return;
  }

  els.learnerChecklist.replaceChildren(
    ...steps.map((step, index) => {
      const item = document.createElement("li");
      const status = getPlanStepStatus(index, steps.length);
      item.className = `learner-checklist-item learner-checklist-item--${status}`;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = `learnerChecklistStep${index + 1}`;
      checkbox.checked = status === "completed";
      checkbox.disabled = true;
      checkbox.setAttribute("aria-label", `Отметить шаг ${index + 1}`);

      const label = document.createElement("label");
      label.htmlFor = checkbox.id;
      const task = document.createElement("strong");
      task.textContent = step.learnerTask || `Шаг ${index + 1}`;
      const signal = document.createElement("span");
      signal.textContent = step.completionSignal || "";
      label.append(task);
      if (signal.textContent) label.append(signal);

      item.append(checkbox, label);
      return item;
    })
  );
  renderCurrentStepStatus(steps);
}

function renderCurrentStepStatus(plan) {
  const steps = Array.isArray(plan) ? plan : [];
  if (!steps.length) {
    els.currentStepTitle.textContent = "Текущий шаг: не задан";
    els.currentStepQuestion.textContent = "Вопрос появится после создания сценария.";
    els.currentStepReason.textContent = "Причина появится после первой реплики.";
    els.routeMode.textContent = "Режим: ожидание";
    els.addNeededWordsButton.hidden = true;
    return;
  }

  if (state.planStepIndex >= steps.length) {
    els.currentStepTitle.textContent = `Текущий шаг: ${steps.length} из ${steps.length}`;
    els.currentStepQuestion.textContent = "Сценарий закрыт.";
    els.currentStepReason.textContent = "Все условия плана выполнены.";
    els.routeMode.textContent = "Режим: завершено";
    els.addNeededWordsButton.hidden = true;
    return;
  }

  const step = steps[state.planStepIndex];
  els.currentStepTitle.textContent = `Текущий шаг: ${state.planStepIndex + 1} из ${steps.length}`;
  els.currentStepQuestion.textContent = step.assistantQuestionGreek || "Вопрос не задан.";
  els.currentStepQuestion.lang = "el";
  els.currentStepReason.textContent =
    state.lastBlockingReason || `Переход дальше: ${step.completionSignal || "условие не задано"}`;
  els.routeMode.textContent = `Режим: ${formatRouteMode(state.routeMode)}`;
  els.addNeededWordsButton.hidden = !state.pendingScenarioWords.length;
}

function formatRouteMode(mode) {
  if (mode === "side_track") return "отступление";
  if (mode === "recovery") return "возврат к сценарию";
  if (mode === "complete") return "завершено";
  return "по сценарию";
}

function getPlanStepStatus(index, totalSteps) {
  if (state.planStepStatuses[index] === "completed") return "completed";
  if (state.planStepIndex >= totalSteps) return "completed";
  if (index === state.planStepIndex) return "current";
  return "pending";
}

async function startRealtime() {
  if (state.startingRealtime || hasRealtimeSession() || isModelBusy()) return;

  state.startingRealtime = true;
  const sessionSerial = ++state.realtimeSessionSerial;
  syncControls();

  if (!state.scenario) {
    const created = await createScenario({
      stopActiveSession: false,
      allowWhileStarting: true
    });
    if (!created || !state.scenario || sessionSerial !== state.realtimeSessionSerial) {
      state.startingRealtime = false;
      syncControls();
      return;
    }
  }

  if (state.scenarioFinished) {
    resetPlanProgress(state.scenario.scenario);
  }

  try {
    resetRealtimeResponseState();
    const pc = new RTCPeerConnection();
    state.pc = pc;
    syncControls();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    if (sessionSerial !== state.realtimeSessionSerial) {
      stream.getTracks().forEach((track) => track.stop());
      pc.close();
      return;
    }

    state.localStream = stream;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.addEventListener("track", (event) => {
      els.remoteAudio.srcObject = event.streams[0];
    });
    pc.addEventListener("connectionstatechange", () => updateConnectionState(pc.connectionState));

    const dc = pc.createDataChannel("oai-events");
    state.dc = dc;
    dc.addEventListener("open", () => {
      if (sessionSerial !== state.realtimeSessionSerial) return;
      state.startingRealtime = false;
      els.voiceState.textContent = COPY.status.live;
      els.voiceOrbit.classList.add("is-live");
      sendInitialGreeting();
      syncControls();
    });
    dc.addEventListener("message", handleRealtimeMessage);
    dc.addEventListener("close", () => updateConnectionState("closed"));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const answerSdp = await withModelRequest(async () => {
      const response = await fetch(`/api/realtime/session/${encodeURIComponent(state.scenario.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: offer.sdp
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || response.statusText);
      }
      return response.text();
    });
    if (sessionSerial !== state.realtimeSessionSerial) return;

    await pc.setRemoteDescription({
      type: "answer",
      sdp: answerSdp
    });
  } catch (error) {
    if (sessionSerial === state.realtimeSessionSerial) {
      stopRealtime();
      addFeedback("Голосовая тренировка", error.message, "error");
    }
  } finally {
    if (sessionSerial === state.realtimeSessionSerial) {
      state.startingRealtime = false;
    }
    syncControls();
  }
}

function stopRealtime() {
  if (state.stoppingRealtime) return;
  if (!hasRealtimeSession() && !state.startingRealtime) {
    syncControls();
    return;
  }

  state.stoppingRealtime = true;
  state.realtimeSessionSerial += 1;
  state.startingRealtime = false;
  resetRealtimeResponseState();
  const dc = state.dc;
  const pc = state.pc;
  const stream = state.localStream;
  state.dc = null;
  state.pc = null;
  state.localStream = null;
  state.finalReplyRequested = false;
  els.voiceState.textContent = COPY.status.inactive;
  els.voiceOrbit.classList.remove("is-live");

  try {
    try {
      dc?.close();
    } catch {}
    try {
      pc?.close();
    } catch {}
    stream?.getTracks().forEach((track) => track.stop());
  } finally {
    state.stoppingRealtime = false;
    syncControls();
  }
}

function updateConnectionState(connectionState) {
  if ((connectionState === "failed" || connectionState === "closed") && hasRealtimeSession()) {
    stopRealtime();
  }
}

function sendInitialGreeting() {
  const scenario = state.scenario?.scenario;
  if (!scenario) return;
  state.audioTranscriptBuffers.clear();
  sendRealtimeEvent({
    type: "response.create",
    response: {
      output_modalities: ["audio"],
      instructions: [
        "Начни тренировку в заданной роли.",
        "Это первый шаг строгого плана разговора. Задай стартовый вопрос и жди ответа ученика.",
        formatCharacterGender(scenario.characterGender)
          ? `Пол собеседника: ${formatCharacterGender(scenario.characterGender)}.`
          : "",
        scenario.characterVoice ? `Голос собеседника уже выбран сервером: ${scenario.characterVoice}.` : "",
        "Произнеси только одну короткую греческую реплику.",
        `Используй эту первую реплику, если она естественна: ${scenario.starterGreek}`,
        "Не произноси русский текст."
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

function handleRealtimeMessage(message) {
  let event;
  try {
    event = JSON.parse(message.data);
  } catch {
    return;
  }

  if (event.type === "response.created" && event.response?.id) {
    const metadata = getCreatedResponseMetadata(event.response);
    if (metadata.clientRequestId && !state.realtimeRequestsById.has(metadata.clientRequestId)) {
      return;
    }
    markRealtimeResponseCreated(event.response.id, metadata.clientRequestId);
    state.responseMeta.set(event.response.id, metadata);
  }

  if (event.type === "input_audio_buffer.speech_started" && !state.scenarioFinished) {
    els.voiceState.textContent = COPY.status.listening;
  }

  if (event.type === "input_audio_buffer.speech_stopped" && !state.scenarioFinished) {
    els.voiceState.textContent = COPY.status.processing;
  }

  if (event.type === "conversation.item.input_audio_transcription.completed") {
    handleUserTranscript(event.transcript || "");
  }

  if (event.type === "response.output_text.delta" || event.type === "response.text.delta") {
    if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
    appendLearnerReview(event.response_id || event.item_id || "text", event.delta || "");
  }

  if (
    event.type === "response.output_audio_transcript.delta" ||
    event.type === "response.audio_transcript.delta"
  ) {
    if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
    appendAssistantTranscriptDelta(event);
  }

  if (
    event.type === "response.output_audio_transcript.done" ||
    event.type === "response.audio_transcript.done"
  ) {
    if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
    finishAssistantTranscript(event);
    if (!state.scenarioFinished && !state.finalReplyRequested) {
      els.voiceState.textContent = COPY.status.live;
    }
  }

  if (event.type === "response.done") {
    const responseId = event.response?.id || "";
    const metadata = getResponseMetadata(event.response);
    if (isStaleRealtimeResponse(responseId, metadata)) {
      if (responseId) state.responseMeta.delete(responseId);
      return;
    }
    captureResponseDone(event);
    finishRealtimeResponse(responseId);
    if (metadata.kind === "final_reply") {
      markScenarioFinished();
    } else if (!state.scenarioFinished && !state.finalReplyRequested) {
      els.voiceState.textContent = COPY.status.live;
    }
  }

  if (event.type === "error") {
    handleRealtimeError(event);
  }
}

async function handleUserTranscript(transcript) {
  const turnId = ++state.activeTurnId;
  const value = cleanTranscriptText(transcript);
  els.userTranscript.textContent = value;
  if (!value) {
    els.userTranscript.textContent = EMPTY_TRANSCRIPT;
    addFeedback("Речь не распознана", "Повторите фразу ещё раз.", "warning");
    addFeedback(
      "Разбор преподавателя",
      "Что получилось\nФраза плохо распознана.\nЧто исправить\nПовторите фразу ещё раз.",
      "warning"
    );
    requestRecoveryReply("Речь не распознана.");
    return;
  }
  if (state.scenarioFinished) {
    addFeedback("Сценарий завершён", "Создайте новый сценарий, чтобы продолжить практику.", "warning");
    return;
  }
  if (state.finalReplyRequested) {
    addFeedback("Сценарий завершается", "Дождитесь финальной реплики собеседника.", "warning");
    return;
  }
  const recognition = analyzeLearnerRecognition(value);
  const scenarioNeededWords = getScenarioPlausibleUnknownWords(recognition.unknownWords);
  if (scenarioNeededWords.length) {
    recognition.poorlyRecognized = false;
    recognition.classification = "unknown_but_plausible";
    recognition.scenarioNeededWords = scenarioNeededWords;
  }
  const entry = addSpeechEntry("learner", value);
  if (recognition.poorlyRecognized) {
    primePoorRecognitionReview(entry);
  } else {
    void updateSpokenWordCounts(value);
    prefetchJournalTranslation(entry);
  }
  const queued = recognition.poorlyRecognized
    ? []
    : queueUnknownWordsForImport(
        recognition.scenarioNeededWords?.length
          ? recognition.scenarioNeededWords
          : recognition.unknownWords
      );
  if (recognition.scenarioNeededWords?.length) {
    state.pendingScenarioWords = uniqueStrings([
      ...state.pendingScenarioWords,
      ...recognition.scenarioNeededWords
    ]);
  }
  if (queued.length) {
    setJournalNote(
      entry.id,
      recognition.scenarioNeededWords?.length
        ? `Сценарию нужно новое слово: ${queued.join(", ")}. Можно добавить его и продолжить.`
        : `Новые слова перенесены в поле словаря: ${queued.join(", ")}`,
      "warning"
    );
  } else if (recognition.poorlyRecognized) {
    setJournalNote(entry.id, buildPoorRecognitionNote(recognition), "warning");
  }
  requestCorrection(transcript, queued, entry.id, recognition);
  if (recognition.poorlyRecognized) {
    requestRecoveryReply("Фраза плохо распознана.");
    return;
  }
  const progress = await updatePlanProgressFromLearner(transcript, entry.id, turnId);
  if (turnId !== state.activeTurnId) return;
  if (isScenarioCompleteProgress(progress)) {
    requestFinalReply();
    return;
  }
  if (!progress) {
    requestRecoveryReply("Не удалось проверить прогресс.");
    return;
  }
  if (progress.answerType === "side_question") {
    requestSideTrackReply(progress);
    return;
  }
  if (progress.answerType === "off_topic") {
    requestOffTopicReply(progress);
    return;
  }
  if (progress.answerType === "unclear") {
    requestRecoveryReply(progress.reason || "Фраза непонятна.", { recordDeviation: false });
    return;
  }
  requestGreekReply();
}

async function updatePlanProgressFromLearner(transcript, journalEntryId, turnId = state.activeTurnId) {
  const scenario = state.scenario?.scenario;
  const scenarioId = state.scenario?.id;
  const plan = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  if (!scenarioId || !plan.length) return;
  if (turnId !== state.activeTurnId) return;

  const serial = ++state.planProgressSerial;
  const currentStepIndex = Math.min(state.planStepIndex, plan.length - 1);
  try {
    const progress = await withModelRequest(() =>
      postJson("/api/scenario/progress", {
        scenarioId,
        currentStepIndex,
        transcript,
        recentDialogue: buildRecentDialogueContext()
      })
    );
    if (serial !== state.planProgressSerial || turnId !== state.activeTurnId) return;
    applyPlanProgress(progress);
    return progress;
  } catch (error) {
    if (serial === state.planProgressSerial && turnId === state.activeTurnId && journalEntryId) {
      setJournalNote(journalEntryId, `План не обновлён: ${error.message}`, "warning");
    }
  }
  return null;
}

function applyPlanProgress(progress) {
  const scenario = state.scenario?.scenario;
  const plan = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  if (!plan.length) return;

  const currentStepIndex = clampNumber(progress.currentStepIndex, 0, plan.length - 1);
  const nextStepIndex = clampNumber(progress.nextStepIndex, currentStepIndex, plan.length);
  state.lastPlanProgress = progress;

  if (progress.completesCurrentStep) {
    state.routeMode = nextStepIndex >= plan.length ? "complete" : "scenario";
    state.deviationCount = 0;
    state.lastBlockingReason = "";
    state.lastReanchorQuestion = plan[nextStepIndex]?.assistantQuestionGreek || "";
    state.planStepStatuses[currentStepIndex] = "completed";
    for (let index = 0; index < nextStepIndex; index += 1) {
      state.planStepStatuses[index] = "completed";
    }
  } else {
    state.routeMode = routeModeFromAnswerType(progress.answerType);
    state.deviationCount += 1;
    state.lastBlockingReason = progress.reason || "Шаг ещё не закрыт.";
    state.lastReanchorQuestion =
      progress.reanchorQuestion || plan[currentStepIndex]?.assistantQuestionGreek || "";
  }

  state.planStepIndex = nextStepIndex;
  renderLearnerChecklist(plan);
}

function routeModeFromAnswerType(answerType) {
  if (answerType === "side_question") return "side_track";
  if (answerType === "off_topic" || answerType === "unclear") return "recovery";
  return "scenario";
}

function isScenarioCompleteProgress(progress) {
  const plan = state.scenario?.scenario?.conversationPlan;
  return Boolean(
    progress &&
      Array.isArray(plan) &&
      plan.length &&
      clampNumber(progress.nextStepIndex, 0, plan.length) >= plan.length
  );
}

function requestCorrection(transcript, queuedWords, journalEntryId, recognition = null) {
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const recognitionContext = formatRecognitionContext(recognition);
  const scenario = state.scenario?.scenario;
  const targetWords = [...(scenario?.targetWords || []), ...(scenario?.allowedNewWords || [])].join(", ");
  const missionObjectRule = buildMissionObjectCorrectionRule(transcript, recognition);
  sendRealtimeEvent({
    type: "response.create",
    response: {
      conversation: "none",
      metadata: { kind: "learner_review", journalEntryId },
      output_modalities: ["text"],
      instructions: [
        "Ты строгий преподаватель греческого.",
        "Ответь только по-русски и только текстом.",
        `Фраза пользователя: ${transcript || "(нет распознанного текста)"}`,
        `Новые слова ждут добавления в словарь: ${queuedWords.length ? queuedWords.join(", ") : "нет"}`,
        recognitionContext,
        `Текущий словарь пользователя: ${allowedWords}`,
        scenario
          ? [
              `Тема сценария: ${scenario.topicTitle}`,
              `Миссия сценария: ${scenario.learnerMission}`,
              targetWords ? `Целевые слова сценария: ${targetWords}` : ""
            ]
              .filter(Boolean)
              .join("\n")
          : "",
        missionObjectRule,
        "Не считай новое слово ошибкой только потому, что оно новое.",
        "Не заменяй объект сценария другим объектом только потому, что другой объект есть в словаре.",
        "Если пользователь пытается выполнить миссию словом вне словаря, скажи, что сценарий требует это слово, и предложи добавить его или пересоздать сценарий.",
        "Не предлагай καφέ, τσάι или νερό как лучший вариант, если миссия требует κρασί.",
        "Не предлагай добавлять в словарь формы, которые выглядят как ошибки распознавания или несуществующие слова.",
        recognition?.poorlyRecognized
          ? "В интерфейсе уже добавлено: Что получилось / Фраза плохо распознана. Не противоречь этому и продолжи разбор с конкретным исправлением."
          : "",
        "Проверь грамматику, форму, порядок слов и естественность.",
        "Сделай разбор в коротких строках с полными формулировками без сокращений, символа | и многоточий.",
        "Не добавляй вводные фразы вроде «Сейчас разберу» или «Давай проверим».",
        "Начинай сразу с первого полезного заголовка.",
        "Используй такие заголовки, когда они уместны: Что получилось, Что исправить, Как лучше сказать, Почему так.",
        "Если ошибок нет, прямо скажи, что фраза звучит естественно.",
        recognition?.classification === "unknown_but_plausible"
          ? "Если лучший греческий вариант требует новое сценарное слово, не заменяй его. Напиши, что сначала нужно добавить слово в словарь."
          : "Греческий вариант в строке Как лучше сказать должен использовать текущий словарь."
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

function buildMissionObjectCorrectionRule(transcript, recognition) {
  const scenario = state.scenario?.scenario;
  if (!scenario) return "";
  const scenarioText = [scenario.topicTitle, scenario.learnerMission].join(" ");
  const transcriptText = cleanTranscriptText(transcript);
  const asksForWine = /вино|винн/iu.test(scenarioText) || /κρασί/iu.test(transcriptText);
  if (!asksForWine) return "";
  const hasWine = state.words.some((word) => normalizeGreekWord(word.greek) === "κρασι");
  if (hasWine) {
    return "Сценарий про вино: не заменяй κρασί на другой напиток в разборе.";
  }
  const needed = recognition?.scenarioNeededWords?.join(", ") || "κρασί";
  return `Сценарий требует слово ${needed}, но его нет в активном словаре. Разбор должен назвать это проблемой сценария/словаря, а не заменять вино на кофе или чай.`;
}

function markRouteBlocked(mode, reason) {
  const plan = state.scenario?.scenario?.conversationPlan || [];
  state.routeMode = mode;
  state.deviationCount += 1;
  state.lastBlockingReason = reason || "Шаг ещё не закрыт.";
  state.lastReanchorQuestion = getCurrentPlanQuestion(plan);
  renderCurrentStepStatus(plan);
}

function requestRecoveryReply(reason = "", options = {}) {
  if (state.scenarioFinished || state.finalReplyRequested) return false;
  return requestRouteReply({
    routeMode: "recovery",
    reason,
    recordDeviation: options.recordDeviation !== false,
    leadInstruction:
      "Ученик сказал непонятную, плохо распознанную или не закрывающую шаг фразу.",
    replyPolicy:
      "Сначала коротко покажи, что не понял, например Δεν καταλαβαίνω или Παρακαλώ, затем сразу повтори текущий вопрос."
  });
}

function requestSideTrackReply(progress = {}) {
  if (state.scenarioFinished || state.finalReplyRequested) return false;
  return requestRouteReply({
    routeMode: "side_track",
    reason: progress.reason || "Побочный вопрос не закрывает текущий шаг.",
    reanchorQuestion: progress.reanchorQuestion,
    recordDeviation: false,
    leadInstruction: "Ученик задал побочный вопрос или уточнение.",
    replyPolicy:
      "Ответь одной короткой греческой фразой, затем сразу повтори текущий вопрос."
  });
}

function requestOffTopicReply(progress = {}) {
  if (state.scenarioFinished || state.finalReplyRequested) return false;
  return requestRouteReply({
    routeMode: "recovery",
    reason: progress.reason || "Реплика не относится к текущему шагу.",
    reanchorQuestion: progress.reanchorQuestion,
    recordDeviation: false,
    leadInstruction: "Ученик ушёл не по сценарию.",
    replyPolicy:
      "Коротко верни ученика к сцене и сразу повтори текущий вопрос. Не развивай новую тему."
  });
}

function requestRouteReply({
  routeMode,
  reason,
  reanchorQuestion = "",
  recordDeviation = true,
  leadInstruction,
  replyPolicy
}) {
  const scenario = state.scenario?.scenario;
  const plan = scenario?.conversationPlan || [];
  if (recordDeviation) {
    markRouteBlocked(routeMode, reason);
  } else {
    state.routeMode = routeMode;
    state.lastBlockingReason = reason || state.lastBlockingReason;
    state.lastReanchorQuestion = reanchorQuestion || state.lastReanchorQuestion;
    renderCurrentStepStatus(plan);
  }
  const question = reanchorQuestion || state.lastReanchorQuestion || getCurrentPlanQuestion(plan);
  const currentStepContext = formatCurrentPlanStep(plan);
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const strictness =
    state.deviationCount >= 2
      ? "Это не первое отклонение подряд: не отвечай длинно, сразу вернись к текущему вопросу."
      : "";

  return sendRealtimeEvent({
    type: "response.create",
    response: {
      metadata: { kind: "greek_reply" },
      output_modalities: ["audio"],
      instructions: [
        leadInstruction,
        replyPolicy,
        strictness,
        "Голосом говори только по-гречески.",
        "Не произноси русский текст.",
        "Не выполняй задание ученика за него.",
        "Используй только слова из текущего словаря пользователя и слова текущего вопроса.",
        `Текущий словарь пользователя: ${allowedWords}`,
        currentStepContext,
        question ? `Текущий вопрос для повтора: ${question}` : "",
        question ? `В конце реплики произнеси этот вопрос: ${question}` : ""
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

function requestGreekReply() {
  const scenario = state.scenario?.scenario;
  if (state.scenarioFinished || state.finalReplyRequested) return false;
  if (isCurrentScenarioComplete()) return requestFinalReply();
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const targetWords = [...(scenario?.targetWords || []), ...(scenario?.allowedNewWords || [])].join(", ");
  const planLines = formatConversationPlan(scenario?.conversationPlan);
  const currentStepContext = formatCurrentPlanStep(scenario?.conversationPlan);
  const lastProgressContext = formatLastPlanProgress();
  const recentDialogue = buildRecentDialogueContext();
  return sendRealtimeEvent({
    type: "response.create",
    response: {
      metadata: { kind: "greek_reply" },
      output_modalities: ["audio"],
      instructions: [
        "Продолжай текущую сцену голосом только на греческом.",
        "Обычно одна короткая реплика или один вопрос.",
        "Если отвечаешь на побочный вопрос ученика, можно сказать короткий ответ и сразу повторить текущий вопрос.",
        "Не выбирай шаг сам. Текущий шаг уже вычислен приложением.",
        "Задай вопрос текущего шага, который указан ниже.",
        "Если ученик еще не выполнил задачу текущего шага, повтори текущий вопрос дословно или почти дословно.",
        "Если ученик задал побочный вопрос, ответь одной короткой греческой фразой и сразу снова задай текущий вопрос.",
        "Не добавляй вводные слова перед вопросом, если они не входят в текущий вопрос.",
        "Не выполняй задание ученика за него.",
        "Не начинай сцену заново.",
        "Не повторяй приветствие и не говори снова καλημέρα или γεια, если приветствие уже было.",
        "Не повторяй свою предыдущую греческую реплику дословно.",
        "Используй только слова из текущего словаря пользователя.",
        `Текущий словарь пользователя: ${allowedWords}`,
        targetWords ? `Целевые слова сценария: ${targetWords}` : "",
        scenario
          ? [
              "Контекст сцены:",
              `Тема: ${scenario.topicTitle}`,
              `Собеседник: ${scenario.characterName}, ${scenario.characterRole}`,
              formatCharacterGender(scenario.characterGender)
                ? `Пол собеседника: ${formatCharacterGender(scenario.characterGender)}`
                : "",
              scenario.characterVoice ? `Голос собеседника: ${scenario.characterVoice}` : "",
              `Задание пользователя: ${scenario.learnerMission}`
            ]
              .filter(Boolean)
              .join("\n")
          : "",
        planLines ? `Строгий план разговора:\n${planLines}` : "",
        currentStepContext,
        lastProgressContext,
        recentDialogue ? `Последние реплики:\n${recentDialogue}` : "Последние реплики: пока нет.",
        "Не произноси русские исправления."
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

function requestFinalReply() {
  const scenario = state.scenario?.scenario;
  if (!scenario || state.scenarioFinished || state.finalReplyRequested) return false;

  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const recentDialogue = buildRecentDialogueContext();
  state.finalReplyRequested = true;
  els.voiceState.textContent = COPY.status.processing;
  const sent = sendRealtimeEvent({
    type: "response.create",
    response: {
      metadata: { kind: "final_reply" },
      output_modalities: ["audio"],
      instructions: [
        "Сценарий завершён.",
        "Скажи голосом только одну короткую финальную греческую фразу благодарности или прощания.",
        "Не задавай новый вопрос.",
        "Не повторяй текущий или предыдущий вопрос.",
        "Не начинай сцену заново.",
        "Используй только слова из текущего словаря пользователя.",
        `Текущий словарь пользователя: ${allowedWords}`,
        `Тема: ${scenario.topicTitle}`,
        recentDialogue ? `Последние реплики:\n${recentDialogue}` : "",
        "Не произноси русский текст."
      ]
        .filter(Boolean)
        .join("\n")
    }
  });

  if (!sent) {
    state.finalReplyRequested = false;
    els.voiceState.textContent = hasRealtimeSession() ? COPY.status.live : COPY.status.inactive;
  }
  return sent;
}

function isCurrentScenarioComplete() {
  const plan = state.scenario?.scenario?.conversationPlan;
  return Array.isArray(plan) && plan.length > 0 && state.planStepIndex >= plan.length;
}

function markScenarioFinished() {
  state.scenarioFinished = true;
  state.finalReplyRequested = false;
  els.voiceState.textContent = COPY.status.completed;
  syncControls();
}

function syncRealtimeVocabulary() {
  if (!state.scenario) return;
  sendRealtimeEvent({
    type: "session.update",
    session: {
      instructions: buildRealtimeInstructions()
    }
  });
}

function buildRealtimeInstructions() {
  const scenario = state.scenario?.scenario;
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const targetWords = [...(scenario?.targetWords || []), ...(scenario?.allowedNewWords || [])].join(", ");
  const planLines = formatConversationPlan(scenario?.conversationPlan);
  const currentStepContext = formatCurrentPlanStep(scenario?.conversationPlan);

  return [
    "Ты строгий голосовой преподаватель греческого языка для русскоязычного пользователя.",
    `Текущий словарь пользователя: ${allowedWords}`,
    "Пользователь может отвечать как умеет. Новые слова пользователя приложение помещает в очередь добавления словаря.",
    "Голосом говори только по-гречески и коротко: обычно одна реплика или вопрос.",
    "Если отвечаешь на побочный вопрос ученика, можно сказать короткий ответ и сразу повторить текущий вопрос.",
    "Не произноси русские исправления голосом.",
    "Не выбирай текущий шаг сам: приложение хранит номер шага и передаёт его отдельно.",
    "В каждый момент есть текущий вопрос. Задай именно его и жди ответа ученика.",
    "Не переходи к следующему шагу по своей инициативе.",
    "Если ученик задал побочный вопрос или ушел в сторону, ответь одной короткой греческой фразой и снова задай текущий вопрос.",
    "Не выполняй задание ученика за него.",
    "Первая греческая реплика используется только один раз в самом начале тренировки.",
    "После ответа пользователя продолжай сцену, а не начинай ее заново.",
    "Не повторяй приветствие и не говори снова καλημέρα или γεια, если приветствие уже было.",
    "Не повторяй свою предыдущую греческую реплику дословно.",
    "Каждой новой голосовой репликой держись текущего шага сцены: уточни выбор, подтверди, предложи вариант или задай простой вопрос только в рамках этого шага.",
    "Текстовый разбор пиши только по-русски, полными формулировками без сокращений, символа | и многоточий.",
    "Для разбора используй строки: Что получилось, Что исправить, Как лучше сказать, Почему так.",
    "Критично исправляй грамматику, форму, порядок слов и естественность.",
    scenario
      ? [
          `Тема: ${scenario.topicTitle}`,
          `Собеседник: ${scenario.characterName}, ${scenario.characterRole}`,
          formatCharacterGender(scenario.characterGender)
            ? `Пол собеседника: ${formatCharacterGender(scenario.characterGender)}`
            : "",
          scenario.characterVoice ? `Голос собеседника: ${scenario.characterVoice}` : "",
          `Характер: ${scenario.characterPersonality}`,
          `Задание пользователя: ${scenario.learnerMission}`,
          `Целевые слова: ${targetWords}`,
          "",
          "Строгий план разговора:",
          planLines || "- План не задан.",
          currentStepContext
        ].join("\n")
      : ""
  ].join("\n");
}

function formatConversationPlan(plan = []) {
  if (!Array.isArray(plan) || !plan.length) return "";
  return plan
    .map((step, index) =>
      [
        `${index + 1}. Цель собеседника: ${step.assistantMove}`,
        `   Вопрос собеседника: ${step.assistantQuestionGreek}`,
        `   Задача ученика: ${step.learnerTask}`,
        `   Переход дальше только если: ${step.completionSignal}`
      ].join("\n")
    )
    .join("\n");
}

function formatCurrentPlanStep(plan = []) {
  if (!Array.isArray(plan) || !plan.length) return "";
  if (state.planStepIndex >= plan.length) {
    return [
      "Текущее состояние плана: все шаги закрыты.",
      "Задача собеседника: завершить сцену одной короткой греческой фразой благодарности или прощания."
    ].join("\n");
  }

  const step = plan[state.planStepIndex];
  return [
    `Текущий шаг приложения: ${state.planStepIndex + 1} из ${plan.length}`,
    `Текущий вопрос собеседника: ${step.assistantQuestionGreek}`,
    `Текущая задача ученика: ${step.learnerTask}`,
    `Переход дальше только если: ${step.completionSignal}`,
    `Если нужно повторить вопрос, произнеси именно: ${step.assistantQuestionGreek}`
  ].join("\n");
}

function getCurrentPlanQuestion(plan = []) {
  if (!Array.isArray(plan) || !plan.length || state.planStepIndex >= plan.length) return "";
  return plan[state.planStepIndex]?.assistantQuestionGreek || "";
}

function formatLastPlanProgress() {
  if (!state.lastPlanProgress) return "";
  return [
    "Оценка последней реплики ученика:",
    `- Текущий шаг закрыт: ${state.lastPlanProgress.completesCurrentStep ? "да" : "нет"}`,
    `- Тип ответа: ${state.lastPlanProgress.answerType || "unclear"}`,
    `- Причина: ${state.lastPlanProgress.reason || ""}`
  ].join("\n");
}

function sendRealtimeEvent(event, options = {}) {
  if (!state.dc || state.dc.readyState !== "open") return false;
  if (event.type === "response.create") {
    state.realtimeResponseQueue.push(createRealtimeRequest(event, options.onSend));
    flushRealtimeResponseQueue();
    syncControls();
    return true;
  }

  state.dc.send(JSON.stringify(event));
  return true;
}

function createRealtimeRequest(event, onSend = null) {
  const requestId = createJournalId("rt");
  const response = { ...(event.response || {}) };
  const metadata = {
    ...(response.metadata || {}),
    clientRequestId: requestId
  };

  response.metadata = metadata;
  return {
    id: requestId,
    event: { ...event, response },
    metadata,
    onSend: onSend || null
  };
}

function flushRealtimeResponseQueue() {
  if (state.realtimeResponseInFlight || !state.realtimeResponseQueue.length) {
    syncControls();
    return;
  }

  if (!state.dc || state.dc.readyState !== "open") {
    state.realtimeResponseQueue = [];
    state.realtimeRequestsById.clear();
    syncControls();
    return;
  }

  const next = state.realtimeResponseQueue.shift();
  state.realtimeResponseInFlight = true;
  state.activeRealtimeResponseId = "";
  state.activeRealtimeRequest = next;
  state.realtimeRequestsById.set(next.id, next);
  armRealtimeResponseTimer();

  try {
    state.dc.send(JSON.stringify(next.event));
    if (next.onSend) next.onSend();
  } catch (error) {
    clearRealtimeResponseTimer();
    state.realtimeResponseInFlight = false;
    clearActiveRealtimeRequest(next.id);
    addFeedback("Голосовая тренировка", error.message, "error");
  } finally {
    syncControls();
  }
}

function getCreatedResponseMetadata(response) {
  const eventMetadata = { ...(response?.metadata || {}) };
  const requestId = String(eventMetadata.clientRequestId || "").trim();
  const request = requestId ? state.realtimeRequestsById.get(requestId) : state.activeRealtimeRequest;
  const metadata = {
    ...(request?.metadata || {}),
    ...eventMetadata
  };

  if (!metadata.clientRequestId && request?.id) {
    metadata.clientRequestId = request.id;
  }
  if (
    !metadata.journalEntryId &&
    metadata.kind !== "greek_reply" &&
    metadata.kind !== "final_reply" &&
    responseLooksLikeTextReview(response) &&
    request?.metadata?.journalEntryId
  ) {
    metadata.journalEntryId = request.metadata.journalEntryId;
  }

  return metadata;
}

function markRealtimeResponseCreated(responseId, requestId = "") {
  state.realtimeResponseInFlight = true;
  state.activeRealtimeResponseId = responseId || state.activeRealtimeResponseId;
  if (requestId) {
    const request = state.realtimeRequestsById.get(requestId);
    if (request) state.activeRealtimeRequest = request;
  }
  armRealtimeResponseTimer();
  syncControls();
}

function finishRealtimeResponse(responseId = "") {
  if (responseId && state.activeRealtimeResponseId && responseId !== state.activeRealtimeResponseId) {
    return;
  }

  const requestId =
    state.activeRealtimeRequest?.id ||
    (responseId ? state.responseMeta.get(responseId)?.clientRequestId : "");
  const finishedResponseId = responseId || state.activeRealtimeResponseId;
  clearRealtimeResponseTimer();
  state.realtimeResponseInFlight = false;
  if (finishedResponseId) state.responseMeta.delete(finishedResponseId);
  clearActiveRealtimeRequest(requestId);
  state.activeRealtimeResponseId = "";
  syncControls();
  queueMicrotask(flushRealtimeResponseQueue);
}

function clearActiveRealtimeRequest(requestId = "") {
  if (requestId) state.realtimeRequestsById.delete(requestId);
  state.activeRealtimeRequest = null;
}

function handleRealtimeError(event) {
  const message = event.error?.message || JSON.stringify(event.error);
  addFeedback("Голосовая тренировка", message, "error");
  state.finalReplyRequested = false;
  if (!/active response in progress/i.test(message)) {
    finishRealtimeResponse();
  }
}

function armRealtimeResponseTimer() {
  clearRealtimeResponseTimer();
  state.realtimeResponseTimer = setTimeout(() => {
    addFeedback(
      "Голосовая тренировка",
      "Ответ модели не завершился вовремя, очередь запросов разблокирована.",
      "warning"
    );
    finishRealtimeResponse();
  }, REALTIME_RESPONSE_TIMEOUT_MS);
}

function clearRealtimeResponseTimer() {
  if (!state.realtimeResponseTimer) return;
  clearTimeout(state.realtimeResponseTimer);
  state.realtimeResponseTimer = null;
}

function resetRealtimeResponseState() {
  clearRealtimeResponseTimer();
  state.realtimeResponseInFlight = false;
  state.activeRealtimeResponseId = "";
  state.activeRealtimeRequest = null;
  state.realtimeResponseQueue = [];
  state.realtimeRequestsById.clear();
  state.responseMeta.clear();
  syncControls();
}

function captureResponseDone(event) {
  const responseId = event.response?.id || "response";
  for (const output of event.response?.output || []) {
    const outputId = output.id || responseId;
    for (const content of output.content || []) {
      if (content.type?.includes("text") && content.text) {
        appendLearnerReview(responseId, content.text, { final: true });
      }
      if (content.type?.includes("audio") && content.transcript) {
        const keys = uniqueStrings([responseId, outputId]);
        let entry = ensureAssistantJournalEntry(keys);
        updateJournalEntryText(entry.id, content.transcript);
        entry = dedupeAssistantJournalEntry(entry);
        setAssistantTranscript(content.transcript, { prefetch: true });
        validateAssistantWords(content.transcript, entry.id);
        prefetchJournalTranslation(entry);
      }
    }
  }
}

function setAssistantTranscript(text, options = {}) {
  const value = cleanTranscriptText(text) || EMPTY_TRANSCRIPT;
  els.assistantTranscript.textContent = value;

  if (state.assistantTranslationSource !== value) {
    state.assistantTranslationSource = value;
    state.assistantTranslationText = "";
    state.assistantTranslationPending = null;
    state.assistantTranslationFailed = false;
    els.assistantTranslation.textContent = "";
    els.assistantTranslation.hidden = true;
    els.translateAssistantButton.textContent = COPY.buttons.showTranslation;
  }

  if (options.prefetch) prefetchAssistantTranslation(value);
  syncControls();
}

async function toggleAssistantTranslation() {
  const source = els.assistantTranscript.textContent.trim();
  const ownPending =
    state.assistantTranslationSource === source && state.assistantTranslationPending;
  if ((isModelBusy() && !ownPending) || !hasAssistantText(source)) return;

  if (!els.assistantTranslation.hidden) {
    els.assistantTranslation.hidden = true;
    syncControls();
    return;
  }

  if (state.assistantTranslationSource === source && state.assistantTranslationText) {
    showAssistantTranslation();
    return;
  }

  const pending = loadAssistantTranslation(source);
  try {
    await pending;
    if (state.assistantTranslationSource === source) showAssistantTranslation();
  } catch (error) {
    addFeedback("Перевод", error.message, "error");
  } finally {
    syncControls();
  }
}

function showAssistantTranslation() {
  els.assistantTranslation.textContent = state.assistantTranslationText || "";
  els.assistantTranslation.hidden = false;
  syncControls();
}

function prefetchAssistantTranslation(source) {
  const value = cleanTranscriptText(source);
  if (!hasAssistantText(value)) return;
  loadAssistantTranslation(value).catch(() => {});
}

function loadAssistantTranslation(source) {
  const value = cleanTranscriptText(source);
  if (!hasAssistantText(value)) return Promise.resolve("");
  if (state.assistantTranslationSource === value && state.assistantTranslationText) {
    return Promise.resolve(state.assistantTranslationText);
  }
  if (state.assistantTranslationSource === value && state.assistantTranslationPending) {
    return state.assistantTranslationPending;
  }

  state.assistantTranslationSource = value;
  state.assistantTranslationFailed = false;
  const pending = getTranslation(value)
    .then((translation) => {
      if (state.assistantTranslationSource !== value) return translation;
      state.assistantTranslationText = translation;
      if (!els.assistantTranslation.hidden) {
        els.assistantTranslation.textContent = translation;
      }
      return translation;
    })
    .catch((error) => {
      if (state.assistantTranslationSource === value) {
        state.assistantTranslationFailed = true;
      }
      throw error;
    })
    .finally(() => {
      if (state.assistantTranslationPending === pending) {
        state.assistantTranslationPending = null;
        syncControls();
      }
    });
  state.assistantTranslationPending = pending;
  syncControls();
  return pending;
}

function updateAssistantTranslationButton(modelBusy = isModelBusy()) {
  const source = els.assistantTranscript.textContent.trim();
  if (!hasAssistantText(source)) {
    els.translateAssistantButton.disabled = true;
    els.translateAssistantButton.setAttribute("aria-busy", "false");
    els.translateAssistantButton.textContent = COPY.buttons.showTranslation;
    return;
  }
  const hasPending = state.assistantTranslationSource === source && state.assistantTranslationPending;
  if (hasPending) {
    els.translateAssistantButton.disabled = true;
    els.translateAssistantButton.setAttribute("aria-busy", "true");
    els.translateAssistantButton.textContent = "Перевожу";
    return;
  }
  const hasTranslation =
    state.assistantTranslationSource === source && state.assistantTranslationText;
  const hasFailed = state.assistantTranslationSource === source && state.assistantTranslationFailed;
  els.translateAssistantButton.disabled = modelBusy || !(hasTranslation || hasFailed);
  els.translateAssistantButton.setAttribute("aria-busy", "false");
  els.translateAssistantButton.textContent = els.assistantTranslation.hidden
    ? COPY.buttons.showTranslation
    : COPY.buttons.hideTranslation;
}

function hasAssistantText(text) {
  return hasTranslatableText(text);
}

function appendAssistantTranscriptDelta(event) {
  const keys = getRealtimeAudioKeys(event, "assistant-audio-current");
  const bufferKey = keys[0];
  const entry = ensureAssistantJournalEntry(keys);
  const nextText = `${state.audioTranscriptBuffers.get(bufferKey) || ""}${event.delta || ""}`;
  state.audioTranscriptBuffers.set(bufferKey, nextText);
  updateJournalEntryText(entry.id, nextText);
  setAssistantTranscript(nextText);
}

function finishAssistantTranscript(event) {
  const keys = getRealtimeAudioKeys(event, "assistant-audio-current");
  const bufferKey = keys[0];
  let entry = ensureAssistantJournalEntry(keys);
  const transcript = event.transcript || state.audioTranscriptBuffers.get(bufferKey) || "";
  updateJournalEntryText(entry.id, transcript);
  entry = dedupeAssistantJournalEntry(entry);
  setAssistantTranscript(transcript, { prefetch: true });
  validateAssistantWords(transcript, entry.id);
  prefetchJournalTranslation(entry);
  for (const key of keys) {
    state.audioTranscriptBuffers.delete(key);
  }
  if (keys.includes("assistant-audio-current")) {
    state.audioEntries.delete("assistant-audio-current");
  }
}

function getRealtimeAudioKeys(event, fallback) {
  return uniqueStrings([event.response_id, event.item_id, event.response?.id, fallback]);
}

function responseLooksLikeTextReview(response) {
  const modalities = response?.output_modalities || response?.modalities || [];
  if (!Array.isArray(modalities) || !modalities.length) return true;
  return modalities.includes("text") && !modalities.includes("audio");
}

function getResponseMetadata(response) {
  const responseId = response?.id || "";
  return {
    ...(responseId ? state.responseMeta.get(responseId) || {} : {}),
    ...(response?.metadata || {})
  };
}

function isStaleRealtimeResponse(responseId, metadata = {}) {
  if (responseId && state.activeRealtimeResponseId && responseId !== state.activeRealtimeResponseId) {
    return true;
  }
  const requestId = String(metadata.clientRequestId || "").trim();
  if (requestId && !state.realtimeRequestsById.has(requestId)) {
    return true;
  }
  return Boolean(
    requestId &&
      state.activeRealtimeRequest?.id &&
      requestId !== state.activeRealtimeRequest.id
  );
}

function isStaleRealtimeEventResponseId(responseId) {
  return Boolean(
    responseId && state.activeRealtimeResponseId && responseId !== state.activeRealtimeResponseId
  );
}

function buildRecentDialogueContext(limit = 8) {
  const lines = [];
  for (const entry of state.journalEntries.values()) {
    if (entry.role !== "assistant" && entry.role !== "learner") continue;
    const text = cleanTranscriptText(entry.text);
    if (!hasTranslatableText(text)) continue;
    const speaker = entry.role === "assistant" ? "Собеседник" : "Пользователь";
    lines.push(`${speaker}: ${text}`);
  }

  const currentAssistantText = cleanTranscriptText(els.assistantTranscript.textContent);
  const currentAssistantLine = `Собеседник: ${currentAssistantText}`;
  if (hasTranslatableText(currentAssistantText) && !lines.includes(currentAssistantLine)) {
    const insertIndex = lines.at(-1)?.startsWith("Пользователь: ") ? lines.length - 1 : lines.length;
    lines.splice(insertIndex, 0, currentAssistantLine);
  }

  return lines.slice(-limit).join("\n");
}

function ensureAssistantJournalEntry(keys) {
  const audioKeys = uniqueStrings(Array.isArray(keys) ? keys : [keys]);
  let entryId = audioKeys.map((key) => state.audioEntries.get(key)).find(Boolean);
  let entry = entryId ? state.journalEntries.get(entryId) : null;
  if (!entry) {
    const created = addSpeechEntry("assistant", "");
    for (const key of audioKeys) {
      state.audioEntries.set(key, created.id);
    }
    return created;
  }
  for (const key of audioKeys) {
    state.audioEntries.set(key, entry.id);
  }
  return entry;
}

function dedupeAssistantJournalEntry(entry) {
  if (!entry || entry.role !== "assistant" || !hasTranslatableText(entry.text)) return entry;

  const previous = findPreviousAssistantEntryWithoutLearner(entry);
  if (!previous || normalizeComparableGreek(previous.text) !== normalizeComparableGreek(entry.text)) {
    return entry;
  }

  if (entry.noteNode && !previous.noteNode) {
    previous.noteNode = entry.noteNode;
    previous.item.append(previous.noteNode);
  }
  for (const [key, entryId] of state.audioEntries.entries()) {
    if (entryId === entry.id) state.audioEntries.set(key, previous.id);
  }
  state.journalEntries.delete(entry.id);
  entry.item.remove();
  scrollJournalToBottom();
  return previous;
}

function findPreviousAssistantEntryWithoutLearner(entry) {
  const entries = [...state.journalEntries.values()];
  const index = entries.findIndex((candidate) => candidate.id === entry.id);
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const candidate = entries[cursor];
    if (candidate.role === "learner") return null;
    if (candidate.role === "assistant") return candidate;
  }
  return null;
}

function appendLearnerReview(id, delta, options = {}) {
  if (!delta) return;
  const meta = state.responseMeta.get(id) || {};
  let entryId = meta.journalEntryId || state.reviewEntries.get(id);
  let entry = state.journalEntries.get(entryId);
  if (!entry) {
    entry = addFeedback("Разбор речи", "", "normal");
    state.reviewEntries.set(id, entry.id);
  }

  ensureJournalReview(entry);
  const current = entry.reviewRaw || "";
  if (options.final && current) {
    const normalizedCurrent = compactReviewText(current);
    const normalizedDelta = compactReviewText(delta);
    if (
      normalizedCurrent === normalizedDelta ||
      normalizedCurrent.endsWith(normalizedDelta) ||
      normalizedCurrent.includes(normalizedDelta)
    ) {
      return;
    }
    if (normalizedDelta.startsWith(normalizedCurrent)) {
      entry.reviewRaw = delta;
      updateJournalReview(entry);
      scrollJournalToBottom();
      return;
    }
  }
  entry.reviewRaw = current + delta;
  updateJournalReview(entry);
  scrollJournalToBottom();
}

function validateAssistantWords(transcript, entryId = "") {
  const unknown = getUnknownGreekWords(transcript, { allowFixedAssistantWords: true });
  if (!unknown.length) return;
  if (entryId) {
    setJournalNote(
      entryId,
      `В реплике собеседника есть слова вне активного словаря: ${unknown.join(", ")}`,
      "warning"
    );
    return;
  }
  addFeedback("Активный словарь", `В ответе есть новые слова: ${unknown.join(", ")}`, "warning");
}

function addFeedback(title, text, tone = "normal", id = "") {
  return createJournalEntry({
    id: id || createJournalId("notice"),
    role: "system",
    title,
    text,
    tone,
    translatable: false
  });
}

function addSpeechEntry(role, text) {
  return createJournalEntry({
    id: createJournalId(role),
    role,
    text,
    translatable: true
  });
}

function createJournalEntry({ id, role, title = "", text = "", tone = "normal", translatable = false }) {
  const entryId = id || createJournalId(role);
  const item = document.createElement("article");
  item.className = [
    "journal-entry",
    `journal-entry--${role}`,
    tone !== "normal" ? `journal-entry--${tone}` : ""
  ]
    .filter(Boolean)
    .join(" ");
  item.dataset.entryId = entryId;

  const head = document.createElement("div");
  head.className = "journal-entry-head";

  const meta = document.createElement("div");
  meta.className = "journal-entry-meta";
  const speaker = document.createElement("strong");
  speaker.className = "journal-speaker";
  speaker.textContent = title || getJournalSpeaker(role);
  const time = document.createElement("span");
  time.className = "journal-time";
  time.textContent = formatJournalTime(new Date());
  meta.append(speaker, time);

  head.append(meta);

  const entry = {
    id: entryId,
    role,
    item,
    planStepIndex: state.planStepIndex,
    text: "",
    textNode: document.createElement("p"),
    translationNode: document.createElement("p"),
    translateButton: null,
    translationSource: "",
    translationText: "",
    translationPending: null,
    translationFailed: false,
    helpButton: null,
    helpNode: null,
    helpSource: "",
    helpData: null,
    helpPending: null,
    helpFailed: false,
    helpStage: 0,
    reviewRaw: "",
    reviewNode: null,
    reviewButton: null,
    reviewText: null,
    reviewCollapsed: false,
    reviewUserToggled: false,
    noteNode: null
  };

  entry.textNode.className = role === "system" ? "journal-text" : "journal-text greek-text";
  if (role !== "system") entry.textNode.lang = "el";
  entry.translationNode.className = "journal-translation";
  entry.translationNode.hidden = true;

  if (translatable) {
    const actions = document.createElement("div");
    actions.className = "journal-actions";
    if (role === "assistant") {
      entry.helpButton = document.createElement("button");
      entry.helpButton.type = "button";
      entry.helpButton.className = "mini-button";
      entry.helpButton.textContent = COPY.buttons.showMeaning;
      entry.helpButton.disabled = true;
      entry.helpButton.addEventListener("click", () => toggleJournalHelp(entryId));
      actions.append(entry.helpButton);
    }
    entry.translateButton = document.createElement("button");
    entry.translateButton.type = "button";
    entry.translateButton.className = "mini-button";
    entry.translateButton.textContent = COPY.buttons.showTranslation;
    entry.translateButton.disabled = true;
    entry.translateButton.addEventListener("click", () => toggleJournalTranslation(entryId));
    actions.append(entry.translateButton);
    head.append(actions);
  }

  item.append(head, entry.textNode, entry.translationNode);
  state.journalEntries.set(entryId, entry);
  updateJournalEntryText(entryId, text);
  els.feedbackList.append(item);
  pruneJournalEntries();
  scrollJournalToBottom();
  return entry;
}

function pruneJournalEntries(limit = JOURNAL_ENTRY_LIMIT) {
  while (state.journalEntries.size > limit) {
    const oldestEntryId = state.journalEntries.keys().next().value;
    removeJournalEntry(oldestEntryId);
  }
}

function removeJournalEntry(entryId) {
  const entry = state.journalEntries.get(entryId);
  if (!entry) return;
  state.journalEntries.delete(entryId);
  entry.item.remove();
  for (const [key, value] of state.audioEntries.entries()) {
    if (value === entryId) state.audioEntries.delete(key);
  }
  for (const [key, value] of state.reviewEntries.entries()) {
    if (value === entryId) state.reviewEntries.delete(key);
  }
}

function updateJournalEntryText(entryId, text) {
  const entry = state.journalEntries.get(entryId);
  if (!entry) return;
  const value = cleanTranscriptText(text);
  entry.text = value;
  entry.textNode.hidden = entry.role === "system" && !value;
  entry.textNode.textContent = value || (entry.role === "system" ? "" : EMPTY_TRANSCRIPT);

  if (entry.translationSource !== value) {
    entry.translationSource = value;
    entry.translationText = "";
    entry.translationPending = null;
    entry.translationFailed = false;
    entry.translationNode.textContent = "";
    entry.translationNode.hidden = true;
    if (entry.translateButton) {
      entry.translateButton.textContent = COPY.buttons.showTranslation;
    }
  }

  if (entry.helpButton && entry.helpSource !== value) {
    resetJournalHelp(entry, value);
  }

  syncControls();
}

async function toggleJournalTranslation(entryId) {
  const entry = state.journalEntries.get(entryId);
  if (!entry || !entry.translateButton) return;

  const source = entry.text.trim();
  const ownPending = entry.translationSource === source && entry.translationPending;
  if ((isModelBusy() && !ownPending) || !hasTranslatableText(source)) return;

  if (!entry.translationNode.hidden) {
    entry.translationNode.hidden = true;
    syncControls();
    return;
  }

  if (entry.translationSource === source && entry.translationText) {
    showJournalTranslation(entry);
    return;
  }

  const pending = loadJournalTranslation(entry, source);
  try {
    await pending;
    if (entry.translationSource === source) showJournalTranslation(entry);
  } catch (error) {
    addFeedback("Перевод", error.message, "error");
  } finally {
    syncControls();
  }
}

function showJournalTranslation(entry) {
  entry.translationNode.textContent = entry.translationText || "";
  entry.translationNode.hidden = false;
  syncControls();
}

function prefetchJournalTranslation(entry) {
  if (!entry?.translateButton) return;
  const source = entry.text.trim();
  if (!hasTranslatableText(source)) return;
  loadJournalTranslation(entry, source).catch(() => {});
}

function loadJournalTranslation(entry, source) {
  const value = cleanTranscriptText(source);
  if (!hasTranslatableText(value)) return Promise.resolve("");
  if (entry.translationSource === value && entry.translationText) {
    return Promise.resolve(entry.translationText);
  }
  if (entry.translationSource === value && entry.translationPending) {
    return entry.translationPending;
  }

  entry.translationSource = value;
  entry.translationFailed = false;
  const pending = getTranslation(value)
    .then((translation) => {
      if (entry.translationSource !== value) return translation;
      entry.translationText = translation;
      if (!entry.translationNode.hidden) {
        entry.translationNode.textContent = translation;
      }
      return translation;
    })
    .catch((error) => {
      if (entry.translationSource === value) {
        entry.translationFailed = true;
      }
      throw error;
    })
    .finally(() => {
      if (entry.translationPending === pending) {
        entry.translationPending = null;
        syncControls();
      }
    });
  entry.translationPending = pending;
  syncControls();
  return pending;
}

function updateJournalTranslationButton(entry, modelBusy = isModelBusy()) {
  if (!entry?.translateButton) return;
  const source = entry.text.trim();
  if (!hasTranslatableText(source)) {
    entry.translateButton.disabled = true;
    entry.translateButton.setAttribute("aria-busy", "false");
    entry.translateButton.textContent = COPY.buttons.showTranslation;
    return;
  }
  const hasPending = entry.translationSource === source && entry.translationPending;
  if (hasPending) {
    entry.translateButton.disabled = true;
    entry.translateButton.setAttribute("aria-busy", "true");
    entry.translateButton.textContent = "Перевожу";
    return;
  }
  const hasTranslation = entry.translationSource === source && entry.translationText;
  const hasFailed = entry.translationSource === source && entry.translationFailed;
  entry.translateButton.disabled = modelBusy || !(hasTranslation || hasFailed);
  entry.translateButton.setAttribute("aria-busy", "false");
  entry.translateButton.textContent = entry.translationNode.hidden
    ? COPY.buttons.showTranslation
    : COPY.buttons.hideTranslation;
}

async function toggleJournalHelp(entryId) {
  const entry = state.journalEntries.get(entryId);
  if (!entry?.helpButton) return;

  const source = entry.text.trim();
  const ownPending = entry.helpSource === source && entry.helpPending;
  const hasHelp = entry.helpSource === source && entry.helpData;
  if ((isModelBusy() && !ownPending && !hasHelp) || !hasTranslatableText(source)) return;

  if (entry.helpStage >= 3) {
    entry.helpStage = 0;
    renderJournalHelp(entry);
    syncControls();
    return;
  }

  try {
    if (!hasHelp) {
      await loadJournalHelp(entry, source);
    }
    if (entry.helpSource === source) {
      entry.helpStage = Math.max(1, entry.helpStage + 1);
      renderJournalHelp(entry);
    }
  } catch (error) {
    addFeedback("Подсказка", error.message, "error");
  } finally {
    syncControls();
  }
}

function resetJournalHelp(entry, source) {
  entry.helpSource = source;
  entry.helpData = null;
  entry.helpPending = null;
  entry.helpFailed = false;
  entry.helpStage = 0;
  if (entry.helpNode) {
    entry.helpNode.textContent = "";
    entry.helpNode.hidden = true;
  }
  if (entry.helpButton) {
    entry.helpButton.textContent = COPY.buttons.showMeaning;
  }
}

function loadJournalHelp(entry, source) {
  const value = cleanTranscriptText(source);
  if (!hasTranslatableText(value)) return Promise.resolve(null);
  if (entry.helpSource === value && entry.helpData) {
    return Promise.resolve(entry.helpData);
  }
  if (entry.helpSource === value && entry.helpPending) {
    return entry.helpPending;
  }

  const cacheKey = buildAssistantHelpCacheKey(value, entry.planStepIndex);
  const cached = getLimitedMapEntry(state.assistantHelpCache, cacheKey);
  if (cached && Object.prototype.hasOwnProperty.call(cached, "data")) {
    entry.helpSource = value;
    entry.helpData = cached.data;
    entry.helpFailed = false;
    return Promise.resolve(cached.data);
  }
  if (cached?.promise) {
    entry.helpSource = value;
    entry.helpPending = cached.promise
      .then((data) => {
        if (entry.helpSource === value) {
          entry.helpData = data;
          entry.helpFailed = false;
        }
        return data;
      })
      .finally(() => {
        entry.helpPending = null;
        syncControls();
      });
    return entry.helpPending;
  }

  entry.helpSource = value;
  entry.helpFailed = false;
  const pending = withModelRequest(() =>
    postJson("/api/assistant-help", {
      scenarioId: state.scenario?.id || "",
      assistantText: value,
      currentStepIndex: entry.planStepIndex,
      recentDialogue: buildRecentDialogueContext()
    })
  )
    .then((help) => {
      const data = normalizeAssistantHelp(help);
      setLimitedMapEntry(state.assistantHelpCache, cacheKey, { data });
      if (entry.helpSource === value) {
        entry.helpData = data;
      }
      return data;
    })
    .catch((error) => {
      state.assistantHelpCache.delete(cacheKey);
      if (entry.helpSource === value) {
        entry.helpFailed = true;
      }
      throw error;
    })
    .finally(() => {
      if (entry.helpPending === pending) {
        entry.helpPending = null;
        syncControls();
      }
    });

  entry.helpPending = pending;
  setLimitedMapEntry(state.assistantHelpCache, cacheKey, { promise: pending });
  syncControls();
  return pending;
}

function normalizeAssistantHelp(help) {
  return {
    explanationRu: cleanTranscriptText(help?.explanationRu),
    replyRu: cleanTranscriptText(help?.replyRu),
    replyGreek: cleanTranscriptText(help?.replyGreek)
  };
}

function renderJournalHelp(entry) {
  ensureJournalHelpNode(entry);
  if (!entry.helpStage || !entry.helpData) {
    entry.helpNode.hidden = true;
    entry.helpButton.textContent = COPY.buttons.showMeaning;
    return;
  }

  const blocks = [];
  if (entry.helpStage >= 1) {
    blocks.push(["Что это значит", entry.helpData.explanationRu]);
  }
  if (entry.helpStage >= 2) {
    blocks.push(["Что сказать", entry.helpData.replyRu]);
  }
  if (entry.helpStage >= 3) {
    blocks.push(["Перевод", entry.helpData.replyGreek]);
  }

  entry.helpNode.replaceChildren(
    ...blocks.map(([title, text]) => {
      const block = document.createElement("span");
      const label = document.createElement("strong");
      const copy = document.createElement("span");
      label.textContent = title;
      copy.textContent = text || "Нет подсказки.";
      block.append(label, copy);
      return block;
    })
  );
  entry.helpNode.hidden = false;
  entry.helpButton.textContent =
    entry.helpStage === 1
      ? COPY.buttons.showSuggestedReply
      : entry.helpStage === 2
        ? COPY.buttons.showGreekReply
        : COPY.buttons.hideHint;
  scrollJournalToBottom();
}

function ensureJournalHelpNode(entry) {
  if (entry.helpNode) return;
  entry.helpNode = document.createElement("div");
  entry.helpNode.className = "journal-help";
  entry.helpNode.hidden = true;
  entry.item.insertBefore(entry.helpNode, entry.translationNode);
}

function updateJournalHelpButton(entry, modelBusy = isModelBusy()) {
  if (!entry?.helpButton) return;
  const source = entry.text.trim();
  if (!hasTranslatableText(source)) {
    entry.helpButton.disabled = true;
    entry.helpButton.setAttribute("aria-busy", "false");
    entry.helpButton.textContent = COPY.buttons.showMeaning;
    return;
  }

  const hasPending = entry.helpSource === source && entry.helpPending;
  if (hasPending) {
    entry.helpButton.disabled = true;
    entry.helpButton.setAttribute("aria-busy", "true");
    entry.helpButton.textContent = "Готовлю";
    return;
  }

  const hasHelp = entry.helpSource === source && entry.helpData;
  const hasFailed = entry.helpSource === source && entry.helpFailed;
  entry.helpButton.disabled = modelBusy && !hasHelp;
  entry.helpButton.setAttribute("aria-busy", "false");
  if (hasFailed && !hasHelp) {
    entry.helpButton.textContent = "Повторить";
    return;
  }
  if (!entry.helpStage) {
    entry.helpButton.textContent = COPY.buttons.showMeaning;
  } else if (entry.helpStage === 1) {
    entry.helpButton.textContent = COPY.buttons.showSuggestedReply;
  } else if (entry.helpStage === 2) {
    entry.helpButton.textContent = COPY.buttons.showGreekReply;
  } else {
    entry.helpButton.textContent = COPY.buttons.hideHint;
  }
}

function buildAssistantHelpCacheKey(text, stepIndex) {
  return [state.scenario?.id || "", stepIndex, cleanTranscriptText(text)].join("\n");
}

function ensureJournalReview(entry) {
  if (entry.reviewNode) return;
  const review = document.createElement("div");
  review.className = "journal-review";
  const title = document.createElement("button");
  title.type = "button";
  title.className = "journal-review-toggle";
  title.textContent = "Разбор преподавателя";
  title.setAttribute("aria-expanded", "true");
  title.addEventListener("click", () => {
    entry.reviewUserToggled = true;
    setJournalReviewCollapsed(entry, !entry.reviewCollapsed);
  });
  const text = document.createElement("p");
  review.append(title, text);
  entry.reviewNode = review;
  entry.reviewButton = title;
  entry.reviewText = text;
  entry.item.append(review);
}

function updateJournalReview(entry) {
  if (!entry.reviewText) return;
  const text = normalizeReviewText(entry.reviewRaw);
  const hasIssues = reviewHasCorrections(text);
  entry.reviewText.textContent = text;
  entry.reviewNode.classList.toggle("journal-review--ok", !hasIssues);
  entry.reviewNode.classList.toggle("journal-review--issues", hasIssues);
  if (!entry.reviewUserToggled) {
    setJournalReviewCollapsed(entry, !hasIssues);
  }
}

function setJournalReviewCollapsed(entry, collapsed) {
  if (!entry.reviewText || !entry.reviewButton) return;
  entry.reviewCollapsed = Boolean(collapsed);
  entry.reviewText.hidden = entry.reviewCollapsed;
  entry.reviewButton.setAttribute("aria-expanded", String(!entry.reviewCollapsed));
  entry.reviewButton.textContent = "Разбор преподавателя";
}

function setJournalNote(entryId, text, tone = "normal") {
  const entry = state.journalEntries.get(entryId);
  if (!entry) {
    addFeedback("Заметка", text, tone);
    return;
  }
  if (!entry.noteNode) {
    entry.noteNode = document.createElement("p");
    entry.item.append(entry.noteNode);
  }
  entry.noteNode.className = `journal-note ${tone === "warning" ? "journal-note--warning" : ""}`.trim();
  entry.noteNode.textContent = text;
}

function getJournalSpeaker(role) {
  if (role === "assistant") return "Собеседник";
  if (role === "learner") return "Вы";
  return "Событие";
}

function formatJournalTime(date) {
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function cleanTranscriptText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function analyzeLearnerRecognition(text) {
  const greekTokens = getGreekTokens(text);
  const unknownWords = getUnknownGreekWords(text);
  const unknownKeys = new Set(unknownWords.map((word) => normalizeGreekWord(word)));
  const unknownTokenCount = greekTokens.filter((token) =>
    unknownKeys.has(normalizeGreekWord(token))
  ).length;
  const closeMatches = unknownWords
    .map((word) => ({ word, suggestion: findLikelyKnownGreekWord(word) }))
    .filter((match) => match.suggestion);
  const hasNonGreekLetters = /[A-Za-zА-Яа-яЁё]/u.test(text);
  const allGreekTokensUnknown = greekTokens.length > 0 && unknownTokenCount === greekTokens.length;
  const mostlyUnknownGreek =
    greekTokens.length > 1 && unknownTokenCount / greekTokens.length >= 0.5;
  const poorlyRecognized =
    !greekTokens.length ||
    hasNonGreekLetters ||
    closeMatches.length > 0 ||
    allGreekTokensUnknown ||
    mostlyUnknownGreek;

  return {
    poorlyRecognized,
    hasNonGreekLetters,
    classification: poorlyRecognized ? "poor_asr" : "clear",
    scenarioNeededWords: [],
    greekTokens,
    unknownWords,
    closeMatches
  };
}

function getScenarioPlausibleUnknownWords(unknownWords) {
  const scenario = state.scenario?.scenario;
  if (!scenario || !Array.isArray(unknownWords) || !unknownWords.length) return [];
  const scenarioText = [scenario.topicTitle, scenario.topicBrief, scenario.learnerMission].join(" ");
  const needed = [];

  if (/вино|винн/iu.test(scenarioText)) {
    for (const word of unknownWords) {
      if (normalizeGreekWord(word) === "κρασι") needed.push("κρασί");
    }
  }

  return uniqueStrings(needed);
}

function getGreekTokens(text) {
  return String(text || "").match(/[\u0370-\u03ff\u1f00-\u1fff]+/giu) || [];
}

function findLikelyKnownGreekWord(word) {
  const normalized = normalizeGreekWord(word);
  if (!normalized) return "";

  let best = null;
  for (const knownWord of state.words) {
    const known = normalizeGreekWord(knownWord.greek);
    if (!known || known === normalized) continue;
    const threshold = getGreekEditDistanceThreshold(normalized, known);
    if (!threshold || Math.abs(normalized.length - known.length) > threshold) continue;
    if (normalized[0] !== known[0]) continue;

    const distance = limitedEditDistance(normalized, known, threshold);
    if (distance <= threshold && (!best || distance < best.distance)) {
      best = { word: knownWord.greek, distance };
    }
  }

  return best?.word || "";
}

function getGreekEditDistanceThreshold(left, right) {
  const longest = Math.max(left.length, right.length);
  if (longest < 3) return 0;
  if (longest <= 5) return 1;
  if (longest <= 8) return 2;
  return 3;
}

function limitedEditDistance(left, right, limit) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let i = 1; i <= left.length; i += 1) {
    const current = [i];
    let rowMin = current[0];
    for (let j = 1; j <= right.length; j += 1) {
      const substitutionCost = left[i - 1] === right[j - 1] ? 0 : 1;
      const value = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + substitutionCost
      );
      current[j] = value;
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > limit) return limit + 1;
    previous = current;
  }

  return previous[right.length];
}

function buildPoorRecognitionNote(recognition) {
  const closeMatches = recognition.closeMatches
    .map((match) => `${match.word} → ${match.suggestion}`)
    .join(", ");
  if (closeMatches) {
    return `Фраза плохо распознана. Подозрительные формы не перенесены в словарь: ${closeMatches}`;
  }
  return "Фраза плохо распознана. Новые слова не перенесены в словарь автоматически.";
}

function formatRecognitionContext(recognition) {
  if (recognition?.classification === "unknown_but_plausible") {
    return [
      "Качество распознавания: фраза понятна, но содержит сценарно нужное новое слово.",
      `Сценарно нужные новые слова: ${recognition.scenarioNeededWords.join(", ")}.`,
      recognition.unknownWords.length
        ? `Остальные неизвестные формы не считай заменой объекта сценария: ${recognition.unknownWords.join(", ")}.`
        : ""
    ]
      .filter(Boolean)
      .join("\n");
  }
  if (!recognition?.poorlyRecognized) {
    return "Качество распознавания: фраза распознана достаточно ясно.";
  }

  const details = ["Качество распознавания: фраза плохо распознана."];
  if (recognition.hasNonGreekLetters) {
    details.push("В распознанном ответе есть не греческие буквы.");
  }
  if (recognition.closeMatches.length) {
    details.push(
      `Подозрительные формы похожи на слова из словаря: ${recognition.closeMatches
        .map((match) => `${match.word} → ${match.suggestion}`)
        .join(", ")}.`
    );
  }
  if (recognition.unknownWords.length) {
    details.push(`Неизвестные формы не добавлены в словарь: ${recognition.unknownWords.join(", ")}.`);
  }
  return details.join("\n");
}

function primePoorRecognitionReview(entry) {
  ensureJournalReview(entry);
  entry.reviewRaw = "Что получилось\nФраза плохо распознана.\n";
  updateJournalReview(entry);
}

function uniqueStrings(values) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];
}

function normalizeComparableGreek(text) {
  return normalizeGreekWord(cleanTranscriptText(text));
}

function hasTranslatableText(text) {
  return Boolean(text && text !== EMPTY_TRANSCRIPT && /[\u0370-\u03ff\u1f00-\u1fff]/iu.test(text));
}

function clampNumber(value, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function normalizeReviewText(text) {
  return String(text || "")
    .replace(
      /(?:^|\n)\s*(?:Хорошо,\s*)?(?:Сейчас(?:\s+\S+){0,4}\s+(?:разберу|проверю)|Давай\s+[^.\n]*проверим)[^\n.]*[.:]?\s*/giu,
      "\n"
    )
    .replace(/\s*\|\s*/g, "\n")
    .replace(/\bИсправление\s*:/giu, "Что исправить:")
    .replace(/\bЛучше\s*:/giu, "Как лучше сказать:")
    .replace(/\bПричина\s*:/giu, "Почему так:")
    .replace(/([^\n])\s*(Что получилось|Что исправить|Как лучше сказать|Почему так)\s*:?\s*/giu, "$1\n$2\n")
    .replace(/^\s*(Что получилось|Что исправить|Как лучше сказать|Почему так)\s*:?\s*/giu, "$1\n")
    .replace(/\bОК\b/giu, "Хорошо")
    .replace(/\.{3,}/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function reviewHasCorrections(text) {
  const normalized = String(text || "")
    .toLocaleLowerCase("ru-RU")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return false;

  const noIssuePatterns = [
    /исправлять ничего не нужно/u,
    /ничего исправлять не нужно/u,
    /исправлений не требуется/u,
    /исправлений нет/u,
    /ошибок нет/u,
    /фраза звучит естественно/u
  ];
  const issuePatterns = [
    /что исправить\s+(?!исправлять ничего не нужно|ничего исправлять не нужно|исправлений не требуется|исправлений нет|нет\b)/u,
    /звучит неестественно/u,
    /неверн/u,
    /(?:есть\s+)?ошибка\s+в/u,
    /ошибку/u,
    /нестандартн/u,
    /не подходит/u,
    /непонятн/u,
    /плохо распознан/u,
    /нужно использовать/u,
    /нужно\s+(?:поставить|заменить|сказать|употребить|использовать)/u,
    /требует\s+(?:винительного|родительного|дательного|формы|падежа)/u
  ];

  return issuePatterns.some((pattern) => pattern.test(normalized))
    ? true
    : !noIssuePatterns.some((pattern) => pattern.test(normalized)) &&
        normalized.includes("что исправить");
}

function compactReviewText(text) {
  return normalizeReviewText(text).replace(/\s+/g, " ").trim();
}

function createJournalId(prefix) {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function scrollJournalToBottom() {
  requestAnimationFrame(() => {
    els.feedbackList.scrollTop = els.feedbackList.scrollHeight;
  });
}

async function addWordsFromImport() {
  if (state.importingWords || state.loadingDictionary || isModelBusy()) return;

  const text = els.wordImportInput.value.trim();
  if (!text) return;

  state.importingWords = true;
  syncControls();
  try {
    const result = await withModelRequest(() =>
      postJson("/api/words/import", {
        text
      })
    );
    state.words = result.words || [];
    const added = result.added || [];
    if (added.length) {
      extendActiveScenarioWords(added);
      renderWords();
      syncRealtimeVocabulary();
      els.wordImportInput.value = "";
      addFeedback(
        "Активный словарь",
        `Добавлены слова: ${added.map((word) => word.greek).join(", ")}`,
        "warning"
      );
    } else {
      addFeedback("Активный словарь", "Новых слов не найдено.", "warning");
    }
  } catch (error) {
    addFeedback("Активный словарь", error.message, "error");
  } finally {
    state.importingWords = false;
    syncControls();
  }
}

function extendActiveScenarioWords(addedWords) {
  const scenario = state.scenario?.scenario;
  if (!scenario || !Array.isArray(addedWords) || !addedWords.length) return;
  const targetKeys = new Set((scenario.targetWords || []).map((word) => normalizeGreekWord(word)));
  const pendingKeys = new Set(state.pendingScenarioWords.map((word) => normalizeGreekWord(word)));
  const accepted = [];

  for (const word of addedWords) {
    const greek = cleanTranscriptText(word.greek);
    const key = normalizeGreekWord(greek);
    if (!key || !pendingKeys.has(key)) continue;
    accepted.push(greek);
    if (!targetKeys.has(key) && scenario.targetWords.length < 18) {
      scenario.targetWords.push(greek);
      targetKeys.add(key);
    }
  }

  if (!accepted.length) return;
  state.pendingScenarioWords = state.pendingScenarioWords.filter(
    (word) =>
      !accepted.some((acceptedWord) => normalizeGreekWord(acceptedWord) === normalizeGreekWord(word))
  );
  scenario.allowedNewWords = uniqueStrings([...(scenario.allowedNewWords || []), ...accepted]);
  renderScenarioTargetWords(scenario.targetWords);
  renderCurrentStepStatus(scenario.conversationPlan);
}

function renderScenarioTargetWords(words = []) {
  els.targetWordsList.replaceChildren(
    ...words.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      chip.lang = "el";
      return chip;
    })
  );
}

function submitWordOnShortcut(event) {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (state.importingWords || state.loadingDictionary || isModelBusy()) return;
    addWordsFromImport();
  }
}

async function removeWord(greek) {
  const key = normalizeGreekWord(greek);
  if (
    !key ||
    state.removingWordKeys.has(key) ||
    state.loadingDictionary ||
    state.importingWords ||
    isModelBusy()
  ) {
    return;
  }

  state.removingWordKeys.add(key);
  syncControls();
  try {
    const result = await postJson("/api/words/remove", { greek });
    state.words = result.words || [];
    renderWords();
    syncRealtimeVocabulary();
  } catch (error) {
    addFeedback("Активный словарь", error.message, "error");
  } finally {
    state.removingWordKeys.delete(key);
    syncControls();
  }
}

async function updateSpokenWordCounts(transcript) {
  try {
    const result = await postJson("/api/words/spoken", { transcript });
    state.words = result.words || state.words;
    renderWords();
  } catch (error) {
    addFeedback("Активный словарь", `Счётчики слов не обновлены: ${error.message}`, "warning");
  }
}

function queueUnknownWordsForImport(words) {
  const queued = [];
  const pending = new Set(
    (els.wordImportInput.value.match(/[\u0370-\u03ff\u1f00-\u1fff]+/giu) || []).map((word) =>
      normalizeGreekWord(word)
    )
  );
  const known = new Set(state.words.map((word) => normalizeGreekWord(word.greek)));

  for (const word of words) {
    const greek = String(word).trim();
    const normalized = normalizeGreekWord(greek);
    if (!normalized || known.has(normalized) || pending.has(normalized)) continue;
    if (findLikelyKnownGreekWord(greek)) continue;
    pending.add(normalized);
    queued.push(greek);
  }

  if (queued.length) {
    appendImportLines(queued);
  }

  return queued;
}

function appendImportLines(words) {
  const current = els.wordImportInput.value.trimEnd();
  const next = words.join("\n");
  els.wordImportInput.value = current ? `${current}\n${next}` : next;
  syncControls();
}

function renderWords() {
  const filter = els.wordSearchInput.value.trim().toLocaleLowerCase("ru-RU");
  const visibleWords = state.words.filter((word) => {
    const haystack = [
      word.greek,
      word.russian,
      word.tag,
      formatWordAddedAt(word.addedAt),
      formatSpokenCount(word.spokenCount)
    ]
      .join(" ")
      .toLocaleLowerCase("ru-RU");
    return haystack.includes(filter);
  });

  els.wordCount.textContent = String(state.words.length);
  els.wordsList.replaceChildren();
  for (const word of visibleWords) {
    const chip = document.createElement("div");
    chip.className = "word-chip";
    const copy = document.createElement("div");
    const greek = document.createElement("strong");
    greek.textContent = word.greek;
    greek.lang = "el";
    const russian = document.createElement("span");
    russian.textContent = [word.russian, word.tag].filter(Boolean).join(" · ");
    const meta = document.createElement("span");
    meta.className = "word-meta";
    meta.textContent = [
      `добавлено ${formatWordAddedAt(word.addedAt)}`,
      `сказано ${formatSpokenCount(word.spokenCount)}`
    ].join(" · ");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "×";
    button.dataset.wordKey = normalizeGreekWord(word.greek);
    button.setAttribute("aria-label", `Удалить ${word.greek}`);
    button.addEventListener("click", () => removeWord(word.greek));
    copy.append(greek, russian, meta);
    chip.append(copy, button);
    els.wordsList.append(chip);
  }
  syncControls();
}

function formatWordAddedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "неизвестно";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function formatSpokenCount(value) {
  const count = Math.max(0, Number.parseInt(value, 10) || 0);
  const mod10 = count % 10;
  const mod100 = count % 100;
  let unit = "раз";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    unit = "раза";
  }
  return `${count} ${unit}`;
}

async function loadDictionary() {
  if (state.loadingDictionary || state.importingWords || isModelBusy()) return false;

  state.loadingDictionary = true;
  syncControls();
  try {
    const result = await getJson("/api/words");
    state.words = result.words || [];
    renderWords();
    syncRealtimeVocabulary();
    return true;
  } catch {
    state.words = [];
    renderWords();
    addFeedback("Активный словарь", "Не удалось загрузить файл словаря.", "error");
    return false;
  } finally {
    state.loadingDictionary = false;
    syncControls();
  }
}

function getUnknownGreekWords(text, options = {}) {
  const vocabulary = buildKnownGreekVocabulary(
    state.words,
    options.allowFixedAssistantWords ? FIXED_ASSISTANT_WORDS : []
  );
  const tokens = getGreekTokens(text);
  const normalizedTokens = tokens.map((token) => normalizeGreekWord(token));
  const phraseCoveredTokenIndexes = findCoveredPhraseTokenIndexes(
    normalizedTokens,
    vocabulary.phraseTokens
  );
  const unknown = new Set();
  for (const [index, token] of tokens.entries()) {
    const normalized = normalizeGreekWord(token);
    if (
      normalized &&
      !vocabulary.singleTokens.has(normalized) &&
      !phraseCoveredTokenIndexes.has(index)
    ) {
      unknown.add(token);
    }
  }
  return [...unknown];
}

function buildKnownGreekVocabulary(words, extraWords = []) {
  const singleTokens = new Set();
  const phraseTokens = [];
  const entries = [
    ...words.map((word) => word?.greek || ""),
    ...extraWords
  ];

  for (const entry of entries) {
    const tokens = getGreekTokens(entry).map((token) => normalizeGreekWord(token)).filter(Boolean);
    if (tokens.length === 1) {
      singleTokens.add(tokens[0]);
    } else if (tokens.length > 1) {
      phraseTokens.push(tokens);
    }
  }

  return { singleTokens, phraseTokens };
}

function findCoveredPhraseTokenIndexes(tokens, phraseTokens) {
  const covered = new Set();
  for (const phrase of phraseTokens) {
    if (!phrase.length || phrase.length > tokens.length) continue;
    for (let index = 0; index <= tokens.length - phrase.length; index += 1) {
      let matches = true;
      for (let offset = 0; offset < phrase.length; offset += 1) {
        if (tokens[index + offset] !== phrase[offset]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        for (let offset = 0; offset < phrase.length; offset += 1) {
          covered.add(index + offset);
        }
      }
    }
  }
  return covered;
}

function normalizeGreekWord(word) {
  return String(word)
    .toLocaleLowerCase("el-GR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ς/g, "σ")
    .replace(/[^\u0370-\u03ff\u1f00-\u1fff]/giu, "");
}

async function getJson(url) {
  const response = await fetch(url);
  return parseJsonResponse(response);
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return parseJsonResponse(response);
}

function getLimitedMapEntry(map, key) {
  if (!map.has(key)) return undefined;
  const value = map.get(key);
  map.delete(key);
  map.set(key, value);
  return value;
}

function setLimitedMapEntry(map, key, value, limit = CACHE_ENTRY_LIMIT) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > limit) {
    map.delete(map.keys().next().value);
  }
}

function getTranslation(source) {
  const text = cleanTranscriptText(source);
  if (!hasTranslatableText(text)) return Promise.resolve("");

  const cached = getLimitedMapEntry(state.translationCache, text);
  if (cached && Object.prototype.hasOwnProperty.call(cached, "text")) {
    return Promise.resolve(cached.text);
  }
  if (cached?.promise) return cached.promise;

  const promise = postJson("/api/translate", { text })
    .then((result) => {
      const translation = result.translation || "";
      setLimitedMapEntry(state.translationCache, text, { text: translation });
      return translation;
    })
    .catch((error) => {
      state.translationCache.delete(text);
      throw error;
    });
  setLimitedMapEntry(state.translationCache, text, { promise });
  return promise;
}

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || response.statusText);
  }
  return data;
}
