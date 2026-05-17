const els = {
  statusKey: document.querySelector("#statusKey"),
  statusRealtime: document.querySelector("#statusRealtime"),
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
  voiceState: document.querySelector("#voiceState"),
  voiceDetail: document.querySelector("#voiceDetail"),
  userTranscript: document.querySelector("#userTranscript"),
  assistantTranscript: document.querySelector("#assistantTranscript"),
  assistantTranslation: document.querySelector("#assistantTranslation"),
  translateAssistantButton: document.querySelector("#translateAssistantButton"),
  remoteAudio: document.querySelector("#remoteAudio"),
  voiceOrbit: document.querySelector(".voice-orbit")
};

const state = {
  words: [],
  scenario: null,
  pc: null,
  dc: null,
  localStream: null,
  responseMeta: new Map(),
  textNodes: new Map(),
  audioTranscriptBuffer: "",
  assistantTranslationSource: "",
  assistantTranslationText: "",
  apiStatus: null
};

init();

async function init() {
  bindEvents();
  refreshStatus();
  const loaded = await loadDictionary();
  if (loaded) addFeedback("Система", "Словарь загружен.", "warning");
}

function bindEvents() {
  els.newConversationButton.addEventListener("click", createScenario);
  els.startButton.addEventListener("click", startRealtime);
  els.stopButton.addEventListener("click", stopRealtime);
  els.clearFeedbackButton.addEventListener("click", () => {
    els.feedbackList.replaceChildren();
    state.textNodes.clear();
  });
  els.resetWordsButton.addEventListener("click", loadDictionary);
  els.addWordButton.addEventListener("click", addWordsFromImport);
  els.translateAssistantButton.addEventListener("click", toggleAssistantTranslation);
  els.wordImportInput.addEventListener("keydown", submitWordOnShortcut);
  els.wordSearchInput.addEventListener("input", renderWords);
}

async function refreshStatus() {
  try {
    const status = await getJson("/api/status");
    state.apiStatus = status;
    setPill(els.statusKey, status.hasOpenAIKey ? "Spikapotam" : "Нет ключа", status.hasOpenAIKey ? "ok" : "error");
    setPill(els.statusRealtime, "Голос", "wait");
    els.voiceDetail.textContent = "Голосовой режим";
  } catch (error) {
    setPill(els.statusKey, "API ошибка", "error");
    addFeedback("Ошибка", error.message, "error");
  }
}

async function createScenario() {
  stopRealtime();
  setBusy(els.newConversationButton, true, "Генерация");
  try {
    const payload = { knownWords: state.words };
    const result = await postJson("/api/scenario", payload);
    state.scenario = result;
    renderScenario(result.scenario);
    addFeedback(
      "Новый сценарий",
      `${result.scenario.topicTitle}\nПерсонаж: ${result.scenario.characterName}, ${result.scenario.characterRole}`,
      "warning"
    );
  } catch (error) {
    addFeedback("Сценарий не создан", error.message, "error");
  } finally {
    setBusy(els.newConversationButton, false, "Новый разговор");
  }
}

function renderScenario(scenario) {
  els.characterName.textContent = scenario.characterName;
  els.characterRole.textContent = `${scenario.characterRole}. ${scenario.characterPersonality}`;
  els.topicTitle.textContent = scenario.topicTitle;
  els.learnerMission.textContent = scenario.learnerMission;
  els.targetWordsList.replaceChildren(
    ...scenario.targetWords.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      return chip;
    })
  );
  els.userTranscript.textContent = "...";
  setAssistantTranscript(scenario.starterGreek || "...");
}

async function startRealtime() {
  if (!state.scenario) {
    await createScenario();
    if (!state.scenario) return;
  }

  setBusy(els.startButton, true, "Подключение");
  try {
    const pc = new RTCPeerConnection();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.addEventListener("track", (event) => {
      els.remoteAudio.srcObject = event.streams[0];
    });
    pc.addEventListener("connectionstatechange", () => updateConnectionState(pc.connectionState));

    const dc = pc.createDataChannel("oai-events");
    dc.addEventListener("open", () => {
      setPill(els.statusRealtime, "В эфире", "ok");
      els.voiceState.textContent = "Подключена";
      els.stopButton.disabled = false;
      els.voiceOrbit.classList.add("is-live");
      sendInitialGreeting();
    });
    dc.addEventListener("message", handleRealtimeMessage);
    dc.addEventListener("close", () => updateConnectionState("closed"));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const response = await fetch(`/api/realtime/session/${encodeURIComponent(state.scenario.id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/sdp" },
      body: offer.sdp
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.error || response.statusText);
    }
    await pc.setRemoteDescription({
      type: "answer",
      sdp: await response.text()
    });

    state.pc = pc;
    state.dc = dc;
    state.localStream = stream;
  } catch (error) {
    stopRealtime();
    addFeedback("Ошибка голоса", error.message, "error");
  } finally {
    setBusy(els.startButton, false, "Микрофон");
  }
}

function stopRealtime() {
  if (state.dc) state.dc.close();
  if (state.pc) state.pc.close();
  if (state.localStream) {
    state.localStream.getTracks().forEach((track) => track.stop());
  }
  state.dc = null;
  state.pc = null;
  state.localStream = null;
  els.stopButton.disabled = true;
  els.voiceState.textContent = "Отключена";
  els.voiceOrbit.classList.remove("is-live");
  setPill(els.statusRealtime, "Голос", "wait");
}

function updateConnectionState(connectionState) {
  if (connectionState === "connected") {
    setPill(els.statusRealtime, "В эфире", "ok");
  } else if (["failed", "disconnected", "closed"].includes(connectionState)) {
    setPill(els.statusRealtime, connectionState, connectionState === "closed" ? "wait" : "error");
  }
}

function sendInitialGreeting() {
  const scenario = state.scenario?.scenario;
  if (!scenario) return;
  state.audioTranscriptBuffer = "";
  sendRealtimeEvent({
    type: "response.create",
    response: {
      output_modalities: ["audio"],
      instructions: [
        "Начни разговор в заданной роли.",
        "Произнеси только одну короткую греческую реплику.",
        `Используй эту первую реплику, если она естественна: ${scenario.starterGreek}`,
        "Не произноси русский текст."
      ].join("\n")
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
    state.responseMeta.set(event.response.id, event.response.metadata || {});
  }

  if (event.type === "input_audio_buffer.speech_started") {
    els.voiceState.textContent = "Слушает";
  }

  if (event.type === "input_audio_buffer.speech_stopped") {
    els.voiceState.textContent = "Проверяет";
  }

  if (event.type === "conversation.item.input_audio_transcription.completed") {
    handleUserTranscript(event.transcript || "");
  }

  if (event.type === "response.output_text.delta" || event.type === "response.text.delta") {
    appendCorrectionDelta(event.response_id || event.item_id || "text", event.delta || "");
  }

  if (
    event.type === "response.output_audio_transcript.delta" ||
    event.type === "response.audio_transcript.delta"
  ) {
    state.audioTranscriptBuffer += event.delta || "";
    setAssistantTranscript(state.audioTranscriptBuffer || "...");
  }

  if (
    event.type === "response.output_audio_transcript.done" ||
    event.type === "response.audio_transcript.done"
  ) {
    const transcript = event.transcript || state.audioTranscriptBuffer;
    setAssistantTranscript(transcript || "...");
    validateAssistantWords(transcript);
    state.audioTranscriptBuffer = "";
    els.voiceState.textContent = "Подключена";
  }

  if (event.type === "response.done") {
    captureResponseDone(event);
    els.voiceState.textContent = "Подключена";
  }

  if (event.type === "error") {
    addFeedback("Ошибка голоса", event.error?.message || JSON.stringify(event.error), "error");
  }
}

function handleUserTranscript(transcript) {
  els.userTranscript.textContent = transcript || "...";
  const unknown = getUnknownGreekWords(transcript);
  const queued = queueUnknownWordsForImport(unknown);
  if (queued.length) {
    addFeedback(
      "Словарь",
      `В поле добавления: ${queued.join(", ")}`,
      "warning"
    );
  }
  requestCorrection(transcript, queued);
  requestGreekReply();
}

function requestCorrection(transcript, queuedWords) {
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  sendRealtimeEvent({
    type: "response.create",
    response: {
      conversation: "none",
      metadata: { kind: "correction" },
      output_modalities: ["text"],
      instructions: [
        "Ты строгий преподаватель греческого.",
        "Ответь только по-русски и только текстом, максимально компактно.",
        `Фраза ученика: ${transcript || "(нет распознанного текста)"}`,
        `Новые слова ждут добавления в словарь: ${queuedWords.length ? queuedWords.join(", ") : "нет"}`,
        `Текущий словарь пользователя: ${allowedWords}`,
        "Не считай новое слово ошибкой только потому, что оно новое.",
        "Проверь грамматику, форму, порядок слов и естественность.",
        "Формат в одну строку до 180 символов:",
        "Испр.: ... | Лучше: ... | Почему: ...",
        "Греческий вариант в поле Лучше должен использовать текущий словарь."
      ].join("\n")
    }
  });
}

function requestGreekReply() {
  sendRealtimeEvent({
    type: "response.create",
    response: {
      output_modalities: ["audio"],
      instructions: [
        "Ответь ученику голосом только на греческом.",
        "Одна короткая реплика или один вопрос.",
        "Используй только слова из текущего словаря пользователя.",
        "Не произноси русские исправления."
      ].join("\n")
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

  return [
    "Ты строгий голосовой преподаватель греческого языка для русскоязычного ученика.",
    `Текущий словарь пользователя: ${allowedWords}`,
    "Ученик может отвечать как умеет. Новые слова ученика приложение помещает в поле добавления словаря.",
    "Голосом говори только по-гречески, коротко: одна реплика или вопрос.",
    "Не произноси русские исправления голосом.",
    "Текстом пиши только по-русски и компактно: Испр.: ... | Лучше: ... | Почему: ...",
    "Критично исправляй грамматику, форму, порядок слов и естественность.",
    scenario
      ? [
          `Тема: ${scenario.topicTitle}`,
          `Персонаж: ${scenario.characterName}, ${scenario.characterRole}`,
          `Характер: ${scenario.characterPersonality}`,
          `Задача ученика: ${scenario.learnerMission}`,
          `Целевые слова: ${targetWords}`
        ].join("\n")
      : ""
  ].join("\n");
}

function sendRealtimeEvent(event) {
  if (!state.dc || state.dc.readyState !== "open") return;
  state.dc.send(JSON.stringify(event));
}

function captureResponseDone(event) {
  for (const output of event.response?.output || []) {
    for (const content of output.content || []) {
      if (content.type?.includes("text") && content.text) {
        appendCorrectionDelta(event.response.id, content.text, { final: true });
      }
      if (content.type?.includes("audio") && content.transcript) {
        setAssistantTranscript(content.transcript);
        validateAssistantWords(content.transcript);
      }
    }
  }
}

function setAssistantTranscript(text) {
  const value = String(text || "").trim() || "...";
  els.assistantTranscript.textContent = value;

  if (state.assistantTranslationSource !== value) {
    state.assistantTranslationSource = value;
    state.assistantTranslationText = "";
    els.assistantTranslation.textContent = "";
    els.assistantTranslation.hidden = true;
    els.translateAssistantButton.textContent = "Перевод";
  }

  els.translateAssistantButton.disabled = !hasAssistantText(value);
}

async function toggleAssistantTranslation() {
  const source = els.assistantTranscript.textContent.trim();
  if (!hasAssistantText(source)) return;

  if (!els.assistantTranslation.hidden) {
    els.assistantTranslation.hidden = true;
    els.translateAssistantButton.textContent = "Перевод";
    return;
  }

  if (state.assistantTranslationSource === source && state.assistantTranslationText) {
    showAssistantTranslation();
    return;
  }

  setBusy(els.translateAssistantButton, true, "...");
  try {
    const result = await postJson("/api/translate", { text: source });
    state.assistantTranslationSource = source;
    state.assistantTranslationText = result.translation || "";
    showAssistantTranslation();
  } catch (error) {
    addFeedback("Перевод", error.message, "error");
    els.translateAssistantButton.textContent = "Перевод";
  } finally {
    els.translateAssistantButton.disabled = !hasAssistantText(source);
  }
}

function showAssistantTranslation() {
  els.assistantTranslation.textContent = state.assistantTranslationText || "";
  els.assistantTranslation.hidden = false;
  els.translateAssistantButton.textContent = "Скрыть";
}

function hasAssistantText(text) {
  return Boolean(text && text !== "...");
}

function appendCorrectionDelta(id, delta, options = {}) {
  if (!delta) return;
  let node = state.textNodes.get(id);
  if (!node && options.final) {
    for (const existing of state.textNodes.values()) {
      if (existing.querySelector("p")?.textContent === delta) return;
    }
  }
  if (!node) {
    node = addFeedback("Испр.", "", "normal", id);
    state.textNodes.set(id, node);
  }
  const paragraph = node.querySelector("p");
  const current = paragraph.textContent;
  if (options.final && current) {
    if (current === delta || current.endsWith(delta)) return;
    if (delta.startsWith(current)) {
      paragraph.textContent = delta;
      return;
    }
  }
  paragraph.textContent += delta;
  node.scrollIntoView({ block: "nearest" });
}

function validateAssistantWords(transcript) {
  const unknown = getUnknownGreekWords(transcript);
  if (!unknown.length) return;
  addFeedback(
    "Словарь",
    `В ответе встретилось новое слово: ${unknown.join(", ")}`,
    "warning"
  );
}

function addFeedback(title, text, tone = "normal", id = "") {
  const item = document.createElement("article");
  item.className = `feedback-item ${tone === "normal" ? "" : tone}`.trim();
  if (id) item.dataset.responseId = id;
  const heading = document.createElement("strong");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  item.append(heading, paragraph);
  els.feedbackList.prepend(item);
  return item;
}

async function addWordsFromImport() {
  const text = els.wordImportInput.value.trim();
  if (!text) return;

  setBusy(els.addWordButton, true, "Добавление");
  try {
    const result = await postJson("/api/words/import", {
      text
    });
    state.words = result.words || [];
    const added = result.added || [];
    if (added.length) {
      renderWords();
      syncRealtimeVocabulary();
      els.wordImportInput.value = "";
      addFeedback("Словарь", `Добавлено: ${added.map((word) => word.greek).join(", ")}`, "warning");
    } else {
      addFeedback("Словарь", "Новых слов не найдено.", "warning");
    }
  } catch (error) {
    addFeedback("Словарь", error.message, "error");
  } finally {
    setBusy(els.addWordButton, false, "Добавить");
  }
}

function submitWordOnShortcut(event) {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    addWordsFromImport();
  }
}

async function removeWord(greek) {
  try {
    const result = await postJson("/api/words/remove", { greek });
    state.words = result.words || [];
    renderWords();
    syncRealtimeVocabulary();
  } catch (error) {
    addFeedback("Словарь", error.message, "error");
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
}

function renderWords() {
  const filter = els.wordSearchInput.value.trim().toLocaleLowerCase("ru-RU");
  const visibleWords = state.words.filter((word) => {
    const haystack = `${word.greek} ${word.russian} ${word.tag}`.toLocaleLowerCase("ru-RU");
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
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "×";
    button.setAttribute("aria-label", `Удалить ${word.greek}`);
    button.addEventListener("click", () => removeWord(word.greek));
    copy.append(greek, russian);
    chip.append(copy, button);
    els.wordsList.append(chip);
  }
}

async function loadDictionary() {
  try {
    const result = await getJson("/api/words");
    state.words = result.words || [];
    renderWords();
    syncRealtimeVocabulary();
    return true;
  } catch {
    state.words = [];
    renderWords();
    addFeedback("Словарь", "Не удалось загрузить файл словаря.", "error");
    return false;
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

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || response.statusText);
  }
  return data;
}

function setPill(element, text, tone) {
  element.textContent = text;
  element.classList.remove("status-ok", "status-error", "status-wait");
  element.classList.add(`status-${tone}`);
}

function setBusy(button, busy, label) {
  button.disabled = busy;
  button.textContent = label;
}
