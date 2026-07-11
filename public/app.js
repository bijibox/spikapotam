const els = {
  lessonComposer: document.querySelector("#lessonComposer"),
  lessonWorkspace: document.querySelector("#lessonWorkspace"),
  lessonGoalInput: document.querySelector("#lessonGoalInput"),
  lessonDuration: document.querySelector("#lessonDuration"),
  lessonTopicButtons: [...document.querySelectorAll("[data-topic-family]")],
  newLessonButton: document.querySelector("#newLessonButton"),
  cancelLessonSetupButton: document.querySelector("#cancelLessonSetupButton"),
  openResourcesButton: document.querySelector("#openResourcesButton"),
  openDictionaryButton: document.querySelector("#openDictionaryButton"),
  closeResourcesButton: document.querySelector("#closeResourcesButton"),
  resourcesDialog: document.querySelector("#resourcesDialog"),
  topbarLessonLabel: document.querySelector("#topbarLessonLabel"),
  createScenarioButton: document.querySelector("#createScenarioButton"),
  createTrainingButton: document.querySelector("#createTrainingButton"),
  startTrainingButton: document.querySelector("#startTrainingButton"),
  commitTurnButton: document.querySelector("#commitTurnButton"),
  repeatAssistantButton: document.querySelector("#repeatAssistantButton"),
  slowerAssistantButton: document.querySelector("#slowerAssistantButton"),
  stopTrainingButton: document.querySelector("#stopTrainingButton"),
  finishTrainingButton: document.querySelector("#finishTrainingButton"),
  clearTrainingJournalButton: document.querySelector("#clearTrainingJournalButton"),
  resetWordsButton: document.querySelector("#resetWordsButton"),
  addWordButton: document.querySelector("#addWordButton"),
  wordImportInput: document.querySelector("#wordImportInput"),
  wordSearchInput: document.querySelector("#wordSearchInput"),
  wordCount: document.querySelector("#wordCount"),
  wordsList: document.querySelector("#wordsList"),
  trainingList: document.querySelector("#trainingList"),
  trainingTitle: document.querySelector("#trainingTitle"),
  trainingSummary: document.querySelector("#trainingSummary"),
  trainingStatusPill: document.querySelector("#trainingStatusPill"),
  trainingProgressPill: document.querySelector("#trainingProgressPill"),
  trainingProgressBar: document.querySelector("#trainingProgressBar"),
  trainingJournalList: document.querySelector("#trainingJournalList"),
  journalSubtitle: document.querySelector("#journalSubtitle"),
  journalFilterButtons: [...document.querySelectorAll("[data-journal-filter]")],
  contextTabs: [...document.querySelectorAll("[data-context-tab]")],
  contextPanels: [...document.querySelectorAll("[data-context-panel]")],
  contextStepTitle: document.querySelector("#contextStepTitle"),
  contextStepTask: document.querySelector("#contextStepTask"),
  contextStepWords: document.querySelector("#contextStepWords"),
  contextStepCriterion: document.querySelector("#contextStepCriterion"),
  contextHeadActions: document.querySelector(".context-head-actions"),
  scenarioGenerationPanel: document.querySelector("#scenarioGenerationPanel"),
  generationStatus: document.querySelector("#generationStatus"),
  generationAttempt: document.querySelector("#generationAttempt"),
  generationSteps: document.querySelector("#generationSteps"),
  generationThought: document.querySelector("#generationThought"),
  generationActiveTool: document.querySelector("#generationActiveTool"),
  generationModel: document.querySelector("#generationModel"),
  generationActivityLog: document.querySelector("#generationActivityLog"),
  generationErrors: document.querySelector("#generationErrors"),
  characterName: document.querySelector("#characterName"),
  characterRole: document.querySelector("#characterRole"),
  topicTitle: document.querySelector("#topicTitle"),
  learnerMission: document.querySelector("#learnerMission"),
  targetWordsList: document.querySelector("#targetWordsList"),
  learnerChecklist: document.querySelector("#learnerChecklist"),
  currentStepPanel: document.querySelector("#currentStepPanel"),
  currentActionTitle: document.querySelector("#currentActionTitle"),
  currentCoachLine: document.querySelector("#currentCoachLine"),
  currentStepBadge: document.querySelector("#currentStepBadge"),
  stepProgressRail: document.querySelector("#stepProgressRail"),
  currentStepTitle: document.querySelector("#currentStepTitle"),
  currentStepQuestion: document.querySelector("#currentStepQuestion"),
  currentStepReason: document.querySelector("#currentStepReason"),
  currentActionWords: document.querySelector("#currentActionWords"),
  currentStepHint: document.querySelector("#currentStepHint"),
  showCurrentHintButton: document.querySelector("#showCurrentHintButton"),
  routeMode: document.querySelector("#routeMode"),
  addNeededWordsButton: document.querySelector("#addNeededWordsButton"),
  voiceState: document.querySelector("#voiceState"),
  voiceDetail: document.querySelector("#voiceDetail"),
  userTranscript: document.querySelector("#userTranscript"),
  latestTurnReview: document.querySelector("#latestTurnReview"),
  assistantTranscript: document.querySelector("#assistantTranscript"),
  assistantTranslation: document.querySelector("#assistantTranslation"),
  translateAssistantButton: document.querySelector("#translateAssistantButton"),
  remoteAudio: document.querySelector("#remoteAudio"),
  voiceOrbit: document.querySelector(".voice-orbit"),
  readinessPanel: document.querySelector("#readinessPanel"),
  readinessStatus: document.querySelector("#readinessStatus"),
  readinessDetail: document.querySelector("#readinessDetail"),
  readinessWordCount: document.querySelector("#readinessWordCount"),
  readinessTrainingCount: document.querySelector("#readinessTrainingCount"),
  readinessProgress: document.querySelector("#readinessProgress"),
  trainingRecap: document.querySelector("#trainingRecap"),
  trainingRecapTitle: document.querySelector("#trainingRecapTitle"),
  trainingRecapDetail: document.querySelector("#trainingRecapDetail"),
  trainingRecapFocus: document.querySelector("#trainingRecapFocus"),
  recapMetricProgress: document.querySelector("#recapMetricProgress"),
  recapMetricWords: document.querySelector("#recapMetricWords"),
  recapMetricIssues: document.querySelector("#recapMetricIssues")
};

const COPY = {
  buttons: {
    createScenario: "Собрать мой урок",
    addWords: "Добавить слова",
    startPractice: "Начать урок",
    showTranslation: "Показать перевод",
    hideTranslation: "Скрыть перевод",
    showMeaning: "Что это значит",
    showSuggestedReply: "Что сказать?",
    showGreekReply: "Перевод",
    hideHint: "Скрыть"
  },
  status: {
    inactive: "Ожидает запуска",
    connecting: "Подключение",
    live: "Идёт урок",
    listening: "Слушает",
    processing: "Обрабатывает",
    completed: "Урок завершён"
  }
};

const EMPTY_TRANSCRIPT = "Ожидает реплику";
const DICTIONARY_MIN_WORDS = 20;
const REALTIME_RESPONSE_TIMEOUT_MS = 90_000;
// Пауза, в течение которой ученик может продолжить фразу: куски транскрипции склеиваются в одну реплику.
const LEARNER_TURN_GRACE_MS = 2_500;
const JOURNAL_ENTRY_LIMIT = 100;
const CACHE_ENTRY_LIMIT = 200;
const RECENT_SCENARIO_STORAGE_KEY = "spikapotam.recentScenarios.v1";
const RECENT_SCENARIO_LIMIT = 12;
const FIXED_ASSISTANT_WORDS = ["δεν", "καταλαβαίνω"];

const state = {
  words: [],
  scenario: null,
  trainings: [],
  selectedTrainingId: "",
  activeTrainingId: "",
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
  apiStatus: {
    loaded: false,
    hasOpenAIKey: false,
    assistantName: "Spikapotam"
  },
  pc: null,
  dc: null,
  localStream: null,
  creatingScenario: false,
  startingRealtime: false,
  loadingDictionary: false,
  importingWords: false,
  removingWordKeys: new Set(),
  selectedTopicFamily: "",
  composerOpen: true,
  lessonBrief: null,
  recentScenarios: loadRecentScenarioHistory(),
  activeContextTab: "step",
  journalFilter: "dialog",
  renderedJournalTrainingId: "",
  modelRequestCount: 0,
  realtimeSessionSerial: 0,
  stoppingRealtime: false
};

init();

async function init() {
  bindEvents();
  setContextTab(state.activeContextTab);
  setJournalFilter(state.journalFilter);
  renderReadinessPanel();
  renderTrainingRecap(null);
  syncAppView();
  refreshStatus();
  await loadDictionary();
}

function bindEvents() {
  els.createScenarioButton.addEventListener("click", createScenarioWithProgress);
  els.createTrainingButton.addEventListener("click", createTrainingFromScenario);
  els.startTrainingButton.addEventListener("click", startRealtime);
  els.commitTurnButton.addEventListener("click", () => commitLearnerTurn());
  els.repeatAssistantButton.addEventListener("click", () => requestCoachRepeat(false));
  els.slowerAssistantButton.addEventListener("click", () => requestCoachRepeat(true));
  els.stopTrainingButton.addEventListener("click", stopRealtime);
  els.finishTrainingButton.addEventListener("click", finishSelectedTraining);
  els.clearTrainingJournalButton.addEventListener("click", clearSelectedTrainingJournal);
  els.resetWordsButton.addEventListener("click", () => loadDictionary());
  els.addWordButton.addEventListener("click", addWordsFromImport);
  els.addNeededWordsButton.addEventListener("click", addWordsFromImport);
  els.translateAssistantButton.addEventListener("click", toggleAssistantTranslation);
  els.showCurrentHintButton.addEventListener("click", toggleCurrentActionHint);
  els.wordImportInput.addEventListener("keydown", submitWordOnShortcut);
  els.wordImportInput.addEventListener("input", syncControls);
  els.wordSearchInput.addEventListener("input", renderWords);
  els.newLessonButton.addEventListener("click", openLessonComposer);
  els.cancelLessonSetupButton.addEventListener("click", closeLessonComposer);
  els.openResourcesButton.addEventListener("click", () => openResources(state.scenario ? "step" : "words"));
  els.openDictionaryButton.addEventListener("click", () => openResources("words"));
  els.closeResourcesButton.addEventListener("click", closeResources);
  els.resourcesDialog.addEventListener("click", closeResourcesOnBackdrop);
  for (const button of els.lessonTopicButtons) {
    button.addEventListener("click", () => selectLessonTopic(button));
  }
  for (const button of els.contextTabs) {
    button.addEventListener("click", () => setContextTab(button.dataset.contextTab));
    button.addEventListener("keydown", handleContextTabKeydown);
  }
  for (const button of els.journalFilterButtons) {
    button.addEventListener("click", () => setJournalFilter(button.dataset.journalFilter));
    button.addEventListener("keydown", handleJournalFilterKeydown);
  }
  syncControls();
}

function selectLessonTopic(button) {
  state.selectedTopicFamily = button.dataset.topicFamily || "";
  for (const topicButton of els.lessonTopicButtons) {
    const active = topicButton === button;
    topicButton.classList.toggle("is-selected", active);
    topicButton.setAttribute("aria-pressed", String(active));
  }
}

function openLessonComposer() {
  if (hasActiveTraining()) return;
  if (!state.scenarioGeneration.active) resetScenarioGeneration();
  resetNewLessonDefaults();
  state.composerOpen = true;
  syncAppView();
  els.lessonGoalInput.focus();
}

function closeLessonComposer() {
  if (!state.scenario) return;
  state.composerOpen = false;
  syncAppView();
}

function openResources(tab = "step") {
  setContextTab(tab);
  if (!els.resourcesDialog.open) els.resourcesDialog.showModal();
}

function closeResources() {
  if (els.resourcesDialog.open) els.resourcesDialog.close();
}

function closeResourcesOnBackdrop(event) {
  if (event.target === els.resourcesDialog) closeResources();
}

function getLessonBrief() {
  const durationMinutes = Number.parseInt(els.lessonDuration.value, 10) || 8;
  const difficulty = document.querySelector('input[name="lessonDifficulty"]:checked')?.value || "easy";
  const supportMode = document.querySelector('input[name="lessonSupport"]:checked')?.value || "balanced";
  const generationMode =
    document.querySelector('input[name="lessonGenerationMode"]:checked')?.value || "fast";
  const dialogueMode =
    document.querySelector('input[name="lessonDialogueMode"]:checked')?.value || "free";
  const preferredStepCount = durationMinutes <= 5 ? 4 : durationMinutes >= 12 ? 6 : 5;
  return {
    topicFamily: state.selectedTopicFamily,
    goal: cleanTranscriptText(els.lessonGoalInput.value).slice(0, 180),
    difficulty,
    durationMinutes,
    supportMode,
    generationMode,
    dialogueMode,
    recentScenarios: state.recentScenarios,
    preferredStepCount
  };
}

function resetNewLessonDefaults() {
  state.selectedTopicFamily = "";
  els.lessonGoalInput.value = "";
  for (const button of els.lessonTopicButtons) {
    const selected = !button.dataset.topicFamily;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  const freeMode = document.querySelector('input[name="lessonDialogueMode"][value="free"]');
  if (freeMode) freeMode.checked = true;
}

function getAppMode() {
  if (state.creatingScenario || state.scenarioGeneration.active) return "generating";
  const training = getActiveTraining() || getSelectedTraining();
  if (!state.scenario) return "empty";
  if (training?.status === "running" || training?.status === "starting" || hasRealtimeSession()) {
    return "live";
  }
  if (training?.status === "completed") return "complete";
  return "ready";
}

function syncAppView() {
  const mode = getAppMode();
  document.body.dataset.appMode = mode;
  document.body.dataset.dialogueMode = isFreeDialogue() ? "free" : "guided";
  const showComposer = mode === "empty" || mode === "generating" || state.composerOpen;
  els.lessonComposer.hidden = !showComposer;
  els.lessonWorkspace.hidden = !state.scenario || showComposer;
  els.newLessonButton.hidden = !state.scenario || showComposer || mode === "live";
  els.cancelLessonSetupButton.hidden = !state.scenario || mode === "generating";
  els.openResourcesButton.hidden = mode === "generating";

  const training = getActiveTraining() || getSelectedTraining();
  const topic = state.scenario?.scenario?.topicTitle || "Урок не выбран";
  els.topbarLessonLabel.textContent = mode === "live" ? `Идёт урок · ${topic}` : topic;
  els.createTrainingButton.hidden = mode !== "complete";
  els.commitTurnButton.hidden = mode !== "live";
  els.commitTurnButton.disabled =
    mode !== "live" || !training || training.pendingLearnerTurnParts.length === 0;
}

function setContextTab(tab) {
  const nextTab = ["step", "scenario", "words", "plan"].includes(tab) ? tab : "step";
  state.activeContextTab = nextTab;
  for (const button of els.contextTabs) {
    const active = button.dataset.contextTab === nextTab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  }
  for (const panel of els.contextPanels) {
    const active = panel.dataset.contextPanel === nextTab;
    panel.classList.toggle("is-active", active);
    if (panel.tagName === "DETAILS") {
      if (active) panel.open = true;
    } else {
      panel.hidden = !active;
    }
  }
}

function handleContextTabKeydown(event) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const currentIndex = els.contextTabs.indexOf(event.currentTarget);
  if (currentIndex < 0) return;
  let nextIndex = currentIndex;
  if (event.key === "Home") nextIndex = 0;
  if (event.key === "End") nextIndex = els.contextTabs.length - 1;
  if (event.key === "ArrowLeft") {
    nextIndex = (currentIndex - 1 + els.contextTabs.length) % els.contextTabs.length;
  }
  if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % els.contextTabs.length;
  const nextButton = els.contextTabs[nextIndex];
  setContextTab(nextButton.dataset.contextTab);
  nextButton.focus();
}

function setJournalFilter(filter) {
  const nextFilter = ["dialog", "errors", "events"].includes(filter) ? filter : "dialog";
  state.journalFilter = nextFilter;
  for (const button of els.journalFilterButtons) {
    const active = button.dataset.journalFilter === nextFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  }
  const activeButton = els.journalFilterButtons.find(
    (button) => button.dataset.journalFilter === nextFilter
  );
  if (activeButton?.id) els.trainingJournalList.setAttribute("aria-labelledby", activeButton.id);
  renderJournalEntries(getSelectedTraining(), { forceScroll: true });
}

function handleJournalFilterKeydown(event) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const currentIndex = els.journalFilterButtons.indexOf(event.currentTarget);
  if (currentIndex < 0) return;
  let nextIndex = currentIndex;
  if (event.key === "Home") nextIndex = 0;
  if (event.key === "End") nextIndex = els.journalFilterButtons.length - 1;
  if (event.key === "ArrowLeft") {
    nextIndex =
      (currentIndex - 1 + els.journalFilterButtons.length) % els.journalFilterButtons.length;
  }
  if (event.key === "ArrowRight") {
    nextIndex = (currentIndex + 1) % els.journalFilterButtons.length;
  }
  const nextButton = els.journalFilterButtons[nextIndex];
  setJournalFilter(nextButton.dataset.journalFilter);
  nextButton.focus();
}

function hasRealtimeSession() {
  return Boolean(state.pc || state.dc || state.localStream);
}

function getTrainingById(trainingId) {
  return state.trainings.find((training) => training.id === trainingId) || null;
}

function getSelectedTraining() {
  return getTrainingById(state.selectedTrainingId);
}

function getActiveTraining() {
  return getTrainingById(state.activeTrainingId);
}

function getCurrentTraining({ preferActive = false } = {}) {
  return preferActive ? getActiveTraining() || getSelectedTraining() : getSelectedTraining() || getActiveTraining();
}

function getJournalTraining({ preferActive = true } = {}) {
  return preferActive ? getActiveTraining() || getSelectedTraining() : getSelectedTraining() || getActiveTraining();
}

function hasActiveTraining() {
  const active = getActiveTraining();
  return Boolean(
    state.startingRealtime ||
      hasRealtimeSession() ||
      (active && (active.status === "starting" || active.status === "running"))
  );
}

function getCurrentScenarioTrainings() {
  const scenarioId = state.scenario?.id || "";
  if (!scenarioId) return [];
  return state.trainings.filter((training) => training.scenarioId === scenarioId);
}

function getScenarioGoals(scenario = state.scenario?.scenario) {
  if (Array.isArray(scenario?.conversationGoals) && scenario.conversationGoals.length) {
    return scenario.conversationGoals;
  }
  return (scenario?.conversationPlan || []).map((step, index) => ({
    id: step.id || `goal-${index + 1}`,
    labelRu: step.learnerTask || `Цель ${index + 1}`,
    required: step.required !== false,
    slots: Array.isArray(step.slots) ? step.slots : [],
    exampleRepliesGreek: Array.isArray(step.exampleRepliesGreek) ? step.exampleRepliesGreek : []
  }));
}

function isFreeDialogue() {
  return (state.lessonBrief?.dialogueMode || state.scenario?.lessonBrief?.dialogueMode || "free") === "free";
}

function createTrainingState(scenarioLesson, title) {
  const scenario = scenarioLesson?.scenario || {};
  const steps = Array.isArray(scenario.conversationPlan) ? scenario.conversationPlan : [];
  const goals = getScenarioGoals(scenario);
  return {
    id: createJournalId("training"),
    scenarioId: scenarioLesson?.id || "",
    title,
    status: "draft",
    createdAt: new Date().toISOString(),
    startedAt: null,
    stoppedAt: null,

    journalEntries: new Map(),
    audioEntries: new Map(),
    audioTranscriptBuffers: new Map(),
    reviewEntries: new Map(),

    planStepIndex: 0,
    planStepStatuses: steps.map(() => "pending"),
    planProgressSerial: 0,
    activeTurnId: 0,
    lastPlanProgress: null,
    routeMode: "scenario",
    deviationCount: 0,
    lastBlockingReason: "",
    lastReanchorQuestion: steps[0]?.assistantQuestionGreek || "",
    pendingScenarioWords: [],
    activeGoalId: goals[0]?.id || "",
    coveredSlotsByGoal: {},
    turnAssessmentQueue: [],
    turnAssessmentInFlight: false,
    latestTurnEntryId: "",
    pendingIntroducedPhrase: null,
    pendingAssistantReplyTranslation: null,

    assistantTranscriptText: scenario.starterGreek || EMPTY_TRANSCRIPT,
    learnerTranscriptText: EMPTY_TRANSCRIPT,
    assistantTranslationSource: "",
    assistantTranslationText: "",
    assistantTranslationPending: null,
    assistantTranslationFailed: false,
    currentActionHintSource: "",
    currentActionHintData: null,
    currentActionHintPending: null,
    currentActionHintFailed: false,
    currentActionHintOpen: false,

    translationCache: new Map(),
    assistantHelpCache: new Map(),

    scenarioFinished: false,
    finalReplyRequested: false,

    responseMeta: new Map(),
    realtimeResponseInFlight: false,
    activeRealtimeResponseId: "",
    activeRealtimeRequest: null,
    realtimeResponseQueue: [],
    realtimeRequestsById: new Map(),
    realtimeResponseTimer: null,
    pendingLearnerTurnParts: [],
    learnerTurnTimer: null,
    voiceStateText: "Готова к запуску",
    voiceDetailText: "Урок готов"
  };
}

function resetTrainingPlanProgress(training, scenario = state.scenario?.scenario) {
  if (!training) return;
  const steps = Array.isArray(scenario?.conversationPlan) ? scenario.conversationPlan : [];
  training.planStepIndex = 0;
  training.planStepStatuses = steps.map(() => "pending");
  training.lastPlanProgress = null;
  training.routeMode = "scenario";
  training.deviationCount = 0;
  training.lastBlockingReason = "";
  training.lastReanchorQuestion = steps[0]?.assistantQuestionGreek || "";
  training.pendingScenarioWords = [];
  const goals = getScenarioGoals(scenario);
  training.activeGoalId = goals[0]?.id || "";
  training.coveredSlotsByGoal = {};
  training.turnAssessmentQueue = [];
  training.turnAssessmentInFlight = false;
  training.latestTurnEntryId = "";
  training.pendingIntroducedPhrase = null;
  training.pendingAssistantReplyTranslation = null;
  training.planProgressSerial += 1;
  training.scenarioFinished = false;
  training.finalReplyRequested = false;
  training.learnerTranscriptText = EMPTY_TRANSCRIPT;
  training.assistantTranscriptText = scenario?.starterGreek || EMPTY_TRANSCRIPT;
  resetCurrentActionHint(training);
}

function findJournalEntry(entryId, preferredTraining = getCurrentTraining({ preferActive: true })) {
  if (preferredTraining?.journalEntries.has(entryId)) {
    return { training: preferredTraining, entry: preferredTraining.journalEntries.get(entryId) };
  }
  for (const training of state.trainings) {
    if (training.journalEntries.has(entryId)) {
      return { training, entry: training.journalEntries.get(entryId) };
    }
  }
  return { training: null, entry: null };
}

function getEntryTraining(entry) {
  return entry?.trainingId ? getTrainingById(entry.trainingId) : null;
}

function isRealtimeResponseBusy() {
  const training = getCurrentTraining({ preferActive: true });
  if (!training) return false;
  return Boolean(
    training.realtimeResponseInFlight ||
      training.activeRealtimeResponseId ||
      training.realtimeResponseQueue.length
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
  const selectedTraining = getSelectedTraining();
  const activeTraining = getActiveTraining();
  const readiness = getReadinessState();
  const activeTrainingRunning = hasActiveTraining();
  const activeBlocksNewTraining = Boolean(
    activeTrainingRunning || state.startingRealtime || realtimeActive
  );
  const activeBlocksSelectedStart = Boolean(
    activeBlocksNewTraining && (!selectedTraining || selectedTraining.id !== state.activeTrainingId)
  );
  const selectedTrainingIsActive = Boolean(
    selectedTraining && selectedTraining.id === state.activeTrainingId && activeBlocksNewTraining
  );

  els.createScenarioButton.disabled =
    state.creatingScenario ||
    state.startingRealtime ||
    modelBusy ||
    activeTrainingRunning ||
    !readiness.canCreateScenario;
  els.createScenarioButton.setAttribute("aria-busy", String(state.creatingScenario));
  els.createScenarioButton.title = activeTrainingRunning
    ? "Поставьте текущий урок на паузу, чтобы собрать новый."
    : readiness.canCreateScenario
      ? ""
      : readiness.blockReason;
  els.createScenarioButton.textContent = state.creatingScenario
    ? state.scenarioGeneration.status || "Собираю урок"
    : COPY.buttons.createScenario;

  els.createTrainingButton.disabled =
    !state.scenario ||
    state.creatingScenario ||
    modelBusy ||
    activeBlocksNewTraining;
  els.createTrainingButton.title = activeBlocksNewTraining
    ? "Поставьте текущий урок на паузу, чтобы начать новую попытку."
    : "";
  els.createTrainingButton.textContent = "Повторить урок";
  els.contextHeadActions.hidden = activeTrainingRunning;

  const topBarTraining = activeTrainingRunning && activeTraining ? activeTraining : selectedTraining;
  els.startTrainingButton.disabled =
    !selectedTraining ||
    selectedTraining.status === "completed" ||
    !readiness.canUseOpenAi ||
    state.startingRealtime ||
    realtimeActive ||
    modelBusy ||
    activeBlocksSelectedStart;
  els.startTrainingButton.hidden = activeTrainingRunning;
  els.startTrainingButton.setAttribute("aria-busy", String(state.startingRealtime));
  els.startTrainingButton.title = activeBlocksSelectedStart
    ? "Поставьте текущий урок на паузу, чтобы запустить другой."
    : readiness.canUseOpenAi
      ? ""
      : readiness.blockReason;
  els.startTrainingButton.textContent = state.startingRealtime
    ? COPY.status.connecting
    : selectedTraining?.status === "stopped"
      ? "Продолжить урок"
      : "Начать урок";

  els.stopTrainingButton.hidden = !activeTrainingRunning;
  els.stopTrainingButton.disabled = !activeTrainingRunning;
  els.stopTrainingButton.textContent = "Пауза";
  els.stopTrainingButton.className = activeTrainingRunning ? "primary-button" : "ghost-button";
  els.finishTrainingButton.hidden =
    !topBarTraining || topBarTraining.status === "draft" || topBarTraining.status === "completed";
  els.finishTrainingButton.disabled = !topBarTraining || topBarTraining.status === "completed";
  els.clearTrainingJournalButton.disabled =
    modelBusy ||
    selectedTrainingIsActive ||
    !selectedTraining ||
    selectedTraining.journalEntries.size === 0;

  els.resetWordsButton.disabled = state.loadingDictionary || state.importingWords || modelBusy;
  els.resetWordsButton.setAttribute("aria-busy", String(state.loadingDictionary));
  els.resetWordsButton.textContent = state.loadingDictionary ? "Обновление" : "Обновить список";

  els.addWordButton.disabled =
    state.importingWords ||
    state.loadingDictionary ||
    modelBusy ||
    !readiness.canUseOpenAi ||
    !els.wordImportInput.value.trim();
  els.addWordButton.setAttribute("aria-busy", String(state.importingWords));
  els.addWordButton.textContent = state.importingWords ? "Добавление" : COPY.buttons.addWords;
  els.addNeededWordsButton.hidden = !selectedTraining?.pendingScenarioWords.length;
  els.addNeededWordsButton.disabled =
    state.importingWords ||
    state.loadingDictionary ||
    modelBusy ||
    !readiness.canUseOpenAi ||
    !selectedTraining ||
    !els.wordImportInput.value.trim();
  els.addNeededWordsButton.setAttribute("aria-busy", String(state.importingWords));
  els.addNeededWordsButton.textContent = state.importingWords
    ? "Добавление"
    : "Добавить и продолжить";

  const liveControlsEnabled = Boolean(
    activeTrainingRunning &&
      activeTraining &&
      hasRealtimeSession() &&
      !state.startingRealtime &&
      !isRealtimeResponseBusy()
  );
  els.repeatAssistantButton.disabled = !liveControlsEnabled;
  els.slowerAssistantButton.disabled = !liveControlsEnabled;
  els.commitTurnButton.disabled =
    !liveControlsEnabled || !activeTraining?.pendingLearnerTurnParts.length;

  updateAssistantTranslationButton(modelBusy);
  renderCurrentActionHint(selectedTraining);
  syncJournalTranslationButtons(modelBusy);
  syncJournalHelpButtons(modelBusy);
  syncWordRemoveButtons(modelBusy);
  renderReadinessPanel();
  syncAppView();
}

function syncJournalTranslationButtons(modelBusy = isModelBusy()) {
  const training = getSelectedTraining();
  if (!training) return;
  for (const entry of training.journalEntries.values()) {
    updateJournalTranslationButton(entry, modelBusy);
  }
}

function syncJournalHelpButtons(modelBusy = isModelBusy()) {
  const training = getSelectedTraining();
  if (!training) return;
  for (const entry of training.journalEntries.values()) {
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

function getReadinessState() {
  if (!state.apiStatus.loaded) {
    return {
      tone: "checking",
      title: "Проверка",
      detail: "Сервис и словарь загружаются.",
      blockReason: "Дождитесь проверки сервиса.",
      canUseOpenAi: false,
      canCreateScenario: false
    };
  }

  if (!state.apiStatus.hasOpenAIKey) {
    return {
      tone: "blocked",
      title: "Нужен ключ OpenAI",
      detail: "OPENAI_API_KEY не найден.",
      blockReason: "Для этой операции нужен OPENAI_API_KEY.",
      canUseOpenAi: false,
      canCreateScenario: false
    };
  }

  if (state.loadingDictionary) {
    return {
      tone: "checking",
      title: "Обновляю словарь",
      detail: "Активные слова загружаются.",
      blockReason: "Дождитесь загрузки словаря.",
      canUseOpenAi: true,
      canCreateScenario: false
    };
  }

  if (state.words.length < DICTIONARY_MIN_WORDS) {
    const missing = DICTIONARY_MIN_WORDS - state.words.length;
    return {
      tone: "warning",
      title: "Пополните словарь",
      detail: `До минимума не хватает ${missing} ${getRussianPlural(missing, "слова", "слов", "слов")}.`,
      blockReason: `Для сценария нужно минимум ${DICTIONARY_MIN_WORDS} слов.`,
      canUseOpenAi: true,
      canCreateScenario: false
    };
  }

  if (state.creatingScenario) {
    return {
      tone: "working",
      title: "Собираем урок",
      detail: formatGenerationUserStatus(state.scenarioGeneration),
      blockReason: "Урок уже создаётся.",
      canUseOpenAi: true,
      canCreateScenario: false
    };
  }

  const selectedTraining = getSelectedTraining();
  if (hasActiveTraining()) {
    return {
      tone: "live",
      title: "Урок идёт",
      detail: formatSelectedTrainingSummary(getActiveTraining() || selectedTraining),
      blockReason: "Поставьте текущий урок на паузу.",
      canUseOpenAi: true,
      canCreateScenario: false
    };
  }

  if (selectedTraining?.status === "completed") {
    return {
      tone: "ready",
      title: "Урок пройден",
      detail: formatSelectedTrainingSummary(selectedTraining),
      blockReason: "",
      canUseOpenAi: true,
      canCreateScenario: true
    };
  }

  if (selectedTraining) {
    return {
      tone: "ready",
      title: selectedTraining.status === "stopped" ? "Можно продолжить" : "Урок готов",
      detail: formatSelectedTrainingSummary(selectedTraining),
      blockReason: "",
      canUseOpenAi: true,
      canCreateScenario: true
    };
  }

  if (state.scenario) {
    return {
      tone: "ready",
      title: "План готов",
      detail: state.scenario.scenario?.topicTitle || "Можно начать практику.",
      blockReason: "",
      canUseOpenAi: true,
      canCreateScenario: true
    };
  }

  return {
    tone: "ready",
    title: "Можно начинать",
    detail: `${state.words.length} ${getRussianPlural(state.words.length, "слово", "слова", "слов")} в активном словаре.`,
    blockReason: "",
    canUseOpenAi: true,
    canCreateScenario: true
  };
}

function renderReadinessPanel() {
  if (!els.readinessPanel) return;
  const readiness = getReadinessState();
  const selectedTraining = getSelectedTraining();

  els.readinessPanel.className = `readiness-panel readiness-panel--${readiness.tone}`;
  els.readinessStatus.textContent = readiness.title;
  els.readinessDetail.textContent = readiness.detail;
  els.readinessWordCount.textContent = String(state.words.length);
  els.readinessTrainingCount.textContent = String(getCurrentScenarioTrainings().length);
  els.readinessProgress.textContent = selectedTraining ? formatTrainingProgress(selectedTraining).replace(" шагов", "") : "0/0";
}

async function refreshStatus() {
  try {
    const status = await getJson("/api/status");
    state.apiStatus = {
      loaded: true,
      hasOpenAIKey: Boolean(status.hasOpenAIKey),
      assistantName: status.assistantName || "Spikapotam"
    };
    els.voiceDetail.textContent = status.hasOpenAIKey
      ? "Сервис готов"
      : "Ключ OpenAI не настроен";
  } catch (error) {
    state.apiStatus = {
      loaded: true,
      hasOpenAIKey: false,
      assistantName: "Spikapotam"
    };
    els.voiceDetail.textContent = "Сервис недоступен";
    addFeedback("Ошибка", error.message, "error");
  } finally {
    renderReadinessPanel();
    syncControls();
  }
}

async function createScenarioWithProgress(options = {}) {
  const { stopActiveSession = true, allowWhileStarting = false } = options;
  const readiness = getReadinessState();
  if (
    state.creatingScenario ||
    (!allowWhileStarting && state.startingRealtime) ||
    hasActiveTraining() ||
    isModelBusy() ||
    !readiness.canCreateScenario
  ) {
    if (!readiness.canCreateScenario) renderSelectedTraining(readiness.blockReason);
    return false;
  }

  state.creatingScenario = true;
  state.lessonBrief = getLessonBrief();
  resetScenarioGeneration();
  state.scenarioGeneration.active = true;
  state.scenarioGeneration.status = "Подбираем ситуацию";
  renderScenarioGenerationPanel();
  syncControls();
  if (stopActiveSession) stopRealtime();
  try {
    const result = await withModelRequest(() => streamScenarioGeneration(state.lessonBrief));
    state.scenario = result;
    state.lessonBrief = result.lessonBrief || state.lessonBrief;
    rememberScenarioFingerprint(result.fingerprint || result.scenario?.fingerprint);
    if (getSelectedTraining()?.scenarioId !== result.id) {
      state.selectedTrainingId = "";
    }
    renderScenario(result.scenario);
    renderTrainingList();
    renderSelectedTraining();
    const training = createTrainingFromScenario({ allowDuringGeneration: true });
    state.composerOpen = false;
    state.scenarioGeneration.status = "Урок готов";
    state.scenarioGeneration.active = false;
    renderScenarioGenerationPanel();
    syncAppView();
    return Boolean(training);
  } catch (error) {
    state.scenarioGeneration.status = "Ошибка генерации";
    state.scenarioGeneration.validationErrors = [
      {
        path: "scenario",
        message: error.message
      }
    ];
    state.scenarioGeneration.active = false;
    renderScenarioGenerationPanel();
    return false;
  } finally {
    state.creatingScenario = false;
    syncControls();
  }
}

function createTrainingFromScenario(options = {}) {
  const { allowDuringGeneration = false } = options;
  if ((!allowDuringGeneration && state.creatingScenario) || isModelBusy()) return null;
  if (!state.scenario) {
    renderSelectedTraining("Сначала соберите урок.");
    return null;
  }
  if (hasActiveTraining()) {
    renderSelectedTraining("Поставьте текущий урок на паузу, чтобы создать новую попытку.");
    return null;
  }

  const nextIndex = getCurrentScenarioTrainings().length + 1;
  const training = createTrainingState(state.scenario, `Попытка ${nextIndex}`);
  state.trainings.push(training);
  state.selectedTrainingId = training.id;
  setContextTab("step");
  renderTrainingList();
  renderSelectedTraining();
  prefetchAssistantTranslation(training.assistantTranscriptText, training);
  syncControls();
  return training;
}

function clearSelectedTrainingJournal() {
  const training = getSelectedTraining();
  if (!training || isModelBusy()) return;
  if (training.id === state.activeTrainingId && (state.startingRealtime || hasRealtimeSession())) {
    renderSelectedTraining("Поставьте текущий урок на паузу, чтобы очистить разбор.");
    return;
  }

  resetRealtimeResponseState(training);
  training.journalEntries.clear();
  training.audioEntries.clear();
  training.audioTranscriptBuffers.clear();
  training.reviewEntries.clear();
  training.translationCache.clear();
  training.assistantHelpCache.clear();
  if (training.id === state.selectedTrainingId) {
    renderJournalEntries(training);
  }
  renderTrainingList();
  renderSelectedTraining();
  syncControls();
}

async function streamScenarioGeneration(lessonBrief = getLessonBrief()) {
  const response = await fetch("/api/scenario", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson"
    },
    body: JSON.stringify(lessonBrief)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const missing = Array.isArray(data.missingWords) ? data.missingWords.filter(Boolean) : [];
    throw new Error(
      data.code === "scenario_needs_vocabulary" && missing.length
        ? `${data.error} Добавьте слова: ${missing.join(", ")}.`
        : data.error || response.statusText
    );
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

  els.generationStatus.textContent = formatGenerationUserStatus(generation);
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

  renderGenerationObserver(generation);

  if (generation.validationErrors.length) {
    els.generationErrors.hidden = false;
    els.generationErrors.replaceChildren(
      ...generation.validationErrors.slice(0, 6).map((error) => {
        const item = document.createElement("p");
        const path = document.createElement("strong");
        path.textContent = "Не удалось согласовать урок:";
        const message = document.createElement("span");
        message.textContent = ` ${toUserFacingGenerationError(error.message, error.code)}`;
        item.append(path, message);
        return item;
      })
    );
  } else {
    els.generationErrors.hidden = true;
    els.generationErrors.replaceChildren();
  }
}

function toUserFacingGenerationError(message, code = "") {
  const value = cleanTranscriptText(message);
  if (code === "openai_insufficient_quota" || /квот.*openai|insufficient[_ ]quota/iu.test(value)) {
    return "квота OpenAI исчерпана. Проверьте баланс и лимиты API-ключа.";
  }
  if (code === "openai_authentication_failed" || /api-ключ openai отклон/iu.test(value)) {
    return "API-ключ OpenAI отклонён. Проверьте OPENAI_API_KEY.";
  }
  if (
    code === "openai_model_access_denied" ||
    code === "openai_model_unavailable" ||
    /модел.*openai недоступ/iu.test(value)
  ) {
    return "выбранная модель OpenAI недоступна для этого API-ключа.";
  }
  if (code === "openai_rate_limited" || /openai временно ограничил/iu.test(value)) {
    return "OpenAI временно ограничил частоту запросов. Попробуйте позже.";
  }
  if (code === "openai_upstream_failed" || code === "agent_transport_failed") {
    return "не удалось связаться с OpenAI. Попробуйте позже.";
  }
  if (code === "openai_request_rejected") {
    return "OpenAI отклонил параметры запроса. Проверьте настройки модели.";
  }
  if (!value) return "попробуйте повторить подготовку.";
  if (/словар|unknown|targetWords|Greek/iu.test(value)) {
    return "для выбранной цели не хватило подходящих слов. Пополните словарь или выберите другую ситуацию.";
  }
  return "план не прошёл финальную проверку. Попробуйте собрать другой вариант.";
}

function formatGenerationUserStatus(generation) {
  if (generation.validationErrors.length) return "Проверяем и улучшаем урок";
  const activeStep = getActiveGenerationStep();
  const labels = {
    topic: "Подбираем полезную ситуацию",
    character: "Создаём собеседника",
    mission: "Формулируем вашу цель",
    plan: "Строим естественный разговор",
    targetWords: "Подбираем опорные фразы",
    validation: "Проверяем урок перед стартом"
  };
  if (!generation.active && generation.events.some((event) => event.type === "scenario_ready")) {
    return "Урок готов";
  }
  return labels[activeStep] || "Готовим персональный урок";
}

function renderGenerationObserver(generation) {
  const lastEvent = generation.events.at(-1);
  const lastToolEvent = [...generation.events]
    .reverse()
    .find((event) => event.toolName || event.toolCalls?.length);
  const modelEvent = [...generation.events].reverse().find((event) => event.model);

  els.generationThought.textContent = formatGenerationThought(lastEvent);
  els.generationActiveTool.textContent = formatGenerationToolLine(lastToolEvent);
  els.generationModel.textContent = formatGenerationModel(modelEvent);

  const visibleEvents = generation.events.slice(-18);
  els.generationActivityLog.replaceChildren(
    ...visibleEvents.map((event) => {
      const item = document.createElement("article");
      item.className = `generation-log-entry generation-log-entry--${getGenerationEventTone(event)}`;

      const meta = document.createElement("div");
      meta.className = "generation-log-meta";
      const time = document.createElement("time");
      time.dateTime = event.timestamp || "";
      time.textContent = formatEventTime(event.timestamp);
      const type = document.createElement("span");
      type.textContent = formatGenerationEventType(event);
      meta.append(time, type);

      const title = document.createElement("strong");
      title.textContent = formatGenerationEventTitle(event);

      const details = document.createElement("p");
      details.textContent = formatGenerationEventDetails(event);
      details.hidden = !details.textContent;

      item.append(meta, title, details);
      return item;
    })
  );
  els.generationActivityLog.scrollTop = els.generationActivityLog.scrollHeight;
}

function formatGenerationThought(event) {
  if (!event) return "Проверяем, чтобы разговор можно было пройти с вашим словарём.";
  if (event.type === "tool_error" || event.type === "validation_failed") {
    return "Нашли несостыковку и исправляем её автоматически.";
  }
  if (event.type === "validation_passed") return "Все реплики доступны по уровню и ведут к вашей цели.";
  if (event.type === "scenario_ready") return "Можно посмотреть план и начать говорить.";
  if (event.field === "targetWords") return "Связываем знакомые слова с конкретными ходами разговора.";
  if (event.field === "conversationPlan") return "Каждый шаг получил понятную речевую задачу.";
  return "Собираем короткий разговор вокруг вашей цели.";
}

function formatGenerationToolLine(event) {
  if (!event) return "Инструменты ещё не вызывались.";
  if (Array.isArray(event.toolCalls) && event.toolCalls.length) {
    return `Модель вызвала: ${event.toolCalls.map((toolCall) => toolCall.name).join(", ")}.`;
  }
  if (event.toolName) {
    const status = event.ok === false ? "ошибка" : "готово";
    const detail = event.toolInput ? ` · ${event.toolInput}` : "";
    return `${event.toolName}: ${status}${detail}`;
  }
  return event.label || "Инструменты ещё не вызывались.";
}

function formatGenerationModel(event) {
  if (!event?.model) return "модель";
  const effort = event.reasoningEffort ? ` · reasoning ${event.reasoningEffort}` : "";
  const serviceTier = event.serviceTier ? ` · ${event.serviceTier}` : "";
  return `${event.model}${effort}${serviceTier}`;
}

function getGenerationEventTone(event) {
  if (event.type === "generation_failed" || event.type === "tool_error") return "error";
  if (event.type === "validation_failed" || event.type === "transport_retry") return "warning";
  if (event.type === "validation_passed" || event.type === "scenario_ready") return "success";
  if (event.type === "model_request_started" || event.type === "model_response_received") return "model";
  if (event.toolName || event.toolCalls?.length) return "tool";
  return "neutral";
}

function formatGenerationEventType(event) {
  if (event.type === "model_request_started" || event.type === "model_response_received") return "модель";
  if (event.toolName || event.toolCalls?.length) return "tool";
  if (event.type?.includes("validation")) return "проверка";
  if (event.type?.includes("attempt") || event.type?.includes("restart")) return "попытка";
  return "событие";
}

function formatGenerationEventTitle(event) {
  if (event.toolName) return `${event.label || event.toolName}: ${event.toolName}`;
  return event.label || event.type || "Событие";
}

function formatGenerationEventDetails(event) {
  const parts = [];
  if (event.note) parts.push(event.note);
  if (event.toolInput) parts.push(event.toolInput);
  if (Array.isArray(event.toolCalls) && event.toolCalls.length) {
    parts.push(
      event.toolCalls
        .map((toolCall) => [toolCall.name, toolCall.input].filter(Boolean).join(": "))
        .join(" · ")
    );
  }
  if (Array.isArray(event.errors) && event.errors.length) {
    parts.push(`${event.errors.length} ${getRussianPlural(event.errors.length, "ошибка", "ошибки", "ошибок")}`);
  }
  if (event.reason && !parts.includes(event.reason)) parts.push(event.reason);
  return parts.filter(Boolean).join(" · ");
}

function formatEventTime(timestamp) {
  const date = timestamp ? new Date(timestamp) : null;
  if (!date || Number.isNaN(date.getTime())) return "--:--:--";
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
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
      signal.textContent = isFreeDialogue()
        ? "Необязательный учебный фокус"
        : step.completionSignal || "";
      label.append(task);
      if (signal.textContent) label.append(signal);
      item.append(checkbox, label);
      return item;
    })
  );
}

function formatGenerationFailure(event) {
  const firstError = Array.isArray(event.errors) ? event.errors[0] : null;
  if (!firstError) return "Не удалось собрать урок. Попробуйте ещё раз.";
  return `Не удалось собрать урок: ${toUserFacingGenerationError(firstError.message, firstError.code)}`;
}

function renderScenario(scenario) {
  els.characterName.textContent = scenario.characterName;
  els.characterRole.textContent = [
    scenario.characterRole,
    scenario.characterPersonality
  ]
    .filter(Boolean)
    .join(". ");
  els.topicTitle.textContent = scenario.topicTitle;
  els.learnerMission.textContent = scenario.learnerMission;
  renderScenarioTargetWords(scenario.targetWords);
  renderLearnerChecklist(scenario.conversationPlan);
}

function renderTrainingList() {
  const trainings = getCurrentScenarioTrainings();
  els.trainingList.replaceChildren(
    ...trainings.map((training) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = [
        "training-list-item",
        training.id === state.selectedTrainingId ? "is-selected" : "",
        training.id === state.activeTrainingId ? "is-running" : ""
      ]
        .filter(Boolean)
        .join(" ");
      button.addEventListener("click", () => selectTraining(training.id));

      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = formatTrainingListTitle(training);
      const meta = document.createElement("span");
      meta.textContent = formatTrainingTime(training);
      copy.append(title, meta);

      const status = document.createElement("span");
      status.textContent = training.id === state.activeTrainingId ? "активна" : "выбрана";
      status.hidden = training.id !== state.selectedTrainingId && training.id !== state.activeTrainingId;
      button.append(copy, status);
      return button;
    })
  );
  renderReadinessPanel();
}

function selectTraining(trainingId) {
  const training = getTrainingById(trainingId);
  if (!training || training.scenarioId !== state.scenario?.id) return;
  state.selectedTrainingId = training.id;
  renderTrainingList();
  renderSelectedTraining();
  syncControls();
}

function renderSelectedTraining(message = "") {
  const training = getSelectedTraining();
  renderTrainingList();

  if (!training) {
    els.trainingSummary.textContent =
      message || (state.scenario ? "Подготавливаем первую попытку." : "Сначала соберите урок.");
    renderJournalEntries(null);
    renderTrainingRecap(null);
    updateTrainingTopBar(null, message);
    renderCurrentStepStatus(state.scenario?.scenario?.conversationPlan || []);
    renderTrainingLiveState(null);
    return;
  }

  els.trainingSummary.textContent = message || formatSelectedTrainingSummary(training);
  updateTrainingTopBar(training, message);
  renderJournalEntries(training);
  renderTrainingRecap(training);
  renderCurrentStepStatus(state.scenario?.scenario?.conversationPlan || [], training);
  renderTrainingLiveState(training);
}

function renderTrainingLiveState(training) {
  const assistantText = training?.assistantTranscriptText || EMPTY_TRANSCRIPT;
  const learnerText = training?.learnerTranscriptText || EMPTY_TRANSCRIPT;
  els.userTranscript.textContent = learnerText;
  els.assistantTranscript.textContent = assistantText;

  if (!training) {
    els.voiceState.textContent = COPY.status.inactive;
    els.voiceDetail.textContent = "Урок не выбран";
    els.voiceOrbit.classList.remove("is-live");
    els.assistantTranslation.textContent = "";
    els.assistantTranslation.hidden = true;
    updateAssistantTranslationButton();
    renderLatestTurnReview(null);
    return;
  }

  els.voiceState.textContent = getTrainingVoiceState(training);
  els.voiceDetail.textContent = training.voiceDetailText || formatTrainingStatus(training.status);
  els.voiceOrbit.classList.toggle("is-live", training.status === "running");
  els.assistantTranslation.textContent = training.assistantTranslationText || "";
  els.assistantTranslation.hidden = !training.assistantTranslationText;
  updateAssistantTranslationButton();
  renderLatestTurnReview(training);
}

function updateTrainingTopBar(training, message = "") {
  const scenarioTitle = state.scenario?.scenario?.topicTitle || "Урок не выбран";
  if (!training) {
    els.trainingTitle.textContent = "Разговорный урок";
    els.trainingStatusPill.textContent = state.creatingScenario ? "подготовка" : "не начата";
    els.trainingStatusPill.className = `status-pill ${state.creatingScenario ? "status-pill--starting" : "status-pill--draft"}`;
    els.trainingProgressPill.textContent = formatTrainingStepProgress(null);
    updateTrainingProgressBar(null);
    if (!message && !state.scenario) {
      els.trainingSummary.textContent = "Настройте цель — остальное подготовит Spikapotam.";
    }
    els.trainingSummary.title = scenarioTitle;
    return;
  }

  els.trainingTitle.textContent = scenarioTitle;
  els.trainingStatusPill.textContent = formatTrainingStatus(training.status);
  els.trainingStatusPill.className = `status-pill status-pill--${training.status || "draft"}`;
  els.trainingProgressPill.textContent = formatTrainingStepProgress(training);
  updateTrainingProgressBar(training);
  els.trainingSummary.title = scenarioTitle;
}

function formatTrainingStepProgress(training = getSelectedTraining()) {
  if (isFreeDialogue()) return "Свободный разговор";
  const total = state.scenario?.scenario?.conversationPlan?.length || 0;
  if (!training || !total) return `Шаг 0 из ${total}`;
  const current = Math.min(total, Math.max(1, training.planStepIndex + 1));
  return `Шаг ${current} из ${total}`;
}

function updateTrainingProgressBar(training = getSelectedTraining()) {
  if (!els.trainingProgressBar) return;
  const percent = getTrainingProgressPercent(training);
  els.trainingProgressBar.style.setProperty("--progress-value", `${percent}%`);
  els.trainingProgressBar.setAttribute("aria-valuenow", String(percent));
}

function getTrainingProgressPercent(training = getSelectedTraining()) {
  const plan = state.scenario?.scenario?.conversationPlan || [];
  const total = plan.length;
  if (!training || !total) return 0;
  const completed = Math.min(
    total,
    Math.max(
      training.planStepStatuses.filter((status) => status === "completed").length,
      training.planStepIndex >= total ? total : 0
    )
  );
  return Math.round((completed / total) * 100);
}

function getTrainingVoiceState(training) {
  if (!training) return COPY.status.inactive;
  if (training.id === state.activeTrainingId && training.voiceStateText) return training.voiceStateText;
  if (training.status === "starting") return COPY.status.connecting;
  if (training.status === "running") return COPY.status.live;
  if (training.status === "completed") return COPY.status.completed;
  if (training.status === "stopped") return "Остановлена";
  return "Готова к запуску";
}

function formatSelectedTrainingSummary(training) {
  const mission = state.scenario?.scenario?.learnerMission || "Практика по вашей цели";
  const duration = state.lessonBrief?.durationMinutes || state.scenario?.lessonBrief?.durationMinutes;
  const parts = [
    mission,
    duration ? `${duration} минут` : "",
    training.title
  ];
  if (hasActiveTraining() && training.id !== state.activeTrainingId) {
    parts.push("Поставьте текущий урок на паузу, чтобы запустить эту попытку.");
  }
  return parts.filter(Boolean).join(" · ");
}

function renderTrainingRecap(training = getSelectedTraining()) {
  if (!els.trainingRecap) return;
  if (!training || training.status === "draft" || training.status === "starting" || training.status === "running") {
    els.trainingRecap.hidden = true;
    return;
  }

  const metrics = getTrainingRecapMetrics(training);
  els.trainingRecap.hidden = false;
  els.trainingRecap.className = `training-recap training-recap--${training.status || "draft"}`;
  els.trainingRecapTitle.textContent =
    training.status === "completed" ? "Итог попытки" : training.title;
  els.trainingRecapDetail.textContent = metrics.detail;
  els.trainingRecapFocus.textContent = metrics.focus;
  els.recapMetricProgress.textContent = `${metrics.completedSteps}/${metrics.totalSteps}`;
  els.recapMetricWords.textContent = `${metrics.spokenTargetWords.length}/${metrics.targetWordCount}`;
  els.recapMetricIssues.textContent = String(metrics.issueCount);
}

function getTrainingRecapMetrics(training) {
  const plan = state.scenario?.scenario?.conversationPlan || [];
  const totalSteps = plan.length;
  const completedSteps = getCompletedTrainingStepCount(training, totalSteps);
  const spokenTargetWords = getTrainingSpokenTargetWords(training);
  const targetWordCount = state.scenario?.scenario?.targetWords?.length || 0;
  const issueCount = getTrainingIssueCount(training);
  const journalCount = training.journalEntries.size;
  const detail = [
    `${completedSteps} из ${totalSteps || 0} ${getRussianPlural(totalSteps || 0, "шага", "шагов", "шагов")}`,
    formatJournalCount(journalCount),
    issueCount
      ? `${issueCount} ${getRussianPlural(issueCount, "замечание", "замечания", "замечаний")}`
      : "без замечаний"
  ].join(" · ");

  return {
    completedSteps,
    totalSteps,
    spokenTargetWords,
    targetWordCount,
    issueCount,
    detail,
    focus: formatTrainingRecapFocus(training, spokenTargetWords)
  };
}

function getCompletedTrainingStepCount(training, totalSteps) {
  if (!training || !totalSteps) return 0;
  return Math.min(
    totalSteps,
    Math.max(
      training.planStepStatuses.filter((status) => status === "completed").length,
      training.planStepIndex >= totalSteps ? totalSteps : 0
    )
  );
}

function getTrainingSpokenTargetWords(training) {
  const targetWords = state.scenario?.scenario?.targetWords || [];
  if (!training || !targetWords.length) return [];

  const learnerText = [...training.journalEntries.values()]
    .filter((entry) => entry.role === "learner")
    .map((entry) => entry.text)
    .join(" ");
  const transcriptTokens = getGreekTokens(learnerText).map((token) => normalizeGreekWord(token));
  const transcriptTokenSet = new Set(transcriptTokens);

  return targetWords.filter((word) => {
    const wordTokens = getGreekTokens(word).map((token) => normalizeGreekWord(token)).filter(Boolean);
    if (!wordTokens.length) return false;
    if (wordTokens.length === 1) return transcriptTokenSet.has(wordTokens[0]);
    return findCoveredPhraseTokenIndexes(transcriptTokens, [wordTokens]).size >= wordTokens.length;
  });
}

function getTrainingIssueCount(training) {
  if (!training) return 0;
  let issueCount = 0;
  for (const entry of training.journalEntries.values()) {
    if (
      entry.tone === "warning" ||
      entry.tone === "error" ||
      entry.noteTone === "warning" ||
      entryHasReviewIssues(entry)
    ) {
      issueCount += 1;
    }
  }
  return issueCount;
}

function formatTrainingRecapFocus(training, spokenTargetWords = getTrainingSpokenTargetWords(training)) {
  if (!training) return "";
  if (training.pendingScenarioWords.length) {
    return `Добавить в словарь: ${training.pendingScenarioWords.slice(0, 4).join(", ")}.`;
  }

  const spokenKeys = new Set(spokenTargetWords.map((word) => normalizeGreekWord(word)));
  const remainingWords = (state.scenario?.scenario?.targetWords || [])
    .filter((word) => !spokenKeys.has(normalizeGreekWord(word)))
    .slice(0, 4);
  if (remainingWords.length) {
    return `Фокус: ${remainingWords.join(" · ")}.`;
  }

  if (training.status === "completed") {
    return "Все целевые слова этой попытки прозвучали.";
  }

  const plan = state.scenario?.scenario?.conversationPlan || [];
  const currentStep = plan[training.planStepIndex];
  return currentStep?.learnerTask || "Продолжайте текущий шаг.";
}

function formatTrainingListTitle(training) {
  return [
    training.title,
    formatTrainingStatus(training.status),
    formatTrainingProgress(training),
    formatJournalCount(training.journalEntries.size)
  ].join(" · ");
}

function formatTrainingStatus(status) {
  if (status === "starting") return "подключаем голос";
  if (status === "running") return "урок идёт";
  if (status === "stopped") return "на паузе";
  if (status === "completed") return "завершён";
  return "готов к старту";
}

function formatTrainingProgress(training) {
  if (isFreeDialogue()) return "свободный режим";
  const plan = state.scenario?.scenario?.conversationPlan || [];
  const total = plan.length;
  if (!total) return "0/0 шагов";
  const completed = Math.min(
    total,
    Math.max(
      training.planStepStatuses.filter((status) => status === "completed").length,
      training.planStepIndex >= total ? total : 0
    )
  );
  return `${completed}/${total} шагов`;
}

function formatJournalCount(count) {
  return `${count} ${getRussianPlural(count, "запись", "записи", "записей")}`;
}

function getRussianPlural(count, one, few, many) {
  const value = Math.abs(Number(count) || 0);
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function formatTrainingTime(training) {
  const value = training.startedAt || training.createdAt;
  const prefix = training.startedAt ? "старт" : "создана";
  return `${prefix} ${formatJournalDateTime(value)}`;
}

function formatJournalDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "неизвестно";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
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
  const training = getSelectedTraining();
  resetTrainingPlanProgress(training, scenario);
  renderSelectedTraining();
}

function renderLearnerChecklist(plan) {
  const steps = Array.isArray(plan) ? plan : [];
  if (!steps.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "План появится после подготовки урока.";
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

function renderCurrentStepStatus(plan, training = getSelectedTraining()) {
  const steps = Array.isArray(plan) ? plan : [];
  renderStepProgressRail(steps, training);
  if (!training) {
    updateCurrentWorkoutFrame({
      title: state.scenario ? "Урок почти готов" : "Настройте урок",
      coach: state.scenario
        ? "Подготавливаем первую попытку."
        : "Выберите цель, и здесь появится одна понятная задача на текущий ход.",
      badge: `Шаг 0 из ${steps.length}`,
      routeMode: "Режим: ожидание"
    });
    els.currentStepTitle.textContent = state.scenario
      ? "Подготавливаем первую попытку."
      : "Сначала настройте урок.";
    els.currentStepQuestion.textContent = "Разговор ещё не начат.";
    els.currentStepReason.textContent = "После подготовки здесь появится конкретная инструкция к ответу.";
    els.addNeededWordsButton.hidden = true;
    renderCurrentActionWords([]);
    renderCurrentActionHint(null);
    renderContextStepStatus(steps, null);
    renderLearnerChecklist(steps);
    return;
  }

  if (!steps.length) {
    updateCurrentWorkoutFrame({
      title: "План не задан",
      coach: "В уроке нет шагов разговора. Соберите новый вариант.",
      badge: "Шаг 0 из 0",
      routeMode: "Режим: ожидание"
    });
    els.currentStepTitle.textContent = "Шаг не задан.";
    els.currentStepQuestion.textContent = "Скажите короткую греческую фразу.";
    els.currentStepReason.textContent = "В уроке пока нет плана разговора.";
    els.addNeededWordsButton.hidden = true;
    renderCurrentActionWords([]);
    renderCurrentActionHint(training);
    renderContextStepStatus(steps, training);
    renderLearnerChecklist(steps);
    return;
  }

  if (isFreeDialogue() && training.planStepIndex < steps.length) {
    const goals = getScenarioGoals();
    const activeGoal =
      goals.find((goal) => goal.id === training.activeGoalId) || goals[training.planStepIndex] || goals[0];
    updateCurrentWorkoutFrame({
      title: training.status === "running" ? "Говорите свободно" : "Свободный разговор",
      coach: "Отвечайте естественно: можно менять решение, задавать вопросы и вести сцену в другую сторону.",
      badge: "Свободный режим",
      routeMode: "Следую вашей реплике"
    });
    els.currentStepTitle.textContent = activeGoal?.labelRu || "Развивайте разговор так, как вам удобно.";
    els.currentStepQuestion.textContent = "Скажите по-гречески то, что хотите сообщить сейчас.";
    els.currentStepReason.textContent = "Любая понятная реплика продолжит разговор; учебные цели не блокируют ход.";
    els.addNeededWordsButton.hidden = !training.pendingScenarioWords.length;
    renderCurrentActionWords((state.scenario?.scenario?.targetWords || []).slice(0, 8));
    renderFreeDialogueHint();
    renderContextStepStatus(steps, training);
    renderLearnerChecklist(steps);
    return;
  }

  if (training.planStepIndex >= steps.length) {
    updateCurrentWorkoutFrame({
      title: "Цель урока достигнута",
      coach: "Все задачи выполнены. Завершите урок, чтобы увидеть итог.",
      badge: `Шаг ${steps.length} из ${steps.length}`,
      routeMode: "Режим: завершено"
    });
    els.currentStepTitle.textContent = "Разговор завершён.";
    els.currentStepQuestion.textContent = "Можно завершить урок.";
    els.currentStepReason.textContent = "Все условия плана выполнены.";
    els.addNeededWordsButton.hidden = true;
    renderCurrentActionWords([]);
    renderCurrentActionHint(training);
    renderContextStepStatus(steps, training);
    renderLearnerChecklist(steps);
    return;
  }

  const step = steps[training.planStepIndex];
  const words = getCurrentStepTargetWords(step, training.planStepIndex, steps.length);
  updateCurrentWorkoutFrame({
    title: getCurrentWorkoutHeading(training),
    coach: formatCurrentCoachLine(training, step),
    badge: `Шаг ${training.planStepIndex + 1} из ${steps.length}`,
    routeMode: `Режим: ${formatRouteMode(training.routeMode)}`
  });
  els.currentStepTitle.textContent = step.learnerTask || "Сформулируйте ответ на реплику собеседника.";
  els.currentStepQuestion.textContent = formatExpectedAnswerInstruction(step);
  els.currentStepQuestion.lang = "ru";
  els.currentStepReason.textContent = formatCurrentStepAcceptance(step, words, training);
  els.addNeededWordsButton.hidden = !training.pendingScenarioWords.length;
  renderCurrentActionWords(words);
  renderGuidedGoalExample(step, training);
  renderContextStepStatus(steps, training);
  renderLearnerChecklist(steps);
}

function renderFreeDialogueHint() {
  els.showCurrentHintButton.hidden = false;
  els.currentStepHint.hidden = true;
  els.currentStepHint.replaceChildren();
  els.showCurrentHintButton.textContent = "Подсказка";
}

function renderGuidedGoalExample(step, training) {
  const goals = getScenarioGoals();
  const goal = goals.find((candidate) => candidate.id === step.id) || goals[training.planStepIndex];
  const example = goal?.exampleRepliesGreek?.[0] || step.exampleRepliesGreek?.[0] || "";
  if (!example) {
    renderCurrentActionHint(training);
    return;
  }
  els.showCurrentHintButton.hidden = true;
  const label = document.createElement("strong");
  label.textContent = "Можно ответить";
  const copy = document.createElement("p");
  copy.lang = "el";
  copy.textContent = example;
  els.currentStepHint.replaceChildren(label, copy);
  els.currentStepHint.hidden = false;
}

function updateCurrentWorkoutFrame({ title, coach, badge, routeMode }) {
  if (els.currentActionTitle) els.currentActionTitle.textContent = title || "Что делать сейчас";
  if (els.currentCoachLine) els.currentCoachLine.textContent = coach || "";
  if (els.currentStepBadge) els.currentStepBadge.textContent = badge || formatTrainingStepProgress();
  if (routeMode) els.routeMode.textContent = routeMode;
}

function getCurrentWorkoutHeading(training) {
  if (!training) return "Что делать сейчас";
  if (training.status === "starting") return "Подключаем голос";
  if (training.status === "running") return "Ответьте по-гречески";
  if (training.status === "stopped") return "Продолжите с этого шага";
  if (training.status === "completed") return "Урок завершён";
  return "Готово к запуску";
}

function formatCurrentCoachLine(training, step = {}) {
  if (!training) return "";
  if (training.lastBlockingReason) {
    return `Попробуйте ещё раз по текущей задаче: ${training.lastBlockingReason}`;
  }
  if (training.status === "running") {
    return `Слушайте реплику собеседника и ответьте голосом: ${formatExpectedAnswerInstruction(step)}`;
  }
  if (training.status === "starting") {
    return "Подключается микрофон. Когда статус станет активным, ответьте голосом по текущей задаче.";
  }
  if (training.status === "stopped") {
    return "Урок на паузе. Продолжите, когда будете готовы снова говорить.";
  }
  return "Посмотрите задачу и нажмите «Начать урок». Собеседник заговорит первым.";
}

function renderStepProgressRail(steps, training = getSelectedTraining()) {
  if (!els.stepProgressRail) return;
  if (!Array.isArray(steps) || !steps.length) {
    const empty = document.createElement("li");
    empty.className = "step-progress-empty";
    empty.textContent = "План шагов появится после подготовки урока.";
    els.stepProgressRail.replaceChildren(empty);
    return;
  }

  els.stepProgressRail.replaceChildren(
    ...steps.map((step, index) => {
      const status = getStepRailStatus(index, steps.length, training);
      const item = document.createElement("li");
      item.className = `step-progress-item step-progress-item--${status}`;
      if (status === "current") item.setAttribute("aria-current", "step");

      const number = document.createElement("span");
      number.className = "step-progress-number";
      number.textContent = String(index + 1);

      const copy = document.createElement("span");
      copy.className = "step-progress-copy";
      copy.textContent = step?.learnerTask || `Шаг ${index + 1}`;

      item.append(number, copy);
      return item;
    })
  );
}

function getStepRailStatus(index, totalSteps, training = getSelectedTraining()) {
  if (!training) return "pending";
  if (training.planStepStatuses[index] === "completed") return "completed";
  if (training.planStepIndex >= totalSteps) return "completed";
  if (index === training.planStepIndex) return "current";
  return "pending";
}

function renderCurrentActionWords(words) {
  if (!Array.isArray(words) || !words.length) {
    const empty = document.createElement("span");
    empty.className = "empty-state";
    empty.textContent = "Нет отдельных слов для текущего действия.";
    els.currentActionWords.replaceChildren(empty);
    return;
  }

  els.currentActionWords.replaceChildren(
    ...words.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      chip.lang = "el";
      return chip;
    })
  );
}

function formatExpectedAnswerInstruction(step = {}) {
  const text = [step.learnerTask, step.completionSignal].join(" ").toLocaleLowerCase("ru-RU");
  if (/вопрос|спрос|уточн|как пройти|куда|где/u.test(text)) return "Скажите короткий вопрос.";
  if (/количество|число|один|два/u.test(text)) return "Назовите количество коротко.";
  if (/подтверд|исправ|да|нет/u.test(text)) return "Подтвердите или исправьте выбор.";
  if (/поздор/u.test(text)) return "Поздоровайтесь коротко.";
  if (/поблагодар|прощ|заверш/u.test(text)) return "Поблагодарите или завершите разговор.";
  if (/попрос|заказ|куп/u.test(text)) return "Попросите нужную вещь короткой фразой.";
  return "Скажите короткую греческую фразу.";
}

function formatCurrentStepAcceptance(step = {}, words = [], training = getSelectedTraining()) {
  if (training?.lastBlockingReason) {
    return `Попробуйте ещё раз по текущей задаче: ${training.lastBlockingReason}`;
  }
  const goal = getScenarioGoals().find((candidate) => candidate.id === step.id);
  const covered = new Set(training?.coveredSlotsByGoal?.[goal?.id] || []);
  const missingLabels = (goal?.slots || [])
    .filter((slot) => slot.required !== false && !covered.has(slot.id))
    .map((slot) => slot.labelRu)
    .filter(Boolean);
  if (missingLabels.length) {
    const example = goal?.exampleRepliesGreek?.[0];
    return `Нужно передать: ${missingLabels.join("; ")}.${example ? ` Например: ${example}.` : ""}`;
  }
  const criterion = toUserFacingCriterion(step.completionSignal || "ответ закрывает текущую задачу");
  const wordText = words.length ? ` Можно опереться на: ${words.join(" · ")}.` : "";
  return `Ответ будет принят, если ${criterion}.${wordText}`;
}

function toUserFacingCriterion(text) {
  const rawValue = cleanTranscriptText(text).replace(/\.$/u, "");
  const normalized = rawValue.toLocaleLowerCase("ru-RU");
  const friendlyCriteria = [
    [/^(?:ученик|пользователь)\s+поздоровался$/iu, "вы поздороваетесь"],
    [/^(?:ученик|пользователь)\s+попросил\s+(.+)$/iu, (_match, target) => `вы попросите ${target}`],
    [/^(?:ученик|пользователь)\s+назвал\s+(.+)$/iu, (_match, target) => `вы назовете ${target}`],
    [/^(?:ученик|пользователь)\s+поблагодарил$/iu, "вы поблагодарите"],
    [/^(?:ученик|пользователь)\s+подтвердил\s+(.+)$/iu, (_match, target) => `вы подтвердите ${target}`],
    [/^(?:ученик|пользователь)\s+уточнил\s+(.+)$/iu, (_match, target) => `вы уточните ${target}`]
  ];

  for (const [pattern, replacement] of friendlyCriteria) {
    if (!pattern.test(normalized)) continue;
    return rawValue.replace(pattern, replacement);
  }

  const value = rawValue
    .replace(/^Ученик\s+/iu, "вы ")
    .replace(/^Пользователь\s+/iu, "вы ");
  if (!value) return "вы выполните задачу текущего шага";
  return value[0].toLocaleLowerCase("ru-RU") + value.slice(1);
}

function formatRouteMode(mode) {
  if (mode === "side_track") return "отступление";
  if (mode === "recovery") return "возврат к задаче";
  if (mode === "complete") return "завершено";
  return "основной диалог";
}

function renderContextStepStatus(plan, training = getSelectedTraining()) {
  const steps = Array.isArray(plan) ? plan : [];
  if (!training) {
    els.contextStepTitle.textContent = state.scenario ? "Урок готовится" : "Урок не выбран";
    els.contextStepTask.textContent = state.scenario
      ? "Подготавливаем первую голосовую попытку."
      : "Соберите урок, чтобы увидеть задачу текущего шага.";
    els.contextStepCriterion.textContent = "Критерий появится после подготовки урока.";
    renderContextStepWords([]);
    return;
  }

  if (!steps.length) {
    els.contextStepTitle.textContent = "Шаг не задан";
    els.contextStepTask.textContent = "В уроке пока нет плана разговора.";
    els.contextStepCriterion.textContent = "Критерий не задан.";
    renderContextStepWords([]);
    return;
  }

  if (isFreeDialogue() && training.planStepIndex < steps.length) {
    const goal =
      getScenarioGoals().find((candidate) => candidate.id === training.activeGoalId) ||
      getScenarioGoals()[0];
    els.contextStepTitle.textContent = "Свободный разговор";
    els.contextStepTask.textContent = goal?.labelRu || "Развивайте ситуацию естественно.";
    els.contextStepCriterion.textContent = "Это учебный фокус, а не обязательный маршрут.";
    renderContextStepWords((state.scenario?.scenario?.targetWords || []).slice(0, 8));
    return;
  }

  if (training.planStepIndex >= steps.length) {
    els.contextStepTitle.textContent = `Шаг ${steps.length} из ${steps.length}`;
    els.contextStepTask.textContent = "Все шаги закрыты. Можно завершить урок или повторить его позже.";
    els.contextStepCriterion.textContent = "Цель урока достигнута.";
    renderContextStepWords([]);
    return;
  }

  const step = steps[training.planStepIndex];
  els.contextStepTitle.textContent = `Шаг ${training.planStepIndex + 1} из ${steps.length}`;
  els.contextStepTask.textContent = step.learnerTask || "Сформулируйте ответ на реплику собеседника.";
  const words = getCurrentStepTargetWords(step, training.planStepIndex, steps.length);
  els.contextStepCriterion.textContent = formatCurrentStepAcceptance(step, words, training);
  renderContextStepWords(words);
}

function renderContextStepWords(words) {
  if (!Array.isArray(words) || !words.length) {
    const empty = document.createElement("span");
    empty.className = "empty-state";
    empty.textContent = "Нет отдельных слов для текущего шага.";
    els.contextStepWords.replaceChildren(empty);
    return;
  }

  els.contextStepWords.replaceChildren(
    ...words.map((word) => {
      const chip = document.createElement("span");
      chip.textContent = word;
      chip.lang = "el";
      return chip;
    })
  );
}

function getCurrentStepTargetWords(step, stepIndex, totalSteps) {
  const words = state.scenario?.scenario?.targetWords || [];
  if (!words.length) return [];

  const goal = getScenarioGoals().find((candidate) => candidate.id === step?.id);
  const accepted = uniqueStrings(
    (goal?.slots || step?.slots || []).flatMap((slot) => slot.acceptedGreek || [])
  );
  if (accepted.length) return accepted.slice(0, 8);

  const stepText = [
    step?.assistantQuestionGreek,
    step?.learnerTask,
    step?.completionSignal,
    step?.assistantMove
  ].join(" ");
  const stepKeys = new Set(getGreekTokens(stepText).map(normalizeGreekWord));
  const directWords = words.filter((word) => {
    const wordTokens = getGreekTokens(word).map(normalizeGreekWord);
    if (!wordTokens.length) return false;
    return wordTokens.some((token) => stepKeys.has(token));
  });
  if (directWords.length) return directWords.slice(0, 6);

  const size = Math.max(1, Math.ceil(words.length / Math.max(1, totalSteps)));
  const start = Math.min(words.length - 1, Math.max(0, stepIndex * size));
  return words.slice(start, start + size).slice(0, 6);
}

function getPlanStepStatus(index, totalSteps) {
  const training = getSelectedTraining();
  if (!training) return "pending";
  if (training.planStepStatuses[index] === "completed") return "completed";
  if (training.planStepIndex >= totalSteps) return "completed";
  if (index === training.planStepIndex) return "current";
  return "pending";
}

async function startRealtime() {
  const readiness = getReadinessState();
  if (state.startingRealtime || hasRealtimeSession() || isModelBusy() || !readiness.canUseOpenAi) {
    if (!readiness.canUseOpenAi) renderSelectedTraining(readiness.blockReason);
    return;
  }

  const training = getSelectedTraining();
  if (!state.scenario || !training) {
    renderSelectedTraining("Сначала соберите урок.");
    syncControls();
    return;
  }
  if (training.scenarioId !== state.scenario.id) return;
  if (getActiveTraining() && getActiveTraining()?.id !== training.id) {
    renderSelectedTraining("Поставьте текущий урок на паузу, чтобы запустить другой.");
    syncControls();
    return;
  }
  if (training.status === "completed") return;

  state.startingRealtime = true;
  state.activeTrainingId = training.id;
  training.status = "starting";
  training.startedAt = training.startedAt || new Date().toISOString();
  training.stoppedAt = null;
  training.voiceStateText = COPY.status.connecting;
  training.voiceDetailText = "Подключаю микрофон";
  const sessionSerial = ++state.realtimeSessionSerial;
  renderTrainingList();
  renderSelectedTraining();
  syncControls();

  try {
    resetRealtimeResponseState(training);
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
      training.status = "running";
      training.voiceStateText = COPY.status.live;
      training.voiceDetailText = "Realtime-сессия активна";
      renderTrainingList();
      renderSelectedTraining();
      sendInitialGreeting();
      syncControls();
    });
    dc.addEventListener("message", handleRealtimeMessage);
    dc.addEventListener("close", () => updateConnectionState("closed"));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const answerSdp = await withModelRequest(async () => {
      const response = await fetch(`/api/realtime/session/${encodeURIComponent(training.scenarioId)}`, {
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
      addFeedback("Голосовой урок", error.message, "error", "", training);
    }
  } finally {
    if (sessionSerial === state.realtimeSessionSerial) {
      state.startingRealtime = false;
      if (training.status === "starting") {
        training.status = "stopped";
        training.stoppedAt = new Date().toISOString();
      }
    }
    renderTrainingList();
    renderSelectedTraining();
    syncControls();
  }
}

function stopRealtime() {
  if (state.stoppingRealtime) return;
  const training = getActiveTraining();
  if (!hasRealtimeSession() && !state.startingRealtime && !training) {
    syncControls();
    return;
  }

  state.stoppingRealtime = true;
  state.realtimeSessionSerial += 1;
  state.startingRealtime = false;
  resetRealtimeResponseState(training);
  const dc = state.dc;
  const pc = state.pc;
  const stream = state.localStream;
  state.dc = null;
  state.pc = null;
  state.localStream = null;
  if (training) {
    training.status = training.scenarioFinished ? "completed" : "stopped";
    training.stoppedAt = new Date().toISOString();
    training.finalReplyRequested = false;
    training.voiceStateText = training.status === "completed" ? COPY.status.completed : "Остановлена";
    training.voiceDetailText = "Realtime-сессия остановлена";
  }
  state.activeTrainingId = "";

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
    renderTrainingList();
    renderSelectedTraining();
    syncControls();
  }
}

function finishSelectedTraining() {
  const training = getActiveTraining() || getSelectedTraining();
  if (!training || training.status === "completed") return;
  stopRealtime();
  training.scenarioFinished = true;
  training.finalReplyRequested = false;
  training.status = "completed";
  training.stoppedAt = new Date().toISOString();
  training.voiceStateText = COPY.status.completed;
  training.voiceDetailText = "Урок завершён";
  if (state.activeTrainingId === training.id) state.activeTrainingId = "";
  renderTrainingList();
  renderSelectedTraining();
  syncControls();
}

function updateConnectionState(connectionState) {
  if ((connectionState === "failed" || connectionState === "closed") && hasRealtimeSession()) {
    stopRealtime();
  }
}

function sendInitialGreeting() {
  const training = getActiveTraining();
  const scenario = state.scenario?.scenario;
  if (!training || !scenario) return;
  training.audioTranscriptBuffers.clear();
  training.assistantTranscriptText = EMPTY_TRANSCRIPT;
  training.learnerTranscriptText = EMPTY_TRANSCRIPT;
  renderSelectedTraining();
  sendRealtimeEvent({
    type: "response.create",
    response: {
      output_modalities: ["audio"],
      instructions: [
        "Произнеси дословно одну греческую реплику ниже.",
        "Не добавляй ни одного слова до или после неё.",
        `Точная реплика: ${scenario.starterGreek}`
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

const REALTIME_EVENT_HANDLERS = {
  "response.created": handleResponseCreatedEvent,
  "input_audio_buffer.speech_started": handleSpeechStartedEvent,
  "input_audio_buffer.speech_stopped": handleSpeechStoppedEvent,
  "conversation.item.input_audio_transcription.completed": handleLearnerTranscriptionEvent,
  "response.output_text.delta": handleLearnerReviewDeltaEvent,
  "response.text.delta": handleLearnerReviewDeltaEvent,
  "response.output_audio_transcript.delta": handleAssistantTranscriptDeltaEvent,
  "response.audio_transcript.delta": handleAssistantTranscriptDeltaEvent,
  "response.output_audio_transcript.done": handleAssistantTranscriptDoneEvent,
  "response.audio_transcript.done": handleAssistantTranscriptDoneEvent,
  "response.done": handleResponseDoneEvent,
  error: handleRealtimeError
};

function handleRealtimeMessage(message) {
  const training = getActiveTraining();
  if (!training) return;
  let event;
  try {
    event = JSON.parse(message.data);
  } catch {
    return;
  }
  const handler = REALTIME_EVENT_HANDLERS[event?.type];
  if (handler) handler(event, training);
}

function handleResponseCreatedEvent(event, training) {
  if (!event.response?.id) return;
  const metadata = getCreatedResponseMetadata(event.response);
  if (metadata.clientRequestId && !training.realtimeRequestsById.has(metadata.clientRequestId)) {
    return;
  }
  markRealtimeResponseCreated(event.response.id, metadata.clientRequestId);
  training.responseMeta.set(event.response.id, metadata);
}

function handleSpeechStartedEvent(event, training) {
  // Ученик снова заговорил: не закрываем ход, ждём следующую транскрипцию.
  holdLearnerTurn(training);
  if (training.scenarioFinished) return;
  training.voiceStateText = COPY.status.listening;
  renderSelectedTraining();
}

function handleSpeechStoppedEvent(event, training) {
  if (training.scenarioFinished) return;
  // Остаёмся в режиме «Слушает»: ученик может продолжить фразу после паузы.
  training.voiceStateText = COPY.status.listening;
  renderSelectedTraining();
}

function handleLearnerTranscriptionEvent(event, training) {
  queueLearnerTranscript(event.transcript || "", training);
}

function handleLearnerReviewDeltaEvent(event) {
  if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
  appendLearnerReview(event.response_id || event.item_id || "text", event.delta || "");
}

function handleAssistantTranscriptDeltaEvent(event) {
  if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
  appendAssistantTranscriptDelta(event);
}

function handleAssistantTranscriptDoneEvent(event, training) {
  if (isStaleRealtimeEventResponseId(event.response_id || event.response?.id || "")) return;
  finishAssistantTranscript(event);
  if (!training.scenarioFinished && !training.finalReplyRequested) {
    training.voiceStateText = COPY.status.live;
    renderSelectedTraining();
  }
}

function handleResponseDoneEvent(event, training) {
  const responseId = event.response?.id || "";
  const metadata = getResponseMetadata(event.response);
  if (isStaleRealtimeResponse(responseId, metadata)) {
    if (responseId) training.responseMeta.delete(responseId);
    return;
  }
  captureResponseDone(event);
  finishRealtimeResponse(responseId);
  if (metadata.kind === "final_reply") {
    markScenarioFinished();
  } else if (!training.scenarioFinished && !training.finalReplyRequested) {
    training.voiceStateText = COPY.status.live;
    renderSelectedTraining();
  }
}

function queueLearnerTranscript(transcript, training = getActiveTraining()) {
  if (!training) return;
  const part = cleanTranscriptText(transcript);
  if (part) training.pendingLearnerTurnParts.push(part);

  if (training.scenarioFinished || training.finalReplyRequested) {
    commitLearnerTurn(training);
    return;
  }

  training.learnerTranscriptText = training.pendingLearnerTurnParts.join(" ") || EMPTY_TRANSCRIPT;
  training.voiceStateText = COPY.status.listening;
  training.voiceDetailText = "Пауза: можно продолжить фразу";
  renderSelectedTraining();
  syncControls();
  armLearnerTurnTimer(training);
}

function armLearnerTurnTimer(training = getActiveTraining()) {
  if (!training) return;
  clearLearnerTurnTimer(training);
  training.learnerTurnTimer = setTimeout(() => {
    training.learnerTurnTimer = null;
    commitLearnerTurn(training);
  }, LEARNER_TURN_GRACE_MS);
}

function holdLearnerTurn(training = getActiveTraining()) {
  clearLearnerTurnTimer(training);
}

function clearLearnerTurnTimer(training = getActiveTraining()) {
  if (!training?.learnerTurnTimer) return;
  clearTimeout(training.learnerTurnTimer);
  training.learnerTurnTimer = null;
}

function clearPendingLearnerTurn(training = getActiveTraining()) {
  if (!training) return;
  clearLearnerTurnTimer(training);
  training.pendingLearnerTurnParts = [];
}

function commitLearnerTurn(training = getActiveTraining()) {
  if (!training) return;
  clearLearnerTurnTimer(training);
  const value = training.pendingLearnerTurnParts.join(" ");
  training.pendingLearnerTurnParts = [];
  training.voiceDetailText = "Realtime-сессия активна";
  syncControls();
  void processLearnerTurn(value, training);
}

async function processLearnerTurn(transcript, training = getActiveTraining()) {
  if (!training) return;
  const turnId = createJournalId("turn");
  training.activeTurnId += 1;
  const value = cleanTranscriptText(transcript);
  training.learnerTranscriptText = value || EMPTY_TRANSCRIPT;
  if (value) training.voiceStateText = COPY.status.processing;
  renderSelectedTraining();
  if (!value) {
    addFeedback("Речь не распознана", "Повторите фразу ещё раз.", "warning");
    addFeedback(
      "Разбор преподавателя",
      "Что получилось\nФраза плохо распознана.\nЧто исправить\nПовторите фразу ещё раз.",
      "warning"
    );
    requestRecoveryReply("Речь не распознана.");
    return;
  }
  if (training.scenarioFinished) {
    addFeedback("Урок завершён", "Повторите урок или соберите новую ситуацию, чтобы продолжить практику.", "warning");
    return;
  }
  if (training.finalReplyRequested) {
    addFeedback("Урок завершается", "Дождитесь финальной реплики собеседника.", "warning");
    return;
  }

  const recognition = analyzeLearnerTurn(value);
  const { entryId, queuedWords } = recordLearnerTurn(value, recognition, training);
  if (!entryId) return;
  training.latestTurnEntryId = entryId;
  setStructuredReviewPending(entryId);
  enqueueTurnAssessment({ turnId, transcript: value, entryId, queuedWords, recognition }, training);
}

function enqueueTurnAssessment(turn, training = getActiveTraining()) {
  if (!training) return;
  training.turnAssessmentQueue.push(turn);
  void flushTurnAssessmentQueue(training);
}

async function flushTurnAssessmentQueue(training = getActiveTraining()) {
  if (!training || training.turnAssessmentInFlight || !training.turnAssessmentQueue.length) return;
  const turn = training.turnAssessmentQueue.shift();
  training.turnAssessmentInFlight = true;
  try {
    const result = await withModelRequest(() =>
      postJson("/api/scenario/turn", {
        scenarioId: training.scenarioId || state.scenario?.id || "",
        turnId: turn.turnId,
        transcript: turn.transcript,
        recentDialogue: buildRecentDialogueContext(training),
        progress: {
          activeGoalId: training.activeGoalId,
          coveredSlotsByGoal: training.coveredSlotsByGoal
        }
      })
    );
    applyStructuredTurnReview(turn.entryId, result.review);
    applyConversationGoalUpdates(result, training);
    training.pendingIntroducedPhrase = result.introducedPhrase || null;
    training.pendingAssistantReplyTranslation = result.introducedPhrase
      ? { greek: result.assistantReplyGreek || "", russian: result.assistantReplyRu || result.introducedPhrase.russian }
      : null;
    const hasNewerLearnerTurn = training.turnAssessmentQueue.length > 0;
    const sent = hasNewerLearnerTurn ? false : requestExactGreekReply(result);
    if (result.dialogueAction === "close" && !sent && !hasNewerLearnerTurn) markScenarioFinished();
  } catch (error) {
    setStructuredReviewFailed(turn.entryId, error.message);
    requestRecoveryReply("Не удалось оценить реплику.", { recordDeviation: false });
  } finally {
    training.turnAssessmentInFlight = false;
    renderSelectedTraining();
    queueMicrotask(() => flushTurnAssessmentQueue(training));
  }
}

function applyConversationGoalUpdates(result, training = getActiveTraining()) {
  if (!training) return;
  const goals = getScenarioGoals();
  for (const update of result.goalUpdates || []) {
    const current = new Set(training.coveredSlotsByGoal[update.goalId] || []);
    for (const slotId of update.coveredSlotIds || []) current.add(slotId);
    training.coveredSlotsByGoal[update.goalId] = [...current];
  }
  if (goals.some((goal) => goal.id === result.nextFocusGoalId)) {
    training.activeGoalId = result.nextFocusGoalId;
  }
  for (const [index, goal] of goals.entries()) {
    const covered = new Set(training.coveredSlotsByGoal[goal.id] || []);
    const requiredSlots = (goal.slots || []).filter((slot) => slot.required !== false);
    const complete = requiredSlots.length > 0 && requiredSlots.every((slot) => covered.has(slot.id));
    training.planStepStatuses[index] = complete ? "completed" : "pending";
  }
  const activeIndex = goals.findIndex((goal) => goal.id === training.activeGoalId);
  training.planStepIndex = activeIndex >= 0 ? activeIndex : 0;
  if (result.dialogueAction === "close") {
    training.planStepIndex = goals.length;
    training.planStepStatuses = goals.map(() => "completed");
  }
}

function requestExactGreekReply(result = {}) {
  const training = getActiveTraining();
  const reply = cleanTranscriptText(result.assistantReplyGreek);
  if (!training || !reply || !hasRealtimeSession()) return false;
  if (result.dialogueAction === "close") training.finalReplyRequested = true;
  training.voiceStateText = COPY.status.processing;
  renderSelectedTraining();
  return sendRealtimeEvent({
    type: "response.create",
    response: {
      metadata: {
        kind: result.dialogueAction === "close" ? "final_reply" : "greek_reply",
        turnId: result.turnId || ""
      },
      output_modalities: ["audio"],
      instructions: [
        "Произнеси дословно одну греческую реплику ниже.",
        "Не добавляй ни одного слова до или после неё.",
        `Точная реплика: ${reply}`
      ].join("\n")
    }
  });
}

function analyzeLearnerTurn(value) {
  const recognition = analyzeLearnerRecognition(value);
  const scenarioNeededWords = getScenarioPlausibleUnknownWords(recognition.unknownWords);
  if (scenarioNeededWords.length) {
    recognition.poorlyRecognized = false;
    recognition.classification = "unknown_but_plausible";
    recognition.scenarioNeededWords = scenarioNeededWords;
  }
  return recognition;
}

function recordLearnerTurn(value, recognition, training) {
  const entry = addSpeechEntry("learner", value);
  if (!entry) return { entryId: "", queuedWords: [] };
  if (recognition.poorlyRecognized) {
    primePoorRecognitionReview(entry);
  } else {
    void updateSpokenWordCounts(value);
    prefetchJournalTranslation(entry);
  }
  const queuedWords = recognition.poorlyRecognized
    ? []
    : queueUnknownWordsForImport(
        recognition.scenarioNeededWords?.length
          ? recognition.scenarioNeededWords
          : recognition.unknownWords
      );
  if (recognition.scenarioNeededWords?.length) {
    training.pendingScenarioWords = uniqueStrings([
      ...training.pendingScenarioWords,
      ...recognition.scenarioNeededWords
    ]);
  }
  if (queuedWords.length) {
    setJournalNote(
      entry.id,
      recognition.scenarioNeededWords?.length
        ? `Сценарию нужно новое слово: ${queuedWords.join(", ")}. Можно добавить его и продолжить.`
        : `Новые слова перенесены в поле словаря: ${queuedWords.join(", ")}`,
      "warning"
    );
  } else if (recognition.poorlyRecognized) {
    setJournalNote(entry.id, buildPoorRecognitionNote(recognition), "warning");
  }
  return { entryId: entry.id, queuedWords };
}

function markRouteBlocked(mode, reason) {
  const training = getActiveTraining() || getSelectedTraining();
  const plan = state.scenario?.scenario?.conversationPlan || [];
  if (!training) return;
  training.routeMode = mode;
  training.deviationCount += 1;
  training.lastBlockingReason = reason || "Шаг ещё не закрыт.";
  training.lastReanchorQuestion = getCurrentPlanQuestion(plan, training);
  renderCurrentStepStatus(plan, training);
}

function requestRecoveryReply(reason = "", options = {}) {
  const training = getActiveTraining();
  if (!training || training.scenarioFinished || training.finalReplyRequested) return false;
  if (isFreeDialogue()) {
    return sendRealtimeEvent({
      type: "response.create",
      response: {
        metadata: { kind: "greek_reply" },
        output_modalities: ["audio"],
        instructions: "Произнеси дословно: Παρακαλώ;"
      }
    });
  }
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

function requestRouteReply({
  routeMode,
  reason,
  reanchorQuestion = "",
  recordDeviation = true,
  leadInstruction,
  replyPolicy
}) {
  const training = getActiveTraining();
  const scenario = state.scenario?.scenario;
  const plan = scenario?.conversationPlan || [];
  if (!training) return false;
  if (recordDeviation) {
    markRouteBlocked(routeMode, reason);
  } else {
    training.routeMode = routeMode;
    training.lastBlockingReason = reason || training.lastBlockingReason;
    training.lastReanchorQuestion = reanchorQuestion || training.lastReanchorQuestion;
    renderCurrentStepStatus(plan, training);
  }
  const question = reanchorQuestion || training.lastReanchorQuestion || getCurrentPlanQuestion(plan, training);
  const currentStepContext = formatCurrentPlanStep(plan, training);
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  const strictness =
    training.deviationCount >= 2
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

function requestCoachRepeat(slower = false) {
  const training = getActiveTraining();
  const scenario = state.scenario?.scenario;
  const plan = scenario?.conversationPlan || [];
  if (
    !training ||
    !hasRealtimeSession() ||
    training.scenarioFinished ||
    training.finalReplyRequested ||
    isRealtimeResponseBusy()
  ) {
    return false;
  }

  const question =
    training.lastReanchorQuestion || getCurrentPlanQuestion(plan, training) || training.assistantTranscriptText;
  const allowedWords = state.words.map((word) => word.greek).join(", ");
  training.voiceStateText = COPY.status.processing;
  training.voiceDetailText = slower ? "Собеседник повторит медленнее" : "Собеседник повторит реплику";
  renderSelectedTraining();

  return sendRealtimeEvent({
    type: "response.create",
    response: {
      metadata: { kind: "greek_reply" },
      output_modalities: ["audio"],
      instructions: [
        slower
          ? "Повтори текущий вопрос заметно медленнее, с короткими паузами между смысловыми частями."
          : "Повтори текущий вопрос один раз, без дополнительных фраз.",
        "Говори голосом только по-гречески.",
        "Не добавляй объяснение и не переходи к следующему шагу.",
        "Используй только слова из текущего словаря пользователя.",
        `Текущий словарь пользователя: ${allowedWords}`,
        question ? `Точный вопрос для повтора: ${question}` : ""
      ]
        .filter(Boolean)
        .join("\n")
    }
  });
}

function markScenarioFinished() {
  const training = getActiveTraining() || getSelectedTraining();
  if (!training) return;
  training.scenarioFinished = true;
  training.finalReplyRequested = false;
  training.status = "completed";
  training.voiceStateText = COPY.status.completed;
  training.voiceDetailText = "Все задачи урока выполнены";
  renderTrainingList();
  renderSelectedTraining();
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
  return [
    "Ты озвучиваешь точные греческие реплики, которые приложение передаёт в response.create.",
    "Произноси указанную точную реплику дословно один раз и ничего не добавляй.",
    "Не создавай текстовый разбор и не выбирай маршрут разговора самостоятельно.",
    `Режим разговора: ${isFreeDialogue() ? "free" : "guided"}.`,
    `Активный словарь с приоритетом: ${allowedWords}`,
    scenario
      ? [
          `Тема: ${scenario.topicTitle}`,
          `Собеседник: ${scenario.characterName}, ${scenario.characterRole}`,
          formatCharacterGender(scenario.characterGender)
            ? `Пол собеседника: ${formatCharacterGender(scenario.characterGender)}`
            : "",
          scenario.characterVoice ? `Голос собеседника: ${scenario.characterVoice}` : "",
          `Характер: ${scenario.characterPersonality}`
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

function formatCurrentPlanStep(plan = [], training = getActiveTraining() || getSelectedTraining()) {
  if (!Array.isArray(plan) || !plan.length) return "";
  if (!training || training.planStepIndex >= plan.length) {
    return [
      "Текущее состояние плана: все шаги закрыты.",
      "Задача собеседника: завершить сцену одной короткой греческой фразой благодарности или прощания."
    ].join("\n");
  }

  const step = plan[training.planStepIndex];
  return [
    `Текущий шаг приложения: ${training.planStepIndex + 1} из ${plan.length}`,
    `Текущий вопрос собеседника: ${step.assistantQuestionGreek}`,
    `Текущая задача ученика: ${step.learnerTask}`,
    `Переход дальше только если: ${step.completionSignal}`,
    `Если нужно повторить вопрос, произнеси именно: ${step.assistantQuestionGreek}`
  ].join("\n");
}

function getCurrentPlanQuestion(plan = [], training = getActiveTraining() || getSelectedTraining()) {
  if (!training || !Array.isArray(plan) || !plan.length || training.planStepIndex >= plan.length) return "";
  return plan[training.planStepIndex]?.assistantQuestionGreek || "";
}

function formatLastPlanProgress(training = getActiveTraining() || getSelectedTraining()) {
  if (!training?.lastPlanProgress) return "";
  return [
    "Оценка последней реплики ученика:",
    `- Текущий шаг закрыт: ${training.lastPlanProgress.completesCurrentStep ? "да" : "нет"}`,
    `- Тип ответа: ${training.lastPlanProgress.answerType || "unclear"}`,
    `- Причина: ${training.lastPlanProgress.reason || ""}`
  ].join("\n");
}

function sendRealtimeEvent(event, options = {}) {
  if (!state.dc || state.dc.readyState !== "open") return false;
  const training = getActiveTraining();
  if (!training) return false;
  if (event.type === "response.create") {
    training.realtimeResponseQueue.push(createRealtimeRequest(event, options.onSend));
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
  const training = getActiveTraining();
  if (!training || training.realtimeResponseInFlight || !training.realtimeResponseQueue.length) {
    syncControls();
    return;
  }

  if (!state.dc || state.dc.readyState !== "open") {
    training.realtimeResponseQueue = [];
    training.realtimeRequestsById.clear();
    syncControls();
    return;
  }

  const next = training.realtimeResponseQueue.shift();
  training.realtimeResponseInFlight = true;
  training.activeRealtimeResponseId = "";
  training.activeRealtimeRequest = next;
  training.realtimeRequestsById.set(next.id, next);
  armRealtimeResponseTimer(training);

  try {
    state.dc.send(JSON.stringify(next.event));
    if (next.onSend) next.onSend();
  } catch (error) {
    clearRealtimeResponseTimer(training);
    training.realtimeResponseInFlight = false;
    clearActiveRealtimeRequest(next.id, training);
    addFeedback("Голосовой урок", error.message, "error");
  } finally {
    syncControls();
  }
}

function getCreatedResponseMetadata(response) {
  const training = getActiveTraining();
  const eventMetadata = { ...(response?.metadata || {}) };
  const requestId = String(eventMetadata.clientRequestId || "").trim();
  const request = requestId ? training?.realtimeRequestsById.get(requestId) : training?.activeRealtimeRequest;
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
  const training = getActiveTraining();
  if (!training) return;
  training.realtimeResponseInFlight = true;
  training.activeRealtimeResponseId = responseId || training.activeRealtimeResponseId;
  if (requestId) {
    const request = training.realtimeRequestsById.get(requestId);
    if (request) training.activeRealtimeRequest = request;
  }
  armRealtimeResponseTimer(training);
  syncControls();
}

function finishRealtimeResponse(responseId = "") {
  const training = getActiveTraining();
  if (!training) return;
  if (responseId && training.activeRealtimeResponseId && responseId !== training.activeRealtimeResponseId) {
    return;
  }

  const requestId =
    training.activeRealtimeRequest?.id ||
    (responseId ? training.responseMeta.get(responseId)?.clientRequestId : "");
  const finishedResponseId = responseId || training.activeRealtimeResponseId;
  clearRealtimeResponseTimer(training);
  training.realtimeResponseInFlight = false;
  if (finishedResponseId) training.responseMeta.delete(finishedResponseId);
  clearActiveRealtimeRequest(requestId, training);
  training.activeRealtimeResponseId = "";
  syncControls();
  queueMicrotask(flushRealtimeResponseQueue);
}

function clearActiveRealtimeRequest(requestId = "", training = getActiveTraining()) {
  if (!training) return;
  if (requestId) training.realtimeRequestsById.delete(requestId);
  training.activeRealtimeRequest = null;
}

function handleRealtimeError(event) {
  const training = getActiveTraining();
  const message = event.error?.message || JSON.stringify(event.error);
  addFeedback("Голосовой урок", message, "error");
  if (training) training.finalReplyRequested = false;
  if (!/active response in progress/i.test(message)) {
    finishRealtimeResponse();
  }
}

function armRealtimeResponseTimer(training = getActiveTraining()) {
  if (!training) return;
  clearRealtimeResponseTimer(training);
  training.realtimeResponseTimer = setTimeout(() => {
    addFeedback(
      "Голосовой урок",
      "Ответ модели не завершился вовремя, очередь запросов разблокирована.",
      "warning"
    );
    finishRealtimeResponse();
  }, REALTIME_RESPONSE_TIMEOUT_MS);
}

function clearRealtimeResponseTimer(training = getActiveTraining()) {
  if (!training?.realtimeResponseTimer) return;
  clearTimeout(training.realtimeResponseTimer);
  training.realtimeResponseTimer = null;
}

function resetRealtimeResponseState(training = getActiveTraining() || getSelectedTraining()) {
  if (!training) return;
  clearRealtimeResponseTimer(training);
  clearPendingLearnerTurn(training);
  training.realtimeResponseInFlight = false;
  training.activeRealtimeResponseId = "";
  training.activeRealtimeRequest = null;
  training.realtimeResponseQueue = [];
  training.realtimeRequestsById.clear();
  training.responseMeta.clear();
  syncControls();
}

function captureResponseDone(event) {
  const training = getActiveTraining();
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
        if (!entry) continue;
        updateJournalEntryText(entry.id, content.transcript);
        entry = dedupeAssistantJournalEntry(entry);
        setAssistantTranscript(content.transcript, { prefetch: true });
        if (!entry.assistantWordsValidated) {
          validateAssistantWords(
            content.transcript,
            entry.id,
            training?.pendingIntroducedPhrase ? [training.pendingIntroducedPhrase.greek] : []
          );
          entry.assistantWordsValidated = true;
        }
        prefetchJournalTranslation(entry);
      }
    }
  }
}

function setAssistantTranscript(text, options = {}) {
  const training = options.training || getActiveTraining() || getSelectedTraining();
  if (!training) return;
  const value = cleanTranscriptText(text) || EMPTY_TRANSCRIPT;
  training.assistantTranscriptText = value;
  if (training.id === state.selectedTrainingId) {
    els.assistantTranscript.textContent = value;
  }

  if (training.assistantTranslationSource !== value) {
    training.assistantTranslationSource = value;
    training.assistantTranslationText = "";
    training.assistantTranslationPending = null;
    training.assistantTranslationFailed = false;
    if (training.id === state.selectedTrainingId) {
      els.assistantTranslation.textContent = "";
      els.assistantTranslation.hidden = true;
      els.translateAssistantButton.textContent = COPY.buttons.showTranslation;
    }
  }

  if (options.prefetch) prefetchAssistantTranslation(value, training);
  syncControls();
}

async function toggleAssistantTranslation() {
  const training = getSelectedTraining();
  if (!training) return;
  const source = els.assistantTranscript.textContent.trim();
  const ownPending =
    training.assistantTranslationSource === source && training.assistantTranslationPending;
  if ((isModelBusy() && !ownPending) || !hasAssistantText(source)) return;

  if (!els.assistantTranslation.hidden) {
    els.assistantTranslation.hidden = true;
    syncControls();
    return;
  }

  if (training.assistantTranslationSource === source && training.assistantTranslationText) {
    showAssistantTranslation();
    return;
  }

  const pending = loadAssistantTranslation(source, training);
  try {
    await pending;
    if (training.assistantTranslationSource === source) showAssistantTranslation();
  } catch (error) {
    addFeedback("Перевод", error.message, "error");
  } finally {
    syncControls();
  }
}

function showAssistantTranslation() {
  const training = getSelectedTraining();
  els.assistantTranslation.textContent = training?.assistantTranslationText || "";
  els.assistantTranslation.hidden = false;
  syncControls();
}

function prefetchAssistantTranslation(source, training = getSelectedTraining() || getActiveTraining()) {
  const value = cleanTranscriptText(source);
  if (!training || !hasAssistantText(value)) return;
  loadAssistantTranslation(value, training).catch(() => {});
}

function loadAssistantTranslation(source, training = getSelectedTraining() || getActiveTraining()) {
  const value = cleanTranscriptText(source);
  if (!training || !hasAssistantText(value)) return Promise.resolve("");
  if (training.assistantTranslationSource === value && training.assistantTranslationText) {
    return Promise.resolve(training.assistantTranslationText);
  }
  if (training.assistantTranslationSource === value && training.assistantTranslationPending) {
    return training.assistantTranslationPending;
  }

  training.assistantTranslationSource = value;
  training.assistantTranslationFailed = false;
  const pending = getTranslation(value, training)
    .then((translation) => {
      if (training.assistantTranslationSource !== value) return translation;
      training.assistantTranslationText = translation;
      if (training.id === state.selectedTrainingId && !els.assistantTranslation.hidden) {
        els.assistantTranslation.textContent = translation;
      }
      return translation;
    })
    .catch((error) => {
      if (training.assistantTranslationSource === value) {
        training.assistantTranslationFailed = true;
      }
      throw error;
    })
    .finally(() => {
      if (training.assistantTranslationPending === pending) {
        training.assistantTranslationPending = null;
        syncControls();
      }
    });
  training.assistantTranslationPending = pending;
  syncControls();
  return pending;
}

function updateAssistantTranslationButton(modelBusy = isModelBusy()) {
  const training = getSelectedTraining();
  const source = els.assistantTranscript.textContent.trim();
  if (!training || !hasAssistantText(source)) {
    els.translateAssistantButton.disabled = true;
    els.translateAssistantButton.setAttribute("aria-busy", "false");
    els.translateAssistantButton.textContent = COPY.buttons.showTranslation;
    return;
  }
  const hasPending = training.assistantTranslationSource === source && training.assistantTranslationPending;
  if (hasPending) {
    els.translateAssistantButton.disabled = true;
    els.translateAssistantButton.setAttribute("aria-busy", "true");
    els.translateAssistantButton.textContent = "Перевожу";
    return;
  }
  const hasTranslation =
    training.assistantTranslationSource === source && training.assistantTranslationText;
  const hasFailed = training.assistantTranslationSource === source && training.assistantTranslationFailed;
  els.translateAssistantButton.disabled = modelBusy || !(hasTranslation || hasFailed);
  els.translateAssistantButton.setAttribute("aria-busy", "false");
  els.translateAssistantButton.textContent = els.assistantTranslation.hidden
    ? COPY.buttons.showTranslation
    : COPY.buttons.hideTranslation;
}

async function toggleCurrentActionHint() {
  const training = getSelectedTraining();
  if (!training) return;
  syncCurrentActionHintSource(training);
  if (training.currentActionHintOpen) {
    training.currentActionHintOpen = false;
    renderCurrentActionHint(training);
    return;
  }

  if (!training.currentActionHintData) {
    try {
      await loadCurrentActionHint(training);
    } catch (error) {
      addFeedback("Подсказка", error.message, "error", "", training);
    }
  }

  if (training.currentActionHintData) {
    training.currentActionHintOpen = true;
  }
  renderCurrentActionHint(training);
}

function renderCurrentActionHint(training = getSelectedTraining()) {
  if (!training) {
    els.showCurrentHintButton.disabled = true;
    els.showCurrentHintButton.setAttribute("aria-busy", "false");
    els.showCurrentHintButton.textContent = "Показать пример ответа";
    els.currentStepHint.hidden = true;
    els.currentStepHint.replaceChildren();
    return;
  }

  syncCurrentActionHintSource(training);
  const source = getCurrentActionAssistantText(training);
  const hasSource = hasAssistantText(source);
  const hasPending = Boolean(training.currentActionHintPending);
  const hasHint = Boolean(training.currentActionHintData);
  els.showCurrentHintButton.disabled = !hasSource || hasPending || (isModelBusy() && !hasHint);
  els.showCurrentHintButton.setAttribute("aria-busy", String(hasPending));
  els.showCurrentHintButton.textContent = hasPending
    ? "Готовлю пример"
    : training.currentActionHintOpen
      ? "Скрыть пример ответа"
      : training.currentActionHintFailed && !hasHint
        ? "Повторить пример"
        : "Показать пример ответа";

  if (!training.currentActionHintOpen || !hasHint) {
    els.currentStepHint.hidden = true;
    els.currentStepHint.replaceChildren();
    return;
  }

  const label = document.createElement("strong");
  label.textContent = "Пример";
  const copy = document.createElement("p");
  copy.textContent =
    training.currentActionHintData.replyGreek ||
    training.currentActionHintData.replyRu ||
    "Пример пока не готов.";
  if (training.currentActionHintData.replyGreek) copy.lang = "el";
  els.currentStepHint.replaceChildren(label, copy);
  els.currentStepHint.hidden = false;
}

function syncCurrentActionHintSource(training) {
  if (!training) return;
  const source = buildCurrentActionHintSource(training);
  if (training.currentActionHintSource === source) return;
  resetCurrentActionHint(training);
  training.currentActionHintSource = source;
}

function resetCurrentActionHint(training) {
  if (!training) return;
  training.currentActionHintSource = "";
  training.currentActionHintData = null;
  training.currentActionHintPending = null;
  training.currentActionHintFailed = false;
  training.currentActionHintOpen = false;
}

function buildCurrentActionHintSource(training) {
  return [
    training.scenarioId || state.scenario?.id || "",
    training.planStepIndex,
    getCurrentActionAssistantText(training)
  ].join("\n");
}

function getCurrentActionAssistantText(training) {
  return cleanTranscriptText(training?.assistantTranscriptText || "");
}

function loadCurrentActionHint(training) {
  const assistantText = getCurrentActionAssistantText(training);
  if (!training || !hasAssistantText(assistantText)) return Promise.resolve(null);
  syncCurrentActionHintSource(training);
  if (training.currentActionHintData) return Promise.resolve(training.currentActionHintData);
  if (training.currentActionHintPending) return training.currentActionHintPending;

  training.currentActionHintFailed = false;
  const pending = withModelRequest(() =>
    postJson("/api/assistant-help", {
      scenarioId: training.scenarioId || state.scenario?.id || "",
      assistantText,
      currentStepIndex: training.planStepIndex,
      recentDialogue: buildRecentDialogueContext(training)
    })
  )
    .then((help) => {
      const data = normalizeAssistantHelp(help);
      training.currentActionHintData = data;
      return data;
    })
    .catch((error) => {
      training.currentActionHintFailed = true;
      throw error;
    })
    .finally(() => {
      if (training.currentActionHintPending === pending) {
        training.currentActionHintPending = null;
        renderCurrentActionHint(training);
        syncControls();
      }
    });

  training.currentActionHintPending = pending;
  renderCurrentActionHint(training);
  syncControls();
  return pending;
}

function hasAssistantText(text) {
  return hasTranslatableText(text);
}

function appendAssistantTranscriptDelta(event) {
  const training = getActiveTraining();
  if (!training) return;
  const keys = getRealtimeAudioKeys(event, "assistant-audio-current");
  const bufferKey = keys[0];
  const entry = ensureAssistantJournalEntry(keys);
  if (!entry) return;
  const nextText = `${training.audioTranscriptBuffers.get(bufferKey) || ""}${event.delta || ""}`;
  training.audioTranscriptBuffers.set(bufferKey, nextText);
  updateJournalEntryText(entry.id, nextText);
  setAssistantTranscript(nextText);
}

function finishAssistantTranscript(event) {
  const training = getActiveTraining();
  if (!training) return;
  const keys = getRealtimeAudioKeys(event, "assistant-audio-current");
  const bufferKey = keys[0];
  let entry = ensureAssistantJournalEntry(keys);
  if (!entry) return;
  const transcript = event.transcript || training.audioTranscriptBuffers.get(bufferKey) || "";
  updateJournalEntryText(entry.id, transcript);
  entry = dedupeAssistantJournalEntry(entry);
  setAssistantTranscript(transcript, { prefetch: true });
  if (training.pendingAssistantReplyTranslation) {
    training.assistantTranslationSource = cleanTranscriptText(transcript);
    training.assistantTranslationText = cleanTranscriptText(
      training.pendingAssistantReplyTranslation.russian
    );
    if (training.id === state.selectedTrainingId) {
      els.assistantTranslation.textContent = training.assistantTranslationText;
      els.assistantTranslation.hidden = false;
    }
    training.pendingAssistantReplyTranslation = null;
  }
  validateAssistantWords(
    transcript,
    entry.id,
    training.pendingIntroducedPhrase ? [training.pendingIntroducedPhrase.greek] : []
  );
  entry.assistantWordsValidated = true;
  if (training.pendingIntroducedPhrase) {
    const phrase = training.pendingIntroducedPhrase;
    setJournalNote(entry.id, `Новая фраза: ${phrase.greek} — ${phrase.russian}`, "normal");
    training.pendingIntroducedPhrase = null;
  }
  prefetchJournalTranslation(entry);
  for (const key of keys) {
    training.audioTranscriptBuffers.delete(key);
  }
  if (keys.includes("assistant-audio-current")) {
    training.audioEntries.delete("assistant-audio-current");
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
  const training = getActiveTraining();
  const responseId = response?.id || "";
  return {
    ...(responseId ? training?.responseMeta.get(responseId) || {} : {}),
    ...(response?.metadata || {})
  };
}

function isStaleRealtimeResponse(responseId, metadata = {}) {
  const training = getActiveTraining();
  if (!training) return true;
  if (responseId && training.activeRealtimeResponseId && responseId !== training.activeRealtimeResponseId) {
    return true;
  }
  const requestId = String(metadata.clientRequestId || "").trim();
  if (requestId && !training.realtimeRequestsById.has(requestId)) {
    return true;
  }
  return Boolean(
    requestId &&
      training.activeRealtimeRequest?.id &&
      requestId !== training.activeRealtimeRequest.id
  );
}

function isStaleRealtimeEventResponseId(responseId) {
  const training = getActiveTraining();
  return Boolean(
    responseId && training?.activeRealtimeResponseId && responseId !== training.activeRealtimeResponseId
  );
}

function buildRecentDialogueContext(training = getActiveTraining() || getSelectedTraining(), limit = 8) {
  const lines = [];
  if (!training) return "";
  for (const entry of training.journalEntries.values()) {
    if (entry.role !== "assistant" && entry.role !== "learner") continue;
    const text = cleanTranscriptText(entry.text);
    if (!hasTranslatableText(text)) continue;
    const speaker = entry.role === "assistant" ? "Собеседник" : "Пользователь";
    lines.push(`${speaker}: ${text}`);
  }

  const currentAssistantText = cleanTranscriptText(training.assistantTranscriptText);
  const currentAssistantLine = `Собеседник: ${currentAssistantText}`;
  if (hasTranslatableText(currentAssistantText) && !lines.includes(currentAssistantLine)) {
    const insertIndex = lines.at(-1)?.startsWith("Пользователь: ") ? lines.length - 1 : lines.length;
    lines.splice(insertIndex, 0, currentAssistantLine);
  }

  return lines.slice(-limit).join("\n");
}

function ensureAssistantJournalEntry(keys) {
  const training = getActiveTraining() || getSelectedTraining();
  if (!training) return null;
  const audioKeys = uniqueStrings(Array.isArray(keys) ? keys : [keys]);
  let entryId = audioKeys.map((key) => training.audioEntries.get(key)).find(Boolean);
  let entry = entryId ? training.journalEntries.get(entryId) : null;
  if (!entry) {
    const created = addSpeechEntry("assistant", "");
    if (!created) return null;
    for (const key of audioKeys) {
      training.audioEntries.set(key, created.id);
    }
    return created;
  }
  for (const key of audioKeys) {
    training.audioEntries.set(key, entry.id);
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
    previous.bodyNode.append(previous.noteNode);
  }
  const training = getEntryTraining(entry) || getActiveTraining() || getSelectedTraining();
  if (!training) return previous;
  for (const [key, entryId] of training.audioEntries.entries()) {
    if (entryId === entry.id) training.audioEntries.set(key, previous.id);
  }
  training.journalEntries.delete(entry.id);
  entry.item.remove();
  return previous;
}

function findPreviousAssistantEntryWithoutLearner(entry) {
  const training = getEntryTraining(entry) || getActiveTraining() || getSelectedTraining();
  if (!training) return null;
  const entries = [...training.journalEntries.values()];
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
  const training = getActiveTraining() || getSelectedTraining();
  if (!training) return;
  const meta = training.responseMeta.get(id) || {};
  let entryId = meta.journalEntryId || training.reviewEntries.get(id);
  let entry = training.journalEntries.get(entryId);
  if (!entry) {
    entry = addFeedback("Проверка", "", "normal");
    if (!entry) return;
    training.reviewEntries.set(id, entry.id);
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
      if (isJournalPinnedToBottom()) scrollJournalToBottom();
      return;
    }
  }
  entry.reviewRaw = current + delta;
  updateJournalReview(entry);
  if (isJournalPinnedToBottom()) scrollJournalToBottom();
}

function validateAssistantWords(transcript, entryId = "", extraWords = []) {
  const unknown = getUnknownGreekWords(transcript, {
    allowFixedAssistantWords: true,
    extraWords
  });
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

function addFeedback(title, text, tone = "normal", id = "", training = getJournalTraining()) {
  return createJournalEntry({
    id: id || createJournalId("notice"),
    role: "system",
    title,
    text,
    tone,
    translatable: false,
    training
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

function createJournalEntry({ id, role, title = "", text = "", tone = "normal", translatable = false, training = getJournalTraining() }) {
  if (!training) return null;
  const entryId = id || createJournalId(role);
  const speakerName = title || getJournalSpeaker(role);

  const item = document.createElement("article");
  item.className = [
    "chat-message",
    `chat-message--${role}`,
    tone !== "normal" ? `chat-message--${tone}` : ""
  ]
    .filter(Boolean)
    .join(" ");
  item.dataset.entryId = entryId;

  const entry = {
    id: entryId,
    trainingId: training.id,
    role,
    title: speakerName,
    tone,
    item,
    bodyNode: null,
    planStepIndex: training.planStepIndex,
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
    reviewSummary: null,
    reviewText: null,
    reviewCollapsed: false,
    reviewUserToggled: false,
    reviewStatus: "idle",
    structuredReview: null,
    reviewError: "",
    noteNode: null,
    assistantWordsValidated: false
  };

  entry.textNode.className = role === "system" ? "chat-text" : "chat-text greek-text";
  if (role !== "system") entry.textNode.lang = "el";
  entry.translationNode.className = "chat-translation";
  entry.translationNode.hidden = true;

  const meta = document.createElement("div");
  meta.className = "chat-meta";
  const speaker = document.createElement("strong");
  speaker.className = "chat-speaker";
  speaker.textContent = speakerName;
  const time = document.createElement("span");
  time.className = "chat-time";
  time.textContent = formatJournalTime(new Date());
  meta.append(speaker, time);

  if (role === "system") {
    const card = document.createElement("div");
    card.className = "chat-system-card";
    card.append(meta, entry.textNode, entry.translationNode);
    entry.bodyNode = card;
    item.append(card);
  } else {
    const body = document.createElement("div");
    body.className = "chat-body";
    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.append(entry.textNode, entry.translationNode);
    entry.bodyNode = bubble;
    body.append(meta, bubble);

    if (translatable) {
      const actions = document.createElement("div");
      actions.className = "chat-actions";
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
      body.append(actions);
    }

    if (role === "assistant") {
      const avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = (speakerName.trim()[0] || "Σ").toLocaleUpperCase("el-GR");
      item.append(avatar, body);
    } else {
      item.append(body);
    }
  }

  training.journalEntries.set(entryId, entry);
  updateJournalEntryText(entryId, text);
  if (training.id === state.selectedTrainingId) {
    renderJournalEntries(training);
  }
  pruneJournalEntries(training);
  renderTrainingList();
  renderTrainingRecap(training);
  return entry;
}

function renderJournalEntries(training = getSelectedTraining(), { forceScroll = false } = {}) {
  if (!training) {
    els.journalSubtitle.textContent = "Соберите урок, чтобы начать диалог.";
    els.trainingJournalList.replaceChildren();
    state.renderedJournalTrainingId = "";
    return;
  }

  const plan = state.scenario?.scenario?.conversationPlan || [];
  const currentStepIndex = getCurrentJournalStepIndex(training, plan);
  els.journalSubtitle.textContent = formatJournalSubtitle(training, plan, currentStepIndex);

  const shouldStick =
    forceScroll ||
    state.renderedJournalTrainingId !== training.id ||
    isJournalPinnedToBottom();

  const allEntries = [...training.journalEntries.values()];
  const visibleEntries = allEntries.filter(isJournalEntryVisible);
  const nodes = [];
  let lastStepIndex = -1;
  for (const entry of visibleEntries) {
    const stepIndex = getEntryStepIndex(entry, plan);
    if (!isFreeDialogue() && plan.length && stepIndex !== lastStepIndex) {
      nodes.push(createChatStepDivider(stepIndex, plan, training, currentStepIndex));
      lastStepIndex = stepIndex;
    }
    nodes.push(entry.item);
  }

  if (!visibleEntries.length) {
    nodes.push(createJournalEmptyState(getJournalEmptyText()));
  }
  if (state.journalFilter === "dialog") {
    if (shouldShowAwaitingAnswer(training)) {
      nodes.push(createAwaitingAnswerEntry());
    }
    const technicalBlock = createTechnicalEventsBlock(allEntries.filter(isTechnicalJournalEntry));
    if (technicalBlock) nodes.push(technicalBlock);
  }

  els.trainingJournalList.replaceChildren(...nodes);
  state.renderedJournalTrainingId = training.id;
  if (shouldStick) scrollJournalToBottom(training);
}

function isJournalPinnedToBottom() {
  const list = els.trainingJournalList;
  return list.scrollHeight - list.scrollTop - list.clientHeight < 120;
}

function getJournalEmptyText() {
  if (state.journalFilter === "errors") return "Замечаний пока нет.";
  if (state.journalFilter === "events") return "Событий пока нет.";
  return "Реплики появятся после запуска урока.";
}

function isJournalEntryVisible(entry) {
  if (!entry) return false;
  if (state.journalFilter === "events") return entry.role === "system";
  if (state.journalFilter === "errors") {
    return (
      entry.tone === "warning" ||
      entry.tone === "error" ||
      entry.noteTone === "warning" ||
      entryHasReviewIssues(entry)
    );
  }
  if (entry.role !== "system") return true;
  return isLearningSystemEntry(entry);
}

function isLearningSystemEntry(entry) {
  if (!entry) return false;
  if (entry.reviewRaw) return true;
  if (entry.tone === "error") return true;
  return ["Проверка", "Речь не распознана", "Урок завершён"].includes(entry.title);
}

function entryHasReviewIssues(entry) {
  if (entry?.structuredReview) {
    return ["needs_work", "unrecognized"].includes(entry.structuredReview.languageVerdict);
  }
  return reviewHasCorrections(normalizeReviewText(entry?.reviewRaw));
}

function isTechnicalJournalEntry(entry) {
  return Boolean(entry?.role === "system" && !isLearningSystemEntry(entry));
}

function getCurrentJournalStepIndex(training, plan = []) {
  const total = Array.isArray(plan) ? plan.length : 0;
  if (!total) return 0;
  return Math.min(total - 1, Math.max(0, training?.planStepIndex || 0));
}

function getEntryStepIndex(entry, plan = []) {
  const total = Array.isArray(plan) ? plan.length : 0;
  const fallbackMax = total ? total - 1 : Number.MAX_SAFE_INTEGER;
  return Math.min(
    fallbackMax,
    Math.max(0, Number.isInteger(entry?.planStepIndex) ? entry.planStepIndex : 0)
  );
}

function formatJournalSubtitle(training, plan, currentStepIndex) {
  if (isFreeDialogue()) return "Свободный разговор · разбор после каждой реплики";
  const total = plan.length || Math.max(currentStepIndex + 1, 1);
  const step = plan[currentStepIndex];
  const label = `Шаг ${Math.min(currentStepIndex + 1, total)} из ${total}`;
  return step?.learnerTask ? `${label} · ${step.learnerTask}` : label;
}

function createChatStepDivider(stepIndex, plan, training, currentStepIndex) {
  const item = document.createElement("div");
  item.className = "chat-step-divider";
  if (stepIndex === currentStepIndex) item.classList.add("chat-step-divider--current");
  const label = document.createElement("span");
  label.className = "chat-step-divider-label";
  label.textContent = formatStepTitle(stepIndex, plan);
  item.append(label);
  if (training?.planStepStatuses?.[stepIndex] === "completed") {
    const status = document.createElement("span");
    status.className = "chat-step-divider-status";
    status.textContent = "Готово";
    item.append(status);
  }
  return item;
}

function createTechnicalEventsBlock(entries) {
  if (!entries.length) return null;
  const details = document.createElement("details");
  details.className = "chat-tech";
  const summary = document.createElement("summary");
  summary.textContent = `Технические события · ${entries.length}`;
  const body = document.createElement("div");
  body.className = "chat-tech-list";
  body.append(...entries.map((entry) => entry.item));
  details.append(summary, body);
  return details;
}

function formatStepTitle(stepIndex, plan = []) {
  const total = plan.length || Math.max(stepIndex + 1, 1);
  const step = plan[stepIndex];
  return `Шаг ${Math.min(stepIndex + 1, total)} из ${total}${step?.learnerTask ? ` · ${step.learnerTask}` : ""}`;
}

function createJournalEmptyState(text) {
  const empty = document.createElement("p");
  empty.className = "chat-empty";
  empty.textContent = text;
  return empty;
}

function shouldShowAwaitingAnswer(training) {
  return Boolean(
    training &&
      !training.scenarioFinished &&
      (training.status === "running" || training.status === "starting") &&
      !training.finalReplyRequested &&
      !training.realtimeResponseInFlight
  );
}

function createAwaitingAnswerEntry() {
  const item = document.createElement("div");
  item.className = "chat-awaiting";
  const dots = document.createElement("span");
  dots.className = "chat-awaiting-dots";
  dots.setAttribute("aria-hidden", "true");
  for (let index = 0; index < 3; index += 1) {
    dots.append(document.createElement("i"));
  }
  const text = document.createElement("span");
  text.textContent = "Ваш ход — ответьте вслух.";
  item.append(dots, text);
  return item;
}

function pruneJournalEntries(training = getSelectedTraining(), limit = JOURNAL_ENTRY_LIMIT) {
  if (!training) return;
  while (training.journalEntries.size > limit) {
    const oldestEntryId = training.journalEntries.keys().next().value;
    removeJournalEntry(oldestEntryId, training);
  }
}

function removeJournalEntry(entryId, training = getSelectedTraining()) {
  const entry = training?.journalEntries.get(entryId);
  if (!entry) return;
  training.journalEntries.delete(entryId);
  entry.item.remove();
  for (const [key, value] of training.audioEntries.entries()) {
    if (value === entryId) training.audioEntries.delete(key);
  }
  for (const [key, value] of training.reviewEntries.entries()) {
    if (value === entryId) training.reviewEntries.delete(key);
  }
  if (training.id === state.selectedTrainingId) {
    renderJournalEntries(training);
  }
}

function updateJournalEntryText(entryId, text) {
  const { training, entry } = findJournalEntry(entryId);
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

  // Streaming transcripts grow the bubble: keep the view pinned to the bottom.
  if (training?.id === state.selectedTrainingId && isJournalPinnedToBottom()) {
    scrollJournalToBottom(training);
  }

  syncControls();
}

async function toggleJournalTranslation(entryId) {
  const { entry } = findJournalEntry(entryId, getSelectedTraining());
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
    addFeedback("Перевод", error.message, "error", "", getEntryTraining(entry));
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
  const training = getEntryTraining(entry) || getSelectedTraining() || getActiveTraining();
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
  const pending = getTranslation(value, training)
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
  const { entry } = findJournalEntry(entryId, getSelectedTraining());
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
    addFeedback("Подсказка", error.message, "error", "", getEntryTraining(entry));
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
  const training = getEntryTraining(entry) || getSelectedTraining() || getActiveTraining();
  const value = cleanTranscriptText(source);
  if (!training || !hasTranslatableText(value)) return Promise.resolve(null);
  if (entry.helpSource === value && entry.helpData) {
    return Promise.resolve(entry.helpData);
  }
  if (entry.helpSource === value && entry.helpPending) {
    return entry.helpPending;
  }

  const cacheKey = buildAssistantHelpCacheKey(value, entry.planStepIndex);
  const cached = getLimitedMapEntry(training.assistantHelpCache, cacheKey);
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
      scenarioId: training.scenarioId || state.scenario?.id || "",
      assistantText: value,
      currentStepIndex: entry.planStepIndex,
      recentDialogue: buildRecentDialogueContext(training)
    })
  )
    .then((help) => {
      const data = normalizeAssistantHelp(help);
      setLimitedMapEntry(training.assistantHelpCache, cacheKey, { data });
      if (entry.helpSource === value) {
        entry.helpData = data;
      }
      return data;
    })
    .catch((error) => {
      training.assistantHelpCache.delete(cacheKey);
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
  setLimitedMapEntry(training.assistantHelpCache, cacheKey, { promise: pending });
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
  entry.item.scrollIntoView({ block: "nearest" });
}

function ensureJournalHelpNode(entry) {
  if (entry.helpNode) return;
  entry.helpNode = document.createElement("div");
  entry.helpNode.className = "chat-help";
  entry.helpNode.hidden = true;
  entry.bodyNode.insertBefore(entry.helpNode, entry.translationNode);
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
  const training = getActiveTraining() || getSelectedTraining();
  return [training?.scenarioId || state.scenario?.id || "", stepIndex, cleanTranscriptText(text)].join("\n");
}

function setStructuredReviewPending(entryId) {
  const { training, entry } = findJournalEntry(entryId);
  if (!entry) return;
  ensureJournalReview(entry);
  entry.reviewStatus = "pending";
  entry.structuredReview = null;
  entry.reviewError = "";
  entry.reviewSummary.textContent = "Проверяю речь и смысл ответа…";
  entry.reviewText.textContent = "";
  entry.reviewButton.textContent = "Разбор преподавателя · готовится";
  entry.reviewButton.disabled = true;
  renderLatestTurnReview(training);
}

function applyStructuredTurnReview(entryId, review = {}) {
  const { training, entry } = findJournalEntry(entryId);
  if (!entry) return;
  entry.reviewStatus = "ready";
  entry.structuredReview = normalizeStructuredReview(review);
  entry.reviewError = "";
  entry.reviewRaw = formatStructuredReviewText(entry.structuredReview);
  ensureJournalReview(entry);
  entry.reviewButton.disabled = false;
  updateJournalReview(entry);
  renderLatestTurnReview(training);
}

function setStructuredReviewFailed(entryId, message) {
  const { training, entry } = findJournalEntry(entryId);
  if (!entry) return;
  ensureJournalReview(entry);
  entry.reviewStatus = "failed";
  entry.reviewError = cleanTranscriptText(message) || "Не удалось проверить реплику.";
  entry.reviewSummary.textContent = entry.reviewError;
  entry.reviewText.textContent = "Разбор можно получить после следующей реплики или повторного запуска урока.";
  entry.reviewButton.disabled = false;
  setJournalReviewCollapsed(entry, false);
  renderLatestTurnReview(training);
}

function normalizeStructuredReview(review = {}) {
  return {
    languageVerdict: cleanTranscriptText(review.languageVerdict) || "unrecognized",
    taskVerdict: cleanTranscriptText(review.taskVerdict) || "not_applicable",
    whatWorkedRu: cleanTranscriptText(review.whatWorkedRu),
    correctionRu: cleanTranscriptText(review.correctionRu),
    betterGreek: cleanTranscriptText(review.betterGreek),
    explanationRu: cleanTranscriptText(review.explanationRu),
    missingCriteriaRu: uniqueStrings(review.missingCriteriaRu).map(cleanTranscriptText).filter(Boolean)
  };
}

function formatStructuredReviewText(review) {
  return [
    review.whatWorkedRu ? `Что получилось\n${review.whatWorkedRu}` : "",
    review.correctionRu ? `Что исправить\n${review.correctionRu}` : "",
    review.betterGreek ? `Как лучше сказать\n${review.betterGreek}` : "",
    review.explanationRu ? `Почему так\n${review.explanationRu}` : "",
    review.missingCriteriaRu.length
      ? `Для задачи\n${review.missingCriteriaRu.join("; ")}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");
}

function renderLatestTurnReview(training = getSelectedTraining()) {
  if (!els.latestTurnReview) return;
  const entry = training?.journalEntries.get(training.latestTurnEntryId);
  if (!entry || entry.role !== "learner" || entry.reviewStatus === "idle") {
    els.latestTurnReview.hidden = true;
    els.latestTurnReview.replaceChildren();
    return;
  }
  const heading = document.createElement("strong");
  heading.textContent = "Разбор преподавателя";
  if (entry.reviewStatus === "pending") {
    const pending = document.createElement("p");
    pending.textContent = "Проверяю речь и смысл ответа…";
    els.latestTurnReview.replaceChildren(heading, pending);
    els.latestTurnReview.dataset.status = "pending";
    els.latestTurnReview.hidden = false;
    return;
  }
  if (entry.reviewStatus === "failed") {
    const failed = document.createElement("p");
    failed.textContent = entry.reviewError || "Не удалось проверить реплику.";
    els.latestTurnReview.replaceChildren(heading, failed);
    els.latestTurnReview.dataset.status = "failed";
    els.latestTurnReview.hidden = false;
    return;
  }
  const review = entry.structuredReview;
  const badges = document.createElement("div");
  badges.className = "latest-review-badges";
  badges.append(
    createReviewBadge("Язык", formatLanguageVerdict(review.languageVerdict)),
    createReviewBadge("Задача", formatTaskVerdict(review.taskVerdict))
  );
  const summary = document.createElement("p");
  const taskRemainder =
    review.taskVerdict === "partial" && review.missingCriteriaRu.length
      ? ` Для учебной цели осталось: ${review.missingCriteriaRu.join("; ")}.`
      : "";
  summary.textContent =
    review.correctionRu ||
    `${review.whatWorkedRu || "Ответ понятен."}${taskRemainder}`;
  const details = document.createElement("details");
  const disclosure = document.createElement("summary");
  disclosure.textContent = "Полный разбор";
  const copy = document.createElement("p");
  copy.textContent = formatStructuredReviewText(review);
  details.append(disclosure, copy);
  els.latestTurnReview.replaceChildren(heading, badges, summary, details);
  els.latestTurnReview.dataset.status = "ready";
  els.latestTurnReview.hidden = false;
}

function createReviewBadge(label, value) {
  const badge = document.createElement("span");
  badge.textContent = `${label}: ${value}`;
  return badge;
}

function formatLanguageVerdict(value) {
  if (value === "natural") return "естественно";
  if (value === "understandable") return "понятно";
  if (value === "needs_work") return "поправить";
  return "не распознано";
}

function formatTaskVerdict(value) {
  if (value === "complete") return "выполнена";
  if (value === "partial") return "частично";
  return "свободный ход";
}

function ensureJournalReview(entry) {
  if (entry.reviewNode) return;
  const review = document.createElement("div");
  review.className = "chat-review";
  const title = document.createElement("button");
  title.type = "button";
  title.className = "chat-review-toggle";
  title.textContent = "Разбор преподавателя";
  title.setAttribute("aria-expanded", "false");
  title.addEventListener("click", () => {
    entry.reviewUserToggled = true;
    setJournalReviewCollapsed(entry, !entry.reviewCollapsed);
  });
  const summary = document.createElement("p");
  summary.className = "chat-review-summary";
  const text = document.createElement("p");
  review.append(title, summary, text);
  entry.reviewNode = review;
  entry.reviewButton = title;
  entry.reviewSummary = summary;
  entry.reviewText = text;
  entry.reviewCollapsed = true;
  text.hidden = true;
  entry.bodyNode.append(review);
}

function updateJournalReview(entry) {
  if (!entry.reviewText) return;
  const text = normalizeReviewText(entry.reviewRaw);
  const hasIssues = entry.structuredReview
    ? entry.structuredReview.languageVerdict === "needs_work" ||
      entry.structuredReview.languageVerdict === "unrecognized"
    : reviewHasCorrections(text);
  entry.reviewText.textContent = text;
  entry.reviewSummary.textContent = summarizeReviewText(text, hasIssues);
  entry.reviewNode.classList.toggle("chat-review--ok", !hasIssues);
  entry.reviewNode.classList.toggle("chat-review--issues", hasIssues);
  if (!entry.reviewUserToggled) {
    setJournalReviewCollapsed(entry, true);
  }
  renderTrainingRecap(getEntryTraining(entry));
}

function setJournalReviewCollapsed(entry, collapsed) {
  if (!entry.reviewText || !entry.reviewButton) return;
  entry.reviewCollapsed = Boolean(collapsed);
  entry.reviewText.hidden = entry.reviewCollapsed;
  if (entry.reviewSummary) entry.reviewSummary.hidden = !entry.reviewCollapsed;
  entry.reviewButton.setAttribute("aria-expanded", String(!entry.reviewCollapsed));
  entry.reviewButton.textContent = entry.reviewCollapsed
    ? "Разбор преподавателя · развернуть"
    : "Разбор преподавателя · скрыть";
}

function summarizeReviewText(text, hasIssues) {
  const better = extractReviewSection(text, "Как лучше сказать");
  const fix = extractReviewSection(text, "Что исправить");
  const success = extractReviewSection(text, "Что получилось");
  if (hasIssues) {
    const lead = fix || success || "Ответ нужно поправить.";
    return better ? `${lead} Лучше сказать: ${better}` : lead;
  }
  return success || "Ответ принят.";
}

function extractReviewSection(text, heading) {
  const lines = String(text || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const index = lines.findIndex((line) => line.toLocaleLowerCase("ru-RU") === heading.toLocaleLowerCase("ru-RU"));
  if (index < 0) return "";
  const next = lines[index + 1] || "";
  if (/^(Что получилось|Что исправить|Как лучше сказать|Почему так)$/iu.test(next)) return "";
  return next;
}

function setJournalNote(entryId, text, tone = "normal") {
  const { training, entry } = findJournalEntry(entryId);
  if (!entry) {
    addFeedback("Заметка", text, tone, "", training || getJournalTraining());
    return;
  }
  if (!entry.noteNode) {
    entry.noteNode = document.createElement("p");
    entry.bodyNode.append(entry.noteNode);
  }
  entry.noteNode.className = `chat-note ${tone === "warning" ? "chat-note--warning" : ""}`.trim();
  entry.noteNode.textContent = text;
  entry.noteTone = tone;
}

function getJournalSpeaker(role) {
  if (role === "assistant") return state.scenario?.scenario?.characterName || "Собеседник";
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
  const closeMatches = unknownWords
    .map((word) => ({ word, suggestion: findLikelyKnownGreekWord(word) }))
    .filter((match) => match.suggestion);
  const hasNonGreekLetters = /[A-Za-zА-Яа-яЁё]/u.test(text);
  const hasAnyLetters = /[A-Za-zА-Яа-яЁё\u0370-\u03ff\u1f00-\u1fff]/u.test(text);
  // Новое слово, словоформа или латинская транслитерация — это учебный сигнал,
  // а не автоматически плохое распознавание. Проверку смысла выполняет lesson judge.
  const poorlyRecognized = !hasAnyLetters;
  const classification = poorlyRecognized
    ? "poor_asr"
    : unknownWords.length
      ? "unknown_vocabulary"
      : hasNonGreekLetters
        ? "mixed_script"
        : "clear";

  return {
    poorlyRecognized,
    hasNonGreekLetters,
    classification,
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
  if (recognition.closeMatches.length) {
    return "Фраза плохо распознана. Повторите ответ коротко.";
  }
  return "Фраза плохо распознана. Повторите ответ.";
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
    const details = ["Качество распознавания: фраза распознана достаточно ясно."];
    if (recognition?.classification === "unknown_vocabulary") {
      details.push(
        `В речи есть новые или изменённые формы: ${recognition.unknownWords.join(", ")}. Не считай их ошибкой только из-за отсутствия в словаре.`
      );
    }
    if (recognition?.classification === "mixed_script") {
      details.push("Распознавание содержит транслитерацию или другой алфавит; оцени намерение по смыслу.");
    }
    if (recognition?.closeMatches?.length) {
      details.push(
        `Возможные близкие формы: ${recognition.closeMatches
          .map((match) => `${match.word} → ${match.suggestion}`)
          .join(", ")}.`
      );
    }
    return details.join("\n");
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
  return [...new Set((Array.isArray(values) ? values : []).map((value) => String(value || "").trim()).filter(Boolean))];
}

function loadRecentScenarioHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_SCENARIO_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.slice(-RECENT_SCENARIO_LIMIT) : [];
  } catch {
    return [];
  }
}

function rememberScenarioFingerprint(fingerprint) {
  if (!fingerprint || typeof fingerprint !== "object") return;
  const normalized = {
    topicFamily: cleanTranscriptText(fingerprint.topicFamily),
    topicTitle: cleanTranscriptText(fingerprint.topicTitle),
    category: cleanTranscriptText(fingerprint.category),
    focusConcepts: uniqueStrings(fingerprint.focusConcepts)
      .map(cleanTranscriptText)
      .filter(Boolean)
      .slice(0, 8)
  };
  if (!normalized.topicFamily && !normalized.topicTitle) return;
  state.recentScenarios = [...state.recentScenarios, normalized].slice(-RECENT_SCENARIO_LIMIT);
  try {
    localStorage.setItem(RECENT_SCENARIO_STORAGE_KEY, JSON.stringify(state.recentScenarios));
  } catch {
    // История разнообразия необязательна: приватный режим не должен ломать урок.
  }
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

function scrollJournalToBottom(training = getSelectedTraining()) {
  if (training && training.id !== state.selectedTrainingId) return;
  requestAnimationFrame(() => {
    els.trainingJournalList.scrollTo({
      top: els.trainingJournalList.scrollHeight,
      behavior: "auto",
    });
  });
}

async function addWordsFromImport() {
  const readiness = getReadinessState();
  if (state.importingWords || state.loadingDictionary || isModelBusy() || !readiness.canUseOpenAi) {
    if (!readiness.canUseOpenAi) addFeedback("Активный словарь", readiness.blockReason, "warning");
    return;
  }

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
  const training = getActiveTraining() || getSelectedTraining();
  const scenario = state.scenario?.scenario;
  if (!training || !scenario || !Array.isArray(addedWords) || !addedWords.length) return;
  const targetKeys = new Set((scenario.targetWords || []).map((word) => normalizeGreekWord(word)));
  const pendingKeys = new Set(training.pendingScenarioWords.map((word) => normalizeGreekWord(word)));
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
  training.pendingScenarioWords = training.pendingScenarioWords.filter(
    (word) =>
      !accepted.some((acceptedWord) => normalizeGreekWord(acceptedWord) === normalizeGreekWord(word))
  );
  scenario.allowedNewWords = uniqueStrings([...(scenario.allowedNewWords || []), ...accepted]);
  renderScenarioTargetWords(scenario.targetWords);
  renderCurrentStepStatus(scenario.conversationPlan, training);
}

function renderScenarioTargetWords(words = []) {
  const chips = words.map((word) => {
    const chip = document.createElement("span");
    chip.textContent = word;
    chip.lang = "el";
    return chip;
  });
  if (!chips.length) {
    const empty = document.createElement("span");
    empty.className = "empty-state";
    empty.textContent = "Список появится после подготовки урока.";
    chips.push(empty);
  }
  els.targetWordsList.replaceChildren(...chips);
  renderContextStepStatus(state.scenario?.scenario?.conversationPlan || [], getSelectedTraining());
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
    [
      ...(options.allowFixedAssistantWords ? FIXED_ASSISTANT_WORDS : []),
      ...uniqueStrings(options.extraWords)
    ]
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

function getTranslation(source, training = getSelectedTraining() || getActiveTraining()) {
  const text = cleanTranscriptText(source);
  if (!hasTranslatableText(text)) return Promise.resolve("");
  if (!training) {
    return postJson("/api/translate", { text }).then((result) => result.translation || "");
  }

  const cached = getLimitedMapEntry(training.translationCache, text);
  if (cached && Object.prototype.hasOwnProperty.call(cached, "text")) {
    return Promise.resolve(cached.text);
  }
  if (cached?.promise) return cached.promise;

  const promise = postJson("/api/translate", { text })
    .then((result) => {
      const translation = result.translation || "";
      setLimitedMapEntry(training.translationCache, text, { text: translation });
      return translation;
    })
    .catch((error) => {
      training.translationCache.delete(text);
      throw error;
    });
  setLimitedMapEntry(training.translationCache, text, { promise });
  return promise;
}

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || response.statusText);
  }
  return data;
}
