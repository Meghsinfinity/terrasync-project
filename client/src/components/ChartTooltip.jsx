export default function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        background: 'linear-gradient(145deg, rgba(4, 28, 42, 0.96) 0%, rgba(7, 59, 76, 0.96) 100%)',
        color: '#f0f9ff',
        padding: '10px 14px',
        borderRadius: 12,
        fontSize: 12.5,
        boxShadow: '0 14px 30px -8px rgba(4, 28, 42, 0.55)',
        border: '1px solid rgba(253, 224, 71, 0.4)',
        minWidth: 145,
        backdropFilter: 'blur(8px)',
      }}
    >
      {label && (
        <div
          style={{
            fontFamily: "var(--font-heading)",
            fontWeight: 700,
            fontSize: 12,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: '#fde047',
            marginBottom: 6,
            paddingBottom: 5,
            borderBottom: '1px solid rgba(125, 211, 252, 0.2)',
          }}
        >
          {label}
        </div>
      )}
      {payload.map((p, idx) => {
        const swatch = p.payload?.fill || p.color || '#38bdf8';
        return (
          <div
            key={`${p.dataKey ?? p.name}-${idx}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginTop: idx > 0 ? 4 : 0,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#e0f2fe', fontWeight: 500 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: swatch,
                  boxShadow: '0 0 0 2px rgba(255,255,255,0.2)',
                  flexShrink: 0,
                }}
              />
              {p.name}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                color: '#ffffff',
              }}
            >
              {p.value}
              {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}
