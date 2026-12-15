// 1. Initialize Supabase Client
const SUPABASE_URL = 'https://lltlrxyawkwmhxzbktwy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_OXf3x-spj0_SOso1yyn9Ng_hCmU8paA';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 2. DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const taskList = document.getElementById('task-list');
const loadingMsg = document.getElementById('loading');
const filterBtns = document.querySelectorAll('.filter-btn');

let tasks = [];
let currentFilter = 'all';

// 3. Fetch Tasks (READ)
async function fetchTasks() {
  loadingMsg.style.display = 'block';
  const { data, error } = await db
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });

  loadingMsg.style.display = 'none';

  if (error) {
    console.error('Error fetching tasks:', error);
    loadingMsg.textContent = 'Failed to load tasks. Check API keys or RLS policies.';
    loadingMsg.style.display = 'block';
    return;
  }

  tasks = data;
  renderTasks();
}

// 4. Add New Task (CREATE)
taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  const priority = prioritySelect.value;

  if (!title) return;

  const { data, error } = await db
    .from('tasks')
    .insert([{ title, priority }])
    .select();

  if (error) {
    console.error('Error adding task:', error);
    return;
  }

  if (data) {
    tasks.unshift(data[0]);
    taskInput.value = '';
    renderTasks();
  }
});

// 5. Toggle Complete Status (UPDATE)
async function toggleTask(id, currentStatus) {
  const { error } = await db
    .from('tasks')
    .update({ is_completed: !currentStatus })
    .eq('id', id);

  if (!error) {
    tasks = tasks.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t);
    renderTasks();
  }
}

// 6. Delete Task (DELETE)
async function deleteTask(id) {
  const { error } = await db
    .from('tasks')
    .delete()
    .eq('id', id);

  if (!error) {
    tasks = tasks.filter(t => t.id !== id);
    renderTasks();
  }
}

// 7. Render UI
function renderTasks() {
  taskList.innerHTML = '';

  const filtered = tasks.filter(task => {
    if (currentFilter === 'pending') return !task.is_completed;
    if (currentFilter === 'completed') return task.is_completed;
    return true;
  });

  if (filtered.length === 0) {
    taskList.innerHTML = '<li class="status-msg">No tasks found.</li>';
    return;
  }

  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.is_completed ? 'completed' : ''}`;
    // Fixed: Wrapped ${task.id} in single quotes to support UUIDs
    li.innerHTML = `
      <div class="task-info" onclick="toggleTask('${task.id}', ${task.is_completed})">
        <input type="checkbox" ${task.is_completed ? 'checked' : ''} />
        <span>${escapeHTML(task.title)}</span>
        <span class="badge ${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
      </div>
      <button class="delete-btn" onclick="deleteTask('${task.id}')">Delete</button>
    `;
    taskList.appendChild(li);
  });
}

// Prevent XSS attacks (Fixed single-quote syntax error)
function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag]));
}

// Filter Button Events
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// Initial Load
fetchTasks();
