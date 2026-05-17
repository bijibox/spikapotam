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
  characterName: document.querySelector("#characterName"),
  characterRole: document.querySelector("#characterRole"),
  topicTitle: document.querySelector("#topicTitle"),
  learnerMission: document.querySelector("#learnerMission"),
  targetWordsList: document.querySelector("#targetWordsList"),
  learnerChecklist: document.querySelector("#learnerChecklist"),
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
    hideTranslation: "Скрыть перевод"
  },
  status: {
    inactive: "Ожидает запуска",
    connecting: "Подключение",
    live: "Идёт тренировка",
    listening: "Слушает",
    processing: "Обрабатывает"
  }
};

const EMPTY_TRANSCRIPT = "Ожидает реплику";
const REALTIME_RESPONSE_TIMEOUT_MS = 90_000;

const state = {
  words: [],
  scenario: null,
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
  realtimeResponseInFlight: false,
  activeRealtimeResponseId: "",
  realtimeResponseQueue: [],
  realtimeResponseTimer: null,
  responseMeta: new Map(),
  journalEntries: new Map(),
  audioEntries: new Map(),
  audioTranscriptBuffers: new Map(),
  reviewEntries: new Map(),
  pendingReviewEntryIds: [],
  planStepIndex: 0,
  planStepStatuses: [],
  planProgressSerial: 0,
  lastPlanProgress: null,
  assistantTranslationSource: "",
  assistantTranslationText: "",
  assistantTranslationPending: null,
  assistantTranslationFailed: false,
  translationCache: new Map()
};

init();

async function init() {
  bindEvents();
  refreshStatus();
  await loadDictionary();
}

function bindEvents() {
  els.newConversationButton.addEventListener("click", createScenario);
  els.startButton.addEventListener("click", startRealtime);
  els.stopButton.addEventListener("click", stopRealtime);
  els.clearFeedbackButton.addEventListener("click", () => {
    if (isModelBusy()) return;
    els.feedbackList.replaceChildren();
    state.journalEntries.clear();
    state.audioEntries.clear();
    state.audioTranscriptBuffers.clear();
    state.reviewEntries.clear();
    state.pendingReviewEntryIds = [];
    state.translationCache.clear();
  });
  els.resetWordsButton.addEventListener("click", () => loadDictionary());
  els.addWordButton.addEventListener("click", addWordsFromImport);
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
    ? "Создание"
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

  updateAssistantTranslationButton(modelBusy);
  syncJournalTranslationButtons(modelBusy);
  syncWordRemoveButtons(modelBusy);
}

function syncJournalTranslationButtons(modelBusy = isModelBusy()) {
  for (const entry of state.journalEntries.values()) {
    updateJournalTranslationButton(entry, modelBusy);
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

async function createScenario(options = {}) {
  const { stopActiveSession = true, allowWhileStarting = false } = options;
  if (state.creatingScenario || (!allowWhileStarting && state.startingRealtime) || isModelBusy()) {
    return false;
  }

  state.creatingScenario = true;
  syncControls();
  if (stopActiveSession) stopRealtime();
  try {
    const payload = { knownWords: state.words };
    const result = await withModelRequest(() => postJson("/api/scenario", payload));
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
    return true;
  } catch (error) {
    addFeedback("Не удалось создать сценарий", error.message, "error");
    return false;
  } finally {
    state.creatingScenario = false;
    syncControls();
  }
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
  els.targetWordsList.replaceChildren(
    ...scenario.targetWords.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      return chip;
    })
  );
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
  state.planProgressSerial += 1;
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
  state.realtimeSessionSerial += 1;
  state.startingRealtime = false;
  resetRealtimeResponseState();
  if (state.dc) state.dc.close();
  if (state.pc) state.pc.close();
  if (state.localStream) {
    state.localStream.getTracks().forEach((track) => track.stop());
  }
  state.dc = null;
  state.pc = null;
  state.localStream = null;
  state.pendingReviewEntryIds = [];
  els.voiceState.textContent = COPY.status.inactive;
  els.voiceOrbit.classList.remove("is-live");
  syncControls();
}

function updateConnectionState(connectionState) {
  if (connectionState === "failed" || connectionState === "closed") {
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
    markRealtimeResponseCreated(event.response.id);
    const metadata = { ...(event.response.metadata || {}) };
    if (
      !metadata.journalEntryId &&
      metadata.kind !== "greek_reply" &&
      responseLooksLikeTextReview(event.response)
    ) {
      metadata.journalEntryId = state.pendingReviewEntryIds.shift();
    } else if (metadata.journalEntryId) {
      removePendingReviewEntry(metadata.journalEntryId);
    }
    state.responseMeta.set(event.response.id, metadata);
  }

  if (event.type === "input_audio_buffer.speech_started") {
    els.voiceState.textContent = COPY.status.listening;
  }

  if (event.type === "input_audio_buffer.speech_stopped") {
    els.voiceState.textContent = COPY.status.processing;
  }

  if (event.type === "conversation.item.input_audio_transcription.completed") {
    handleUserTranscript(event.transcript || "");
  }

  if (event.type === "response.output_text.delta" || event.type === "response.text.delta") {
    appendLearnerReview(event.response_id || event.item_id || "text", event.delta || "");
  }

  if (
    event.type === "response.output_audio_transcript.delta" ||
    event.type === "response.audio_transcript.delta"
  ) {
    appendAssistantTranscriptDelta(event);
  }

  if (
    event.type === "response.output_audio_transcript.done" ||
    event.type === "response.audio_transcript.done"
  ) {
    finishAssistantTranscript(event);
    els.voiceState.textContent = COPY.status.live;
  }

  if (event.type === "response.done") {
    captureResponseDone(event);
    finishRealtimeResponse(event.response?.id || "");
    els.voiceState.textContent = COPY.status.live;
  }

  if (event.type === "error") {
    handleRealtimeError(event);
  }
}

async function handleUserTranscript(transcript) {
  const value = cleanTranscriptText(transcript);
  els.userTranscript.textContent = value;
  if (!value) {
    els.userTranscript.textContent = EMPTY_TRANSCRIPT;
    addFeedback("Речь не распознана", "Повторите фразу ещё раз.", "warning");
    requestGreekReply();
    return;
  }
  const entry = addSpeechEntry("learner", value);
  void updateSpokenWordCounts(value);
  prefetchJournalTranslation(entry);
  const unknown = getUnknownGreekWords(transcript);
  const queued = queueUnknownWordsForImport(unknown);
  if (queued.length) {
    setJournalNote(
      entry.id,
      `Новые слова перенесены в поле словаря: ${queued.join(", ")}`,
      "warning"
    );
  }
  requestCorrection(transcript, queued, entry.id);
  await updatePlanProgressFromLearner(transcript, entry.id);
  requestGreekReply();
}

async function updatePlanProgressFromLearner(transcript, journalEntryId) {
  const scenario = state.scenario?.scenario;
  const scenarioId = state.scenario?.id;
  const plan = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  if (!scenarioId || !plan.length) return;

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
    if (serial !== state.planProgressSerial) return;
    applyPlanProgress(progress);
  } catch (error) {
    if (serial === state.planProgressSerial && journalEntryId) {
      setJournalNote(journalEntryId, `План не обновлён: ${error.message}`, "warning");
    }
  }
}

function applyPlanProgress(progress) {
  const scenario = state.scenario?.scenario;
  const plan = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  if (!plan.length) return;

  const currentStepIndex = clampNumber(progress.currentStepIndex, 0, plan.length - 1);
  const nextStepIndex = clampNumber(progress.nextStepIndex, currentStepIndex, plan.length);
  state.lastPlanProgress = progress;

  if (progress.completesCurrentStep) {
    state.planStepStatuses[currentStepIndex] = "completed";
    for (let index = 0; index < nextStepIndex; index += 1) {
      state.planStepStatuses[index] = "completed";
    }
  }

  state.planStepIndex = nextStepIndex;
  renderLearnerChecklist(plan);
}

function requestCorrection(transcript, queuedWords, journalEntryId) {
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  sendRealtimeEvent(
    {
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
          `Текущий словарь пользователя: ${allowedWords}`,
          "Не считай новое слово ошибкой только потому, что оно новое.",
          "Проверь грамматику, форму, порядок слов и естественность.",
          "Сделай разбор в коротких строках с полными формулировками без сокращений, символа | и многоточий.",
          "Не добавляй вводные фразы вроде «Сейчас разберу» или «Давай проверим».",
          "Начинай сразу с первого полезного заголовка.",
          "Используй такие заголовки, когда они уместны: Что получилось, Что исправить, Как лучше сказать, Почему так.",
          "Если ошибок нет, прямо скажи, что фраза звучит естественно.",
          "Греческий вариант в строке Как лучше сказать должен использовать текущий словарь."
        ].join("\n")
      }
    },
    {
      onSend: () => state.pendingReviewEntryIds.push(journalEntryId)
    }
  );
}

function requestGreekReply() {
  const scenario = state.scenario?.scenario;
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const targetWords = scenario?.targetWords?.join(", ") || "";
  const planLines = formatConversationPlan(scenario?.conversationPlan);
  const currentStepContext = formatCurrentPlanStep(scenario?.conversationPlan);
  const lastProgressContext = formatLastPlanProgress();
  const recentDialogue = buildRecentDialogueContext();
  sendRealtimeEvent({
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
  const targetWords = scenario?.targetWords?.join(", ") || "";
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
    state.realtimeResponseQueue.push({
      event,
      onSend: options.onSend || null
    });
    flushRealtimeResponseQueue();
    syncControls();
    return true;
  }

  state.dc.send(JSON.stringify(event));
  return true;
}

function flushRealtimeResponseQueue() {
  if (state.realtimeResponseInFlight || !state.realtimeResponseQueue.length) {
    syncControls();
    return;
  }

  if (!state.dc || state.dc.readyState !== "open") {
    state.realtimeResponseQueue = [];
    syncControls();
    return;
  }

  const next = state.realtimeResponseQueue.shift();
  state.realtimeResponseInFlight = true;
  state.activeRealtimeResponseId = "";
  armRealtimeResponseTimer();

  try {
    state.dc.send(JSON.stringify(next.event));
    if (next.onSend) next.onSend();
  } catch (error) {
    clearRealtimeResponseTimer();
    state.realtimeResponseInFlight = false;
    addFeedback("Голосовая тренировка", error.message, "error");
  } finally {
    syncControls();
  }
}

function markRealtimeResponseCreated(responseId) {
  state.realtimeResponseInFlight = true;
  state.activeRealtimeResponseId = responseId || state.activeRealtimeResponseId;
  armRealtimeResponseTimer();
  syncControls();
}

function finishRealtimeResponse(responseId = "") {
  if (responseId && state.activeRealtimeResponseId && responseId !== state.activeRealtimeResponseId) {
    return;
  }

  clearRealtimeResponseTimer();
  state.realtimeResponseInFlight = false;
  state.activeRealtimeResponseId = "";
  syncControls();
  queueMicrotask(flushRealtimeResponseQueue);
}

function handleRealtimeError(event) {
  const message = event.error?.message || JSON.stringify(event.error);
  addFeedback("Голосовая тренировка", message, "error");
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
  state.realtimeResponseQueue = [];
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
        const audioEntryKey = state.audioEntries.has(responseId) ? responseId : outputId;
        const entry = ensureAssistantJournalEntry(audioEntryKey);
        updateJournalEntryText(entry.id, content.transcript);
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
  const responseId = getRealtimeResponseId(event, "assistant-audio-current");
  const entry = ensureAssistantJournalEntry(responseId);
  const nextText = `${state.audioTranscriptBuffers.get(responseId) || ""}${event.delta || ""}`;
  state.audioTranscriptBuffers.set(responseId, nextText);
  updateJournalEntryText(entry.id, nextText);
  setAssistantTranscript(nextText);
}

function finishAssistantTranscript(event) {
  const responseId = getRealtimeResponseId(event, "assistant-audio-current");
  const entry = ensureAssistantJournalEntry(responseId);
  const transcript = event.transcript || state.audioTranscriptBuffers.get(responseId) || "";
  updateJournalEntryText(entry.id, transcript);
  setAssistantTranscript(transcript, { prefetch: true });
  validateAssistantWords(transcript, entry.id);
  prefetchJournalTranslation(entry);
  state.audioTranscriptBuffers.delete(responseId);
  if (responseId === "assistant-audio-current") {
    state.audioEntries.delete(responseId);
  }
}

function getRealtimeResponseId(event, fallback) {
  return event.response_id || event.item_id || event.response?.id || fallback;
}

function responseLooksLikeTextReview(response) {
  const modalities = response?.output_modalities || response?.modalities || [];
  if (!Array.isArray(modalities) || !modalities.length) return true;
  return modalities.includes("text") && !modalities.includes("audio");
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

function removePendingReviewEntry(entryId) {
  const index = state.pendingReviewEntryIds.indexOf(entryId);
  if (index >= 0) state.pendingReviewEntryIds.splice(index, 1);
}

function ensureAssistantJournalEntry(responseId) {
  let entryId = state.audioEntries.get(responseId);
  let entry = entryId ? state.journalEntries.get(entryId) : null;
  if (!entry) {
    const created = addSpeechEntry("assistant", "");
    entryId = created.id;
    state.audioEntries.set(responseId, entryId);
    return created;
  }
  return entry;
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
      entry.reviewText.textContent = normalizeReviewText(delta);
      scrollJournalToBottom();
      return;
    }
  }
  entry.reviewRaw = current + delta;
  entry.reviewText.textContent = normalizeReviewText(entry.reviewRaw);
  scrollJournalToBottom();
}

function validateAssistantWords(transcript, entryId = "") {
  const unknown = getUnknownGreekWords(transcript);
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
    text: "",
    textNode: document.createElement("p"),
    translationNode: document.createElement("p"),
    translateButton: null,
    translationSource: "",
    translationText: "",
    translationPending: null,
    translationFailed: false,
    reviewRaw: "",
    reviewNode: null,
    reviewText: null,
    noteNode: null
  };

  entry.textNode.className = role === "system" ? "journal-text" : "journal-text greek-text";
  entry.translationNode.className = "journal-translation";
  entry.translationNode.hidden = true;

  if (translatable) {
    const actions = document.createElement("div");
    actions.className = "journal-actions";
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
  scrollJournalToBottom();
  return entry;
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

function ensureJournalReview(entry) {
  if (entry.reviewNode) return;
  const review = document.createElement("div");
  review.className = "journal-review";
  const title = document.createElement("strong");
  title.textContent = "Разбор преподавателя";
  const text = document.createElement("p");
  review.append(title, text);
  entry.reviewNode = review;
  entry.reviewText = text;
  entry.item.append(review);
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
      /(?:^|\n)\s*(?:Хорошо,\s*)?(?:Сейчас\s+разберу|Давай\s+[^.\n]*проверим|Сейчас\s+проверю)[^\n.]*[.:]?\s*/giu,
      "\n"
    )
    .replace(/\s*\|\s*/g, "\n")
    .replace(/\bИсправление\s*:/giu, "Что исправить:")
    .replace(/\bЛучше\s*:/giu, "Как лучше сказать:")
    .replace(/\bПричина\s*:/giu, "Почему так:")
    .replace(/\bОК\b/giu, "Хорошо")
    .replace(/\.{3,}/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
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

function getUnknownGreekWords(text) {
  const allowed = new Set(state.words.map((word) => normalizeGreekWord(word.greek)));
  const tokens = text.match(/[\u0370-\u03ff\u1f00-\u1fff]+/giu) || [];
  const unknown = new Set();
  for (const token of tokens) {
    const normalized = normalizeGreekWord(token);
    if (normalized && !allowed.has(normalized)) unknown.add(token);
  }
  return [...unknown];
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

function getTranslation(source) {
  const text = cleanTranscriptText(source);
  if (!hasTranslatableText(text)) return Promise.resolve("");

  const cached = state.translationCache.get(text);
  if (cached && Object.prototype.hasOwnProperty.call(cached, "text")) {
    return Promise.resolve(cached.text);
  }
  if (cached?.promise) return cached.promise;

  const promise = postJson("/api/translate", { text })
    .then((result) => {
      const translation = result.translation || "";
      state.translationCache.set(text, { text: translation });
      return translation;
    })
    .catch((error) => {
      state.translationCache.delete(text);
      throw error;
    });
  state.translationCache.set(text, { promise });
  return promise;
}

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || response.statusText);
  }
  return data;
}
