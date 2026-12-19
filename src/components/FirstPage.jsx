import { useEffect, useState } from "react";
import "./FirstPage.css";

const API =
  "https://api.open-meteo.com/v1/forecast?latitude=35.78168&longitude=43.7765&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7";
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
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    async function fetchWeather() {
      try {
        const response = await fetch(API);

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
  }, []);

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

  // Get the next five hours
  const currentHour = new Date(current.time).getHours();

  const nextHours = hourly.time
    .map((time, index) => ({
      time,
      temperature: hourly.temperature_2m[index],
      code: hourly.weather_code[index],
    }))
    .filter((hour) => new Date(hour.time) >= new Date(current.time))
    .slice(1, 6);

  // Get the next seven days
  const nextDays = daily.time.map((date, index) => ({
    date,
    code: daily.weather_code[index],
    max: daily.temperature_2m_max[index],
    min: daily.temperature_2m_min[index],
  }));

  return (
    <main className="weather-app">

      {/* Header */}
      <header className="weather-header">
        <div className="location">
          <span>📍</span>
          <span>Chaxamira</span>
          <span className="dropdown">⌄</span>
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

      {/* Hourly forecast */}
      <section className="forecast-section">

        <div className="section-header">
          <h3>Next Hours</h3>
          <button onClick={() => setShowMore(true)}>
            See more →
          </button>
        </div>

        <div className="hourly-forecast">
          {nextHours.map((hour, index) => {
            const info = getWeather(hour.code);

            return (
              <div className="hour-item" key={hour.time}>
                <span>
                  {new Date(hour.time).toLocaleTimeString("en-US", {
                    hour: "numeric",
                  })}
                </span>

                <span className="hour-icon">{info.icon}</span>

                <strong>
                  {Math.round(hour.temperature)}°
                </strong>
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

      {/* Bottom navigation */}

      {/* More Weather Details */}
      <section className={`more-sheet ${showMore ? "open" : ""}`}>

        <div className="sheet-header">
          <h3>Weather Details</h3>

          <button onClick={() => setShowMore(false)}>
            ✕
          </button>
        </div>

        <div className="more-details">

          <div className="more-card">
            <span>🌡️</span>
            <p>Feels Like</p>
            <strong>{Math.round(current.apparent_temperature)}°C</strong>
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
                minute: "2-digit"
              })}
            </strong>
          </div>

          <div className="more-card">
            <span>🌇</span>
            <p>Sunset</p>
            <strong>
              {new Date(daily.sunset[0]).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit"
              })}
            </strong>
          </div>

          <div className="more-card">
            <span>💨</span>
            <p>Wind Speed</p>
            <strong>{current.wind_speed_10m} km/h</strong>
          </div>

        </div>

      </section>
      <nav className="bottom-nav">

        <button className="nav-item active">
          <span>⌂</span>
          <small>Home</small>
        </button>

        <button className="nav-item">
          <span>⌕</span>
          <small>Search</small>
        </button>

        <button className="nav-item">
          <span>♡</span>
          <small>Favorites</small>
        </button>

        <button className="nav-item">
          <span>▥</span>
          <small>More</small>
        </button>

      </nav>

    </main>
  );
}

export default FirstPage;