
import pool from '../config/db.js';

// GET DASHBOARD SUMMARY
// GET /api/dashboard/summary

export const getDashboardSummary = async (req, res) => {
    try {
        const isManager = req.user.role === 'project_manager';

        const filter = isManager
            ? 'WHERE assigned_to = $1'
            : '';

        const values = isManager
            ? [req.user.id]
            : [];

        // 1. Main dashboard statistics
        const statsQuery = `
            SELECT
                COUNT(*) AS total_projects,

                COUNT(*) FILTER (
                    WHERE status = 'ongoing'
                ) AS active_projects,

                COUNT(*) FILTER (
                    WHERE status = 'completed'
                ) AS completed_projects,

                COUNT(*) FILTER (
                    WHERE end_date < CURRENT_DATE
                    AND status != 'completed'
                ) AS delayed_projects,

                COUNT(*) FILTER (
                    WHERE status = 'planned'
                ) AS planned_projects,

                COUNT(*) FILTER (
                    WHERE status = 'on_hold'
                ) AS on_hold_projects,

                ROUND(
                    COALESCE(
                        AVG(
                            achieved_value * 100.0 /
                            NULLIF(target_value, 0)
                        ),
                        0
                    ),
                    2
                ) AS average_progress

            FROM projects
            ${filter}
        `;

        // 2. Category-wise analytics
        const categoryQuery = `
            SELECT
                category,
                COUNT(*) AS project_count,

                ROUND(
                    AVG(
                        achieved_value * 100.0 /
                        NULLIF(target_value, 0)
                    ),
                    2
                ) AS average_progress

            FROM projects
            ${filter}
            GROUP BY category
            ORDER BY project_count DESC
        `;

        // 3. Monthly progress update activity
        const trendQuery = `
            SELECT
                TO_CHAR(
                    DATE_TRUNC('month', pu.updated_at),
                    'Mon YYYY'
                ) AS month,

                COUNT(*) AS update_count

            FROM project_updates pu

            JOIN projects p
                ON p.id = pu.project_id

            ${isManager
                ? 'WHERE p.assigned_to = $1 AND pu.updated_at >= CURRENT_DATE - INTERVAL \'5 months\''
                : 'WHERE pu.updated_at >= CURRENT_DATE - INTERVAL \'5 months\''
            }

            GROUP BY DATE_TRUNC('month', pu.updated_at)

            ORDER BY DATE_TRUNC('month', pu.updated_at)
        `;

        // 4. Recent projects
        const recentQuery = `
            SELECT
                id,
                name,
                category,
                location,
                target_value,
                achieved_value,
                unit,
                status,
                end_date,

                ROUND(
                    achieved_value * 100.0 /
                    NULLIF(target_value, 0),
                    2
                ) AS progress_percentage

            FROM projects
            ${filter}
            ORDER BY updated_at DESC
            LIMIT 5
        `;

        const [
            statsResult,
            categoryResult,
            trendResult,
            recentResult
        ] = await Promise.all([
            pool.query(statsQuery, values),
            pool.query(categoryQuery, values),
            pool.query(trendQuery, values),
            pool.query(recentQuery, values)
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

            recentProjects: recentResult.rows
        });

    } catch (error) {
        console.error('Dashboard error:', error);

        res.status(500).json({
            message: 'Failed to fetch dashboard data'
        });
    }
};
