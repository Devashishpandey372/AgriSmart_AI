import { Router } from 'express';
import * as diseaseController from '../controllers/diseaseController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadLeafImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);
router.get('/model-info', diseaseController.getDiseaseModelInfo);
router.post('/predict', uploadLeafImage.single('image'), diseaseController.predictDisease);
router.get('/history', diseaseController.getAllDiseaseHistory);
router.get('/history/:farmId', diseaseController.getFarmDiseaseHistory);
router.get('/image/:id', diseaseController.getDiseaseImage);

export default router;
