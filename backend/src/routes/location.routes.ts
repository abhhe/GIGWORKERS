import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { geocodeAddress, reverseGeocodeCoords } from '../utils/location';

const router = Router();

const locationRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: 'Too many location lookup requests, please slow down.' },
});

router.use(locationRateLimiter);

const geocodeQuerySchema = z.object({
  q: z.string().trim().min(3, 'Enter at least 3 characters').max(150),
});

const reverseQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

router.get('/geocode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = geocodeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid query' });
    }
    const results = await geocodeAddress(parsed.data.q);
    return res.status(200).json({ results });
  } catch (err) {
    return next(err);
  }
});

router.get('/reverse', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = reverseQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required' });
    }
    const result = await reverseGeocodeCoords(parsed.data.lat, parsed.data.lng);
    return res.status(200).json({ result });
  } catch (err) {
    return next(err);
  }
});

export default router;
