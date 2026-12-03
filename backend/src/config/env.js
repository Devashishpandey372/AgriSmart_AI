import dotenv from 'dotenv';

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agrismart_ai',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'agrismart_token',
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000',
  weatherApiUrl: process.env.WEATHER_API_URL || 'https://api.open-meteo.com/v1',
  geocodingApiUrl: process.env.GEOCODING_API_URL || 'https://geocoding-api.open-meteo.com/v1',
  weatherCacheTtlMinutes: Number(process.env.WEATHER_CACHE_TTL_MINUTES) || 20,
};

export default env;
