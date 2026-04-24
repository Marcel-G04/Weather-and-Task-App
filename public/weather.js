/**
 * MODUŁ POGODY
 * Obsługa pobierania i wyświetlania danych pogodowych
 * Integracja z API WeatherAPI
 */

/**
 * Pobiera dane pogodowe dla podanego miasta
 * Komunikuje się z backendem (/api/weather)
 * @param {string} city - Nazwa miasta do sprawdzenia
 * @returns {Promise} Zwraca promise z danymi pogody
 */
async function fetchWeather(city) {
    const loader = document.getElementById('weatherLoader');
    const weatherInfo = document.getElementById('weatherInfo');
    const errorBox = document.getElementById('weatherError');

    // Wyświetlenie loadera
    if (loader) loader.style.display = 'block';
    if (weatherInfo) weatherInfo.style.display = 'none';
    if (errorBox) errorBox.style.display = 'none';

    try {
        // Wysłanie żądania do backendu
        const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);

        // Sprawdzenie czy odpowiedź jest poprawna
        if (!response.ok) {
            throw new Error('Nie udało się pobrać danych pogodowych');
        }

        const data = await response.json();

        // Wyświetlenie pobieranych danych
        displayWeatherData(data);

        // Ukrycie loadera
        if (loader) loader.style.display = 'none';

        return data;
    } catch (error) {
        console.error('Błąd pogody:', error);

        // Wyświetlenie komunikatu o błędzie
        displayWeatherError(error.message);

        // Ukrycie loadera
        if (loader) loader.style.display = 'none';

        return null;
    }
}

/**
 * Wyświetla pobrane dane pogodowe w interfejsie
 * Formatuje dane i umieszcza je w odpowiednich elementach DOM
 * @param {Object} data - Dane pogodowe z API
 */
function displayWeatherData(data) {
    const weatherInfo = document.getElementById('weatherInfo');
    const weatherCity = document.getElementById('weatherCity');
    const weatherTemp = document.getElementById('weatherTemp');
    const weatherIcon = document.getElementById('weatherIcon');
    const weatherCondition = document.getElementById('weatherCondition');
    const weatherHumidity = document.getElementById('weatherHumidity');
    const weatherWind = document.getElementById('weatherWind');
    const weatherPressure = document.getElementById('weatherPressure');
    const weatherAQI = document.getElementById('weatherAQI');

    // Wpisanie danych do elementów HTML
    if (weatherCity) weatherCity.textContent = `${data.city}, ${data.country}`;
    if (weatherTemp) weatherTemp.textContent = `${data.temperature}°C`;
    if (weatherIcon) {
        weatherIcon.src = data.icon;
        weatherIcon.alt = data.condition;
    }
    if (weatherCondition) weatherCondition.textContent = data.condition;
    if (weatherHumidity) weatherHumidity.textContent = `${data.humidity}%`;
    if (weatherWind) weatherWind.textContent = `${data.wind_speed} km/h`;
    if (weatherPressure) weatherPressure.textContent = `${data.pressure} mb`;
    if (weatherAQI) weatherAQI.textContent = typeof data.aqi === 'number' ? `${data.aqi.toFixed(1)} µg/m³` : data.aqi;

    // Wyświetlenie sekcji z danymi pogodowymi
    if (weatherInfo) weatherInfo.style.display = 'block';

    // Wyświetlenie powiadomienia
    showNotification(`Pogoda dla ${data.city} załadowana!`, 'success');
}

/**
 * Wyświetla komunikat o błędzie
 * @param {string} errorMessage - Treść błędu do wyświetlenia
 */
function displayWeatherError(errorMessage) {
    const errorBox = document.getElementById('weatherError');
    const weatherInfo = document.getElementById('weatherInfo');

    if (errorBox) {
        errorBox.innerHTML = `<p> Błąd: ${errorMessage}</p><p>Spróbuj ponownie z inną nazwą miasta.</p>`;
        errorBox.style.display = 'block';
    }

    if (weatherInfo) weatherInfo.style.display = 'none';

    showNotification('Nie udało się załadować pogody', 'error');
}

/**
 * Inicjalizacja przycisków i zdarzeń pogody
 * Dodaje nasłuchiwacze do pola wyszukiwania i przycisku
 */
function initWeatherEvents() {
    const searchBtn = document.getElementById('searchWeatherBtn');
    const cityInput = document.getElementById('cityInput');

    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const city = cityInput.value.trim();

            if (city.length === 0) {
                showNotification('Podaj nazwę miasta', 'error');
                return;
            }

            fetchWeather(city);
        });
    }

    // Wyszukiwanie po naciśnięciu Enter
    if (cityInput) {
        cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const city = cityInput.value.trim();

                if (city.length === 0) {
                    showNotification('Podaj nazwę miasta', 'error');
                    return;
                }

                fetchWeather(city);
            }
        });
    }
}

// Inicjalizacja po załadowaniu strony
document.addEventListener('DOMContentLoaded', () => {
    initWeatherEvents();

    // Pobierz pogodę dla domyślnego miasta
    fetchWeather('Warszawa');
});
