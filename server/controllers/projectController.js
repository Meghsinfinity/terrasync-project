
import pool from '../config/db.js';
import { z } from 'zod';

// Validate actual calendar dates
const dateSchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .refine((value) => {
        const date = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value;
    }, 'Invalid calendar date');

// Project validation schema
const projectSchema = z.object({
    name: z.string().trim().min(3).max(200),

    description: z.string().trim().max(5000).nullable().optional(),

    category: z.string().trim().min(2).max(50),

    location: z.string().trim().min(2).max(200),

    target_value: z.number().int().positive(),

    achieved_value: z.number().int().nonnegative().default(0),

    unit: z.string().trim().min(1).max(50),

    start_date: dateSchema,

    end_date: dateSchema,

    budget: z.coerce.number().finite().nonnegative().default(0),

    status: z.enum([
        'planned',
        'ongoing',
        'completed',
        'on_hold'
    ]).default('planned'),

    assigned_to: z.number().int().positive().nullable().optional()
});

const allowedFields = [
    'name',
    'description',
    'category',
    'location',
    'target_value',
    'achieved_value',
    'unit',
    'start_date',
    'end_date',
    'budget',
    'status',
    'assigned_to',
    'remarks'
];

// Validate date order and target
const validateProjectRules = (data) => {
    if (data.end_date < data.start_date) {
        return 'End date cannot be before start date';
    }

    if (data.achieved_value > data.target_value) {
        return 'Achieved value cannot exceed target value';
    }

    return null;
};

// Check whether assigned user is a project manager
const validateAssignee = async (assignedTo) => {
    if (assignedTo === null || assignedTo === undefined) {
        return true;
    }

    const result = await pool.query(
        `SELECT id FROM users
         WHERE id = $1 AND role = 'project_manager'`,
        [assignedTo]
    );

    return result.rows.length > 0;
};


// ==================================================
// 1. CREATE PROJECT
// POST /api/projects
// ==================================================

export const createProject = async (req, res) => {
    try {
        if (
            req.user.role === 'project_manager' &&
            req.body.assigned_to !== undefined
        ) {
            return res.status(403).json({
                message: 'Project managers cannot assign projects to other users'
            });
        }

        const validation = projectSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: 'Invalid project details',
                errors: validation.error.flatten()
            });
        }

        const data = validation.data;

        const ruleError = validateProjectRules(data);

        if (ruleError) {
            return res.status(400).json({
                message: ruleError
            });
        }

        // Managers are automatically assigned their own projects.
        const assignedTo = req.user.role === 'project_manager'
            ? req.user.id
            : data.assigned_to ?? null;

        if (!(await validateAssignee(assignedTo))) {
            return res.status(400).json({
                message: 'Assigned user must be a project manager'
            });
        }

        const result = await pool.query(
            `INSERT INTO projects (
                name, description, category, location,
                target_value, achieved_value, unit,
                start_date, end_date, budget, status,
                created_by, assigned_to
            )
            VALUES (
                $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13
            )
            RETURNING *`,
            [
                data.name,
                data.description ?? null,
                data.category,
                data.location,
                data.target_value,
                data.achieved_value,
                data.unit,
                data.start_date,
                data.end_date,
                data.budget,
                data.status,
                req.user.id,
                assignedTo
            ]
        );

        res.status(201).json({
            message: 'Project created successfully',
            project: result.rows[0]
        });

    } catch (error) {
        console.error('Create project error:', error);

        res.status(500).json({
            message: 'Failed to create project'
        });
    }
};


// ==================================================
// 2. GET ALL PROJECTS
// GET /api/projects
// ==================================================

export const getAllProjects = async (req, res) => {
    try {
        let result;

        if (req.user.role === 'project_manager') {
            result = await pool.query(
                `SELECT * FROM projects
                 WHERE assigned_to = $1
                 ORDER BY created_at DESC`,
                [req.user.id]
            );
        } else {
            result = await pool.query(
                `SELECT * FROM projects
                 ORDER BY created_at DESC`
            );
        }

        res.status(200).json({
            count: result.rows.length,
            projects: result.rows
        });

    } catch (error) {
        console.error('Get projects error:', error);

        res.status(500).json({
            message: 'Failed to fetch projects'
        });
    }
};


// ==================================================
// 3. GET PROJECT BY ID
// GET /api/projects/:id
// ==================================================

export const getProjectById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        let result;

        if (req.user.role === 'project_manager') {
            result = await pool.query(
                `SELECT * FROM projects
                 WHERE id = $1 AND assigned_to = $2`,
                [id, req.user.id]
            );
        } else {
            result = await pool.query(
                'SELECT * FROM projects WHERE id = $1',
                [id]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Project not found or access denied'
            });
        }

        res.status(200).json({
            project: result.rows[0]
        });

    } catch (error) {
        console.error('Get project error:', error);

        res.status(500).json({
            message: 'Failed to fetch project'
        });
    }
};


// ==================================================
// 4. UPDATE PROJECT
// PUT /api/projects/:id
// ==================================================

export const updateProject = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        const entries = Object.entries(req.body);

        if (
            entries.length === 0 ||
            entries.some(([key]) => !allowedFields.includes(key))
        ) {
            return res.status(400).json({
                message: 'Invalid or empty update fields'
            });
        }

        // Only admins can reassign projects.
        if (
            req.user.role === 'project_manager' &&
            req.body.assigned_to !== undefined
        ) {
            return res.status(403).json({
                message: 'Only admins can reassign projects'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        let existing;

        if (req.user.role === 'admin') {
            existing = await client.query(
                `SELECT * FROM projects
                 WHERE id = $1 FOR UPDATE`,
                [id]
            );
        } else {
            existing = await client.query(
                `SELECT * FROM projects
                 WHERE id = $1 AND assigned_to = $2
                 FOR UPDATE`,
                [id, req.user.id]
            );
        }

        if (existing.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Project not found or access denied'
            });
        }

        const oldProject = existing.rows[0];

        const changes = Object.fromEntries(
            entries.filter(([key]) => key !== 'remarks')
        );

       
const merged = {
    ...oldProject,
    ...changes,

    start_date: changes.start_date ??
        (
            oldProject.start_date instanceof Date
                ? oldProject.start_date.toISOString().slice(0, 10)
                : String(oldProject.start_date).slice(0, 10)
        ),

    end_date: changes.end_date ??
        (
            oldProject.end_date instanceof Date
                ? oldProject.end_date.toISOString().slice(0, 10)
                : String(oldProject.end_date).slice(0, 10)
        ),

    budget: Number(changes.budget ?? oldProject.budget)
};


        const validation = projectSchema.safeParse(merged);

        if (!validation.success) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'Invalid project details',
                errors: validation.error.flatten()
            });
        }

        const data = validation.data;

        const ruleError = validateProjectRules(data);

        if (ruleError) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: ruleError
            });
        }

        if (
            data.assigned_to !== null &&
            data.assigned_to !== undefined
        ) {
            if (!(await validateAssignee(data.assigned_to))) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    message: 'Assigned user must be a project manager'
                });
            }
        }

        const updateResult = await client.query(
            `UPDATE projects SET
                name = $1,
                description = $2,
                category = $3,
                location = $4,
                target_value = $5,
                achieved_value = $6,
                unit = $7,
                start_date = $8,
                end_date = $9,
                budget = $10,
                status = $11,
                assigned_to = $12,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $13
             RETURNING *`,
            [
                data.name,
                data.description ?? null,
                data.category,
                data.location,
                data.target_value,
                data.achieved_value,
                data.unit,
                data.start_date,
                data.end_date,
                data.budget,
                data.status,
                data.assigned_to ?? null,
                id
            ]
        );

        // Record progress changes in the same transaction.
        if (Number(oldProject.achieved_value) !== data.achieved_value) {
            await client.query(
                `INSERT INTO project_updates (
                    project_id,
                    previous_value,
                    new_value,
                    updated_by,
                    remarks
                )
                VALUES ($1,$2,$3,$4,$5)`,
                [
                    id,
                    oldProject.achieved_value,
                    data.achieved_value,
                    req.user.id,
                    req.body.remarks || 'Project progress updated'
                ]
            );
        }

        await client.query('COMMIT');
        transactionStarted = false;

        res.status(200).json({
            message: 'Project updated successfully',
            project: updateResult.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Update project error:', error);

        res.status(500).json({
            message: 'Failed to update project'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==================================================
// 5. DELETE PROJECT
// DELETE /api/projects/:id
// Admin only
// ==================================================

export const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        const result = await pool.query(
            `DELETE FROM projects
             WHERE id = $1
             RETURNING id`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        res.status(200).json({
            message: 'Project deleted successfully',
            projectId: result.rows[0].id
        });

    } catch (error) {
        console.error('Delete project error:', error);

        res.status(500).json({
            message: 'Failed to delete project'
        });
    }
};



export const getProjectProgress = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        let result;

        if (req.user.role === 'project_manager') {
            result = await pool.query(
                `SELECT
                    id,
                    name,
                    target_value,
                    achieved_value,
                    unit,
                    ROUND(
                        achieved_value * 100.0 / target_value,
                        2
                    ) AS progress_percentage,
                    target_value - achieved_value AS remaining_value,
                    status,
                    updated_at
                 FROM projects
                 WHERE id = $1 AND assigned_to = $2`,
                [id, req.user.id]
            );
        } else {
            result = await pool.query(
                `SELECT
                    id,
                    name,
                    target_value,
                    achieved_value,
                    unit,
                    ROUND(
                        achieved_value * 100.0 / target_value,
                        2
                    ) AS progress_percentage,
                    target_value - achieved_value AS remaining_value,
                    status,
                    updated_at
                 FROM projects
                 WHERE id = $1`,
                [id]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Project not found or access denied'
            });
        }

        res.status(200).json({
            message: 'Project progress fetched successfully',
            progress: result.rows[0]
        });

    } catch (error) {
        console.error('Project progress error:', error);

        res.status(500).json({
            message: 'Failed to fetch project progress'
        });
    }
};


export const getProjectUpdates = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        const project = await pool.query(
            `SELECT id FROM projects
             WHERE id = $1
             AND (
                 $2 = 'admin'
                 OR $2 = 'viewer'
                 OR assigned_to = $3
             )`,
            [id, req.user.role, req.user.id]
        );

        if (project.rows.length === 0) {
            return res.status(404).json({
                message: 'Project not found or access denied'
            });
        }

        const result = await pool.query(
            `SELECT
                pu.id,
                pu.project_id,
                pu.previous_value,
                pu.new_value,
                pu.remarks,
                pu.updated_at,
                u.name AS updated_by
             FROM project_updates pu
             LEFT JOIN users u ON pu.updated_by = u.id
             WHERE pu.project_id = $1
             ORDER BY pu.updated_at DESC`,
            [id]
        );

        res.status(200).json({
            count: result.rows.length,
            updates: result.rows
        });

    } catch (error) {
        console.error('Project updates error:', error);

        res.status(500).json({
            message: 'Failed to fetch project updates'
        });
    }
};
