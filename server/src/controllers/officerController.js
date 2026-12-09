import { z } from 'zod';
import {
  addPlotToExistingFarmer,
  createRegistration,
  deletePlot,
  getPlotById,
  listOfficerFarmers,
  listPlots,
  updatePlot,
} from '../services/plotService.js';
import {
  addPlotForFarmerSchema,
  registrationSchema,
  updatePlotSchema,
} from '../utils/validators.js';

export async function getMyFarmers(req, res, next) {
  try {
    const farmers = await listOfficerFarmers(req.user.id, req.query.search || '');
    res.json({ farmers });
  } catch (err) {
    next(err);
  }
}

export async function addPlotToMyFarmer(req, res, next) {
  try {
    const farmerId = z.string().uuid('Invalid farmer ID').parse(req.params.farmerId);
    const data = addPlotForFarmerSchema.parse(req.body);
    const plot = await addPlotToExistingFarmer({
      officerId: req.user.id,
      farmerId,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
    });
    res.status(201).json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function getMyPlots(req, res, next) {
  try {
    const plots = await listPlots({
      officerId: req.user.id,
      search: req.query.search || '',
    });
    res.json({ plots });
  } catch (err) {
    next(err);
  }
}

export async function getMyPlotDetail(req, res, next) {
  try {
    const plot = await getPlotById(req.params.id, req.user.id);
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function registerFarmerPlot(req, res, next) {
  try {
    const data = registrationSchema.parse(req.body);
    const plot = await createRegistration({
      officerId: req.user.id,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
      signatureFile: req.files?.signature?.[0],
    });
    res.status(201).json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function updateMyPlot(req, res, next) {
  try {
    const data = updatePlotSchema.parse(req.body);
    const plot = await updatePlot({
      plotId: req.params.id,
      officerId: req.user.id,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
      signatureFile: req.files?.signature?.[0],
    });
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function deleteMyPlot(req, res, next) {
  try {
    await deletePlot(req.params.id, req.user.id);
    res.json({ message: 'Plot registration deleted successfully' });
  } catch (err) {
    next(err);
  }
}
