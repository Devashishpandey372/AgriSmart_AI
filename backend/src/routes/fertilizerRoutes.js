import { Router } from 'express';
import { body } from 'express-validator';
import * as fertilizerController from '../controllers/fertilizerController.js';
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
  fertilizerController.getFertilizerAdvisory
);
router.get('/history', fertilizerController.getFertilizerHistory);

export default router;
