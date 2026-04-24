// APLIKACJA POGODOWA Z ZARZĄDZANIEM ZADANIAMI
// Backend - Node.js + Express

// Załaduj zmienne środowiskowe z pliku .env
require('dotenv').config();

const express = require('express');  // Framework do tworzenia serwera
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Cache control dla różnych typów zasobów
app.use((req, res, next) => {
    // HTML i JS - bez cache (zawsze świeże)
    if (req.path.endsWith('.html') || req.path.endsWith('.js') || req.path === '/') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
    // Manifest - bez cache
    else if (req.path.endsWith('manifest.json')) {
        res.setHeader('Cache-Control', 'no-cache');
    }
    // CSS i static - cache na 7 dni
    else {
        res.setHeader('Cache-Control', 'public, max-age=604800');
    }
    next();
});

app.use(express.static('public'));

// ROUTING - STRONY GŁÓWNE
// Redirect / na /pogoda (domyślna strona)
app.get('/', (req, res) => {
    res.redirect('/pogoda');
});

// /logowanie, /pogoda, /zadania - zwracają index.html
app.get('/logowanie', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/pogoda', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/zadania', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Ścieżka do pliku z danymi użytkowników i zadaniami
const dataFilePath = path.join(__dirname, 'data.json');

// Przechowywanie aktywnych tokenów w pamięci (w produkcji: baza danych)
// Format: { "token_abc123": "username_abc123" }
const activeTokens = {};

// FUNKCJE POMOCNICZE

/**
 * Wczytuje dane wszystkich użytkowników i ich zadań
 * Struktura: { "user_token_abc123": { username, email, tasks: [] } }
 */
function loadAllUsers() {
    try {
        if (fs.existsSync(dataFilePath)) {
            const data = fs.readFileSync(dataFilePath, 'utf8');
            return JSON.parse(data);
        }
        return {};
    } catch (error) {
        console.error('Błąd wczytywania danych:', error);
        return {};
    }
}

/**
 * Zapisuje dane wszystkich użytkowników do pliku JSON
 * @param {Object} userData - Obiekt z danymi użytkowników
 */
function saveAllUsers(userData) {
    try {
        fs.writeFileSync(dataFilePath, JSON.stringify(userData, null, 2), 'utf8');
    } catch (error) {
        console.error('Błąd zapisywania danych:', error);
    }
}

/**
 * Generuje unikalny token dla zalogowanego użytkownika
 * Token = nazwa_użytkownika + timestamp + losowa liczba
 */
function generateToken(username) {
    return `token_${username}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Sprawdza czy token jest ważny i zwraca identyfikator użytkownika
 * @param {string} token - Token do weryfikacji
 * @returns {string|null} - Identyfikator użytkownika lub null jeśli token jest nieprawidłowy
 */
function verifyToken(token) {
    return activeTokens[token] || null;
}

/**
 * Generuje unikalny ID dla nowego zadania
 * Wykorzystuje timestamp oraz losową liczbę
 */
function generateTaskId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

// ENDPOINTY API - LOGOWANIE

/**
 * Endpoint logowania/rejestracji użytkownika
 * POST /api/login
 * Oczekuje: { username, email, password }
 * Zwraca: { token, username }
 * 
 * OPIS BEZPIECZEŃSTWA:
 * - W produkcji hasło powinno być hashowane (bcrypt)
 * - Tutaj dla celów edukacyjnych przechowujemy je jawnie
 * - Token przechowywany w pamięci aplikacji
 */
app.post('/api/login', (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Walidacja - sprawdzenie czy wszystkie pola są wypełnione
        if (!username || !email || !password) {
            return res.status(400).json({
                error: 'Wszystkie pola są wymagane'
            });
        }

        // Generowanie tokena dla użytkownika
        const token = generateToken(username);

        // Zapisanie tokena w pamięci (aktywna sesja)
        activeTokens[token] = `user_${username}`;

        // Wczytanie istniejących użytkowników
        const allUsers = loadAllUsers();

        // Zapamiętanie użytkownika (lub aktualizacja jego hasła)
        const userId = `user_${username}`;
        allUsers[userId] = {
            username: username,
            email: email,
            password: password,
            createdAt: new Date().toISOString(),
            tasks: allUsers[userId]?.tasks || [] // Zachowaj stare zadania
        };

        // Zapisanie do pliku
        saveAllUsers(allUsers);

        // Zwrócenie tokena
        res.json({
            token: token,
            username: username,
            message: 'Zalogowano pomyślnie'
        });

    } catch (error) {
        console.error('Błąd logowania:', error);
        res.status(500).json({
            error: 'Błąd podczas logowania'
        });
    }
});

/**
 * Endpoint wylogowania użytkownika
 * POST /api/logout
 * Oczekuje: { token }
 */
app.post('/api/logout', (req, res) => {
    try {
        const { token } = req.body;

        // Usunięcie tokena z aktywnych sesji
        if (activeTokens[token]) {
            delete activeTokens[token];
        }

        res.json({
            message: 'Wylogowano pomyślnie'
        });
    } catch (error) {
        console.error('Błąd wylogowania:', error);
        res.status(500).json({
            error: 'Błąd podczas wylogowania'
        });
    }
});


/**
 * Endpoint pobierający dane pogodowe dla danego miasta
 * GET /api/weather?city=NazwiaMiasta
 * Zwraca: temperatura, warunki pogodowe, wilgotność, prędkość wiatru
 */
app.get('/api/weather', async (req, res) => {
    try {
        const city = req.query.city || 'Warsaw';
        
        // Pobieranie danych z WeatherAPI
        const weatherApiKey = process.env.WEATHER_API_KEY;
        if (!weatherApiKey) {
            return res.status(500).json({
                error: 'Brak klucza API - skonfiguruj WEATHER_API_KEY w pliku .env'
            });
        }

        const response = await axios.get(
            `https://api.weatherapi.com/v1/current.json`,
            {
                params: {
                    key: weatherApiKey,
                    q: city,
                    aqi: 'yes' // Włącz dane AQI (jakość powietrza)
                }
            }
        );

        // Przygotowanie odpowiedzi z istotnymi danymi
        const weatherData = {
            city: response.data.location.name,
            country: response.data.location.country,
            temperature: response.data.current.temp_c,
            condition: response.data.current.condition.text,
            icon: response.data.current.condition.icon,
            humidity: response.data.current.humidity,
            wind_speed: response.data.current.wind_kph,
            pressure: response.data.current.pressure_mb,
            aqi: response.data.current.air_quality ? response.data.current.air_quality.pm2_5 : 'N/A',
            lastUpdated: response.data.current.last_updated
        };

        res.json(weatherData);
    } catch (error) {
        console.error('Błąd pobierania pogody:', error.message);
        res.status(500).json({
            error: 'Nie udało się pobrać danych pogodowych',
            message: error.message
        });
    }
});

// ENDPOINTY API - ZADANIA (WYMAGAJĄ LOGOWANIA)

/**
 * Endpoint zwracający zadania zalogowanego użytkownika
 * GET /api/tasks?token=abc123
 * Wymagane: token (query param lub header Authorization)
 * Zwraca: tablicę zadań tylko danego użytkownika
 */
app.get('/api/tasks', (req, res) => {
    // Pobranie tokena z query param lub header
    const token = req.query.token || req.headers.authorization?.replace('Bearer ', '');

    // SPRAWDZENIE LOGOWANIA - usuń ten komentarz aby wymuszać logowanie
    // if (!token || !verifyToken(token)) {
    //     return res.status(401).json({
    //         error: 'Brak autentykacji - zaloguj się aby pobierać zadania'
    //     });
    // }

    try {
        const allUsers = loadAllUsers();
        const userId = verifyToken(token);

        // Jeśli nie ma tokena, zwróć ogólne zadania (lub puste)
        if (!userId || !allUsers[userId]) {
            return res.json([]); // Tymczasowo: zwróć puste
        }

        // Zwrócenie zadań tylko tego użytkownika
        const tasks = allUsers[userId].tasks || [];
        res.json(tasks);

    } catch (error) {
        console.error('Błąd pobierania zadań:', error);
        res.status(500).json({
            error: 'Błąd podczas pobierania zadań'
        });
    }
});

/**
 * Endpoint dodający nowe zadanie zalogowanemu użytkownikowi
 * POST /api/tasks
 * Wymagane: token w query param lub header + { title, description }
 * Zwraca: dodane zadanie
 */
app.post('/api/tasks', (req, res) => {
    try {
        // Pobranie tokena z query param lub header
        const token = req.query.token || req.headers.authorization?.replace('Bearer ', '');

        // SPRAWDZENIE LOGOWANIA
        if (!token || !verifyToken(token)) {
            return res.status(401).json({
                error: 'Brak autentykacji - zaloguj się aby dodawać zadania'
            });
        }

        const { title, description, completed } = req.body;

        // Walidacja - sprawdzenie czy pole title istnieje
        if (!title || title.trim().length === 0) {
            return res.status(400).json({
                error: 'Tytuł zadania jest wymagany'
            });
        }

        const allUsers = loadAllUsers();
        const userId = verifyToken(token);

        // Sprawdzenie czy użytkownik istnieje
        if (!allUsers[userId]) {
            return res.status(404).json({
                error: 'Użytkownik nie znaleziony'
            });
        }

        // Tworzenie nowego zadania
        const newTask = {
            id: generateTaskId(),
            title: title.trim(),
            description: description || '',
            completed: completed || false,
            createdAt: new Date().toISOString()
        };

        // Dodanie zadania do listy użytkownika
        allUsers[userId].tasks.push(newTask);
        saveAllUsers(allUsers);

        res.status(201).json(newTask);

    } catch (error) {
        console.error('Błąd tworzenia zadania:', error);
        res.status(500).json({
            error: 'Błąd podczas tworzenia zadania'
        });
    }
});

/**
 * Endpoint aktualizujący zadanie zalogowanego użytkownika
 * PUT /api/tasks/:id
 * Wymagane: token w query param + { title, description, completed }
 * Zwraca: zaktualizowane zadanie
 */
app.put('/api/tasks/:id', (req, res) => {
    try {
        // Pobranie tokena
        const token = req.query.token || req.headers.authorization?.replace('Bearer ', '');

        // SPRAWDZENIE LOGOWANIA
        if (!token || !verifyToken(token)) {
            return res.status(401).json({
                error: 'Brak autentykacji - zaloguj się aby edytować zadania'
            });
        }

        const taskId = req.params.id;
        const { title, description, completed } = req.body;
        const allUsers = loadAllUsers();
        const userId = verifyToken(token);

        // Sprawdzenie czy użytkownik istnieje
        if (!allUsers[userId]) {
            return res.status(404).json({
                error: 'Użytkownik nie znaleziony'
            });
        }

        // Wyszukiwanie zadania po ID
        const tasks = allUsers[userId].tasks;
        const taskIndex = tasks.findIndex(t => t.id === taskId);

        if (taskIndex === -1) {
            return res.status(404).json({
                error: 'Zadanie nie znalezione'
            });
        }

        // Aktualizacja pól zadania
        if (title !== undefined) tasks[taskIndex].title = title;
        if (description !== undefined) tasks[taskIndex].description = description;
        if (completed !== undefined) tasks[taskIndex].completed = completed;

        saveAllUsers(allUsers);
        res.json(tasks[taskIndex]);

    } catch (error) {
        console.error('Błąd aktualizacji zadania:', error);
        res.status(500).json({
            error: 'Błąd podczas aktualizacji zadania'
        });
    }
});

/**
 * Endpoint usuwający zadanie zalogowanego użytkownika
 * DELETE /api/tasks/:id
 * Wymagane: token w query param
 * Zwraca: potwierdzenie usunięcia
 */
app.delete('/api/tasks/:id', (req, res) => {
    try {
        // Pobranie tokena
        const token = req.query.token || req.headers.authorization?.replace('Bearer ', '');

        // SPRAWDZENIE LOGOWANIA
        if (!token || !verifyToken(token)) {
            return res.status(401).json({
                error: 'Brak autentykacji - zaloguj się aby usuwać zadania'
            });
        }

        const taskId = req.params.id;
        const allUsers = loadAllUsers();
        const userId = verifyToken(token);

        // Sprawdzenie czy użytkownik istnieje
        if (!allUsers[userId]) {
            return res.status(404).json({
                error: 'Użytkownik nie znaleziony'
            });
        }

        // Filtrowanie - usunięcie zadania o danym ID
        const tasks = allUsers[userId].tasks;
        const filteredTasks = tasks.filter(t => t.id !== taskId);

        // Sprawdzenie czy zadanie zostało znalezione i usunięte
        if (filteredTasks.length === tasks.length) {
            return res.status(404).json({
                error: 'Zadanie nie znalezione'
            });
        }

        // Zapisanie
        allUsers[userId].tasks = filteredTasks;
        saveAllUsers(allUsers);

        res.json({
            message: 'Zadanie usunięte pomyślnie',
            tasks: filteredTasks
        });

    } catch (error) {
        console.error('Błąd usuwania zadania:', error);
        res.status(500).json({
            error: 'Błąd podczas usuwania zadania'
        });
    }
});

// ENDPOINT ZDROWIA (HEALTH CHECK)

/**
 * Endpoint do sprawdzenia czy serwer działa
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        server: 'Weather & Task App Server v1.0'
    });
});

// OBSŁUGA BŁĘDÓW

/**
 * Obsługa 404 - strona nie znaleziona
 */
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint nie znaleziony',
        path: req.path
    });
});

// URUCHOMIENIE SERWERA

app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`   Serwer pogodowy uruchomiony!`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`========================================\n`);
});
