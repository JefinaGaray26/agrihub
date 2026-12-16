import OrderList from '../../components/OrderList.jsx';

export default function AdminOrdersPage() {
  return <div className="stack-lg"><div><p className="eyebrow">Administrator</p><h1 className="h1">All orders</h1><p className="muted">Platform-wide order and COD payment monitoring.</p></div><OrderList role="admin" userId="admin" /></div>;
}
