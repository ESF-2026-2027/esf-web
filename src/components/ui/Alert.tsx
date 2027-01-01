import type { ReactNode } from 'react';

type Props = { tone?: 'info' | 'success' | 'warning' | 'danger'; title?: string; children: ReactNode };

export function Alert({ tone = 'info', title, children }: Props) {
  return (
    <div className={`ui-alert ui-alert--${tone}`} role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}>
      {title && <strong>{title} </strong>}
      {children}
    </div>
  );
}
