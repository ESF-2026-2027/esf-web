import type { HTMLAttributes, ReactNode } from 'react';

type Props = HTMLAttributes<HTMLElement> & { heading?: ReactNode };

export function Card({ heading, children, className = '', ...props }: Props) {
  return (
    <section className={`ui-card ${className}`} {...props}>
      {heading && <h2>{heading}</h2>}
      {children}
    </section>
  );
}
