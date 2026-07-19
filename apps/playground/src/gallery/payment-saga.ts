import type { ArchitectureSpec } from 'archwalk';

/** An order saga: each service commits locally and publishes; failures run compensating steps. */
export const paymentSaga: ArchitectureSpec = {
  id: 'payment-saga',
  title: 'Checkout as a saga',
  caption: 'No distributed transaction: each step commits on its own, and a failure is undone by compensating steps.',
  groups: [{ id: 'services', label: 'Services, one database each' }],
  nodes: [
    { id: 'shop', label: 'Storefront', kind: 'client', tier: 0, lane: 0, description: 'Places the order and polls its status.' },
    { id: 'orders', label: 'Order service', kind: 'service', tier: 1, lane: 0, description: 'Owns the order and runs the saga.' },
    { id: 'bus', label: 'Event bus', kind: 'queue', tier: 2, lane: 0, description: 'Commands and events between services.' },
    { id: 'inventory', label: 'Inventory', kind: 'service', tier: 3, lane: 0, group: 'services', description: 'Reserves and releases stock.' },
    { id: 'payments', label: 'Payments', kind: 'service', tier: 3, lane: 1, group: 'services', description: 'Charges and refunds through the provider.' },
    { id: 'shipping', label: 'Shipping', kind: 'service', tier: 3, lane: 2, group: 'services', description: 'Books a courier.' },
    { id: 'psp', label: 'Card provider', kind: 'external', tier: 4, lane: 1, description: 'Authorises and captures payments.' },
  ],
  edges: [
    { id: 'place', from: 'shop', to: 'orders', label: 'place order', protocol: 'HTTPS' },
    { id: 'publish', from: 'orders', to: 'bus', label: 'commands, via outbox', sync: false },
    { id: 'inv', from: 'bus', to: 'inventory', label: 'reserve / release', sync: false },
    { id: 'pay', from: 'bus', to: 'payments', label: 'charge / refund', sync: false },
    { id: 'ship', from: 'bus', to: 'shipping', label: 'book courier', sync: false },
    { id: 'card', from: 'payments', to: 'psp', label: 'authorise', protocol: 'HTTPS' },
  ],
  flows: [
    {
      id: 'happy',
      title: 'Order succeeds',
      steps: [
        { id: 'place', title: 'Place', text: 'The order is stored as PENDING and a reserve command goes to the outbox in the same transaction.', nodes: ['shop', 'orders', 'bus'], edges: ['place', 'publish'] },
        { id: 'reserve', title: 'Reserve', text: 'Inventory reserves the items and publishes StockReserved.', nodes: ['bus', 'inventory'], edges: ['inv'] },
        { id: 'charge', title: 'Charge', text: 'Payments authorises the card and publishes PaymentTaken.', nodes: ['bus', 'payments', 'psp'], edges: ['pay', 'card'] },
        { id: 'ship', title: 'Ship', text: 'Shipping books a courier; the order becomes CONFIRMED.', nodes: ['bus', 'shipping', 'orders'], edges: ['ship'] },
      ],
    },
    {
      id: 'compensate',
      title: 'Card declined',
      steps: [
        { id: 'decline', title: 'Decline', text: 'The provider declines; Payments publishes PaymentFailed.', nodes: ['payments', 'psp', 'bus'], edges: ['card', 'pay'] },
        { id: 'release', title: 'Compensate', text: 'The saga sends ReleaseStock, and the order ends as CANCELLED.', nodes: ['orders', 'bus', 'inventory'], edges: ['publish', 'inv'] },
      ],
    },
  ],
};
