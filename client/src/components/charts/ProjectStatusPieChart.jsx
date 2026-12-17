import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import './ChartsEnhanced.css';
import { CATEGORY_PALETTE } from './CategoryBarChart.jsx';

const STATUS_META = {
  active: {
    ...CATEGORY_PALETTE[4],
  },
  completed: {
    ...CATEGORY_PALETTE[0],
  },
  planned: {
    ...CATEGORY_PALETTE[3],
  },
  delayed: {
    ...CATEGORY_PALETTE[1],
  },
  onhold: {
    ...CATEGORY_PALETTE[2],
  },
};

function getMeta(status = '') {
  const key = String(status).toLowerCase().replace(/[^a-z]/g, '');
  if (key.includes('active') || key.includes('ongoing')) return STATUS_META.active;
  if (key.includes('complete')) return STATUS_META.completed;
  if (key.includes('plan')) return STATUS_META.planned;
  if (key.includes('delay')) return STATUS_META.delayed;
  if (key.includes('hold')) return STATUS_META.onhold;
  return STATUS_META.planned;
}

/* Pie percentages — number style untouched */
function renderInsidePercentLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
  payload,
}) {
  const pct =
    payload?.percent != null
      ? Number(payload.percent)
      : Math.round((Number(percent) || 0) * 100);

  if (!pct || pct <= 0) return null;

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.58;

  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#ffffff"
      textAnchor="middle"
      dominantBaseline="central"
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontWeight: 800,
        fontSize: 12.5,
        pointerEvents: 'none',
      }}
    >
      {pct}%
    </text>
  );
}

export default function ProjectStatusPieChart({ data = [], height = 265 }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [infoSide, setInfoSide] = useState('left');
  const [canHover, setCanHover] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mobileMq = window.matchMedia('(max-width: 640px)');

    const update = () => {
      setCanHover(hoverMq.matches);
      setIsMobile(mobileMq.matches);
    };

    update();
    hoverMq.addEventListener?.('change', update);
    mobileMq.addEventListener?.('change', update);

    return () => {
      hoverMq.removeEventListener?.('change', update);
      mobileMq.removeEventListener?.('change', update);
    };
  }, []);

  const normalized = useMemo(() => {
    const rows = (Array.isArray(data) ? data : []).map((d) => ({
      ...d,
      status: d.status || 'Unknown',
      count: Number(d.count || 0),
      color: getMeta(d.status),
    }));

    const total = rows.reduce((sum, r) => sum + r.count, 0);

    return rows.map((r) => ({
      ...r,
      percent: total > 0 ? Math.round((r.count / total) * 100) : 0,
    }));
  }, [data]);

  const total = useMemo(
    () => normalized.reduce((sum, r) => sum + r.count, 0),
    [normalized]
  );

  const pieData = useMemo(
    () => normalized.filter((r) => r.count > 0),
    [normalized]
  );

  const activeItem =
    activeIndex != null &&
    typeof activeIndex === 'number' &&
    activeIndex >= 0 &&
    activeIndex < pieData.length
      ? pieData[activeIndex]
      : null;

  if (!normalized.length || total === 0) {
    return (
      <div className="ch-empty">
        <strong>No status data yet</strong>
        <p>Create projects to see the status distribution.</p>
      </div>
    );
  }

  const selectIndex = (idx) => {
    if (typeof idx !== 'number' || Number.isNaN(idx)) return;
    if (idx < 0 || idx >= pieData.length) return;

    setActiveIndex((prev) => {
      if (prev === idx) return null;
      setInfoSide(idx % 2 === 0 ? 'left' : 'right');
      return idx;
    });
  };

  const handlePieClick = (entry, index) => {
    let idx = typeof index === 'number' ? index : -1;

    if (idx < 0 && entry && typeof entry === 'object') {
      const key = entry.status || entry.payload?.status || entry.name;
      if (key) {
        idx = pieData.findIndex((p) => p.status === key);
      }
    }

    if (idx >= 0) {
      selectIndex(idx);
    }
  };

  return (
    <div className="ch-wrap">
      <div className="ch-pie-legend">
        {normalized.map((item) => {
          const c = item.color;
          const pieIdx = pieData.findIndex((p) => p.status === item.status);
          const isActive = activeIndex === pieIdx && pieIdx !== -1;

          return (
            <button
              key={item.status}
              type="button"
              className={`ch-pill ${isActive ? 'is-active' : ''}`}
              title={`${item.status}: ${item.count} of ${total} projects`}
              style={{
                background: c.pillBg,
                borderColor: isActive ? c.solid : c.pillBorder,
                opacity: item.count === 0 ? 0.55 : 1,
              }}
              onMouseEnter={() => {
                if (canHover && pieIdx !== -1) setActiveIndex(pieIdx);
              }}
              onMouseLeave={() => {
                if (canHover) setActiveIndex(null);
              }}
              onClick={() => {
                if (pieIdx !== -1) selectIndex(pieIdx);
              }}
            >
              <span className="ch-pill__dot" style={{ background: c.solid }} />
              <span className="ch-pill__name" style={{ color: c.pillText }}>
                {item.status}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="ch-pie-stage"
        style={{ height: `${isMobile ? 245 : height}px` }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy={isMobile ? '57%' : '50%'}
              innerRadius={isMobile ? '42%' : '50%'}
              outerRadius={isMobile ? '72%' : '82%'}
              paddingAngle={2}
              cornerRadius={6}
              animationDuration={650}
              labelLine={false}
              label={renderInsidePercentLabel}
              onMouseEnter={(_, idx) => {
                if (canHover && typeof idx === 'number') {
                  setActiveIndex(idx);
                }
              }}
              onMouseLeave={() => {
                if (canHover) setActiveIndex(null);
              }}
              onClick={handlePieClick}
            >
              {pieData.map((item, idx) => (
                <Cell
                  key={item.status}
                  fill={item.color.solid}
                  opacity={activeIndex === null || activeIndex === idx ? 1 : 0.3}
                  stroke="#ffffff"
                  strokeWidth={2}
                  style={{
                    transition: 'opacity .2s ease',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="ch-pie-center">
          <div className="ch-pie-center__num">{total}</div>
          <div className="ch-pie-center__label">TOTAL</div>
        </div>

        {activeItem && (
          <div
            className={`ch-pie-info ch-pie-info--${
              isMobile ? 'mobile' : infoSide
            }`}
            style={{ borderColor: activeItem.color?.solid || '#fde047' }}
          >
            <div className="ch-pie-info__title">{activeItem.status}</div>
            <div className="ch-pie-info__count">
              {activeItem.count} {activeItem.count === 1 ? 'Project' : 'Projects'}
            </div>
            <div className="ch-pie-info__pct">
              {activeItem.percent}% of total
            </div>
          </div>
        )}
      </div>
    </div>
  );
}