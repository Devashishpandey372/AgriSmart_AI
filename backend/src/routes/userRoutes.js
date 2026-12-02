import { Router } from 'express';
import { body } from 'express-validator';
import * as userController from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit mobile number.'),
  body('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Preferred language must be English (en) or Hindi (hi).'),
  body('village')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Village cannot be empty.'),
  body('district')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('District cannot be empty.'),
  body('state')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('State cannot be empty.'),
  body('pinCode')
    .optional()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Please enter a valid 6-digit PIN code.'),
];

router.use(protect);
router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidation, validateRequest, userController.updateProfile);

export default router;
