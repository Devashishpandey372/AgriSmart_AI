import { Router } from 'express';
import { body } from 'express-validator';
import * as irrigationController from '../controllers/irrigationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const advisoryValidation = [
  body('farmId').trim().notEmpty().withMessage('Please select a farm.'),
  body('crop').optional().trim().isLength({ max: 80 }),
];

router.use(protect);
router.post(
  '/advisory',
  advisoryValidation,
  validateRequest,
  irrigationController.getIrrigationAdvisory
);
router.get('/history', irrigationController.getIrrigationHistory);

export default router;
