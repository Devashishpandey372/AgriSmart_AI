import { Router } from 'express';
import { body } from 'express-validator';
import * as cropController from '../controllers/cropController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const recommendValidation = [
  body('farmId').trim().notEmpty().withMessage('Please select a farm.'),
  body('soilRecordId').optional().isMongoId().withMessage('Invalid soil record ID.'),
  body('nitrogen')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 500 })
    .withMessage('Nitrogen (N) must be between 0 and 500.'),
  body('phosphorus')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 500 })
    .withMessage('Phosphorus (P) must be between 0 and 500.'),
  body('potassium')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 500 })
    .withMessage('Potassium (K) must be between 0 and 500.'),
  body('temperature')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: -10, max: 60 })
    .withMessage('Temperature must be between -10 and 60 °C.'),
  body('humidity')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 100 })
    .withMessage('Humidity must be between 0 and 100%.'),
  body('ph')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 14 })
    .withMessage('Soil pH must be between 0 and 14.'),
  body('rainfall')
    .if(body('soilRecordId').not().exists())
    .isFloat({ min: 0, max: 5000 })
    .withMessage('Rainfall must be between 0 and 5000 mm.'),
];

router.use(protect);
router.get('/model-info', cropController.getModelInfo);
router.post('/recommend', recommendValidation, validateRequest, cropController.recommendCrop);
router.get('/history', cropController.getAllCropHistory);
router.get('/history/:farmId', cropController.getFarmCropHistory);

export default router;
