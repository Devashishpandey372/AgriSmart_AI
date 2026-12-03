import { Router } from 'express';
import { body } from 'express-validator';
import * as weatherController from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const coordinatesValidation = [
  body('farmId').trim().notEmpty().withMessage('farmId is required.'),
  body('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90.'),
  body('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180.'),
  body('resolvedLocationName').optional().trim().isLength({ max: 200 }),
];

router.use(protect);
router.get('/geocode', weatherController.geocodeLocation);
router.post(
  '/coordinates',
  coordinatesValidation,
  validateRequest,
  weatherController.saveCoordinates
);
router.get('/current', weatherController.getCurrentWeather);
router.get('/forecast', weatherController.getWeatherForecast);
router.get('/advisory', weatherController.getWeatherAdvisory);

export default router;
