(function () {
  'use strict';

  const todosStorageKey = 'todos';

  function saveTodos(todos) {
    localStorage.setItem(
      todosStorageKey,
      JSON.stringify(
        todos.map((todo) => ({
          id: todo.id,
          title: todo.title(),
          completed: todo.completed(),
        })),
      ),
    );
  }

  function TodoViewModel(todo, onChange, onRemove, onEdit) {
    this.id = todo.id;
    this.title = ko.observable(todo.title);
    this.completed = ko.observable(todo.completed);
    this.isEditing = ko.observable(false);
    this.draftTitle = ko.observable(todo.title);
    this.onRemove = onRemove;
    this.onEdit = onEdit;

    this.title.subscribe(onChange);
    this.completed.subscribe(onChange);
  }

  TodoViewModel.prototype.toggleTodo = function () {
    this.completed(!this.completed());
  };

  TodoViewModel.prototype.editTodo = function (_, event) {
    this.draftTitle(this.title());
    this.onEdit(this);
    const input = event.currentTarget
      .closest('li')
      .querySelector('.edit-input');
    setTimeout(() => input.focus(), 0);
  };

  TodoViewModel.prototype.saveTodo = function () {
    const title = this.draftTitle().trim();
    if (!title) {
      alert('Todo title cannot be empty.');
      return;
    }

    this.title(title);
    this.isEditing(false);
  };

  TodoViewModel.prototype.cancelEdit = function () {
    this.isEditing(false);
    this.draftTitle(this.title());
  };

  TodoViewModel.prototype.onEditKeydown = function (_, event) {
    if (event.key === 'Enter') {
      this.saveTodo();
      return false;
    }
    if (event.key === 'Escape') {
      this.cancelEdit();
      return false;
    }
    return true;
  };

  TodoViewModel.prototype.deleteTodo = function () {
    this.onRemove(this);
  };

  function AppViewModel() {
    this.newTodoTitle = ko.observable('');
    this.currentFilter = ko.observable('all');
    this.isUploading = ko.observable(false);
    this.uploadStatus = ko.observable('');
    this.todos = ko.observableArray([]);
    this.filteredTodos = ko.pureComputed(() => {
      const filter = this.currentFilter();
      return this.todos().filter((todo) => {
        if (filter === 'active') {
          return !todo.completed();
        }
        if (filter === 'completed') {
          return todo.completed();
        }
        return true;
      });
    });

    this.addTodo = this.addTodo.bind(this);
    this.onAddKeydown = this.onAddKeydown.bind(this);
    this.loadTodos();
  }

  AppViewModel.prototype.makeTodo = function (todo) {
    return new TodoViewModel(
      todo,
      () => saveTodos(this.todos()),
      (removedTodo) => {
        this.todos.remove(removedTodo);
        saveTodos(this.todos());
      },
      (editingTodo) => {
        this.todos().forEach((todo) => todo.isEditing(false));
        editingTodo.isEditing(true);
      },
    );
  };

  AppViewModel.prototype.loadTodos = function () {
    const savedTodos = localStorage.getItem(todosStorageKey);
    if (!savedTodos) {
      return;
    }

    try {
      const parsedTodos = JSON.parse(savedTodos);
      if (!Array.isArray(parsedTodos)) {
        throw new Error('Saved todos must be an array.');
      }

      const validTodos = parsedTodos.filter(
        (todo) =>
          todo &&
          (typeof todo.id === 'string' || typeof todo.id === 'number') &&
          typeof todo.title === 'string' &&
          typeof todo.completed === 'boolean',
      );
      this.todos(validTodos.map((todo) => this.makeTodo(todo)));
    } catch (error) {
      console.error('Could not load saved todos.', error);
      localStorage.removeItem(todosStorageKey);
    }
  };

  AppViewModel.prototype.addTodo = function () {
    const title = this.newTodoTitle().trim();
    if (!title) {
      alert('Please enter a todo.');
      return;
    }

    this.todos.push(
      this.makeTodo({
        id: Date.now(),
        title,
        completed: false,
      }),
    );
    saveTodos(this.todos());
    this.newTodoTitle('');
  };

  AppViewModel.prototype.onAddKeydown = function (_, event) {
    if (event.key === 'Enter') {
      this.addTodo();
      return false;
    }
    return true;
  };

  AppViewModel.prototype.uploadTodos = async function () {
    if (this.isUploading()) return;

    this.isUploading(true);

    try {
      const todosData = this.todos().map((todo) => ({
        id: todo.id,
        title: todo.title(),
        completed: todo.completed(),
      }));

      const response = await fetch('http://localhost:3000/api/todos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(todosData),
      });

      if (!response.ok) {
        throw new Error('Upload failed.');
      }

      alert('Upload successful!');
    } catch (error) {
      console.error(error);
      alert('Upload failed!');
    } finally {
      this.isUploading(false);
    }
  };

  AppViewModel.prototype.downloadTodos = async function () {
    this.uploadStatus('Downloading...');

    try {
      const response = await fetch('http://localhost:3000/api/todos');

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const downloadedTodos = await response.json();

      if (!Array.isArray(downloadedTodos)) {
        throw new Error('Invalid todo data.');
      }

      this.todos(
        downloadedTodos.map((todo) => {
          if (
            !todo ||
            (typeof todo.id !== 'string' && typeof todo.id !== 'number') ||
            typeof todo.title !== 'string' ||
            typeof todo.completed !== 'boolean'
          ) {
            throw new Error('Invalid todo format.');
          }

          return this.makeTodo(todo);
        }),
      );

      saveTodos(this.todos());

      this.uploadStatus('Download successful!');
      alert('Download successful!');
    } catch (error) {
      console.error('Download error:', error);
      this.uploadStatus('Download failed!');
      alert('Download failed: ' + error.message);
    }
  };

  AppViewModel.prototype.setFilter = function (filter) {
    this.currentFilter(filter);
  };

  const todoBox = document.querySelector('.todo-box');
  if (!todoBox) {
    throw new Error('Could not find the todo app root element.');
  }
  ko.applyBindings(new AppViewModel(), todoBox);
})();
