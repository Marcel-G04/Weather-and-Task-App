// GŁÓWNY MODUŁ APLIKACJI
// Zarządzanie:
// - Przełączaniem między kartami (Logowanie, Pogoda, Zadania)
// - Autentykacją użytkownika (login/logout)
// - Routingiem URL (/logowanie, /pogoda, /zadania)
// - Stanem interfejsu (wyświetlanie/ukrywanie elementów)

/**
 * Przełącza aktywną kartę w interfejsie
 * @param {string} tabName - ID karty do wyświetlenia (loginTab, weatherTab, tasksTab)
 * - Ukrywa wszystkie karty
 * - Pokazuje wybraną kartę
 * - Aktualizuje styl przycisków nawigacji
 * - Jeśli to tab Zadania, pobiera zadania z API
 */
function switchTab(tabName) {
    
    const tabs = document.querySelectorAll('.tab-content');
    const buttons = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(tab => {
        tab.classList.remove('active');
        tab.style.display = '';
    });
    
    buttons.forEach(btn => btn.classList.remove('active'));
    
    const selectedTab = document.getElementById(tabName);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (selectedBtn) {
        selectedBtn.classList.add('active');
    }
    
    // Jeśli przełączamy na Tasks tab, załaduj zadania
    if (tabName === 'tasksTab' && authToken) {
        console.log('Ładuję zadania...');
        if (typeof fetchTasks === 'function') {
            fetchTasks();
        }
    }
}

/**
 * Detektuje URL strony i przełącza odpowiednią kartę
 * - / lub /pogoda → weatherTab (domyślnie)
 * - /logowanie → loginTab
 * - /zadania → tasksTab (tylko jeśli zalogowany)
 * Wywoływana przy: starcie, zmianie URL, klikach na przyciski
 */
function handleRouting() {
    const path = window.location.pathname.toLowerCase();
    
    if (path === '/' || path === '/pogoda' || path === '/pogoda/') {
        switchTab('weatherTab');
    } else if (path === '/zadania' || path === '/zadania/') {
        if (authToken) {
            switchTab('tasksTab');
        } else {
            showNotification('Zaloguj się aby uzyskać dostęp do zadań', 'error');
            switchTab('weatherTab');
        }
    } else {
        switchTab('loginTab');
    }
}

/**
 * Aktualizuje stan interfejsu na podstawie zalogowania
 * - Jeśli zalogowany: pokazuje przycisk Wyloguj, ukrywa tab Logowania
 * - Jeśli wylogowany: ukrywa przycisk Wyloguj, pokazuje tab Logowania
 * Wywoływana po: zalogowaniu, wylogowaniu, załadowaniu strony
 */
function updateUIState() {
    const logoutBtn = document.getElementById('logoutBtn');
    const loginTabBtn = document.querySelector('[data-tab="loginTab"]');
    
    if (authToken && currentUser) {
        if (logoutBtn) logoutBtn.style.display = 'block';
        if (loginTabBtn) loginTabBtn.style.display = 'none';
    } else {
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (loginTabBtn) loginTabBtn.style.display = 'block';
    }
}

/**
 * Obsługuje wysyłanie formularza logowania
 * Kroki:
 * 1. Waliduje dane formularza (username, email, password)
 * 2. Wysyła POST na /api/login
 * 3. Otrzymuje token i dane użytkownika
 * 4. Zapisuje dane w localStorage
 * 5. Przechodzi na /pogoda
 * @param {Event} event - Event formularza
 */
async function handleLogin(event) {
    event.preventDefault();
    
    const validation = validateAuthForm();
    
    if (!validation.isValid) {
        showNotification('Popraw błędy w formularzu', 'error');
        return;
    }
    
    const loginForm = document.getElementById('authForm');
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    
    submitBtn.textContent = 'Logowanie...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: validation.data.username,
                email: validation.data.email,
                password: validation.data.password
            })
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) throw new Error('Błąd logowania');
        
        const loginData = await response.json();
        
        authToken = loginData.token;
        currentUser = {
            username: loginData.username,
            email: validation.data.email
        };
        
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('user', JSON.stringify(currentUser));
        showNotification(`Witaj ${currentUser.username}! 👋`, 'success');
        updateUIState();
        
        // Zmiana URL bez przeładowania strony
        window.history.pushState(null, '', '/pogoda');
        handleRouting();
        
    } catch (error) {
        console.error('Błąd logowania:', error);
        showNotification('Błąd logowania: ' + error.message, 'error');
    } finally {
        submitBtn.textContent = 'Zaloguj / Zarejestruj';
        submitBtn.disabled = false;
    }
}

/**
 * Wylogowuje użytkownika
 * Kroki:
 * 1. Wysyła POST na /api/logout z tokenem
 * 2. Czyszcza zmienne globalne (authToken, currentUser)
 * 3. Czyści localStorage
 * 4. Resetuje formularz (wartości i style walidacji)
 * 5. Przechodzi na /logowanie
 * Brak przeładowania strony - zachowuje event listenery
 */
async function logout() {
    try {
        if (authToken) {
            await fetch('/api/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: authToken })
            });
        }
    } catch (error) {
        console.error('Błąd wylogowania:', error);
    }
    
    currentUser = null;
    authToken = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    
    // Reset formularza - wartości
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    if (usernameInput) usernameInput.value = '';
    if (emailInput) emailInput.value = '';
    if (passwordInput) passwordInput.value = '';
    
    // Reset wiadomości walidacji
    const usernameError = document.getElementById('usernameError');
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    
    if (usernameError) usernameError.textContent = '';
    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';
    
    // Reset password requirements do szarych (✗)
    if (typeof updatePasswordRequirements === 'function') {
        updatePasswordRequirements({
            length: false,
            uppercase: false,
            number: false,
            special: false
        });
    }
    
    updateUIState();
    window.history.pushState(null, '', '/logowanie');
    handleRouting();
    showNotification('Wylogowano', 'info');
}

/**
 * Inicjalizuje aplikację po załadowaniu strony
 * Kroki:
 * 1. Wczytuje token i użytkownika z localStorage (jeśli istnieje)
 * 2. Aktualizuje UI (pokazuje/ukrywa przyciski)
 * 3. Detektuje URL i wyświetla odpowiednią kartę
 * 4. Dodaje event listenery do formularza i przycisków nawigacji
 * 5. Dodaje listener do zmiany URL (back/forward browser)
 * Wywoływana raz przy starcie strony
 */
function initializeApp() {
    console.log('Inicjalizacja aplikacji...');
    
    // Force redirect od "/" na "/pogoda" (domyślna strona)
    if (window.location.pathname === '/' || window.location.pathname === '') {
        console.log('Redirectowanie ze / na /pogoda');
        window.history.replaceState(null, '', '/pogoda');
    }
    
    // Czyszczenie starych wiadomości walidacji
    const usernameError = document.getElementById('usernameError');
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    if (usernameError) usernameError.textContent = '';
    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';
    
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('user');
    
    if (savedToken && savedUser) {
        try {
            authToken = savedToken;
            currentUser = JSON.parse(savedUser);
        } catch (e) {
            console.error('Błąd wczytywania sesji:', e);
        }
    }
    
    updateUIState();
    handleRouting();
    
    // Nasłuchiwacze do przycisków
    const authForm = document.getElementById('authForm');
    
    if (authForm) {
        authForm.addEventListener('submit', handleLogin);
    }
    
    const tabButtons = document.querySelectorAll('.tab-btn');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = btn.getAttribute('data-tab');
            
            if (tabName === 'tasksTab' && !authToken) {
                e.preventDefault();
                showNotification('Zaloguj się aby uzyskać dostęp do zadań', 'error');
                return;
            }
            
            if (tabName === 'loginTab') {
                window.history.pushState(null, '', '/logowanie');
            } else if (tabName === 'weatherTab') {
                window.history.pushState(null, '', '/pogoda');
            } else if (tabName === 'tasksTab') {
                window.history.pushState(null, '', '/zadania');
            }
            
            handleRouting();
        });
    });
    
    window.addEventListener('popstate', handleRouting);
}

// URUCHOMIENIE APLIKACJI
// Czekamy na załadowanie DOM jeśli jeszcze się nie załadował
// Jeśli DOM już załadowany, startujemy od razu
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}
