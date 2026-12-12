
import express from 'express';

import {
    createProject,
    getAllProjects,
    getProjectById,
    updateProject,
    deleteProject,
    getProjectProgress,
    getProjectUpdates
} from '../controllers/projectController.js';

import {
    authenticateUser,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// All project routes require authentication
router.use(authenticateUser);

// View projects: Admin, Manager and Viewer
router.get('/', getAllProjects);
router.get('/:id/progress', getProjectProgress);
router.get('/:id/updates', getProjectUpdates);
router.get('/:id', getProjectById);

// Modify projects: Admin and assigned Project Manager
router.post(
    '/',
    authorizeRoles('admin', 'project_manager'),
    createProject
);

router.put(
    '/:id',
    authorizeRoles('admin', 'project_manager'),
    updateProject
);

router.delete(
    '/:id',
    authorizeRoles('admin', 'project_manager'),
    deleteProject
);

export default router;
