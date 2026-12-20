import { useEffect, useState } from "react";
import "./FirstPage.css";

const places = [
  {
    name: "Chaxamira",
    latitude: 35.78168,
    longitude: 43.7765,
  },
  {
    name: "Gamesh Tapa",
    latitude: 36.08619,
    longitude: 43.54333,
  },
  {
    name: "Lheban",
    latitude: 35.78168,
    longitude: 43.7765,
  },
  {
    name: "Demakar",
    latitude: 35.78168,
    longitude: 43.7765,
  },
];

// Key used to remember the last selected place
const STORAGE_KEY = "weather-last-place";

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

function getAPI(place) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7`;
}

function getWeather(code, isDay = 1) {
  if (code === 0) return { text: "Clear Sky", icon: isDay ? "☀️" : "🌙" };
  if (code <= 2) return { text: "Partly Cloudy", icon: "🌤️" };
  if (code === 3) return { text: "Overcast", icon: "☁️" };
  if (code <= 48) return { text: "Foggy", icon: "🌫️" };
  if (code <= 57) return { text: "Drizzle", icon: "🌦️" };
  if (code <= 67) return { text: "Rainy", icon: "🌧️" };
  if (code <= 77) return { text: "Snowy", icon: "❄️" };
  if (code <= 82) return { text: "Rain Showers", icon: "🌦️" };
  if (code <= 86) return { text: "Snow Showers", icon: "🌨️" };
  return { text: "Thunderstorm", icon: "⛈️" };
}

function FirstPage() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Start with the last saved place (runs once on first render)
  const [selectedPlace, setSelectedPlace] = useState(getSavedPlace);

  // null = closed, search = search panel, more = details panel
  const [activeSheet, setActiveSheet] = useState(null);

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

  // Get all 24 upcoming hours
  const nextHours = hourly.time
    .map((time, index) => ({
      time,
      temperature: hourly.temperature_2m[index],
      code: hourly.weather_code[index],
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

  return (
    <main className="weather-app">

      {/* Header */}
      <header className="weather-header">
        <div className="location">
          <span>📍</span>
          <span>{selectedPlace.name}</span>
        </div>

        <button className="settings">⚙</button>
      </header>

      {/* Current weather */}
      <section className="current-weather">
        <div className="weather-main">
          <div className="main-icon">
            {currentWeather.icon}
          </div>

          <div className="temperature">
            {Math.round(current.temperature_2m)}
            <span>°C</span>
          </div>
        </div>

        <h2>{currentWeather.text}</h2>

        <p className="high-low">
          Feels like {Math.round(current.apparent_temperature)}°
        </p>

        <p className="high-low">
          H: {Math.round(daily.temperature_2m_max[0])}°
          {"  "}
          L: {Math.round(daily.temperature_2m_min[0])}°
        </p>
      </section>

      {/* Weather details */}
      <section className="weather-details">
        <div className="detail">
          <span className="detail-icon">💧</span>
          <strong>{current.relative_humidity_2m}%</strong>
          <span>Humidity</span>
        </div>

        <div className="detail">
          <span className="detail-icon">〰</span>
          <strong>{current.wind_speed_10m} km/h</strong>
          <span>Wind</span>
        </div>

        <div className="detail">
          <span className="detail-icon">◉</span>
          <strong>{Math.round(current.surface_pressure)} hPa</strong>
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
            const info = getWeather(hour.code);

            return (
              <div className="hour-item" key={hour.time}>
                <span>
                  {new Date(hour.time).toLocaleTimeString("en-US", {
                    hour: "numeric",
                  })}
                </span>

                <span className="hour-icon">{info.icon}</span>

                <strong>{Math.round(hour.temperature)}°</strong>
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
                  <strong>{Math.round(day.max)}°</strong>
                  <span>{Math.round(day.min)}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rising panel */}
      <section
        className={`more-sheet ${activeSheet ? "open" : ""} ${
          activeSheet === "search" ? "search-sheet" : ""
        }`}
      >
        {activeSheet === "search" ? (
          <>
            <div className="sheet-header">
              <h3>Search Places</h3>

              <button onClick={() => setActiveSheet(null)}>
                ✕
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
                    <span>📍</span>
                    <span>{place.name}</span>

                    {selectedPlace.name === place.name && (
                      <span className="selected-mark">✓</span>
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
        ) : (
          <>
            <div className="sheet-header">
              <h3>Weather Details</h3>

              <button onClick={() => setActiveSheet(null)}>
                ✕
              </button>
            </div>

            <div className="more-details">
              <div className="more-card">
                <span>🌡️</span>
                <p>Feels Like</p>
                <strong>
                  {Math.round(current.apparent_temperature)}°C
                </strong>
              </div>

              <div className="more-card">
                <span>☀️</span>
                <p>UV Index</p>
                <strong>{daily.uv_index_max[0]}</strong>
              </div>

              <div className="more-card">
                <span>🌧️</span>
                <p>Precipitation</p>
                <strong>{current.precipitation} mm</strong>
              </div>

              <div className="more-card">
                <span>🌅</span>
                <p>Sunrise</p>
                <strong>
                  {new Date(daily.sunrise[0]).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </strong>
              </div>

              <div className="more-card">
                <span>🌇</span>
                <p>Sunset</p>
                <strong>
                  {new Date(daily.sunset[0]).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </strong>
              </div>

              <div className="more-card">
                <span>💨</span>
                <p>Wind Speed</p>
                <strong>{current.wind_speed_10m} km/h</strong>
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
          <span>⌂</span>
          <small>Home</small>
        </button>

        <button
          className={`nav-item ${activeSheet === "search" ? "active" : ""}`}
          onClick={() => {
            setSearchQuery("");
            setActiveSheet("search");
          }}
        >
          <span>⌕</span>
          <small>Search</small>
        </button>

        <button
          className={`nav-item ${activeSheet === "more" ? "active" : ""}`}
          onClick={() => setActiveSheet("more")}
        >
          <span>▥</span>
          <small>More</small>
        </button>
      </nav>

    </main>
  );
}

export default FirstPage;