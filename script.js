class TodoApp {
    constructor() {
        this.todos = JSON.parse(localStorage.getItem('todos')) || [];
        // 为已有任务添加默认优先级
        this.todos.forEach(todo => {
            if (!todo.priority) {
                todo.priority = 'medium';
            }
        });
        this.todoInput = document.getElementById('todoInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.emptyState = document.getElementById('emptyState');
        this.totalCount = document.getElementById('totalCount');
        this.completedCount = document.getElementById('completedCount');
        this.clearCompletedBtn = document.getElementById('clearCompleted');
        this.filterTabs = document.querySelectorAll('.filter-tab');
        this.themeToggle = document.getElementById('themeToggle');
        this.searchInput = document.getElementById('searchInput');
        this.clearSearchBtn = document.getElementById('clearSearch');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.exportBtn = document.getElementById('exportBtn');
        this.importBtn = document.getElementById('importBtn');
        this.importFile = document.getElementById('importFile');

        this.currentFilter = 'all';
        this.editingTodoId = null;
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.searchQuery = '';

        this.init();
    }

    init() {
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTodo();
            }
        });

        this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());

        this.filterTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        this.themeToggle.addEventListener('click', () => this.toggleTheme());

        this.searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.trim();
            this.clearSearchBtn.style.display = this.searchQuery ? 'flex' : 'none';
            this.renderTodos();
        });

        this.clearSearchBtn.addEventListener('click', () => {
            this.clearSearch();
        });

        this.exportBtn.addEventListener('click', () => this.exportTodos());
        this.importBtn.addEventListener('click', () => this.importFile.click());
        this.importFile.addEventListener('change', (e) => this.handleImport(e));

        this.initTheme();
        this.renderTodos();
        this.updateStats();
    }

    addTodo() {
        const text = this.todoInput.value.trim();

        if (text === '') {
            alert('请输入任务内容');
            return;
        }

        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            priority: this.prioritySelect.value,
            createdAt: new Date().toLocaleString('zh-CN')
        };

        this.todos.unshift(todo);
        this.saveTodos();
        this.renderTodos();
        this.updateStats();

        this.todoInput.value = '';
        this.todoInput.focus();
    }

    toggleTodo(id) {
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.renderTodos();
            this.updateStats();
        }
    }

    deleteTodo(id) {
        const index = this.todos.findIndex(todo => todo.id === id);
        if (index !== -1) {
            this.todos.splice(index, 1);
            this.saveTodos();
            this.renderTodos();
            this.updateStats();
        }
    }

    saveTodos() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }

    renderTodos() {
        const filteredTodos = this.getFilteredTodos();
        const completedCount = this.todos.filter(todo => todo.completed).length;

        if (filteredTodos.length === 0) {
            if (this.todos.length === 0) {
                this.todoList.innerHTML = `
                    <div class="empty-state" id="emptyState">
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M9 11l3 3L22 4"></path>
                            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path>
                        </svg>
                        <p>暂无任务，添加一个开始吧！</p>
                    </div>
                `;
            } else if (this.searchQuery) {
                this.todoList.innerHTML = `
                    <div class="empty-state" id="emptyState">
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                        <p>没有找到匹配的任务</p>
                    </div>
                `;
            } else {
                const emptyMessage = this.currentFilter === 'completed' ? '暂无已完成的任务' : '暂无未完成的任务';
                this.todoList.innerHTML = `
                    <div class="empty-state" id="emptyState">
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M9 11l3 3L22 4"></path>
                            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path>
                        </svg>
                        <p>${emptyMessage}</p>
                    </div>
                `;
            }
        } else {
            const todosHTML = filteredTodos.map(todo => {
                if (this.editingTodoId === todo.id) {
                    return `
                        <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                            <div class="todo-checkbox"></div>
                            <div class="priority-badge priority-${todo.priority}"></div>
                            <input type="text" class="edit-input" value="${this.escapeHtml(todo.text)}"
                                onkeypress="if(event.key==='Enter') todoApp.saveEdit(${todo.id}, this.value)"
                                onblur="todoApp.saveEdit(${todo.id}, this.value)"
                                onkeydown="if(event.key==='Escape') todoApp.cancelEdit()">
                            <span class="todo-date">${todo.createdAt}</span>
                            <button class="delete-btn" onclick="todoApp.deleteTodo(${todo.id})">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 6h18"></path>
                                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                                    <path d="M10 11v6"></path>
                                    <path d="M14 11v6"></path>
                                </svg>
                            </button>
                        </div>
                    `;
                } else {
                    return `
                        <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                            <div class="todo-checkbox" onclick="todoApp.toggleTodo(${todo.id})"></div>
                            <div class="priority-badge priority-${todo.priority}"></div>
                            <span class="todo-text" ondblclick="todoApp.editTodo(${todo.id})">${this.escapeHtml(todo.text)}</span>
                            <span class="todo-date">${todo.createdAt}</span>
                            <button class="delete-btn" onclick="todoApp.deleteTodo(${todo.id})">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 6h18"></path>
                                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                                    <path d="M10 11v6"></path>
                                    <path d="M14 11v6"></path>
                                </svg>
                            </button>
                        </div>
                    `;
                }
            }).join('');

            this.todoList.innerHTML = todosHTML;
        }

        this.clearCompletedBtn.style.display = completedCount > 0 ? 'block' : 'none';
    }

    updateStats() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => todo.completed).length;

        this.totalCount.textContent = `共 ${total} 项任务`;
        this.completedCount.textContent = `已完成 ${completed} 项`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    setFilter(filter) {
        this.currentFilter = filter;

        this.filterTabs.forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.filter === filter) {
                tab.classList.add('active');
            }
        });

        this.renderTodos();
    }

    getFilteredTodos() {
        let filtered = this.todos;

        // Apply filter
        switch (this.currentFilter) {
            case 'active':
                filtered = filtered.filter(todo => !todo.completed);
                break;
            case 'completed':
                filtered = filtered.filter(todo => todo.completed);
                break;
        }

        // Apply search
        if (this.searchQuery) {
            filtered = filtered.filter(todo =>
                todo.text.toLowerCase().includes(this.searchQuery.toLowerCase())
            );
        }

        return filtered;
    }

    clearCompleted() {
        if (confirm('确定要删除所有已完成的任务吗？')) {
            this.todos = this.todos.filter(todo => !todo.completed);
            this.saveTodos();
            this.renderTodos();
            this.updateStats();
        }
    }

    editTodo(id) {
        this.editingTodoId = id;
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            this.renderTodos();
            const editInput = document.querySelector(`[data-id="${id}"] .edit-input`);
            if (editInput) {
                editInput.focus();
                editInput.select();
            }
        }
    }

    saveEdit(id, newText) {
        const todo = this.todos.find(todo => todo.id === id);
        if (todo && newText.trim()) {
            todo.text = newText.trim();
            todo.updatedAt = new Date().toLocaleString('zh-CN');
            this.saveTodos();
        }
        this.editingTodoId = null;
        this.renderTodos();
        this.updateStats();
    }

    cancelEdit() {
        this.editingTodoId = null;
        this.renderTodos();
    }

    initTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        localStorage.setItem('theme', this.currentTheme);
    }

    clearSearch() {
        this.searchQuery = '';
        this.searchInput.value = '';
        this.clearSearchBtn.style.display = 'none';
        this.renderTodos();
    }

    exportTodos() {
        const dataStr = JSON.stringify(this.todos, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `todos_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }

    handleImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTodos = JSON.parse(e.target.result);

                if (!Array.isArray(importedTodos)) {
                    throw new Error('Invalid file format');
                }

                // Validate and clean imported data
                const validTodos = importedTodos.filter(todo => {
                    return todo.text && typeof todo.text === 'string';
                }).map(todo => ({
                    id: todo.id || Date.now() + Math.random(),
                    text: todo.text,
                    completed: Boolean(todo.completed),
                    priority: todo.priority || 'medium',
                    createdAt: todo.createdAt || new Date().toLocaleString('zh-CN'),
                    updatedAt: todo.updatedAt || new Date().toLocaleString('zh-CN')
                }));

                if (validTodos.length === 0) {
                    alert('导入的文件中没有有效的任务');
                    return;
                }

                // Ask user whether to merge or replace
                const action = this.todos.length > 0
                    ? confirm(`检测到 ${this.todos.length} 个现有任务和 ${validTodos.length} 个导入任务。\n\n点击"确定"合并任务，点击"取消"替换任务。`)
                        ? 'merge'
                        : 'replace'
                    : 'replace';

                if (action === 'merge') {
                    this.todos = [...this.todos, ...validTodos];
                } else {
                    this.todos = validTodos;
                }

                // Sort by creation date (newest first)
                this.todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

                this.saveTodos();
                this.renderTodos();
                this.updateStats();

                alert(`成功导入 ${validTodos.length} 个任务！`);
            } catch (error) {
                alert('导入失败：文件格式错误或损坏');
                console.error('Import error:', error);
            }
        };

        reader.readAsText(file);
        // Reset file input
        event.target.value = '';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.todoApp = new TodoApp();
});