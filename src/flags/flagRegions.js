// Which part of the world a flag belongs to. The flag quiz uses this for its
// region filter, so the pools stay the same and the region just narrows them.
//
// Countries and territories are listed from the world geojson the map pages
// already ship (continent, or subregion where the continent is ambiguous).
// Subdivisions inherit the country they belong to. Historical states are
// matched by name, because the corpus spells most of them in ways the geojson
// has never heard of.

import { shortName, subdivisionCountry } from "./flags.js";

export const REGION_VALUES = [
  "europe",
  "africa",
  "asia",
  "north-america",
  "south-america",
  "oceania",
];

const EUROPE = [
  "Akrotiri and Dhekelia", "Åland", "Albania", "Andorra", "Austria", "Belarus", "Belgium",
  "Bosnia and Herzegovina", "Bulgaria", "Ceuta", "Croatia", "Czech Republic", "Denmark",
  "Estonia", "Finland", "France", "Germany", "Gibraltar", "Greece", "Guernsey", "Hungary",
  "Iceland", "Ireland", "Italy", "Jersey", "Kingdom of Denmark", "Kingdom of the Netherlands",
  "Kosovo", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg", "Malta", "Melilla",
  "Moldova", "Monaco", "Montenegro", "Netherlands", "North Macedonia", "Northern Ireland",
  "Norway", "Poland", "Portugal", "Romania", "Russia", "San Marino", "Serbia",
  "Slovak Republic", "Slovakia", "Slovenia", "Spain", "Sweden", "Switzerland",
  "the Faroe Islands", "the Isle of Man", "Ukraine", "United Kingdom", "Vatican City",
];

const AFRICA = [
  "Algeria", "Angola", "Ascension Island", "Benin", "Botswana",
  "British Indian Ocean Territory", "Burkina Faso", "Burundi", "Cameroon", "Cape Verde",
  "Central African Republic", "Chad", "Comoros", "Democratic Republic of the Congo",
  "Djibouti", "Egypt", "Equatorial Guinea", "Eritrea", "Eswatini", "Ethiopia", "Gabon",
  "Ghana", "Guinea", "Guinea-Bissau", "Ivory Coast", "Kenya", "Lesotho", "Liberia", "Libya",
  "Madagascar", "Malawi", "Mali", "Mauritania", "Mauritius", "Mayotte", "Mayotte (local)",
  "Morocco", "Mozambique", "Namibia", "Niger", "Nigeria",
  "Proposed flag of Réunion (unofficial)", "Republic of the Congo", "Rwanda", "Saint Helena",
  "Saint Helena, Ascension and Tristan da Cunha", "São Tomé and Príncipe", "Senegal",
  "Seychelles", "Sierra Leone", "Somalia", "Somaliland", "South Africa", "South Sudan",
  "Sudan", "Tanzania", "The Gambia", "Togo", "Tristan da Cunha", "Tunisia", "Uganda", "Zambia",
  "Zimbabwe",
];

const ASIA = [
  "Afghanistan", "Armenia", "Azerbaijan", "Bahrain", "Bangladesh", "Bhutan", "Brunei",
  "Cambodia", "Christmas Island", "Cyprus", "Georgia", "Hong Kong", "India", "Indonesia",
  "Iran", "Iraq", "Israel", "Japan", "Jordan", "Kazakhstan", "Kuala Lumpur", "Kuwait",
  "Kyrgyzstan", "Labuan", "Laos", "Lebanon", "Macau", "Malaysia", "Maldives", "Mongolia",
  "Myanmar", "Nepal", "North Korea", "Northern Cyprus", "Oman", "Pakistan", "Palestine",
  "People's Republic of China", "Philippines", "Putrajaya", "Qatar", "Saudi Arabia",
  "Singapore", "South Korea", "Sri Lanka", "Syria", "Syrian Arab Republic", "Taiwan",
  "Tajikistan", "Thailand", "the Cocos (Keeling) Islands", "Timor-Leste", "Turkey",
  "Turkmenistan", "United Arab Emirates", "Uzbekistan", "Vietnam", "Yemen",
];

const NORTH_AMERICA = [
  "Anguilla", "Antigua and Barbuda", "Aruba", "Barbados", "Belize", "Bermuda", "Bonaire",
  "British Virgin Islands", "Canada", "Cayman Islands", "Costa Rica", "Cuba", "Curaçao",
  "Dominica", "Dominican Republic", "El Salvador", "Greenland", "Grenada",
  "Guadeloupe (local)", "Guatemala", "Haiti", "Honduras", "Jamaica", "Martinique", "Mexico",
  "Montserrat", "Nicaragua", "Northwest Territories", "Nunavut", "Panama", "Puerto Rico",
  "Saba", "Saint Barthélemy (local)", "Saint Kitts and Nevis", "Saint Lucia",
  "Saint Pierre and Miquelon (local)", "Saint Vincent and the Grenadines", "Sint Eustatius",
  "Sint Maarten", "The Bahamas", "the United States Virgin Islands", "Trinidad and Tobago",
  "Turks and Caicos Islands", "United States", "Yukon",
];

const SOUTH_AMERICA = [
  "Argentina", "Bolivia", "Brazil", "Chile", "Colombia", "Ecuador", "Falkland Islands",
  "French Guiana (unofficial)", "Guyana", "Paraguay", "Peru",
  "South Georgia and the South Sandwich Islands", "Suriname", "Uruguay", "Venezuela",
];

const OCEANIA = [
  "American Samoa", "Australia", "Australian Capital Territory", "Cook Islands",
  "Federated States of Micronesia", "Fiji", "French Polynesia", "Guam", "Kiribati",
  "Marshall Islands", "Nauru", "New Caledonia", "New Zealand", "Niue", "Norfolk Island",
  "Northern Territory", "Palau", "Papua New Guinea", "Pitcairn Islands", "Samoa",
  "Solomon Islands", "the Northern Mariana Islands", "Tokelau", "Tonga", "Tuvalu", "Vanuatu",
  "Wallis and Futuna",
];

// States, empires, and other things that no longer answer the phone. These are
// matched as whole words, longest name first, so "South Georgia" beats "Georgia"
// and "Papua New Guinea" beats "Guinea".
const HISTORICAL_RULES = [
  ["soviet union", "europe"],
  ["ussr", "europe"],
  ["russian empire", "europe"],
  ["russian republic", "europe"],
  ["tsardom of russia", "europe"],
  ["kievan rus", "europe"],
  ["muscovy", "europe"],
  ["prussia", "europe"],
  ["weimar republic", "europe"],
  ["german empire", "europe"],
  ["east germany", "europe"],
  ["west germany", "europe"],
  ["austria-hungary", "europe"],
  ["holy roman empire", "europe"],
  ["byzantine empire", "europe"],
  ["eastern roman empire", "europe"],
  ["western roman empire", "europe"],
  ["roman republic", "europe"],
  ["roman empire", "europe"],
  ["papal states", "europe"],
  ["republic of venice", "europe"],
  ["genoa", "europe"],
  ["duchy of milan", "europe"],
  ["kingdom of sardinia", "europe"],
  ["kingdom of two sicilies", "europe"],
  ["kingdom of naples", "europe"],
  ["kingdom of italy", "europe"],
  ["italian social republic", "europe"],
  ["kingdom of greece", "europe"],
  ["first hellenic republic", "europe"],
  ["second hellenic republic", "europe"],
  ["kingdom of aragon", "europe"],
  ["crown of castile", "europe"],
  ["kingdom of león", "europe"],
  ["kingdom of navarra", "europe"],
  ["kingdom of spain", "europe"],
  ["spanish empire", "europe"],
  ["hispanic monarchy", "europe"],
  ["kingdom of england", "europe"],
  ["kingdom of scotland", "europe"],
  ["kingdom of ireland", "europe"],
  ["kingdom of great britain", "europe"],
  ["united kingdom of great britain and ireland", "europe"],
  ["british empire", "europe"],
  ["british red ensign", "europe"],
  ["british military administration", "europe"],
  ["kingdom of france", "europe"],
  ["first french empire", "europe"],
  ["second french empire", "europe"],
  ["french first republic", "europe"],
  ["french second republic", "europe"],
  ["french third republic", "europe"],
  ["french fourth republic", "europe"],
  ["july monarchy", "europe"],
  ["kingdom of holland", "europe"],
  ["seventeen provinces", "europe"],
  ["dutch republic", "europe"],
  ["burgundy", "europe"],
  ["duchy of normandy", "europe"],
  ["kingdom of bohemia", "europe"],
  ["great moravia", "europe"],
  ["first czechoslovak republic", "europe"],
  ["third czechoslovak republic", "europe"],
  ["czechoslovak socialist republic", "europe"],
  ["czechoslovakia", "europe"],
  ["yugoslavia", "europe"],
  ["republic of ragusa", "europe"],
  ["free city of danzig", "europe"],
  ["free city of krakow", "europe"],
  ["polish-lithuanian commonwealth", "europe"],
  ["kingdom of galicia and lodomeria", "europe"],
  ["livonian order", "europe"],
  ["teutonic order", "europe"],
  ["novgorod republic", "europe"],
  ["hanover", "europe"],
  ["kingdom of illyria", "europe"],
  ["principality of moldavia", "europe"],
  ["crimea", "europe"],
  ["carpatho-ukraine", "europe"],
  ["ireland", "europe"],
  ["wales", "europe"],
  ["scotland", "europe"],
  ["ottoman empire", "asia"],
  ["qing", "asia"],
  ["mughal", "asia"],
  ["delhi sultanate", "asia"],
  ["maratha", "asia"],
  ["mysore", "asia"],
  ["joseon", "asia"],
  ["goryeo", "asia"],
  ["ryukyu", "asia"],
  ["tibet", "asia"],
  ["sikkim", "asia"],
  ["manchukuo", "asia"],
  ["formosa", "asia"],
  ["khmer", "asia"],
  ["siam", "asia"],
  ["burma", "asia"],
  ["ceylon", "asia"],
  ["mughal empire", "asia"],
  ["maurya", "asia"],
  ["chola", "asia"],
  ["pala empire", "asia"],
  ["maratha empire", "asia"],
  ["durrani", "asia"],
  ["safavid", "asia"],
  ["qajar", "asia"],
  ["pahlavi", "asia"],
  ["abbasid", "asia"],
  ["umayyad", "asia"],
  ["seljuk", "asia"],
  ["ilkhanate", "asia"],
  ["timurid", "asia"],
  ["khwarazm", "asia"],
  ["golden horde", "asia"],
  ["mongol", "asia"],
  ["yuan dynasty", "asia"],
  ["ming dynasty", "asia"],
  ["tang dynasty", "asia"],
  ["song dynasty", "asia"],
  ["han dynasty", "asia"],
  ["qin dynasty", "asia"],
  ["shun dynasty", "asia"],
  ["xin dynasty", "asia"],
  ["dali kingdom", "asia"],
  ["balhae", "asia"],
  ["goguryeo", "asia"],
  ["baekje", "asia"],
  ["silla", "asia"],
  ["tamna", "asia"],
  ["ryukyu kingdom", "asia"],
  ["hejaz", "asia"],
  ["nejd", "asia"],
  ["arab revolt", "asia"],
  ["united arab republic", "africa"],
  ["united arab states", "africa"],
  ["zulu", "africa"],
  ["ashanti", "africa"],
  ["benin kingdom", "africa"],
  ["mali empire", "africa"],
  ["songhai", "africa"],
  ["kanem-bornu", "africa"],
  ["bornu", "africa"],
  ["ethiopian empire", "africa"],
  ["kingdom of aksum", "africa"],
  ["aksum", "africa"],
  ["kingdom of kongo", "africa"],
  ["merina", "africa"],
  ["buganda", "africa"],
  ["rhodesia", "africa"],
  ["zaire", "africa"],
  ["transvaal", "africa"],
  ["orange free state", "africa"],
  ["natalia republic", "africa"],
  ["ciskei", "africa"],
  ["bophuthatswana", "africa"],
  ["venda", "africa"],
  ["transkei", "africa"],
  ["dahomey", "africa"],
  ["upper volta", "africa"],
  ["zimbabwe rhodesia", "africa"],
  ["cayor", "africa"],
  ["darawiish", "africa"],
  ["isaaq", "africa"],
  ["sultanate of muscat", "asia"],
  ["zanzibar", "africa"],
  ["gran colombia", "south-america"],
  ["inca", "south-america"],
  ["aztec", "north-america"],
  ["toltec", "north-america"],
  ["maya", "north-america"],
  ["granadine confederation", "south-america"],
  ["united provinces of the río de la plata", "south-america"],
  ["republic of new granada", "south-america"],
  ["kingdom of hawaii", "north-america"],
  ["republic of hawaii", "north-america"],
  ["provisional government of hawaii", "north-america"],
  ["republic of texas", "north-america"],
  ["confederate states", "north-america"],
  ["newfoundland dominion", "north-america"],
  ["federal republic of central america", "north-america"],
  ["united states of central america", "north-america"],
  ["kingdom of kush", "africa"],
  ["numidia", "africa"],
  ["carthage", "africa"],
  ["kingdom of lydia", "asia"],
  ["etruria", "europe"],
  ["nabataea", "asia"],
  ["kingdom of armenia", "asia"],
  ["bactria", "asia"],
  ["scythia", "europe"],
  ["assyria", "asia"],
  ["babylonia", "asia"],
  ["akkadian", "asia"],
  ["sumer", "asia"],
  ["hittite", "asia"],
  ["achaemenid", "asia"],
  ["sassanian", "asia"],
  ["parthian", "asia"],
  ["seleucid", "asia"],
  ["macedonian empire", "europe"],
  ["kingdom of jerusalem", "asia"],
  ["principality of antioch", "asia"],
  ["county of tripoli", "africa"],
];

const REGION_NAMES = new Map();
for (const [list, region] of [
  [EUROPE, "europe"],
  [AFRICA, "africa"],
  [ASIA, "asia"],
  [NORTH_AMERICA, "north-america"],
  [SOUTH_AMERICA, "south-america"],
  [OCEANIA, "oceania"],
]) {
  for (const name of list) REGION_NAMES.set(name, region);
}

function fold(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const PLACE_RULES = [...REGION_NAMES.entries()]
  .map(([name, region]) => [fold(name), region])
  .filter(([name]) => name.length >= 4)
  .sort((a, b) => b[0].length - a[0].length);

const HISTORICAL_PLACE_RULES = HISTORICAL_RULES.map(([name, region]) => [fold(name), region])
  .filter(([name]) => name.length >= 4)
  .sort((a, b) => b[0].length - a[0].length);

const PLACE_LOOKUP = new Map(PLACE_RULES);

function containsWord(haystack, needle) {
  return haystack.includes(` ${needle} `);
}

// The region for a name, by exact place first, then by the longest place name
// it mentions ("Republic of Georgia" finds Georgia), then by historical rules.
export function regionForName(name) {
  const folded = fold(shortName({ name }));
  if (!folded) return "";
  const exact = PLACE_LOOKUP.get(folded);
  if (exact) return exact;

  const padded = ` ${folded} `;
  for (const [place, region] of PLACE_RULES) {
    if (containsWord(padded, place)) return region;
  }
  for (const [place, region] of HISTORICAL_PLACE_RULES) {
    if (containsWord(padded, place)) return region;
  }
  return "";
}

// The region of one flag record, or "" when the flag does not belong to a place
// (organizations, pride flags, and historical states the rules do not know).
export function flagRegion(flag) {
  if (!flag) return "";
  const country = subdivisionCountry(flag);
  if (country) {
    const region = REGION_NAMES.get(country) || PLACE_LOOKUP.get(fold(country));
    if (region) return region;
  }
  return regionForName(flag.name);
}

export function filterFlagsByRegion(flags, region) {
  if (!region || !REGION_VALUES.includes(region)) return [...flags];
  return flags.filter((flag) => flagRegion(flag) === region);
}

export function regionCounts(flags) {
  const counts = Object.fromEntries(REGION_VALUES.map((region) => [region, 0]));
  for (const flag of flags) {
    const region = flagRegion(flag);
    if (region in counts) counts[region] += 1;
  }
  return counts;
}
