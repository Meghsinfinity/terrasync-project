import pool from '../config/db.js';

export const getDashboardSummary = async (req, res) => {
    try {
        const isManager = req.user.role === 'project_manager';
        const filter = isManager ? 'WHERE assigned_to = $1' : '';
        const values = isManager ? [req.user.id] : [];

        const statsQuery = `
            SELECT
                COUNT(*) AS total_projects,
                COUNT(*) FILTER (WHERE status = 'ongoing') AS active_projects,
                COUNT(*) FILTER (WHERE status = 'completed') AS completed_projects,
                COUNT(*) FILTER (WHERE end_date < CURRENT_DATE AND status != 'completed') AS delayed_projects,
                COUNT(*) FILTER (WHERE status = 'planned') AS planned_projects,
                COUNT(*) FILTER (WHERE status = 'on_hold') AS on_hold_projects,
                ROUND(COALESCE(AVG(achieved_value * 100.0 / NULLIF(target_value, 0)), 0), 2) AS average_progress
            FROM projects
            ${filter}
        `;

        const categoryQuery = `
            SELECT
                category,
                COUNT(*) AS project_count,
                ROUND(AVG(achieved_value * 100.0 / NULLIF(target_value, 0)), 2) AS average_progress
            FROM projects
            ${filter}
            GROUP BY category
            ORDER BY project_count DESC
        `;

        const trendQuery = `
            SELECT
                TO_CHAR(DATE_TRUNC('month', pu.updated_at), 'Mon YYYY') AS month,
                COUNT(*) AS update_count
            FROM project_updates pu
            JOIN projects p ON p.id = pu.project_id
            ${isManager
                ? "WHERE p.assigned_to = $1 AND pu.updated_at >= CURRENT_DATE - INTERVAL '5 months'"
                : "WHERE pu.updated_at >= CURRENT_DATE - INTERVAL '5 months'"
            }
            GROUP BY DATE_TRUNC('month', pu.updated_at)
            ORDER BY DATE_TRUNC('month', pu.updated_at)
        `;

        const recentQuery = `
            SELECT
                id, name, category, location, target_value, achieved_value, unit, status, end_date,
                ROUND(achieved_value * 100.0 / NULLIF(target_value, 0), 2) AS progress_percentage
            FROM projects
            ${filter}
            ORDER BY updated_at DESC
            LIMIT 5
        `;

        // Audit trail: project creation + project updates, with resolved user names
        const managerAuditWhere = isManager ? 'WHERE p.assigned_to = $1' : '';

        const auditQuery = `
            SELECT * FROM (
                SELECT
                    'created' AS action_type,
                    p.id AS project_id,
                    p.name AS project_name,
                    p.category,
                    p.created_at AS timestamp,
                    p.created_by AS performed_by_id,
                    COALESCE(cu.name, 'Unknown User') AS performed_by_name,
                    cu.role AS performed_by_role,
                    NULL::integer AS previous_value,
                    NULL::integer AS new_value,
                    p.unit,
                    NULL::text AS remarks,
                    p.target_value
                FROM projects p
                LEFT JOIN users cu ON p.created_by = cu.id
                ${managerAuditWhere}

                UNION ALL

                SELECT
                    CASE
                        WHEN pu.remarks ILIKE 'Status:%' THEN 'status_changed'
                        ELSE 'progress_updated'
                    END AS action_type,
                    p.id AS project_id,
                    p.name AS project_name,
                    p.category,
                    pu.updated_at AS timestamp,
                    pu.updated_by AS performed_by_id,
                    COALESCE(u.name, 'Unknown User') AS performed_by_name,
                    u.role AS performed_by_role,
                    pu.previous_value,
                    pu.new_value,
                    p.unit,
                    pu.remarks,
                    p.target_value
                FROM project_updates pu
                JOIN projects p ON p.id = pu.project_id
                LEFT JOIN users u ON pu.updated_by = u.id
                ${managerAuditWhere}
            ) AS audit_events
            ORDER BY timestamp DESC
            LIMIT 100
        `;

        const [
            statsResult,
            categoryResult,
            trendResult,
            recentResult,
            auditResult
        ] = await Promise.all([
            pool.query(statsQuery, values),
            pool.query(categoryQuery, values),
            pool.query(trendQuery, values),
            pool.query(recentQuery, values),
            pool.query(auditQuery, values)
        ]);

        const stats = statsResult.rows[0];

        res.status(200).json({
            message: 'Dashboard data fetched successfully',
            statistics: {
                totalProjects: Number(stats.total_projects),
                activeProjects: Number(stats.active_projects),
                completedProjects: Number(stats.completed_projects),
                delayedProjects: Number(stats.delayed_projects),
                plannedProjects: Number(stats.planned_projects),
                onHoldProjects: Number(stats.on_hold_projects),
                averageProgress: Number(stats.average_progress)
            },
            categoryAnalytics: categoryResult.rows,
            monthlyProgressActivity: trendResult.rows,
            recentProjects: recentResult.rows,
            auditLogs: auditResult.rows
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ message: 'Failed to fetch dashboard data' });
    }
};