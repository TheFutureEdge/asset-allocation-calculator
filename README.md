# Asset allocation calculator

See how far your portfolio has moved from your targets. Compare using a new contribution alone with buying and selling to reach your chosen mix.

[Use the calculator on iPulse AI](https://ipulseai.com/tools/asset-allocation-calculator) or [download the offline version](https://github.com/TheFutureEdge/asset-allocation-calculator/releases/latest/download/demo.html).
Save `demo.html` and open it in a browser. The example, model, chart and table run locally. No account, data feed, tracking or server is required. Keep exports private.

## Compare two scenarios

Select **Pin these results** and edit your assumptions. Change the deposit or target weights to compare how much you would have to sell.
The comparison stays in memory until you clear it or leave the calculator.
The download still describes the current plan. The module also exports
`scenarioChanges(current, pinned)` for comparing two calculation results.
It returns the value, the previous figure and the signed change. A missing
checkpoint has no numeric change. Dollar amounts use dollars even when
the underlying model represents a value in cents.

## Can new contributions do all the rebalancing?

With $70,000 in stocks and $30,000 in bonds, a 60% stock target would mean reducing stocks by $10,000. Add $10,000 in cash and the new stock target becomes $66,000. Putting the full deposit into bonds leaves stocks at 63.64%. Reaching 60% would still require moving $4,000.

Multiply the balance after the deposit by each target weight. The exact change is the target value less the current value. The deposit-only calculation splits new money across shortfalls in proportion to their size. It never reduces a holding. Remaining drift is the difference from the target in percentage points.

Choose your own weights. The example is illustrative. Enter amounts in one currency and set unused rows to zero. Figures allow fractional units and exclude trading costs, taxes and changes in price. Rounding distributes spare cents to the largest fractional remainders.

See the [Investor.gov glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary/rebalancing) for background. This model provides educational scenarios. It does not select investments, estimate their suitability or place orders.

## Use the module

Download the [release archive](https://github.com/TheFutureEdge/asset-allocation-calculator/releases/latest) or clone this repository. Import the local ES module in Node or a modern browser. It includes TypeScript declarations and has no dependencies.

```js
import { calculate } from './index.js'

const result = calculate({ balances: [70000, 30000], weights: [60, 40], contribution: 10000 })
console.table(result.rows)
```

Use matching arrays for 2 to 100 assets, up to 1 billion per balance or deposit. Use no more than two decimal places and weights totaling 100. A negative trade means a sale. The two scenarios are alternatives. The maximum drift compares your deposit-only weights with the targets. The allocation uses integer cents and exact integer products. Tied remainders follow input order.

The module returns numeric results in the input currency. The demo labels amounts in USD. Invalid numeric input raises a `RangeError`. Keep full precision for subsequent calculations. Only display values are formatted.

## Embed and test

Load `widget.css`, then insert the fixed template returned by `renderCalculator()` from `widget.js` inside an empty container. Call `mountCalculator(container)` after the document loads. Call the returned cleanup function before removing it. The widget reads numeric input locally. The exported CSV is a snapshot of the calculated schedule.

Run `npm run build` after editing the model, widget, styles or template. Run `npm test` on Node 24 to verify the calculations and check that the offline build is reproducible. Use `npm pack` to create a local package. No registry publishing step is required.

Contributions are welcome with a reproducible example and a test. See [security guidance](SECURITY.md) before reporting a problem.

MIT licensed by Future Edge Group FZE.
