type Props = { label: string; spent: number; limit: number };

const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

export function BudgetBar({ label, spent, limit }: Props) {
  const percent = limit > 0 ? Math.floor((spent * 100) / limit) : 0;
  const state = limit > 0 && spent >= limit ? 'danger' : limit > 0 && spent * 100 >= limit * 80 ? 'warning' : 'ok';
  const message = { ok: '', warning: ' · À surveiller', danger: spent > limit ? ' · Dépassé' : ' · Épuisé' }[state];
  return (
    <div className={`ui-budget ui-budget--${state}`}>
      <div className="ui-budget__line">
        <strong>{label}</strong>
        <span>{fcfa(spent)} sur {fcfa(limit)}</span>
      </div>
      <div className="ui-budget__track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)}>
        <div className="ui-budget__fill" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      <small>{percent} %{message}</small>
    </div>
  );
}
