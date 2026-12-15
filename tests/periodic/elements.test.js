import test from "node:test";
import assert from "node:assert/strict";
import {
  blockOf,
  buildTable,
  categories,
  cellSpots,
  elements,
  isRadioactive,
} from "../../src/periodic/elements.js";

function bySymbol(symbol) {
  return elements.find((element) => element.symbol === symbol);
}

test("the shipped table runs through element 200, each in one spot", () => {
  assert.equal(elements.length, 200);
  const numbers = elements.map((element) => element.z).sort((a, b) => a - b);
  assert.deepEqual(
    numbers,
    Array.from({ length: 200 }, (_, index) => index + 1),
  );

  const symbols = new Set(elements.map((element) => element.symbol));
  assert.equal(symbols.size, 200);

  for (const element of elements) {
    assert.ok(categories[element.category], element.symbol);
    assert.ok(element.name, element.symbol);
    assert.ok(element.mass, element.symbol);
  }

  const table = buildTable();
  assert.equal(table.grid.size, 110);
  assert.equal(table.unplaced.length, 0);
  assert.equal(table.periods.at(-1), 9);
  assert.equal(table.groups.length, 18);
  assert.equal(table.grid.get("1:1").symbol, "H");
  assert.equal(table.grid.get("1:18").symbol, "He");
  assert.equal(table.grid.get("2:13").symbol, "B");
  assert.equal(table.grid.get("4:18").symbol, "Kr");
  assert.equal(table.grid.get("6:3").symbol, "La");
  assert.equal(table.grid.get("6:4").symbol, "Hf");
  assert.equal(table.grid.get("7:3").symbol, "Ac");
  assert.equal(table.grid.get("7:18").symbol, "Og");
  assert.equal(table.grid.get("8:1").symbol, "Uue");
  assert.equal(table.grid.get("8:2").symbol, "Ubn");
  assert.equal(table.grid.get("8:3").symbol, "Upt");
  assert.equal(table.grid.get("8:12").symbol, "Uhb");
  assert.equal(table.grid.get("8:18").symbol, "Uho");
  assert.equal(table.grid.get("9:1").symbol, "Uhe");
  assert.equal(table.grid.get("9:2").symbol, "Usn");
  assert.equal(table.marks.get(57), "*");
  assert.equal(table.marks.get(89), "**");

  const lanthanides = table.rows.find((row) => row.id === "lanthanide");
  const actinides = table.rows.find((row) => row.id === "actinide");
  assert.equal(lanthanides.elements.length, 14);
  assert.equal(lanthanides.elements[0].symbol, "Ce");
  assert.equal(lanthanides.elements.at(-1).symbol, "Lu");
  assert.equal(actinides.elements[0].symbol, "Th");
  assert.equal(actinides.elements.at(-1).symbol, "Lr");
  const superactinides = table.rows.find((row) => row.id === "superactinide");
  const hexaf = table.rows.find((row) => row.id === "hexaf");
  const hexag = table.rows.find((row) => row.id === "hexag");
  const septf = table.rows.find((row) => row.id === "septf");
  assert.equal(superactinides.elements.length, 18);
  assert.equal(superactinides.elements[0].symbol, "Ubu");
  assert.equal(superactinides.elements.at(-1).z, 138);
  assert.equal(hexaf.elements.length, 14);
  assert.equal(hexaf.elements[0].z, 139);
  assert.equal(hexaf.elements.at(-1).z, 152);
  assert.equal(hexag.elements.length, 18);
  assert.equal(hexag.elements[0].z, 171);
  assert.equal(septf.elements.length, 12);
  assert.equal(septf.elements.at(-1).symbol, "Bnn");
  assert.equal(
    [...table.grid.values()].some((element) => element.symbol === "Ce"),
    false,
  );
  assert.equal(
    [...table.grid.values()].some((element) => element.z === 121),
    false,
  );

  const spots = cellSpots(table);
  assert.equal(spots.length, 200);
  const keys = spots.map((spot) => `${spot.row}:${spot.column}`);
  assert.equal(new Set(keys).size, spots.length);
  const hydrogen = spots.find((spot) => spot.element.symbol === "H");
  const cerium = spots.find((spot) => spot.element.symbol === "Ce");
  const ununennium = spots.find((spot) => spot.element.symbol === "Uue");
  const unbiunium = spots.find((spot) => spot.element.symbol === "Ubu");
  assert.deepEqual([hydrogen.row, hydrogen.column], [2, 2]);
  assert.equal(cerium.row, 12);
  assert.equal(cerium.column, 4);
  assert.deepEqual([ununennium.row, ununennium.column], [9, 2]);
  assert.deepEqual([unbiunium.row, unbiunium.column], [14, 2]);
});

test("blocks and radioactivity follow the usual rules", () => {
  assert.equal(blockOf(bySymbol("H")), "s");
  assert.equal(blockOf(bySymbol("He")), "s");
  assert.equal(blockOf(bySymbol("Fe")), "d");
  assert.equal(blockOf(bySymbol("Ce")), "f");
  assert.equal(blockOf(bySymbol("Og")), "p");
  assert.equal(blockOf(bySymbol("Uue")), "s");
  assert.equal(blockOf(bySymbol("Ubu")), "g");
  assert.equal(blockOf(bySymbol("Ute")), "f");
  assert.equal(blockOf(bySymbol("Upt")), "d");
  assert.equal(blockOf(bySymbol("Uho")), "p");
  assert.equal(bySymbol("Uue").predicted, true);
  assert.equal(bySymbol("Bnn").predicted, true);
  assert.equal(bySymbol("Bnn").z, 200);
  assert.equal(bySymbol("Bnn").period, 9);
  assert.equal(isRadioactive(bySymbol("Uue")), true);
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

test("systematic names follow the IUPAC roots", () => {
  const expected = {
    Uue: "Ununennium",
    Ubn: "Unbinilium",
    Ubu: "Unbiunium",
    Ubb: "Unbibium",
    Ubt: "Unbitrium",
    Ubh: "Unbihexium",
    Ubs: "Unbiseptium",
    Utn: "Untrinilium",
    Utt: "Untritrium",
    Uqn: "Unquadnilium",
    Upn: "Unpentnilium",
    Upt: "Unpenttrium",
    Uhn: "Unhexnilium",
    Uho: "Unhexoctium",
    Uhe: "Unhexennium",
    Usn: "Unseptnilium",
    Uen: "Unennilium",
    Uee: "Unennennium",
    Bnn: "Binilnilium",
  };
  for (const [symbol, name] of Object.entries(expected)) {
    assert.equal(bySymbol(symbol).name, name, symbol);
  }
  assert.equal(bySymbol("Uue").mass, "[303]");
  assert.equal(bySymbol("Ubh").mass, "[310]");
  assert.equal(bySymbol("Ubu").config, "[Og] 8s2 5g1");
  assert.equal(bySymbol("Uho").config, "[Og] 8s2 5g18 6f14 7d10 8p6");
  assert.equal(bySymbol("Uhe").config, "[Uho] 9s1");
  assert.equal(bySymbol("Bnn").config, "[Uho] 9s2 6g18 7f12");
});

test("period and group extend the grid, a new series grows a row", () => {
  const further = {
    z: 201,
    symbol: "Bnu",
    name: "Binilunium",
    mass: "[385]",
    category: "alkali",
    period: 10,
    group: 1,
    state: "unknown",
  };
  const detached = {
    z: 221,
    symbol: "Bbu",
    name: "Bibiunium",
    mass: "[400]",
    category: "unknown",
    series: "beyond",
    state: "unknown",
  };
  const forgotten = {
    z: 250,
    symbol: "X",
    name: "Forgot",
    mass: "[430]",
    category: "unknown",
  };

  const table = buildTable([...elements, further, detached, forgotten]);
  assert.equal(table.periods.at(-1), 10);
  assert.equal(table.grid.get("10:1").symbol, "Bnu");
  const row = table.rows.find((item) => item.id === "beyond");
  assert.equal(row.elements[0].symbol, "Bbu");
  assert.equal(row.label, "beyond");
  assert.equal(table.rows.at(-1).id, "beyond");
  assert.deepEqual(
    table.unplaced.map((element) => element.symbol),
    ["X"],
  );

  const spot = cellSpots(table).find((item) => item.element.symbol === "Bnu");
  assert.deepEqual([spot.row, spot.column], [11, 2]);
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
