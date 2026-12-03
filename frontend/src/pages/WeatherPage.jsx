import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiCloudRain,
  FiDroplet,
  FiInfo,
  FiMapPin,
  FiRefreshCw,
  FiSearch,
  FiThermometer,
  FiWind,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import WeatherIcon from '../components/weather/WeatherIcon';
import {
  fetchFarms,
  fetchWeatherAdvisory,
  fetchWeatherForecast,
  geocodeWeatherLocation,
  getApiErrorMessage,
  saveFarmCoordinates,
} from '../services/api';

export default function WeatherPage() {
  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [selectedFarmId, setSelectedFarmId] = useState('');

  const [weatherData, setWeatherData] = useState(null);
  const [advisories, setAdvisories] = useState([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [missingCoords, setMissingCoords] = useState(false);

  // Location resolver state
  const [showLocationEditor, setShowLocationEditor] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationResults, setLocationResults] = useState([]);
  const [locationError, setLocationError] = useState('');
  const [savingCoords, setSavingCoords] = useState(false);

  const selectedFarm = farms.find((f) => f._id === selectedFarmId) || null;

  useEffect(() => {
    let active = true;
    async function loadFarms() {
      setFarmsLoading(true);
      try {
        const data = await fetchFarms();
        if (!active) return;
        const list = data.farms || [];
        setFarms(list);
        if (list.length > 0) {
          setSelectedFarmId(list[0]._id);
        }
      } catch (err) {
        if (active) setWeatherError(getApiErrorMessage(err, 'Failed to load farms.'));
      } finally {
        if (active) setFarmsLoading(false);
      }
    }
    loadFarms();
    return () => {
      active = false;
    };
  }, []);

  const loadWeather = async (farmId, refresh = false) => {
    if (!farmId) return;
    setWeatherLoading(true);
    setWeatherError('');
    setMissingCoords(false);
    try {
      const [forecastRes, advisoryRes] = await Promise.all([
        fetchWeatherForecast(farmId, refresh),
        fetchWeatherAdvisory(farmId, false),
      ]);
      setWeatherData(forecastRes);
      setAdvisories(advisoryRes.advisories || []);
      setShowLocationEditor(false);
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === 'MISSING_COORDINATES') {
        setMissingCoords(true);
        setWeatherData(null);
        setAdvisories([]);
        setShowLocationEditor(true);
      } else {
        setWeatherError(getApiErrorMessage(err, 'Unable to fetch weather forecast.'));
        setWeatherData(null);
        setAdvisories([]);
      }
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedFarmId) return;
    const farm = farms.find((f) => f._id === selectedFarmId);
    if (farm) {
      setSearchQuery([farm.village, farm.district, farm.state].filter(Boolean).join(', '));
      setLocationResults([]);
      setLocationError('');
    }
    loadWeather(selectedFarmId, false);
  }, [selectedFarmId]);

  const handleSearchLocation = async (e) => {
    e.preventDefault();
    setSearchingLocation(true);
    setLocationError('');
    setLocationResults([]);
    try {
      const data = await geocodeWeatherLocation(searchQuery);
      const list = data.locations || [];
      setLocationResults(list);
      if (list.length === 0) {
        setLocationError('No matching locations found. Try entering just the district or nearby town name.');
      }
    } catch (err) {
      setLocationError(getApiErrorMessage(err, 'Location search failed.'));
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleSelectLocation = async (loc) => {
    if (!selectedFarmId) return;
    setSavingCoords(true);
    setLocationError('');
    try {
      const data = await saveFarmCoordinates({
        farmId: selectedFarmId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        resolvedLocationName: loc.displayName,
      });
      setFarms((prev) =>
        prev.map((f) => (f._id === selectedFarmId ? { ...f, ...data.farm } : f))
      );
      await loadWeather(selectedFarmId, true);
    } catch (err) {
      setLocationError(getApiErrorMessage(err, 'Failed to save farm coordinates.'));
    } finally {
      setSavingCoords(false);
    }
  };

  return (
    <DashboardLayout
      title="Weather Advisory"
      subtitle="Live farm conditions, 7-day forecast, and field alerts via Open-Meteo"
    >
      {farmsLoading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm to Check Weather"
            description="Weather forecasts are fetched using your farm's coordinates. Register a farm first."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Farm Selector + Refresh Controls */}
          <div className="agri-card flex flex-wrap items-end justify-between gap-4 p-5">
            <div className="min-w-[240px] flex-1">
              <label htmlFor="weatherFarm" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Select Farm
              </label>
              <select
                id="weatherFarm"
                value={selectedFarmId}
                onChange={(e) => setSelectedFarmId(e.target.value)}
                className="agri-input"
              >
                {farms.map((farm) => (
                  <option key={farm._id} value={farm._id}>
                    {farm.farmName} — {farm.village}, {farm.district}
                    {farm.latitude != null ? '' : ' (Coordinates needed)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setShowLocationEditor((prev) => !prev)}
                className="agri-btn-secondary px-4 py-2 text-xs"
              >
                <FiMapPin className="h-3.5 w-3.5" />
                {selectedFarm?.latitude != null ? 'Change Coordinates' : 'Set Farm Location'}
              </button>
              <button
                type="button"
                disabled={weatherLoading || missingCoords}
                onClick={() => loadWeather(selectedFarmId, true)}
                className="agri-btn-primary px-4 py-2 text-xs"
              >
                <FiRefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                Refresh Forecast
              </button>
            </div>
          </div>

          {/* Open-Meteo Geocoding Location Resolver */}
          {(showLocationEditor || missingCoords) && (
            <div className="agri-card border-amber-200 bg-amber-50/40 p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agri-accentSoft text-amber-800">
                  <FiMapPin className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    {missingCoords
                      ? 'Farm Coordinates Required for Live Weather'
                      : 'Update Farm Weather Location'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Search your village, nearest town, or district using Open-Meteo Geocoding and
                    save the coordinates to <strong>{selectedFarm?.farmName}</strong>.
                  </p>

                  <form onSubmit={handleSearchLocation} className="mt-4 flex flex-wrap gap-2.5">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Enter town, district, or village name"
                      className="agri-input min-w-[220px] flex-1 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={searchingLocation}
                      className="agri-btn-primary px-5 py-2.5 text-xs"
                    >
                      <FiSearch className="h-3.5 w-3.5" />
                      {searchingLocation ? 'Searching...' : 'Search Location'}
                    </button>
                  </form>

                  {locationError && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-600">
                      <FiAlertCircle className="h-3.5 w-3.5" />
                      {locationError}
                    </p>
                  )}

                  {locationResults.length > 0 && (
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {locationResults.map((loc) => (
                        <button
                          key={`${loc.id}-${loc.latitude}-${loc.longitude}`}
                          type="button"
                          disabled={savingCoords}
                          onClick={() => handleSelectLocation(loc)}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-agri-primary hover:bg-agri-secondary/30"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">{loc.displayName}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Lat: {loc.latitude.toFixed(4)}, Lng: {loc.longitude.toFixed(4)}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-agri-secondary px-2.5 py-1 text-[10px] font-bold text-agri-primary">
                            {savingCoords ? 'Saving...' : 'Use'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {weatherError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{weatherError}</span>
            </div>
          )}

          {weatherLoading && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="agri-card h-56 animate-pulse p-6" />
              <div className="agri-card h-56 animate-pulse p-6" />
            </div>
          )}

          {/* Weather Content */}
          {!weatherLoading && weatherData && (
            <>
              {/* Current Weather + Advisories */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="agri-card p-6 lg:col-span-7">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-secondary px-2.5 py-0.5 text-[11px] font-bold text-agri-primary">
                        {weatherData.source}
                      </span>
                      <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                        {weatherData.locationLabel}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <FiClock className="h-3.5 w-3.5" />
                        Updated {new Date(weatherData.lastUpdated).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                      <WeatherIcon icon={weatherData.current.icon} className="h-9 w-9" />
                      <div>
                        <p className="text-2xl font-extrabold text-slate-900">
                          {weatherData.current.temperature} °C
                        </p>
                        <p className="text-xs font-medium text-slate-600">
                          {weatherData.current.condition}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <FiThermometer className="h-3.5 w-3.5 text-amber-600" />
                        Feels Like
                      </p>
                      <p className="mt-1 text-base font-extrabold text-slate-900">
                        {weatherData.current.apparentTemperature ?? '—'} °C
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <FiDroplet className="h-3.5 w-3.5 text-sky-600" />
                        Humidity
                      </p>
                      <p className="mt-1 text-base font-extrabold text-slate-900">
                        {weatherData.current.humidity ?? '—'}%
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <FiWind className="h-3.5 w-3.5 text-slate-600" />
                        Wind Speed
                      </p>
                      <p className="mt-1 text-base font-extrabold text-slate-900">
                        {weatherData.current.windSpeed} km/h
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <FiCloudRain className="h-3.5 w-3.5 text-agri-primary" />
                        Precipitation
                      </p>
                      <p className="mt-1 text-base font-extrabold text-slate-900">
                        {weatherData.current.precipitation} mm
                      </p>
                    </div>
                  </div>
                </div>

                {/* Weather Field Advisories */}
                <div className="agri-card p-6 lg:col-span-5">
                  <h2 className="text-base font-bold text-slate-900">Weather Field Advisories</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Generated from live Open-Meteo 48-hour conditions
                  </p>

                  <div className="mt-4 space-y-3">
                    {advisories.map((adv, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                          adv.level === 'warning'
                            ? 'border-amber-200 bg-agri-accentSoft/60 text-amber-950'
                            : adv.level === 'info'
                            ? 'border-sky-200 bg-sky-50 text-sky-950'
                            : 'border-emerald-200 bg-agri-secondary/60 text-emerald-950'
                        }`}
                      >
                        {adv.level === 'warning' ? (
                          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        ) : adv.level === 'info' ? (
                          <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                        ) : (
                          <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-agri-primary" />
                        )}
                        <div>
                          <p className="font-bold">{adv.title}</p>
                          <p className="mt-0.5 leading-relaxed">{adv.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Next 24h Hourly Preview */}
              {weatherData.hourly?.length > 0 && (
                <div className="agri-card p-6">
                  <h2 className="text-base font-bold text-slate-900">Hourly Forecast (Next 24 Hours)</h2>
                  <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                    {weatherData.hourly.slice(0, 12).map((hr) => (
                      <div
                        key={hr.time}
                        className="min-w-[96px] shrink-0 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center"
                      >
                        <p className="text-[11px] font-semibold text-slate-500">
                          {new Date(hr.time).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        <div className="my-2 flex justify-center">
                          <WeatherIcon icon={hr.icon} className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-extrabold text-slate-900">{hr.temperature}°C</p>
                        <p className="mt-0.5 text-[10px] text-sky-700">
                          {hr.precipitationProbability ?? 0}% rain
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 7-Day Forecast */}
              <div className="agri-card p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">7-Day Weather Forecast</h2>
                    <p className="text-xs text-slate-500">
                      Daily temperature range, expected rainfall, and rain probability
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                  {(weatherData.daily || []).map((day) => (
                    <div
                      key={day.date}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                        <div className="my-3 flex items-center gap-2">
                          <WeatherIcon icon={day.icon} className="h-6 w-6" />
                          <span className="text-[11px] font-medium text-slate-600">
                            {day.condition}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 border-t border-slate-200/70 pt-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Max / Min</span>
                          <span className="font-bold text-slate-900">
                            {day.tempMax}° / {day.tempMin}°
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Rainfall</span>
                          <span className="font-semibold text-sky-700">
                            {day.precipitationSum} mm
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Rain Prob.</span>
                          <span className="font-semibold text-slate-700">
                            {day.precipitationProbabilityMax ?? 0}%
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
