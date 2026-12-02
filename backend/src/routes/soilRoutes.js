import { Router } from 'express';
import { body } from 'express-validator';
import * as soilController from '../controllers/soilController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

export const soilParameterValidators = [
  body('farmId').trim().notEmpty().withMessage('Please select a farm.'),
  body('nitrogen')
    .isFloat({ min: 0, max: 500 })
    .withMessage('Nitrogen (N) must be between 0 and 500.'),
  body('phosphorus')
    .isFloat({ min: 0, max: 500 })
    .withMessage('Phosphorus (P) must be between 0 and 500.'),
  body('potassium')
    .isFloat({ min: 0, max: 500 })
    .withMessage('Potassium (K) must be between 0 and 500.'),
  body('temperature')
    .isFloat({ min: -10, max: 60 })
    .withMessage('Temperature must be between -10 and 60 °C.'),
  body('humidity')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Humidity must be between 0 and 100%.'),
  body('ph')
    .isFloat({ min: 0, max: 14 })
    .withMessage('Soil pH must be between 0 and 14.'),
  body('rainfall')
    .isFloat({ min: 0, max: 5000 })
    .withMessage('Rainfall must be between 0 and 5000 mm.'),
];

router.use(protect);
router.get('/', soilController.getMySoilRecords);
router.post('/', soilParameterValidators, validateRequest, soilController.createSoilRecord);
router.get('/record/:id', soilController.getSoilRecordById);
router.get('/:farmId', soilController.getFarmSoilRecords);

export default router;
