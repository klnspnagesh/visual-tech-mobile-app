// The parts search rules, shared by the app's offline search and the "Search by" chips.
// Online, the middleware (Item/List, optional searchBy) applies the same rules on the server.
//
// The text is matched anywhere ("67" -> %67%) in the chosen field(s); results then go exact part number
// first, part numbers that START with the text next, everything else after (in the order they came).

// '' = every field. Values are the middleware's searchBy values; each chip's NAME is a screen preference
// (key below) -- no name is written in code, and a chip without one is not shown.
export const PART_SEARCH_BY = [
  { value: '', key: 'parts.searchBy.all' },
  { value: 'part_number', key: 'parts.searchBy.partNumber' },
  { value: 'description', key: 'parts.searchBy.description' },
  { value: 'mfg', key: 'parts.searchBy.mfg' },
];

const FIELDS = {
  part_number: ['part_number'],
  description: ['description'],
  mfg: ['manufacturer_code', 'manufacturer_description', 'manufacturer_part_number'],
};
const ALL_FIELDS = ['part_number', 'description', 'manufacturer_code', 'manufacturer_description', 'manufacturer_part_number'];

const text = (v) => (v == null ? '' : String(v)).toLowerCase();

export const searchLocalParts = (rows, searchText, searchBy = '') => {
  const list = Array.isArray(rows) ? rows : [];
  const t = text(searchText).trim();
  if (!t) return list;

  const fields = FIELDS[searchBy] || ALL_FIELDS;
  const rank = (row) => {
    const pn = text(row?.part_number);
    if (pn === t) return 0;
    if (pn.startsWith(t)) return 1;
    return 2;
  };

  return list
    .filter((row) => fields.some((f) => text(row?.[f]).includes(t)))
    .map((row, i) => ({ row, i, r: rank(row) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.row);
};
