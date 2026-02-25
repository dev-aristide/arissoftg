import React, { forwardRef } from 'react';
import { Invoice, Client } from '../types';

interface Props {
  invoice: Invoice;
  client?: Client;
}

export const InvoicePDF = forwardRef<HTMLDivElement, Props>(({ invoice, client }, ref) => {
  return (
    <div ref={ref} className="p-12 bg-white text-slate-900 font-sans">
      <div className="flex justify-between items-start mb-12">
        <div>
          <h1 className="text-4xl font-bold text-indigo-600 mb-2">FACTURE</h1>
          <p className="text-slate-500 font-mono">N° INV-{invoice.id.toString().padStart(4, '0')}</p>
        </div>
        <div className="text-right">
          <h2 className="font-bold text-xl">DesignHub Agency</h2>
          <p className="text-slate-500">123 Rue du Design</p>
          <p className="text-slate-500">75000 Paris, France</p>
          <p className="text-slate-500">contact@designhub.com</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-12 mb-12">
        <div>
          <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-3">Facturé à</h3>
          <p className="font-bold text-lg">{invoice.client_name}</p>
          {client && (
            <div className="text-slate-600 text-sm">
              <p>{client.company}</p>
              <p>{client.email}</p>
              <p>{client.phone}</p>
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="mb-4">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-1">Date d'émission</h3>
            <p className="font-medium">{new Date(invoice.created_at).toLocaleDateString()}</p>
          </div>
          <div>
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-1">Date d'échéance</h3>
            <p className="font-medium">{new Date(invoice.due_date).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <table className="w-full mb-12">
        <thead>
          <tr className="border-b-2 border-slate-100 text-left">
            <th className="py-4 font-bold text-slate-700">Description</th>
            <th className="py-4 font-bold text-slate-700 text-center">Qté</th>
            <th className="py-4 font-bold text-slate-700 text-right">Prix Unitaire</th>
            <th className="py-4 font-bold text-slate-700 text-right">Montant</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoice.items?.map((item, idx) => (
            <tr key={idx}>
              <td className="py-4">{item.description}</td>
              <td className="py-4 text-center">{item.quantity}</td>
              <td className="py-4 text-right">{item.unit_price.toLocaleString()} €</td>
              <td className="py-4 text-right font-medium">{item.amount.toLocaleString()} €</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end">
        <div className="w-64 space-y-3">
          <div className="flex justify-between text-slate-600">
            <span>Sous-total</span>
            <span>{(invoice.total_amount / (1 + (invoice.tax_rate / 100))).toLocaleString()} €</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>TVA ({invoice.tax_rate}%)</span>
            <span>{(invoice.total_amount - (invoice.total_amount / (1 + (invoice.tax_rate / 100)))).toLocaleString()} €</span>
          </div>
          <div className="flex justify-between text-xl font-bold pt-3 border-t border-slate-200">
            <span>Total</span>
            <span className="text-indigo-600">{invoice.total_amount.toLocaleString()} €</span>
          </div>
        </div>
      </div>

      <div className="mt-24 pt-12 border-t border-slate-100">
        <h4 className="font-bold text-slate-800 mb-2">Conditions de paiement</h4>
        <p className="text-sm text-slate-500">{invoice.payment_terms || 'Paiement à réception de facture.'}</p>
      </div>
    </div>
  );
});

InvoicePDF.displayName = 'InvoicePDF';
