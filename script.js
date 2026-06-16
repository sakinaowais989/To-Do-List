(function() {
    // ----- state -----
    let tasks = [];
    let editingId = null;

    // ----- DOM refs -----
    const taskListEl = document.getElementById('taskList');
    const taskInput = document.getElementById('taskInput');
    const addBtn = document.getElementById('addTaskBtn');
    const taskCounter = document.getElementById('taskCounter');
    const pendingCount = document.getElementById('pendingCount');
    const doneCount = document.getElementById('doneCount');
    const totalCount = document.getElementById('totalCount');

    // ----- localStorage -----
    function loadTasks() {
        try {
            const stored = localStorage.getItem('taskflow_tasks');
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) tasks = parsed;
            }
        } catch (_) {}
    }

    function saveTasks() {
        localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
    }

    function generateId() {
        return Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    }

    // ----- render -----
    function render() {
        // clear
        while (taskListEl.firstChild) {
            taskListEl.removeChild(taskListEl.firstChild);
        }

        if (tasks.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'empty-state';
            empty.innerHTML = `
                <i class="fas fa-inbox" style="font-size: 2.5rem; opacity: 0.3;"></i>
                <p>No tasks yet. Add one above!</p>
            `;
            taskListEl.appendChild(empty);
            updateStats();
            return;
        }

        // sort: pending first
        const sorted = [...tasks].sort((a, b) => {
            if (a.done !== b.done) return a.done ? 1 : -1;
            return (a.id || '').localeCompare(b.id || '');
        });

        for (const task of sorted) {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.dataset.taskId = task.id;

            const isEditing = (editingId === task.id);

            // text
            const textSpan = document.createElement('span');
            textSpan.className = 'task-text';
            if (isEditing) {
                textSpan.contentEditable = true;
                textSpan.classList.add('editing');
                textSpan.textContent = task.text;
                setTimeout(() => textSpan.focus(), 20);
            } else {
                textSpan.textContent = task.text;
                if (task.done) textSpan.classList.add('done-text');
            }

            // actions
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'task-actions';

            if (isEditing) {
                // Save
                const saveBtn = document.createElement('button');
                saveBtn.className = 'save-btn';
                saveBtn.innerHTML = '<i class="fas fa-check"></i>';
                saveBtn.setAttribute('aria-label', 'Save');
                saveBtn.type = 'button';
                saveBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const newText = textSpan.textContent.trim();
                    if (newText === '') {
                        alert('Task cannot be empty.');
                        return;
                    }
                    const idx = tasks.findIndex(t => t.id === task.id);
                    if (idx !== -1) {
                        tasks[idx].text = newText;
                        saveTasks();
                    }
                    editingId = null;
                    render();
                });

                // Cancel
                const cancelBtn = document.createElement('button');
                cancelBtn.className = 'cancel-btn';
                cancelBtn.innerHTML = '<i class="fas fa-times"></i>';
                cancelBtn.setAttribute('aria-label', 'Cancel');
                cancelBtn.type = 'button';
                cancelBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    editingId = null;
                    render();
                });

                actionsDiv.appendChild(saveBtn);
                actionsDiv.appendChild(cancelBtn);
            } else {
                // Toggle done
                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'toggle-btn';
                if (task.done) {
                    toggleBtn.classList.add('done-toggle');
                    toggleBtn.innerHTML = '<i class="fas fa-check-circle"></i>';
                } else {
                    toggleBtn.innerHTML = '<i class="far fa-circle"></i>';
                }
                toggleBtn.setAttribute('aria-label', task.done ? 'Mark pending' : 'Mark done');
                toggleBtn.type = 'button';
                toggleBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = tasks.findIndex(t => t.id === task.id);
                    if (idx !== -1) {
                        tasks[idx].done = !tasks[idx].done;
                        saveTasks();
                        render();
                    }
                });

                // Edit
                const editBtn = document.createElement('button');
                editBtn.className = 'edit-btn';
                editBtn.innerHTML = '<i class="fas fa-pen"></i>';
                editBtn.setAttribute('aria-label', 'Edit');
                editBtn.type = 'button';
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (editingId !== null && editingId !== task.id) {
                        editingId = null;
                    }
                    editingId = task.id;
                    render();
                });

                // Delete
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'delete-btn';
                deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>';
                deleteBtn.setAttribute('aria-label', 'Delete');
                deleteBtn.type = 'button';
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`Delete "${task.text}"?`)) {
                        tasks = tasks.filter(t => t.id !== task.id);
                        if (editingId === task.id) editingId = null;
                        saveTasks();
                        render();
                    }
                });

                actionsDiv.appendChild(toggleBtn);
                actionsDiv.appendChild(editBtn);
                actionsDiv.appendChild(deleteBtn);
            }

            li.appendChild(textSpan);
            li.appendChild(actionsDiv);

            // click on text toggles done (only if not editing)
            if (!isEditing) {
                textSpan.addEventListener('click', () => {
                    const idx = tasks.findIndex(t => t.id === task.id);
                    if (idx !== -1) {
                        tasks[idx].done = !tasks[idx].done;
                        saveTasks();
                        render();
                    }
                });
                textSpan.style.cursor = 'pointer';
            } else {
                textSpan.style.cursor = 'text';
            }

            taskListEl.appendChild(li);
        }

        updateStats();
    }

    // ----- update stats -----
    function updateStats() {
        const total = tasks.length;
        const done = tasks.filter(t => t.done).length;
        const pending = total - done;
        taskCounter.textContent = total;
        pendingCount.textContent = pending;
        doneCount.textContent = done;
        totalCount.textContent = total;
    }

    // ----- add task -----
    function addNewTask() {
        const raw = taskInput.value.trim();
        if (raw === '') {
            alert('Please enter a task.');
            taskInput.focus();
            return;
        }

        if (editingId !== null) editingId = null;

        const newTask = {
            id: generateId(),
            text: raw,
            done: false,
        };
        tasks.push(newTask);
        saveTasks();
        taskInput.value = '';
        taskInput.focus();
        render();
    }

    // ----- event listeners -----
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addNewTask();
        }
    });

    addBtn.addEventListener('click', (e) => {
        e.preventDefault();
        addNewTask();
    });

    // ----- init -----
    loadTasks();
    editingId = null;
    render();
})();