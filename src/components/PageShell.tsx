import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isTossApp } from '../services/env';

export function PageShell({
  title,
  children,
  backTo,
}: {
  title?: string;
  children: ReactNode;
  backTo?: string;
}) {
  const navigate = useNavigate();
  const showInAppBack = Boolean(backTo) && !isTossApp();
  return (
    <main className="page">
      {title ? (
        <header className="page__header">
          {showInAppBack ? (
            <button type="button" className="icon-button" onClick={() => navigate(backTo!)} aria-label="뒤로">
              ‹
            </button>
          ) : null}
          <h1>{title}</h1>
        </header>
      ) : null}
      {children}
    </main>
  );
}
