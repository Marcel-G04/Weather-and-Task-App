/**
 * MODUŁ ZARZĄDZANIA ZADANIAMI
 * Obsługa tworzenia, edycji, usuwania i wyświetlania zadań
 * Komunikacja z API backendu
 */

// Globalna zmienna do przechowywania aktualnej listy zadań
let currentTasks = [];

/**
 * Pobiera listę wszystkich zadań zalogowanego użytkownika z API
 * Wysyła token autoryzacyjny w query param
 * 
 * BEZPIECZEŃSTWO:
 * - Token wysyłany w query param: ?token=abc123
 * - Backend weryfikuje token i zwraca tylko zadania tego użytkownika
 * @returns {Promise<Array>} Tablica wszystkich zadań
 */
async function fetchTasks() {
    const loader = document.getElementById('tasksLoader');
    
    // Wyświetlenie loadera
    if (loader) loader.style.display = 'block';

    try {
        // Sprawdzenie czy użytkownik jest zalogowany
        if (!authToken) {
            console.log('Użytkownik nie zalogowany - pomijam pobieranie zadań');
            if (loader) loader.style.display = 'none';
            return [];
        }

        // Wysłanie żądania do backendu z tokenem
        const response = await fetch(`/api/tasks?token=${encodeURIComponent(authToken)}`);

        if (!response.ok) {
            throw new Error('Nie udało się pobrać zadań');
        }

        // Pobranie danych z API
        const tasks = await response.json();
        currentTasks = tasks;

        // Wyświetlenie zadań w UI
        displayTasks(tasks);

        // Ukrycie loadera
        if (loader) loader.style.display = 'none';

        return tasks;
    } catch (error) {
        console.error('Błąd pobierania zadań:', error);
        showNotification('Nie udało się załadować zadań', 'error');

        // Ukrycie loadera
        if (loader) loader.style.display = 'none';

        return [];
    }
}

/**
 * Dodaje nowe zadanie na serwer
 * Wysyła token w query param dla autoryzacji
 * 
 * @param {string} title - Tytuł zadania
 * @param {string} description - Opis zadania
 */
async function addTask(title, description = '') {
    // Walidacja - sprawdzenie czy tytuł nie jest pusty
    if (title.trim().length === 0) {
        showNotification('Tytuł zadania nie może być pusty', 'error');
        return;
    }

    // Sprawdzenie czy użytkownik jest zalogowany
    if (!authToken) {
        showNotification('Zaloguj się aby dodać zadanie', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/tasks?token=${encodeURIComponent(authToken)}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: title.trim(),
                description: description.trim(),
                completed: false
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Zaloguj się aby dodać zadanie');
        }

        const newTask = await response.json();

        // Dodanie nowego zadania do lokalnej listy
        currentTasks.push(newTask);

        // Odświeżenie wyświetlania
        displayTasks(currentTasks);

        // Wyświetlenie powiadomienia
        showNotification(`Dodano zadanie: "${newTask.title}"`, 'success');

        // Wyczyszczenie pól formularza
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDescription').value = '';

    } catch (error) {
        console.error('Błąd dodawania zadania:', error);
        // Jeśli komunikat od backendu zawiera "autentykacj", pokazujemy prosty komunikat
        if (error.message && error.message.includes('autentyk')) {
            showNotification('Zaloguj się aby dodać zadanie', 'error');
        } else {
            showNotification('Nie udało się dodać zadania', 'error');
        }
    }
}

/**
 * Usuwa zadanie z serwera
 * Wysyła token w query param dla autoryzacji
 * 
 * @param {string} taskId - ID zadania do usunięcia
 */
async function deleteTask(taskId) {
    // Sprawdzenie czy użytkownik jest zalogowany
    if (!authToken) {
        showNotification('Musisz być zalogowany aby usunąć zadanie', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}?token=${encodeURIComponent(authToken)}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Nie udało się usunąć zadania');
        }

        // Pobranie zaktualizowanej listy zadań
        const data = await response.json();
        currentTasks = data.tasks;

        // Odświeżenie wyświetlania
        displayTasks(currentTasks);

        // Wyświetlenie powiadomienia
        showNotification('Zadanie usunięte pomyślnie', 'success');

    } catch (error) {
        console.error('Błąd usuwania zadania:', error);
        showNotification('Nie udało się usunąć zadania', 'error');
    }
}

/**
 * Aktualizuje status (completed) zadania
 * Wysyła token w query param dla autoryzacji
 * Zmienia czy zadanie jest oznaczone jako ukończone
 * 
 * @param {string} taskId - ID zadania
 * @param {boolean} completed - Nowy status
 */
async function updateTaskStatus(taskId, completed) {
    // Sprawdzenie czy użytkownik jest zalogowany
    if (!authToken) {
        showNotification('Musisz być zalogowany aby edytować zadanie', 'error');
        return;
    }

    try {
        // Znalezienie zadania w lokalnej liście
        const taskIndex = currentTasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const task = currentTasks[taskIndex];

        const response = await fetch(`/api/tasks/${taskId}?token=${encodeURIComponent(authToken)}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: task.title,
                description: task.description,
                completed: completed
            })
        });

        if (!response.ok) {
            throw new Error('Nie udało się zaktualizować zadania');
        }

        // Aktualizacja lokalnej listy
        const updatedTask = await response.json();
        currentTasks[taskIndex] = updatedTask;

        // Odświeżenie wyświetlania
        displayTasks(currentTasks);

    } catch (error) {
        console.error('Błąd aktualizacji zadania:', error);
        showNotification('Nie udało się zaktualizować zadania', 'error');
    }
}

/**
 * Wyświetla listę zadań w interfejsie
 * Renderuje każde zadanie jako element HTML
 * @param {Array} tasks - Tablica zadań do wyświetlenia
 */
function displayTasks(tasks) {
    const tasksList = document.getElementById('tasksList');
    const noTasks = document.getElementById('noTasks');

    if (!tasksList) return;

    // Jeśli brak zadań - wyświetl komunikat
    if (tasks.length === 0) {
        tasksList.innerHTML = '';
        if (noTasks) noTasks.style.display = 'block';
        return;
    }

    // Ukryj komunikat o braku zadań
    if (noTasks) noTasks.style.display = 'none';

    // Wygenerowanie HTML dla każdego zadania
    tasksList.innerHTML = tasks.map(task => `
        <li class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-content">
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                    data-task-id="${task.id}"
                >
                <div class="task-text">
                    <h4 class="task-title">${escapeHtml(task.title)}</h4>
                    ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
                    <small class="task-date">${new Date(task.createdAt).toLocaleDateString('pl-PL')}</small>
                </div>
            </div>
            <button class="btn-delete" data-task-id="${task.id}" title="Usuń zadanie">🗑️</button>
        </li>
    `).join('');

    // Dodanie nasłuchiwaczów do checkboxów
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            updateTaskStatus(e.target.dataset.taskId, e.target.checked);
        });
    });

    // Dodanie nasłuchiwaczów do przycisków usuwania
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => {
            if (confirm('Czy na pewno chcesz usunąć to zadanie?')) {
                deleteTask(btn.dataset.taskId);
            }
        });
    });
}

/**
 * Zabezpieczy HTML przed XSS
 * Zamienia znaki specjalne na entities
 * @param {string} text - Tekst do zabezpieczenia
 * @returns {string} Bezpieczny HTML
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Inicjalizacja przycisków i zdarzeń dla zadań
 */
function initTasksEvents() {
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskTitle = document.getElementById('taskTitle');
    const taskDescription = document.getElementById('taskDescription');

    if (addTaskBtn) {
        addTaskBtn.addEventListener('click', () => {
            const title = taskTitle.value;
            const description = taskDescription.value;

            addTask(title, description);
        });
    }

    // Dodawanie zadania po naciśnięciu Enter w polu tytułu
    if (taskTitle) {
        taskTitle.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const title = taskTitle.value;
                const description = taskDescription.value;

                addTask(title, description);
            }
        });
    }
}

// Inicjalizacja po załadowaniu strony
document.addEventListener('DOMContentLoaded', () => {
    initTasksEvents();

    // Pobierz listę zadań przy starcie
    fetchTasks();
});
