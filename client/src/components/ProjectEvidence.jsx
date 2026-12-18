import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FolderKanban,
  RefreshCw,
  AlertCircle,
  MapPin,
  Camera,
  FileText,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  Download,
  Sun,
  ChevronDown,
  Check,
  Layers,
  User,
} from 'lucide-react';
import * as apiModule from '../services/api';
import './ProjectEvidence.css';

const apiRequest =
  apiModule.apiRequest || apiModule.apiFetch || apiModule.default;

const STORAGE_KEY = 'terrasync_project_evidence_store_v1';

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

const getProjectColorTheme = (project = {}) => {
  const text = `${project.category || ''} ${project.name || ''}`.toLowerCase();
  if (text.includes('rain') || text.includes('water') || text.includes('lake')) {
    return 'sky';
  }
  if (
    text.includes('solar') ||
    text.includes('energy') ||
    text.includes('light')
  ) {
    return 'amber';
  }
  if (text.includes('waste') || text.includes('recycl')) {
    return 'violet';
  }
  if (text.includes('air') || text.includes('clean')) {
    return 'teal';
  }
  return 'emerald';
};

const ColorfulProjectDropdown = ({
  projects,
  selectedProjectId,
  onSelect,
  loadingProjects,
  onRefresh,
  label = 'Project:',
  themeClass = '',
  showAllOption = true,
  allOptionLabel = 'All Uploaded Projects',
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedProject = projects.find(
    (p) => String(p.id) === String(selectedProjectId)
  );
  const selectedTheme = selectedProject
    ? getProjectColorTheme(selectedProject)
    : 'emerald';

  return (
    <div
      className={`ts-inline-project-picker ${themeClass}`}
      ref={dropdownRef}
    >
      <span className="ts-picker-label">
        <FolderKanban size={15} />
        <span>{label}</span>
      </span>

      <div className="ts-picker-controls">
        <div className="ts-custom-select">
          <button
            type="button"
            className={`ts-custom-select__trigger ${open ? 'is-open' : ''}`}
            onClick={() => setOpen((prev) => !prev)}
            disabled={loadingProjects}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            {loadingProjects ? (
              <span className="ts-select-placeholder">Loading projects...</span>
            ) : selectedProject ? (
              <span className="ts-select-selected">
                <span className={`ts-proj-chip ts-proj-chip--${selectedTheme}`}>
                  TS-{selectedProject.id}
                </span>
                <span className="ts-select-name">{selectedProject.name}</span>
              </span>
            ) : (
              <span className="ts-select-selected">
                <span className="ts-proj-chip ts-proj-chip--all">
                  <Layers size={11} /> ALL
                </span>
                <span className="ts-select-name">{allOptionLabel}</span>
              </span>
            )}
            <ChevronDown
              size={15}
              className={`ts-select-chevron ${open ? 'is-open' : ''}`}
            />
          </button>

          {open && (
            <ul className="ts-custom-select__menu" role="listbox">
              {showAllOption && (
                <li
                  role="option"
                  aria-selected={!selectedProjectId}
                  className={`ts-custom-option ts-custom-option--all ${
                    !selectedProjectId ? 'is-selected' : ''
                  }`}
                  onClick={() => {
                    onSelect('');
                    setOpen(false);
                  }}
                >
                  <span className="ts-proj-chip ts-proj-chip--all">
                    <Layers size={11} /> ALL
                  </span>
                  <span className="ts-option-title">{allOptionLabel}</span>
                  {!selectedProjectId && (
                    <Check size={14} className="ts-option-check" />
                  )}
                </li>
              )}

              {projects.length === 0 ? (
                <li className="ts-custom-option-empty">
                  No projects available
                </li>
              ) : (
                projects.map((p) => {
                  const colorTheme = getProjectColorTheme(p);
                  const isSelected = String(selectedProjectId) === String(p.id);
                  return (
                    <li
                      key={p.id}
                      role="option"
                      aria-selected={isSelected}
                      className={`ts-custom-option ts-custom-option--${colorTheme} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                      onClick={() => {
                        onSelect(String(p.id));
                        setOpen(false);
                      }}
                    >
                      <span className={`ts-proj-chip ts-proj-chip--${colorTheme}`}>
                        TS-{p.id}
                      </span>
                      <span className="ts-option-text">
                        <span className="ts-option-title">{p.name}</span>
                        {p.category && (
                          <span className={`ts-option-cat ts-option-cat--${colorTheme}`}>
                            {p.category}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <Check size={14} className="ts-option-check" />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>

        {onRefresh && (
          <button
            type="button"
            className="ts-sync-mini-btn"
            onClick={onRefresh}
            disabled={loadingProjects}
            title="Refresh project list"
          >
            <RefreshCw size={14} className={loadingProjects ? 'ts-spin' : ''} />
          </button>
        )}
      </div>
    </div>
  );
};

const ProjectEvidence = ({
  projectId: propProjectId,
  projectName: propProjectName,
  user,
  initialPhotos = [],
  initialDocs = [],
  initialCompletionItems = [],
  initialBeforeAfterPairs = [],
}) => {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    propProjectId ? String(propProjectId) : ''
  );
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [evidenceStore, setEvidenceStore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeTab, setActiveTab] = useState('photos');

  // 1. Project Photographs upload fields
  const [photoAttachedBy, setPhotoAttachedBy] = useState('');

  // 2. Environmental Documents upload fields
  const [docTitleInput, setDocTitleInput] = useState('');
  const [docAttachedBy, setDocAttachedBy] = useState('');

  // 3. Completion Evidence form state
  const [newAttachedBy, setNewAttachedBy] = useState('');
  const [completionFile, setCompletionFile] = useState(null);

  // 4. Before & After Comparison form state
  const [baTitle, setBaTitle] = useState('');
  const [beforePreview, setBeforePreview] = useState(null);
  const [afterPreview, setAfterPreview] = useState(null);

  // Refs for file inputs
  const photoInputRef = useRef(null);
  const docInputRef = useRef(null);
  const completionFileInputRef = useRef(null);
  const beforeInputRef = useRef(null);
  const afterInputRef = useRef(null);

  /* =====================================================================
     ROLE-BASED PERMISSIONS
     - viewer          -> view only (no upload, no delete)
     - project_manager -> view + upload (no delete)
     - admin           -> view + upload + delete
     ===================================================================== */
  const userRole = String(user?.role || 'viewer').toLowerCase();
  const canUpload = userRole === 'admin' || userRole === 'project_manager';
  const canDelete = userRole === 'admin';

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(evidenceStore));
    } catch (err) {
      console.warn('Could not persist evidence store to localStorage:', err);
    }
  }, [evidenceStore]);

  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      setFetchError('');
      const data = await apiRequest('/projects');
      const list = Array.isArray(data) ? data : data.projects || [];
      setProjects(list);

      if (propProjectId) {
        setSelectedProjectId(String(propProjectId));
      } else {
        setSelectedProjectId((prev) =>
          prev && list.some((p) => String(p.id) === String(prev)) ? prev : ''
        );
      }
    } catch (err) {
      setFetchError(err.message || 'Failed to load projects.');
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [propProjectId]);

  const activeProject = useMemo(
    () =>
      projects.find((p) => String(p.id) === String(selectedProjectId)) || null,
    [projects, selectedProjectId]
  );

  const activeKey = activeProject
    ? String(activeProject.id)
    : selectedProjectId
    ? String(selectedProjectId)
    : propProjectId
    ? String(propProjectId)
    : 'default';

  const displayProjectId = activeProject
    ? `TS-${activeProject.id}`
    : propProjectId || 'ALL';

  const displayProjectName = activeProject
    ? activeProject.name
    : propProjectName || 'All Projects';

  const aggregated = useMemo(() => {
    const buckets = Object.values(evidenceStore);
    const photos = [...initialPhotos];
    const docs = [...initialDocs];
    const completionItems = [...initialCompletionItems];
    const beforeAfterPairs = [...initialBeforeAfterPairs];

    buckets.forEach((b) => {
      if (Array.isArray(b.photos)) photos.push(...b.photos);
      if (Array.isArray(b.docs)) docs.push(...b.docs);
      if (Array.isArray(b.completionItems))
        completionItems.push(...b.completionItems);
      if (Array.isArray(b.beforeAfterPairs))
        beforeAfterPairs.push(...b.beforeAfterPairs);
    });

    const byNewest = (a, b) => (Number(b.id) || 0) - (Number(a.id) || 0);
    return {
      photos: photos.sort(byNewest),
      docs: docs.sort(byNewest),
      completionItems: completionItems.sort(byNewest),
      beforeAfterPairs: beforeAfterPairs.sort(byNewest),
    };
  }, [
    evidenceStore,
    initialPhotos,
    initialDocs,
    initialCompletionItems,
    initialBeforeAfterPairs,
  ]);

  const currentBucket = selectedProjectId
    ? evidenceStore[activeKey] || {
        photos: [],
        docs: [],
        completionItems: [],
        beforeAfterPairs: [],
      }
    : aggregated;

  const projectPhotos = currentBucket.photos || [];
  const envDocs = currentBucket.docs || [];
  const completionItems = currentBucket.completionItems || [];
  const beforeAfterPairs = currentBucket.beforeAfterPairs || [];

  const updateCurrentBucket = (updater) => {
    const targetKey = activeKey;
    setEvidenceStore((prev) => {
      const existing = prev[targetKey] || {
        photos: [],
        docs: [],
        completionItems: [],
        beforeAfterPairs: [],
      };
      return {
        ...prev,
        [targetKey]: updater(existing),
      };
    });
  };

  const removeFromAllBuckets = (field, id) => {
    setEvidenceStore((prev) => {
      const next = {};
      Object.keys(prev).forEach((key) => {
        const b = prev[key];
        next[key] = {
          ...b,
          [field]: (b[field] || []).filter((item) => item.id !== id),
        };
      });
      return next;
    });
  };

  // --- Handlers (1. Project Photographs) ---
  const handlePhotoUpload = async (e) => {
    e.preventDefault();
    if (!canUpload) return;
    if (!selectedProjectId) return;
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const today = new Date().toISOString().split('T')[0];
    const attachedByClean = photoAttachedBy.trim() || 'Field Team';
    const newItems = await Promise.all(
      files.map(async (file, idx) => {
        const dataUrl = await fileToDataUrl(file);
        return {
          id: Date.now() + idx,
          name: file.name,
          projectName: displayProjectName,
          projectCode: displayProjectId,
          attachedBy: attachedByClean,
          date: today,
          category: activeProject?.category || 'Site Upload',
          preview: dataUrl,
        };
      })
    );

    updateCurrentBucket((b) => ({
      ...b,
      photos: [...newItems, ...(b.photos || [])],
    }));
    e.target.value = '';
  };

  const removePhoto = (id) => {
    if (!canDelete) return;
    removeFromAllBuckets('photos', id);
  };

  // --- 2. Environmental Documents Upload ---
  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!canUpload) return;
    if (!selectedProjectId) return;
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const today = new Date().toISOString().split('T')[0];
    const attachedByClean = docAttachedBy.trim() || 'Field Team';
    const customTitleClean = docTitleInput.trim();

    const newDocs = await Promise.all(
      files.map(async (file, idx) => {
        const dataUrl = await fileToDataUrl(file);
        const ext = file.name.includes('.')
          ? file.name.split('.').pop().toUpperCase()
          : 'FILE';
        const sizeBytes = file.size || 0;
        const formattedSize =
          sizeBytes >= 1024 * 1024
            ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
        const fallbackTitle = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[_-]/g, ' ');
        return {
          id: Date.now() + idx,
          title:
            customTitleClean && files.length === 1
              ? customTitleClean
              : customTitleClean
              ? `${customTitleClean} (${idx + 1})`
              : fallbackTitle,
          fileName: file.name,
          fileUrl: dataUrl,
          projectName: displayProjectName,
          projectCode: displayProjectId,
          attachedBy: attachedByClean,
          type: ext,
          size: formattedSize,
          date: today,
          status: 'Uploaded',
        };
      })
    );

    updateCurrentBucket((b) => ({
      ...b,
      docs: [...newDocs, ...(b.docs || [])],
    }));
    setDocTitleInput('');
    e.target.value = '';
  };

  const removeDoc = (id) => {
    if (!canDelete) return;
    removeFromAllBuckets('docs', id);
  };

  // --- 3. Completion Evidence ---
  const handleAddCompletion = async (e) => {
    e.preventDefault();
    if (!canUpload) return;
    if (!selectedProjectId || !completionFile) return;

    const today = new Date().toISOString().split('T')[0];
    const dataUrl = await fileToDataUrl(completionFile);
    const attachedByClean = newAttachedBy.trim() || 'Team Member';
    const docTitle = completionFile.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]/g, ' ');
    const ext = completionFile.name.includes('.')
      ? completionFile.name.split('.').pop().toUpperCase()
      : 'FILE';
    const sizeBytes = completionFile.size || 0;
    const formattedSize =
      sizeBytes >= 1024 * 1024
        ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;

    const entryId = Date.now();

    const newCompletionEntry = {
      id: entryId,
      title: docTitle,
      evidenceFile: completionFile.name,
      fileUrl: dataUrl,
      projectName: displayProjectName,
      projectCode: displayProjectId,
      attachedBy: attachedByClean,
      date: today,
      status: 'Submitted',
    };

    const syncedEnvDoc = {
      id: entryId + 1,
      linkedCompletionId: entryId,
      title: docTitle,
      fileName: completionFile.name,
      fileUrl: dataUrl,
      projectName: displayProjectName,
      projectCode: displayProjectId,
      attachedBy: attachedByClean,
      type: ext,
      size: formattedSize,
      date: today,
      status: 'Completion Evidence',
    };

    updateCurrentBucket((b) => ({
      ...b,
      completionItems: [newCompletionEntry, ...(b.completionItems || [])],
      docs: [syncedEnvDoc, ...(b.docs || [])],
    }));

    setNewAttachedBy('');
    setCompletionFile(null);
    if (completionFileInputRef.current) {
      completionFileInputRef.current.value = '';
    }
  };

  const removeCompletionItem = (id) => {
    if (!canDelete) return;
    removeFromAllBuckets('completionItems', id);
  };

  // --- 4. Before & After Photos ---
  const handleSliderChange = (id, value) => {
    setEvidenceStore((prev) => {
      const next = {};
      Object.keys(prev).forEach((key) => {
        const b = prev[key];
        next[key] = {
          ...b,
          beforeAfterPairs: (b.beforeAfterPairs || []).map((pair) =>
            pair.id === id ? { ...pair, sliderPos: Number(value) } : pair
          ),
        };
      });
      return next;
    });
  };

  const removeBeforeAfterPair = (id) => {
    if (!canDelete) return;
    removeFromAllBuckets('beforeAfterPairs', id);
  };

  const handleSelectBeforeFile = async (e) => {
    if (!canUpload) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setBeforePreview(dataUrl);
  };

  const handleSelectAfterFile = async (e) => {
    if (!canUpload) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setAfterPreview(dataUrl);
  };

  const handleAddBeforeAfter = (e) => {
    e.preventDefault();
    if (!canUpload) return;
    if (!selectedProjectId || !baTitle.trim() || !beforePreview || !afterPreview)
      return;
    const newPair = {
      id: Date.now(),
      title: baTitle.trim(),
      projectName: displayProjectName,
      projectCode: displayProjectId,
      beforeDate: activeProject?.start_date
        ? String(activeProject.start_date).slice(0, 10)
        : 'Baseline',
      afterDate: new Date().toISOString().split('T')[0],
      beforeImg: beforePreview,
      afterImg: afterPreview,
      sliderPos: 50,
    };
    updateCurrentBucket((b) => ({
      ...b,
      beforeAfterPairs: [newPair, ...(b.beforeAfterPairs || [])],
    }));
    setBaTitle('');
    setBeforePreview(null);
    setAfterPreview(null);
    if (beforeInputRef.current) beforeInputRef.current.value = '';
    if (afterInputRef.current) afterInputRef.current.value = '';
  };

  const roleLabel =
    userRole === 'admin'
      ? 'Admin'
      : userRole === 'project_manager'
      ? 'Project Manager'
      : 'Viewer';

  return (
    <div className="ts-evidence-wrapper">
      {fetchError && (
        <div className="ts-fetch-error" role="alert">
          <AlertCircle size={16} />
          <span>{fetchError}</span>
        </div>
      )}

      {/* Landscape Banner */}
      <header className="ts-evidence-banner">
        <div className="ts-banner-copy">
          <h1 className="ts-banner-heading">
            Project Evidence &{' '}
            <span className="ts-banner-heading__accent">Documents</span>
          </h1>
          <p className="ts-banner-subheading">
            Centralized repository for site photography, compliance records, and
            completion verification
          </p>
        </div>

        <div className="ts-banner-aside">
          <div className="ts-telemetry">
            <span className="ts-telemetry__eyebrow">
              <Sun size={13} strokeWidth={2.3} />
              <span>ACTIVE MONITORING</span>
            </span>
            <span className="ts-telemetry__date">{todayLabel}</span>
          </div>

          <div className="ts-banner-pills">
            <span
              className="ts-banner-pill"
              title="Your current access level"
              style={{ cursor: 'default' }}
            >
              <User size={13} />
              <strong>{roleLabel}</strong>
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('photos')}
              className="ts-banner-pill ts-banner-pill--emerald"
            >
              <span>Photos:</span> <strong>{projectPhotos.length}</strong>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className="ts-banner-pill ts-banner-pill--sky"
            >
              <span>Docs:</span> <strong>{envDocs.length}</strong>
            </button>
            <button
              type="button"
              onClick={fetchProjects}
              disabled={loadingProjects}
              className="ts-banner-refresh-btn"
              title="Refresh projects"
            >
              <RefreshCw
                size={14}
                className={loadingProjects ? 'ts-spin' : ''}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active Project Metadata Strip */}
      {activeProject && (
        <div className="ts-project-strip">
          <div className="ts-badge-row">
            <span className="ts-evidence-badge ts-badge--id">
              <Sparkles size={12} /> {displayProjectId}
            </span>
            <span className="ts-strip-name">{activeProject.name}</span>
            {activeProject.category && (
              <span className="ts-evidence-badge ts-badge--cat">
                {activeProject.category}
              </span>
            )}
            {activeProject.status && (
              <span className="ts-evidence-badge ts-badge--status">
                {activeProject.status.replace('_', ' ')}
              </span>
            )}
            {activeProject.location && (
              <span className="ts-inline-loc">
                <MapPin size={13} /> {activeProject.location}
              </span>
            )}
          </div>
          <button
            type="button"
            className="ts-clear-filter-btn"
            onClick={() => setSelectedProjectId('')}
          >
            Show All Projects
          </button>
        </div>
      )}

      {/* Multi-Color Navigation Tabs */}
      <nav className="ts-evidence-tabs" role="tablist">
        <button
          type="button"
          className={`ts-tab-btn ts-tab--emerald ${
            activeTab === 'photos' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('photos')}
        >
          <Camera size={16} />
          <span>1. Project Photographs</span>
          <span className="ts-tab-count">{projectPhotos.length}</span>
        </button>

        <button
          type="button"
          className={`ts-tab-btn ts-tab--ocean ${
            activeTab === 'documents' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('documents')}
        >
          <FileText size={16} />
          <span>2. Environmental Documents</span>
          <span className="ts-tab-count">{envDocs.length}</span>
        </button>

        <button
          type="button"
          className={`ts-tab-btn ts-tab--amber ${
            activeTab === 'completion' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('completion')}
        >
          <CheckCircle2 size={16} />
          <span>3. Completion Evidence</span>
          <span className="ts-tab-count">{completionItems.length}</span>
        </button>

        <button
          type="button"
          className={`ts-tab-btn ts-tab--violet ${
            activeTab === 'before-after' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('before-after')}
        >
          <SlidersHorizontal size={16} />
          <span>4. Before & After Photos</span>
          <span className="ts-tab-count">{beforeAfterPairs.length}</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="ts-evidence-content">
        {/* TAB 1: PROJECT PHOTOGRAPHS */}
        {activeTab === 'photos' && (
          <section className="ts-section ts-section--emerald">
            <div className="ts-section-topbar">
              <div>
                <h2>Site & Field Photographs</h2>
                <p>
                  Showing{' '}
                  <strong>
                    {selectedProjectId ? displayProjectName : 'all uploaded'}
                  </strong>{' '}
                  field imagery.
                  {canUpload
                    ? ' Pick a project to filter or upload new photos.'
                    : ' You have read-only access to this evidence.'}
                </p>
              </div>
              <ColorfulProjectDropdown
                projects={projects}
                selectedProjectId={selectedProjectId}
                onSelect={setSelectedProjectId}
                loadingProjects={loadingProjects}
                onRefresh={fetchProjects}
                label={canUpload ? 'Filter / Upload:' : 'Filter:'}
                themeClass="ts-picker--emerald"
                showAllOption
                allOptionLabel="All Uploaded Projects"
              />
            </div>

            {canUpload && (
              <div className="ts-upload-meta-bar ts-meta-bar--emerald">
                <div className="ts-meta-field">
                  <label htmlFor="photo-attached-by">
                    <User size={14} /> Attached By:
                  </label>
                  <input
                    id="photo-attached-by"
                    type="text"
                    placeholder="Enter your name"
                    value={photoAttachedBy}
                    onChange={(e) => setPhotoAttachedBy(e.target.value)}
                  />
                </div>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  ref={photoInputRef}
                  onChange={handlePhotoUpload}
                  hidden
                />
                <button
                  type="button"
                  className="ts-primary-btn ts-btn--emerald"
                  disabled={!selectedProjectId}
                  title={
                    !selectedProjectId
                      ? 'Choose a specific project to upload photographs'
                      : 'Upload photographs'
                  }
                  onClick={() => {
                    if (photoInputRef.current) {
                      photoInputRef.current.value = '';
                      photoInputRef.current.click();
                    }
                  }}
                >
                  <UploadCloud size={16} />
                  <span>+ Upload Photographs</span>
                </button>
              </div>
            )}

            {projectPhotos.length === 0 ? (
              <div className="ts-empty-box ts-empty--emerald">
                <p className="ts-empty-msg">
                  {selectedProjectId ? (
                    canUpload ? (
                      <>
                        No photographs added yet for{' '}
                        <strong>{displayProjectName}</strong>. Enter{' '}
                        <strong>Attached By</strong> and click{' '}
                        <strong>+ Upload Photographs</strong> to get started.
                      </>
                    ) : (
                      <>
                        No photographs uploaded yet for{' '}
                        <strong>{displayProjectName}</strong>.
                      </>
                    )
                  ) : canUpload ? (
                    <>
                      No photographs uploaded yet. Pick a project from the
                      dropdown to upload your first site photo.
                    </>
                  ) : (
                    <>No photographs uploaded yet.</>
                  )}
                </p>
              </div>
            ) : (
              <div className="ts-photo-grid">
                {projectPhotos.map((photo) => (
                  <div key={photo.id} className="ts-photo-card">
                    <div className="ts-photo-img-wrap">
                      <img src={photo.preview} alt={photo.name} />
                      <span className="ts-photo-tag">{photo.category}</span>
                    </div>
                    <div className="ts-photo-meta">
                      <h4 title={photo.name}>{photo.name}</h4>
                      <div className="ts-photo-by">
                        <User size={12} />{' '}
                        <span>{photo.attachedBy || 'Field Team'}</span>
                      </div>
                      <div className="ts-photo-footer">
                        <span>
                          {photo.projectCode || displayProjectId} •{' '}
                          {photo.date}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            className="ts-delete-link"
                            onClick={() => removePhoto(photo.id)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ENVIRONMENTAL ACTIVITY DOCUMENTS */}
        {activeTab === 'documents' && (
          <section className="ts-section ts-section--ocean">
            <div className="ts-section-topbar">
              <div>
                <h2>Environmental Activity Documents</h2>
                <p>
                  Showing{' '}
                  <strong>
                    {selectedProjectId ? displayProjectName : 'all uploaded'}
                  </strong>{' '}
                  clearances, lab reports, and completion evidence documents.
                </p>
              </div>
              <ColorfulProjectDropdown
                projects={projects}
                selectedProjectId={selectedProjectId}
                onSelect={setSelectedProjectId}
                loadingProjects={loadingProjects}
                onRefresh={fetchProjects}
                label={canUpload ? 'Filter / Upload:' : 'Filter:'}
                themeClass="ts-picker--ocean"
                showAllOption
                allOptionLabel="All Uploaded Projects"
              />
            </div>

            {canUpload && (
              <div className="ts-upload-meta-bar ts-meta-bar--ocean">
                <div className="ts-meta-field ts-meta-field--grow">
                  <label htmlFor="doc-title-input">
                    <FileText size={14} /> Document Title:
                  </label>
                  <input
                    id="doc-title-input"
                    type="text"
                    placeholder="Enter document title"
                    value={docTitleInput}
                    onChange={(e) => setDocTitleInput(e.target.value)}
                  />
                </div>

                <div className="ts-meta-field">
                  <label htmlFor="doc-attached-by">
                    <User size={14} /> Attached By:
                  </label>
                  <input
                    id="doc-attached-by"
                    type="text"
                    placeholder="Enter your name"
                    value={docAttachedBy}
                    onChange={(e) => setDocAttachedBy(e.target.value)}
                  />
                </div>

                <input
                  type="file"
                  multiple
                  ref={docInputRef}
                  onChange={handleDocUpload}
                  hidden
                />
                <button
                  type="button"
                  className="ts-primary-btn ts-btn--ocean"
                  disabled={!selectedProjectId}
                  title={
                    !selectedProjectId
                      ? 'Choose a specific project to upload documents'
                      : 'Upload documents'
                  }
                  onClick={() => {
                    if (docInputRef.current) {
                      docInputRef.current.value = '';
                      docInputRef.current.click();
                    }
                  }}
                >
                  <UploadCloud size={16} />
                  <span>+ Upload Document</span>
                </button>
              </div>
            )}

            {envDocs.length === 0 ? (
              <div className="ts-empty-box ts-empty--ocean">
                <p className="ts-empty-msg">
                  {selectedProjectId ? (
                    canUpload ? (
                      <>
                        No environmental documents added yet for{' '}
                        <strong>{displayProjectName}</strong>. Fill in{' '}
                        <strong>Document Title</strong> &{' '}
                        <strong>Attached By</strong>, then click{' '}
                        <strong>+ Upload Document</strong>.
                      </>
                    ) : (
                      <>
                        No environmental documents uploaded yet for{' '}
                        <strong>{displayProjectName}</strong>.
                      </>
                    )
                  ) : canUpload ? (
                    <>
                      No environmental documents uploaded yet. Pick a project
                      from the dropdown to upload a document.
                    </>
                  ) : (
                    <>No environmental documents uploaded yet.</>
                  )}
                </p>
              </div>
            ) : (
              <div className="ts-table-container">
                <table className="ts-doc-table">
                  <thead>
                    <tr>
                      <th className="col-title">Document Title</th>
                      <th className="col-project">Project</th>
                      <th className="col-file">File Name</th>
                      <th className="col-by">Attached By</th>
                      <th className="col-meta">Format / Size</th>
                      <th className="col-date">Date</th>
                      <th className="col-status">Status</th>
                      <th className="col-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {envDocs.map((doc) => (
                      <tr key={doc.id}>
                        <td
                          className="ts-doc-title-cell ts-wrap-cell"
                          data-label="Document Title"
                        >
                          {doc.title}
                        </td>
                        <td className="ts-wrap-cell" data-label="Project">
                          <span className="ts-proj-pill ts-proj-pill--wrap">
                            {doc.projectCode || displayProjectId} ·{' '}
                            {doc.projectName || displayProjectName}
                          </span>
                        </td>
                        <td
                          className="ts-wrap-cell ts-file-cell"
                          data-label="File Name"
                        >
                          {doc.fileName}
                        </td>
                        <td
                          className="ts-attached-cell ts-wrap-cell"
                          data-label="Attached By"
                        >
                          {doc.attachedBy || 'Field Team'}
                        </td>
                        <td data-label="Format / Size">
                          <div className="ts-fmt-size-wrap">
                            <span className="ts-format-pill">{doc.type}</span>
                            <span className="ts-size-text">{doc.size}</span>
                          </div>
                        </td>
                        <td className="ts-mono-cell" data-label="Date">
                          {doc.date}
                        </td>
                        <td data-label="Status">
                          <span
                            className={`ts-status-pill ${doc.status
                              .toLowerCase()
                              .replace(/\s+/g, '-')}`}
                            title={doc.status}
                          >
                            {doc.status === 'Completion Evidence'
                              ? 'Completion'
                              : doc.status}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="ts-action-btns">
                            {doc.fileUrl && (
                              <a
                                href={doc.fileUrl}
                                download={doc.fileName}
                                className="ts-download-link"
                                title="Download file"
                              >
                                <Download size={13} />
                              </a>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                className="ts-delete-link"
                                onClick={() => removeDoc(doc.id)}
                                title="Delete document"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: COMPLETION EVIDENCE */}
        {activeTab === 'completion' && (
          <section className="ts-section ts-section--amber">
            <div className="ts-section-topbar">
              <div>
                <h2>Completion Evidence</h2>
                <p>
                  Showing{' '}
                  <strong>
                    {selectedProjectId ? displayProjectName : 'all uploaded'}
                  </strong>{' '}
                  completion certificates and handover documents.
                </p>
              </div>
            </div>

            {canUpload && (
              <form
                className="ts-inline-form ts-form--amber"
                onSubmit={handleAddCompletion}
              >
                <ColorfulProjectDropdown
                  projects={projects}
                  selectedProjectId={selectedProjectId}
                  onSelect={setSelectedProjectId}
                  loadingProjects={loadingProjects}
                  label="Project:"
                  themeClass="ts-picker--amber"
                  showAllOption
                  allOptionLabel="All Uploaded Projects"
                />

                <input
                  type="text"
                  placeholder="Attached By"
                  value={newAttachedBy}
                  onChange={(e) => setNewAttachedBy(e.target.value)}
                  required
                />

                <label className="ts-file-label ts-file-label--amber">
                  <span>
                    {completionFile
                      ? completionFile.name
                      : 'Choose Evidence Document...'}
                  </span>
                  <input
                    type="file"
                    ref={completionFileInputRef}
                    onChange={(e) =>
                      setCompletionFile(e.target.files?.[0] || null)
                    }
                    required
                  />
                </label>

                <button
                  type="submit"
                  className="ts-primary-btn ts-btn--amber"
                  disabled={!selectedProjectId}
                >
                  Attach Evidence
                </button>
              </form>
            )}

            {completionItems.length === 0 ? (
              <div className="ts-empty-box ts-empty--amber">
                <p className="ts-empty-msg">
                  {selectedProjectId ? (
                    <>
                      No completion evidence added yet for{' '}
                      <strong>{displayProjectName}</strong>.
                    </>
                  ) : (
                    <>
                      No completion evidence uploaded yet.
                      {canUpload
                        ? ' Choose a project above to attach evidence.'
                        : ''}
                    </>
                  )}
                </p>
              </div>
            ) : (
              <div className="ts-milestone-list">
                {completionItems.map((item) => (
                  <div key={item.id} className="ts-milestone-card">
                    <div className="ts-milestone-info">
                      <div className="ts-milestone-badges">
                        <span className="ts-status-pill approved">
                          {item.status}
                        </span>
                        <span className="ts-proj-pill ts-proj-pill--wrap">
                          {item.projectCode || displayProjectId} ·{' '}
                          {item.projectName || displayProjectName}
                        </span>
                      </div>
                      <h3>{item.title || item.evidenceFile}</h3>
                      <div className="ts-milestone-meta">
                        <span className="ts-milestone-meta__item">
                          <strong>File:</strong> {item.evidenceFile}
                        </span>
                        <span className="ts-milestone-meta__item">
                          <strong>Attached by:</strong>{' '}
                          {item.attachedBy || item.submittedBy}
                        </span>
                        <span className="ts-milestone-meta__item ts-milestone-meta__date">
                          <strong>Date:</strong> {item.date}
                        </span>
                      </div>
                    </div>

                    <div className="ts-milestone-actions">
                      {item.fileUrl && (
                        <a
                          href={item.fileUrl}
                          download={item.evidenceFile}
                          className="ts-download-btn"
                        >
                          <Download size={15} />
                          <span>Download Evidence</span>
                        </a>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="ts-delete-link"
                          onClick={() => removeCompletionItem(item.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: BEFORE & AFTER PHOTOGRAPHS */}
        {activeTab === 'before-after' && (
          <section className="ts-section ts-section--violet">
            <div className="ts-section-topbar">
              <div>
                <h2>Before & After Site Comparisons</h2>
                <p>
                  Showing{' '}
                  <strong>
                    {selectedProjectId ? displayProjectName : 'all uploaded'}
                  </strong>{' '}
                  restoration progress comparisons.
                </p>
              </div>
            </div>

            {canUpload && (
              <form
                className="ts-ba-form ts-form--violet"
                onSubmit={handleAddBeforeAfter}
              >
                <div className="ts-ba-form-row">
                  <ColorfulProjectDropdown
                    projects={projects}
                    selectedProjectId={selectedProjectId}
                    onSelect={setSelectedProjectId}
                    loadingProjects={loadingProjects}
                    label="Project:"
                    themeClass="ts-picker--violet"
                    showAllOption
                    allOptionLabel="All Uploaded Projects"
                  />
                  <input
                    type="text"
                    placeholder="Comparison Title (e.g. Phase 1 Restoration)"
                    value={baTitle}
                    onChange={(e) => setBaTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="ts-ba-form-row">
                  <label className="ts-file-label ts-file-label--violet">
                    <span>
                      {beforePreview
                        ? 'Before Photo Selected ✓'
                        : '1. Select BEFORE Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      ref={beforeInputRef}
                      onChange={handleSelectBeforeFile}
                      required
                    />
                  </label>
                  <label className="ts-file-label ts-file-label--violet">
                    <span>
                      {afterPreview
                        ? 'After Photo Selected ✓'
                        : '2. Select AFTER Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      ref={afterInputRef}
                      onChange={handleSelectAfterFile}
                      required
                    />
                  </label>
                  <button
                    type="submit"
                    className="ts-primary-btn ts-btn--violet"
                    disabled={!selectedProjectId}
                  >
                    Create Comparison
                  </button>
                </div>
              </form>
            )}

            {beforeAfterPairs.length === 0 ? (
              <div className="ts-empty-box ts-empty--violet">
                <p className="ts-empty-msg">
                  {selectedProjectId ? (
                    <>
                      No before-and-after comparisons added yet for{' '}
                      <strong>{displayProjectName}</strong>.
                    </>
                  ) : (
                    <>
                      No before-and-after comparisons uploaded yet.
                      {canUpload
                        ? ' Choose a project above to create one.'
                        : ''}
                    </>
                  )}
                </p>
              </div>
            ) : (
              <div className="ts-ba-grid">
                {beforeAfterPairs.map((pair) => (
                  <div key={pair.id} className="ts-ba-card">
                    <div className="ts-ba-card-header">
                      <div className="ts-ba-card-header__text">
                        <h3>{pair.title}</h3>
                        <span>
                          {pair.projectCode || displayProjectId} • Before (
                          {pair.beforeDate}) vs. After ({pair.afterDate})
                        </span>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          className="ts-delete-link ts-ba-delete-btn"
                          onClick={() => removeBeforeAfterPair(pair.id)}
                          title="Delete comparison"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="ts-compare-viewport">
                      <img
                        src={pair.afterImg}
                        alt="After restoration"
                        className="ts-compare-img"
                      />
                      <span className="ts-compare-badge after">AFTER</span>

                      <div
                        className="ts-compare-overlay"
                        style={{ width: `${pair.sliderPos}%` }}
                      >
                        <img
                          src={pair.beforeImg}
                          alt="Before restoration"
                          className="ts-compare-img"
                        />
                        <span className="ts-compare-badge before">BEFORE</span>
                      </div>

                      <div
                        className="ts-compare-divider"
                        style={{ left: `${pair.sliderPos}%` }}
                      >
                        <div className="ts-compare-handle">↔</div>
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={pair.sliderPos}
                        onChange={(e) =>
                          handleSliderChange(pair.id, e.target.value)
                        }
                        className="ts-compare-slider"
                        aria-label="Before and after comparison slider"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default ProjectEvidence;