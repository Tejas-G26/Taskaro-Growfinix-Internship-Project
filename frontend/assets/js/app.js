"use strict";

// Task 1 uses localStorage. In Task 3, replace the storage functions with Fetch API calls.
const STORAGE_KEY = "taskaro.tasks.v1";
const statuses = {
  pending: "Pending",
  "in-progress": "In progress",
  completed: "Completed",
};
const priorityOrder = { High: 0, Medium: 1, Low: 2 };
const $ = (selector) => document.querySelector(selector);

function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}
function makeId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2)
  );
}
function demoTasks() {
  const samples = [
    [
      "Complete DBMS assignment",
      "Finish normalization problems and submit the assignment.",
      "Academic",
      1,
      "High",
      "pending",
    ],
    [
      "Build Taskaro frontend",
      "Create a responsive dashboard and task creation form.",
      "Project",
      2,
      "High",
      "in-progress",
    ],
    [
      "Revise JavaScript concepts",
      "Practice DOM manipulation and asynchronous JavaScript.",
      "Study",
      3,
      "Medium",
      "in-progress",
    ],
    [
      "Prepare seminar outline",
      "Organize research and key points for the presentation.",
      "Academic",
      4,
      "Medium",
      "pending",
    ],
    [
      "Update GitHub portfolio",
      "Review project descriptions and update the README files.",
      "Project",
      5,
      "Low",
      "completed",
    ],
    [
      "Plan the study schedule",
      "Set realistic study goals for the upcoming week.",
      "Personal",
      6,
      "Low",
      "completed",
    ],
  ];
  return samples.map(
    ([title, description, category, deadline, priority, status], i) => ({
      id: makeId(),
      title,
      description,
      category,
      deadline: localDate(deadline),
      priority,
      status,
      createdAt: Date.now() - i * 60000,
      previousStatus: "pending",
    }),
  );
}
let storageError = false;
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Invalid task data");
      return parsed.filter(
        (task) =>
          task &&
          typeof task.id === "string" &&
          typeof task.title === "string" &&
          typeof task.description === "string" &&
          Object.hasOwn(statuses, task.status) &&
          /^\d{4}-\d{2}-\d{2}$/.test(task.deadline),
      );
    }
    const initial = demoTasks();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  } catch {
    storageError = true;
    return demoTasks();
  }
}
let tasks = loadTasks();
let activeView = "all";
let activeDateFilter = "";
const dateFilterLabels = {
  today: "Due today",
  upcoming: "Next 7 days",
  overdue: "Overdue",
};

let pendingDeleteId = null;
let toastTimer;
const taskDialog = $("#task-dialog");
const deleteDialog = $("#delete-dialog");
const form = $("#task-form");

function notify(message, type = "success", title = "") {
  const toast = $("#toast");
  const progress = toast.querySelector(".toast-progress");

  const config = {
    success: {
      title: "Success",
      icon: "bi-check-circle-fill",
    },
    error: {
      title: "Something went wrong",
      icon: "bi-x-circle-fill",
    },
    warning: {
      title: "Attention",
      icon: "bi-exclamation-triangle-fill",
    },
    info: {
      title: "Information",
      icon: "bi-info-circle-fill",
    },
  };

  const current = config[type] || config.success;

  toast.dataset.type = type;

  $("#toast-title").textContent = title || current.title;

  $("#toast-message").textContent = message;

  $("#toast-icon").className = `bi ${current.icon}`;

  clearTimeout(toastTimer);

  toast.hidden = false;

  // Restart progress animation
  progress.classList.remove("running");
  void progress.offsetWidth;
  progress.classList.add("running");

  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 4000);
}

// Toast close button
$("#toast-close").addEventListener("click", () => {
  clearTimeout(toastTimer);
  $("#toast").hidden = true;
});

function persist(message) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    notify(message);
  } catch {
    notify("Changed for this session only — browser storage is unavailable.");
  }
}
function getChecklist(task) {
  return Array.isArray(task.checklist)
    ? task.checklist.filter(
        (item) =>
          item && typeof item.id === "string" && typeof item.text === "string",
      )
    : [];
}
function matchesDate(task, filter) {
  if (!filter) return true;
  if (task.status === "completed") return false;
  const today = localDate();
  if (filter === "today") return task.deadline === today;
  if (filter === "overdue") return task.deadline < today;
  if (filter === "upcoming")
    return task.deadline > today && task.deadline <= localDate(7);
  return true;
}
function renderPlanner() {
  for (const key of Object.keys(dateFilterLabels)) {
    $(`#${key}-count`).textContent = tasks.filter((task) =>
      matchesDate(task, key),
    ).length;
  }
  document
    .querySelectorAll("[data-date-filter]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        button.dataset.dateFilter === activeDateFilter,
      ),
    );
  $("#planner-summary").textContent = activeDateFilter
    ? dateFilterLabels[activeDateFilter] + " · unfinished tasks"
    : "Choose a date filter to view tasks.";
  $("#clear-date-filter").hidden = !activeDateFilter;
  $("#date-filter-chip").hidden = !activeDateFilter;
  $("#date-filter-label").textContent =
    dateFilterLabels[activeDateFilter] || "";
}
function renderSubjects() {
  const subjects = [
    ...new Set(tasks.map((task) => task.subject).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
  const select = $("#subject-filter");
  const selected = select.value;
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "All subjects";
  select.replaceChildren(all);
  $("#subject-suggestions").replaceChildren();
  for (const subject of subjects) {
    const option = document.createElement("option");
    option.value = subject;
    option.textContent = subject;
    select.append(option);
    const suggestion = document.createElement("option");
    suggestion.value = subject;
    $("#subject-suggestions").append(suggestion);
  }
  select.value = subjects.includes(selected) ? selected : "";
}
function renderStats() {
  const counts = { pending: 0, "in-progress": 0, completed: 0 };
  tasks.forEach((task) => counts[task.status]++);
  const percent = tasks.length
    ? Math.round((counts.completed / tasks.length) * 100)
    : 0;
  $("#total-count").textContent = tasks.length;
  $("#pending-count").textContent = counts.pending;
  $("#progress-count").textContent = counts["in-progress"];
  $("#completed-count").textContent = counts.completed;
  $("#completion-percent").textContent = percent + "%";
  $("#sidebar-percent").textContent = percent + "%";
  $("#main-progress").style.width = percent + "%";
  $("#sidebar-progress").style.width = percent + "%";
  $("#main-progress-track").setAttribute("aria-valuenow", percent);
  $("#progress-summary").textContent = tasks.length
    ? `${counts.completed} of ${tasks.length} tasks completed. Keep it up!`
    : "Create your first task to track progress.";
  $("#sidebar-summary").textContent =
    `${counts.completed} of ${tasks.length} tasks done`;
}
function renderCard(task) {
  const card = $("#task-template").content.firstElementChild.cloneNode(true);
  const completed = task.status === "completed";
  card.querySelector(".category-chip").textContent = task.category;
  card.querySelector(".priority-chip").dataset.priority = task.priority;
  card.querySelector(".priority-text").textContent = task.priority;
  card.querySelector(".task-title").textContent = task.title;
  card.querySelector(".task-description").textContent =
    task.description || "No description added.";
  const subject = card.querySelector(".task-subject");
  subject.hidden = !task.subject;
  subject.querySelector("span").textContent = task.subject || "";
  const checklist = getChecklist(task);
  const checklistPanel = card.querySelector(".task-checklist");
  checklistPanel.hidden = !checklist.length;
  if (checklist.length) {
    const updateChecklist = () => {
      const count = checklist.filter((item) => item.done).length;
      checklistPanel.querySelector(".checklist-count").textContent =
        `${count}/${checklist.length}`;
      checklistPanel.querySelector(".progress-fill").style.width =
        `${Math.round((count / checklist.length) * 100)}%`;
    };
    for (const item of checklist) {
      const label = document.createElement("label");
      label.className = "checklist-item";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !!item.done;
      const name = document.createElement("span");
      name.textContent = item.text;
      input.addEventListener("change", () => {
        item.done = input.checked;
        updateChecklist();
        persist("Checklist updated.");
      });
      label.append(input, name);
      checklistPanel.querySelector(".checklist-items").append(label);
    }
    updateChecklist();
  }
  const focus = card.querySelector(".task-focus");
  focus.disabled = completed;
  focus.setAttribute("aria-label", "Focus on " + task.title);
  focus.addEventListener("click", () => selectFocusTask(task.id));
  const deadline = card.querySelector(".task-deadline");

  const overdue = !completed && task.deadline < localDate();

  const calendarIcon = document.createElement("i");
  calendarIcon.className = "bi bi-calendar-event";
  calendarIcon.setAttribute("aria-hidden", "true");

  const dateText = document.createElement("span");
  dateText.textContent = overdue
    ? `Overdue · ${formatDate(task.deadline)}`
    : formatDate(task.deadline);

  deadline.replaceChildren(calendarIcon, dateText);
  deadline.classList.toggle("overdue", overdue);
  const status = card.querySelector(".status-chip");
  status.dataset.status = task.status;
  status.textContent = statuses[task.status];
  const priorityIcons = {
    High: "bi-chevron-double-up",
    Medium: "bi-dash-lg",
    Low: "bi-chevron-double-down",
  };

  card.querySelector(".priority-icon").className =
    `bi ${priorityIcons[task.priority] || "bi-dash-lg"} priority-icon`;
  const toggle = card.querySelector(".task-toggle");
  toggle.setAttribute("aria-pressed", completed);
  toggle.setAttribute(
    "aria-label",
    (completed ? "Reopen " : "Complete ") + task.title,
  );
  card.querySelector(".toggle-label").textContent = completed
    ? "Completed"
    : "Mark complete";
  toggle.addEventListener("click", () => {
    if (completed) {
      task.status =
        task.previousStatus === "in-progress" ? "in-progress" : "pending";
    } else {
      task.previousStatus = task.status;
      task.status = "completed";
    }
    persist(completed ? "Task reopened." : "Task completed!");
    render();
  });
  const edit = card.querySelector(".task-edit");
  const remove = card.querySelector(".task-delete");
  edit.setAttribute("aria-label", "Edit " + task.title);
  remove.setAttribute("aria-label", "Delete " + task.title);
  edit.addEventListener("click", () => openTaskForm(task));
  remove.addEventListener("click", () => {
    pendingDeleteId = task.id;
    deleteDialog.showModal();
  });
  return card;
}
function renderTasks() {
  const query = $("#search").value.trim().toLowerCase();
  const sort = $("#sort").value;
  const visible = tasks.filter(
    (task) =>
      (activeView === "all" || task.status === activeView) &&
      matchesDate(task, activeDateFilter) &&
      (!$("#subject-filter").value ||
        task.subject === $("#subject-filter").value) &&
      [task.title, task.description, task.category, task.subject || ""]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  visible.sort((a, b) => {
    // Keep completed tasks at the bottom
    if (activeView === "all") {
      const aCompleted = a.status === "completed" ? 1 : 0;
      const bCompleted = b.status === "completed" ? 1 : 0;

      if (aCompleted !== bCompleted) {
        return aCompleted - bCompleted;
      }
    }

    // Sort by newest
    if (sort === "newest") {
      return b.createdAt - a.createdAt;
    }

    // Sort by deadline
    if (sort === "deadline") {
      return a.deadline.localeCompare(b.deadline);
    }

    // Sort by priority, then deadline
    return (
      priorityOrder[a.priority] - priorityOrder[b.priority] ||
      a.deadline.localeCompare(b.deadline)
    );
  });
  const grid = $("#task-grid");
  grid.replaceChildren(...visible.map(renderCard));
  $("#tasks-summary").textContent =
    `${visible.length} of ${tasks.length} tasks`;
  $("#empty-state").hidden = visible.length > 0;
}
function render() {
  renderStats();
  renderPlanner();
  renderSubjects();
  renderFocusOptions();
  renderTasks();
}

function updateDashboardVisibility(view) {

    const isDashboard = view === "all";

    const dashboardSections = [
        ".intro",
        ".stats-grid",
        ".progress-panel",
        ".student-tools",
        ".sidebar-progress"
    ];

    dashboardSections.forEach(selector => {
        document.querySelector(selector).hidden = !isDashboard;
    });

    // Keep New Task button accessible in every view
    const newTaskButton = $("#new-task");

    if (isDashboard) {
        $(".intro").appendChild(newTaskButton);
    } else {
        $(".section-heading").appendChild(newTaskButton);
    }
}

function setView(view) {
  activeView = view;
  updateDashboardVisibility(view);
  if (view === "completed") activeDateFilter = "";
  renderPlanner();
  document.querySelectorAll(".nav-item, .filter").forEach((button) => {
    const selected = button.dataset.view === view;
    button.classList.toggle("active", selected);
    if (button.classList.contains("filter"))
      button.setAttribute("aria-pressed", selected);
    else if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("#breadcrumb-view").textContent =
    view === "all" ? "Dashboard" : statuses[view];
  $("#tasks-heading").textContent =
    view === "all" ? "My tasks" : statuses[view] + " tasks";
  renderTasks();
  closeNavigation();

  if (view !== "all") {
    document.querySelector(".tasks-section").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
  if (view === "all") {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  } else {
    document.querySelector(".tasks-section").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
}

function updateCharacterCounters() {
  const fields = [
    ["#task-title", "#title-counter"],
    ["#task-description", "#description-counter"],
  ];

  fields.forEach(([fieldId, counterId]) => {
    const field = $(fieldId);
    const counter = $(counterId);

    counter.textContent = `${field.value.length}/${field.maxLength}`;

    counter.classList.toggle(
      "limit-reached",
      field.value.length >= field.maxLength,
    );
  });
}

$("#task-title").addEventListener("input", updateCharacterCounters);

$("#task-description").addEventListener("input", updateCharacterCounters);

function openTaskForm(task = null) {
  form.reset();
  $("#form-error").hidden = true;
  $("#task-id").value = task?.id || "";
  $("#dialog-title").textContent = task ? "Edit task" : "Create a task";
  $("#submit-task").textContent = task ? "Save changes" : "Create task";
  $("#task-title").value = task?.title || "";
  $("#task-description").value = task?.description || "";
  $("#task-category").value = task?.category || "Academic";
  $("#task-deadline").value = task?.deadline || localDate(1);
  $("#task-priority").value = task?.priority || "Medium";
  $("#task-status").value = task?.status || "pending";
  $("#task-subject").value = task?.subject || "";
  $("#task-checklist").value = getChecklist(task || {})
    .map((item) => item.text)
    .join("\n");
  updateCharacterCounters();
  taskDialog.showModal();
  $("#task-title").focus();
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = $("#task-title").value.trim();
  const deadline = $("#task-deadline").value;
  if (!title || !deadline) {
    $("#form-error").textContent = "Please enter a title and deadline.";
    $("#form-error").hidden = false;
    $("#task-title").focus();
    return;
  }
  const id = $("#task-id").value;
  const existing = tasks.find((task) => task.id === id);
  const status = $("#task-status").value;
  const checklistLines = [
    ...new Set(
      $("#task-checklist")
        .value.split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];
  if (
    checklistLines.length > 10 ||
    checklistLines.some((line) => line.length > 100)
  ) {
    $("#form-error").textContent =
      "Use up to 10 checklist steps, 100 characters each.";
    $("#form-error").hidden = false;
    $("#task-checklist").focus();
    return;
  }
  const previous = getChecklist(existing || {});
  const task = {
    id: existing?.id || makeId(),
    title,
    subject: $("#task-subject").value.trim(),
    checklist: checklistLines.map(
      (text) =>
        previous.find((item) => item.text === text) || {
          id: makeId(),
          text,
          done: false,
        },
    ),
    description: $("#task-description").value.trim(),
    category: $("#task-category").value,
    deadline,
    priority: $("#task-priority").value,
    status,
    previousStatus:
      status === "completed" && existing?.status !== "completed"
        ? existing?.status || "pending"
        : existing?.previousStatus || "pending",
    createdAt: existing?.createdAt || Date.now(),
  };
  if (existing) tasks = tasks.map((item) => (item.id === id ? task : item));
  else tasks.unshift(task);
  persist(existing ? "Task updated." : "Task created.");
  taskDialog.close();
  $("#search").value = "";
  $("#subject-filter").value = "";
  activeDateFilter = "";
  setView("all");
  render();
  $("#new-task").focus();
});
$("#confirm-delete").addEventListener("click", () => {
  tasks = tasks.filter((task) => task.id !== pendingDeleteId);
  pendingDeleteId = null;
  deleteDialog.close();
  persist("Task deleted.");
  render();
  $("#new-task").focus();
});
$("#cancel-delete").addEventListener("click", () => deleteDialog.close());
deleteDialog.addEventListener("close", () => {
  pendingDeleteId = null;
});
["#new-task", "#empty-new-task"].forEach((id) =>
  $(id).addEventListener("click", () => openTaskForm()),
);
["#close-dialog", "#cancel-dialog"].forEach((id) =>
  $(id).addEventListener("click", () => taskDialog.close()),
);
document.querySelectorAll("[data-view]").forEach((button) =>
  button.addEventListener("click", (event) => {
    event.preventDefault();
    setView(button.dataset.view);
  }),
);
$("#search").addEventListener("input", renderTasks);
$("#sort").addEventListener("change", renderTasks);
function closeNavigation() {
  $("#sidebar").classList.remove("open");
  $("#mobile-overlay").hidden = true;
  $("#menu-button").setAttribute("aria-expanded", "false");
}
$("#menu-button").addEventListener("click", () => {
  if ($("#sidebar").classList.contains("open")) closeNavigation();
  else {
    $("#sidebar").classList.add("open");
    $("#mobile-overlay").hidden = false;
    $("#menu-button").setAttribute("aria-expanded", "true");
  }
});
$("#mobile-overlay").addEventListener("click", closeNavigation);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("#sidebar").classList.contains("open")) {
    closeNavigation();
    $("#menu-button").focus();
  }
});
// Daily planner and subject filters.
document.querySelectorAll("[data-date-filter]").forEach((button) =>
  button.addEventListener("click", () => {
    const key = button.dataset.dateFilter;
    activeDateFilter = activeDateFilter === key ? "" : key;
    $("#search").value = "";
    $("#subject-filter").value = "";
    setView("all");
    $("#tasks-heading").scrollIntoView({ block: "start", behavior: "smooth" });
  }),
);
function clearDateFilter() {
  activeDateFilter = "";
  renderPlanner();
  renderTasks();
}
$("#clear-date-filter").addEventListener("click", clearDateFilter);
$("#remove-date-filter").addEventListener("click", clearDateFilter);
$("#subject-filter").addEventListener("change", renderTasks);

// Focus sessions persist separately from tasks. The target timestamp avoids clock drift.
const FOCUS_KEY = "taskaro.focus.v1";
function freshFocus() {
  return {
    duration: 25,
    taskId: "",
    remaining: 1500,
    endAt: null,
    started: false,
    history: [],
  };
}
function loadFocus() {
  try {
    const saved = JSON.parse(localStorage.getItem(FOCUS_KEY) || "null");
    if (
      !saved ||
      !Number.isInteger(saved.duration) ||
      saved.duration < 1 ||
      saved.duration > 180 ||
      !Number.isFinite(saved.remaining)
    )
      return freshFocus();
    return {
      ...freshFocus(),
      ...saved,
      history: Array.isArray(saved.history) ? saved.history : [],
    };
  } catch {
    return freshFocus();
  }
}
let focusState = loadFocus();
function saveFocus() {
  try {
    localStorage.setItem(FOCUS_KEY, JSON.stringify(focusState));
  } catch {
    notify("Focus timer is available for this session only.", "warning");
  }
}
function focusSeconds(now = Date.now()) {
  return focusState.endAt
    ? Math.max(0, Math.ceil((focusState.endAt - now) / 1000))
    : Math.max(0, focusState.remaining);
}
function renderFocusOptions() {
  const select = $("#focus-task");
  const options = tasks.filter(
    (task) => task.status !== "completed" || task.id === focusState.taskId,
  );
  const independent = document.createElement("option");
  independent.value = "";
  independent.textContent = "Independent study";
  select.replaceChildren(independent);
  for (const task of options) {
    const option = document.createElement("option");
    option.value = task.id;
    option.textContent = task.title;
    select.append(option);
  }
  if (
    focusState.taskId &&
    !options.some((task) => task.id === focusState.taskId)
  ) {
    const option = document.createElement("option");
    option.value = focusState.taskId;
    option.textContent = "Deleted task (focus session)";
    select.append(option);
  }
  select.value = focusState.taskId;
  $("#focus-duration").value = String(focusState.duration);
  renderFocus();
}
function renderFocus() {
  const remaining = focusSeconds();
  const running = !!focusState.endAt;
  $("#focus-clock").textContent =
    String(Math.floor(remaining / 60)).padStart(2, "0") +
    ":" +
    String(remaining % 60).padStart(2, "0");
  $("#focus-state").textContent = running
    ? "Focusing"
    : focusState.started
      ? "Paused"
      : remaining === 0
        ? "Session completed"
        : "Ready to study";
  const start = $("#focus-start");
  const icon = document.createElement("i");
  icon.className = running ? "bi bi-pause-fill" : "bi bi-play-fill";
  icon.setAttribute("aria-hidden", "true");
  start.replaceChildren(
    icon,
    document.createTextNode(
      running ? " Pause" : focusState.started ? " Resume" : " Start",
    ),
  );
  $("#focus-duration").disabled = focusState.started;
  $("#focus-task").disabled = focusState.started;
  const progress = Math.min(
    100,
    Math.max(0, Math.round((1 - remaining / (focusState.duration * 60)) * 100)),
  );
  $("#focus-progress").style.width = progress + "%";
  $(".focus-track").setAttribute("aria-valuenow", progress);
  const today = focusState.history.filter(
    (session) => session.date === localDate(),
  );
  const minutes = today.reduce(
    (total, session) => total + (Number(session.minutes) || 0),
    0,
  );
  $("#focus-summary").textContent =
    `${minutes} min focused today · ${today.length} completed session${today.length === 1 ? "" : "s"}`;
}
function tickFocus() {
  if (focusState.endAt && focusSeconds() === 0) {
    const finishedAt = new Date(focusState.endAt);
    const date = [
      finishedAt.getFullYear(),
      String(finishedAt.getMonth() + 1).padStart(2, "0"),
      String(finishedAt.getDate()).padStart(2, "0"),
    ].join("-");
    focusState.history.push({
      date,
      minutes: focusState.duration,
      taskId: focusState.taskId,
    });
    focusState.endAt = null;
    focusState.remaining = 0;
    focusState.started = false;
    saveFocus();
    notify(
      "Your focus session is complete. Time for a short break!",
      "success",
      "Well done!",
    );
  }
  renderFocus();
}
function selectFocusTask(id) {
  tickFocus();
  if (focusState.started && focusState.taskId !== id) {
    notify(
      "Finish or reset the current session before selecting another task.",
      "warning",
    );
  } else if (!focusState.started) {
    focusState.taskId = id;
    focusState.remaining = focusState.duration * 60;
    saveFocus();
    renderFocusOptions();
  }
  $("#focus-panel").scrollIntoView({ block: "center", behavior: "smooth" });
  $("#focus-start").focus();
}
$("#focus-start").addEventListener("click", () => {
  tickFocus();
  if (focusState.endAt) {
    focusState.remaining = focusSeconds();
    focusState.endAt = null;
  } else {
    if (!focusState.started || focusState.remaining <= 0)
      focusState.remaining = focusState.duration * 60;
    focusState.started = true;
    focusState.endAt = Date.now() + focusState.remaining * 1000;
  }
  saveFocus();
  renderFocus();
});
$("#focus-reset").addEventListener("click", () => {
  focusState.endAt = null;
  focusState.started = false;
  focusState.remaining = focusState.duration * 60;
  saveFocus();
  renderFocus();
});
$("#focus-duration").addEventListener("change", () => {
  focusState.duration = Number($("#focus-duration").value);
  focusState.remaining = focusState.duration * 60;
  saveFocus();
  renderFocus();
});
$("#focus-task").addEventListener("change", () => {
  focusState.taskId = $("#focus-task").value;
  focusState.remaining = focusState.duration * 60;
  saveFocus();
  renderFocus();
});
setInterval(tickFocus, 1000);
let lastPlannerDate = localDate();
setInterval(() => {
  if (localDate() !== lastPlannerDate) {
    lastPlannerDate = localDate();
    renderPlanner();
    renderTasks();
  }
}, 30000);

$("#today-label").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
render();
tickFocus();
if (storageError)
  notify("Saved tasks could not be loaded. Showing sample tasks.");
