
import { useEffect, useState } from 'react';
import ProgressHistory from './ProgressHistory';
import { apiRequest } from '../services/api';
import './Projects.css';

const emptyForm = {
    name: '',
    description: '',
    category: 'Tree Plantation',
    location: '',
    assigned_to: '',
    target_value: '',
    achieved_value: '0',
    unit: 'trees',
    start_date: '',
    end_date: '',
    budget: '',
    status: 'planned'
};

function Projects({ user }) {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');

    // User permissions
    const role = user?.role?.toLowerCase();
    const isAdmin = role === 'admin';
    const isManager = role === 'project_manager';

    const canAdd = isAdmin || isManager;

    const canEdit = (project) => {
        if (isAdmin) return true;

        if (isManager) {
            const userId = user?.id ?? user?.userId;

            return (
                userId != null &&
                project.assigned_to != null &&
                String(project.assigned_to) === String(userId)
            );
        }

        return false;
    };

    // Fetch all projects
    const fetchProjects = async () => {
        try {
            setLoading(true);
            setError('');

            const data = await apiRequest('/projects');

            setProjects(
                Array.isArray(data)
                    ? data
                    : data.projects || []
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    // Handle form changes
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Open Add Project Form
    const openAddForm = () => {
        if (!canAdd) return;

        setForm({ ...emptyForm });
        setEditingId(null);
        setMessage('');
        setError('');
        setShowForm(true);
    };

    // Open Edit Project Form
    const openEditForm = (project) => {
        if (!canEdit(project)) return;

        setForm({
            name: project.name || '',
            description: project.description || '',
            category: project.category || 'Tree Plantation',
            location: project.location || '',
            assigned_to: project.assigned_to ?? '',
            target_value: project.target_value ?? '',
            achieved_value: project.achieved_value ?? '0',
            unit: project.unit || 'trees',

            start_date: project.start_date
                ? String(project.start_date).slice(0, 10)
                : '',

            end_date: project.end_date
                ? String(project.end_date).slice(0, 10)
                : '',

            budget: project.budget ?? '',
            status: project.status || 'planned'
        });

        setEditingId(project.id);
        setMessage('');
        setError('');
        setShowForm(true);
    };

    // Create or Update Project
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (editingId) {
            const project = projects.find(
                item => String(item.id) === String(editingId)
            );

            if (!project || !canEdit(project)) {
                setError(
                    'You are not authorized to edit this project.'
                );
                return;
            }
        } else if (!canAdd) {
            setError(
                'You are not authorized to create projects.'
            );
            return;
        }

        setSaving(true);
        setError('');
        setMessage('');

        try {
            // Prepare payload
            const payload = {
                ...form,
                target_value: Number(form.target_value),
                achieved_value: Number(form.achieved_value),
                budget: Number(form.budget)
            };

            // Handle assigned_to correctly
            if (isManager) {
                // Backend automatically assigns the logged-in manager.
                // Do not send assigned_to for project managers.
                delete payload.assigned_to;
            } else {
                const assignedValue = String(
                    form.assigned_to ?? ''
                ).trim();

                if (assignedValue === '') {
                    payload.assigned_to = null;
                } else {
                    const assignedId = Number(assignedValue);

                    if (
                        !Number.isInteger(assignedId) ||
                        assignedId <= 0
                    ) {
                        throw new Error(
                            'Enter a valid project manager user ID.'
                        );
                    }

                    payload.assigned_to = assignedId;
                }
            }

            // Update Project
            if (editingId) {
                await apiRequest(`/projects/${editingId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });

                setMessage('Project updated successfully!');

            } else {
                // Create Project
                await apiRequest('/projects', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });

                setMessage('Project created successfully!');
            }

            setShowForm(false);
            setForm({ ...emptyForm });
            setEditingId(null);

            await fetchProjects();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    // Delete Project
    const handleDelete = async (id) => {
        if (!isAdmin) {
            setError(
                'Only administrators can delete projects.'
            );
            return;
        }

        const confirmed = window.confirm(
            'Are you sure you want to delete this project?'
        );

        if (!confirmed) return;

        try {
            setError('');
            setMessage('');

            await apiRequest(`/projects/${id}`, {
                method: 'DELETE'
            });

            setMessage('Project deleted successfully!');

            await fetchProjects();

        } catch (err) {
            setError(err.message);
        }
    };

    // Calculate Project Progress
    const getProgress = (project) => {
        const target = Number(project.target_value);
        const achieved = Number(project.achieved_value);

        if (!target || target <= 0) return 0;

        return Math.min(
            (achieved / target) * 100,
            100
        );
    };

    // Search, Filter and Sort Projects
    const filteredProjects = projects
        .filter((project) => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                project.name?.toLowerCase().includes(search) ||
                project.location?.toLowerCase().includes(search);

            const matchesCategory =
                categoryFilter === 'all' ||
                project.category === categoryFilter;

            const matchesStatus =
                statusFilter === 'all' ||
                project.status === statusFilter;

            return (
                matchesSearch &&
                matchesCategory &&
                matchesStatus
            );
        })
        .sort((a, b) => {
            if (sortBy === 'name') {
                return a.name.localeCompare(b.name);
            }

            if (sortBy === 'progress') {
                return getProgress(b) - getProgress(a);
            }

            if (sortBy === 'target') {
                return (
                    Number(b.target_value) -
                    Number(a.target_value)
                );
            }

            return Number(b.id) - Number(a.id);
        });

    if (loading) {
        return (
            <p className="projects-loading">
                Loading projects...
            </p>
        );
    }

    return (
        <div className="projects-container">

            {/* PROJECT HEADER */}
            <div className="projects-heading">

                <div>
                    <h2>Environmental Projects</h2>

                    <p>
                        Manage and monitor your environmental initiatives.
                    </p>
                </div>

                <div className="project-actions">

                    <button
                        className="refresh-btn"
                        onClick={fetchProjects}
                    >
                        Refresh
                    </button>

                    {canAdd && (
                        <button
                            className="add-btn"
                            onClick={openAddForm}
                        >
                            + Add Project
                        </button>
                    )}

                </div>
            </div>

            {/* SUCCESS MESSAGE */}
            {message && (
                <p className="success-message">
                    {message}
                </p>
            )}

            {/* ERROR MESSAGE */}
            {error && (
                <p className="error-message">
                    {error}
                </p>
            )}

            {/* ADD / EDIT PROJECT MODAL */}
            {showForm && canAdd && (

                <div
                    className="modal-overlay"
                    onClick={() => setShowForm(false)}
                >

                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="modal-header">

                            <h3>
                                {editingId
                                    ? 'Edit Project'
                                    : 'Add New Project'}
                            </h3>

                            <button
                                type="button"
                                className="close-modal-btn"
                                onClick={() => setShowForm(false)}
                            >
                                ×
                            </button>

                        </div>

                        <form
                            className="project-form"
                            onSubmit={handleSubmit}
                        >

                            <div className="form-grid">

                                {/* PROJECT NAME */}
                                <label>
                                    Project Name *

                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        minLength="3"
                                        maxLength="200"
                                        required
                                    />
                                </label>

                                {/* CATEGORY */}
                                <label>
                                    Category *

                                    <select
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option>Tree Plantation</option>
                                        <option>Waste Management</option>
                                        <option>Water Conservation</option>
                                        <option>Renewable Energy</option>
                                        <option>Pollution Control</option>
                                        <option>Biodiversity</option>
                                        <option>Other</option>
                                    </select>
                                </label>

                                {/* LOCATION */}
                                <label>
                                    Location *

                                    <input
                                        name="location"
                                        value={form.location}
                                        onChange={handleChange}
                                        minLength="2"
                                        maxLength="200"
                                        required
                                    />
                                </label>

                                {/* ASSIGNED TO */}
                                <label>
                                    Assigned To

                                    <input
                                        type="number"
                                        name="assigned_to"
                                        value={form.assigned_to}
                                        onChange={handleChange}
                                        placeholder={
                                            isManager
                                                ? 'Automatically assigned to you'
                                                : 'Enter Project Manager User ID'
                                        }
                                        min="1"
                                        disabled={isManager}
                                    />

                                    {isManager && (
                                        <small>
                                            You will automatically be
                                            assigned to this project.
                                        </small>
                                    )}
                                </label>

                                {/* UNIT */}
                                <label>
                                    Unit *

                                    <input
                                        name="unit"
                                        value={form.unit}
                                        onChange={handleChange}
                                        minLength="1"
                                        maxLength="50"
                                        required
                                    />
                                </label>

                                {/* TARGET VALUE */}
                                <label>
                                    Target Value *

                                    <input
                                        type="number"
                                        name="target_value"
                                        min="1"
                                        step="1"
                                        value={form.target_value}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                {/* ACHIEVED VALUE */}
                                <label>
                                    Achieved Value *

                                    <input
                                        type="number"
                                        name="achieved_value"
                                        min="0"
                                        step="1"
                                        value={form.achieved_value}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                {/* START DATE */}
                                <label>
                                    Start Date *

                                    <input
                                        type="date"
                                        name="start_date"
                                        value={form.start_date}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                {/* END DATE */}
                                <label>
                                    End Date *

                                    <input
                                        type="date"
                                        name="end_date"
                                        value={form.end_date}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                {/* BUDGET */}
                                <label>
                                    Budget *

                                    <input
                                        type="number"
                                        name="budget"
                                        min="0"
                                        step="any"
                                        value={form.budget}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                {/* STATUS */}
                                <label>
                                    Status *

                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="planned">
                                            Planned
                                        </option>

                                        <option value="ongoing">
                                            Ongoing
                                        </option>

                                        <option value="completed">
                                            Completed
                                        </option>

                                        <option value="on_hold">
                                            On Hold
                                        </option>
                                    </select>
                                </label>

                            </div>

                            {/* DESCRIPTION */}
                            <label className="description-field">
                                Description

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    rows="3"
                                    maxLength="5000"
                                />
                            </label>

                            {/* FORM BUTTONS */}
                            <div className="form-buttons">

                                <button
                                    type="submit"
                                    disabled={saving}
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingId
                                            ? 'Update Project'
                                            : 'Create Project'}
                                </button>

                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingId(null);
                                        setForm({ ...emptyForm });
                                        setError('');
                                    }}
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

            {/* PROJECT FILTERS */}
            <div className="project-filters">

                <input
                    type="text"
                    placeholder="Search by project name or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                >
                    <option value="all">All Categories</option>
                    <option value="Waste Management">Waste Management</option>
                    <option value="Water Conservation">Water Conservation</option>
                    <option value="Tree Plantation">Tree Plantation</option>
                    <option value="Renewable Energy">Renewable Energy</option>
                    <option value="Pollution Control">Pollution Control</option>
                    <option value="Biodiversity">Biodiversity</option>
                    <option value="Other">Other</option>
                </select>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Statuses</option>
                    <option value="planned">Planned</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="on_hold">On Hold</option>
                </select>

                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                >
                    <option value="newest">Newest First</option>
                    <option value="name">Name A–Z</option>
                    <option value="progress">Highest Progress</option>
                    <option value="target">Highest Target</option>
                </select>

                <button
                    type="button"
                    onClick={() => {
                        setSearchTerm('');
                        setCategoryFilter('all');
                        setStatusFilter('all');
                        setSortBy('newest');
                    }}
                >
                    Clear Filters
                </button>

            </div>

            {/* PROJECT COUNT */}
            <p className="filter-count">
                Showing {filteredProjects.length} of {projects.length} projects
            </p>

            {/* PROJECT CARDS */}
            <div className="projects-grid">

                {filteredProjects.map((project) => {

                    const progress = getProgress(project);

                    return (

                        <div
                            className="project-card"
                            key={project.id}
                        >

                            <div className="project-card-heading">

                                <h3>{project.name}</h3>

                                <span
                                    className={`status ${project.status}`}
                                >
                                    {project.status?.replace('_', ' ')}
                                </span>

                            </div>

                            <p>{project.description}</p>

                            <p>
                                <strong>Category:</strong>{' '}
                                {project.category}
                            </p>

                            <p>
                                <strong>Location:</strong>{' '}
                                {project.location}
                            </p>

                            {project.assigned_to != null && (
                                <p>
                                    <strong>Assigned To:</strong>{' '}
                                    {project.assigned_to}
                                </p>
                            )}

                            {/* PROGRESS DETAILS */}
                            <div className="progress-details">

                                <strong>Project Progress</strong>

                                <strong>
                                    {progress.toFixed(1)}%
                                </strong>

                            </div>

                            {/* PROGRESS BAR */}
                            <div className="progress-track">

                                <div
                                    className="progress-fill"
                                    style={{
                                        width: `${progress}%`
                                    }}
                                />

                            </div>

                            <p>
                                {project.achieved_value} / {project.target_value}{' '}
                                {project.unit}
                            </p>

                            {/* BUDGET */}
                            <p>
                                <strong>Budget:</strong>{' '}
                                ₹
                                {Number(
                                    project.budget || 0
                                ).toLocaleString('en-IN')}
                            </p>

                            {/* EDIT AND DELETE */}
                            {(canEdit(project) || isAdmin) && (

                                <div className="card-buttons">

                                    {canEdit(project) && (
                                        <button
                                            type="button"
                                            onClick={() => openEditForm(project)}
                                        >
                                            Edit
                                        </button>
                                    )}

                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="delete-btn"
                                            onClick={() => handleDelete(project.id)}
                                        >
                                            Delete
                                        </button>
                                    )}

                                </div>
                            )}

                            {/* PROGRESS HISTORY */}
                            <ProgressHistory
                                projectId={project.id}
                            />

                        </div>
                    );
                })}

            </div>

            {/* EMPTY STATE */}
            {!filteredProjects.length && (

                <p className="empty-projects">
                    No matching projects found.
                    Try changing your filters.
                </p>

            )}

        </div>
    );
}

export default Projects;
