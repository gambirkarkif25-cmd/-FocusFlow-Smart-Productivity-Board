const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("categoryInput");
const priorityInput = document.getElementById("priorityInput");
const dateInput = document.getElementById("dateInput");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const highPriorityTasks = document.getElementById("highPriorityTasks");
const overdueTasks = document.getElementById("overdueTasks");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");

const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const completeAllBtn = document.getElementById("completeAllBtn");
const themeBtn = document.getElementById("themeBtn");

let tasks = JSON.parse(localStorage.getItem("focusflow_tasks")) || [];
let currentFilter = "all";
let searchText = "";

function createId() {
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

function saveTasks() {
  localStorage.setItem("focusflow_tasks", JSON.stringify(tasks));
}

function todayString() {
  return new Date().toISOString().split("T")[0];
}

function isOverdue(task) {
  return task.dueDate && task.dueDate < todayString() && !task.completed;
}

function formatDate(date) {
  if (!date) return "No date";
  const options = { month: "short", day: "numeric", year: "numeric" };
  return new Date(date + "T00:00:00").toLocaleDateString(undefined, options);
}

function getFilteredTasks() {
  return tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchText.toLowerCase());

    if (!matchesSearch) return false;

    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    if (currentFilter === "today") return task.dueDate === todayString();
    if (currentFilter === "high") return task.priority === "High";

    return true;
  });
}

function renderTasks() {
  const filteredTasks = getFilteredTasks();

  taskList.innerHTML = "";

  filteredTasks.forEach(task => {
    const li = document.createElement("li");

    li.className = `task-card ${task.completed ? "completed" : ""}`;
    li.draggable = true;
    li.dataset.id = task.id;

    li.innerHTML = `
      <button class="check-btn" data-action="toggle" title="Mark complete"></button>

      <div class="task-content">
        <p class="task-title">${task.title}</p>

        <div class="task-meta">
          <span class="badge">${task.category}</span>
          <span class="badge priority-${task.priority.toLowerCase()}">${task.priority}</span>
          <span class="badge ${isOverdue(task) ? "overdue" : ""}">
            ${isOverdue(task) ? "Overdue: " : "Due: "} ${formatDate(task.dueDate)}
          </span>
        </div>
      </div>

      <div class="task-actions">
        <button class="icon-btn" data-action="edit" title="Edit task">✏️</button>
        <button class="icon-btn" data-action="delete" title="Delete task">🗑️</button>
      </div>
    `;

    taskList.appendChild(li);
  });

  emptyState.style.display = filteredTasks.length === 0 ? "block" : "none";

  updateStats();
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const high = tasks.filter(task => task.priority === "High" && !task.completed).length;
  const overdue = tasks.filter(task => isOverdue(task)).length;

  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalTasks.textContent = total;
  completedTasks.textContent = completed;
  highPriorityTasks.textContent = high;
  overdueTasks.textContent = overdue;

  progressPercent.textContent = `${progress}%`;
  progressFill.style.width = `${progress}%`;
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = taskInput.value.trim();

  if (!title) return;

  const newTask = {
    id: createId(),
    title,
    category: categoryInput.value,
    priority: priorityInput.value,
    dueDate: dateInput.value,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();

  taskForm.reset();
  priorityInput.value = "Medium";
});

taskList.addEventListener("click", event => {
  const button = event.target.closest("button");
  const card = event.target.closest(".task-card");

  if (!button || !card) return;

  const action = button.dataset.action;
  const taskId = card.dataset.id;

  if (action === "toggle") {
    tasks = tasks.map(task => {
      if (task.id === taskId) {
        return { ...task, completed: !task.completed };
      }
      return task;
    });
  }

  if (action === "delete") {
    tasks = tasks.filter(task => task.id !== taskId);
  }

  if (action === "edit") {
    const task = tasks.find(task => task.id === taskId);
    const updatedTitle = prompt("Edit your task:", task.title);

    if (updatedTitle !== null && updatedTitle.trim() !== "") {
      tasks = tasks.map(task => {
        if (task.id === taskId) {
          return { ...task, title: updatedTitle.trim() };
        }
        return task;
      });
    }
  }

  saveTasks();
  renderTasks();
});

searchInput.addEventListener("input", event => {
  searchText = event.target.value;
  renderTasks();
});

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    currentFilter = button.dataset.filter;
    renderTasks();
  });
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
});

completeAllBtn.addEventListener("click", () => {
  tasks = tasks.map(task => ({ ...task, completed: true }));
  saveTasks();
  renderTasks();
});

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light");

  const isLight = document.body.classList.contains("light");
  themeBtn.textContent = isLight ? "☀️" : "🌙";

  localStorage.setItem("focusflow_theme", isLight ? "light" : "dark");
});

function loadTheme() {
  const theme = localStorage.getItem("focusflow_theme");

  if (theme === "light") {
    document.body.classList.add("light");
    themeBtn.textContent = "☀️";
  } else {
    themeBtn.textContent = "🌙";
  }
}

/* Drag and drop reorder */
let draggedTaskId = null;

taskList.addEventListener("dragstart", event => {
  const card = event.target.closest(".task-card");
  if (!card) return;

  draggedTaskId = card.dataset.id;

  setTimeout(() => {
    card.classList.add("dragging");
  }, 0);
});

taskList.addEventListener("dragend", () => {
  const draggingCard = document.querySelector(".dragging");
  if (draggingCard) draggingCard.classList.remove("dragging");

  const visibleIds = Array.from(taskList.querySelectorAll(".task-card"))
    .map(card => card.dataset.id);

  const visibleTasks = visibleIds.map(id => tasks.find(task => task.id === id));
  const hiddenTasks = tasks.filter(task => !visibleIds.includes(task.id));

  tasks = [...visibleTasks, ...hiddenTasks];

  saveTasks();
  renderTasks();

  draggedTaskId = null;
});

taskList.addEventListener("dragover", event => {
  event.preventDefault();

  const afterElement = getDragAfterElement(taskList, event.clientY);
  const dragging = document.querySelector(".dragging");

  if (!dragging) return;

  if (afterElement == null) {
    taskList.appendChild(dragging);
  } else {
    taskList.insertBefore(dragging, afterElement);
  }
});

function getDragAfterElement(container, y) {
  const draggableElements = [
    ...container.querySelectorAll(".task-card:not(.dragging)")
  ];

  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;

    if (offset < 0 && offset > closest.offset) {
      return {
        offset,
        element: child
      };
    } else {
      return closest;
    }
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

loadTheme();
renderTasks();