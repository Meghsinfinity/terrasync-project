import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
} from 'recharts';
import './ChartsEnhanced.css';

export const CATEGORY_PALETTE = [
  {
    solid: '#10b981',
    grad: ['#10b981', '#10b981'],
    pillBg: '#d1fae5',
    pillBorder: '#a7f3d0',
    pillText: '#065f46',
  },
  {
    solid: '#f43f5e',
    grad: ['#f43f5e', '#f43f5e'],
    pillBg: '#ffe4e6',
    pillBorder: '#fecdd3',
    pillText: '#9f1239',
  },
  {
    solid: '#3b82f6',
    grad: ['#3b82f6', '#3b82f6'],
    pillBg: '#dbeafe',
    pillBorder: '#bfdbfe',
    pillText: '#1e40af',
  },
  {
    solid: '#8b5cf6',
    grad: ['#8b5cf6', '#8b5cf6'],
    pillBg: '#ede9fe',
    pillBorder: '#ddd6fe',
    pillText: '#5b21b6',
  },
  {
    solid: '#f59e0b',
    grad: ['#f59e0b', '#f59e0b'],
    pillBg: '#fef3c7',
    pillBorder: '#fde68a',
    pillText: '#92400e',
  },
  {
    solid: '#84cc16',
    grad: ['#84cc16', '#84cc16'],
    pillBg: '#ecfccb',
    pillBorder: '#d9f99d',
    pillText: '#3f6212',
  },
  {
    solid: '#06b6d4',
    grad: ['#06b6d4', '#06b6d4'],
    pillBg: '#cffafe',
    pillBorder: '#a5f3fc',
    pillText: '#155e75',
  },
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const accent = item.color?.solid || '#10b981';
  const hasProgress =
    item.average_progress != null &&
    !Number.isNaN(Number(item.average_progress));

  return (
    <div
      style={{
        background: '#0f172a',
        color: '#f8fafc',
        padding: '10px 13px',
        borderRadius: 10,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSize: 12.5,
        boxShadow: '0 10px 24px -8px rgba(15,23,42,0.45)',
        border: `1.5px solid ${accent}`,
        minWidth: 150,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 700,
          marginBottom: 6,
          paddingBottom: 5,
          borderBottom: '1px solid rgba(255,255,255,0.15)',
          color: '#fde047',
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            background: accent,
            flexShrink: 0,
          }}
        />
        <span>{item.category}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginTop: 4 }}>
        <span style={{ color: '#cbd5e1' }}>Projects</span>
        <strong>{item.count}</strong>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginTop: 4 }}>
        <span style={{ color: '#cbd5e1' }}>Share</span>
        <strong>{item.percent}%</strong>
      </div>

      {hasProgress && (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginTop: 4 }}>
          <span style={{ color: '#cbd5e1' }}>Avg progress</span>
          <strong>{Number(item.average_progress).toFixed(1)}%</strong>
        </div>
      )}
    </div>
  );
}

/* X-axis category names -> Outfit font, wrapped cleanly for laptop & mobile */
function DesktopXAxisTick({ x, y, payload }) {
  const raw = String(payload?.value ?? '');
  const words = raw.split(' ');
  const lines = [];
  let current = '';

  words.forEach((word) => {
    if ((current + ' ' + word).trim().length > 10) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  });
  if (current) lines.push(current);

  return (
    <g transform={`translate(${x},${y})`}>
      {lines.slice(0, 2).map((line, i) => (
        <text
          key={i}
          x={0}
          y={16 + i * 14}
          textAnchor="middle"
          className="ch-axis-tick"
          fill="#475569"
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 600,
            fontSize: 12,
            letterSpacing: '0.015em',
          }}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

/* Y-axis NUMBERS — keep existing number style untouched */
function NumericYAxisTick({ x, y, payload }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-10}
        y={4}
        textAnchor="end"
        className="ch-axis-tick"
        fill="#475569"
        style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontWeight: 600,
          fontSize: 12,
        }}
      >
        {payload?.value}
      </text>
    </g>
  );
}

/* Mobile horizontal category labels -> Outfit font, fit neatly on phone */
function MobileCategoryTick({ x, y, payload }) {
  const raw = String(payload?.value ?? '');
  const words = raw.split(' ');
  const lines = [];
  let current = '';

  words.forEach((word) => {
    if ((current + ' ' + word).trim().length > 11) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  });
  if (current) lines.push(current);

  return (
    <g transform={`translate(${x},${y})`}>
      {lines.slice(0, 2).map((line, i) => (
        <text
          key={i}
          x={-8}
          y={lines.length === 1 ? 4 : i === 0 ? -2 : 11}
          textAnchor="end"
          className="ch-axis-tick"
          fill="#475569"
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: '0.01em',
          }}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

export default function CategoryBarChart({
  data = [],
  xKey = 'category',
  dataKey = 'project_count',
  name = 'Projects',
  height = 265,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const normalized = useMemo(() => {
    const rows = (Array.isArray(data) ? data : []).map((d, idx) => ({
      ...d,
      category: d[xKey] || 'Other',
      count: Number(d[dataKey] || 0),
      average_progress:
        d.average_progress != null ? Number(d.average_progress) : null,
      color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
    }));

    const total = rows.reduce((sum, r) => sum + r.count, 0);

    return rows.map((r) => ({
      ...r,
      percent: total > 0 ? Math.round((r.count / total) * 100) : 0,
    }));
  }, [data, xKey, dataKey]);

  const total = useMemo(
    () => normalized.reduce((sum, r) => sum + r.count, 0),
    [normalized]
  );

  if (!normalized.length || total === 0) {
    return (
      <div className="ch-empty">
        <strong>No category data yet</strong>
        <p>Create projects to see the category breakdown.</p>
      </div>
    );
  }

  return (
    <div className="ch-wrap">
      <div className="ch-legend-grid">
        {normalized.map((item, idx) => {
          const c = item.color;
          const isActive = activeIndex === idx;

          return (
            <button
              key={item.category}
              type="button"
              className={`ch-pill ${isActive ? 'is-active' : ''}`}
              style={{
                background: c.pillBg,
                borderColor: isActive ? c.solid : c.pillBorder,
                color: c.pillText,
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={() => setActiveIndex(isActive ? null : idx)}
            >
              <span className="ch-pill__dot" style={{ background: c.solid }} />
              <span className="ch-pill__name" style={{ color: c.pillText }}>
                {item.category}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ width: '100%', height: isMobile ? 260 : height }}>
        <ResponsiveContainer width="100%" height="100%">
          {isMobile ? (
            <BarChart
              data={normalized}
              layout="vertical"
              margin={{ top: 6, right: 52, left: 2, bottom: 6 }}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#e2e8f0"
              />
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="category"
                width={102}
                tick={<MobileCategoryTick />}
                axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                tickLine={false}
              />
              <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<CustomTooltip />} />
              <Bar
                dataKey="count"
                name={name}
                radius={[4, 8, 8, 4]}
                barSize={18}
                animationDuration={650}
                onMouseEnter={(_, idx) => setActiveIndex(idx)}
              >
                <LabelList
                  dataKey="percent"
                  position="right"
                  content={({ x, y, width, height: h, value }) => {
                    if (x == null || y == null || width == null || h == null) {
                      return null;
                    }
                    return (
                      <text
                        x={Number(x) + Number(width) + 8}
                        y={Number(y) + Number(h) / 2 + 4}
                        textAnchor="start"
                        style={{
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                          fontWeight: 700,
                          fontSize: 12.5,
                          fill: '#1e293b',
                        }}
                      >
                        {value}%
                      </text>
                    );
                  }}
                />
                {normalized.map((item, idx) => (
                  <Cell
                    key={item.category}
                    fill={item.color.solid}
                    opacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart
              data={normalized}
              margin={{ top: 30, right: 14, left: 4, bottom: 50 }}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="category"
                tick={<DesktopXAxisTick />}
                axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                tickLine={false}
                interval={0}
                height={54}
              />

              <YAxis
                allowDecimals={false}
                domain={[0, (dataMax) => Math.max(2, Math.ceil(dataMax) + 1)]}
                tickCount={4}
                axisLine={false}
                tickLine={false}
                tick={<NumericYAxisTick />}
                width={34}
              />

              <Tooltip
                cursor={{ fill: 'rgba(15,23,42,0.04)' }}
                content={<CustomTooltip />}
              />

              <Bar
                dataKey="count"
                name={name}
                radius={[8, 8, 0, 0]}
                maxBarSize={44}
                animationDuration={650}
                onMouseEnter={(_, idx) => setActiveIndex(idx)}
              >
                <LabelList
                  dataKey="percent"
                  position="top"
                  content={({ x, y, width, value }) => {
                    if (x == null || y == null || width == null) return null;
                    return (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) - 10}
                        textAnchor="middle"
                        style={{
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                          fontWeight: 800,
                          fontSize: 13.5,
                          fill: '#1e293b',
                        }}
                      >
                        {value}%
                      </text>
                    );
                  }}
                />

                {normalized.map((item, idx) => (
                  <Cell
                    key={item.category}
                    fill={item.color.solid}
                    opacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                    style={{ transition: 'opacity .2s ease', cursor: 'pointer' }}
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}