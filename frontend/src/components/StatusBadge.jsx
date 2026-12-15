import { STATUS_STYLES, PAYMENT_STYLES } from '../utils/format';
import { labelStatus } from '../utils/statusLabel';

export function StatusBadge({ status, order }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Diambil;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {labelStatus(status, order)}
    </span>
  );
}

export function PaymentBadge({ status }) {
  const style = PAYMENT_STYLES[status] || 'bg-sky text-deep border-line';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
}