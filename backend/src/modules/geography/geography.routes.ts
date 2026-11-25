import { Router } from 'express';
import {
  searchGeography,
  reverseGeocode,
  getCoverageAssessment,
  getAdministrativeHierarchy,
  getGeographicFeatures,
} from './geography.controller.js';

export const geographyRouter = Router();

geographyRouter.get('/search', searchGeography);
geographyRouter.get('/reverse', reverseGeocode);
geographyRouter.get('/coverage', getCoverageAssessment);
geographyRouter.get('/hierarchy', getAdministrativeHierarchy);
geographyRouter.get('/features', getGeographicFeatures);
