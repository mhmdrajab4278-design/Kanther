import { useEffect, useRef, useState } from "react";
import "./FirstPage.css";
import "./WeatherBackgrounds.css";
import {
  Sun,
  Moon,
  Cloud,
  CloudSun,
  CloudMoon,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Settings as SettingsIcon,
  Droplets,
  Wind,
  Gauge,
  MapPin,
  Check,
  X,
  Thermometer,
  Sunrise,
  Sunset,
  House,
  Search,
  LayoutGrid,
} from "lucide-react";

// The places you can pick from.
const places = [
  { name: "Chaxamira", latitude: 35.78168, longitude: 43.7765 },
  { name: "Gamesh Tapa", latitude: 36.08619, longitude: 43.54333 },
  { name: "Lheban", latitude: 35.78168, longitude: 43.7765 },
  { name: "Demakar", latitude: 35.78168, longitude: 43.7765 },
  // Same location as Chaxamira
  { name: "Dibaga", latitude: 35.78168, longitude: 43.7765 },
  { name: "Baghdad", latitude: 33.31524, longitude: 44.36607 },
  { name: "Ramadi", latitude: 33.43662, longitude: 43.26828 },
  { name: "Al-Falluja", latitude: 33.34436, longitude: 43.78128 },
];

// Keys used to remember choices between visits
const STORAGE_KEY = "weather-last-place";
const SETTINGS_KEY = "weather-settings";

// Themes shown in the settings sheet (colors are only for the swatch preview;
// the real theme colors live in the CSS under [data-theme="..."])
const themes = [
  { id: "forest", name: "Forest", colors: ["#52e6a5", "#00251c"] },
  { id: "ocean", name: "Ocean", colors: ["#5cc8ff", "#00203a"] },
  { id: "sunset", name: "Sunset", colors: ["#ffa45c", "#3a1500"] },
  { id: "violet", name: "Violet", colors: ["#c4a1ff", "#1c0a3a"] },
];

// Unit switches shown in the settings sheet
const unitOptions = [
  {
    key: "temp",
    label: "Temperature",
    options: [
      { value: "C", label: "°C" },
      { value: "F", label: "°F" },
    ],
  },
  {
    key: "speed",
    label: "Wind speed",
    options: [
      { value: "kmh", label: "km/h" },
      { value: "mph", label: "mph" },
    ],
  },
  {
    key: "rain",
    label: "Rainfall",
    options: [
      { value: "mm", label: "mm" },
      { value: "in", label: "in" },
    ],
  },
  {
    key: "pressure",
    label: "Pressure",
    options: [
      { value: "hPa", label: "hPa" },
      { value: "inHg", label: "inHg" },
    ],
  },
];

const defaultSettings = {
  theme: "forest",
  temp: "C",
  speed: "kmh",
  rain: "mm",
  pressure: "hPa",
};

// Read the saved place name and find it in the list.
// Falls back to the first place if nothing is saved,
// the saved name no longer exists, or storage is unavailable.
function getSavedPlace() {
  try {
    const savedName = localStorage.getItem(STORAGE_KEY);
    const found = places.find((place) => place.name === savedName);
    return found || places[0];
  } catch {
    return places[0];
  }
}

// Read saved settings, keeping only values that are still valid.
function getSavedSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    const result = { ...defaultSettings };

    if (themes.some((theme) => theme.id === saved.theme)) {
      result.theme = saved.theme;
    }

    unitOptions.forEach((group) => {
      if (group.options.some((option) => option.value === saved[group.key])) {
        result[group.key] = saved[group.key];
      }
    });

    return result;
  } catch {
    return defaultSettings;
  }
}

function getAPI(place) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m,precipitation_probability,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7`;
}

function getWeather(code, isDay = 1) {
  if (code === 0) return { text: "Clear Sky", icon: isDay ? <Sun /> : <Moon /> };
  if (code <= 2) return { text: "Partly Cloudy", icon: isDay ? <CloudSun /> : <CloudMoon /> };
  if (code === 3) return { text: "Overcast", icon: <Cloud /> };
  if (code <= 48) return { text: "Foggy", icon: <CloudFog /> };
  if (code <= 57) return { text: "Drizzle", icon: <CloudDrizzle /> };
  if (code <= 67) return { text: "Rainy", icon: <CloudRain /> };
  if (code <= 77) return { text: "Snowy", icon: <CloudSnow /> };
  if (code <= 82) return { text: "Rain Showers", icon: <CloudRain /> };
  if (code <= 86) return { text: "Snow Showers", icon: <CloudSnow /> };
  return { text: "Thunderstorm", icon: <CloudLightning /> };
}

// Picks the look of the background from the current weather.
// The matching styles are in WeatherBackgrounds.css.
function getBackgroundType(code, isDay) {
  // Storms, snow and rain keep their look at night too
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";

  if (!isDay) return "night";

  if (code === 45 || code === 48) return "fog";
  if (code <= 1) return "sunny";
  return "cloudy";
}

function FirstPage() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Start with the last saved place (runs once on first render)
  const [selectedPlace, setSelectedPlace] = useState(getSavedPlace);

  // Theme + units, also remembered between visits
  const [settings, setSettings] = useState(getSavedSettings);

  // null = closed, search = search panel, more = details panel,
  // settings = settings panel
  const [activeSheet, setActiveSheet] = useState(null);

  // Remember which panel was open last, so its content stays
  // visible while the panel slides back down
  const lastSheetRef = useRef("more");
  if (activeSheet) {
    lastSheetRef.current = activeSheet;
  }
  const sheetType = activeSheet || lastSheetRef.current;

  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function fetchWeather() {
      try {
        setLoading(true);
        setError(false);

        const response = await fetch(getAPI(selectedPlace));

        if (!response.ok) {
          throw new Error("Failed to fetch weather");
        }

        const data = await response.json();
        setWeather(data);
      } catch (err) {
        setError(true);
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchWeather();
  }, [selectedPlace]);

  // Save settings whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable (e.g. private mode); ignore
    }
  }, [settings]);

  if (loading) {
    return <div className="loading">Loading weather...</div>;
  }

  if (error || !weather) {
    return <div className="loading">Unable to load weather data.</div>;
  }

  const current = weather.current;
  const daily = weather.daily;
  const hourly = weather.hourly;

  const currentWeather = getWeather(
    current.weather_code,
    current.is_day
  );

  // Background look for the current weather (sunny, rain, night, ...)
  const backgroundType = getBackgroundType(
    current.weather_code,
    current.is_day
  );

  // Unit helpers (Open-Meteo gives °C, km/h, mm and hPa)
  const showTemp = (celsius) =>
    Math.round(settings.temp === "F" ? (celsius * 9) / 5 + 32 : celsius);

  const showSpeed = (kmh) =>
    settings.speed === "mph"
      ? `${Math.round(kmh * 0.621371 * 10) / 10} mph`
      : `${kmh} km/h`;

  const showRain = (mm) =>
    settings.rain === "in"
      ? `${(mm / 25.4).toFixed(2)} in`
      : `${mm} mm`;

  const showPressure = (hpa) =>
    settings.pressure === "inHg"
      ? `${(hpa * 0.02953).toFixed(2)} inHg`
      : `${Math.round(hpa)} hPa`;

  // Get all 24 upcoming hours
  const nextHours = hourly.time
    .map((time, index) => ({
      time,
      temperature: hourly.temperature_2m[index],
      code: hourly.weather_code[index],
      isDay: hourly.is_day[index],
    }))
    .filter((hour) => new Date(hour.time) >= new Date(current.time))
    .slice(1, 25);

  // Next seven days
  const nextDays = daily.time.map((date, index) => ({
    date,
    code: daily.weather_code[index],
    max: daily.temperature_2m_max[index],
    min: daily.temperature_2m_min[index],
  }));

  // Search results
  const filteredPlaces = places.filter((place) =>
    place.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  function selectPlace(place) {
    setSelectedPlace(place);
    setActiveSheet(null);
    setSearchQuery("");

    // Remember this place for the next visit
    try {
      localStorage.setItem(STORAGE_KEY, place.name);
    } catch {
      // Storage can be unavailable (e.g. private mode); ignore
    }
  }

  function updateSetting(key, value) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <main
      className="weather-app"
      data-theme={settings.theme}
      data-weather={backgroundType}
    >

      {/* Drawn background scene (styled in WeatherBackgrounds.css) */}
      <div className="weather-scene" aria-hidden="true">
        <span className="sun" />
        <span className="moon" />
        <div className="stars" />
        <span className="cloud c1" />
        <span className="cloud c2" />
        <span className="cloud c3" />
        <div className="hills" />
      </div>

      {/* Header */}
      <header className="weather-header">
        <div className="logo">
          <span className="logo-mark">KTH</span>
        </div>

        <button
          className="settings"
          onClick={() => setActiveSheet("settings")}
          aria-label="Settings"
        >
          <SettingsIcon size={25} />
        </button>
      </header>

      {/* Current weather */}
      <section className="current-weather">
        <p className="place-name">{selectedPlace.name}</p>

        <div className="weather-main">
          <div className="main-icon">
            {currentWeather.icon}
          </div>

          <div className="temperature">
            {showTemp(current.temperature_2m)}
            <span>°{settings.temp}</span>
          </div>
        </div>

        <h2>{currentWeather.text}</h2>

        <p className="high-low">
          Feels like {showTemp(current.apparent_temperature)}°
        </p>

        <p className="high-low">
          H: {showTemp(daily.temperature_2m_max[0])}°
          {"  "}
          L: {showTemp(daily.temperature_2m_min[0])}°
        </p>
      </section>

      {/* Weather details */}
      <section className="weather-details">
        <div className="detail">
          <span className="detail-icon"><Droplets size={23} /></span>
          <strong>{current.relative_humidity_2m}%</strong>
          <span>Humidity</span>
        </div>

        <div className="detail">
          <span className="detail-icon"><Wind size={23} /></span>
          <strong>{showSpeed(current.wind_speed_10m)}</strong>
          <span>Wind</span>
        </div>

        <div className="detail">
          <span className="detail-icon"><Gauge size={23} /></span>
          <strong>{showPressure(current.surface_pressure)}</strong>
          <span>Pressure</span>
        </div>
      </section>

      {/* Next 24 hours */}
      <section className="forecast-section">
        <div className="section-header">
          <h3>Next Hours</h3>
        </div>

        <div className="hourly-forecast">
          {nextHours.map((hour) => {
            const info = getWeather(hour.code, hour.isDay);

            return (
              <div className="hour-item" key={hour.time}>
                <span>
                  {new Date(hour.time).toLocaleTimeString("en-US", {
                    hour: "numeric",
                  })}
                </span>

                <span className="hour-icon">{info.icon}</span>

                <strong>{showTemp(hour.temperature)}°</strong>
              </div>
            );
          })}
        </div>
      </section>

      {/* Seven-day forecast */}
      <section className="forecast-section weekly-section">
        <div className="section-header">
          <h3>7 Days Forecast</h3>
        </div>

        <div className="weekly-forecast">
          {nextDays.map((day, index) => {
            const info = getWeather(day.code);

            return (
              <div className="day-item" key={day.date}>
                <span className="day-name">
                  {index === 0
                    ? "Today"
                    : new Date(day.date).toLocaleDateString("en-US", {
                        weekday: "short",
                      })}
                </span>

                <span className="day-icon">{info.icon}</span>

                <div className="day-temperatures">
                  <strong>{showTemp(day.max)}°</strong>
                  <span>{showTemp(day.min)}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rising panel */}
      <section
        className={`more-sheet ${activeSheet ? "open" : ""} ${
          sheetType === "search" ? "search-sheet" : ""
        } ${sheetType === "settings" ? "settings-sheet" : ""}`}
      >
        {sheetType === "search" ? (
          <>
            <div className="sheet-header">
              <h3>Search Places</h3>

              <button onClick={() => setActiveSheet(null)}>
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              className="place-search-input"
              placeholder="Search for a place..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />

            <div className="search-results">
              {filteredPlaces.length > 0 ? (
                filteredPlaces.map((place) => (
                  <button
                    className={`place-result ${
                      selectedPlace.name === place.name ? "selected" : ""
                    }`}
                    key={place.name}
                    onClick={() => selectPlace(place)}
                  >
                    <span><MapPin size={18} /></span>
                    <span>{place.name}</span>

                    {selectedPlace.name === place.name && (
                      <span className="selected-mark"><Check size={18} /></span>
                    )}
                  </button>
                ))
              ) : (
                <p className="no-results">
                  No places found.
                </p>
              )}
            </div>
          </>
        ) : sheetType === "settings" ? (
          <>
            <div className="sheet-header">
              <h3>Settings</h3>

              <button onClick={() => setActiveSheet(null)}>
                <X size={18} />
              </button>
            </div>

            <h4 className="settings-title">Theme</h4>

            <div className="theme-options">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  className={`theme-option ${
                    settings.theme === theme.id ? "selected" : ""
                  }`}
                  onClick={() => updateSetting("theme", theme.id)}
                >
                  <span
                    className="theme-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${theme.colors[0]} 50%, ${theme.colors[1]} 50%)`,
                    }}
                  />
                  <span>{theme.name}</span>

                  {settings.theme === theme.id && (
                    <span className="selected-mark"><Check size={18} /></span>
                  )}
                </button>
              ))}
            </div>

            <h4 className="settings-title">Units</h4>

            <div className="unit-options">
              {unitOptions.map((group) => (
                <div className="unit-row" key={group.key}>
                  <span>{group.label}</span>

                  <div className="segmented">
                    {group.options.map((option) => (
                      <button
                        key={option.value}
                        className={
                          settings[group.key] === option.value ? "active" : ""
                        }
                        onClick={() => updateSetting(group.key, option.value)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="sheet-header">
              <h3>Weather Details</h3>

              <button onClick={() => setActiveSheet(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="more-details">
              <div className="more-card">
                <span><Thermometer size={25} /></span>
                <p>Feels Like</p>
                <strong>
                  {showTemp(current.apparent_temperature)}°{settings.temp}
                </strong>
              </div>

              <div className="more-card">
                <span><Sun size={25} /></span>
                <p>UV Index</p>
                <strong>{daily.uv_index_max[0]}</strong>
              </div>

              <div className="more-card">
                <span><CloudRain size={25} /></span>
                <p>Precipitation</p>
                <strong>{showRain(current.precipitation)}</strong>
              </div>

              <div className="more-card">
                <span><Sunrise size={25} /></span>
                <p>Sunrise</p>
                <strong>
                  {new Date(daily.sunrise[0]).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </strong>
              </div>

              <div className="more-card">
                <span><Sunset size={25} /></span>
                <p>Sunset</p>
                <strong>
                  {new Date(daily.sunset[0]).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </strong>
              </div>

              <div className="more-card">
                <span><Wind size={25} /></span>
                <p>Wind Speed</p>
                <strong>{showSpeed(current.wind_speed_10m)}</strong>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Bottom navigation */}
      <nav className="bottom-nav">
        <button
          className="nav-item active"
          onClick={() => setActiveSheet(null)}
        >
          <span><House size={26} /></span>
          <small>Home</small>
        </button>

        <button
          className={`nav-item ${activeSheet === "search" ? "active" : ""}`}
          onClick={() => {
            setSearchQuery("");
            setActiveSheet("search");
          }}
        >
          <span><Search size={26} /></span>
          <small>Search</small>
        </button>

        <button
          className={`nav-item ${activeSheet === "more" ? "active" : ""}`}
          onClick={() => setActiveSheet("more")}
        >
          <span><LayoutGrid size={26} /></span>
          <small>More</small>
        </button>
      </nav>

    </main>
  );
}

export default FirstPage;