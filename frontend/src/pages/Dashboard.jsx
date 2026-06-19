import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { dashboardApi } from '../api';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';

function StatCard({ label, value, accent }) {
  return (
    <div className="card">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .get()
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { stats, low_stock_products } = data;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-slate-500">Overview of your inventory and orders</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Products" value={stats.total_products} accent="text-brand-600" />
        <StatCard label="Total Customers" value={stats.total_customers} accent="text-emerald-600" />
        <StatCard label="Total Orders" value={stats.total_orders} accent="text-violet-600" />
        <StatCard label="Low Stock Items" value={stats.low_stock_count} accent="text-amber-600" />
      </div>

      <div className="card">
        <h3 className="mb-4 text-lg font-semibold text-slate-900">Low Stock Products</h3>
        {low_stock_products.length === 0 ? (
          <EmptyState title="All stocked up" description="No products are currently below the low stock threshold." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">SKU</th>
                  <th className="py-2 pr-4 font-medium">Quantity</th>
                  <th className="py-2 font-medium">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {low_stock_products.map((product) => (
                  <tr key={product.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{product.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{product.sku}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        {product.quantity}
                      </span>
                    </td>
                    <td className="py-3">${Number(product.price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
