// Referências aos elementos da UI
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const unitToggle = document.getElementById('unitToggle');
const cityNameEl = document.getElementById('cityName');
const localTimeEl = document.getElementById('localTime');
const temperatureEl = document.getElementById('temperature');
const conditionEl = document.getElementById('condition');
const conditionIconEl = document.getElementById('conditionIcon');
const extrasEl = document.getElementById('extras');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const hourlyEl = document.getElementById('hourly');
const dailyEl = document.getElementById('daily');
const timezoneEl = document.getElementById('timezone');

// Estado atual
let currentUnit = 'C';
let lastData = null;

// Mapas de ícones e descrições
const weatherIcons = {
  0: '☀️',
  1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌦️',
  56: '🌧️', 57: '🌧️',
  61: '🌧️', 63: '🌧️', 65: '🌧️',
  66: '🌧️', 67: '🌧️',
  71: '🌨️', 73: '🌨️', 75: '🌨️',
  77: '❄️', 80: '🌧️', 81: '🌧️', 82: '⛈️',
  85: '🌨️', 86: '🌨️',
  95: '⛈️', 96: '⛈️', 99: '⛈️'
};

const weatherDesc = {
  0: 'Céu limpo',
  1: 'Principalmente limpo',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Nevoeiro',
  48: 'Nevoeiro c/ gelo',
  51: 'Garoa leve',
  53: 'Garoa moderada',
  55: 'Garoa intensa',
  56: 'Garoa congelante',
  57: 'Garoa congelante intensa',
  61: 'Chuva leve',
  63: 'Chuva moderada',
  65: 'Chuva forte',
  66: 'Chuva congelante leve',
  67: 'Chuva congelante forte',
  71: 'Neve leve',
  73: 'Neve moderada',
  75: 'Neve intensa',
  77: 'Grãos de neve',
  80: 'Aguaceiros leves',
  81: 'Aguaceiros moderados',
  82: 'Aguaceiros fortes',
  85: 'Neve em chuvisco',
  86: 'Neve forte em chuvisco',
  95: 'Tempestade',
  96: 'Tempestade com granizo',
  99: 'Tempestade severa'
};

// unidade e formato
function toUnit(valueC) {
  return currentUnit === 'C' ? valueC : (valueC * 9/5) + 32;
}
function formatTemp(valueC) {
  return Math.round(toUnit(valueC)) + '°';
}
function formatHour(timeStr) {
  return timeStr.split('T')[1].slice(0,5);
}
function setStatus(text) {
  conditionEl.textContent = text;
}

// Busca de dados meteorológicos
async function fetchWeather(city) {
  try {
    setStatus('Buscando...');
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`);
    const geo = await geoRes.json();
    if (!geo.results || !geo.results.length) throw new Error('Cidade não encontrada');
    const loc = geo.results[0];

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,apparent_temperature,wind_speed_10m&hourly=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`;
    const meteoRes = await fetch(weatherUrl);
    const meteo = await meteoRes.json();
    lastData = { geo: loc, meteo };
    renderWeather();
  } catch (err) {
    conditionIconEl.textContent = '⚠️';
    conditionEl.textContent = err.message || 'Erro ao buscar';
  }
}

// Renderização principal
function renderWeather() {
  if (!lastData) return;
  const { geo, meteo } = lastData;
  const current = meteo.current;
  const daily = meteo.daily;
  const hourly = meteo.hourly;

  cityNameEl.textContent = `${geo.name}${geo.admin1 ? ', ' + geo.admin1 : ''}`;
  localTimeEl.textContent = new Date(meteo.current.time).toLocaleString('pt-BR', { timeZone: meteo.timezone, hour: '2-digit', minute: '2-digit', weekday: 'short' });
  timezoneEl.textContent = meteo.timezone_abbreviation || meteo.timezone || '';

  conditionIconEl.textContent = weatherIcons[current.weather_code] || '⛅';
  conditionEl.textContent = weatherDesc[current.weather_code] || 'Condição desconhecida';
  temperatureEl.textContent = formatTemp(current.temperature_2m);
  extrasEl.textContent = `Sensação ${formatTemp(current.apparent_temperature)} • Máx ${formatTemp(daily.temperature_2m_max[0])} / Mín ${formatTemp(daily.temperature_2m_min[0])}`;
  humidityEl.textContent = `Umidade ${current.relative_humidity_2m}%`;
  windEl.textContent = `Vento ${Math.round(current.wind_speed_10m)} km/h`;

  renderHourly(hourly, current.time);
  renderDaily(daily);
}

// Cartões horários
function renderHourly(hourly, currentTime) {
  hourlyEl.innerHTML = '';
  const startIndex = hourly.time.indexOf(currentTime);
  const sliceStart = Math.max(0, startIndex);
  const hoursToShow = hourly.time.slice(sliceStart, sliceStart + 12);
  hoursToShow.forEach((time, idx) => {
    const code = hourly.weather_code[sliceStart + idx];
    const temp = hourly.temperature_2m[sliceStart + idx];
    const chip = document.createElement('div');
    chip.className = 'min-w-[92px] bg-white/5 border border-white/8 rounded-2xl p-3 flex flex-col items-center gap-1 shadow';
    chip.innerHTML = `
      <span class="text-xs text-slate-300">${idx === 0 ? 'Agora' : formatHour(time)}</span>
      <span class="text-2xl">${weatherIcons[code] || '⛅'}</span>
      <span class="text-lg font-semibold">${formatTemp(temp)}</span>
    `;
    hourlyEl.appendChild(chip);
  });
}

// Linhas diárias
function renderDaily(daily) {
  dailyEl.innerHTML = '';
  daily.time.slice(0,7).forEach((day, idx) => {
    const code = daily.weather_code[idx];
    const max = daily.temperature_2m_max[idx];
    const min = daily.temperature_2m_min[idx];
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between bg-white/4 border border-white/6 rounded-2xl px-3 py-2';
    const weekday = new Date(day).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' });
    row.innerHTML = `
      <div class="flex items-center gap-2">
        <span class="text-lg">${weatherIcons[code] || '⛅'}</span>
        <div>
          <p class="text-sm font-semibold">${idx === 0 ? 'Hoje' : weekday}</p>
          <p class="text-xs text-slate-300">${weatherDesc[code] || '---'}</p>
        </div>
      </div>
      <div class="text-sm font-semibold">${formatTemp(max)} / <span class="text-slate-300">${formatTemp(min)}</span></div>
    `;
    dailyEl.appendChild(row);
  });
}

// busca e unidade
searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (city) fetchWeather(city);
});
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const city = cityInput.value.trim();
    if (city) fetchWeather(city);
  }
});
unitToggle.addEventListener('click', () => {
  currentUnit = currentUnit === 'C' ? 'F' : 'C';
  unitToggle.textContent = `°${currentUnit}`;
  renderWeather();
});

// Inicialização com cidade padrão
fetchWeather('Palhoça');
