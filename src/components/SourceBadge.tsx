import type { SourceKind } from '../../shared/distribution';

export function SourceBadge({ source, label }: { source: SourceKind; label: string }) {
  return (
    <span className={`source-badge source-badge--${source}`}>
      <span className="source-badge__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
