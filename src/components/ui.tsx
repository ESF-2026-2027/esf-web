/** Composants de la maquette ESF v8 utiles à « Mon argent ». Styles : src/theme/esf.css. */
import { Inbox, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Ton = "blue" | "green" | "gold" | "red";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "text" }) {
  return <button type="button" className={`btn btn-${variant} ${className}`} {...props} />;
}

export function Tag({ children, tone = "blue", icon: Icone }: { children: ReactNode; tone?: Ton; icon?: LucideIcon }) {
  return (
    <span className={`tag tone-${tone}`}>
      {Icone && <Icone size={13} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Heading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={28} aria-hidden="true" />
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Loading({ text = "Chargement…" }: { text?: string }) {
  return (
    <div className="empty" role="status">
      <p>{text}</p>
    </div>
  );
}

export function ErrorNote({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="error" role="alert">
      <TriangleAlert size={18} aria-hidden="true" />
      <span>{message}</span>
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}

export function Bar({ value, label, color = "blue" }: { value: number; label: string; color?: "blue" | "gold" | "red" }) {
  const largeur = Math.min(100, Math.max(0, value));
  return (
    <div
      className="bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={largeur}
      aria-valuetext={`${value} %`}
    >
      <span className={`fill-${color}`} style={{ width: `${largeur}%` }} />
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
