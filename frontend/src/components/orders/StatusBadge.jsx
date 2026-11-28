import { ORDER_STATUS } from '../../utils/orderStatus';

export default function StatusBadge({ status }) {
  return <span className={`status-badge st-${status}`}>{ORDER_STATUS[status] || status}</span>;
}
