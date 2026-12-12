import test from "node:test";
import assert from "node:assert/strict";
import {
  blockOf,
  buildTable,
  categories,
  cellSpots,
  elements,
  isRadioactive,
} from "../../src/data/elements.js";

function bySymbol(symbol) {
  return elements.find((element) => element.symbol === symbol);
}

test("the shipped table is the 118 elements, each in one spot", () => {
  assert.equal(elements.length, 118);
  const numbers = elements.map((element) => element.z).sort((a, b) => a - b);
  assert.deepEqual(
    numbers,
    Array.from({ length: 118 }, (_, index) => index + 1),
  );

  const symbols = new Set(elements.map((element) => element.symbol));
  assert.equal(symbols.size, 118);

  for (const element of elements) {
    assert.ok(categories[element.category], element.symbol);
    assert.ok(element.name, element.symbol);
    assert.ok(element.mass, element.symbol);
  }

  const table = buildTable();
  assert.equal(table.grid.size, 90);
  assert.equal(table.unplaced.length, 0);
  assert.equal(table.periods.at(-1), 7);
  assert.equal(table.groups.length, 18);
  assert.equal(table.grid.get("1:1").symbol, "H");
  assert.equal(table.grid.get("1:18").symbol, "He");
  assert.equal(table.grid.get("2:13").symbol, "B");
  assert.equal(table.grid.get("4:18").symbol, "Kr");
  assert.equal(table.grid.get("6:3").symbol, "La");
  assert.equal(table.grid.get("6:4").symbol, "Hf");
  assert.equal(table.grid.get("7:3").symbol, "Ac");
  assert.equal(table.grid.get("7:18").symbol, "Og");
  assert.equal(table.marks.get(57), "*");
  assert.equal(table.marks.get(89), "**");

  const lanthanides = table.rows.find((row) => row.id === "lanthanide");
  const actinides = table.rows.find((row) => row.id === "actinide");
  assert.equal(lanthanides.elements.length, 14);
  assert.equal(lanthanides.elements[0].symbol, "Ce");
  assert.equal(lanthanides.elements.at(-1).symbol, "Lu");
  assert.equal(actinides.elements[0].symbol, "Th");
  assert.equal(actinides.elements.at(-1).symbol, "Lr");
  assert.equal(
    [...table.grid.values()].some((element) => element.symbol === "Ce"),
    false,
  );

  const spots = cellSpots(table);
  const keys = spots.map((spot) => `${spot.row}:${spot.column}`);
  assert.equal(new Set(keys).size, spots.length);
  const hydrogen = spots.find((spot) => spot.element.symbol === "H");
  const cerium = spots.find((spot) => spot.element.symbol === "Ce");
  assert.deepEqual([hydrogen.row, hydrogen.column], [2, 2]);
  assert.equal(cerium.row, 10);
  assert.equal(cerium.column, 4);
});

test("blocks and radioactivity follow the usual rules", () => {
  assert.equal(blockOf(bySymbol("H")), "s");
  assert.equal(blockOf(bySymbol("He")), "s");
  assert.equal(blockOf(bySymbol("Fe")), "d");
  assert.equal(blockOf(bySymbol("Ce")), "f");
  assert.equal(blockOf(bySymbol("Og")), "p");
  assert.equal(isRadioactive(bySymbol("Fe")), false);
  assert.equal(isRadioactive(bySymbol("Tc")), true);
  assert.equal(isRadioactive(bySymbol("Pm")), true);
  assert.equal(isRadioactive(bySymbol("Bi")), true);
  assert.equal(isRadioactive(bySymbol("U")), true);
  assert.equal(bySymbol("Br").state, "liquid");
  assert.equal(bySymbol("Hg").state, "liquid");
  assert.equal(bySymbol("Cl").state, "gas");
  assert.equal(bySymbol("Og").predicted, true);
  assert.equal(bySymbol("Fe").predicted, undefined);
});

test("period and group extend the grid, a new series grows a row", () => {
  const ununennium = {
    z: 119,
    symbol: "Uue",
    name: "Ununennium",
    mass: "[315]",
    category: "alkali",
    period: 8,
    group: 1,
    state: "unknown",
  };
  const unbiunium = {
    z: 121,
    symbol: "Ubu",
    name: "Unbiunium",
    mass: "[320]",
    category: "unknown",
    series: "superactinide",
    state: "unknown",
  };
  const forgotten = {
    z: 130,
    symbol: "X",
    name: "Forgot",
    mass: "[330]",
    category: "unknown",
  };

  const table = buildTable([...elements, ununennium, unbiunium, forgotten]);
  assert.equal(table.periods.at(-1), 8);
  assert.equal(table.grid.get("8:1").symbol, "Uue");
  const row = table.rows.find((item) => item.id === "superactinide");
  assert.equal(row.elements[0].symbol, "Ubu");
  assert.equal(row.label, "superactinide");
  assert.equal(table.rows.at(-1).id, "superactinide");
  assert.deepEqual(
    table.unplaced.map((element) => element.symbol),
    ["X"],
  );

  const spot = cellSpots(table).find((item) => item.element.symbol === "Uue");
  assert.deepEqual([spot.row, spot.column], [9, 2]);
});

test("a second element on the same square is set aside", () => {
  const clash = {
    z: 201,
    symbol: "Zz",
    name: "Clash",
    mass: "1",
    category: "unknown",
    period: 1,
    group: 1,
  };
  const table = buildTable([...elements, clash]);
  assert.equal(table.grid.get("1:1").symbol, "H");
  assert.equal(table.unplaced[0].symbol, "Zz");
});
