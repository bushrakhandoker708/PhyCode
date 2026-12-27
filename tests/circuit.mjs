import assert from "node:assert/strict";
import { CIRCUIT, LAMP, measure, total } from "../src/labs/circuit.ts";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
near(total(CIRCUIT.one), 10); near(total(CIRCUIT.row), 20); near(total(CIRCUIT.side), 5);
near(total({ row: [10, { side: [20, { row: [5, 15] }] }] }), 20);
for (const way of ["one", "row", "side"]) for (let cells = 1; cells <= 6; cells++) {
  const m = measure(way, cells), n = way === "one" ? 1 : 2;
  near(m.volts / m.amps, m.ohms);
  // What the battery gives is what the lamps turn into heat and light.
  near(m.volts * m.amps, n * m.lampWatts);
  // Kirchhoff: the voltages in a row add up, and the currents side by side do.
  near(way === "row" ? 2 * m.lampVolts : m.lampVolts, m.volts);
  near(way === "side" ? 2 * m.each : m.each, m.amps);
}
near(measure("one", 4).amps, 0.6); near(measure("row", 4).amps, 0.3); near(measure("side", 4).amps, 1.2);
assert.equal(LAMP, 10);
console.log("circuit: 18 settings keep Ohm's law, Kirchhoff's laws and the energy");
