/** Éléments de la maquette ESF v8 absents des composants communs. Styles : src/theme/esf.css. */
import { Inbox, TriangleAlert, type LucideIcon } from "lucide-react";
import { useId, type ComponentProps, type ReactNode, type SelectHTMLAttributes } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Field as FieldCommun } from "./Field";

export type Ton = "blue" | "green" | "gold" | "red";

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
    <Alert tone="danger">
      <span className="alert-line">
        <TriangleAlert size={18} aria-hidden="true" />
        <span>{message}</span>
        {retry && (
          <Button variant="secondary" onClick={retry}>
            Réessayer
          </Button>
        )}
      </span>
    </Alert>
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

/**
 * `Field` commun, qui accepte aussi l'ancienne écriture `<Field label="…"><input /></Field>` :
 * des écrans d'autres parties l'utilisent, et le composant commun planterait avec un enfant.
 */
export function Field({ children, ...props }: ComponentProps<typeof FieldCommun>) {
  if (!children) return <FieldCommun {...props} />;
  return (
    <label className="ui-field">
      <span>{props.label}</span>
      {children}
      {props.hint && <small>{props.hint}</small>}
    </label>
  );
}

/** Liste déroulante, sur le modèle de `Field` qui ne gère que les `<input>`. */
export function FieldSelect({ label, id, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const auto = useId();
  return (
    <div className="ui-field">
      <label htmlFor={id ?? auto}>{label}</label>
      <select id={id ?? auto} {...props}>
        {children}
      </select>
    </div>
  );
}
