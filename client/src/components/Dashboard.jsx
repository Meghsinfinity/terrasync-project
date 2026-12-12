import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';
import {
    FolderKanban,
    Activity,
    CheckCircle,
    Clock,
    TrendingUp
} from 'lucide-react';
import './Dashboard.css';

const CHART_COLORS = {
    green: '#438B68',
    blue: '#648DB8',
    purple: '#9381B8',
    amber: '#D6A052',
    coral: '#D47C72',
    grid: '#E9EEEB',
    text: '#68766E'
};

const STATUS_COLORS = {
    Active: '#438B68',
    Completed: '#9381B8',
    Planned: '#648DB8',
    'On Hold': '#D6A052'
};

function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError('');

            const data = await apiRequest('/dashboard/summary');
            setSummary(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    if (loading) {
        return <p className="dashboard-loading">Loading analytics...</p>;
    }

    if (error) {
        return <p className="dashboard-error">{error}</p>;
    }

    if (!summary) {
        return <p>No dashboard data available.</p>;
    }

    const stats = summary.statistics || {};

    const categoryData = (summary.categoryAnalytics || []).map(item => ({
        name: item.category,
        projects: Number(item.project_count),
        progress: Number(item.average_progress)
    }));

    const monthlyData = (summary.monthlyProgressActivity || []).map(item => ({
        month: item.month,
        updates: Number(item.update_count)
    }));

    const statusData = [
        { name: 'Active', value: Number(stats.activeProjects || 0) },
        { name: 'Completed', value: Number(stats.completedProjects || 0) },
        { name: 'Planned', value: Number(stats.plannedProjects || 0) },
        { name: 'On Hold', value: Number(stats.onHoldProjects || 0) }
    ].filter(item => item.value > 0);

    const projectData = (summary.recentProjects || []).map(project => ({
        ...project,
        progress: Number(project.progress_percentage || 0)
    }));

    const cards = [
        {
            title: 'Total Projects',
            value: stats.totalProjects ?? 0,
            icon: <FolderKanban />,
            tone: 'blue'
        },
        {
            title: 'Active Projects',
            value: stats.activeProjects ?? 0,
            icon: <Activity />,
            tone: 'green'
        },
        {
            title: 'Completed Projects',
            value: stats.completedProjects ?? 0,
            icon: <CheckCircle />,
            tone: 'purple'
        },
        {
            title: 'Delayed Projects',
            value: stats.delayedProjects ?? 0,
            icon: <Clock />,
            tone: 'amber'
        },
        {
            title: 'Average Progress',
            value: `${Number(stats.averageProgress || 0).toFixed(2)}%`,
            icon: <TrendingUp />,
            tone: 'teal'
        }
    ];

    return (
        <div className="dashboard">

            <div className="dashboard-title">
                <div>
                    <h1>TerraSync Analytics</h1>
                    <p>Environmental Project Performance Overview</p>
                </div>

                <button
                    onClick={fetchDashboard}
                    className="dashboard-refresh"
                >
                    Refresh Analytics
                </button>
            </div>

            {/* STATISTICS */}

            <div className="dashboard-cards">
                {cards.map(card => (
                    <div className="dashboard-card" key={card.title}>
                        <div className={`card-icon ${card.tone}`}>
                            {card.icon}
                        </div>
                        <h3>{card.title}</h3>
                        <h2>{card.value}</h2>
                    </div>
                ))}
            </div>

            {/* ANALYTICS */}

            <div className="analytics-grid">

                {/* Projects by category */}

                <div className="chart-card">
                    <h3>Projects by Category</h3>

                    {categoryData.length ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart
                                data={categoryData}
                                margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                            >
                                <CartesianGrid
                                    stroke={CHART_COLORS.grid}
                                    strokeDasharray="3 3"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="name"
                                    tick={{ fill: CHART_COLORS.text, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fill: CHART_COLORS.text, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip />
                                <Bar
                                    dataKey="projects"
                                    name="Projects"
                                    radius={[6, 6, 0, 0]}
                                >
                                    {categoryData.map((item, index) => {
                                        const colors = [
                                            CHART_COLORS.green,
                                            CHART_COLORS.blue,
                                            CHART_COLORS.purple,
                                            CHART_COLORS.amber,
                                            CHART_COLORS.coral
                                        ];

                                        return (
                                            <Cell
                                                key={item.name}
                                                fill={colors[index % colors.length]}
                                            />
                                        );
                                    })}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <p>No category data available.</p>
                    )}
                </div>

                {/* Project status */}

                <div className="chart-card">
                    <h3>Project Status Distribution</h3>

                    {statusData.length ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={88}
                                    innerRadius={48}
                                    paddingAngle={3}
                                    label
                                >
                                    {statusData.map(entry => (
                                        <Cell
                                            key={entry.name}
                                            fill={STATUS_COLORS[entry.name]}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <p>No project status data available.</p>
                    )}
                </div>

                {/* Monthly activity */}

                <div className="chart-card">
                    <h3>Monthly Progress Activity</h3>

                    {monthlyData.length ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart
                                data={monthlyData}
                                margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                            >
                                <CartesianGrid
                                    stroke={CHART_COLORS.grid}
                                    strokeDasharray="3 3"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="month"
                                    tick={{ fill: CHART_COLORS.text, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fill: CHART_COLORS.text, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip />
                                <Bar
                                    dataKey="updates"
                                    name="Progress Updates"
                                    fill={CHART_COLORS.blue}
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <p>No monthly activity available.</p>
                    )}
                </div>

                {/* Progress by project */}

                <div className="chart-card">
                    <h3>Progress by Project</h3>

                    {projectData.length ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart
                                data={projectData}
                                layout="vertical"
                                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                            >
                                <CartesianGrid
                                    stroke={CHART_COLORS.grid}
                                    strokeDasharray="3 3"
                                    horizontal={false}
                                />
                                <XAxis
                                    type="number"
                                    domain={[0, 100]}
                                    tickFormatter={value => `${value}%`}
                                    tick={{ fill: CHART_COLORS.text, fontSize: 11 }}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={105}
                                    tick={false}
                                />
                                <Tooltip
                                    formatter={value => [`${Number(value).toFixed(2)}%`, 'Progress']}
                                    labelFormatter={label => label}
                                />
                                <Bar
                                    dataKey="progress"
                                    name="Progress"
                                    fill={CHART_COLORS.green}
                                    radius={[0, 6, 6, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <p>No project progress data available.</p>
                    )}
                </div>

            </div>

            {/* RECENT PROJECTS */}

            <div className="recent-projects">
                <h2>Recent Projects</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Project</th>
                                <th>Category</th>
                                <th>Target</th>
                                <th>Achieved</th>
                                <th>Progress</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {projectData.map(project => (
                                <tr key={project.id}>
                                    <td>{project.name}</td>
                                    <td>{project.category}</td>
                                    <td>{project.target_value} {project.unit}</td>
                                    <td>{project.achieved_value} {project.unit}</td>
                                    <td>{project.progress.toFixed(2)}%</td>
                                    <td>
                                        <span className={`status ${String(project.status).toLowerCase().replace(/\s+/g, '_')}`}>
                                            {project.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}

export default Dashboard;