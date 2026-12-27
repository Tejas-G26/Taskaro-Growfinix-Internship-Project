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
      [task.title, task.description, task.category]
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
  renderTasks();
}
function setView(view) {
  activeView = view;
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
  const task = {
    id: existing?.id || makeId(),
    title,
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
$("#today-label").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
render();
if (storageError)
  notify("Saved tasks could not be loaded. Showing sample tasks.");
