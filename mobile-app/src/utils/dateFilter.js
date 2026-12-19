const ID_MONTHS = {
  jan: 0, januari: 0,
  feb: 1, februari: 1,
  mar: 2, maret: 2,
  apr: 3, april: 3,
  mei: 4,
  jun: 5, juni: 5,
  jul: 6, juli: 6,
  agu: 7, ags: 7, agustus: 7,
  sep: 8, september: 8,
  okt: 9, oktober: 9,
  nov: 10, november: 10,
  des: 11, desember: 11,
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function parseItemDate(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  const iso = str.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return { y: parseInt(iso[1], 10), m: parseInt(iso[2], 10) - 1, d: parseInt(iso[3], 10) };
  }
  const idMatch = str.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (idMatch && ID_MONTHS[idMatch[2]] !== undefined) {
    return { y: parseInt(idMatch[3], 10), m: ID_MONTHS[idMatch[2]], d: parseInt(idMatch[1], 10) };
  }
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(str)) {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
  }
  return null;
}

export function getRangeLabel(rangeKey) {
  if (rangeKey === '1h') return '1 hari';
  if (rangeKey === '1m') return '1 minggu';
  return '1 bulan';
}

export function filterByRangeTab(items, dateKeys, rangeKey) {
  if (!Array.isArray(items)) return [];
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysBack = rangeKey === '1h' ? 1 : rangeKey === '1m' ? 7 : 31;
  const cutoff = todayStart - (daysBack - 1) * 86400000;
  return items.filter((item) => {
    let parsed = null;
    for (const k of dateKeys) {
      if (item && item[k]) {
        parsed = parseItemDate(item[k]);
        if (parsed) break;
      }
    }
    if (!parsed) return false;
    const ts = new Date(parsed.y, parsed.m, parsed.d).getTime();
    return ts >= cutoff && ts <= todayStart;
  });
}

export function formatSensorTime(row) {
  const jam = (row && row.jam_wib) || '--:--:--';
  const parsed = parseItemDate(row && row.waktu_masuk);
  if (!parsed) return jam;
  const now = new Date();
  const isToday =
    parsed.y === now.getFullYear() &&
    parsed.m === now.getMonth() &&
    parsed.d === now.getDate();
  if (isToday) return jam;
  return `${String(parsed.d).padStart(2, '0')} ${SHORT_MONTHS[parsed.m]} · ${jam}`;
}
