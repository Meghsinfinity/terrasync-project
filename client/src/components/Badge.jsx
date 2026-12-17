export default function Badge({
  tone = 'neutral',
  dot = true,
  icon: Icon,
  children,
}) {
  return (
    <span className={`badge badge--${tone} ${dot ? '' : 'badge--plain'}`}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}