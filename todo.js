// Load tasks from localStorage when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadTasks();
    setMinDate();
});

function setMinDate() {
    const dateInput = document.getElementById('dateInput');
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
}

function addTask() {
    let task = document.getElementById("taskInput").value.trim();
    let date = document.getElementById("dateInput").value;
    let time = document.getElementById("timeInput").value;

    if (task === "") {
        alert("Please enter a task!");
        return;
    }

    let taskId = Date.now().toString();
    let li = createTaskElement(task, date, time, taskId, false);

    document.getElementById("taskList").appendChild(li);
    saveTaskToStorage(task, date, time, taskId, false);
    clearInputFields();
}

function createTaskElement(task, date, time, taskId, isCompleted) {
    let li = document.createElement("li");
    li.setAttribute('data-id', taskId);

    if (isCompleted) {
        li.classList.add("done");
    }

    let dueText = "";
    if (date || time) {
        dueText = `<div class="due">Due: ${formatDueDate(date, time)}</div>`;
    }

    li.innerHTML = `
        <span class="task-text" onclick="toggleDone(this)">${task}</span>
        ${dueText}
        <div class="task-actions">
            <span class="edit-btn" onclick="editTask(this)">✏️</span>
            <span class="delete-btn" onclick="deleteTask(this)">🗑️</span>
        </div>
    `;

    return li;
}

function formatDueDate(date, time) {
    if (date && time) {
        return `${date} at ${convertToAmPm(time)}`;
    } else if (date) {
        return date;
    } else if (time) {
        return `Today at ${convertToAmPm(time)}`;
    }
    return "";
}

function convertToAmPm(militaryTime) {
    if (!militaryTime) return "";

    let [hours, minutes] = militaryTime.split(':');
    hours = parseInt(hours);
    minutes = parseInt(minutes);

    let period = hours >= 12 ? 'PM' : 'AM';

    if (hours > 12) {
        hours = hours - 12;
    } else if (hours === 0) {
        hours = 12;
    }

    minutes = minutes < 10 ? '0' + minutes : minutes;

    return `${hours}:${minutes} ${period}`;
}

function toggleDone(el) {
    const li = el.parentElement;
    li.classList.toggle("done");
    const taskId = li.getAttribute('data-id');
    updateTaskInStorage(taskId, li.classList.contains("done"));
}

function editTask(btn) {
    const li = btn.closest('li');
    const taskText = li.querySelector('.task-text');
    const dueElement = li.querySelector('.due');

    const currentTask = taskText.textContent;
    let currentDate = '';
    let currentTime = '';

    if (dueElement) {
        const dueText = dueElement.textContent.replace('Due: ', '');
        if (dueText.includes(' at ')) {
            const parts = dueText.split(' at ');
            currentDate = parts[0];
            currentTime = parts[1].replace(' AM', '').replace(' PM', '');
        } else if (dueText.includes('Today at ')) {
            currentTime = dueText.replace('Today at ', '').replace(' AM', '').replace(' PM', '');
            currentDate = new Date().toISOString().split('T')[0];
        } else {
            currentDate = dueText;
        }
    }

    li.innerHTML = `
        <input type="text" class="edit-task-input" value="${currentTask}">
        <div class="row">
            <input type="date" class="edit-date-input" value="${currentDate}">
            <input type="time" class="edit-time-input" value="${convertToMilitaryTime(currentTime)}">
        </div>
        <div class="edit-actions">
            <button onclick="saveEdit(this)">Save</button>
            <button onclick="cancelEdit(this)">Cancel</button>
        </div>
    `;

    // Set min date for edit mode too
    const editDateInput = li.querySelector('.edit-date-input');
    const today = new Date().toISOString().split('T')[0];
    editDateInput.min = today;
}

function convertToMilitaryTime(regularTime) {
    if (!regularTime) return "";

    // Convert "2:30 PM" back to "14:30"
    let [timePart, period] = regularTime.split(' ');
    let [hours, minutes] = timePart.split(':');

    hours = parseInt(hours);
    minutes = parseInt(minutes);

    if (period === 'PM' && hours < 12) {
        hours += 12;
    } else if (period === 'AM' && hours === 12) {
        hours = 0;
    }

    hours = hours < 10 ? '0' + hours : hours;
    minutes = minutes < 10 ? '0' + minutes : minutes;

    return `${hours}:${minutes}`;
}

function saveEdit(btn) {
    const li = btn.closest('li');
    const taskId = li.getAttribute('data-id');
    const newTask = li.querySelector('.edit-task-input').value.trim();
    const newDate = li.querySelector('.edit-date-input').value;
    const newTime = li.querySelector('.edit-time-input').value;

    if (newTask === "") {
        alert("Task cannot be empty!");
        return;
    }

    const isCompleted = li.classList.contains("done");
    const newLi = createTaskElement(newTask, newDate, newTime, taskId, isCompleted);
    li.parentNode.replaceChild(newLi, li);

    updateTaskContentInStorage(taskId, newTask, newDate, newTime);
}

function cancelEdit(btn) {
    const li = btn.closest('li');
    const taskId = li.getAttribute('data-id');
    const tasks = getTasksFromStorage();
    const task = tasks.find(t => t.id === taskId);

    if (task) {
        const newLi = createTaskElement(task.text, task.date, task.time, taskId, task.completed);
        li.parentNode.replaceChild(newLi, li);
    }
}

function deleteTask(btn) {
    const li = btn.closest('li');
    const taskId = li.getAttribute('data-id');
    removeTaskFromStorage(taskId);
    li.remove();
}

// localStorage functions
function getTasksFromStorage() {
    return JSON.parse(localStorage.getItem('todoTasks') || '[]');
}

function saveTaskToStorage(task, date, time, taskId, completed) {
    const tasks = getTasksFromStorage();
    tasks.push({
        id: taskId,
        text: task,
        date: date,
        time: time,
        completed: completed
    });
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

function updateTaskInStorage(taskId, completed) {
    const tasks = getTasksFromStorage();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = completed;
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
    }
}

function updateTaskContentInStorage(taskId, newTask, newDate, newTime) {
    const tasks = getTasksFromStorage();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.text = newTask;
        task.date = newDate;
        task.time = newTime;
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
    }
}

function removeTaskFromStorage(taskId) {
    const tasks = getTasksFromStorage();
    const filteredTasks = tasks.filter(t => t.id !== taskId);
    localStorage.setItem('todoTasks', JSON.stringify(filteredTasks));
}

function loadTasks() {
    const tasks = getTasksFromStorage();
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = '';

    tasks.forEach(task => {
        const li = createTaskElement(task.text, task.date, task.time, task.id, task.completed);
        taskList.appendChild(li);
    });
}

function clearInputFields() {
    document.getElementById("taskInput").value = "";
    document.getElementById("dateInput").value = "";
    document.getElementById("timeInput").value = "";
}