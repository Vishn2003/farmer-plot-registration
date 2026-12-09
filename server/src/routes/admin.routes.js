import { Router } from 'express';
import {
  adminDeletePlot,
  adminUpdatePlot,
  createOfficer,
  deleteOfficer,
  getAnyPlotDetail,
  getOfficerFarmers,
  listAllPlots,
  listOfficers,
  reassignFarmer,
  updateOfficer,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadRegistrationFiles } from '../middleware/upload.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/officers', listOfficers);
router.post('/officers', createOfficer);
router.put('/officers/:id', updateOfficer);
router.delete('/officers/:id', deleteOfficer);
router.get('/officers/:id/farmers', getOfficerFarmers);

router.patch('/farmers/:id/reassign', reassignFarmer);

router.get('/plots', listAllPlots);
router.get('/plots/:id', getAnyPlotDetail);
router.put('/plots/:id', uploadRegistrationFiles, adminUpdatePlot);
router.delete('/plots/:id', adminDeletePlot);

export default router;
