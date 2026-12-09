import { Router } from 'express';
import {
  addPlotToMyFarmer,
  deleteMyPlot,
  getMyFarmers,
  getMyPlotDetail,
  getMyPlots,
  registerFarmerPlot,
  updateMyPlot,
} from '../controllers/officerController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadRegistrationFiles } from '../middleware/upload.js';

const router = Router();

router.use(authenticate, authorize('field_officer'));

router.get('/farmers', getMyFarmers);
router.post('/farmers/:farmerId/plots', uploadRegistrationFiles, addPlotToMyFarmer);
router.get('/plots', getMyPlots);
router.get('/plots/:id', getMyPlotDetail);
router.post('/registrations', uploadRegistrationFiles, registerFarmerPlot);
router.put('/plots/:id', uploadRegistrationFiles, updateMyPlot);
router.delete('/plots/:id', deleteMyPlot);

export default router;
