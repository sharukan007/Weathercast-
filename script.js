// Select DOM elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const statusMsg = document.getElementById('status-msg');
const weatherCard = document.getElementById('weather-card');

const cityNameEl = document.getElementById('city-name');
const conditionTextEl = document.getElementById('condition-text');
const tempDisplayEl = document.getElementById('temp-display');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');

let latestRequest = 0;

function getWeatherDescription(code) {
  const codes = {
    0: 'Clear Sky',
    1: 'Mainly Clear',
    2: 'Partly Cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing Rime Fog',
    51: 'Light Drizzle',
    53: 'Moderate Drizzle',
    55: 'Dense Drizzle',
    56: 'Light Freezing Drizzle',
    57: 'Dense Freezing Drizzle',
    61: 'Slight Rain',
    63: 'Moderate Rain',
    65: 'Heavy Rain',
    66: 'Light Freezing Rain',
    67: 'Heavy Freezing Rain',
    71: 'Slight Snowfall',
    73: 'Moderate Snowfall',
    75: 'Heavy Snowfall',
    77: 'Snow Grains',
    80: 'Slight Rain Showers',
    81: 'Moderate Rain Showers',
    82: 'Violent Rain Showers',
    85: 'Slight Snow Showers',
    86: 'Heavy Snow Showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with Slight Hail',
    99: 'Thunderstorm with Heavy Hail'
  };

  return codes[code] || 'Mixed Conditions';
}

function showStatus(message, type) {
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${type}`;
  if (type === 'error') {
    weatherCard.classList.remove('active');
  }
}

function clearStatus() {
  statusMsg.className = 'status-msg';
  statusMsg.textContent = '';
}

async function fetchWeather(city) {
  const trimmedCity = city.trim();
  const requestId = ++latestRequest;

  if (!trimmedCity) {
    showStatus('Please enter a valid city name.', 'error');
    return;
  }

  showStatus('Fetching weather data...', 'loading');

  try {
    const geoParams = new URLSearchParams({
      name: trimmedCity,
      count: '1',
      language: 'en',
      format: 'json'
    });
    const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${geoParams}`);

    if (!geoResponse.ok) {
      throw new Error('Network error while searching for city.');
    }

    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`City "${trimmedCity}" not found. Please check the spelling.`);
    }

    const location = geoData.results[0];
    const { latitude, longitude, name, country } = location;
    const weatherParams = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
    });
    const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?${weatherParams}`);

    if (!weatherResponse.ok) {
      throw new Error('Failed to fetch weather data from server.');
    }

    const weatherData = await weatherResponse.json();
    if (!weatherData.current) {
      throw new Error('Weather data is unavailable for this location.');
    }

    // Ignore stale responses when a newer search has already started.
    if (requestId !== latestRequest) return;

    updateDashboard(name, country, weatherData.current);
    clearStatus();
  } catch (error) {
    if (requestId !== latestRequest) return;
    showStatus(error.message || 'An unexpected error occurred.', 'error');
  }
}

function updateDashboard(city, country, current) {
  cityNameEl.textContent = country ? `${city}, ${country}` : city;
  conditionTextEl.textContent = getWeatherDescription(current.weather_code);
  tempDisplayEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;

  weatherCard.classList.add('active');
}

searchBtn.addEventListener('click', () => {
  fetchWeather(cityInput.value);
});

cityInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    fetchWeather(cityInput.value);
  }
});

// Load a default city on startup.
fetchWeather('New Delhi');
