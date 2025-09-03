// import React, { useEffect, useState } from "react";

// /**
//  * WeatherApp.jsx
//  * Single-file React + Tailwind CSS weather app using Open-Meteo APIs.
//  *
//  * Instructions:
//  * - This is a single React component (no TypeScript).
//  * - Style uses Tailwind CSS utility classes; ensure Tailwind is configured in your project.
//  *
//  * Features:
//  * - Search city -> Geocoding (Open-Meteo geocoding API)
//  * - Fetch weather (current + hourly humidity + daily forecast) from Open-Meteo
//  * - Shows current weather (temp, humidity, wind, condition)
//  * - Shows 5-day forecast
//  * - Error handling + loading states
//  * - Responsive, modern UI
//  */

// export default function App() {
//   const [query, setQuery] = useState("");
//   const [cityDisplay, setCityDisplay] = useState(null);
//   const [coords, setCoords] = useState(null);
//   const [current, setCurrent] = useState(null);
//   const [humidity, setHumidity] = useState(null);
//   const [daily, setDaily] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);
//   const [unit, setUnit] = useState("C"); // Celsius default

//   // helper: map Open-Meteo weathercode to friendly label + emoji
//   const weatherCodeToIcon = (code) => {
//     // Source: Open-Meteo weather codes (simplified)
//     // 0: Clear sky, 1-3: Mainly clear, partly cloudy, and overcast
//     // 45,48: Fog
//     // 51,53,55,56,57: Drizzle
//     // 61,63,65,66,67: Rain
//     // 71,73,75,77: Snow
//     // 80,81,82: Rain showers
//     // 95,96,99: Thunderstorm
//     if (code === 0) return { emoji: "☀️", label: "Clear" };
//     if (code === 1 || code === 2) return { emoji: "🌤️", label: "Partly Cloudy" };
//     if (code === 3) return { emoji: "☁️", label: "Overcast" };
//     if (code === 45 || code === 48) return { emoji: "🌫️", label: "Fog" };
//     if ([51, 53, 55, 56, 57].includes(code)) return { emoji: "🌦️", label: "Drizzle" };
//     if ([61, 63, 65, 66, 67].includes(code)) return { emoji: "🌧️", label: "Rain" };
//     if ([71, 73, 75, 77].includes(code)) return { emoji: "❄️", label: "Snow" };
//     if ([80, 81, 82].includes(code)) return { emoji: "🌦️", label: "Showers" };
//     if ([95, 96, 99].includes(code)) return { emoji: "⛈️", label: "Thunderstorm" };
//     return { emoji: "🌈", label: "Weather" };
//   };

//   // Format date nicely
//   const formatDate = (iso) => {
//     try {
//       const d = new Date(iso);
//       return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
//     } catch {
//       return iso;
//     }
//   };

//   // Convert temperature if needed
//   const formatTemp = (t) => {
//     if (t === null || t === undefined) return "--";
//     if (unit === "C") return `${Math.round(t)}°C`;
//     // C -> F
//     const f = (t * 9) / 5 + 32;
//     return `${Math.round(f)}°F`;
//   };

//   // Search handler: geocode + fetch weather
//   const handleSearch = async (e) => {
//     if (e) e.preventDefault();
//     const q = query.trim();
//     if (!q) {
//       setError("Please enter a city name.");
//       return;
//     }
//     setLoading(true);
//     setError(null);
//     setCityDisplay(null);
//     setCoords(null);
//     setCurrent(null);
//     setHumidity(null);
//     setDaily(null);

//     try {
//       // 1) Geocoding - Open-Meteo Geocoding API
//       const geoRes = await fetch(
//         `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`
//       );
//       if (!geoRes.ok) throw new Error("Failed to fetch geocoding data.");
//       const geoData = await geoRes.json();
//       if (!geoData.results || geoData.results.length === 0) {
//         setError("City not found. Try a different name.");
//         setLoading(false);
//         return;
//       }

//       // Prefer exact match or first result
//       const best = geoData.results[0];
//       // Put display friendly name
//       const display = `${best.name}${best.admin1 ? ", " + best.admin1 : ""}${best.country ? ", " + best.country : ""}`;
//       setCityDisplay(display);
//       setCoords({ lat: best.latitude, lon: best.longitude, timezone: best.timezone });

//       // 2) Fetch weather from Open-Meteo: current weather + hourly humidity + daily forecast
//       // We'll request:
//       // - current_weather=true
//       // - hourly=relativehumidity_2m (to get humidity at current hour)
//       // - daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode
//       // - timezone=auto to get local times
//       const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
//       weatherUrl.searchParams.set("latitude", best.latitude);
//       weatherUrl.searchParams.set("longitude", best.longitude);
//       weatherUrl.searchParams.set("current_weather", "true");
//       weatherUrl.searchParams.set("hourly", "relativehumidity_2m,temperature_2m,windspeed_10m");
//       weatherUrl.searchParams.set(
//         "daily",
//         "temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode"
//       );
//       weatherUrl.searchParams.set("timezone", "auto");

//       const weatherRes = await fetch(weatherUrl.toString());
//       if (!weatherRes.ok) throw new Error("Failed to fetch weather data.");
//       const weatherJson = await weatherRes.json();

//       // Extract current weather
//       if (weatherJson.current_weather) {
//         setCurrent(weatherJson.current_weather);
//       } else {
//         setCurrent(null);
//       }

//       // Extract humidity: find index of current time in hourly.time
//       try {
//         if (weatherJson.hourly && weatherJson.hourly.time && weatherJson.hourly.relativehumidity_2m) {
//           const times = weatherJson.hourly.time;
//           const humArr = weatherJson.hourly.relativehumidity_2m;
//           // Use current_weather.time as a key (should be same format)
//           const currentTime = weatherJson.current_weather?.time ?? times[0];
//           const idx = times.indexOf(currentTime);
//           let humValue = null;
//           if (idx !== -1) humValue = humArr[idx];
//           else {
//             // fallback: find nearest time index by comparing timestamps
//             const currentTs = new Date(currentTime).getTime();
//             let nearestIdx = 0;
//             let nearestDiff = Infinity;
//             times.forEach((t, i) => {
//               const diff = Math.abs(new Date(t).getTime() - currentTs);
//               if (diff < nearestDiff) {
//                 nearestIdx = i;
//                 nearestDiff = diff;
//               }
//             });
//             humValue = humArr[nearestIdx];
//           }
//           setHumidity(humValue);
//         } else {
//           setHumidity(null);
//         }
//       } catch (e) {
//         setHumidity(null);
//       }

//       // Extract daily forecast (limit to next 5 days)
//       if (weatherJson.daily) {
//         const dd = weatherJson.daily;
//         const count = Math.min(dd.time.length, 7);
//         const dailyArr = [];
//         for (let i = 0; i < count; i++) {
//           dailyArr.push({
//             date: dd.time[i],
//             max: dd.temperature_2m_max[i],
//             min: dd.temperature_2m_min[i],
//             precip: dd.precipitation_sum ? dd.precipitation_sum[i] : null,
//             weathercode: dd.weathercode ? dd.weathercode[i] : null,
//           });
//         }
//         setDaily(dailyArr.slice(0, 5)); // show 5-day forecast
//       } else {
//         setDaily(null);
//       }
//     } catch (err) {
//       console.error(err);
//       setError(err.message || "An error occurred while fetching weather.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Quick sample search on mount (optional). We'll not auto-run to respect user's input.

//   // Small UI helpers
//   const WindInfo = ({ speed, dir }) => {
//     if (speed === null || speed === undefined) return null;
//     const dirLabel = dirToCardinal(dir);
//     return (
//       <div className="flex items-center gap-2 text-sm">
//         <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
//           <path d="M3 12h13" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
//           <path d="M17 8l4 4-4 4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
//         </svg>
//         <div>
//           {Math.round(speed)} m/s {dirLabel ? `• ${dirLabel}` : ""}
//         </div>
//       </div>
//     );
//   };

//   function dirToCardinal(deg) {
//     if (deg === null || deg === undefined) return "";
//     const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW", "N"];
//     const ix = Math.round((deg % 360) / 45);
//     return directions[ix];
//   }

//   // Nice placeholder background gradient
//   return (
//     <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-slate-100 flex items-center justify-center p-6">
//       <div className="w-full max-w-4xl">
//         <div className="flex flex-col md:flex-row gap-6">
//           {/* Left: Search + Current */}
//           <div className="flex-1 bg-white/5 backdrop-blur-sm border border-white/6 rounded-2xl p-6 shadow-lg">
//             <form onSubmit={handleSearch} className="mb-4">
//               <label className="block text-sm font-medium text-slate-300 mb-2">Search city</label>
//               <div className="flex gap-2">
//                 <input
//                   type="text"
//                   value={query}
//                   onChange={(e) => setQuery(e.target.value)}
//                   placeholder="e.g., London, New York, Mumbai"
//                   className="flex-1 bg-transparent border border-white/10 placeholder:text-slate-400 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-slate-600"
//                   aria-label="City name"
//                 />
//                 <button
//                   type="submit"
//                   className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-500 hover:opacity-95 text-white px-4 py-3 rounded-xl shadow"
//                 >
//                   {loading ? (
//                     <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
//                       <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-40" />
//                       <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
//                     </svg>
//                   ) : (
//                     <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
//                       <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                       <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="2" />
//                     </svg>
//                   )}
//                   <span className="text-sm font-semibold">Search</span>
//                 </button>
//               </div>
//               <div className="mt-3 flex items-center justify-between gap-4">
//                 <div className="text-xs text-slate-400">Powered by Open-Meteo</div>
//                 <div className="flex items-center gap-2">
//                   <button
//                     type="button"
//                     onClick={() => setUnit("C")}
//                     className={`text-xs px-2 py-1 rounded ${unit === "C" ? "bg-white/10" : "hover:bg-white/5"}`}
//                   >
//                     °C
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setUnit("F")}
//                     className={`text-xs px-2 py-1 rounded ${unit === "F" ? "bg-white/10" : "hover:bg-white/5"}`}
//                   >
//                     °F
//                   </button>
//                 </div>
//               </div>
//             </form>

//             {/* Error / Info */}
//             {error && (
//               <div className="mb-4 rounded-lg bg-rose-900/30 border border-rose-600/40 p-3 text-sm text-rose-200">
//                 {error}
//               </div>
//             )}

//             {!cityDisplay && !loading && !error && (
//               <div className="py-8 px-4 text-center text-slate-400">
//                 Try searching for a city to see current weather and a 5-day forecast.
//               </div>
//             )}

//             {/* Current weather card */}
//             {cityDisplay && current && (
//               <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
//                 <div className="col-span-1 p-4 rounded-xl bg-gradient-to-br from-white/5 to-white/3 border border-white/6">
//                   <div className="flex items-start justify-between">
//                     <div>
//                       <div className="text-slate-300 text-sm mb-1">Current — {cityDisplay}</div>
//                       <div className="flex items-center gap-3">
//                         <div className="text-4xl font-bold">{formatTemp(current.temperature)}</div>
//                         <div className="text-slate-300">
//                           <div className="text-sm">Feels like: n/a</div>
//                         </div>
//                       </div>
//                       <div className="mt-3 text-sm text-slate-300 flex gap-4 flex-wrap">
//                         <div className="flex items-center gap-2">
//                           <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
//                             <path d="M12 3v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                             <path d="M12 18v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                             <path d="M4.2 19.8l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                             <path d="M17.7 8.3l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                           </svg>
//                           <div>{current.temperature}°C</div>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
//                             <path d="M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                             <path d="M12 3v18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                           </svg>
//                           <div>{humidity !== null ? `${humidity}%` : "—"} humidity</div>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
//                             <path d="M3 12h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                             <path d="M17 8l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
//                           </svg>
//                           <div>{Math.round(current.windspeed || 0)} m/s</div>
//                         </div>
//                       </div>
//                     </div>

//                     <div className="text-right">
//                       <div className="text-5xl">
//                         {weatherCodeToIcon(current.weathercode).emoji}
//                       </div>
//                       <div className="mt-1 text-sm text-slate-300">
//                         {weatherCodeToIcon(current.weathercode).label}
//                       </div>
//                       <div className="mt-2 text-xs text-slate-400">Updated: {new Date(current.time).toLocaleString()}</div>
//                     </div>
//                   </div>

//                   {/* Wind details */}
//                   <div className="mt-4 flex items-center justify-between gap-4">
//                     <div className="text-sm text-slate-300">
//                       <div className="font-medium">Wind</div>
//                       <WindInfo speed={current.windspeed} dir={current.winddirection} />
//                     </div>

//                     <div className="text-sm text-slate-300">
//                       <div className="font-medium">Coordinates</div>
//                       <div>{coords?.lat?.toFixed(3)}, {coords?.lon?.toFixed(3)}</div>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Small map-like / extra info stub */}
//                 <div className="col-span-1 p-4 rounded-xl bg-white/3 border border-white/6">
//                   <div className="text-sm text-slate-300 mb-2">Quick Stats</div>
//                   <div className="grid grid-cols-2 gap-3">
//                     <div className="p-3 bg-white/5 rounded-lg">
//                       <div className="text-xs text-slate-400">Timezone</div>
//                       <div className="mt-1 text-sm">{coords?.timezone || "auto"}</div>
//                     </div>
//                     <div className="p-3 bg-white/5 rounded-lg">
//                       <div className="text-xs text-slate-400">Pressure</div>
//                       <div className="mt-1 text-sm">—</div>
//                     </div>
//                     <div className="p-3 bg-white/5 rounded-lg">
//                       <div className="text-xs text-slate-400">Visibility</div>
//                       <div className="mt-1 text-sm">—</div>
//                     </div>
//                     <div className="p-3 bg-white/5 rounded-lg">
//                       <div className="text-xs text-slate-400">Precip (today)</div>
//                       <div className="mt-1 text-sm">{daily && daily[0]?.precip !== null ? `${daily[0].precip} mm` : "—"}</div>
//                     </div>
//                   </div>

//                   <div className="mt-4 text-xs text-slate-400">
//                     Note: Data from Open-Meteo (free, no API key required).
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* Loading indicator */}
//             {loading && (
//               <div className="mt-4 p-4 rounded-lg border border-white/6 bg-white/3 text-slate-200">
//                 Fetching weather... please wait.
//               </div>
//             )}
//           </div>

//           {/* Right: Forecast */}
//           <div className="w-full md:w-96 bg-white/5 backdrop-blur-sm border border-white/6 rounded-2xl p-6 shadow-lg">
//             <div className="flex items-center justify-between mb-4">
//               <div>
//                 <div className="text-sm text-slate-300">5-Day Forecast</div>
//                 <div className="text-xs text-slate-400">{cityDisplay || "Search a city"}</div>
//               </div>
//               <div className="text-xs text-slate-400">{new Date().toLocaleDateString()}</div>
//             </div>

//             {daily && daily.length > 0 ? (
//               <div className="space-y-3">
//                 {daily.map((d) => {
//                   const wc = weatherCodeToIcon(d.weathercode);
//                   return (
//                     <div key={d.date} className="flex items-center justify-between p-3 rounded-lg bg-white/3 border border-white/6">
//                       <div className="flex items-center gap-3">
//                         <div className="text-2xl">{wc.emoji}</div>
//                         <div>
//                           <div className="text-sm font-medium">{formatDate(d.date)}</div>
//                           <div className="text-xs text-slate-400">{wc.label}</div>
//                         </div>
//                       </div>

//                       <div className="text-right">
//                         <div className="text-sm font-semibold">
//                           {formatTemp(d.max)} / <span className="text-slate-300 font-normal">{formatTemp(d.min)}</span>
//                         </div>
//                         <div className="text-xs text-slate-400 mt-1">{d.precip !== null ? `${d.precip} mm` : "—"} precipitation</div>
//                       </div>
//                     </div>
//                   );
//                 })}
//               </div>
//             ) : (
//               <div className="text-sm text-slate-400">
//                 No forecast available. Search for a city to load forecast data.
//               </div>
//             )}

//             {/* attribution */}
//             <div className="mt-6 text-xs text-slate-500">
//               Forecast courtesy of Open-Meteo — free, public weather API.
//             </div>
//           </div>
//         </div>

//         {/* Footer */}
//         <div className="mt-6 text-center text-xs text-slate-500">
//           Built with React + Tailwind · Open-Meteo APIs
//         </div>
//       </div>
//     </div>
//   );
// }

// WeatherApp.jsx
// Single-file React + Tailwind CSS Weather App using Open-Meteo
// Drop this into a create-react-app / Vite React project with Tailwind configured.
// No external libraries. Uses Open-Meteo geocoding + forecast APIs.

import React, { useEffect, useState, useRef } from "react";

/**
 * Notes:
 * - Uses Open-Meteo geocoding: https://geocoding-api.open-meteo.com/v1/search?name={city}
 * - Uses Open-Meteo forecast: https://api.open-meteo.com/v1/forecast
 * - All UI is in this single file. No TypeScript.
 */

export default function App() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(null); // selected city object {name, country, latitude, longitude, timezone}
  const [suggestions, setSuggestions] = useState([]);
  const [weather, setWeather] = useState(null); // combined weather data
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [units, setUnits] = useState("metric"); // 'metric' or 'imperial'
  const abortControllerRef = useRef(null);

  // debounce search suggestions
  useEffect(() => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }
    const id = setTimeout(() => {
      fetchSuggestions(query);
    }, 350);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    // If user selects a city, fetch weather
    if (!city) return;
    fetchWeatherForCity(city);
    // cleanup any in-flight requests on city change
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, units]);

  async function fetchSuggestions(q) {
    setError(null);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        q
      )}&count=6&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Geocoding API error");
      const data = await res.json();
      if (!data || !data.results) {
        setSuggestions([]);
        return;
      }
      setSuggestions(data.results);
    } catch (err) {
      // don't surface too aggressively; suggestions failing is not fatal
      console.error("Suggestion error", err);
      setSuggestions([]);
    }
  }

  function handleSelectSuggestion(s) {
    setQuery(`${s.name}${s.admin1 ? ", " + s.admin1 : ""} ${s.country ? ", " + s.country : ""}`);
    setSuggestions([]);
    setCity({
      name: s.name,
      admin1: s.admin1,
      country: s.country,
      latitude: s.latitude,
      longitude: s.longitude,
      timezone: s.timezone || "auto",
    });
  }

  function handleSearchSubmit(e) {
    e && e.preventDefault();
    setError(null);
    setSuggestions([]);
    if (!query || query.trim().length === 0) {
      setError("Please type a city name.");
      return;
    }
    // Try to geocode directly (take first result)
    geocodeAndSetCity(query.trim());
  }

  async function geocodeAndSetCity(q) {
    setLoading(true);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        q
      )}&count=5&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Geocoding failed.");
      const data = await res.json();
      if (!data || !data.results || data.results.length === 0) {
        setError("City not found. Try a different name.");
        setLoading(false);
        return;
      }
      const s = data.results[0];
      setCity({
        name: s.name,
        admin1: s.admin1,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: s.timezone || "auto",
      });
    } catch (err) {
      console.error(err);
      setError("Unable to find that city.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchWeatherForCity(c) {
    setLoading(true);
    setError(null);
    setWeather(null);

    // Abort previous fetches
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const lat = c.latitude;
      const lon = c.longitude;

      // We request:
      // - current_weather=true
      // - hourly: relativehumidity_2m, precipitation, windspeed_10m (for hourly wind if desired)
      // - daily: temperature_2m_max, temperature_2m_min, precipitation_sum, sunrise, sunset
      // - timezone: use the city's timezone to get local times
      const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current_weather: "true",
        hourly: "relativehumidity_2m,precipitation,windspeed_10m",
        daily:
          "temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset,weathercode",
        timezone: c.timezone || "auto",
      });

      // open-meteo supports temperature_unit and windspeed_unit via parameters?
      // It supports 'temperature_unit' and 'windspeed_unit'. We'll request metric or imperial accordingly.
      if (units === "imperial") {
        params.set("temperature_unit", "fahrenheit");
        params.set("windspeed_unit", "mph");
        // precipitation unit remains mm in API but we'll show interpretation
      } else {
        params.set("temperature_unit", "celsius");
        params.set("windspeed_unit", "kmh");
      }

      const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error("Weather API error");
      const data = await res.json();

      if (!data) throw new Error("No data returned from weather API");

      // Determine humidity for current hour:
      let humidity = null;
      try {
        if (data.hourly && data.hourly.time && data.hourly.relativehumidity_2m) {
          // find index where hourly.time === current_weather.time (both in same timezone)
          const curTime = data.current_weather?.time;
          const idx = data.hourly.time.indexOf(curTime);
          if (idx !== -1) {
            humidity = data.hourly.relativehumidity_2m[idx];
          } else {
            // fallback: use nearest hour by ISO string matching prefix date+hour
            const curHour = curTime?.slice(0, 13);
            const altIdx = data.hourly.time.findIndex((t) => t.slice(0, 13) === curHour);
            if (altIdx !== -1) humidity = data.hourly.relativehumidity_2m[altIdx];
          }
        }
      } catch (err) {
        humidity = null;
      }

      // Build daily forecast list: take next 5 days (including today)
      const daily = (data.daily && data.daily.time) ? data.daily.time.map((t, i) => ({
        date: data.daily.time[i],
        temp_max: data.daily.temperature_2m_max ? data.daily.temperature_2m_max[i] : null,
        temp_min: data.daily.temperature_2m_min ? data.daily.temperature_2m_min[i] : null,
        precipitation: data.daily.precipitation_sum ? data.daily.precipitation_sum[i] : null,
        sunrise: data.daily.sunrise ? data.daily.sunrise[i] : null,
        sunset: data.daily.sunset ? data.daily.sunset[i] : null,
        weathercode: data.daily.weathercode ? data.daily.weathercode[i] : null,
      })) : [];

      setWeather({
        raw: data,
        current: data.current_weather || null,
        humidity,
        daily,
        timezone: data.timezone || c.timezone || "auto",
      });
    } catch (err) {
      if (err.name === "AbortError") {
        console.log("Fetch aborted");
      } else {
        console.error(err);
        setError("Failed to fetch weather. Try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleUnitToggle() {
    setUnits((u) => (u === "metric" ? "imperial" : "metric"));
  }

  function clearAll() {
    setQuery("");
    setCity(null);
    setWeather(null);
    setSuggestions([]);
    setError(null);
  }

  // Helper: format temperature with unit symbol
  function formatTemp(value) {
    if (value === null || value === undefined) return "—";
    return `${Math.round(value)}°${units === "metric" ? "C" : "F"}`;
  }

  function formatNumber(value, decimals = 0) {
    if (value === null || value === undefined) return "—";
    return Number(value).toFixed(decimals);
  }

  function formatWindSpeed(value) {
    if (value === null || value === undefined) return "—";
    return `${formatNumber(value, 1)} ${units === "metric" ? "km/h" : "mph"}`;
  }

  function getWeatherIcon(code, size = 28) {
    // Map some common open-meteo weather codes to simple SVG icons
    // Keep icons minimal and inline so no external assets.
    // Reference: weathercode 0 clear, 1-3 partly cloudy, 45/48 fog, 51-67 drizzle, 71-77 snow, 80-86 rain, 95-99 thunder
    const common = {
      clear: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
          <g stroke="currentColor" strokeWidth="1.4">
            <path d="M12 1.8v2.4" />
            <path d="M12 19.8v2.4" />
            <path d="M4.8 4.8l1.7 1.7" />
            <path d="M17.5 17.5l1.7 1.7" />
            <path d="M1.8 12h2.4" />
            <path d="M19.8 12h2.4" />
            <path d="M4.8 19.2l1.7-1.7" />
            <path d="M17.5 6.5l1.7-1.7" />
          </g>
        </svg>
      ),
      partly: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M3 15.5a7 7 0 0013.94 1.79A5 5 0 1010 7.5" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      ),
      cloud: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M20 16.5A4.5 4.5 0 0015.5 12H8.8A3.8 3.8 0 105 17.5h14z" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      ),
      rain: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M20 16.5A4.5 4.5 0 0015.5 12H8.8A3.8 3.8 0 105 17.5h14z" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M8 20v2" />
            <path d="M12 20v2" />
            <path d="M16 20v2" />
          </g>
        </svg>
      ),
      snow: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 3v18M3 12h18M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      ),
      thunder: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" stroke="currentColor" strokeWidth="1.2" fill="none" />
        </svg>
      ),
      fog: (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
          <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M3 7h18" />
            <path d="M5 12h14" />
            <path d="M2 17h20" />
          </g>
        </svg>
      ),
    };

    if (code === null || code === undefined) return common.cloud;

    if (code === 0) return common.clear;
    if (code === 1 || code === 2 || code === 3) return common.partly;
    if (code === 45 || code === 48) return common.fog;
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95].includes(code)) return common.rain;
    if ([71, 73, 75, 77, 85, 86].includes(code)) return common.snow;
    if ([95, 96, 99].includes(code)) return common.thunder;
    return common.cloud;
  }

  function formatDateLabel(dateStr) {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    } catch {
      return dateStr;
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-600 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">Weather — Clean & Modern</h1>
            <p className="text-sm text-slate-500 mt-1">Enter a city to get current conditions and a multi-day forecast.</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleUnitToggle}
              className="px-3 py-1 rounded-full bg-white shadow-sm border text-sm hover:shadow-md transition"
              title="Toggle units"
            >
              {units === "metric" ? "°C / km/h" : "°F / mph"}
            </button>
            <button
              onClick={clearAll}
              className="px-3 py-1 rounded-full bg-white shadow-sm border text-sm hover:shadow-md transition"
              title="Clear"
            >
              Clear
            </button>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* LEFT: Search + suggestions + small summary */}
          <section className="md:col-span-1 bg-white rounded-2xl shadow p-5">
            <form onSubmit={handleSearchSubmit}>
              <label className="block text-sm font-medium text-slate-600 mb-2">City</label>
              <div className="relative">
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g.,London"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300"
                  aria-label="City name"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1/2 -translate-y-1/2 bg-sky-600 text-white px-3 py-2 rounded-lg shadow hover:bg-sky-700 transition text-sm"
                >
                  Search
                </button>
              </div>
            </form>

            {suggestions && suggestions.length > 0 && (
              <ul className="mt-3 space-y-2 max-h-48 overflow-auto">
                {suggestions.map((s, i) => (
                  <li
                    key={`${s.id || s.name}-${i}`}
                    onClick={() => handleSelectSuggestion(s)}
                    className="cursor-pointer hover:bg-sky-50 rounded-lg px-3 py-2 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-800">{s.name}{s.admin1 ? `, ${s.admin1}` : ""}</div>
                      <div className="text-xs text-slate-500">{s.country} • {s.latitude.toFixed(2)}, {s.longitude.toFixed(2)}</div>
                    </div>
                    <div className="text-xs text-slate-400">Select</div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Selected</div>
                  <div className="text-sm font-medium text-slate-800">
                    {city ? `${city.name}${city.admin1 ? ", " + city.admin1 : ""}, ${city.country}` : "None"}
                  </div>
                </div>
                <div className="text-xs text-slate-400">{city ? city.timezone : ""}</div>
              </div>

              <div className="mt-4">
                {loading ? (
                  <div className="text-sm text-slate-500">Loading weather...</div>
                ) : error ? (
                  <div className="text-sm text-red-600">{error}</div>
                ) : weather && weather.current ? (
                  <div className="mt-1">
                    <div className="flex items-center space-x-3">
                      <div className="bg-slate-50 p-3 rounded-2xl">
                        {getWeatherIcon(weather.current.weathercode, 34)}
                      </div>
                      <div>
                        <div className="text-lg font-semibold">{formatTemp(weather.current.temperature)}</div>
                        <div className="text-xs text-slate-500">{weather.current.weathercode === 0 ? "Clear" : "Conditions"}</div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-600">
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <div className="text-xs">Feels like</div>
                        <div className="font-medium">{formatTemp(weather.current.temperature)}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <div className="text-xs">Wind</div>
                        <div className="font-medium">{formatWindSpeed(weather.current.windspeed)}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <div className="text-xs">Humidity</div>
                        <div className="font-medium">{weather.humidity !== null ? `${Math.round(weather.humidity)}%` : "—"}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg">
                        <div className="text-xs">Time</div>
                        <div className="font-medium">{weather.current.time}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-400 mt-2">Search a city to see details.</div>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT: Big weather panel spanning two columns */}
          <section className="md:col-span-2 grid grid-rows-[auto,1fr] gap-6">
            <div className="bg-white rounded-2xl shadow p-6 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-500">Current Location</div>
                <div className="text-xl font-semibold text-slate-900">
                  {city ? `${city.name}${city.admin1 ? ", " + city.admin1 : ""} — ${city.country}` : "No location selected"}
                </div>
                <div className="text-xs text-slate-400 mt-1">{city ? `Lat ${city.latitude.toFixed(2)} • Lon ${city.longitude.toFixed(2)}` : ""}</div>
              </div>

              <div className="flex items-center space-x-4">
                {loading ? (
                  <div className="text-sm text-slate-500">Fetching…</div>
                ) : weather && weather.current ? (
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="text-3xl font-bold">{formatTemp(weather.current.temperature)}</div>
                      <div className="text-sm text-slate-500">{formatWindSpeed(weather.current.windspeed)} • Hum {weather.humidity !== null ? `${Math.round(weather.humidity)}%` : "—"}</div>
                    </div>
                    <div className="w-20 h-20 flex items-center justify-center bg-slate-50 rounded-xl">
                      {getWeatherIcon(weather.current.weathercode, 44)}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-400">—</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">7-Day Forecast</h2>

              {!weather && !loading ? (
                <div className="text-sm text-slate-500">No forecast to display. Try searching a city.</div>
              ) : loading ? (
                <div className="text-sm text-slate-500">Loading forecast…</div>
              ) : weather && weather.daily && weather.daily.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {weather.daily.slice(0, 7).map((d, i) => (
                    <article key={d.date + i} className="p-4 rounded-xl bg-gradient-to-b from-white to-slate-50 border border-slate-100">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-sm text-slate-500">{formatDateLabel(d.date)}</div>
                          <div className="mt-1 text-xs text-slate-400">{d.sunrise ? new Date(d.sunrise).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""} • {d.sunset ? new Date(d.sunset).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="text-slate-700">{getWeatherIcon(d.weathercode, 28)}</div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">{formatTemp(d.temp_max)}</div>
                          <div className="text-xs text-slate-500">High</div>
                        </div>
                        <div>
                          <div className="text-sm font-medium">{formatTemp(d.temp_min)}</div>
                          <div className="text-xs text-slate-500">Low</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium">{d.precipitation !== null ? `${formatNumber(d.precipitation, 1)} mm` : "—"}</div>
                          <div className="text-xs text-slate-500">Precip</div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-slate-500">Forecast unavailable.</div>
              )}
            </div>
          </section>
        </main>

        <footer className="mt-6 text-center text-xs text-black">
          Data provided by Open-Meteo • Built with React & Tailwind
        </footer>
      </div>
    </div>
  );
}
