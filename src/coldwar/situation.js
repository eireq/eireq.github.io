// The curated half of the cold war map: who is on whose side, where the
// flashpoints are, and where the hardware sits. Everything here is hand-written
// and dated; the live half is public/data/coldwar-feed.json, refreshed by
// .github/workflows/coldwar-feed.yml.
//
// Country keys are Natural Earth ADM0_A3 codes, which is what the bundled
// public/data/ne_110m_admin_0_countries.geojson uses.

export const DATA_VERSION = "2026-12-28";

export const BLOCS = [
  {
    id: "west",
    name: "the west",
    short: "west",
    color: "#4d9dff",
    dark: "#1d4f8f",
    line: "washington, brussels, and everyone who signed the same paperwork",
    blurb:
      "an alliance that spends four decades arguing about burden-sharing and then, when it matters, ships the artillery anyway.",
  },
  {
    id: "axis",
    name: "the axis",
    short: "axis",
    color: "#ff5a5f",
    dark: "#8f2026",
    line: "moscow, beijing, tehran, pyongyang, and their various dependants",
    blurb:
      "four governments with four different grievances and one shared interest in the west having a worse century than they do.",
  },
  {
    id: "swing",
    name: "the swing",
    short: "swing",
    color: "#ffc75a",
    dark: "#8f6a15",
    line: "the countries both sides keep flying out to",
    blurb:
      "not neutral, just expensive. they sell to everyone, vote with whoever is paying, and are the actual deciders of most un votes.",
  },
  {
    id: "neutral",
    name: "declared neutral",
    short: "neutral",
    color: "#8e9bb0",
    dark: "#3d4757",
    line: "the ones with a legal opinion and a mountain range",
    blurb:
      "neutrality is a policy, not a personality. some of them also have a suspicious amount of gold in a vault.",
  },
  {
    id: "contested",
    name: "contested",
    short: "contested",
    color: "#c86bff",
    dark: "#5f2f80",
    line: "the places where the argument is the border",
    blurb:
      "sovereignty is disputed, so the fill is hatched and the labels get careful. someone's map is always wrong here.",
  },
];

export const BLOC_BY_ID = Object.fromEntries(BLOCS.map((bloc) => [bloc.id, bloc]));

// status drives the border style and the editorial label.
//   core       the ones who wrote the doctrine
//   member     full alliance member
//   ally       full member of the axis, with a treaty
//   partner    aligned, not treaty-bound
//   candidate  wants in, waits at the door
//   client     dependent on a patron for money or guns
//   vassal     dependent on a patron and cannot leave
//   contested  sovereignty disputed
//   fence      sells to both sides
//   hedging    one foot in each camp, loudly
//   wildcard   nobody can predict the vote
//   pariah     sanctioned to the point of being a case study
export const COUNTRIES = {
  USA: { bloc: "west", status: "core", note: "still the only country that can put a carrier anywhere and a sanction on anyone. in the last week it struck cuba overnight and dared the island to respond, which is the sort of thing the alliance spends the next month explaining.", tags: ["nato", "chips", "bases"] },
  GBR: { bloc: "west", status: "core", note: "post-brexit britain found its role: the loudest european voice on ukraine and the least sentimental about escalation.", tags: ["nato", "nuclear"] },
  FRA: { bloc: "west", status: "core", note: "wants european strategic autonomy, keeps selling to whoever pays, and is the only eu nuclear power with an opinion about it.", tags: ["nato", "nuclear"] },
  DEU: { bloc: "west", status: "core", note: "the country that spent thirty years saying gas was trade and had to rebuild an army in a fiscal quarter.", tags: ["nato", "energy"] },
  ITA: { bloc: "west", status: "member", note: "nato's mediterranean flank, permanently distracted by its own elections.", tags: ["nato"] },
  CAN: { bloc: "west", status: "core", note: "quietly does the arctic, the signals, and the awkward conversations with washington.", tags: ["nato", "arctic"] },
  NLD: { bloc: "west", status: "core", note: "one company in one town makes the machines that make the chips. it is now a strategic asset with a housing shortage.", tags: ["nato", "chips"] },
  BEL: { bloc: "west", status: "core", note: "hosts nato headquarters and the eu, and is therefore where every argument is held.", tags: ["nato"] },
  LUX: { bloc: "west", status: "core", note: "small, rich, and the reason a lot of russian money has a european address.", tags: ["nato"] },
  DNK: { bloc: "west", status: "member", note: "baltic approaches, greenland, and a sudden interest in not being a small country about it.", tags: ["nato", "arctic"] },
  NOR: { bloc: "west", status: "member", note: "shares a border with russia and a gas pipeline with everyone else. both are strategic now.", tags: ["nato", "energy", "arctic"] },
  ISL: { bloc: "west", status: "member", note: "no army, excellent location. the giuk gap is why anyone answers the phone.", tags: ["nato", "arctic"] },
  PRT: { bloc: "west", status: "member", note: "atlantic staging, azores runways, and a navy that has been doing this since before nato existed.", tags: ["nato"] },
  ESP: { bloc: "west", status: "member", note: "rota and morón, and a government that would rather talk about anything else.", tags: ["nato"] },
  IRL: { bloc: "west", status: "partner", note: "military neutral, politically western, and the undersea cables run right past it.", tags: ["cables"] },
  GRC: { bloc: "west", status: "member", note: "the aegean argument with turkey is older than the cold war and will outlast this one.", tags: ["nato"] },
  POL: { bloc: "west", status: "core", note: "went from sceptic to the most serious army in the region in about four years. hosts the eastern logistics spine.", tags: ["nato", "bases"] },
  CZE: { bloc: "west", status: "member", note: "runs the ammunition-buying consortium and takes the russian sabotage campaign personally.", tags: ["nato"] },
  SVK: { bloc: "west", status: "member", note: "nato member, eu member, and a government that keeps testing how far both of those go. fico was in the kremlin again this week criticising eu sanctions while russian missiles were landing in ukraine.", tags: ["nato"] },
  HUN: { bloc: "west", status: "member", note: "veto inside the room, gas contract outside it. the bloc's permanent awkward uncle.", tags: ["nato", "energy"] },
  ROU: { bloc: "west", status: "member", note: "black sea coast, deveselu interceptors, and grain that has to get out somehow.", tags: ["nato", "bases"] },
  BGR: { bloc: "west", status: "member", note: "black sea, soviet-era ammunition it can still sell, and a long argument about who owns the refineries.", tags: ["nato", "energy"] },
  HRV: { bloc: "west", status: "member", note: "adriatic ports and a memory of what happened the last time borders moved here.", tags: ["nato"] },
  SVN: { bloc: "west", status: "member", note: "small, alpine, and the place where the balkans meets the eu budget.", tags: ["nato"] },
  ALB: { bloc: "west", status: "member", note: "hosts a nato airbase at kuçovë that got a lot more interesting after 2022.", tags: ["nato", "bases"] },
  MNE: { bloc: "west", status: "member", note: "adriatic, nato, and a coastline every russian yacht broker knows.", tags: ["nato"] },
  MKD: { bloc: "west", status: "member", note: "changed its name to join two clubs. both are now the point.", tags: ["nato"] },
  EST: { bloc: "west", status: "member", note: "the country most likely to be first, and therefore the one with the most serious cyber defence in europe.", tags: ["nato", "cyber"] },
  LVA: { bloc: "west", status: "member", note: "a large russian-speaking minority, a short border, and no illusions.", tags: ["nato"] },
  LTU: { bloc: "west", status: "member", note: "the suwałki gap runs through it. everyone's war games start here.", tags: ["nato"] },
  FIN: { bloc: "west", status: "member", note: "spent eighty years neutral, joined nato in three months, and brought the artillery. this week a russian missile came down on its territory and putin rang to apologise, which is not a normal tuesday.", tags: ["nato", "arctic"] },
  SWE: { bloc: "west", status: "member", note: "two centuries of non-alignment ended by a single phone call. gotland is the reason.", tags: ["nato", "arctic"] },
  TUR: { bloc: "west", status: "member", note: "in the alliance, buys from the other one, and controls the strait that decides whether the black sea fleet exists.", tags: ["nato", "chokepoint"] },
  JPN: { bloc: "west", status: "core", note: "doubled defence spending, bought tomahawks, and stopped pretending the constitution settles the question.", tags: ["bases", "chips"] },
  KOR: { bloc: "west", status: "core", note: "hosts the tripwire, makes the ships, and sells artillery to countries that used to buy russian.", tags: ["bases", "chips"] },
  AUS: { bloc: "west", status: "core", note: "aukus, pine gap, and a submarine programme that is mostly a scheduling problem.", tags: ["aukus", "bases"] },
  NZL: { bloc: "west", status: "partner", note: "still nuclear-free, still in five eyes, still not joining aukus pillar one.", tags: ["intel"] },
  ISR: { bloc: "west", status: "partner", note: "the region's most capable air force and the west's most awkward dependency. killed hezbollah's military commander south of beirut this week and is still counting gaza's dead at 75,000.", tags: ["bases"] },
  SAU: { bloc: "swing", status: "hedging", note: "sells oil to asia, buys weapons from the west, talks to everyone, and prices in yuan when it feels like it.", tags: ["energy", "chokepoint"] },
  ARE: { bloc: "swing", status: "hedging", note: "the gulf's logistics hub and the west's least sentimental partner. also china's favourite port in the region.", tags: ["energy", "chips"] },
  QAT: { bloc: "swing", status: "hedging", note: "hosts the biggest us airbase in the region and a gas field it shares with iran.", tags: ["energy", "bases"] },
  KWT: { bloc: "west", status: "partner", note: "camp arifjan, a lot of oil, and a parliament that argues about all of it.", tags: ["bases", "energy"] },
  BHR: { bloc: "west", status: "partner", note: "the fifth fleet's home port. small island, enormous parking lot.", tags: ["bases"], dot: [50.55, 26.03] },
  JOR: { bloc: "west", status: "partner", note: "a border with everyone difficult, a refugee population the size of a city, and a very quiet security relationship.", tags: ["bases"] },
  EGY: { bloc: "swing", status: "hedging", note: "suez, wheat, and an arms bill paid by three different currencies from three different camps.", tags: ["chokepoint", "energy"] },
  MAR: { bloc: "swing", status: "hedging", note: "buys from washington, beijing, and ankara at once, and gets away with it.", tags: ["trade"] },
  IND: { bloc: "swing", status: "fence", note: "buys russian oil at a discount, buys western chips at full price, and refuses to pick a side while picking both.", tags: ["energy", "chips", "quad"] },
  BRA: { bloc: "swing", status: "fence", note: "chairs the global south's talking shop, trades with china more than with anyone, and calls it non-alignment.", tags: ["trade"] },
  ZAF: { bloc: "swing", status: "fence", note: "brics member, icj plaintiff, and a navy that keeps hosting russian and chinese exercises.", tags: ["trade"] },
  MEX: { bloc: "west", status: "partner", note: "usmca, near-shoring, and a president who keeps the relationship at arm's length.", tags: ["trade"] },
  COL: { bloc: "west", status: "partner", note: "nato global partner, washington's oldest latin american friend, and a very long border with a country it does not control.", tags: ["trade"] },
  ARG: { bloc: "swing", status: "hedging", note: "lithium, soy, the imf, and a government that keeps re-deciding which camp it dislikes less.", tags: ["trade"] },
  CHL: { bloc: "swing", status: "hedging", note: "the world's copper and a chunk of its lithium. whoever gets the offtake gets the leverage.", tags: ["trade"] },
  VEN: { bloc: "axis", status: "client", note: "sanctioned, oil-rich, and propped up by loans and cargo ships from the other side.", tags: ["energy"] },
  CUB: { bloc: "axis", status: "client", note: "bombed by washington on 28 december over an alleged drone and missile programme, and cutting diplomatic ties in response. the original client state, still hosting listening posts and still short of fuel.", tags: ["intel"] },
  NIC: { bloc: "axis", status: "client", note: "small, sanctioned, and the only country in the americas that reliably votes the other way.", tags: [] },
  RUS: { bloc: "axis", status: "core", note: "the aggressor. a war economy, a discount on its own oil, and a demographic cliff it keeps walking towards. this week it apologised to finland for a missile that landed on the wrong side of the border and called it a technical malfunction.", tags: ["nuclear", "energy", "sanctions"] },
  BLR: { bloc: "axis", status: "vassal", note: "one man's survival depends on moscow's. hosts the missiles and the migration pressure.", tags: ["nuclear", "bases"] },
  CHN: { bloc: "axis", status: "core", note: "the enabler. buys the oil, sells the machine tools, and calls it a peace plan.", tags: ["chips", "trade", "bases"] },
  IRN: { bloc: "axis", status: "ally", note: "drones to moscow, oil to beijing, and a nuclear programme that is the only thing anyone negotiates about.", tags: ["nuclear", "energy", "chokepoint"] },
  PRK: { bloc: "axis", status: "ally", note: "sells shells and labour, gets fuel and technology, and is the one member of the axis with an actual army in the fight.", tags: ["nuclear", "bases"] },
  SYR: { bloc: "swing", status: "wildcard", note: "new government, old bases, and two foreign armies that have not decided whether to leave.", tags: ["bases"] },
  MLI: { bloc: "axis", status: "client", note: "kicked out the french, invited in the wagner successor, and now pays for it in mineral rights.", tags: ["sahel"] },
  BFA: { bloc: "axis", status: "client", note: "coup followed by coup, and the same arrangement with the same company under a new name.", tags: ["sahel"] },
  NER: { bloc: "axis", status: "client", note: "holds the uranium europe needs and told europe to leave. the maths is not comfortable.", tags: ["sahel", "energy"] },
  SDN: { bloc: "swing", status: "wildcard", note: "two armies, one country, and a red sea coast both sides want a port on.", tags: ["sahel"] },
  KAZ: { bloc: "swing", status: "hedging", note: "exports oil through russia, sells uranium to the west, and hosts both countries' launch agreements.", tags: ["energy"] },
  UZB: { bloc: "swing", status: "hedging", note: "the region's connector. everyone's railway and nobody's ally.", tags: ["trade"] },
  TKM: { bloc: "neutral", status: "fence", note: "un-recognised neutrality, a lot of gas, and a border with a country that has invaded two neighbours.", tags: ["energy"] },
  KGZ: { bloc: "swing", status: "hedging", note: "hosts a russian airbase, trades with china, and takes money from both.", tags: ["bases"] },
  TJK: { bloc: "axis", status: "client", note: "the russian 201st division is stationed there. that is the whole foreign policy.", tags: ["bases"] },
  MNG: { bloc: "swing", status: "fence", note: "between two giants, selling minerals to a third, and very careful about its neighbours.", tags: ["trade"] },
  ARM: { bloc: "swing", status: "wildcard", note: "was moscow's ally, lost a war moscow did not help with, and is now buying indian and french hardware.", tags: ["trade"] },
  AZE: { bloc: "swing", status: "hedging", note: "gas to europe, arms from turkey and israel, and a border it settled by force.", tags: ["energy"] },
  GEO: { bloc: "swing", status: "contested", note: "wants the eu, has russian troops in two provinces, and a government that keeps changing its mind.", tags: ["contested"] },
  MDA: { bloc: "west", status: "candidate", note: "eu candidate with a russian-staffed breakaway strip and a gas bill used as a weapon.", tags: ["contested", "energy"] },
  UKR: { bloc: "west", status: "contested", note: "fighting the war this whole map is about, and the only country here whose survival is an open question.", tags: ["war", "contested"] },
  TWN: { bloc: "west", status: "contested", note: "makes the chips everyone needs and is the flashpoint nobody wants to price in.", tags: ["chips", "contested"] },
  PHL: { bloc: "west", status: "partner", note: "reopened the bases, gets harassed at sea, and is the treaty ally closest to the shooting.", tags: ["bases", "contested"] },
  VNM: { bloc: "swing", status: "hedging", note: "called it a bamboo diplomacy: buyers from everywhere, a border with the one country it cannot afford to annoy.", tags: ["trade"] },
  IDN: { bloc: "swing", status: "fence", note: "non-aligned by charter, nickel by export, and the strait that decides asian trade.", tags: ["chokepoint", "trade"] },
  MYS: { bloc: "swing", status: "hedging", note: "malacca traffic, chinese investment, and a south china sea claim it would rather not discuss.", tags: ["chokepoint"] },
  SGP: { bloc: "swing", status: "hedging", note: "the west's favourite asian port and china's favourite asian bank. both are true at once.", tags: ["chips", "chokepoint"], dot: [103.85, 1.29] },
  THA: { bloc: "swing", status: "hedging", note: "us treaty ally that coups and buys chinese submarines. the definition of hedging.", tags: ["trade"] },
  KHM: { bloc: "axis", status: "client", note: "the ream naval base was rebuilt with chinese money and is now chinese-usable.", tags: ["bases"] },
  LAO: { bloc: "axis", status: "client", note: "a railway to china, a debt to china, and very little leverage left.", tags: ["trade"] },
  MMR: { bloc: "axis", status: "pariah", note: "a junta at war with its own population, armed and bankrolled from the north.", tags: ["sanctions"] },
  PAK: { bloc: "swing", status: "fence", note: "chinese ports, american history, and a nuclear arsenal nobody sanctions anymore.", tags: ["nuclear", "chips"] },
  BGD: { bloc: "swing", status: "hedging", note: "garment exports to the west, infrastructure loans from the east, and a very short runway of options.", tags: ["trade"] },
  LKA: { bloc: "swing", status: "hedging", note: "went bankrupt, got rescued by beijing and the imf at the same time, and is still sorting out the harbour.", tags: ["trade"] },
  NPL: { bloc: "swing", status: "fence", note: "between two nuclear powers, selling hydropower to one and labour to the other.", tags: ["trade"] },
  AFG: { bloc: "axis", status: "pariah", note: "recognised by nobody, useful to everyone, and the source of the region's cheapest heroin.", tags: ["sanctions"] },
  SAH: { bloc: "contested", status: "contested", note: "a territory with a wall through it and two governments, one of which sits in exile.", tags: ["contested"] },
  PSX: { bloc: "west", status: "contested", note: "the argument that keeps the region's alliances from ever fully lining up.", tags: ["contested"] },
  KOS: { bloc: "west", status: "contested", note: "recognised by half the world, patrolled by nato, and the reason serbia is not in the eu.", tags: ["contested", "bases"] },
  SRB: { bloc: "swing", status: "fence", note: "eu candidate, russian gas contract, chinese steel plant, and a memory it will not let go of.", tags: ["energy"] },
  BIH: { bloc: "west", status: "candidate", note: "one country, two entities, three presidents, and a secessionist who keeps testing it.", tags: ["contested"] },
  CHE: { bloc: "neutral", status: "fence", note: "neutral, armed to the teeth, and now freezing russian assets like everyone else.", tags: ["sanctions"] },
  AUT: { bloc: "neutral", status: "fence", note: "constitutionally neutral, still buying russian gas until recently, and hosting un offices.", tags: ["energy"] },
  TUN: { bloc: "swing", status: "wildcard", note: "one man's rule, an imf deal he refuses, and a coastline europe pays to patrol.", tags: ["trade"] },
  LBY: { bloc: "swing", status: "wildcard", note: "two governments, one oil company, and russian and turkish troops in different corners.", tags: ["energy", "bases"] },
  NGA: { bloc: "swing", status: "hedging", note: "oil, a coup belt on three sides, and a security partnership it keeps renegotiating.", tags: ["energy"] },
  ETH: { bloc: "swing", status: "hedging", note: "a dam upstream of egypt, a port deal with a breakaway region, and brics membership.", tags: ["energy"] },
  SOM: { bloc: "swing", status: "wildcard", note: "a red sea coast, a piracy problem, and a naval base deal with turkey.", tags: ["chokepoint"] },
  DJI: { bloc: "swing", status: "hedging", note: "the only country on earth hosting american, chinese, french, japanese, and italian bases at once.", tags: ["bases"] },
  ERI: { bloc: "axis", status: "client", note: "sanctioned, isolated, and the only red sea port willing to host the russian navy.", tags: ["bases"] },
  YEM: { bloc: "axis", status: "contested", note: "a government in exile and a movement with missiles that close a shipping lane on a whim.", tags: ["chokepoint", "contested"] },
  GRL: { bloc: "west", status: "contested", note: "denmark's, but the arctic's, and the rare earths make it everyone's problem.", tags: ["arctic", "contested"] },
  ATA: { bloc: "neutral", status: "fence", note: "no government, a treaty, and more strategic interest than any other continent.", tags: ["arctic"] },
};

// Countries the 110m outline does not draw, so they get a dot instead.
export const DOT_COUNTRIES = Object.entries(COUNTRIES)
  .filter(([, entry]) => entry.dot)
  .map(([code, entry]) => ({ code, ...entry, latlng: [entry.dot[1], entry.dot[0]] }));

export const FLASHPOINTS = [
  {
    id: "ukraine",
    name: "ukraine",
    latlng: [48.6, 37.6],
    zoom: 5,
    severity: 5,
    since: "2022-02-24",
    line: "the war the rest of the map is organised around",
    blurb:
      "russia is still hitting the grid every few nights, kyiv is dark again, and zelensky is warning of a massed strike of around seventy missiles before new year. a holiday ceasefire was agreed for 30 december, along with a pow swap of 700; nobody on either side sounds like they expect it to hold.",
    watch: ["whether the new year ceasefire survives", "the 700-prisoner swap on 30 december", "a russian missile that came down in finland", "whether the front freezes"],
  },
  {
    id: "taiwan",
    name: "taiwan strait",
    latlng: [24.2, 119.5],
    zoom: 6,
    severity: 5,
    since: "1949",
    line: "the flashpoint with a supply chain attached",
    blurb:
      "beijing says it will take the island, taipei says it already governs itself, and every advanced economy has quietly priced in the disruption.",
    watch: ["large-scale exercises", "chip export controls", "arms packages", "whether anyone still says strategic ambiguity"],
  },
  {
    id: "baltic",
    name: "baltic states",
    latlng: [57.2, 25.3],
    zoom: 6,
    severity: 4,
    since: "1991",
    line: "the part of nato most likely to be tested first",
    blurb:
      "short borders, large russian-speaking minorities, and a suwałki corridor that everyone has war-gamed and nobody wants to find out about.",
    watch: ["gps jamming", "sabotage of cables", "shadow fleet traffic", "border incidents"],
  },
  {
    id: "scs",
    name: "south china sea",
    latlng: [10.7, 115.0],
    zoom: 5,
    severity: 4,
    since: "2013",
    line: "the sea that is mostly an argument",
    blurb:
      "dredged reefs with runways, coast guard ships playing chicken, and a tribunal ruling that one side treats as a suggestion.",
    watch: ["water cannon incidents", "reef construction", "philippine resupply runs", "fishing fleet surges"],
  },
  {
    id: "korea",
    name: "korean dmz",
    latlng: [38.2, 127.2],
    zoom: 7,
    severity: 3,
    since: "1953",
    line: "a ceasefire that has never been a peace",
    blurb:
      "artillery within range of a capital, a nuclear programme that stopped pretending, and soldiers who now fight in someone else's war.",
    watch: ["missile tests", "troop deployments abroad", "border loudspeakers", "whether washington still answers"],
  },
  {
    id: "hormuz",
    name: "persian gulf",
    latlng: [26.4, 56.3],
    zoom: 6,
    severity: 4,
    since: "1980",
    line: "twenty percent of the world's oil in one lane",
    blurb:
      "tankers, drones, mines, and a strait that is 33 kilometres wide at the narrowest point it matters.",
    watch: ["tanker seizures", "drone attacks on shipping", "iranian enrichment", "gulf air defence"],
  },
  {
    id: "levant",
    name: "levant",
    latlng: [32.6, 35.6],
    zoom: 7,
    severity: 5,
    since: "1948",
    line: "the region where every alliance has a caveat",
    blurb:
      "israel killed hezbollah's military commander in a strike south of beirut, and the group has been blocking the airport road since. gaza's health ministry now counts 75,000 dead. syria's new government is still deciding which foreign armies it inherited.",
    watch: ["hezbollah's retaliation", "whether the lebanon strike campaign restarts", "gaza ceasefire terms", "saudi normalisation"],
  },
  {
    id: "redsea",
    name: "red sea",
    latlng: [13.6, 42.4],
    zoom: 5,
    severity: 4,
    since: "2023-11",
    line: "the shipping lane with a militia on the coast",
    blurb:
      "houthi missiles turned a route into a war-risk premium, so the containers went around africa and the insurance went up.",
    watch: ["attacks on shipping", "suez traffic", "coalition strikes", "cable damage"],
  },
  {
    id: "sahel",
    name: "sahel",
    latlng: [15.0, 1.0],
    zoom: 5,
    severity: 4,
    since: "2020",
    line: "where the west lost and the other side moved in",
    blurb:
      "coups in a row, french troops escorted out, and a russian security company holding mineral concessions in exchange for staying.",
    watch: ["junta elections", "uranium and gold offtake", "attacks on capitals", "migration routes"],
  },
  {
    id: "sudan",
    name: "sudan",
    latlng: [15.5, 32.5],
    zoom: 6,
    severity: 5,
    since: "2023-04",
    line: "the war nobody put on a map",
    blurb:
      "two armies, millions displaced, a famine the un keeps re-declaring, and outside patrons arming both sides.",
    watch: ["el fasher", "port sudan", "uae and russian involvement", "famine classification"],
  },
  {
    id: "balkans",
    name: "western balkans",
    latlng: [44.0, 18.5],
    zoom: 6,
    severity: 3,
    since: "1995",
    line: "the european frozen conflict that keeps unfreezing",
    blurb:
      "a serbian government balancing three patrons, a bosnian serb leadership testing secession, and kosovo's north occasionally on fire.",
    watch: ["republika srpska legislation", "kosovo police deployments", "eu accession", "russian money"],
  },
  {
    id: "belarus",
    name: "belarus border",
    latlng: [53.2, 26.4],
    zoom: 6,
    severity: 3,
    since: "2021",
    line: "the hybrid front",
    blurb:
      "migrants pushed at the polish border, balloons and drones sent over it, and tactical nuclear weapons parked inside it.",
    watch: ["border pressure", "balloon incursions", "nuclear storage site", "whether the army is ever used"],
  },
  {
    id: "moldova",
    name: "moldova",
    latlng: [47.2, 29.0],
    zoom: 7,
    severity: 3,
    since: "1992",
    line: "the smallest country with the largest amount of leverage pointed at it",
    blurb:
      "eu candidate, russian troops in transnistria, and a gas supply that has been used as a threat twice.",
    watch: ["energy contracts", "election interference", "transnistria's power plant", "eu accession chapter"],
  },
  {
    id: "arctic",
    name: "high north",
    latlng: [74.0, 10.0],
    zoom: 3,
    severity: 3,
    since: "2007",
    line: "the cold war's original sea",
    blurb:
      "ice that is leaving, rare earths that are arriving, and a northern sea route that moscow thinks is its own.",
    watch: ["greenland's minerals", "svalbard rules", "northern sea route traffic", "cable landings"],
  },
  {
    id: "guyana",
    name: "essequibo",
    latlng: [6.4, -58.6],
    zoom: 6,
    severity: 3,
    since: "1899",
    line: "the border dispute nobody expected to matter",
    blurb:
      "guyana found oil, venezuela found a referendum, and the icj found itself with a case and no enforcement.",
    watch: ["offshore blocks", "referendum language", "us and uk signals", "border deployments"],
  },
  {
    id: "caribbean",
    name: "caribbean",
    latlng: [21.5, -79.5],
    zoom: 5,
    severity: 5,
    since: "1959",
    line: "the hemisphere's oldest standoff, and the newest strike",
    blurb:
      "the us bombed cuba overnight on 28 december, calling the island a direct threat and its drone and missile programme the reason. cuba is cutting diplomatic ties, the airlines have stopped flying, and the un security council has been asked for an emergency session. haiti still has no government worth the name.",
    watch: ["whether this stops at one night", "cuba's response", "congress and the war powers vote", "havana's russian and chinese signals"],
  },
  {
    id: "cyber",
    name: "the networks",
    latlng: [50.0, 15.0],
    zoom: 3,
    severity: 4,
    since: "2007",
    line: "the front with no border and no casualties to count",
    blurb:
      "ransomware against hospitals, sabotage of rail and ports, and an undersea cable network that is guarded by almost nothing.",
    watch: ["critical infrastructure attacks", "cable cuts", "election interference", "attribution statements"],
  },
];

export const BASES = [
  { name: "Ramstein", country: "DEU", operator: "USA", kind: "air", latlng: [49.44, 7.6], note: "the logistics hub for everything the us moves east." },
  { name: "RAF Lakenheath", country: "GBR", operator: "USA", kind: "air", latlng: [52.41, 0.56], note: "the only us nuclear-capable fighter wing in europe, allegedly." },
  { name: "Rota", country: "ESP", operator: "USA", kind: "naval", latlng: [36.64, -6.35], note: "destroyers pointed at the mediterranean and the atlantic at once." },
  { name: "Aviano", country: "ITA", operator: "USA", kind: "air", latlng: [46.03, 12.6], note: "the shortest flight to the balkans and the black sea." },
  { name: "Sigonella", country: "ITA", operator: "USA", kind: "air", latlng: [37.4, 14.92], note: "suez-to-gibraltar air cover." },
  { name: "Incirlik", country: "TUR", operator: "USA/TUR", kind: "air", latlng: [37.0, 35.42], note: "shared, negotiated every few years, and worth the argument." },
  { name: "Al Udeid", country: "QAT", operator: "USA", kind: "air", latlng: [25.11, 51.32], note: "centcom's forward headquarters." },
  { name: "Camp Arifjan", country: "KWT", operator: "USA", kind: "ground", latlng: [28.94, 48.1], note: "the army's staging point for anything gulf-shaped." },
  { name: "NSA Bahrain", country: "BHR", operator: "USA", kind: "naval", latlng: [26.21, 50.61], note: "fifth fleet, and the reason hormuz is a us navy problem." },
  { name: "Camp Humphreys", country: "KOR", operator: "USA", kind: "ground", latlng: [36.96, 127.03], note: "the biggest overseas us base, an hour from the border." },
  { name: "Kadena", country: "JPN", operator: "USA", kind: "air", latlng: [26.36, 127.77], note: "the runway that covers taiwan without saying so." },
  { name: "Yokosuka", country: "JPN", operator: "USA", kind: "naval", latlng: [35.29, 139.67], note: "the seventh fleet's home port." },
  { name: "Andersen", country: "GUM", operator: "USA", kind: "air", latlng: [13.58, 144.92], note: "bombers within range of everything and nobody's range." },
  { name: "Diego Garcia", country: "IOT", operator: "USA/GBR", kind: "air/naval", latlng: [-7.31, 72.41], note: "the base everyone pretends not to notice." },
  { name: "Lemonnier", country: "DJI", operator: "USA", kind: "air", latlng: [11.55, 43.15], note: "drones over the red sea and the sahel." },
  { name: "Camp Bondsteel", country: "KOS", operator: "USA", kind: "ground", latlng: [42.36, 21.25], note: "kfor's biggest base, still there thirty years on." },
  { name: "Powidz", country: "POL", operator: "USA", kind: "ground", latlng: [52.38, 17.85], note: "the armour depot that makes the eastern flank arithmetic work." },
  { name: "Kuçovë", country: "ALB", operator: "NATO", kind: "air", latlng: [40.77, 19.9], note: "rebuilt from a soviet-era airfield into nato's balkan ramp." },
  { name: "Deveselu", country: "ROU", operator: "NATO", kind: "missile defence", latlng: [44.0, 24.0], note: "aegis ashore. moscow calls it an offensive system and means it." },
  { name: "Kaliningrad", country: "RUS", operator: "RUS", kind: "missile/air", latlng: [54.7, 20.5], note: "an exclave full of missiles, between two nato members." },
  { name: "Tartus", country: "SYR", operator: "RUS", kind: "naval", latlng: [34.9, 35.87], note: "russia's only mediterranean repair yard, on a lease nobody has confirmed." },
  { name: "Hmeimim", country: "SYR", operator: "RUS", kind: "air", latlng: [35.4, 35.95], note: "the air base that made moscow a middle eastern power." },
  { name: "Gyumri", country: "ARM", operator: "RUS", kind: "ground", latlng: [40.79, 43.85], note: "the 102nd base, in a country that has stopped being grateful." },
  { name: "Kant", country: "KGZ", operator: "RUS", kind: "air", latlng: [42.85, 74.85], note: "central asian air cover, paid for in debt relief." },
  { name: "Engels", country: "RUS", operator: "RUS", kind: "air", latlng: [51.48, 46.2], note: "the strategic bomber base that ukrainian drones keep visiting." },
  { name: "Olenya", country: "RUS", operator: "RUS", kind: "air", latlng: [68.15, 33.46], note: "arctic bomber base, above the range of most things." },
  { name: "Vladivostok", country: "RUS", operator: "RUS", kind: "naval", latlng: [43.1, 131.9], note: "the pacific fleet, and the port china would like access to." },
  { name: "Djibouti (PLA)", country: "DJI", operator: "CHN", kind: "naval", latlng: [11.59, 43.05], note: "china's first overseas base, four kilometres from the american one." },
  { name: "Fiery Cross Reef", country: "SCS", operator: "CHN", kind: "air/naval", latlng: [9.55, 112.9], note: "a reef with a runway, a harbour, and a very loud claim." },
  { name: "Subi Reef", country: "SCS", operator: "CHN", kind: "air", latlng: [10.92, 114.08], note: "the largest of the built-up features." },
  { name: "Yulin", country: "CHN", operator: "CHN", kind: "naval", latlng: [18.22, 109.68], note: "the submarine base behind the south china sea claim." },
  { name: "Ream", country: "KHM", operator: "CHN", kind: "naval", latlng: [10.5, 103.6], note: "rebuilt with chinese money, open to chinese warships." },
  { name: "Bandar Abbas", country: "IRN", operator: "IRN", kind: "naval", latlng: [27.15, 56.21], note: "the irgc's fast boats live here, at the narrow end of hormuz." },
  { name: "Akrotiri", country: "CYP", operator: "GBR", kind: "air", latlng: [34.59, 32.99], note: "sovereign base area, and the launch point for most levant air operations." },
];

export const ALLIANCES = [
  { from: "USA", to: "BEL", kind: "nato", label: "nato command" },
  { from: "BEL", to: "POL", kind: "nato", label: "eastern flank" },
  { from: "BEL", to: "EST", kind: "nato", label: "enhanced forward presence" },
  { from: "BEL", to: "FIN", kind: "nato", label: "newest members" },
  { from: "BEL", to: "TUR", kind: "nato", label: "southern flank" },
  { from: "USA", to: "JPN", kind: "bilateral", label: "security treaty" },
  { from: "USA", to: "KOR", kind: "bilateral", label: "mutual defence" },
  { from: "USA", to: "PHL", kind: "bilateral", label: "edsa sites" },
  { from: "USA", to: "AUS", kind: "aukus", label: "aukus pillar i" },
  { from: "GBR", to: "AUS", kind: "aukus", label: "aukus submarines" },
  { from: "USA", to: "IND", kind: "quad", label: "quad, carefully" },
  { from: "CHN", to: "RUS", kind: "axis", label: "no limits, sort of" },
  { from: "RUS", to: "PRK", kind: "axis", label: "shells for fuel" },
  { from: "RUS", to: "IRN", kind: "axis", label: "drones for tech" },
  { from: "CHN", to: "IRN", kind: "axis", label: "oil for everything" },
  { from: "RUS", to: "BLR", kind: "axis", label: "union state" },
  { from: "CHN", to: "PAK", kind: "axis", label: "cpec" },
  { from: "CHN", to: "MMR", kind: "axis", label: "arms and ports" },
  { from: "TUR", to: "AZE", kind: "bilateral", label: "one nation, two states" },
  { from: "ISR", to: "AZE", kind: "bilateral", label: "drones and intelligence" },
  { from: "RUS", to: "MLI", kind: "axis", label: "africa corps" },
  { from: "RUS", to: "NER", kind: "axis", label: "africa corps" },
  { from: "CHN", to: "SRB", kind: "trade", label: "steel and loans" },
];

export const CHOKEPOINTS = [
  { name: "hormuz", latlng: [26.57, 56.25], share: "20% of oil", note: "iran can close it. iran cannot eat if it does." },
  { name: "bab el-mandeb", latlng: [12.58, 43.33], share: "12% of trade", note: "a militia on one shore with anti-ship missiles." },
  { name: "suez", latlng: [30.02, 32.58], share: "10% of trade", note: "the shortcut that turned into a war-risk zone." },
  { name: "malacca", latlng: [2.5, 101.5], share: "30% of trade", note: "china's oil lifeline and india's front door." },
  { name: "taiwan strait", latlng: [24.5, 119.0], share: "half of container ships", note: "the one closure nobody has a plan for." },
  { name: "bosphorus", latlng: [41.12, 29.05], share: "black sea access", note: "one treaty, one turkey, and no way around." },
  { name: "danish straits", latlng: [56.0, 11.5], share: "russia's baltic exit", note: "nato can shut the baltic fleet in without firing." },
  { name: "gibraltar", latlng: [35.95, -5.6], share: "mediterranean gate", note: "two nato members and a lot of tanker traffic." },
  { name: "panama", latlng: [9.08, -79.68], share: "5% of trade", note: "drought, then a chinese port operator, then an american opinion." },
  { name: "kerch", latlng: [45.3, 36.5], share: "occupied", note: "the bridge that keeps getting hit." },
];

export const ECON_LINKS = [
  { from: "TWN", to: "USA", kind: "chips", label: "advanced logic", weight: 0.95 },
  { from: "NLD", to: "TWN", kind: "chips", label: "lithography", weight: 0.9 },
  { from: "CHN", to: "USA", kind: "rare earths", label: "magnets and gallium", weight: 0.85 },
  { from: "CHN", to: "DEU", kind: "trade", label: "the export model", weight: 0.8 },
  { from: "RUS", to: "CHN", kind: "energy", label: "discounted crude", weight: 0.9 },
  { from: "RUS", to: "IND", kind: "energy", label: "the other discount", weight: 0.75 },
  { from: "RUS", to: "HUN", kind: "energy", label: "residual pipeline gas", weight: 0.55 },
  { from: "SAU", to: "CHN", kind: "energy", label: "oil eastward", weight: 0.7 },
  { from: "QAT", to: "EU", kind: "energy", label: "lng replacement", weight: 0.65 },
  { from: "COD", to: "CHN", kind: "minerals", label: "cobalt", weight: 0.8 },
  { from: "CHL", to: "CHN", kind: "minerals", label: "lithium", weight: 0.7 },
  { from: "UKR", to: "EGY", kind: "grain", label: "wheat", weight: 0.6 },
  { from: "CHN", to: "PAK", kind: "loans", label: "belt and road", weight: 0.75 },
  { from: "IRN", to: "CHN", kind: "energy", label: "sanctioned crude", weight: 0.7 },
];

// Live feed sources the browser can call directly (they send a CORS header).
// Everything else is fetched by the scheduled action and lands in the snapshot.
//
// nyt world is here but its rolling coverage is not: the world feed carries a
// "Live Updates:" entry that the paper rewrites in place, which arrived at the
// top of the page as a headline with no story behind it. buildFeed drops those
// titles, so the real articles come through and the ticker does not.
export const LIVE_SOURCES = [
  {
    id: "kyivpost",
    name: "kyiv post",
    url: "https://www.kyivpost.com/feed",
    cors: true,
  },
  {
    id: "nyt",
    name: "nyt world",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
    cors: true,
  },
  {
    id: "straitstimes",
    name: "straits times",
    url: "https://www.straitstimes.com/news/world/rss.xml",
    cors: true,
  },
  {
    id: "dw",
    name: "dw world",
    url: "https://rss.dw.com/rdf/rss-en-world",
    cors: true,
  },
  {
    id: "fox",
    name: "fox world",
    url: "https://moxie.foxnews.com/google-publisher/world.xml",
    cors: true,
  },
  {
    id: "cna",
    name: "cna asia",
    url: "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml",
    cors: true,
  },
];

// Used by scripts/coldwar/fetch-feed.mjs. Server-side, so no CORS needed.
// Probed 2026-12-28: every url below answers 200 and has dated items from the
// last day or so. wsj's RSS still answers 200 but with January 2025 stories, so
// it is gone; ukrainska pravda's /rss/ is Ukrainian-only and never tagged, so it
// points at /eng/rss/ instead. state dept (403), cbc (fetch failed) and spiegel
// (no fresh items) were tried and left out.
export const SNAPSHOT_SOURCES = [
  // western wires and broadcasters
  { id: "bbc", name: "bbc world", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { id: "guardian", name: "guardian world", url: "https://www.theguardian.com/world/rss" },
  { id: "aljazeera", name: "al jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { id: "euronews", name: "euronews", url: "https://www.euronews.com/rss?level=theme&name=news" },
  { id: "france24", name: "france 24", url: "https://www.france24.com/en/rss" },
  { id: "dw", name: "dw world", url: "https://rss.dw.com/rdf/rss-en-world" },
  { id: "wapo", name: "washington post world", url: "https://feeds.washingtonpost.com/rss/world" },
  { id: "nyt", name: "nyt world", url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml" },
  { id: "fox", name: "fox world", url: "https://moxie.foxnews.com/google-publisher/world.xml" },
  { id: "npr", name: "npr world", url: "https://feeds.npr.org/1004/rss.xml" },
  { id: "lemonde", name: "le monde english", url: "https://www.lemonde.fr/en/rss/une.xml" },

  // ukraine and russia
  { id: "meduza", name: "meduza", url: "https://meduza.io/rss/en/all" },
  { id: "pravda", name: "ukrainska pravda", url: "https://www.pravda.com.ua/eng/rss/" },
  { id: "kyivpost", name: "kyiv post", url: "https://www.kyivpost.com/feed" },
  { id: "moscowtimes", name: "moscow times", url: "https://www.themoscowtimes.com/rss/news" },

  // asia-pacific
  { id: "straitstimes", name: "straits times", url: "https://www.straitstimes.com/news/world/rss.xml" },
  { id: "scmp", name: "scmp", url: "https://www.scmp.com/rss/91/feed" },
  { id: "yonhap", name: "yonhap", url: "https://en.yna.co.kr/RSS/news.xml" },
  { id: "cna", name: "cna asia", url: "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml" },
  { id: "diplomat", name: "the diplomat", url: "https://thediplomat.com/feed/" },
  { id: "thehindu", name: "the hindu", url: "https://www.thehindu.com/news/international/feeder/default.rss" },
  { id: "hindustantimes", name: "hindustan times", url: "https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml" },

  // middle east
  { id: "mideasteye", name: "middle east eye", url: "https://www.middleeasteye.net/rss" },
  { id: "almonitor", name: "al-monitor", url: "https://www.al-monitor.com/rss" },
  { id: "arabnews", name: "arab news", url: "https://www.arabnews.com/rss.xml" },

  // defence and analysis
  { id: "defensenews", name: "defense news", url: "https://www.defensenews.com/arc/outboundfeeds/rss/" },
  { id: "defenseone", name: "defense one", url: "https://www.defenseone.com/rss/all/" },
  { id: "19fortyfive", name: "19fortyfive", url: "https://www.19fortyfive.com/feed/" },
  { id: "warontherocks", name: "war on the rocks", url: "https://warontherocks.com/feed/" },
  { id: "atlanticcouncil", name: "atlantic council", url: "https://www.atlanticcouncil.org/feed/" },
  { id: "taskandpurpose", name: "task & purpose", url: "https://taskandpurpose.com/feed/" },
  { id: "fp", name: "foreign policy", url: "https://foreignpolicy.com/feed/" },
  { id: "euobserver", name: "euobserver", url: "https://euobserver.com/rss" },

  // institutions
  { id: "unnews", name: "un news", url: "https://news.un.org/feed/subscribe/en/news/all/rss.xml" },
];

// Optional CORS proxy (cloudflare/coldwar-proxy.js). Most of the good wires send
// no Access-Control-Allow-Origin, so the browser cannot read them directly and
// only the snapshot carries them. A proxy adds that header, which makes them
// live. Leave this empty until the worker is deployed: everything here is
// optional and the page works without it.
//
// Deployed as the `coldwarguy` worker, which also runs the cron that dispatches
// the snapshot every 30 minutes (see cloudflare/wrangler.toml).
export const PROXY_URL = "https://coldwarguy.eireball.workers.dev";

/**
 * The feeds worth reading through the proxy when it is available.
 *
 * Every host here must also be on the worker's ALLOWED_HOSTS, and a test
 * enforces that. Probed through the live worker on 2026-12-29: all of these
 * answer 200 with items. hindustantimes.com returns an empty body and
 * arabnews.com answers 403, so neither is listed.
 */
export const PROXIED_SOURCES = [
  { id: "bbc", name: "bbc world", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { id: "aljazeera", name: "al jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { id: "meduza", name: "meduza", url: "https://meduza.io/rss/en/all" },
  { id: "euronews", name: "euronews", url: "https://www.euronews.com/rss?level=theme&name=news" },
  { id: "france24", name: "france 24", url: "https://www.france24.com/en/rss" },
  { id: "scmp", name: "scmp", url: "https://www.scmp.com/rss/91/feed" },
  { id: "thehindu", name: "the hindu", url: "https://www.thehindu.com/news/international/feeder/default.rss" },
  { id: "moscowtimes", name: "moscow times", url: "https://www.themoscowtimes.com/rss/news" },
  { id: "guardian", name: "the guardian", url: "https://www.theguardian.com/world/rss" },
  { id: "yonhap", name: "yonhap", url: "https://en.yna.co.kr/RSS/news.xml" },
  { id: "thediplomat", name: "the diplomat", url: "https://thediplomat.com/feed/" },
  { id: "unnews", name: "un news", url: "https://news.un.org/feed/subscribe/en/news/all/rss.xml" },
  { id: "defenseone", name: "defense one", url: "https://www.defenseone.com/rss/all/" },
  { id: "nineteen45", name: "19fortyfive", url: "https://www.19fortyfive.com/feed/" },
  { id: "taskpurpose", name: "task & purpose", url: "https://taskandpurpose.com/feed/" },
  { id: "lemonde", name: "le monde", url: "https://www.lemonde.fr/international/rss_full.xml" },
  { id: "atlanticcouncil", name: "atlantic council", url: "https://www.atlanticcouncil.org/feed/" },
  { id: "npr", name: "npr world", url: "https://feeds.npr.org/1004/rss.xml" },
];

export const GDELT_QUERIES = [
  "taiwan",
  '"south china sea"',
  "ukraine",
  '"north korea"',
  "nato",
  "sanctions",
  '"export controls" semiconductor',
  "hypersonic",
];

// Fallback headlines so the page has something to show before the first
// action run, or if the snapshot is missing. Dated, clearly marked as seed.
export const SEED_INCIDENTS = [
  { title: "seed: ukrainian long-range drones hit a russian refinery", region: "ukraine", severity: 4, source: "seed" },
  { title: "seed: chinese coast guard shadows a philippine resupply run", region: "scs", severity: 3, source: "seed" },
  { title: "seed: baltic cable damage traced to a shadow-fleet tanker", region: "baltic", severity: 3, source: "seed" },
  { title: "seed: north korean artillery shipments continue by rail", region: "korea", severity: 3, source: "seed" },
  { title: "seed: eu agrees another sanctions package after a veto fight", region: "ukraine", severity: 2, source: "seed" },
  { title: "seed: houthi drone intercepted over the red sea", region: "redsea", severity: 3, source: "seed" },
  { title: "seed: taiwan reports another large-scale exercise window", region: "taiwan", severity: 4, source: "seed" },
  { title: "seed: sahel junta signs another mineral concession", region: "sahel", severity: 2, source: "seed" },
];

export function flashpointById(id) {
  return FLASHPOINTS.find((point) => point.id === id) || null;
}

export function countryOf(code) {
  return COUNTRIES[code] || null;
}

export function blocOf(code) {
  const entry = COUNTRIES[code];
  return entry ? BLOC_BY_ID[entry.bloc] : null;
}

export function isKnownCountry(code) {
  return Boolean(COUNTRIES[code]);
}
