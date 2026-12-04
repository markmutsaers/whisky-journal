// Built-in catalogue of common whisky brands for autocomplete and auto-fill.
// Selecting a brand fills type, region and country; selecting a known expression fills age, ABV and cask.
//
// Expression format: 'Name|age|abv|cask' (leave parts empty when unknown or varying, e.g. cask strength).
// ABV is the strength sold in the Netherlands/EU where it differs from the US.
// Contributions welcome: add brands or expressions to the lists below.

export const TYPES = [
  'Single malt',
  'Blended malt',
  'Blended',
  'Single grain',
  'Single pot still',
  'Bourbon',
  'Rye',
  'Tennessee',
  'American single malt',
  'Other'
];

export const BOTTLERS = [
  'Official bottling (OB)',
  'Gordon & MacPhail',
  'Signatory Vintage',
  "Cadenhead's",
  'Douglas Laing',
  'Hunter Laing',
  'Adelphi',
  'Berry Bros & Rudd',
  'The Single Malts of Scotland',
  'Elixir Distillers',
  'That Boutique-y Whisky Company',
  'Scotch Malt Whisky Society (SMWS)',
  'Murray McDavid',
  'Wemyss Malts',
  'Compass Box',
  'Kingsbury',
  'Thompson Bros',
  'Whisky Agency',
  'Jack Wiebers',
  'Archives (Whiskybase)'
];

const group = (country, region, type, brands) =>
  brands.map(([name, expressions = [], over = {}]) => ({ name, country, region, type, expressions, ...over }));

const RAW = [
  ...group('Scotland', 'Islay', 'Single malt', [
    ['Ardbeg', ['Ten|10|46|Ex-bourbon', 'Uigeadail||54.2|Ex-bourbon & sherry', 'Corryvreckan||57.1|Ex-bourbon & French oak', 'An Oa||46.6|Mixed casks', 'Wee Beastie|5|47.4|Ex-bourbon & oloroso']],
    ['Lagavulin', ['16 Year Old|16|43|', '8 Year Old|8|48|', 'Distillers Edition|||PX sherry finish', '12 Year Old Special Release|12||Refill American oak']],
    ['Laphroaig', ['10 Year Old|10|40|Ex-bourbon', '10 Year Old Cask Strength|10||Ex-bourbon', 'Quarter Cask||48|Quarter cask finish', 'Lore||48|Mixed casks', 'Triple Wood||48|Ex-bourbon, quarter cask, oloroso', 'PX Cask||48|PX sherry finish']],
    ['Bowmore', ['12 Year Old|12|40|', '15 Year Old|15|43|Oloroso finish', '18 Year Old|18|43|']],
    ['Bruichladdich', ['The Classic Laddie||50|Ex-bourbon']],
    ['Port Charlotte', ['10 Year Old|10|50|', 'Islay Barley||50|']],
    ['Octomore', []],
    ['Bunnahabhain', ['12 Year Old|12|46.3|Sherry & bourbon', 'Toiteach a Dhà||46.3|']],
    ['Caol Ila', ['12 Year Old|12|43|', 'Distillers Edition|||Moscatel finish']],
    ['Kilchoman', ['Machir Bay||46|Bourbon & sherry', 'Sanaig||46|Sherry & bourbon', 'Loch Gorm||46|Oloroso sherry', '100% Islay||50|Ex-bourbon']],
    ['Ardnahoe', []]
  ]),
  ...group('Scotland', 'Speyside', 'Single malt', [
    ['Glenfiddich', ['12 Year Old|12|40|', '15 Year Old Solera|15|40|', '18 Year Old|18|40|', '21 Year Old Gran Reserva|21|40|Caribbean rum finish', 'Project XX||47|']],
    ['The Glenlivet', ['12 Year Old Double Oak|12|40|', "Founder's Reserve||40|", '15 Year Old French Oak Reserve|15|40|French oak', '18 Year Old|18|40|', 'Nàdurra|||']],
    ['The Macallan', ['12 Year Old Sherry Oak|12|40|Sherry seasoned oak', '12 Year Old Double Cask|12|40|Sherry seasoned American & European oak', '15 Year Old Double Cask|15|43|', '18 Year Old Sherry Oak|18|43|Sherry seasoned oak']],
    ['Aberlour', ['12 Year Old Double Cask|12|40|Sherry & bourbon', '16 Year Old|16|40|Sherry & bourbon', "A'bunadh|||Oloroso sherry"]],
    ['Glenfarclas', ['10 Year Old|10|40|Sherry', '12 Year Old|12|43|Sherry', '15 Year Old|15|46|Sherry', '25 Year Old|25|43|Sherry', '105||60|Sherry']],
    ['The Balvenie', ['12 Year Old DoubleWood|12|40|Ex-bourbon & sherry finish', '14 Year Old Caribbean Cask|14|43|Rum finish', '21 Year Old PortWood|21|40|Port finish']],
    ['Cragganmore', ['12 Year Old|12|40|']],
    ['Mortlach', ['12 Year Old The Wee Witchie|12|43.4|']],
    ['Benromach', ['10 Year Old|10|43|Bourbon & sherry', '15 Year Old|15|43|']],
    ['GlenAllachie', ['12 Year Old|12|46|PX & oloroso', '15 Year Old|15|46|']],
    ['Craigellachie', ['13 Year Old|13|46|']],
    ['Tamdhu', ['12 Year Old|12|43|Sherry']],
    ['BenRiach', ['The Original Ten|10|43|', 'The Smoky Ten|10|46|']],
    ['Speyburn', ['10 Year Old|10|40|']],
    ['Strathisla', ['12 Year Old|12|40|']],
    ['Glen Moray', []],
    ['Glen Grant', ['10 Year Old|10|40|', 'Arboralis||40|']],
    ['Cardhu', ['12 Year Old|12|40|']],
    ['Knockando', []],
    ['Linkwood', []],
    ['Longmorn', []],
    ['Glenrothes', []],
    ['Tormore', []],
    ['Ballindalloch', []]
  ]),
  ...group('Scotland', 'Highlands', 'Single malt', [
    ['Glenmorangie', ['The Original|10|40|Ex-bourbon', 'Lasanta|12|43|Sherry finish', 'Quinta Ruban|14|46|Port finish', "Nectar d'Òr|16|46|Sauternes finish", '18 Year Old|18|43|', 'Signet||46|']],
    ['The Dalmore', ['12 Year Old|12|40|', '15 Year Old|15|40|', 'Cigar Malt||44|', 'King Alexander III||40|']],
    ['Oban', ['14 Year Old|14|43|']],
    ['Clynelish', ['14 Year Old|14|46|']],
    ['Dalwhinnie', ['15 Year Old|15|43|']],
    ['GlenDronach', ['12 Year Old Original|12|43|PX & oloroso', '15 Year Old Revival|15|46|Oloroso & PX', '18 Year Old Allardice|18|46|Oloroso']],
    ['Old Pulteney', ['12 Year Old|12|40|']],
    ['Balblair', ['12 Year Old|12|46|']],
    ['Deanston', ['12 Year Old|12|46.3|']],
    ['Aberfeldy', ['12 Year Old|12|40|']],
    ['Glengoyne', ['10 Year Old|10|40|', '12 Year Old|12|43|', '18 Year Old|18|43|']],
    ['Ardmore', ['Legacy||40|']],
    ['Glen Garioch', ['12 Year Old|12|48|']],
    ['Tomatin', ['12 Year Old|12|43|']],
    ['Edradour', ['10 Year Old|10|40|']],
    ['Loch Lomond', ['12 Year Old|12|46|']],
    ['Royal Lochnagar', ['12 Year Old|12|40|']],
    ['Tullibardine', ['225 Sauternes Finish||43|Sauternes finish']],
    ['Blair Athol', []],
    ['Teaninich', []],
    ['Glen Ord', []],
    ['Wolfburn', []],
    ['Brora', []]
  ]),
  ...group('Scotland', 'Islands', 'Single malt', [
    ['Talisker', ['10 Year Old|10|45.8|', 'Storm||45.8|', 'Skye||45.8|', 'Distillers Edition||45.8|Amoroso sherry finish', '18 Year Old|18|45.8|']],
    ['Highland Park', ['12 Year Old Viking Honour|12|40|Sherry seasoned', '18 Year Old Viking Pride|18|43|Sherry seasoned']],
    ['Scapa', ['Skiren||40|']],
    ['Arran', ['10 Year Old|10|46|', 'Quarter Cask The Bothy||56.2|', 'Sherry Cask The Bodega||55.8|']],
    ['Lochranza', []],
    ['Tobermory', ['12 Year Old|12|46.3|']],
    ['Ledaig', ['10 Year Old|10|46.3|']],
    ['Jura', ['10 Year Old|10|40|', '12 Year Old|12|40|']],
    ['Isle of Raasay', ['Single Malt||46.4|']],
    ['Torabhaig', []]
  ]),
  ...group('Scotland', 'Campbeltown', 'Single malt', [
    ['Springbank', ['10 Year Old|10|46|', '15 Year Old|15|46|Sherry', '12 Year Old Cask Strength|12||']],
    ['Longrow', ['Peated||46|']],
    ['Hazelburn', ['10 Year Old|10|46|']],
    ['Kilkerran', ['12 Year Old|12|46|']],
    ['Glen Scotia', ['Double Cask||46|PX finish', 'Victoriana|||']]
  ]),
  ...group('Scotland', 'Lowlands', 'Single malt', [
    ['Auchentoshan', ['American Oak||40|Ex-bourbon', 'Three Wood||43|Bourbon, oloroso, PX', '12 Year Old|12|40|']],
    ['Glenkinchie', ['12 Year Old|12|43|']],
    ['Bladnoch', ['10 Year Old|10|46.7|']],
    ['Annandale', []],
    ['Daftmill', []],
    ['Kingsbarns', []],
    ['Lindores Abbey', []]
  ]),
  ...group('Scotland', '', 'Blended', [
    ['Johnnie Walker', ['Red Label||40|', 'Black Label|12|40|', 'Double Black||40|', 'Gold Label Reserve||40|', 'Green Label|15|43|', 'Blue Label||40|']],
    ['Chivas Regal', ['12 Year Old|12|40|', '18 Year Old|18|40|']],
    ["Ballantine's", ['Finest||40|']],
    ['The Famous Grouse', ['Original||40|']],
    ["Dewar's", ['12 Year Old|12|40|']],
    ['J&B', ['Rare||40|']],
    ["Grant's", []],
    ['Cutty Sark', []]
  ]),
  ...group('Scotland', '', 'Blended malt', [
    ['Monkey Shoulder', ['Original||40|']],
    ['Compass Box', ['The Peat Monster||46|', 'Spice Tree||46|French oak', 'Hedonism||43|']],
    ['Big Peat', ['Big Peat||46|']]
  ]),
  ...group('Ireland', '', 'Blended', [
    ['Jameson', ['Original||40|', 'Black Barrel||40|', '18 Year Old|18|40|']],
    ['Bushmills', ['Original||40|', 'Black Bush||40|Sherry']],
    ['Tullamore D.E.W.', ['Original||40|']],
    ['Powers', ['Gold Label||43.2|']],
    ["Writers' Tears", ['Copper Pot||40|']],
    ['Midleton', ['Very Rare||40|']],
    ['Teeling', ['Small Batch||46|Rum finish']],
    ['Roe & Co', []]
  ]),
  ...group('Ireland', '', 'Single pot still', [
    ['Redbreast', ['12 Year Old|12|40|Sherry & bourbon', '12 Year Old Cask Strength|12||', '15 Year Old|15|46|']],
    ['Green Spot', ['Green Spot||40|']],
    ['Yellow Spot', ['12 Year Old|12|46|']],
    ['Powers John\'s Lane', []]
  ]),
  ...group('Ireland', '', 'Single malt', [
    ['Bushmills Single Malt', ['10 Year Old|10|40|', '16 Year Old|16|40|']],
    ['Connemara', ['Original Peated||40|']],
    ['Teeling Single Malt', ['Single Malt||46|']],
    ['Waterford', []],
    ['Dingle', []],
    ['Tyrconnell', []]
  ]),
  ...group('USA', 'Kentucky', 'Bourbon', [
    ['Buffalo Trace', ['Kentucky Straight Bourbon||40|']],
    ["Maker's Mark", ["Maker's Mark|||", "Maker's 46|||"]],
    ['Woodford Reserve', ["Distiller's Select||43.2|"]],
    ['Four Roses', ['Bourbon||40|', 'Small Batch||45|', 'Single Barrel||50|']],
    ['Wild Turkey', ['101||50.5|', 'Rare Breed|||']],
    ['Bulleit', ['Bourbon||45|']],
    ['Knob Creek', ['9 Year Old|9|50|']],
    ['Eagle Rare', ['10 Year Old|10|45|']],
    ['Elijah Craig', ['Small Batch||47|']],
    ["Blanton's", ['Original Single Barrel||46.5|']],
    ["Michter's", ['US*1 Bourbon||45.7|']],
    ['Old Forester', []],
    ['Evan Williams', []],
    ['Jim Beam', []],
    ['Heaven Hill', []],
    ['Weller', []],
    ['Russell\'s Reserve', []]
  ]),
  ...group('USA', '', 'Rye', [
    ['Rittenhouse', ['Straight Rye||50|']],
    ['Bulleit Rye', ['Rye||45|']],
    ['Sazerac Rye', []],
    ['WhistlePig', []],
    ['High West', []]
  ]),
  ...group('USA', 'Tennessee', 'Tennessee', [
    ["Jack Daniel's", ['Old No. 7||40|', 'Single Barrel|||', 'Gentleman Jack||40|']],
    ['George Dickel', []]
  ]),
  ...group('Japan', '', 'Single malt', [
    ['Yamazaki', ['12 Year Old|12|43|', "Distiller's Reserve||43|"]],
    ['Hakushu', ['12 Year Old|12|43|', "Distiller's Reserve||43|"]],
    ['Yoichi', ['Single Malt||45|']],
    ['Miyagikyo', ['Single Malt||45|']],
    ['Chichibu', []],
    ['Akashi', []],
    ['Mars Komagatake', []]
  ]),
  ...group('Japan', '', 'Blended', [
    ['Hibiki', ['Japanese Harmony||43|']],
    ['Nikka', ['From the Barrel||51.4|', 'Days||40|']],
    ['Nikka Coffey Grain', ['Coffey Grain||45|']],
    ['Suntory Toki', []]
  ]),
  // The Netherlands and Belgium
  ...group('Netherlands', '', 'Single malt', [
    ['Millstone', [], { region: 'Noord-Brabant' }],
    ['Frysk Hynder', [], { region: 'Friesland' }],
    ['Kalkwijck', [], { region: 'Overijssel' }],
    ['Eaglesburn', [], { region: 'Noord-Brabant' }]
  ]),
  ...group('Belgium', '', 'Single malt', [
    ['The Belgian Owl', []],
    ['Kempisch Vuur', []],
    ['Gouden Carolus', []]
  ]),
  // Rest of the world
  ...group('Taiwan', '', 'Single malt', [['Kavalan', ['Classic||40|', 'Solist|||']]]),
  ...group('India', '', 'Single malt', [
    ['Amrut', ['Fusion||50|']],
    ['Paul John', ['Brilliance||46|']]
  ]),
  ...group('Wales', '', 'Single malt', [['Penderyn', ['Legend||41|', 'Madeira||46|Madeira finish']]]),
  ...group('England', '', 'Single malt', [
    ['Cotswolds', ['Single Malt||46|']],
    ['The English Whisky Co.', []],
    ['The Lakes', []]
  ]),
  ...group('Australia', '', 'Single malt', [
    ['Starward', ['Nova||41|Red wine casks']],
    ['Lark', []],
    ['Sullivans Cove', []]
  ]),
  ...group('Sweden', '', 'Single malt', [['Mackmyra', []], ['High Coast', []], ['Smögen', []]]),
  ...group('Denmark', '', 'Single malt', [['Stauning', []]]),
  ...group('Finland', '', 'Rye', [['Kyrö', []]]),
  ...group('France', '', 'Single malt', [['Armorik', []], ['Rozelieures', []]]),
  ...group('Germany', '', 'Single malt', [['Slyrs', []], ['St. Kilian', []]]),
  ...group('Israel', '', 'Single malt', [['Milk & Honey', []]]),
  ...group('South Africa', '', 'Single grain', [['Bain\'s', []]]),
  ...group('Canada', '', 'Blended', [['Crown Royal', []], ['Canadian Club', []], ['Lot No. 40', [], { type: 'Rye' }]])
];

const key = (s) =>
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function parseExpression(str) {
  const [name, age, abv, cask] = str.split('|');
  return { name, age: age || '', abv: abv || '', cask: cask || '' };
}

// Merge duplicates (e.g. a brand listed twice) and build lookup tables.
const byKey = new Map();
for (const b of RAW) {
  const k = key(b.name);
  const existing = byKey.get(k);
  const exps = b.expressions.map(parseExpression);
  if (existing) existing.expressions.push(...exps.filter((e) => !existing.expressions.some((x) => x.name === e.name)));
  else byKey.set(k, { ...b, expressions: exps });
}

export const BRANDS = [...byKey.values()].sort((a, b) => key(a.name).localeCompare(key(b.name)));

/** Finds a brand by name, ignoring case, accents, punctuation and a leading "The". */
export function findBrand(name) {
  return byKey.get(key(name)) ?? null;
}

/** Finds a known expression of a brand by name (ignores case/punctuation). */
export function findExpression(brand, name) {
  if (!brand || !name) return null;
  const k = key(name);
  return brand.expressions.find((e) => key(e.name) === k) ?? null;
}
