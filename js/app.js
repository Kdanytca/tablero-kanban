// ============================================
// 1. ESTADO INICIAL
// ============================================
let tareas = [
    { id: Date.now() + 1, titulo: "Diseñar estructura HTML", prioridad: "Alta", estado: "pendiente" },
    { id: Date.now() + 2, titulo: "Implementar Drag & Drop", prioridad: "Media", estado: "progreso" },
    { id: Date.now() + 3, titulo: "Guardar en LocalStorage", prioridad: "Media", estado: "progreso" },
    { id: Date.now() + 4, titulo: "Revisar diseño responsive", prioridad: "Baja", estado: "completada" }
];

// Estado de filtros
let currentFilter = "all";
let searchTerm = "";

// Referencias DOM
const colPendiente = document.getElementById('col-pendiente');
const colProgreso = document.getElementById('col-progreso');
const colCompletada = document.getElementById('col-completada');
const addBtn = document.getElementById('addTaskBtn');
const taskTitleInput = document.getElementById('taskTitle');
const taskPrioritySelect = document.getElementById('taskPriority');
const searchInput = document.getElementById('searchInput');
const filterChips = document.querySelectorAll('.filter-chip');
const themeToggle = document.getElementById('themeToggle');
const statsBtn = document.getElementById('statsBtn');
const statsPanel = document.getElementById('statsPanel');
const modalOverlay = document.getElementById('modalOverlay');
const modalInput = document.getElementById('modalInput');
const modalCancel = document.getElementById('modalCancel');
const modalConfirm = document.getElementById('modalConfirm');

let dragSourceId = null;
let editTaskId = null;

// ============================================
// 2. TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = "info") {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    toast.innerHTML = `
                <span>${icons[type] || 'ℹ️'}</span>
                <span>${message}</span>
            `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// 3. MODAL
// ============================================
function openModal(title, value, onConfirm) {
    document.getElementById('modalTitle').textContent = title;
    modalInput.value = value;
    modalOverlay.classList.add('active');

    const confirmHandler = () => {
        const newValue = modalInput.value.trim();
        if (newValue) {
            onConfirm(newValue);
            closeModal();
        } else {
            showToast('El título no puede estar vacío', 'warning');
        }
    };

    modalConfirm.onclick = confirmHandler;
    modalCancel.onclick = closeModal;

    modalInput.onkeypress = (e) => {
        if (e.key === 'Enter') confirmHandler();
    };
}

function closeModal() {
    modalOverlay.classList.remove('active');
    editTaskId = null;
}

// ============================================
// 4. FUNCIONES AUXILIARES
// ============================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getPrioridadClass(prioridad) {
    switch (prioridad) {
        case 'Alta': return 'high';
        case 'Media': return 'medium';
        case 'Baja': return 'low';
        default: return 'low';
    }
}

function getPrioridadIcon(prioridad) {
    switch (prioridad) {
        case 'Alta': return '🔴';
        case 'Media': return '🟡';
        case 'Baja': return '🟢';
        default: return '🟢';
    }
}

function filtrarTareas(tareasArray) {
    return tareasArray.filter(tarea => {
        // Filtro por prioridad
        if (currentFilter !== 'all' && tarea.prioridad !== currentFilter) return false;
        // Filtro por búsqueda
        if (searchTerm && !tarea.titulo.toLowerCase().includes(searchTerm.toLowerCase())) return false;
        return true;
    });
}

// ============================================
// 5. DRAG & DROP
// ============================================
function handleDragStart(e) {
    const tarjeta = e.target.closest('.task-card');
    if (!tarjeta) return;
    dragSourceId = parseInt(tarjeta.getAttribute('data-id'));
    e.dataTransfer.setData('text/plain', dragSourceId);
    tarjeta.classList.add('dragging');
}

function handleDragEnd(e) {
    const tarjeta = e.target.closest('.task-card');
    if (tarjeta) tarjeta.classList.remove('dragging');
    dragSourceId = null;
}

function configurarColumnasDrag() {
    const columnas = [colPendiente, colProgreso, colCompletada];

    columnas.forEach(col => {
        col.addEventListener('dragover', (e) => {
            e.preventDefault();
            col.classList.add('drag-over');
        });

        col.addEventListener('dragleave', () => {
            col.classList.remove('drag-over');
        });

        col.addEventListener('drop', (e) => {
            e.preventDefault();
            col.classList.remove('drag-over');
            const newStatus = col.getAttribute('data-status');
            if (dragSourceId !== null) {
                moverTarea(dragSourceId, newStatus);
            }
        });
    });
}

function moverTarea(id, nuevoEstado) {
    const tareaIndex = tareas.findIndex(t => t.id === id);
    if (tareaIndex !== -1 && tareas[tareaIndex].estado !== nuevoEstado) {
        const oldStatus = tareas[tareaIndex].estado;
        tareas[tareaIndex].estado = nuevoEstado;
        guardarEnLocalStorage();
        renderizarTablero();

        const statusNames = { pendiente: 'Pendiente', progreso: 'En Progreso', completada: 'Completada' };
        showToast(`Tarea movida a "${statusNames[nuevoEstado]}"`, 'success');
    }
}

// ============================================
// 6. CREAR TARJETA
// ============================================
function crearTarjeta(tarea) {
    const div = document.createElement('div');
    const prioridadClass = getPrioridadClass(tarea.prioridad);
    const prioridadIcon = getPrioridadIcon(tarea.prioridad);

    div.className = `task-card task-card--${prioridadClass}`;
    div.setAttribute('draggable', 'true');
    div.setAttribute('data-id', tarea.id);

    div.innerHTML = `
                <div class="task-card__header">
                    <h3 class="task-card__title">${escapeHtml(tarea.titulo)}</h3>
                    <div class="task-card__actions">
                        <button class="task-card__edit" data-id="${tarea.id}" title="Editar">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-card__delete" data-id="${tarea.id}" title="Eliminar">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
                <div class="task-card__priority">
                    ${prioridadIcon} ${tarea.prioridad} prioridad
                </div>
            `;

    div.addEventListener('dragstart', handleDragStart);
    div.addEventListener('dragend', handleDragEnd);

    const editBtn = div.querySelector('.task-card__edit');
    const deleteBtn = div.querySelector('.task-card__delete');

    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        editarTarea(tarea.id);
    });

    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        eliminarTarea(tarea.id);
    });

    return div;
}

// ============================================
// 7. RENDERIZAR TABLERO
// ============================================
function renderizarTablero() {
    colPendiente.innerHTML = '';
    colProgreso.innerHTML = '';
    colCompletada.innerHTML = '';

    let pendingCount = 0, progressCount = 0, completedCount = 0;

    const tareasFiltradas = filtrarTareas(tareas);

    tareasFiltradas.forEach(tarea => {
        const tarjeta = crearTarjeta(tarea);

        if (tarea.estado === 'pendiente') {
            colPendiente.appendChild(tarjeta);
            pendingCount++;
        } else if (tarea.estado === 'progreso') {
            colProgreso.appendChild(tarjeta);
            progressCount++;
        } else if (tarea.estado === 'completada') {
            colCompletada.appendChild(tarjeta);
            completedCount++;
        }
    });

    // Actualizar contadores
    document.getElementById('pendingCount').innerText = `${pendingCount} tarea${pendingCount !== 1 ? 's' : ''}`;
    document.getElementById('progressCount').innerText = `${progressCount} tarea${progressCount !== 1 ? 's' : ''}`;
    document.getElementById('completedCount').innerText = `${completedCount} tarea${completedCount !== 1 ? 's' : ''}`;

    // Actualizar estadísticas
    actualizarEstadisticas();
}

function actualizarEstadisticas() {
    const pending = tareas.filter(t => t.estado === 'pendiente').length;
    const progress = tareas.filter(t => t.estado === 'progreso').length;
    const completed = tareas.filter(t => t.estado === 'completada').length;
    const total = tareas.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById('statPending').innerText = pending;
    document.getElementById('statProgress').innerText = progress;
    document.getElementById('statCompleted').innerText = completed;
    document.getElementById('statPercent').innerText = `${percent}%`;
    document.getElementById('statProgressFill').style.width = `${percent}%`;
}

// ============================================
// 8. CRUD OPERACIONES
// ============================================
function agregarTarea() {
    const titulo = taskTitleInput.value.trim();

    if (!titulo) {
        showToast('Por favor ingresa un título para la tarea', 'warning');
        return;
    }

    const prioridad = taskPrioritySelect.value;
    const nuevaTarea = {
        id: Date.now(),
        titulo: titulo,
        prioridad: prioridad,
        estado: 'pendiente'
    };

    tareas.push(nuevaTarea);
    guardarEnLocalStorage();
    renderizarTablero();
    taskTitleInput.value = '';
    taskPrioritySelect.value = 'Media';

    showToast(`Tarea "${titulo}" creada con éxito`, 'success');
}

function editarTarea(id) {
    const tarea = tareas.find(t => t.id === id);
    if (!tarea) return;

    editTaskId = id;
    openModal('Editar tarea', tarea.titulo, (nuevoTitulo) => {
        tarea.titulo = nuevoTitulo;
        guardarEnLocalStorage();
        renderizarTablero();
        showToast('Tarea actualizada', 'success');
    });
}

function eliminarTarea(id) {
    const tarea = tareas.find(t => t.id === id);
    if (confirm(`¿Eliminar la tarea "${tarea?.titulo}"?`)) {
        tareas = tareas.filter(t => t.id !== id);
        guardarEnLocalStorage();
        renderizarTablero();
        showToast('Tarea eliminada', 'info');
    }
}

// ============================================
// 9. LOCALSTORAGE Y TEMA OSCURO
// ============================================
function guardarEnLocalStorage() {
    localStorage.setItem('kanban_tareas', JSON.stringify(tareas));
}

function cargarDesdeLocalStorage() {
    const data = localStorage.getItem('kanban_tareas');
    if (data) {
        tareas = JSON.parse(data);
    } else {
        guardarEnLocalStorage();
    }

    // Cargar tema - MODO OSCURO POR DEFECTO
    const savedTheme = localStorage.getItem('kanban_theme');
    if (savedTheme === 'light') {
        document.documentElement.removeAttribute('data-theme');
        updateThemeIcon(false);
    } else {
        // Si no hay tema guardado o es dark, activar modo oscuro
        document.documentElement.setAttribute('data-theme', 'dark');
        updateThemeIcon(true);
        localStorage.setItem('kanban_theme', 'dark');
    }
}

function updateThemeIcon(isDark) {
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');
    if (isDark) {
        themeIcon.className = 'fas fa-sun';
        themeText.textContent = 'Modo claro';
    } else {
        themeIcon.className = 'fas fa-moon';
        themeText.textContent = 'Modo oscuro';
    }
}

function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('kanban_theme', 'light');
        updateThemeIcon(false);
        showToast('Modo claro activado', 'info');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('kanban_theme', 'dark');
        updateThemeIcon(true);
        showToast('Modo oscuro activado', 'info');
    }
}

// ============================================
// 10. FILTROS Y BÚSQUEDA
// ============================================
function setupFilters() {
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentFilter = chip.getAttribute('data-filter');
            renderizarTablero();
            showToast(`Filtrando: ${currentFilter === 'all' ? 'todas las prioridades' : currentFilter}`, 'info');
        });
    });

    searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value;
        renderizarTablero();
    });
}

// ============================================
// 11. ESTADÍSTICAS
// ============================================
function setupStats() {
    let statsVisible = false;
    statsBtn.addEventListener('click', () => {
        statsVisible = !statsVisible;
        if (statsVisible) {
            statsPanel.classList.add('active');
            actualizarEstadisticas();
        } else {
            statsPanel.classList.remove('active');
        }
    });
}

// ============================================
// 12. INICIALIZACIÓN
// ============================================
function init() {
    cargarDesdeLocalStorage();
    renderizarTablero();
    configurarColumnasDrag();
    setupFilters();
    setupStats();

    addBtn.addEventListener('click', agregarTarea);
    themeToggle.addEventListener('click', toggleTheme);

    taskTitleInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') agregarTarea();
    });
}

init();