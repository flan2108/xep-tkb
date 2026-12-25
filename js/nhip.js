// How fast classes fill up, estimated from the seat counts seen so far. Pure functions, no page access.
// History of one term: { "<class code>": [[time, registered], ...] }, oldest first.
"use strict";

const NHIP_TOI_DA = 60;                       // points kept per class
const NHIP_GIO_NHO = 1 / 6;                   // two counts closer than 10 minutes are treated as 10 minutes apart

// Adds the counts of one timetable file. Returns true when something was added.
function ghiNhip(nhip, lop) {
  let doi = false;
  for (const c of lop) {
    const ma = c[0], dk = c[10], luc = c[13];
    if (!(luc > 1e12) || !(c[11] > 0)) continue;
    const ds = nhip[ma] ??= [];
    let i = ds.length;
    while (i > 0 && ds[i - 1][0] > luc) i--;
    if (i > 0 && ds[i - 1][0] === luc) {
      if (ds[i - 1][1] === dk) continue;
      ds[i - 1][1] = dk;
    } else {
      ds.splice(i, 0, [luc, dk]);
    }
    // three equal counts in a row: the middle one says nothing new
    for (let j = ds.length - 2; j > 0; j--) if (ds[j - 1][1] === ds[j][1] && ds[j][1] === ds[j + 1][1]) ds.splice(j, 1);
    if (ds.length > NHIP_TOI_DA) ds.splice(0, ds.length - NHIP_TOI_DA);
    doi = true;
  }
  return doi;
}

// Seats taken per hour during the busiest stretch seen, 0 when the count never went up.
function tocDo(ds) {
  let v = 0;
  for (let i = 1; i < (ds?.length || 0); i++) {
    const them = ds[i][1] - ds[i - 1][1];
    if (them > 0) v = Math.max(v, them / Math.max(NHIP_GIO_NHO, (ds[i][0] - ds[i - 1][0]) / 36e5));
  }
  return v;
}

// Speed assumed for a class with no history: the middle speed of the classes that have one.
function tocDoNen(dsV) {
  const v = dsV.filter(x => x > 0).sort((a, b) => a - b);
  return v.length ? v[v.length >> 1] : 1;
}

// Smaller means register sooner. Classes with 5 seats or fewer always go first.
const doGap = (con, v, nen) => con <= 5 ? con - 1e6 : con / Math.max(v, nen);

// "khoảng 40 phút", "khoảng 3 giờ", or "" when the class is not filling up noticeably.
function chuDuKien(con, v) {
  if (!(v > 0) || !(con > 0)) return "";
  const gio = con / v;
  if (gio > 48) return "";
  return gio < 1 ? `khoảng ${Math.max(5, Math.round(gio * 12) * 5)} phút` : `khoảng ${Math.round(gio)} giờ`;
}
