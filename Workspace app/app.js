const currentUserKey = "studydesk-current-user";
const currentWorkspaceKey = "workspace-by-js-current-workspace";
const workspaceIndexKey = "workspace-by-js-workspace-index";
const workspacePrefix = "studydesk-workspace-v2";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

let currentEmail = safeStorageGet(currentUserKey) || "";
let currentWorkspaceId = safeStorageGet(currentWorkspaceKey) || "";
let state = null;

const authScreen = $("#authScreen");
const appShell = $("#appShell");

const views = {
  dashboard: $("#dashboard"),
  schedule: $("#schedule"),
  tasks: $("#tasks"),
  classes: $("#classes"),
  study: $("#study"),
  todos: $("#todos"),
  goals: $("#goals"),
  habits: $("#habits"),
  notes: $("#notes"),
  calendar: $("#calendar"),
  workspaces: $("#workspaces"),
  integrations: $("#integrations"),
  profile: $("#profile"),
  feedback: $("#feedback"),
  ai: $("#ai")
};

const taskTemplate = $("#taskTemplate");
const allTasks = $("#allTasks");
const priorityList = $("#priorityList");
const dailyPlan = $("#dailyPlan");
const notesList = $("#notesList");
const calendarList = $("#calendarList");
const scheduleList = $("#scheduleList");
const todayScheduleList = $("#todayScheduleList");
const todoList = $("#todoList");
const goalList = $("#goalList");
const habitList = $("#habitList");
const dashboardWellnessList = $("#dashboardWellnessList");
const studyList = $("#studyList");
const dashboardStudyList = $("#dashboardStudyList");
const feedbackList = $("#feedbackList");
const dashboardFeedbackList = $("#dashboardFeedbackList");
const workspaceList = $("#workspaceList");
const workspaceMembers = $("#workspaceMembers");
const blackbaudImportLog = $("#blackbaudImportLog");
const homeAgentOutput = $("#homeAgentOutput");
const classList = $("#classList");
const classNoteSelect = $("#classNoteSelect");
const classNotesList = $("#classNotesList");

setText("#todayLabel", new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric"
}).format(new Date()));

initLandingCanvas();

on("#authForm", "submit", (event) => {
  event.preventDefault();
  clearAuthError();
  const email = getValue("#authEmail").trim().toLowerCase();
  if (!email) {
    showAuthError("Enter an email to open your workspace.");
    return;
  }

  try {
    currentEmail = email;
    safeStorageSet(currentUserKey, currentEmail);
    currentWorkspaceId = getInitialWorkspaceId(currentEmail);
    safeStorageSet(currentWorkspaceKey, currentWorkspaceId);
    state = loadWorkspace(currentWorkspaceId, currentEmail);

    state.profile.name = getValue("#authName").trim() || state.profile.name || "Student";
    state.profile.grade = getValue("#authGrade") || state.profile.grade;
    state.profile.school = getValue("#authSchool").trim() || state.profile.school;
    upsertMember(currentEmail, state.profile.name);
    saveAndRender();
    showApp();
  } catch (error) {
    showAuthError(`Could not open the app. ${toErrorMessage(error)}`);
  }
});

on("#signOutBtn", "click", () => {
  safeStorageRemove(currentUserKey);
  safeStorageRemove(currentWorkspaceKey);
  currentEmail = "";
  currentWorkspaceId = "";
  state = null;
  appShell?.classList.add("hidden");
  authScreen?.classList.remove("hidden");
});

$$(".nav-tab").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.view));
});

on("#taskForm", "submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  state.tasks.push({
    id: makeId(),
    title: form.title.value.trim(),
    type: document.querySelector("#taskType").value,
    className: form.className.value.trim() || "School",
    due: form.due.value,
    effort: Number(form.effort.value),
    done: false
  });

  saveAndRender();
  form.reset();
  document.querySelector("#taskEffort").value = "30";
  document.querySelector("#taskType").value = "Homework";
});

on("#noteForm", "submit", (event) => {
  event.preventDefault();
  state.notes.unshift({
    id: makeId(),
    title: document.querySelector("#noteTitle").value.trim(),
    body: document.querySelector("#noteBody").value.trim(),
    createdAt: new Date().toISOString()
  });
  saveAndRender();
  event.currentTarget.reset();
});

on("#classForm", "submit", (event) => {
  event.preventDefault();
  state.classes.push({
    id: makeId(),
    name: document.querySelector("#classNameInput").value.trim(),
    teacher: document.querySelector("#classTeacherInput").value.trim(),
    room: document.querySelector("#classRoomInput").value.trim(),
    notes: []
  });
  saveAndRender();
  event.currentTarget.reset();
});

on("#classNoteForm", "submit", (event) => {
  event.preventDefault();
  saveClassNote(
    document.querySelector("#classNoteSelect").value,
    document.querySelector("#classNoteTitle").value.trim(),
    document.querySelector("#classNoteBody").value.trim()
  );
  saveAndRender();
  event.currentTarget.reset();
});

on("#classNoteAgentBtn", "click", () => {
  const classId = document.querySelector("#classNoteSelect").value;
  const classItem = state.classes.find((item) => item.id === classId);
  const title = document.querySelector("#classNoteTitle").value.trim() || "Today";
  document.querySelector("#classNoteBody").value = draftClassNotes(classItem?.name || "Class", title);
});

on("#scheduleForm", "submit", (event) => {
  event.preventDefault();
  state.schedule.push({
    id: makeId(),
    title: document.querySelector("#scheduleTitle").value.trim(),
    day: document.querySelector("#scheduleDay").value,
    time: document.querySelector("#scheduleTime").value,
    room: document.querySelector("#scheduleRoom").value.trim()
  });
  saveAndRender();
  event.currentTarget.reset();
});

on("#todoForm", "submit", (event) => {
  event.preventDefault();
  state.todos.push({
    id: makeId(),
    title: document.querySelector("#todoTitle").value.trim(),
    priority: document.querySelector("#todoPriority").value,
    done: false
  });
  saveAndRender();
  event.currentTarget.reset();
  document.querySelector("#todoPriority").value = "Normal";
});

on("#studyForm", "submit", (event) => {
  event.preventDefault();
  state.studySessions.push({
    id: makeId(),
    subject: document.querySelector("#studySubject").value.trim(),
    topic: document.querySelector("#studyTopic").value.trim(),
    method: document.querySelector("#studyMethod").value,
    minutes: Number(document.querySelector("#studyMinutesInput").value),
    done: false
  });
  saveAndRender();
  event.currentTarget.reset();
  document.querySelector("#studyMethod").value = "Flashcards";
  document.querySelector("#studyMinutesInput").value = "25";
});

on("#goalForm", "submit", (event) => {
  event.preventDefault();
  state.goals.push({
    id: makeId(),
    title: document.querySelector("#goalTitle").value.trim(),
    targetDate: document.querySelector("#goalDate").value,
    done: false
  });
  saveAndRender();
  event.currentTarget.reset();
});

on("#habitForm", "submit", (event) => {
  event.preventDefault();
  state.habits.push({
    id: makeId(),
    title: document.querySelector("#habitTitle").value.trim(),
    frequency: document.querySelector("#habitFrequency").value,
    streak: 0,
    checkedToday: false
  });
  saveAndRender();
  event.currentTarget.reset();
  document.querySelector("#habitFrequency").value = "Daily";
});

on("#profileForm", "submit", (event) => {
  event.preventDefault();
  state.profile.name = document.querySelector("#profileName").value.trim() || "Student";
  state.profile.grade = document.querySelector("#profileGrade").value;
  state.profile.school = document.querySelector("#profileSchool").value.trim();
  state.ai.learningStyle = document.querySelector("#learningStyle").value;
  state.ai.goal = document.querySelector("#studentGoal").value.trim();
  state.ai.agentName = document.querySelector("#agentNameInput").value.trim() || "AI Agent";
  saveAndRender();
});

on("#feedbackForm", "submit", (event) => {
  event.preventDefault();
  state.feedback.unshift({
    id: makeId(),
    type: document.querySelector("#feedbackType").value,
    message: document.querySelector("#feedbackMessage").value.trim(),
    mood: document.querySelector("#feedbackMood").value,
    createdAt: new Date().toISOString()
  });
  saveAndRender();
  event.currentTarget.reset();
  document.querySelector("#feedbackType").value = "Idea";
  document.querySelector("#feedbackMood").value = "Helpful";
});

on("#createWorkspaceForm", "submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#newWorkspaceName").value.trim();
  const workspace = createWorkspace(name, currentEmail);
  currentWorkspaceId = workspace.workspace.id;
  safeStorageSet(currentWorkspaceKey, currentWorkspaceId);
  state = workspace;
  saveAndRender();
  switchView("workspaces");
  event.currentTarget.reset();
});

on("#joinWorkspaceForm", "submit", (event) => {
  event.preventDefault();
  const code = document.querySelector("#joinWorkspaceCode").value.trim().toUpperCase();
  const match = getWorkspaceIndex().find((workspace) => workspace.code === code);
  if (!match) return;

  currentWorkspaceId = match.id;
  safeStorageSet(currentWorkspaceKey, currentWorkspaceId);
  state = loadWorkspace(currentWorkspaceId, currentEmail);
  upsertMember(currentEmail, state.profile.name);
  saveAndRender();
  switchView("workspaces");
  event.currentTarget.reset();
});

on("#blackbaudForm", "submit", (event) => {
  event.preventDefault();
  state.integrations.blackbaud = {
    enabled: document.querySelector("#blackbaudEnabled").checked,
    schoolUrl: document.querySelector("#blackbaudUrl").value.trim(),
    email: document.querySelector("#blackbaudEmail").value.trim().toLowerCase(),
    status: document.querySelector("#blackbaudEnabled").checked ? "Beta ready" : "Off",
    lastUpdated: new Date().toISOString()
  };
  saveAndRender();
});

on("#blackbaudImportForm", "submit", (event) => {
  event.preventDefault();
  const imported = importBlackbaudAssignments(document.querySelector("#blackbaudImportText").value);
  state.integrations.blackbaud.lastImport = {
    count: imported,
    createdAt: new Date().toISOString()
  };
  saveAndRender();
  event.currentTarget.reset();
});

on("#calendarConnectForm", "submit", (event) => {
  event.preventDefault();
  const googleEmail = document.querySelector("#googleEmail").value.trim().toLowerCase() || currentEmail;
  state.calendar.connected = true;
  state.calendar.googleEmail = googleEmail;
  saveAndRender();
});

on("#eventForm", "submit", (event) => {
  event.preventDefault();
  state.calendar.events.push({
    id: makeId(),
    title: document.querySelector("#eventTitle").value.trim(),
    date: document.querySelector("#eventDate").value,
    source: "Student"
  });
  saveAndRender();
  event.currentTarget.reset();
});

on("#syncAssignmentsBtn", "click", () => {
  const existingTaskIds = new Set(state.calendar.events.map((event) => event.taskId).filter(Boolean));
  state.tasks
    .filter((task) => !existingTaskIds.has(task.id))
    .forEach((task) => {
      state.calendar.events.push({
        id: makeId(),
        taskId: task.id,
        title: `${task.className}: ${task.title}`,
        date: task.due,
        source: "Assignment"
      });
    });
  saveAndRender();
});

on("#exportCalendarBtn", "click", () => {
  downloadCalendarFile();
});

on("#sortTasksBtn", "click", () => {
  state.tasks = sortedTasks(state.tasks);
  saveAndRender();
});

on("#buildDayBtn", "click", () => {
  state.plan = buildDailyPlan();
  saveAndRender();
  switchView("dashboard");
});

on("#clearPlanBtn", "click", () => {
  state.plan = [];
  saveAndRender();
});

on("#homeBuildPlanBtn", "click", () => {
  state.plan = buildDailyPlan();
  homeAgentOutput.textContent = makeCoachPlan("Build my best plan for today.");
  saveAndRender();
});

on("#homeOpenStudyBtn", "click", () => {
  switchView("study");
});

on("#homeAgentForm", "submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#homeAgentInput").value.trim();
  homeAgentOutput.textContent = handleAgentRequest(input || "What should I do next?");
  event.currentTarget.reset();
});

on("#coachPlanBtn", "click", () => {
  const input = document.querySelector("#coachInput").value.trim();
  document.querySelector("#coachOutput").textContent = handleAgentRequest(input || "What should I do next?");
});

on("#coachBreakdownBtn", "click", () => {
  const input = document.querySelector("#coachInput").value.trim();
  document.querySelector("#coachOutput").textContent = breakdownAssignment(input);
});

if (currentEmail) {
  try {
    currentWorkspaceId = getInitialWorkspaceId(currentEmail);
    safeStorageSet(currentWorkspaceKey, currentWorkspaceId);
    state = loadWorkspace(currentWorkspaceId, currentEmail);
    showApp();
  } catch (error) {
    showAuthError(`We could not reopen your saved workspace. You can sign in again. Details: ${toErrorMessage(error)}`);
    safeStorageRemove(currentWorkspaceKey);
    authScreen?.classList.remove("hidden");
  }
} else {
  authScreen?.classList.remove("hidden");
}

function on(selector, eventName, handler) {
  const element = $(selector);
  if (!element) {
    console.warn(`Missing element for listener: ${selector}`);
    return;
  }
  element.addEventListener(eventName, (...args) => {
    try {
      handler(...args);
    } catch (error) {
      console.error(error);
      showAuthError(`Something went wrong: ${toErrorMessage(error)}`);
    }
  });
}

function setText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value ?? "";
}

function setValue(selector, value) {
  const element = $(selector);
  if (element) element.value = value ?? "";
}

function setChecked(selector, value) {
  const element = $(selector);
  if (element) element.checked = Boolean(value);
}

function getValue(selector, fallback = "") {
  return $(selector)?.value ?? fallback;
}

function showAuthError(message) {
  const errorBox = $("#authError");
  if (!errorBox) {
    console.error(message);
    return;
  }
  errorBox.textContent = message;
  errorBox.classList.add("visible");
}

function clearAuthError() {
  const errorBox = $("#authError");
  if (!errorBox) return;
  errorBox.textContent = "";
  errorBox.classList.remove("visible");
}

function toErrorMessage(error) {
  return error instanceof Error ? error.message : String(error || "Unknown error");
}

function safeStorageGet(key) {
  try {
    return globalThis.localStorage?.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeStorageSet(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Could not save ${key}`, error);
    return false;
  }
}

function safeStorageRemove(key) {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch (error) {
    console.warn(`Could not remove ${key}`, error);
  }
}

function safeJsonParse(value, fallback = null) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function initLandingCanvas() {
  const canvas = $("#landingCanvas");
  if (!canvas) return;
  let context = null;
  try {
    context = canvas.getContext("2d");
  } catch (error) {
    console.warn("Landing canvas unavailable", error);
    canvas.style.display = "none";
    return;
  }
  if (!context) {
    canvas.style.display = "none";
    return;
  }

  const draw = () => {
    try {
      const ratio = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#071426";
      context.fillRect(0, 0, width, height);

      drawGrid(context, width, height);
      drawOrbit(context, width * 0.72, height * 0.34, Math.min(width, height) * 0.22, "#38bdf8");
      drawOrbit(context, width * 0.2, height * 0.72, Math.min(width, height) * 0.18, "#a3e635");
      drawStudyCard(context, width * 0.68, height * 0.18, 220, 130, "#0f2c4a", "#38bdf8", "AI PLAN");
      drawStudyCard(context, width * 0.08, height * 0.58, 230, 138, "#10243a", "#a3e635", "CLASS NOTES");
      drawStudyCard(context, width * 0.74, height * 0.66, 200, 118, "#241742", "#a78bfa", "GROUP WORK");
    } catch (error) {
      console.warn("Landing canvas drawing failed", error);
      canvas.style.display = "none";
    }
  };

  draw();
  window.addEventListener("resize", draw, { passive: true });
}

function drawGrid(context, width, height) {
  context.strokeStyle = "rgba(96, 165, 250, 0.1)";
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
}

function drawOrbit(context, x, y, radius, color) {
  context.strokeStyle = color;
  context.globalAlpha = 0.32;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 1;
}

function drawStudyCard(context, x, y, width, height, fill, accent, label) {
  context.fillStyle = fill;
  context.strokeStyle = "rgba(234, 242, 255, 0.14)";
  context.lineWidth = 1;
  context.beginPath();
  roundedRect(context, x, y, width, height, 8);
  context.fill();
  context.stroke();

  context.fillStyle = accent;
  context.fillRect(x + 18, y + 20, 46, 6);
  context.fillStyle = "rgba(234, 242, 255, 0.82)";
  context.font = "800 13px system-ui";
  context.fillText(label, x + 18, y + 54);

  context.fillStyle = "rgba(159, 177, 201, 0.42)";
  context.fillRect(x + 18, y + 76, width - 56, 5);
  context.fillRect(x + 18, y + 94, width - 92, 5);
}

function roundedRect(context, x, y, width, height, radius) {
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
}

function defaultWorkspace(email, workspaceMeta = {}) {
  const id = workspaceMeta.id || makeId();
  const name = workspaceMeta.name || "My Workspace";
  const code = workspaceMeta.code || makeWorkspaceCode();
  return {
    workspace: {
      id,
      name,
      code,
      members: [
        {
          email,
          name: "Student",
          role: "Owner",
          joinedAt: new Date().toISOString()
        }
      ]
    },
    profile: {
      email,
      name: "Student",
      grade: "",
      school: ""
    },
    ai: {
      agentName: "AI Agent",
      learningStyle: "step-by-step",
      goal: "stay organized and avoid missing schoolwork"
    },
    calendar: {
      connected: false,
      googleEmail: "",
      events: []
    },
    integrations: {
      blackbaud: {
        enabled: false,
        schoolUrl: "",
        email: "",
        status: "Off",
        lastUpdated: ""
      }
    },
    schedule: [
      {
        id: makeId(),
        title: "Example: English",
        day: new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date()),
        time: "09:00",
        room: "Room 101"
      }
    ],
    tasks: [
      {
        id: makeId(),
        title: "Example: Finish English reading",
        type: "Homework",
        className: "English",
        due: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        effort: 30,
        done: false
      }
    ],
    todos: [],
    classes: [],
    studySessions: [],
    goals: [],
    habits: [],
    notes: [],
    feedback: [],
    plan: []
  };
}

function loadWorkspace(workspaceId, email) {
  const meta = workspaceMetaFromIndex(workspaceId);
  const saved = safeJsonParse(safeStorageGet(storageKey(workspaceId)), null);
  return normalizeWorkspace(saved || defaultWorkspace(email, meta), email, meta);
}

function normalizeWorkspace(workspace, email, workspaceMeta = {}) {
  workspace = asObject(workspace);
  const fresh = defaultWorkspace(email, workspaceMeta);
  const normalized = {
    ...fresh,
    ...workspace,
    workspace: { ...fresh.workspace, ...asObject(workspace.workspace, workspaceMeta) },
    profile: { ...fresh.profile, ...asObject(workspace.profile), email },
    ai: { ...fresh.ai, ...asObject(workspace.ai) },
    calendar: { ...fresh.calendar, ...asObject(workspace.calendar), events: asArray(workspace.calendar?.events) },
    integrations: {
      ...fresh.integrations,
      ...asObject(workspace.integrations),
      blackbaud: { ...fresh.integrations.blackbaud, ...asObject(workspace.integrations?.blackbaud) }
    },
    schedule: normalizeSchedule(workspace.schedule || fresh.schedule),
    tasks: normalizeTasks(workspace.tasks || fresh.tasks),
    todos: normalizeTodos(workspace.todos),
    classes: normalizeClasses(workspace.classes),
    studySessions: normalizeStudySessions(workspace.studySessions),
    goals: normalizeGoals(workspace.goals),
    habits: normalizeHabits(workspace.habits),
    notes: normalizeNotes(workspace.notes),
    feedback: normalizeFeedback(workspace.feedback),
    plan: asArray(workspace.plan).map((item) => String(item || "")).filter(Boolean)
  };
  normalized.workspace.id = cleanString(normalized.workspace.id, workspaceMeta.id || makeId());
  normalized.workspace.name = cleanString(normalized.workspace.name, workspaceMeta.name || "My Workspace");
  normalized.workspace.code = cleanString(normalized.workspace.code, workspaceMeta.code || makeWorkspaceCode()).toUpperCase();
  normalized.workspace.members = normalizeMembers(normalized.workspace.members);
  if (!normalized.workspace.members.some((member) => member.email === email)) {
    normalized.workspace.members.push({
      email,
      name: normalized.profile.name || "Student",
      role: normalized.workspace.members.length ? "Member" : "Owner",
      joinedAt: new Date().toISOString()
    });
  }
  return normalized;
}

function asObject(value, fallback = {}) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function cleanString(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : String(fallback || "");
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeDateString(value, fallback = todayString()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) ? String(value) : fallback;
}

function normalizeMembers(members) {
  return asArray(members).map((member) => asObject(member)).filter((member) => member.email).map((member, index) => ({
    email: String(member.email).toLowerCase(),
    name: String(member.name || member.email || "Student"),
    role: String(member.role || (index ? "Member" : "Owner")),
    joinedAt: String(member.joinedAt || new Date().toISOString())
  }));
}

function normalizeTasks(tasks) {
  return asArray(tasks).map((task) => asObject(task)).map((task) => ({
    id: String(task.id || makeId()),
    title: String(task.title || "Untitled homework"),
    type: String(task.type || "Homework"),
    className: String(task.className || "School"),
    due: normalizeDateString(task.due),
    effort: Number(task.effort) || 30,
    done: Boolean(task.done)
  }));
}

function normalizeSchedule(schedule) {
  const days = new Set(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
  return asArray(schedule).map((block) => asObject(block)).map((block) => ({
    id: String(block.id || makeId()),
    title: String(block.title || "Class"),
    day: days.has(block.day) ? block.day : new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date()),
    time: String(block.time || "09:00"),
    room: String(block.room || "")
  }));
}

function normalizeTodos(todos) {
  return asArray(todos).map((todo) => asObject(todo)).map((todo) => ({
    id: String(todo.id || makeId()),
    title: String(todo.title || "Untitled to-do"),
    priority: String(todo.priority || "Normal"),
    done: Boolean(todo.done)
  }));
}

function normalizeClasses(classes) {
  return asArray(classes).map((classItem) => asObject(classItem)).map((classItem) => ({
    id: String(classItem.id || makeId()),
    name: String(classItem.name || "Class"),
    teacher: String(classItem.teacher || ""),
    room: String(classItem.room || ""),
    notes: normalizeClassNotes(classItem.notes)
  }));
}

function normalizeClassNotes(notes) {
  return asArray(notes).map((note) => asObject(note)).map((note) => ({
    id: String(note.id || makeId()),
    title: String(note.title || "Notes"),
    body: String(note.body || ""),
    createdAt: String(note.createdAt || new Date().toISOString()),
    author: String(note.author || "")
  }));
}

function normalizeStudySessions(sessions) {
  return asArray(sessions).map((session) => asObject(session)).map((session) => ({
    id: String(session.id || makeId()),
    subject: String(session.subject || "Study"),
    topic: String(session.topic || "Review"),
    method: String(session.method || "Flashcards"),
    minutes: Number(session.minutes) || 25,
    done: Boolean(session.done)
  }));
}

function normalizeGoals(goals) {
  return asArray(goals).map((goal) => asObject(goal)).map((goal) => ({
    id: String(goal.id || makeId()),
    title: String(goal.title || "Goal"),
    targetDate: normalizeDateString(goal.targetDate),
    done: Boolean(goal.done)
  }));
}

function normalizeHabits(habits) {
  return asArray(habits).map((habit) => asObject(habit)).map((habit) => ({
    id: String(habit.id || makeId()),
    title: String(habit.title || "Habit"),
    frequency: String(habit.frequency || "Daily"),
    streak: Number(habit.streak) || 0,
    checkedToday: Boolean(habit.checkedToday)
  }));
}

function normalizeNotes(notes) {
  return asArray(notes).map((note) => asObject(note)).map((note) => ({
    id: String(note.id || makeId()),
    title: String(note.title || "Note"),
    body: String(note.body || ""),
    createdAt: String(note.createdAt || new Date().toISOString())
  }));
}

function normalizeFeedback(feedbackItems) {
  return asArray(feedbackItems).map((feedback) => asObject(feedback)).map((feedback) => ({
    id: String(feedback.id || makeId()),
    type: String(feedback.type || "Idea"),
    message: String(feedback.message || ""),
    mood: String(feedback.mood || "Helpful"),
    createdAt: String(feedback.createdAt || new Date().toISOString())
  }));
}

function storageKey(workspaceId) {
  return `${workspacePrefix}:workspace:${workspaceId}`;
}

function getInitialWorkspaceId(email) {
  const saved = safeStorageGet(currentWorkspaceKey);
  if (saved && getWorkspaceIndex().some((workspace) => workspace.id === saved)) {
    return saved;
  }
  return ensurePersonalWorkspace(email);
}

function ensurePersonalWorkspace(email) {
  const id = `personal-${email.replace(/[^a-z0-9]/g, "-")}`;
  const index = getWorkspaceIndex();
  let meta = index.find((workspace) => workspace.id === id);
  if (!meta) {
    meta = { id, name: "My Workspace", code: makeWorkspaceCode(), owner: email };
    index.push(meta);
    saveWorkspaceIndex(index);
  }

  if (!safeStorageGet(storageKey(id))) {
    const oldWorkspace = readOldEmailWorkspace(email);
    const workspace = oldWorkspace
      ? normalizeWorkspace(oldWorkspace, email, meta)
      : defaultWorkspace(email, meta);
    safeStorageSet(storageKey(id), JSON.stringify(workspace));
  }

  return id;
}

function readOldEmailWorkspace(email) {
  return safeJsonParse(safeStorageGet(`${workspacePrefix}:${email}`), null);
}

function createWorkspace(name, email) {
  const meta = {
    id: makeId(),
    name: name || "New Workspace",
    code: makeWorkspaceCode(),
    owner: email
  };
  const workspace = defaultWorkspace(email, meta);
  workspace.workspace.members[0].name = state?.profile?.name || "Student";
  updateWorkspaceIndex(meta);
  safeStorageSet(storageKey(meta.id), JSON.stringify(workspace));
  return workspace;
}

function getWorkspaceIndex() {
  return asArray(safeJsonParse(safeStorageGet(workspaceIndexKey), []))
    .map((workspace) => asObject(workspace))
    .filter((workspace) => workspace.id)
    .map((workspace) => ({
      id: String(workspace.id),
      name: String(workspace.name || "Workspace"),
      code: String(workspace.code || makeWorkspaceCode()).toUpperCase(),
      owner: String(workspace.owner || currentEmail || "")
    }));
}

function saveWorkspaceIndex(index) {
  safeStorageSet(workspaceIndexKey, JSON.stringify(asArray(index)));
}

function updateWorkspaceIndex(workspace) {
  const index = getWorkspaceIndex();
  const meta = {
    id: workspace.id,
    name: workspace.name,
    code: workspace.code,
    owner: workspace.members?.[0]?.email || currentEmail
  };
  const existing = index.findIndex((item) => item.id === workspace.id);
  if (existing >= 0) {
    index[existing] = { ...index[existing], ...meta };
  } else {
    index.push(meta);
  }
  saveWorkspaceIndex(index);
}

function workspaceMetaFromIndex(workspaceId) {
  return getWorkspaceIndex().find((workspace) => workspace.id === workspaceId) || {
    id: workspaceId,
    name: "Shared Workspace",
    code: makeWorkspaceCode(),
    owner: currentEmail
  };
}

function upsertMember(email, name) {
  const existing = state.workspace.members.find((member) => member.email === email);
  if (existing) {
    existing.name = name || existing.name;
    return;
  }
  state.workspace.members.push({
    email,
    name: name || "Student",
    role: "Member",
    joinedAt: new Date().toISOString()
  });
}

function showApp() {
  if (!authScreen || !appShell) {
    throw new Error("The app shell is missing from index.html.");
  }
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  render();
}

function makeId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeWorkspaceCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function saveAndRender() {
  if (!state?.workspace) {
    throw new Error("Workspace data is not loaded.");
  }
  state = normalizeWorkspace(state, currentEmail, state.workspace);
  updateWorkspaceIndex(state.workspace);
  safeStorageSet(storageKey(currentWorkspaceId), JSON.stringify(state));
  render();
}

function switchView(viewName) {
  Object.entries(views).forEach(([name, view]) => {
    view?.classList.toggle("active-view", name === viewName);
  });
  $$(".nav-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
  setText("#viewTitle", {
    dashboard: "Dashboard",
    schedule: "Schedule",
    tasks: "Homework",
    classes: "Classes",
    study: "Studying",
    todos: "To-Do List",
    goals: "Goals",
    habits: "Habits",
    notes: "Notes",
    calendar: "Calendar",
    workspaces: "Workspaces",
    integrations: "Integrations",
    profile: "Profile",
    feedback: "Feedback",
    ai: "AI Agent"
  }[viewName] || "Dashboard");
}

function render() {
  if (!state) return;
  [
    renderIdentity,
    renderTasks,
    renderPriority,
    renderPlan,
    renderClasses,
    renderSchedule,
    renderStudy,
    renderTodos,
    renderGoals,
    renderHabits,
    renderNotes,
    renderCalendar,
    renderWorkspaces,
    renderIntegrations,
    renderProfile,
    renderFeedback,
    renderHome,
    renderStats
  ].forEach(safeRender);
}

function safeRender(renderFn) {
  try {
    renderFn();
  } catch (error) {
    console.warn(`${renderFn.name} failed`, error);
  }
}

function renderIdentity() {
  document.querySelector("#studentName").textContent = state.profile.name || "Student";
  document.querySelector("#studentEmail").textContent = currentEmail;
  document.querySelector("#currentWorkspaceLabel").textContent = state.workspace.name;
}

function renderHome() {
  const name = state.profile.name || "Student";
  const activeTasks = state.tasks.filter((task) => !task.done).length;
  const activeTodos = state.todos.filter((todo) => !todo.done).length;
  const openStudy = state.studySessions.filter((session) => !session.done).length;
  document.querySelector("#homeGreeting").textContent = `${name}, your day is ready`;
  document.querySelector("#homeSummary").textContent = `${activeTasks} homework, ${openStudy} study session${openStudy === 1 ? "" : "s"}, ${activeTodos} to-do${activeTodos === 1 ? "" : "s"} waiting in ${state.workspace.name}.`;
  document.querySelector("#homeAgentName").textContent = state.ai.agentName || "AI Agent";

  if (!homeAgentOutput.textContent.trim()) {
    homeAgentOutput.textContent = makeHomeAgentIntro();
  }
}

function renderClasses() {
  classList.innerHTML = "";
  classNoteSelect.innerHTML = "";
  classNotesList.innerHTML = "";

  if (!state.classes.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Add a class first";
    classNoteSelect.appendChild(option);
  }

  state.classes.forEach((classItem) => {
    const option = document.createElement("option");
    option.value = classItem.id;
    option.textContent = classItem.name;
    classNoteSelect.appendChild(option);

    classList.appendChild(createSimpleCard({
      title: classItem.name,
      meta: [classItem.teacher, classItem.room, `${classItem.notes?.length || 0} note${classItem.notes?.length === 1 ? "" : "s"}`].filter(Boolean).join(" · "),
      onDelete: () => {
        state.classes = state.classes.filter((item) => item.id !== classItem.id);
        saveAndRender();
      }
    }));

    (classItem.notes || []).forEach((note) => {
      classNotesList.appendChild(createSimpleCard({
        title: `${classItem.name}: ${note.title}`,
        meta: `${note.body.slice(0, 140)}${note.body.length > 140 ? "..." : ""}`,
        onDelete: () => {
          classItem.notes = classItem.notes.filter((item) => item.id !== note.id);
          saveAndRender();
        }
      }));
    });
  });
}

function renderTasks() {
  allTasks.innerHTML = "";
  sortedTasks(state.tasks).forEach((task) => allTasks.appendChild(createTaskCard(task)));
}

function renderPriority() {
  priorityList.innerHTML = "";
  sortedTasks(state.tasks)
    .filter((task) => !task.done)
    .slice(0, 5)
    .forEach((task) => priorityList.appendChild(createTaskCard(task)));
}

function createTaskCard(task) {
  const card = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = card.querySelector(".task-check");
  const title = card.querySelector("h4");
  const details = card.querySelector("p");
  const meta = card.querySelector(".task-meta");
  const status = dueStatus(task.due);

  card.classList.toggle("done", task.done);
  card.classList.toggle("overdue", status.type === "overdue");
  card.classList.toggle("soon", status.type === "soon");
  checkbox.checked = task.done;
  title.textContent = task.title;
  details.textContent = `${task.type || "Homework"} · ${task.className} · ${task.effort} min`;
  meta.textContent = status.label;

  checkbox.addEventListener("change", () => {
    const savedTask = state.tasks.find((item) => item.id === task.id);
    savedTask.done = checkbox.checked;
    saveAndRender();
  });

  card.querySelector(".delete-task").addEventListener("click", () => {
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    state.calendar.events = state.calendar.events.filter((event) => event.taskId !== task.id);
    saveAndRender();
  });

  return card;
}

function renderPlan() {
  dailyPlan.innerHTML = "";
  state.plan.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    dailyPlan.appendChild(li);
  });
}

function renderSchedule() {
  scheduleList.innerHTML = "";
  todayScheduleList.innerHTML = "";

  sortedSchedule().forEach((block) => {
    scheduleList.appendChild(createSimpleCard({
      title: block.title,
      meta: `${block.day} · ${formatTime(block.time)}${block.room ? ` · ${block.room}` : ""}`,
      onDelete: () => {
        state.schedule = state.schedule.filter((item) => item.id !== block.id);
        saveAndRender();
      }
    }));
  });

  const today = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
  sortedSchedule()
    .filter((block) => block.day === today)
    .slice(0, 4)
    .forEach((block) => {
      todayScheduleList.appendChild(createSimpleCard({
        title: block.title,
        meta: `${formatTime(block.time)}${block.room ? ` · ${block.room}` : ""}`
      }));
    });
}

function renderTodos() {
  todoList.innerHTML = "";
  state.todos
    .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || Number(a.done) - Number(b.done))
    .forEach((todo) => {
      todoList.appendChild(createSimpleCard({
        title: todo.title,
        meta: `${todo.priority} priority${todo.done ? " · Done" : ""}`,
        checked: todo.done,
        onToggle: () => {
          todo.done = !todo.done;
          saveAndRender();
        },
        onDelete: () => {
          state.todos = state.todos.filter((item) => item.id !== todo.id);
          saveAndRender();
        }
      }));
    });
}

function renderStudy() {
  studyList.innerHTML = "";
  dashboardStudyList.innerHTML = "";

  state.studySessions
    .sort((a, b) => Number(a.done) - Number(b.done) || b.minutes - a.minutes)
    .forEach((session) => {
      studyList.appendChild(createSimpleCard({
        title: `${session.subject}: ${session.topic}`,
        meta: `${session.method} · ${session.minutes} min${session.done ? " · Done" : ""}`,
        checked: session.done,
        onToggle: () => {
          session.done = !session.done;
          saveAndRender();
        },
        onDelete: () => {
          state.studySessions = state.studySessions.filter((item) => item.id !== session.id);
          saveAndRender();
        }
      }));
    });

  state.studySessions
    .filter((session) => !session.done)
    .slice(0, 3)
    .forEach((session) => {
      dashboardStudyList.appendChild(createSimpleCard({
        title: `${session.subject}: ${session.topic}`,
        meta: `${session.method} · ${session.minutes} min`
      }));
    });
}

function renderGoals() {
  goalList.innerHTML = "";
  state.goals
    .sort((a, b) => Number(a.done) - Number(b.done) || parseLocalDate(a.targetDate) - parseLocalDate(b.targetDate))
    .forEach((goal) => {
      goalList.appendChild(createSimpleCard({
        title: goal.title,
        meta: `Target ${friendlyDate(goal.targetDate)}${goal.done ? " · Done" : ""}`,
        checked: goal.done,
        onToggle: () => {
          goal.done = !goal.done;
          saveAndRender();
        },
        onDelete: () => {
          state.goals = state.goals.filter((item) => item.id !== goal.id);
          saveAndRender();
        }
      }));
    });

  renderDashboardWellness();
}

function renderHabits() {
  habitList.innerHTML = "";
  state.habits.forEach((habit) => {
    habitList.appendChild(createSimpleCard({
      title: habit.title,
      meta: `${habit.frequency} · ${habit.streak || 0} day streak${habit.checkedToday ? " · Checked today" : ""}`,
      checked: habit.checkedToday,
      onToggle: () => {
        habit.checkedToday = !habit.checkedToday;
        habit.streak = Math.max(0, (habit.streak || 0) + (habit.checkedToday ? 1 : -1));
        saveAndRender();
      },
      onDelete: () => {
        state.habits = state.habits.filter((item) => item.id !== habit.id);
        saveAndRender();
      }
    }));
  });

  renderDashboardWellness();
}

function renderDashboardWellness() {
  dashboardWellnessList.innerHTML = "";
  state.goals
    .filter((goal) => !goal.done)
    .slice(0, 2)
    .forEach((goal) => {
      dashboardWellnessList.appendChild(createSimpleCard({
        title: goal.title,
        meta: `Goal · ${friendlyDate(goal.targetDate)}`
      }));
    });
  state.habits
    .filter((habit) => !habit.checkedToday)
    .slice(0, 2)
    .forEach((habit) => {
      dashboardWellnessList.appendChild(createSimpleCard({
        title: habit.title,
        meta: `Habit · ${habit.frequency}`
      }));
    });
}

function createSimpleCard({ title, meta, checked = false, actionLabel = "Check", onToggle, onDelete }) {
  const card = document.createElement("article");
  card.className = `simple-card${checked ? " done" : ""}${onToggle ? " has-check" : ""}`;
  card.innerHTML = `
    <div class="simple-main">
      <h4></h4>
      <p></p>
    </div>
  `;
  if (onToggle) {
    const button = document.createElement("button");
    button.className = "mini-check";
    button.type = "button";
    button.textContent = checked ? "Done" : actionLabel;
    button.addEventListener("click", onToggle);
    card.prepend(button);
  }
  if (onDelete) {
    const button = document.createElement("button");
    button.className = "icon-btn";
    button.type = "button";
    button.setAttribute("aria-label", "Delete item");
    button.textContent = "×";
    button.addEventListener("click", onDelete);
    card.appendChild(button);
  }
  card.querySelector("h4").textContent = title;
  card.querySelector("p").textContent = meta;
  return card;
}

function renderNotes() {
  notesList.innerHTML = "";
  state.notes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "note-card";
    const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(note.createdAt));
    card.innerHTML = `
      <h4></h4>
      <p></p>
      <footer>
        <span>${date}</span>
        <button class="ghost-btn" type="button">Delete</button>
      </footer>
    `;
    card.querySelector("h4").textContent = note.title;
    card.querySelector("p").textContent = note.body;
    card.querySelector("button").addEventListener("click", () => {
      state.notes = state.notes.filter((item) => item.id !== note.id);
      saveAndRender();
    });
    notesList.appendChild(card);
  });
}

function renderCalendar() {
  const status = document.querySelector("#calendarStatus");
  const googleInput = document.querySelector("#googleEmail");
  status.textContent = state.calendar.connected ? `Connected: ${state.calendar.googleEmail}` : "Not connected";
  status.classList.toggle("connected", state.calendar.connected);
  googleInput.value = state.calendar.googleEmail || currentEmail;

  calendarList.innerHTML = "";
  sortedEvents().forEach((event) => {
    const card = document.createElement("article");
    card.className = "calendar-card";
    card.innerHTML = `
      <div>
        <h4></h4>
        <p></p>
      </div>
      <button class="icon-btn" type="button" aria-label="Delete event">×</button>
    `;
    card.querySelector("h4").textContent = event.title;
    card.querySelector("p").textContent = `${friendlyDate(event.date)} · ${event.source}`;
    card.querySelector("button").addEventListener("click", () => {
      state.calendar.events = state.calendar.events.filter((item) => item.id !== event.id);
      saveAndRender();
    });
    calendarList.appendChild(card);
  });
}

function renderWorkspaces() {
  document.querySelector("#workspaceCode").textContent = `Code ${state.workspace.code}`;
  workspaceMembers.innerHTML = "";
  state.workspace.members.forEach((member) => {
    workspaceMembers.appendChild(createSimpleCard({
      title: member.name || member.email,
      meta: `${member.email} · ${member.role}`
    }));
  });

  workspaceList.innerHTML = "";
  getWorkspaceIndex().forEach((workspace) => {
    workspaceList.appendChild(createSimpleCard({
      title: workspace.name,
      meta: `Code ${workspace.code}${workspace.id === currentWorkspaceId ? " · Current" : ""}`,
      actionLabel: "Switch",
      onToggle: workspace.id === currentWorkspaceId ? null : () => {
        currentWorkspaceId = workspace.id;
        safeStorageSet(currentWorkspaceKey, currentWorkspaceId);
        state = loadWorkspace(currentWorkspaceId, currentEmail);
        upsertMember(currentEmail, state.profile.name);
        saveAndRender();
        switchView("workspaces");
      }
    }));
  });
}

function renderIntegrations() {
  const blackbaud = state.integrations.blackbaud;
  document.querySelector("#blackbaudEnabled").checked = blackbaud.enabled;
  document.querySelector("#blackbaudUrl").value = blackbaud.schoolUrl || "";
  document.querySelector("#blackbaudEmail").value = blackbaud.email || currentEmail;
  document.querySelector("#blackbaudStatus").textContent = blackbaud.enabled ? blackbaud.status || "Beta ready" : "Off";
  document.querySelector("#blackbaudStatus").classList.toggle("connected", blackbaud.enabled);

  blackbaudImportLog.innerHTML = "";
  if (blackbaud.lastImport) {
    blackbaudImportLog.appendChild(createSimpleCard({
      title: "Last Blackbaud beta import",
      meta: `${blackbaud.lastImport.count} assignment${blackbaud.lastImport.count === 1 ? "" : "s"} imported · ${friendlyDateTime(blackbaud.lastImport.createdAt)}`
    }));
  }
  blackbaudImportLog.appendChild(createSimpleCard({
    title: "Beta note",
    meta: "Real Blackbaud sync needs school-approved API access. This beta saves connection settings and imports pasted assignment lines."
  }));
}

function renderProfile() {
  document.querySelector("#profileName").value = state.profile.name || "";
  document.querySelector("#profileGrade").value = state.profile.grade || "";
  document.querySelector("#profileSchool").value = state.profile.school || "";
  document.querySelector("#agentNameInput").value = state.ai.agentName || "AI Agent";
  document.querySelector("#learningStyle").value = state.ai.learningStyle || "step-by-step";
  document.querySelector("#studentGoal").value = state.ai.goal || "";
}

function renderFeedback() {
  feedbackList.innerHTML = "";
  dashboardFeedbackList.innerHTML = "";

  state.feedback.forEach((feedback) => {
    feedbackList.appendChild(createSimpleCard({
      title: `${feedback.type} · ${feedback.mood}`,
      meta: `${feedback.message} · ${friendlyDateTime(feedback.createdAt)}`,
      onDelete: () => {
        state.feedback = state.feedback.filter((item) => item.id !== feedback.id);
        saveAndRender();
      }
    }));
  });

  state.feedback.slice(0, 3).forEach((feedback) => {
    dashboardFeedbackList.appendChild(createSimpleCard({
      title: feedback.type,
      meta: feedback.message
    }));
  });
}

function renderStats() {
  const today = startOfDay(new Date());
  const dueSoon = state.tasks.filter((task) => {
    const days = daysBetween(today, parseLocalDate(task.due));
    return !task.done && days <= 3;
  }).length;
  const done = state.tasks.filter((task) => task.done).length;
  const focus = state.tasks.filter((task) => task.done).reduce((sum, task) => sum + task.effort, 0);

  document.querySelector("#dueSoonCount").textContent = dueSoon;
  document.querySelector("#doneCount").textContent = done;
  document.querySelector("#focusMinutes").textContent = focus;
  document.querySelector("#calendarCount").textContent = state.calendar.events.length;
  document.querySelector("#todoCount").textContent = state.todos.filter((todo) => !todo.done).length;
  document.querySelector("#habitCount").textContent = state.habits.filter((habit) => habit.checkedToday).length;
  document.querySelector("#studyMinutes").textContent = state.studySessions
    .filter((session) => session.done)
    .reduce((sum, session) => sum + session.minutes, 0);
  document.querySelector("#feedbackCount").textContent = state.feedback.length;
}

function sortedTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    const dateDifference = parseLocalDate(a.due) - parseLocalDate(b.due);
    if (dateDifference !== 0) return dateDifference;
    return b.effort - a.effort;
  });
}

function sortedEvents() {
  return [...state.calendar.events].sort((a, b) => parseLocalDate(a.date) - parseLocalDate(b.date));
}

function downloadCalendarFile() {
  const events = sortedEvents();
  if (!events.length) return;

  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Workspace by JSM//Student Calendar//EN",
    "CALSCALE:GREGORIAN"
  ];

  events.forEach((event) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@workspace-by-js`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${formatICSDate(event.date)}`,
      `SUMMARY:${escapeICS(event.title)}`,
      `DESCRIPTION:${escapeICS(`${event.source} from Workspace by JSM`)}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "workspace-by-js-calendar.ics";
  link.click();
  URL.revokeObjectURL(url);
}

function importBlackbaudAssignments(text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  lines.forEach((line) => {
    const [title, className = "Blackbaud", due = new Date().toISOString().slice(0, 10), type = "Homework", effort = "30"] = line
      .split("|")
      .map((part) => part.trim());
    if (!title) return;
    state.tasks.push({
      id: makeId(),
      title,
      type: type || "Homework",
      className: className || "Blackbaud",
      due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : new Date().toISOString().slice(0, 10),
      effort: Number(effort) || 30,
      done: false
    });
  });

  return lines.length;
}

function saveClassNote(classId, title, body) {
  const classItem = state.classes.find((item) => item.id === classId);
  if (!classItem || !title || !body) return false;
  classItem.notes ||= [];
  classItem.notes.unshift({
    id: makeId(),
    title,
    body,
    createdAt: new Date().toISOString(),
    author: currentEmail
  });
  return true;
}

function draftClassNotes(className, topic) {
  return `${className} notes: ${topic}

Main idea:
- 

Key details:
- 
- 
- 

Questions to ask:
- 

Summary:
- `;
}

function sortedSchedule() {
  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return [...state.schedule].sort((a, b) => {
    const dayDiff = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return a.time.localeCompare(b.time);
  });
}

function buildDailyPlan() {
  const activeTasks = sortedTasks(state.tasks).filter((task) => !task.done);
  const eventsToday = sortedEvents().filter((event) => daysBetween(startOfDay(new Date()), parseLocalDate(event.date)) === 0);
  const todos = state.todos.filter((todo) => !todo.done).slice(0, 3);
  const studySessions = state.studySessions.filter((session) => !session.done).slice(0, 3);
  const habits = state.habits.filter((habit) => !habit.checkedToday).slice(0, 2);
  const today = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
  const scheduleToday = sortedSchedule().filter((block) => block.day === today).slice(0, 3);
  const style = state.ai.learningStyle || "step-by-step";

  if (!activeTasks.length) {
    return ["No school tasks left. Review notes for 15 minutes, check your class pages, or pack what you need for tomorrow."];
  }

  const plan = [`Personalized for ${state.profile.name}: use a ${style} plan and start with one small win.`];
  if (scheduleToday.length) {
    plan.push(`Schedule: ${scheduleToday.map((block) => `${formatTime(block.time)} ${block.title}`).join(", ")}.`);
  }
  if (eventsToday.length) {
    plan.push(`Calendar check: you have ${eventsToday.length} event today before planning homework time.`);
  }
  activeTasks.slice(0, 4).forEach((task, index) => {
    const block = Math.min(task.effort, 45);
    plan.push(`${index + 1}. ${task.className} ${task.type || "Homework"}: work on "${task.title}" for ${block} minutes. Due ${friendlyDate(task.due)}.`);
    if (task.effort > 45) {
      plan.push(`Split "${task.title}" into another ${task.effort - 45} minute block so it does not take over the whole night.`);
    }
  });
  todos.forEach((todo) => {
    plan.push(`Quick to-do: ${todo.title} (${todo.priority} priority).`);
  });
  studySessions.forEach((session) => {
    plan.push(`Study block: ${session.subject} - ${session.topic} using ${session.method.toLowerCase()} for ${session.minutes} minutes.`);
  });
  habits.forEach((habit) => {
    plan.push(`Habit check: ${habit.title}. Keep the streak simple today.`);
  });
  plan.push(`Goal check: ${state.ai.goal || "stay organized and submit work on time"}.`);
  return plan;
}

function handleAgentRequest(input) {
  const editResult = applyAgentCommand(input);
  if (editResult) {
    saveAndRender();
    return `${state.ai.agentName || "AI Agent"} edited your workspace:\n${editResult}`;
  }
  return makeCoachPlan(input);
}

function applyAgentCommand(input) {
  const text = input.trim();
  const lower = text.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  let match = text.match(/(?:rename (?:the )?(?:ai )?agent to|rename yourself to)\s+(.+)/i);
  if (match) {
    state.ai.agentName = match[1].trim();
    return `Renamed the AI Agent to ${state.ai.agentName}.`;
  }

  match = text.match(/add class\s+(.+)/i);
  if (match) {
    const name = cleanCommandValue(match[1]);
    state.classes.push({ id: makeId(), name, teacher: "", room: "", notes: [] });
    return `Added class: ${name}.`;
  }

  match = text.match(/add todo\s+(.+)/i) || text.match(/add to-do\s+(.+)/i);
  if (match) {
    const title = cleanCommandValue(match[1]);
    state.todos.push({ id: makeId(), title, priority: "Normal", done: false });
    return `Added to-do: ${title}.`;
  }

  match = text.match(/add goal\s+(.+)/i);
  if (match) {
    const title = cleanCommandValue(match[1]);
    state.goals.push({ id: makeId(), title, targetDate: today, done: false });
    return `Added goal: ${title}.`;
  }

  match = text.match(/add homework\s+(.+)/i);
  if (match) {
    const raw = match[1].trim();
    const due = raw.match(/\d{4}-\d{2}-\d{2}/)?.[0] || today;
    const className = raw.match(/\b(?:for|in)\s+([a-z0-9 &'-]+?)(?:\s+due|\s+\d{4}-\d{2}-\d{2}|$)/i)?.[1]?.trim() || "School";
    const title = cleanCommandValue(raw.replace(/\b(?:for|in)\s+[a-z0-9 &'-]+/i, "").replace(/\bdue\s+\d{4}-\d{2}-\d{2}/i, "").replace(/\d{4}-\d{2}-\d{2}/, ""));
    state.tasks.push({ id: makeId(), title, type: "Homework", className, due, effort: 30, done: false });
    return `Added homework: ${title} for ${className}, due ${due}.`;
  }

  match = text.match(/(?:take|make|draft|add)\s+notes?\s+(?:for\s+)?([a-z0-9 &'-]+)?\s*(?:about|on)?\s*(.*)/i);
  if (match && lower.includes("note")) {
    const className = (match[1] || "General").trim();
    const topic = (match[2] || "Class notes").trim() || "Class notes";
    const classItem = findOrCreateClass(className);
    saveClassNote(classItem.id, topic, draftClassNotes(classItem.name, topic));
    return `Created AI-drafted notes for ${classItem.name}: ${topic}.`;
  }

  return "";
}

function cleanCommandValue(value) {
  return value.replace(/[.!?]+$/, "").trim();
}

function findOrCreateClass(name) {
  const cleanName = cleanCommandValue(name) || "General";
  let classItem = state.classes.find((item) => item.name.toLowerCase() === cleanName.toLowerCase());
  if (!classItem) {
    classItem = { id: makeId(), name: cleanName, teacher: "", room: "", notes: [] };
    state.classes.push(classItem);
  }
  return classItem;
}

function makeCoachPlan(input) {
  const tasks = sortedTasks(state.tasks).filter((task) => !task.done);
  const events = sortedEvents().slice(0, 3);
  const todos = state.todos.filter((todo) => !todo.done).slice(0, 3);
  const studySessions = state.studySessions.filter((session) => !session.done).slice(0, 3);
  const goals = state.goals.filter((goal) => !goal.done).slice(0, 2);
  const habits = state.habits.filter((habit) => !habit.checkedToday).slice(0, 2);
  const intro = input
    ? `${state.ai.agentName || "AI Agent"} read this for ${state.profile.name}: "${input}"\n\n`
    : `Based on ${state.profile.name}'s workspace:\n\n`;

  if (!tasks.length && !input) {
    return "Add assignments first, then I can build a better plan. For now: choose one class, study for 25 minutes, then write down the next exact step.";
  }

  const focus = tasks.slice(0, 3).map((task, index) => {
    return `${index + 1}. ${task.title} (${task.type || "Homework"}, ${task.className}) - ${dueStatus(task.due).label}, ${task.effort} min`;
  });
  const calendarLine = events.length
    ? `\n\nCalendar watch:\n${events.map((event) => `- ${friendlyDate(event.date)}: ${event.title}`).join("\n")}`
    : "";
  const workspaceLine = [
    todos.length ? `To-do: ${todos.map((todo) => todo.title).join(", ")}` : "",
    studySessions.length ? `Studying: ${studySessions.map((session) => `${session.subject} ${session.topic}`).join(", ")}` : "",
    goals.length ? `Goals: ${goals.map((goal) => goal.title).join(", ")}` : "",
    habits.length ? `Habits: ${habits.map((habit) => habit.title).join(", ")}` : ""
  ].filter(Boolean).join("\n");

  return `${intro}Best student move right now:\n${focus.join("\n") || "1. Turn your message into school tasks using the breakdown button."}${calendarLine}${workspaceLine ? `\n\nWorkspace check:\n${workspaceLine}` : ""}\n\nAI style: ${state.ai.learningStyle}. Goal: ${state.ai.goal || "stay organized"}.`;
}

function makeHomeAgentIntro() {
  const nextTask = sortedTasks(state.tasks).find((task) => !task.done);
  if (nextTask) {
    return `Start with ${nextTask.className}: ${nextTask.title}. I can turn the rest into a plan when you ask.`;
  }
  const nextStudy = state.studySessions.find((session) => !session.done);
  if (nextStudy) {
    return `Study mode is open: ${nextStudy.subject} - ${nextStudy.topic} for ${nextStudy.minutes} minutes.`;
  }
  return "You are clear right now. Add homework, a study session, or a goal and I will help organize it.";
}

function breakdownAssignment(input) {
  const topic = input || "your assignment";
  return `Student breakdown for ${topic}:\n\n1. Find the teacher instructions, rubric, and due date.\n2. Make the first tiny deliverable: title, outline, first 5 problems, flashcards, or first paragraph.\n3. Work for 20 minutes in ${state.ai.learningStyle} mode.\n4. Mark confusing parts as questions to ask a teacher, tutor, or classmate.\n5. Check your calendar before choosing the next work block.\n6. Submit it, save it, or put it where you will remember it tomorrow.`;
}

function dueStatus(dateString) {
  const days = daysBetween(startOfDay(new Date()), parseLocalDate(dateString));
  if (days < 0) return { label: "Overdue", type: "overdue" };
  if (days === 0) return { label: "Today", type: "soon" };
  if (days === 1) return { label: "Tomorrow", type: "soon" };
  if (days <= 3) return { label: `${days} days`, type: "soon" };
  return { label: friendlyDate(dateString), type: "later" };
}

function friendlyDate(dateString) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(parseLocalDate(dateString));
}

function friendlyDateTime(dateString) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(dateString));
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(start, end) {
  return Math.round((startOfDay(end) - startOfDay(start)) / 86400000);
}

function priorityRank(priority) {
  return { High: 3, Normal: 2, Low: 1 }[priority] || 0;
}

function formatTime(time) {
  if (!time) return "";
  const [hour, minute] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 0, 1, hour, minute));
}

function formatICSDate(dateString) {
  return dateString.replaceAll("-", "");
}

function escapeICS(value) {
  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}
