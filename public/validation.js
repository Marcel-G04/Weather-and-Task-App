/**
 * MODUŁ WALIDACJI FORMULARZA
 * Walidacja danych użytkownika z zaawansowanymi sprawdzeniami
 * Poziom 3.5: Długość nazwy, email regex, hasło ze znakami specjalnymi
 */

// Zmienne globalne dostępne dla całej aplikacji
let currentUser = null;
let authToken = null;

/**
 * Wyświetla powiadomienie użytkownikowi (toast)
 * Pojawia się na 3 sekundy, potem znika
 * @param {string} message - Treść powiadomienia
 * @param {string} type - Typ: 'info', 'error', 'success' (wpływa na kolor)
 */
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    if (!notification) return;
    
    notification.textContent = message;
    notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Obiekty przechowujące reguły walidacji
const ValidationRules = {
    // Minimalna długość nazwy użytkownika
    USERNAME_MIN_LENGTH: 3,
    USERNAME_MAX_LENGTH: 20,

    // Reguły dla hasła
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_REGEX: /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/,

    // Regex dla emaila
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

/**
 * WALIDACJA NAZWY UŻYTKOWNIKA
 * Sprawdza:
 * - Długość (3-20 znaków)
 * - Nie zawiera niedozwolonych znaków
 */
function validateUsername(username) {
    const trimmed = username.trim();

    // Sprawdzenie czy pole nie jest puste
    if (trimmed.length === 0) {
        return {
            isValid: false,
            message: 'Nazwa użytkownika jest wymagana'
        };
    }

    // Sprawdzenie minimalnej długości
    if (trimmed.length < ValidationRules.USERNAME_MIN_LENGTH) {
        return {
            isValid: false,
            message: `Nazwa musi mieć co najmniej ${ValidationRules.USERNAME_MIN_LENGTH} znaki`
        };
    }

    // Sprawdzenie maksymalnej długości
    if (trimmed.length > ValidationRules.USERNAME_MAX_LENGTH) {
        return {
            isValid: false,
            message: `Nazwa nie może mieć więcej niż ${ValidationRules.USERNAME_MAX_LENGTH} znaków`
        };
    }

    // Sprawdzenie czy nazwa zawiera tylko litery, cyfry i podkreślnik
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(trimmed)) {
        return {
            isValid: false,
            message: 'Nazwa może zawierać tylko litery, cyfry i podkreślnik'
        };
    }

    return {
        isValid: true,
        message: 'Nazwa jest poprawna'
    };
}

/**
 * WALIDACJA ADRESU EMAIL
 * Sprawdza:
 * - Obecność @ i domeny
 * - Format emaila za pomocą regex
 * - Czy domena nie jest pusta
 */
function validateEmail(email) {
    const trimmed = email.trim();

    // Sprawdzenie czy pole nie jest puste
    if (trimmed.length === 0) {
        return {
            isValid: false,
            message: 'Email jest wymagany'
        };
    }

    // Walidacja za pomocą wyrażenia regularnego
    if (!ValidationRules.EMAIL_REGEX.test(trimmed)) {
        return {
            isValid: false,
            message: 'Podaj prawidłowy adres email (np. user@example.com)'
        };
    }

    // Dodatkowe sprawdzenie - czy domena ma TLD (np. .com, .pl)
    const parts = trimmed.split('@');
    if (parts[1].split('.').length < 2) {
        return {
            isValid: false,
            message: 'Domena emaila musi zawierać rozszerzenie (np. .com, .pl)'
        };
    }

    return {
        isValid: true,
        message: 'Email jest poprawny'
    };
}

/**
 * WALIDACJA HASŁA
 * Sprawdza zaawansowane wymagania:
 * - Minimalna długość (8 znaków)
 * - Przynajmniej 1 wielka litera (A-Z)
 * - Przynajmniej 1 liczba (0-9)
 * - Przynajmniej 1 znak specjalny (!@#$%^&*)
 */
function validatePassword(password) {
    const requirements = {
        length: password.length >= ValidationRules.PASSWORD_MIN_LENGTH,
        uppercase: /[A-Z]/.test(password),
        number: /\d/.test(password),
        special: /[!@#$%^&*]/.test(password)
    };

    // Aktualizacja UI wymagań w czasie rzeczywistym
    updatePasswordRequirements(requirements);

    // Sprawdzenie czy wszystkie wymagania są spełnione
    const allValid = Object.values(requirements).every(req => req === true);

    if (password.length === 0) {
        return {
            isValid: false,
            message: 'Hasło jest wymagane',
            requirements: requirements
        };
    }

    if (!requirements.length) {
        return {
            isValid: false,
            message: `Hasło musi mieć co najmniej ${ValidationRules.PASSWORD_MIN_LENGTH} znaków`,
            requirements: requirements
        };
    }

    if (!requirements.uppercase) {
        return {
            isValid: false,
            message: 'Hasło musi zawierać przynajmniej 1 wielką literę',
            requirements: requirements
        };
    }

    if (!requirements.number) {
        return {
            isValid: false,
            message: 'Hasło musi zawierać przynajmniej 1 liczbę',
            requirements: requirements
        };
    }

    if (!requirements.special) {
        return {
            isValid: false,
            message: 'Hasło musi zawierać przynajmniej 1 znak specjalny (!@#$%^&*)',
            requirements: requirements
        };
    }

    return {
        isValid: true,
        message: 'Hasło spełnia wszystkie wymagania',
        requirements: requirements
    };
}

/**
 * AKTUALIZACJA WYŚWIETLANIA WYMAGAŃ HASŁA
 * Zmienia kolory i ikony (✓/✗) na podstawie spełnionych kryteriów
 * @param {Object} requirements - Obiekt z polami length, uppercase, number, special
 */
function updatePasswordRequirements(requirements) {
    const requirements_ids = [
        { id: 'req-length', key: 'length' },
        { id: 'req-uppercase', key: 'uppercase' },
        { id: 'req-number', key: 'number' },
        { id: 'req-special', key: 'special' }
    ];

    requirements_ids.forEach(({ id, key }) => {
        const element = document.getElementById(id);
        if (element) {
            if (requirements[key]) {
                element.textContent = '✓ ' + element.textContent.substring(2);
                element.classList.add('valid');
            } else {
                element.textContent = '✗ ' + element.textContent.substring(2);
                element.classList.remove('valid');
            }
        }
    });
}

/**
 * WALIDACJA CAŁEGO FORMULARZA
 * Sprawdza wszystkie pola jednocześnie
 * Zwraca obiekt ze statusem i listą błędów
 */
function validateAuthForm() {
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // Walidacja każdego pola
    const usernameValidation = validateUsername(username);
    const emailValidation = validateEmail(email);
    const passwordValidation = validatePassword(password);

    // Wyświetlenie błędów w UI
    displayValidationError('usernameError', usernameValidation);
    displayValidationError('emailError', emailValidation);
    displayValidationError('passwordError', passwordValidation);

    // Zwrócenie wyniku - form jest ważny jeśli wszystkie pola są ważne
    return {
        isValid: usernameValidation.isValid && emailValidation.isValid && passwordValidation.isValid,
        data: {
            username: username.trim(),
            email: email.trim(),
            password: password
        }
    };
}

/**
 * WYŚWIETLENIE BŁĘDU WALIDACJI W UI
 * @param {string} elementId - ID elementu gdzie wyświetlić błąd
 * @param {Object} validation - Wynik walidacji zawierający isValid i message
 */
function displayValidationError(elementId, validation) {
    const element = document.getElementById(elementId);
    if (element) {
        if (validation.isValid) {
            element.textContent = '✓ ' + validation.message;
            element.className = 'error-message success';
        } else {
            element.textContent = '✗ ' + validation.message;
            element.className = 'error-message error';
        }
    }
}

/**
 * NASŁUCHIWACZ ZMIAN POLA HASŁA
 * Aktualizuje wymagania w czasie rzeczywistym podczas wpisywania
 */
document.addEventListener('DOMContentLoaded', () => {
    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            validatePassword(passwordInput.value);
        });
    }
});
