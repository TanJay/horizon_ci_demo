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

## Loyalty discount

Customers in the loyalty programme get an order-level discount on top of any
bulk discounts:

| Tier       | Discount |
|------------|----------|
| `standard` | none     |
| `silver`   | 2%       |
| `gold`     | 5%       |

The loyalty discount is calculated on the subtotal **after** bulk discounts
have been taken, and like every other discount it applies before tax. An
unknown tier is rejected rather than silently priced as `standard`.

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
bulk     = sum of line discounts
loyalty  = round_half_up((subtotal - bulk) x loyalty rate)
discount = bulk + loyalty
tax      = round_half_up((subtotal - discount) x tax rate)
total    = subtotal - discount + tax
```
