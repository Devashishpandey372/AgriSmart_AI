import { Router } from 'express';
import { body } from 'express-validator';
import * as yieldController from '../controllers/yieldController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const yieldValidation = [
  body('farmId').trim().notEmpty().withMessage('Please select a farm.'),
  body('crop').trim().notEmpty().withMessage('Please select a crop.'),
  body('season').trim().notEmpty().withMessage('Please select a season.'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty.'),
  body('areaHectares')
    .optional({ values: 'null' })
    .isFloat({ gt: 0, max: 100000 })
    .withMessage('Area in hectares must be greater than 0.'),
  body('annualRainfall')
    .isFloat({ min: 0, max: 10000 })
    .withMessage('Annual rainfall must be between 0 and 10000 mm.'),
  body('fertilizerKgPerHectare')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 2000 })
    .withMessage('Fertilizer rate must be between 0 and 2000 kg/ha.'),
  body('pesticideKgPerHectare')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 200 })
    .withMessage('Pesticide rate must be between 0 and 200 kg/ha.'),
];

router.use(protect);
router.get('/model-info', yieldController.getYieldModelInfo);
router.post('/predict', yieldValidation, validateRequest, yieldController.predictYield);
router.get('/history', yieldController.getAllYieldHistory);
router.get('/history/:farmId', yieldController.getFarmYieldHistory);

export default router;
