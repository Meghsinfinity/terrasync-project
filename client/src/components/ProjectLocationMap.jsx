import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Layers,
  Search,
  RefreshCw,
  Calendar,
  IndianRupee,
  ExternalLink,
  AlertTriangle,
  Navigation,
  Check,
  Filter,
  RotateCcw,
  Building2,
  Sun,
  ChevronDown,
} from 'lucide-react';
import { projectsApi } from '../services/api';
import './ProjectLocationMap.css';

const BENGALURU_CENTER = [12.9716, 77.5946];

const BENGALURU_PLACES = [
  { key: 'yelahanka', label: 'Yelahanka', zone: 'North Bengaluru', lat: 13.1007, lng: 77.5963 },
  { key: 'jakkur', label: 'Jakkur Lake', zone: 'North Bengaluru', lat: 13.0784, lng: 77.6068 },
  { key: 'hebbal', label: 'Hebbal', zone: 'North Bengaluru', lat: 13.0358, lng: 77.5970 },
  { key: 'yeshwanthpur', label: 'Yeshwanthpur', zone: 'North-West Bengaluru', lat: 13.0285, lng: 77.5406 },
  { key: 'malleshwaram', label: 'Malleshwaram', zone: 'North-West Bengaluru', lat: 13.0031, lng: 77.5643 },
  { key: 'rajajinagar', label: 'Rajajinagar', zone: 'West Bengaluru', lat: 12.9982, lng: 77.5530 },
  { key: 'vijayanagar', label: 'Vijayanagar', zone: 'West Bengaluru', lat: 12.9716, lng: 77.5337 },
  { key: 'kengeri', label: 'Kengeri', zone: 'South-West Bengaluru', lat: 12.9177, lng: 77.4833 },
  { key: 'cubbon', label: 'Cubbon Park', zone: 'Central Bengaluru', lat: 12.9763, lng: 77.5929 },
  { key: 'mg road', label: 'MG Road', zone: 'Central Bengaluru', lat: 12.9756, lng: 77.6066 },
  { key: 'lalbagh', label: 'Lalbagh', zone: 'Central Bengaluru', lat: 12.9507, lng: 77.5848 },
  { key: 'jayanagar', label: 'Jayanagar', zone: 'South Bengaluru', lat: 12.9308, lng: 77.5838 },
  { key: 'jp nagar', label: 'JP Nagar', zone: 'South Bengaluru', lat: 12.9063, lng: 77.5857 },
  { key: 'btm', label: 'BTM Layout', zone: 'South Bengaluru', lat: 12.9166, lng: 77.6101 },
  { key: 'madiwala', label: 'Madiwala', zone: 'South-East Bengaluru', lat: 12.9226, lng: 77.6174 },
  { key: 'bannerghatta', label: 'Bannerghatta', zone: 'South Bengaluru', lat: 12.8009, lng: 77.5777 },
  { key: 'electronic city', label: 'Electronic City', zone: 'South Bengaluru', lat: 12.8452, lng: 77.6602 },
  { key: 'indiranagar', label: 'Indiranagar', zone: 'East Bengaluru', lat: 12.9784, lng: 77.6408 },
  { key: 'kr puram', label: 'KR Puram', zone: 'East Bengaluru', lat: 13.0079, lng: 77.6959 },
  { key: 'marathahalli', label: 'Marathahalli', zone: 'East Bengaluru', lat: 12.9569, lng: 77.7011 },
  { key: 'bellandur', label: 'Bellandur', zone: 'South-East Bengaluru', lat: 12.9260, lng: 77.6762 },
  { key: 'whitefield', label: 'Whitefield', zone: 'East Bengaluru', lat: 12.9698, lng: 77.7500 },
  { key: 'varthur', label: 'Varthur', zone: 'East Bengaluru', lat: 12.9406, lng: 77.7469 },
  { key: 'hoskote', label: 'Hoskote', zone: 'East Bengaluru Periphery', lat: 13.0707, lng: 77.7981 },
];

const CATEGORY_SWATCHES = [
  { key: 'tree', color: '#15803d', bg: '#e6f9ed', border: '#86efac' },
  { key: 'water', color: '#0369a1', bg: '#e6f5fe', border: '#7dd3fc' },
  { key: 'solar', color: '#b45309', bg: '#fef6e2', border: '#fcd34d' },
  { key: 'waste', color: '#6d28d9', bg: '#f2eeff', border: '#c4b5fd' },
  { key: 'biodiversity', color: '#0f766e', bg: '#e0faf5', border: '#5eead4' },
  { key: 'air', color: '#be123c', bg: '#ffe9ed', border: '#fda4af' },
];

function getCategoryStyle(categoryName, idx = 0) {
  const lower = String(categoryName || '').toLowerCase();
  if (lower.includes('tree') || lower.includes('plantation') || lower.includes('green')) {
    return CATEGORY_SWATCHES[0];
  }
  if (lower.includes('water') || lower.includes('lake') || lower.includes('rain')) {
    return CATEGORY_SWATCHES[1];
  }
  if (lower.includes('solar') || lower.includes('energy') || lower.includes('light')) {
    return CATEGORY_SWATCHES[2];
  }
  if (lower.includes('waste') || lower.includes('zero')) {
    return CATEGORY_SWATCHES[3];
  }
  if (lower.includes('biodiversity') || lower.includes('wildlife')) {
    return CATEGORY_SWATCHES[4];
  }
  if (lower.includes('air') || lower.includes('clean') || lower.includes('pollution')) {
    return CATEGORY_SWATCHES[5];
  }
  return CATEGORY_SWATCHES[idx % CATEGORY_SWATCHES.length];
}

function hashSeed(input) {
  const str = String(input || '');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeLocality(locationStr) {
  const raw = String(locationStr || '').trim();
  if (!raw) return 'Bengaluru Central';

  const lower = raw.toLowerCase();
  const matched = BENGALURU_PLACES.find((p) => lower.includes(p.key));
  if (matched) return matched.label;

  const firstPart = raw.split(',')[0].trim();
  if (!firstPart) return 'Bengaluru';

  return firstPart
    .split(/\s+/)
    .map((word) =>
      word.toLowerCase() === 'kr'
        ? 'KR'
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(' ');
}

function resolveBengaluruCoords(project, index) {
  const combined = `${project.location || ''} ${project.name || ''}`.toLowerCase();
  const matched = BENGALURU_PLACES.find((p) => combined.includes(p.key));

  const seed = hashSeed(`${project.id ?? index}-${project.name}-${project.location}`);
  const offsetLat = (((seed % 11) - 5) / 5) * 0.0055;
  const offsetLng = ((((seed >> 4) % 11) - 5) / 5) * 0.0065;

  if (matched) {
    const lat = Number((matched.lat + offsetLat).toFixed(4));
    const lng = Number((matched.lng + offsetLng).toFixed(4));
    return {
      lat,
      lng,
      zone: matched.zone,
      areaLabel: matched.label,
      coordText: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
    };
  }

  const fallbackAngle = ((seed % 360) * Math.PI) / 180;
  const fallbackRadius = 0.035 + ((seed >> 7) % 10) * 0.008;
  const lat = Number((12.9716 + Math.sin(fallbackAngle) * fallbackRadius).toFixed(4));
  const lng = Number((77.5946 + Math.cos(fallbackAngle) * fallbackRadius * 1.15).toFixed(4));

  return {
    lat,
    lng,
    zone: 'Bengaluru Metro',
    areaLabel: normalizeLocality(project.location),
    coordText: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
  };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPinIcon(site, isSelected) {
  const safeName = escapeHtml(site.name);
  const selectedClass = isSelected ? ' is-selected' : '';
  const html = `
    <div
      class="plm-pin${selectedClass}"
      style="--pin-color: ${site.swatch.color}; --pin-bg: ${site.swatch.bg};"
      title="${safeName} — ${escapeHtml(site.categoryLabel)} (${escapeHtml(site.geo.areaLabel)})"
    >
      <span class="plm-pin__dot">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
          <circle cx="12" cy="10" r="3"></circle>
        </svg>
      </span>
      <span class="plm-pin__label">${safeName}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'plm-leaflet-icon',
    iconSize: null,
    iconAnchor: [16, 16],
  });
}

function formatNumber(val) {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString('en-IN') : '0';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ProjectLocationMap({ token, projects: externalProjects }) {
  const [projects, setProjects] = useState(
    Array.isArray(externalProjects) ? externalProjects : []
  );
  const [loading, setLoading] = useState(!Array.isArray(externalProjects));
  const [error, setError] = useState('');

  const [chosenCategories, setChosenCategories] = useState([]);
  const [selectedLocality, setSelectedLocality] = useState('all');
  const [localityOpen, setLocalityOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const localityDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (localityDropdownRef.current && !localityDropdownRef.current.contains(e.target)) {
        setLocalityOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setLocalityOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await projectsApi.getAll(token);
      const list = Array.isArray(data) ? data : data?.projects || [];
      setProjects(list);
    } catch (err) {
      setError(err.message || 'Failed to load Bengaluru project locations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (Array.isArray(externalProjects)) {
      setProjects(externalProjects);
      setLoading(false);
      return;
    }
    loadProjects();
  }, [externalProjects, token]);

  const mappedSites = useMemo(() => {
    return projects.map((project, idx) => {
      const categoryLabel = (project.category || 'General Initiative').trim();
      const swatch = getCategoryStyle(categoryLabel, idx);
      const geo = resolveBengaluruCoords(project, idx);
      const locality = normalizeLocality(project.location);
      const target = Number(project.target_value) || 0;
      const achieved = Number(project.achieved_value) || 0;
      const progress = target > 0 ? Math.min(100, Math.round((achieved / target) * 100)) : 0;

      return {
        ...project,
        categoryLabel,
        swatch,
        locality,
        geo,
        progress,
      };
    });
  }, [projects]);

  const categoryOptions = useMemo(() => {
    const map = new Map();
    mappedSites.forEach((s, idx) => {
      const existing = map.get(s.categoryLabel);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(s.categoryLabel, {
          name: s.categoryLabel,
          count: 1,
          swatch: s.swatch || getCategoryStyle(s.categoryLabel, idx),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [mappedSites]);

  const toggleCategory = (catName) => {
    setChosenCategories((prev) =>
      prev.includes(catName) ? prev.filter((item) => item !== catName) : [...prev, catName]
    );
  };

  const localities = useMemo(() => {
    const counts = new Map();
    mappedSites.forEach((s) => {
      counts.set(s.locality, (counts.get(s.locality) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [mappedSites]);

  const selectedLocalityObj = useMemo(() => {
    if (selectedLocality === 'all') {
      return { name: 'All Bengaluru Localities', count: mappedSites.length };
    }
    return (
      localities.find((loc) => loc.name === selectedLocality) || {
        name: selectedLocality,
        count: 0,
      }
    );
  }, [selectedLocality, localities, mappedSites.length]);

  const filteredSites = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mappedSites.filter((site) => {
      if (chosenCategories.length > 0 && !chosenCategories.includes(site.categoryLabel)) {
        return false;
      }
      if (selectedLocality !== 'all' && site.locality !== selectedLocality) return false;
      if (!q) return true;
      return (
        site.name?.toLowerCase().includes(q) ||
        site.location?.toLowerCase().includes(q) ||
        site.locality.toLowerCase().includes(q) ||
        site.geo.zone.toLowerCase().includes(q) ||
        site.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [mappedSites, chosenCategories, selectedLocality, searchTerm]);

  const activeSite = useMemo(() => {
    return (
      filteredSites.find((s) => String(s.id) === String(selectedId)) ||
      filteredSites[0] ||
      null
    );
  }, [filteredSites, selectedId]);

  useEffect(() => {
    if (loading || !mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: BENGALURU_CENTER,
      zoom: 11,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: false,
    });

    const primaryTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    });

    const fallbackTiles = L.tileLayer(
      'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
      }
    );

    let switched = false;
    primaryTiles.on('tileerror', () => {
      if (!switched) {
        switched = true;
        map.removeLayer(primaryTiles);
        fallbackTiles.addTo(map);
      }
    });

    primaryTiles.addTo(map);

    map.zoomControl.setPosition('topleft');
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, [loading]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;
    requestAnimationFrame(() => map.invalidateSize());

    layer.clearLayers();

    filteredSites.forEach((site) => {
      const isSelected = activeSite && String(activeSite.id) === String(site.id);
      const marker = L.marker([site.geo.lat, site.geo.lng], {
        icon: createPinIcon(site, isSelected),
        zIndexOffset: isSelected ? 1000 : 100,
      });

      marker.on('click', () => {
        setSelectedId(site.id);
      });

      marker.addTo(layer);
    });

    if (filteredSites.length === 1) {
      map.setView([filteredSites[0].geo.lat, filteredSites[0].geo.lng], 13, { animate: true });
    } else if (filteredSites.length > 1) {
      const bounds = L.latLngBounds(filteredSites.map((s) => [s.geo.lat, s.geo.lng]));
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 13 });
    }
  }, [filteredSites, activeSite?.id]);

  const googleMapsUrl = activeSite
    ? `https://www.google.com/maps/search/?api=1&query=${activeSite.geo.lat},${activeSite.geo.lng}`
    : 'https://www.google.com/maps/@12.9716,77.5946,12z';

  const hasActiveFilters =
    chosenCategories.length > 0 || selectedLocality !== 'all' || searchTerm.trim() !== '';

  const resetFilters = () => {
    setChosenCategories([]);
    setSelectedLocality('all');
    setSearchTerm('');
    setLocalityOpen(false);
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <section className="plm-wrap" aria-label="Bengaluru Interactive Project Map">
      <header className="plm-banner">
        <div className="plm-banner__copy">
          <h2 className="plm-heading">
            Bengaluru Project Sites <span className="plm-heading__accent">Map</span>
          </h2>
          <p className="plm-subheading">
            Pick categories and a Bengaluru locality, then click any pin on the map to inspect site details.
          </p>
        </div>

        <div className="plm-banner__aside">
          <div className="plm-telemetry">
            <span className="plm-telemetry__eyebrow">
              <Sun size={13} strokeWidth={2.2} />
              <span>ACTIVE MONITORING</span>
            </span>
            <span className="plm-telemetry__date">{todayLabel}</span>
          </div>

          <div className="plm-stat-pills">
            <span className="plm-stat-pill">
              <Layers size={14} /> Total: <strong>{mappedSites.length}</strong>
            </span>
            <span className="plm-stat-pill plm-stat-pill--sky">
              <MapPin size={14} /> Pins: <strong>{filteredSites.length}</strong>
            </span>
          </div>

          {!Array.isArray(externalProjects) && (
            <button type="button" className="plm-refresh-btn" onClick={loadProjects}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="plm-error" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="plm-filter-panel">
        <div className="plm-filter-top">
          <div className="plm-filter-title">
            <span className="plm-filter-icon-badge">
              <Filter size={14} />
            </span>
            <span className="plm-filter-heading-text">Project Categories</span>
            {chosenCategories.length > 0 && (
              <span className="plm-selected-badge">{chosenCategories.length} active</span>
            )}
          </div>

          <div className="plm-filter-actions">
            <button
              type="button"
              className={`plm-all-btn ${chosenCategories.length === 0 ? 'is-active' : ''}`}
              onClick={() => setChosenCategories([])}
            >
              All ({mappedSites.length})
            </button>

            {hasActiveFilters && (
              <button type="button" className="plm-reset-btn" onClick={resetFilters}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="plm-category-grid" role="group" aria-label="Choose project categories">
          {categoryOptions.map((cat) => {
            const isChecked = chosenCategories.includes(cat.name);
            return (
              <button
                key={cat.name}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleCategory(cat.name)}
                className={`plm-cat-choice ${isChecked ? 'is-checked' : ''}`}
                style={{
                  '--cat-color': cat.swatch.color,
                  '--cat-bg': cat.swatch.bg,
                  '--cat-border': cat.swatch.border,
                }}
              >
                <span className="plm-cat-checkbox">
                  {isChecked && <Check size={12} strokeWidth={3.2} />}
                </span>
                <span className="plm-cat-swatch" />
                <span className="plm-cat-name">{cat.name}</span>
                <span className="plm-cat-count">{cat.count}</span>
              </button>
            );
          })}
        </div>

        <div className="plm-toolbar">
          <div
            ref={localityDropdownRef}
            className={`plm-locality-select-wrap ${localityOpen ? 'is-open' : ''}`}
          >
            <span className="plm-locality-icon">
              <Building2 size={15} />
            </span>
            <span className="plm-locality-label">Bengaluru Locality:</span>

            <div className="plm-cselect">
              <button
                type="button"
                className={`plm-cselect__trigger ${localityOpen ? 'is-open' : ''}`}
                onClick={() => setLocalityOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={localityOpen}
                aria-label="Filter by Bengaluru locality"
              >
                <span className="plm-cselect__value">
                  <span className="plm-cselect__dot" />
                  <span>
                    {selectedLocalityObj.name} ({selectedLocalityObj.count})
                  </span>
                </span>
                <ChevronDown size={16} className="plm-cselect__chevron" />
              </button>

              {localityOpen && (
                <ul className="plm-cselect__menu" role="listbox" aria-label="Bengaluru localities">
                  <li>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedLocality === 'all'}
                      className={`plm-cselect__option ${selectedLocality === 'all' ? 'is-active' : ''}`}
                      onClick={() => {
                        setSelectedLocality('all');
                        setLocalityOpen(false);
                      }}
                    >
                      <span className="plm-cselect__opt-left">
                        <span className="plm-cselect__dot" />
                        <span>All Bengaluru Localities</span>
                      </span>
                      <span className="plm-cselect__count">{mappedSites.length}</span>
                    </button>
                  </li>

                  {localities.map((loc) => {
                    const isActive = selectedLocality === loc.name;
                    return (
                      <li key={loc.name}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          className={`plm-cselect__option ${isActive ? 'is-active' : ''}`}
                          onClick={() => {
                            setSelectedLocality(loc.name);
                            setLocalityOpen(false);
                          }}
                        >
                          <span className="plm-cselect__opt-left">
                            <span className="plm-cselect__dot" />
                            <span>{loc.name}</span>
                          </span>
                          <span className="plm-cselect__count">{loc.count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="plm-search-box">
            <Search size={15} className="plm-search-icon" />
            <input
              type="search"
              className="plm-search-input"
              placeholder="Search site, lake, or zone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="plm-loading">Loading Bengaluru live map...</div>
      ) : (
        <div className="plm-layout">
          <div className="plm-map-board" role="region" aria-label="Bengaluru map canvas">
            <div ref={mapContainerRef} className="plm-leaflet-map" />

            <span className="plm-coord-pill">
              <Navigation size={12} /> 12.9716° N, 77.5946° E · Bengaluru
            </span>

            {filteredSites.length === 0 && (
              <div className="plm-map-empty">
                No projects match your current category or locality selection.
              </div>
            )}

            <div className="plm-legend">
              {categoryOptions.map((cat) => (
                <span key={cat.name} className="plm-legend__item">
                  <i
                    className="plm-legend__swatch"
                    style={{ background: cat.swatch.color }}
                  />
                  {cat.name}
                </span>
              ))}
            </div>
          </div>

          <aside className="plm-inspector">
            {activeSite ? (
              <article
                className="plm-card plm-spot-card"
                style={{
                  '--spot-color': activeSite.swatch.color,
                  '--spot-bg': activeSite.swatch.bg,
                  '--spot-border': activeSite.swatch.border,
                }}
              >
                <div className="plm-spot-card__top">
                  <span className="plm-spot-cat">{activeSite.categoryLabel}</span>
                  <span className="plm-spot-status">
                    {(activeSite.status || 'planned').replace('_', ' ')}
                  </span>
                </div>

                <h3 className="plm-spot-card__title">{activeSite.name}</h3>
                <p className="plm-spot-card__loc">
                  <MapPin size={15} />
                  <span>{activeSite.location || activeSite.geo.areaLabel}</span>
                </p>

                {activeSite.description && (
                  <p className="plm-spot-card__desc">{activeSite.description}</p>
                )}

                <div className="plm-meter">
                  <div className="plm-meter__bar">
                    <div
                      className="plm-meter__fill"
                      style={{ width: `${activeSite.progress}%` }}
                    />
                  </div>
                  <div className="plm-meter__meta">
                    <strong>{activeSite.progress}% Achieved</strong>
                    <span>
                      {formatNumber(activeSite.achieved_value)} /{' '}
                      {formatNumber(activeSite.target_value)} {activeSite.unit}
                    </span>
                  </div>
                </div>

                <dl className="plm-info-grid">
                  <div className="plm-info-box">
                    <dt>Bengaluru Sector</dt>
                    <dd>{activeSite.geo.zone}</dd>
                  </div>
                  <div className="plm-info-box">
                    <dt>Coordinates</dt>
                    <dd>{activeSite.geo.coordText}</dd>
                  </div>
                  <div className="plm-info-box">
                    <dt>
                      <Calendar size={12} /> Timeline
                    </dt>
                    <dd>
                      {formatDate(activeSite.start_date)} – {formatDate(activeSite.end_date)}
                    </dd>
                  </div>
                  <div className="plm-info-box">
                    <dt>
                      <IndianRupee size={12} /> Allocated Budget
                    </dt>
                    <dd>₹{formatNumber(activeSite.budget || 0)}</dd>
                  </div>
                </dl>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="plm-map-cta"
                >
                  <span>Open Exact Location in Google Maps</span>
                  <ExternalLink size={14} />
                </a>
              </article>
            ) : (
              <div className="plm-card plm-empty-inspector">
                <p className="plm-muted">
                  No site selected. Adjust your category or locality filter to view details.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
