import { Router } from 'express';
import { body } from 'express-validator';
import * as farmController from '../controllers/farmController.js';
import { IRRIGATION_OPTIONS, SOIL_TYPES } from '../models/Farm.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const farmValidation = [
  body('farmName')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Farm name must be between 2 and 120 characters.'),
  body('location').trim().notEmpty().withMessage('Farm location is required.'),
  body('village').trim().notEmpty().withMessage('Village is required.'),
  body('district').trim().notEmpty().withMessage('District is required.'),
  body('state').trim().notEmpty().withMessage('State is required.'),
  body('pinCode')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Please enter a valid 6-digit PIN code.'),
  body('area')
    .isFloat({ gt: 0, max: 100000 })
    .withMessage('Farm area must be a positive number.'),
  body('areaUnit')
    .isIn(['acre', 'hectare'])
    .withMessage('Area unit must be acre or hectare.'),
  body('soilType')
    .isIn(SOIL_TYPES)
    .withMessage('Please select a valid soil type.'),
  body('previousCrop')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Previous crop cannot exceed 80 characters.'),
  body('currentCrop')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Current crop cannot exceed 80 characters.'),
  body('irrigationAvailable')
    .isIn(IRRIGATION_OPTIONS)
    .withMessage('Irrigation availability must be Available, Partial, or Not Available.'),
  body('latitude')
    .optional({ values: 'null' })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90.'),
  body('longitude')
    .optional({ values: 'null' })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180.'),
];

router.use(protect);
router.get('/', farmController.getFarms);
router.post('/', farmValidation, validateRequest, farmController.createFarm);
router.get('/:id', farmController.getFarmById);
router.put('/:id', farmValidation, validateRequest, farmController.updateFarm);
router.delete('/:id', farmController.deleteFarm);

export default router;
