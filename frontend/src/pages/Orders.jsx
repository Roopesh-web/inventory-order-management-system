import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { customersApi, ordersApi, productsApi } from '../api';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';

const emptyLineItem = { product_id: '', quantity: '1' };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);
  const [customerId, setCustomerId] = useState('');
  const [lineItems, setLineItems] = useState([{ ...emptyLineItem }]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersData, customersData, productsData] = await Promise.all([
        ordersApi.list(),
        customersApi.list(),
        productsApi.list(),
      ]);
      setOrders(ordersData.items);
      setCustomers(customersData.items);
      setProducts(productsData.items);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const estimatedTotal = useMemo(() => {
    return lineItems.reduce((sum, item) => {
      const product = products.find((p) => p.id === Number(item.product_id));
      const qty = parseInt(item.quantity, 10);
      if (!product || isNaN(qty) || qty <= 0) return sum;
      return sum + Number(product.price) * qty;
    }, 0);
  }, [lineItems, products]);

  const resetForm = () => {
    setCustomerId('');
    setLineItems([{ ...emptyLineItem }]);
    setErrors({});
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!customerId) nextErrors.customerId = 'Customer is required';

    const validItems = lineItems.filter((item) => item.product_id && item.quantity);
    if (validItems.length === 0) nextErrors.items = 'At least one order item is required';

    const productIds = validItems.map((item) => Number(item.product_id));
    if (new Set(productIds).size !== productIds.length) {
      nextErrors.items = 'Duplicate products are not allowed';
    }

    lineItems.forEach((item, index) => {
      if (!item.product_id) return;
      const qty = parseInt(item.quantity, 10);
      if (isNaN(qty) || qty <= 0) nextErrors[`quantity_${index}`] = 'Quantity must be greater than 0';
    });

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSubmitting(true);
    try {
      await ordersApi.create({
        customer_id: Number(customerId),
        items: lineItems
          .filter((item) => item.product_id)
          .map((item) => ({
            product_id: Number(item.product_id),
            quantity: parseInt(item.quantity, 10),
          })),
      });
      toast.success('Order created');
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this order? Stock will be restored.')) return;
    try {
      await ordersApi.delete(id);
      toast.success('Order deleted');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateLineItem = (index, field, value) => {
    setLineItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const addLineItem = () => setLineItems((prev) => [...prev, { ...emptyLineItem }]);

  const removeLineItem = (index) => {
    if (lineItems.length === 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Orders</h2>
          <p className="text-slate-500">Create and manage customer orders</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
        >
          Create Order
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders yet" description="Create an order to see it listed here." />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-slate-500">
                <th className="px-6 py-3 font-medium">Order #</th>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Total</th>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">#{order.id}</td>
                  <td className="px-6 py-4">
                    <div>{order.customer_name}</div>
                    <div className="text-xs text-slate-500">{order.customer_email}</div>
                  </td>
                  <td className="px-6 py-4 font-medium">${Number(order.total_amount).toFixed(2)}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(order.created_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button type="button" className="btn-secondary" onClick={() => setDetailOrder(order)}>
                        View
                      </button>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(order.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Create Order" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="customer">Customer</label>
            <select
              id="customer"
              className="input-field"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">Select customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.email})
                </option>
              ))}
            </select>
            {errors.customerId && <p className="error-text">{errors.customerId}</p>}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="label mb-0">Order Items</label>
              <button type="button" className="text-sm font-medium text-brand-600 hover:text-brand-700" onClick={addLineItem}>
                + Add item
              </button>
            </div>
            {errors.items && <p className="error-text">{errors.items}</p>}

            {lineItems.map((item, index) => (
              <div key={index} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <select
                    className="input-field"
                    value={item.product_id}
                    onChange={(e) => updateLineItem(index, 'product_id', e.target.value)}
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ${Number(p.price).toFixed(2)} (stock: {p.quantity})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full sm:w-24">
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                  />
                  {errors[`quantity_${index}`] && (
                    <p className="error-text">{errors[`quantity_${index}`]}</p>
                  )}
                </div>
                {lineItems.length > 1 && (
                  <button type="button" className="btn-secondary" onClick={() => removeLineItem(index)}>
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-600">Estimated total: </span>
            <span className="font-semibold text-slate-900">${estimatedTotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!detailOrder} title={`Order #${detailOrder?.id}`} onClose={() => setDetailOrder(null)}>
        {detailOrder && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-4 text-sm">
              <p><span className="text-slate-500">Customer:</span> {detailOrder.customer_name}</p>
              <p><span className="text-slate-500">Email:</span> {detailOrder.customer_email}</p>
              <p><span className="text-slate-500">Date:</span> {new Date(detailOrder.created_at).toLocaleString()}</p>
              <p className="mt-2 font-semibold">Total: ${Number(detailOrder.total_amount).toFixed(2)}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">SKU</th>
                    <th className="py-2 pr-4">Qty</th>
                    <th className="py-2 pr-4">Unit Price</th>
                    <th className="py-2">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {detailOrder.items.map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="py-2 pr-4">{item.product_name}</td>
                      <td className="py-2 pr-4">{item.product_sku}</td>
                      <td className="py-2 pr-4">{item.quantity}</td>
                      <td className="py-2 pr-4">${Number(item.unit_price).toFixed(2)}</td>
                      <td className="py-2">${Number(item.subtotal).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
