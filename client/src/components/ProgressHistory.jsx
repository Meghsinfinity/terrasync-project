import { useState } from 'react';
import { apiRequest } from '../services/api';
import './ProgressHistory.css';

function ProgressHistory({ projectId }) {
    const [updates, setUpdates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [expanded, setExpanded] = useState(false);
    const [loaded, setLoaded] = useState(false);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            setError('');

            const data = await apiRequest(`/projects/${projectId}/updates`);

            const history = Array.isArray(data)
                ? data
                : data.updates || [];

            setUpdates(history);
            setLoaded(true);
        } catch (err) {
            setError(err.message || 'Unable to load progress history.');
        } finally {
            setLoading(false);
        }
    };

    const toggleHistory = async () => {
        if (!expanded && !loaded) {
            await fetchHistory();
        }

        setExpanded(!expanded);
    };

    const formatDate = (date) => {
        if (!date) return 'Date unavailable';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return String(date);
        }

        return parsedDate.toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    };

    return (
        <>
            <button
                className={`history-toggle ${expanded ? 'history-toggle-active' : ''}`}
                onClick={toggleHistory}
                type="button"
                aria-expanded={expanded}
            >
                <span>{expanded ? 'Hide Progress History' : 'View Progress History'}</span>
                <span className="history-toggle-icon">
                    {expanded ? '−' : '+'}
                </span>
            </button>

            {/* Modal Overlay for History */}
            {expanded && (
                <div className="modal-overlay" onClick={() => setExpanded(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        
                        <div className="modal-header">
                            <div>
                                <span className="history-eyebrow">PROJECT ACTIVITY</span>
                                <h3 style={{ margin: '4px 0 0 0', fontSize: '19px', color: '#173d29' }}>Progress Update Timeline</h3>
                                <p style={{ margin: '7px 0 0', color: '#78877c', fontSize: '12px' }}>Track all recorded changes to project progress.</p>
                            </div>
                            <button className="close-modal-btn" onClick={() => setExpanded(false)}>×</button>
                        </div>

                        <div className="history-content" style={{ marginTop: '20px', border: 'none', background: 'transparent', padding: '0 27px 27px 27px' }}>
                            
                            {!loading && !error && (
                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '15px' }}>
                                    <span className="history-count">
                                        {updates.length} {updates.length === 1 ? 'update' : 'updates'}
                                    </span>
                                </div>
                            )}

                            {loading && (
                                <div className="history-loading">
                                    <span className="history-spinner"></span>
                                    <p>Loading progress history...</p>
                                </div>
                            )}

                            {error && (
                                <div className="history-error">
                                    <p>{error}</p>
                                    <button type="button" onClick={fetchHistory}>
                                        Try Again
                                    </button>
                                </div>
                            )}

                            {!loading && !error && updates.length === 0 && (
                                <div className="history-empty">
                                    <div className="history-empty-icon">↗</div>
                                    <strong>No updates yet</strong>
                                    <p>Progress changes will appear here once recorded.</p>
                                </div>
                            )}

                            {!loading && !error && updates.length > 0 && (
                                <div className="timeline">
                                    {updates.map((update, index) => (
                                        <article
                                            className="timeline-item"
                                            key={update.id || `${update.updated_at}-${index}`}
                                        >
                                            <div className="timeline-marker">
                                                <span className="timeline-dot"></span>
                                            </div>

                                            <div className="timeline-card">
                                                <div className="timeline-card-top">
                                                    <span className="timeline-label">
                                                        Progress updated
                                                    </span>
                                                    <span className="timeline-number">
                                                        #{updates.length - index}
                                                    </span>
                                                </div>

                                                <div className="timeline-values">
                                                    <span className="previous-value">
                                                        {update.previous_value}
                                                    </span>

                                                    <span className="timeline-arrow">→</span>

                                                    <strong className="new-value">
                                                        {update.new_value}
                                                    </strong>
                                                </div>

                                                <div className="timeline-details">
                                                    <div className="timeline-detail">
                                                        <span className="detail-icon">◷</span>
                                                        <span>
                                                            {formatDate(update.updated_at)}
                                                        </span>
                                                    </div>

                                                    <div className="timeline-detail">
                                                        <span className="detail-icon">◉</span>
                                                        <span>
                                                            Updated by{' '}
                                                            <strong>
                                                                {update.updated_by_name ||
                                                                    update.user_name ||
                                                                    update.updated_by ||
                                                                    'User'}
                                                            </strong>
                                                        </span>
                                                    </div>
                                                </div>

                                                {update.remarks && (
                                                    <div className="timeline-remarks">
                                                        <strong>Remarks</strong>
                                                        <p>{update.remarks}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default ProgressHistory;