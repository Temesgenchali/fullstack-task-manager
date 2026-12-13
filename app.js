// 1. Initialize Supabase Client
const SUPABASE_URL = 'https://lltlrxyawkwmhxzbktwy.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsdGxyeHlhd2t3bWh4emJrdHd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxODk2MjUsImV4cCI6MjExMjc2NTYyNX0.PswfqPXgLH79dEiC-lGqUCzftTzG7MeN_EYeRHKXvVo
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
    loadingMsg.textContent = 'Failed to load tasks. Check API keys.';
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

  if (!error && data) {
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
    li.innerHTML = `
      <div class="task-info" onclick="toggleTask(${task.id}, ${task.is_completed})">
        <input type="checkbox" ${task.is_completed ? 'checked' : ''} />
        <span>${escapeHTML(task.title)}</span>
        <span class="badge ${task.priority}">${task.priority}</span>
      </div>
      <button class="delete-btn" onclick="deleteTask(${task.id})">Delete</button>
    `;
    taskList.appendChild(li);
  });
}

// Prevent XSS attacks
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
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
