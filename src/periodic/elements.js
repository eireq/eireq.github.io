// the periodic table. add an element by appending a line to `elements`.
//
// on the main grid. 119 sits on period 8, group 1:
//   e(119, "Uue", "Ununennium", "[303]", "alkali", 8, 1, "unknown", "[Og] 8s1"),
//
// on a row under the table, when it has no group yet. a series name that
// is not listed in `series` still gets its own row. period in `extra` is
// only for the detail panel; leave group unset or it joins the grid:
//   f(121, "Ubu", "Unbiunium", "[305]", "superactinide", "superactinide", "unknown", "[Og] 8s2 5g1", { block: "g", period: 8 }),
//
// e(z, symbol, name, mass, category, period, group, state, config, extra)
// f(z, symbol, name, mass, category, series, state, config, extra)
//
// category: hydrogen, alkali, alkaline, transition, postTransition,
//           metalloid, nonmetal, halogen, noble, lanthanide, actinide,
//           superactinide, ultraf, unknown
// state: solid, liquid, gas, unknown
//
// a mass in brackets is the mass number of the longest-lived isotope.
// technetium, promethium, and everything from bismuth up are marked
// radioactive. pass { radioactive: false } as the last argument to override.
// config is optional. from 104 up it is shown as predicted.
// extra may also set block ("s", "p", "d", "f", "g").
// colours for a new group go in `categories`.
// to name a detached row, or slide it sideways, add it to `series`.
// column 3 lines a short row up under scandium.
// an 18-element row uses column 1 so it fills groups 1–18.
//
// 119–200 are filled by `predictedFrom119()`. period 8 keeps an 18-column
// row: 119–120 in groups 1–2, 153–162 in groups 3–12, 163–168 in groups
// 13–18. 121–138 (5g) and 139–152 (6f) sit on rows underneath. period 9
// starts with 169–170, then 171–188 (6g) and 189–200 (7f) on further rows.

export const categories = {
  hydrogen: { color: "#8ec84e", ink: "#14200c" },
  alkali: { color: "#f0a4ae", ink: "#241216" },
  alkaline: { color: "#f6c48a", ink: "#24180c" },
  transition: { color: "#c9b2e0", ink: "#1a1424" },
  postTransition: { color: "#a9c2d6", ink: "#101820" },
  lanthanide: { color: "#e4aed0", ink: "#24141c" },
  actinide: { color: "#d4a6dc", ink: "#201420" },
  metalloid: { color: "#6ec4a4", ink: "#0e1e18" },
  nonmetal: { color: "#f3e46c", ink: "#221e08" },
  halogen: { color: "#9ed4ee", ink: "#101c24" },
  noble: { color: "#f5f0c4", ink: "#221e10" },
  superactinide: { color: "#e07a3d", ink: "#24140c" },
  ultraf: { color: "#6d7fd0", ink: "#10131f" },
  unknown: { color: "#5c5c5c", ink: "#f4f4f4" },
};

export const series = [
  { id: "lanthanide", label: "lanthanides", mark: "*", anchor: 57, startColumn: 3 },
  { id: "actinide", label: "actinides", mark: "**", anchor: 89, startColumn: 3 },
  { id: "superactinide", label: "5g superactinides", mark: "†", startColumn: 1 },
  { id: "hexaf", label: "6f ultralanthanides", mark: "‡", startColumn: 3 },
  { id: "hexag", label: "6g superactinides", mark: "§", startColumn: 1 },
  { id: "septf", label: "7f ultralanthanides", mark: "¶", startColumn: 3 },
];

function finish(base, config, extra) {
  if (config && typeof config === "object") {
    extra = config;
    config = undefined;
  }
  const z = base.z;
  const hasConfig = typeof config === "string" && config.length > 0;
  return {
    state: "unknown",
    ...base,
    ...(hasConfig ? { config } : {}),
    ...(hasConfig && z >= 104 ? { predicted: true } : {}),
    radioactive: z === 43 || z === 61 || z >= 83,
    ...extra,
  };
}

function e(z, symbol, name, mass, category, period, group, state, config, extra) {
  return finish(
    { z, symbol, name, mass: String(mass), category, period, group, state },
    config,
    extra,
  );
}

function f(z, symbol, name, mass, category, seriesId, state, config, extra) {
  return finish(
    { z, symbol, name, mass: String(mass), category, series: seriesId, state },
    config,
    extra,
  );
}

// IUPAC systematic names. "enn" loses an n before "nil", and "bi"/"tri"
// lose an i before "ium". the symbol uses the root letters before that.
const SYSTEMATIC_ROOTS = ["nil", "un", "bi", "tri", "quad", "pent", "hex", "sept", "oct", "enn"];
const SYSTEMATIC_LETTERS = ["n", "u", "b", "t", "q", "p", "h", "s", "o", "e"];

function systematicName(z) {
  const digits = [...String(z)].map(Number);
  const roots = digits.map((digit) => SYSTEMATIC_ROOTS[digit]);
  for (let index = 0; index < roots.length - 1; index += 1) {
    if (roots[index] === "enn" && roots[index + 1] === "nil") roots[index] = "en";
  }
  let body = `${roots.join("")}ium`.replace(/biium$/, "bium").replace(/triium$/, "trium");
  const name = body.charAt(0).toUpperCase() + body.slice(1);
  const symbol =
    SYSTEMATIC_LETTERS[digits[0]].toUpperCase() +
    digits.slice(1).map((digit) => SYSTEMATIC_LETTERS[digit]).join("");
  return { name, symbol };
}

// mass number for 184 neutrons, the shell used for the island of stability.
// not a measured atomic weight.
function shellMass(z) {
  return `[${z + 184}]`;
}

function placePredicted(z, symbol, name, mass, period9) {
  if (z <= 120) {
    return e(
      z,
      symbol,
      name,
      mass,
      z === 119 ? "alkali" : "alkaline",
      8,
      z - 118,
      "unknown",
      `[Og] 8s${z - 118}`,
    );
  }
  if (z <= 138) {
    return f(
      z,
      symbol,
      name,
      mass,
      "superactinide",
      "superactinide",
      "unknown",
      `[Og] 8s2 5g${z - 120}`,
      { block: "g", period: 8 },
    );
  }
  if (z <= 152) {
    return f(
      z,
      symbol,
      name,
      mass,
      "ultraf",
      "hexaf",
      "unknown",
      `[Og] 8s2 5g18 6f${z - 138}`,
      { block: "f", period: 8 },
    );
  }
  if (z <= 162) {
    return e(
      z,
      symbol,
      name,
      mass,
      "transition",
      8,
      z - 150,
      "unknown",
      `[Og] 8s2 5g18 6f14 7d${z - 152}`,
    );
  }
  if (z <= 168) {
    const category = z < 167 ? "postTransition" : z === 167 ? "halogen" : "noble";
    return e(
      z,
      symbol,
      name,
      mass,
      category,
      8,
      z - 150,
      "unknown",
      `[Og] 8s2 5g18 6f14 7d10 8p${z - 162}`,
    );
  }
  if (z <= 170) {
    return e(
      z,
      symbol,
      name,
      mass,
      z === 169 ? "alkali" : "alkaline",
      9,
      z - 168,
      "unknown",
      `[${period9}] 9s${z - 168}`,
    );
  }
  if (z <= 188) {
    return f(
      z,
      symbol,
      name,
      mass,
      "superactinide",
      "hexag",
      "unknown",
      `[${period9}] 9s2 6g${z - 170}`,
      { block: "g", period: 9 },
    );
  }
  return f(
    z,
    symbol,
    name,
    mass,
    "ultraf",
    "septf",
    "unknown",
    `[${period9}] 9s2 6g18 7f${z - 188}`,
    { block: "f", period: 9 },
  );
}

function predictedFrom119() {
  const period9 = systematicName(168).symbol;
  const out = [];
  for (let z = 119; z <= 200; z += 1) {
    const { name, symbol } = systematicName(z);
    out.push(placePredicted(z, symbol, name, shellMass(z), period9));
  }
  return out;
}

export const elements = [
  e(1, "H", "Hydrogen", "1.008", "hydrogen", 1, 1, "gas", "1s1"),
  e(2, "He", "Helium", "4.0026", "noble", 1, 18, "gas", "1s2"),
  e(3, "Li", "Lithium", "6.94", "alkali", 2, 1, "solid", "[He] 2s1"),
  e(4, "Be", "Beryllium", "9.0122", "alkaline", 2, 2, "solid", "[He] 2s2"),
  e(5, "B", "Boron", "10.81", "metalloid", 2, 13, "solid", "[He] 2s2 2p1"),
  e(6, "C", "Carbon", "12.011", "nonmetal", 2, 14, "solid", "[He] 2s2 2p2"),
  e(7, "N", "Nitrogen", "14.007", "nonmetal", 2, 15, "gas", "[He] 2s2 2p3"),
  e(8, "O", "Oxygen", "15.999", "nonmetal", 2, 16, "gas", "[He] 2s2 2p4"),
  e(9, "F", "Fluorine", "18.998", "halogen", 2, 17, "gas", "[He] 2s2 2p5"),
  e(10, "Ne", "Neon", "20.180", "noble", 2, 18, "gas", "[He] 2s2 2p6"),
  e(11, "Na", "Sodium", "22.990", "alkali", 3, 1, "solid", "[Ne] 3s1"),
  e(12, "Mg", "Magnesium", "24.305", "alkaline", 3, 2, "solid", "[Ne] 3s2"),
  e(13, "Al", "Aluminium", "26.982", "postTransition", 3, 13, "solid", "[Ne] 3s2 3p1"),
  e(14, "Si", "Silicon", "28.085", "metalloid", 3, 14, "solid", "[Ne] 3s2 3p2"),
  e(15, "P", "Phosphorus", "30.974", "nonmetal", 3, 15, "solid", "[Ne] 3s2 3p3"),
  e(16, "S", "Sulfur", "32.06", "nonmetal", 3, 16, "solid", "[Ne] 3s2 3p4"),
  e(17, "Cl", "Chlorine", "35.45", "halogen", 3, 17, "gas", "[Ne] 3s2 3p5"),
  e(18, "Ar", "Argon", "39.948", "noble", 3, 18, "gas", "[Ne] 3s2 3p6"),
  e(19, "K", "Potassium", "39.098", "alkali", 4, 1, "solid", "[Ar] 4s1"),
  e(20, "Ca", "Calcium", "40.078", "alkaline", 4, 2, "solid", "[Ar] 4s2"),
  e(21, "Sc", "Scandium", "44.956", "transition", 4, 3, "solid", "[Ar] 3d1 4s2"),
  e(22, "Ti", "Titanium", "47.867", "transition", 4, 4, "solid", "[Ar] 3d2 4s2"),
  e(23, "V", "Vanadium", "50.942", "transition", 4, 5, "solid", "[Ar] 3d3 4s2"),
  e(24, "Cr", "Chromium", "51.996", "transition", 4, 6, "solid", "[Ar] 3d5 4s1"),
  e(25, "Mn", "Manganese", "54.938", "transition", 4, 7, "solid", "[Ar] 3d5 4s2"),
  e(26, "Fe", "Iron", "55.845", "transition", 4, 8, "solid", "[Ar] 3d6 4s2"),
  e(27, "Co", "Cobalt", "58.933", "transition", 4, 9, "solid", "[Ar] 3d7 4s2"),
  e(28, "Ni", "Nickel", "58.693", "transition", 4, 10, "solid", "[Ar] 3d8 4s2"),
  e(29, "Cu", "Copper", "63.546", "transition", 4, 11, "solid", "[Ar] 3d10 4s1"),
  e(30, "Zn", "Zinc", "65.38", "transition", 4, 12, "solid", "[Ar] 3d10 4s2"),
  e(31, "Ga", "Gallium", "69.723", "postTransition", 4, 13, "solid", "[Ar] 3d10 4s2 4p1"),
  e(32, "Ge", "Germanium", "72.630", "metalloid", 4, 14, "solid", "[Ar] 3d10 4s2 4p2"),
  e(33, "As", "Arsenic", "74.922", "metalloid", 4, 15, "solid", "[Ar] 3d10 4s2 4p3"),
  e(34, "Se", "Selenium", "78.971", "nonmetal", 4, 16, "solid", "[Ar] 3d10 4s2 4p4"),
  e(35, "Br", "Bromine", "79.904", "halogen", 4, 17, "liquid", "[Ar] 3d10 4s2 4p5"),
  e(36, "Kr", "Krypton", "83.798", "noble", 4, 18, "gas", "[Ar] 3d10 4s2 4p6"),
  e(37, "Rb", "Rubidium", "85.468", "alkali", 5, 1, "solid", "[Kr] 5s1"),
  e(38, "Sr", "Strontium", "87.62", "alkaline", 5, 2, "solid", "[Kr] 5s2"),
  e(39, "Y", "Yttrium", "88.906", "transition", 5, 3, "solid", "[Kr] 4d1 5s2"),
  e(40, "Zr", "Zirconium", "91.224", "transition", 5, 4, "solid", "[Kr] 4d2 5s2"),
  e(41, "Nb", "Niobium", "92.906", "transition", 5, 5, "solid", "[Kr] 4d4 5s1"),
  e(42, "Mo", "Molybdenum", "95.95", "transition", 5, 6, "solid", "[Kr] 4d5 5s1"),
  e(43, "Tc", "Technetium", "[98]", "transition", 5, 7, "solid", "[Kr] 4d5 5s2"),
  e(44, "Ru", "Ruthenium", "101.07", "transition", 5, 8, "solid", "[Kr] 4d7 5s1"),
  e(45, "Rh", "Rhodium", "102.91", "transition", 5, 9, "solid", "[Kr] 4d8 5s1"),
  e(46, "Pd", "Palladium", "106.42", "transition", 5, 10, "solid", "[Kr] 4d10"),
  e(47, "Ag", "Silver", "107.87", "transition", 5, 11, "solid", "[Kr] 4d10 5s1"),
  e(48, "Cd", "Cadmium", "112.41", "transition", 5, 12, "solid", "[Kr] 4d10 5s2"),
  e(49, "In", "Indium", "114.82", "postTransition", 5, 13, "solid", "[Kr] 4d10 5s2 5p1"),
  e(50, "Sn", "Tin", "118.71", "postTransition", 5, 14, "solid", "[Kr] 4d10 5s2 5p2"),
  e(51, "Sb", "Antimony", "121.76", "metalloid", 5, 15, "solid", "[Kr] 4d10 5s2 5p3"),
  e(52, "Te", "Tellurium", "127.60", "metalloid", 5, 16, "solid", "[Kr] 4d10 5s2 5p4"),
  e(53, "I", "Iodine", "126.90", "halogen", 5, 17, "solid", "[Kr] 4d10 5s2 5p5"),
  e(54, "Xe", "Xenon", "131.29", "noble", 5, 18, "gas", "[Kr] 4d10 5s2 5p6"),
  e(55, "Cs", "Caesium", "132.91", "alkali", 6, 1, "solid", "[Xe] 6s1"),
  e(56, "Ba", "Barium", "137.33", "alkaline", 6, 2, "solid", "[Xe] 6s2"),
  e(57, "La", "Lanthanum", "138.91", "lanthanide", 6, 3, "solid", "[Xe] 5d1 6s2"),
  f(58, "Ce", "Cerium", "140.12", "lanthanide", "lanthanide", "solid", "[Xe] 4f1 5d1 6s2"),
  f(59, "Pr", "Praseodymium", "140.91", "lanthanide", "lanthanide", "solid", "[Xe] 4f3 6s2"),
  f(60, "Nd", "Neodymium", "144.24", "lanthanide", "lanthanide", "solid", "[Xe] 4f4 6s2"),
  f(61, "Pm", "Promethium", "[145]", "lanthanide", "lanthanide", "solid", "[Xe] 4f5 6s2"),
  f(62, "Sm", "Samarium", "150.36", "lanthanide", "lanthanide", "solid", "[Xe] 4f6 6s2"),
  f(63, "Eu", "Europium", "151.96", "lanthanide", "lanthanide", "solid", "[Xe] 4f7 6s2"),
  f(64, "Gd", "Gadolinium", "157.25", "lanthanide", "lanthanide", "solid", "[Xe] 4f7 5d1 6s2"),
  f(65, "Tb", "Terbium", "158.93", "lanthanide", "lanthanide", "solid", "[Xe] 4f9 6s2"),
  f(66, "Dy", "Dysprosium", "162.50", "lanthanide", "lanthanide", "solid", "[Xe] 4f10 6s2"),
  f(67, "Ho", "Holmium", "164.93", "lanthanide", "lanthanide", "solid", "[Xe] 4f11 6s2"),
  f(68, "Er", "Erbium", "167.26", "lanthanide", "lanthanide", "solid", "[Xe] 4f12 6s2"),
  f(69, "Tm", "Thulium", "168.93", "lanthanide", "lanthanide", "solid", "[Xe] 4f13 6s2"),
  f(70, "Yb", "Ytterbium", "173.05", "lanthanide", "lanthanide", "solid", "[Xe] 4f14 6s2"),
  f(71, "Lu", "Lutetium", "174.97", "lanthanide", "lanthanide", "solid", "[Xe] 4f14 5d1 6s2"),
  e(72, "Hf", "Hafnium", "178.49", "transition", 6, 4, "solid", "[Xe] 4f14 5d2 6s2"),
  e(73, "Ta", "Tantalum", "180.95", "transition", 6, 5, "solid", "[Xe] 4f14 5d3 6s2"),
  e(74, "W", "Tungsten", "183.84", "transition", 6, 6, "solid", "[Xe] 4f14 5d4 6s2"),
  e(75, "Re", "Rhenium", "186.21", "transition", 6, 7, "solid", "[Xe] 4f14 5d5 6s2"),
  e(76, "Os", "Osmium", "190.23", "transition", 6, 8, "solid", "[Xe] 4f14 5d6 6s2"),
  e(77, "Ir", "Iridium", "192.22", "transition", 6, 9, "solid", "[Xe] 4f14 5d7 6s2"),
  e(78, "Pt", "Platinum", "195.08", "transition", 6, 10, "solid", "[Xe] 4f14 5d9 6s1"),
  e(79, "Au", "Gold", "196.97", "transition", 6, 11, "solid", "[Xe] 4f14 5d10 6s1"),
  e(80, "Hg", "Mercury", "200.59", "transition", 6, 12, "liquid", "[Xe] 4f14 5d10 6s2"),
  e(81, "Tl", "Thallium", "204.38", "postTransition", 6, 13, "solid", "[Xe] 4f14 5d10 6s2 6p1"),
  e(82, "Pb", "Lead", "207.2", "postTransition", 6, 14, "solid", "[Xe] 4f14 5d10 6s2 6p2"),
  e(83, "Bi", "Bismuth", "208.98", "postTransition", 6, 15, "solid", "[Xe] 4f14 5d10 6s2 6p3"),
  e(84, "Po", "Polonium", "[209]", "metalloid", 6, 16, "solid", "[Xe] 4f14 5d10 6s2 6p4"),
  e(85, "At", "Astatine", "[210]", "halogen", 6, 17, "solid", "[Xe] 4f14 5d10 6s2 6p5"),
  e(86, "Rn", "Radon", "[222]", "noble", 6, 18, "gas", "[Xe] 4f14 5d10 6s2 6p6"),
  e(87, "Fr", "Francium", "[223]", "alkali", 7, 1, "solid", "[Rn] 7s1"),
  e(88, "Ra", "Radium", "[226]", "alkaline", 7, 2, "solid", "[Rn] 7s2"),
  e(89, "Ac", "Actinium", "[227]", "actinide", 7, 3, "solid", "[Rn] 6d1 7s2"),
  f(90, "Th", "Thorium", "232.04", "actinide", "actinide", "solid", "[Rn] 6d2 7s2"),
  f(91, "Pa", "Protactinium", "231.04", "actinide", "actinide", "solid", "[Rn] 5f2 6d1 7s2"),
  f(92, "U", "Uranium", "238.03", "actinide", "actinide", "solid", "[Rn] 5f3 6d1 7s2"),
  f(93, "Np", "Neptunium", "[237]", "actinide", "actinide", "solid", "[Rn] 5f4 6d1 7s2"),
  f(94, "Pu", "Plutonium", "[244]", "actinide", "actinide", "solid", "[Rn] 5f6 7s2"),
  f(95, "Am", "Americium", "[243]", "actinide", "actinide", "solid", "[Rn] 5f7 7s2"),
  f(96, "Cm", "Curium", "[247]", "actinide", "actinide", "solid", "[Rn] 5f7 6d1 7s2"),
  f(97, "Bk", "Berkelium", "[247]", "actinide", "actinide", "solid", "[Rn] 5f9 7s2"),
  f(98, "Cf", "Californium", "[251]", "actinide", "actinide", "solid", "[Rn] 5f10 7s2"),
  f(99, "Es", "Einsteinium", "[252]", "actinide", "actinide", "solid", "[Rn] 5f11 7s2"),
  f(100, "Fm", "Fermium", "[257]", "actinide", "actinide", "solid", "[Rn] 5f12 7s2"),
  f(101, "Md", "Mendelevium", "[258]", "actinide", "actinide", "solid", "[Rn] 5f13 7s2"),
  f(102, "No", "Nobelium", "[259]", "actinide", "actinide", "solid", "[Rn] 5f14 7s2"),
  f(103, "Lr", "Lawrencium", "[266]", "actinide", "actinide", "solid", "[Rn] 5f14 7s2 7p1", { block: "p" }),
  e(104, "Rf", "Rutherfordium", "[267]", "transition", 7, 4, "unknown", "[Rn] 5f14 6d2 7s2"),
  e(105, "Db", "Dubnium", "[268]", "transition", 7, 5, "unknown", "[Rn] 5f14 6d3 7s2"),
  e(106, "Sg", "Seaborgium", "[269]", "transition", 7, 6, "unknown", "[Rn] 5f14 6d4 7s2"),
  e(107, "Bh", "Bohrium", "[270]", "transition", 7, 7, "unknown", "[Rn] 5f14 6d5 7s2"),
  e(108, "Hs", "Hassium", "[269]", "transition", 7, 8, "unknown", "[Rn] 5f14 6d6 7s2"),
  e(109, "Mt", "Meitnerium", "[277]", "transition", 7, 9, "unknown", "[Rn] 5f14 6d7 7s2"),
  e(110, "Ds", "Darmstadtium", "[281]", "transition", 7, 10, "unknown", "[Rn] 5f14 6d8 7s2"),
  e(111, "Rg", "Roentgenium", "[282]", "transition", 7, 11, "unknown", "[Rn] 5f14 6d9 7s2"),
  e(112, "Cn", "Copernicium", "[285]", "transition", 7, 12, "unknown", "[Rn] 5f14 6d10 7s2"),
  e(113, "Nh", "Nihonium", "[286]", "postTransition", 7, 13, "unknown", "[Rn] 5f14 6d10 7s2 7p1"),
  e(114, "Fl", "Flerovium", "[290]", "postTransition", 7, 14, "unknown", "[Rn] 5f14 6d10 7s2 7p2"),
  e(115, "Mc", "Moscovium", "[290]", "postTransition", 7, 15, "unknown", "[Rn] 5f14 6d10 7s2 7p3"),
  e(116, "Lv", "Livermorium", "[293]", "postTransition", 7, 16, "unknown", "[Rn] 5f14 6d10 7s2 7p4"),
  e(117, "Ts", "Tennessine", "[294]", "halogen", 7, 17, "unknown", "[Rn] 5f14 6d10 7s2 7p5"),
  e(118, "Og", "Oganesson", "[294]", "noble", 7, 18, "unknown", "[Rn] 5f14 6d10 7s2 7p6"),
  ...predictedFrom119(),
];

export function categoryOf(element) {
  return categories[element.category] || categories.unknown;
}

export function blockOf(element) {
  if (element.block) return element.block;
  if (element.z === 2) return "s";
  if (
    element.series === "lanthanide" ||
    element.series === "actinide" ||
    element.series === "hexaf" ||
    element.series === "septf"
  ) {
    return "f";
  }
  if (element.series === "superactinide" || element.series === "hexag") return "g";
  const group = element.group;
  if (group === 1 || group === 2) return "s";
  if (group >= 3 && group <= 12) return "d";
  if (group >= 13 && group <= 18) return "p";
  return "";
}

export function isRadioactive(element) {
  if (typeof element.radioactive === "boolean") return element.radioactive;
  return element.z === 43 || element.z === 61 || element.z >= 83;
}

function range(from, to) {
  const out = [];
  for (let value = from; value <= to; value += 1) out.push(value);
  return out;
}

function onGrid(element) {
  return (
    Number.isInteger(element.period) &&
    Number.isInteger(element.group) &&
    element.period >= 1 &&
    element.group >= 1
  );
}

export function buildTable(list = elements, seriesList = series) {
  const grid = new Map();
  const buckets = new Map();
  const unplaced = [];
  let maxPeriod = 7;
  let maxGroup = 18;

  for (const element of list) {
    if (onGrid(element)) {
      const key = `${element.period}:${element.group}`;
      if (grid.has(key)) unplaced.push(element);
      else grid.set(key, element);
      maxPeriod = Math.max(maxPeriod, element.period);
      maxGroup = Math.max(maxGroup, element.group);
      continue;
    }
    if (typeof element.series === "string" && element.series) {
      if (!buckets.has(element.series)) buckets.set(element.series, []);
      buckets.get(element.series).push(element);
      continue;
    }
    unplaced.push(element);
  }

  const known = new Set(seriesList.map((item) => item.id));
  const rows = [];

  for (const spec of seriesList) {
    const items = (buckets.get(spec.id) || []).slice().sort((a, b) => a.z - b.z);
    if (!items.length) continue;
    rows.push({ ...spec, elements: items });
  }

  const extraIds = [];
  for (const element of list) {
    if (onGrid(element)) continue;
    if (!element.series || known.has(element.series)) continue;
    if (extraIds.includes(element.series)) continue;
    extraIds.push(element.series);
  }

  for (const id of extraIds) {
    const items = (buckets.get(id) || []).slice().sort((a, b) => a.z - b.z);
    rows.push({
      id,
      label: id,
      mark: "",
      startColumn: 3,
      elements: items,
    });
  }

  for (const row of rows) {
    const start = row.startColumn || 3;
    maxGroup = Math.max(maxGroup, start + row.elements.length - 1);
  }

  const marks = new Map();
  for (const row of rows) {
    if (row.anchor && row.mark) marks.set(row.anchor, row.mark);
  }

  return {
    periods: range(1, maxPeriod),
    groups: range(1, maxGroup),
    grid,
    rows,
    marks,
    unplaced,
  };
}

// grid row 1 is the group numbers. grid column 1 is the period numbers.
export function cellSpots(table) {
  const spots = [];
  for (const element of table.grid.values()) {
    spots.push({
      element,
      row: element.period + 1,
      column: element.group + 1,
    });
  }
  const firstSeriesRow = table.periods.length + 3;
  table.rows.forEach((row, index) => {
    const start = row.startColumn || 3;
    row.elements.forEach((element, offset) => {
      spots.push({
        element,
        row: firstSeriesRow + index,
        column: start + offset + 1,
      });
    });
  });
  return spots;
}
