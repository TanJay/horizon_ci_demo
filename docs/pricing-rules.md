# Pricing rules

These are the commercial rules agreed with Finance for storefront orders. The
implementation in `src/pricing.js` must follow them exactly; if the code and
this document disagree, this document wins and the code is a bug.

## Units

- All amounts are stored and computed as integer cents.
- Rates are expressed in basis points (100 bps = 1%).

## Line totals

A line's gross amount is `unit price x quantity`.

## Bulk discounts

Bulk discounts are applied per line, based on the quantity of that one item:

| Quantity of one item | Discount on that line |
|----------------------|-----------------------|
| 1 to 9 units         | none                  |
| 10 or more units     | 5%                    |
| 50 or more units     | 12%                   |

The thresholds are inclusive: an order of exactly 10 units gets 5% off and an
order of exactly 50 units gets 12% off. Only the highest applicable tier
applies; tiers do not stack.

## Tax

- Sales tax is charged on the discounted subtotal, i.e. **discounts apply
  before tax**.
- The default tax rate is 8.25% (825 bps). Callers may pass another rate.

## Rounding

Every derived amount (each line discount and the tax) is rounded **half up**
to the nearest cent at the point it is calculated. For example a 5% discount
on $199.90 is $9.995, which rounds to $10.00.

## Order total

```
subtotal = sum of line gross amounts
discount = sum of line discounts
tax      = round_half_up((subtotal - discount) x tax rate)
total    = subtotal - discount + tax
```
