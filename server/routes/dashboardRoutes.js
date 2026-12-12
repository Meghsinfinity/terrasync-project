
import express from 'express';

import {
    getDashboardSummary
} from '../controllers/dashboard-Controller.js';

import {
    authenticateUser
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.get(
    '/summary',
    authenticateUser,
    getDashboardSummary
);

export default router;
