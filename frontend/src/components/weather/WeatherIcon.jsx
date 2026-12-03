import {
  FiCloud,
  FiCloudDrizzle,
  FiCloudLightning,
  FiCloudRain,
  FiCloudSnow,
  FiSun,
  FiWind,
} from 'react-icons/fi';

export default function WeatherIcon({ icon, className = 'h-6 w-6' }) {
  switch (icon) {
    case 'clear':
      return <FiSun className={`${className} text-amber-500`} />;
    case 'partly-cloudy':
      return <FiSun className={`${className} text-amber-400`} />;
    case 'cloudy':
      return <FiCloud className={`${className} text-slate-500`} />;
    case 'fog':
      return <FiWind className={`${className} text-slate-400`} />;
    case 'drizzle':
      return <FiCloudDrizzle className={`${className} text-sky-500`} />;
    case 'rain':
      return <FiCloudRain className={`${className} text-sky-600`} />;
    case 'snow':
      return <FiCloudSnow className={`${className} text-cyan-500`} />;
    case 'thunderstorm':
      return <FiCloudLightning className={`${className} text-indigo-600`} />;
    default:
      return <FiCloud className={`${className} text-sky-500`} />;
  }
}
