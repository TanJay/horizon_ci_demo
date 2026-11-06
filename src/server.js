'use strict';

const { createApp } = require('./http');
const { Inventory } = require('./inventory');
const { OrderService } = require('./orders');

const catalog = new Map([
  ['MUG-01', { name: 'Enamel mug', unitPriceCents: 1250 }],
  ['PEN-10', { name: 'Gel pen (10 pack)', unitPriceCents: 300 }],
  ['TEE-M', { name: 'Logo tee, medium', unitPriceCents: 2000 }],
]);

const inventory = new Inventory({ 'MUG-01': 250, 'PEN-10': 1000, 'TEE-M': 80 });
const service = new OrderService({ catalog, inventory });
const port = Number(process.env.PORT) || 3000;

createApp(service).listen(port, () => {
  console.log(`orders-api listening on :${port}`);
});
