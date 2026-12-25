// Turns a timetable into an iCalendar file that Google Calendar can import. Pure functions, no page access.
"use strict";

const ICS_NGAY = 864e5;
const icsSo = n => String(n).padStart(2, "0");
const icsChu = s => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Lines longer than 75 bytes must be folded; never split inside a UTF-8 character.
function icsGap(dong) {
  const ra = []; let cu = "", dai = 0;
  for (const c of dong) {
    const n = new TextEncoder().encode(c).length;
    if (dai + n > 74) { ra.push(cu); cu = " "; dai = 1; }
    cu += c; dai += n;
  }
  ra.push(cu);
  return ra.join("\r\n");
}

// "2027-01-27" -> that week's Monday, in UTC milliseconds (only the date part matters)
function thuHaiCua(ngay) {
  const t = Date.parse(ngay + "T00:00:00Z");
  return Number.isFinite(t) ? t - (new Date(t).getUTCDay() + 6) % 7 * ICS_NGAY : NaN;
}

// moc: { tuan, ngay } = school week number and any date inside that week. d: 2 = Monday ... 8 = Sunday.
const ngayHoc = (moc, tuan, d) => thuHaiCua(moc.ngay) + ((tuan - moc.tuan) * 7 + d - 2) * ICS_NGAY;

// buoi: [{ uid, ten, moTa, phong, d, s, e, tuan: [22, 25, ...] }], s and e in minutes from midnight
function taoICS({ ten, buoi, moc, luc = Date.now() }) {
  const ngay = t => { const x = new Date(t); return `${x.getUTCFullYear()}${icsSo(x.getUTCMonth() + 1)}${icsSo(x.getUTCDate())}`; };
  const gio = m => `${icsSo(m / 60 | 0)}${icsSo(m % 60)}00`;
  const dau = new Date(luc).toISOString().replace(/[-:]|\.\d+/g, "");
  const ra = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//xep-tkb//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsChu(ten)}`, "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
    "BEGIN:VTIMEZONE", "TZID:Asia/Ho_Chi_Minh", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0700", "TZOFFSETTO:+0700", "TZNAME:+07", "END:STANDARD", "END:VTIMEZONE"];
  for (const b of buoi) {
    if (!b.tuan.length) continue;
    const w = [...new Set(b.tuan)].sort((x, y) => x - y), co = new Set(w), dauTien = ngayHoc(moc, w[0], b.d), nghi = [];
    for (let i = w[0]; i <= w.at(-1); i++) if (!co.has(i)) nghi.push(ngayHoc(moc, i, b.d));
    ra.push("BEGIN:VEVENT", `UID:${b.uid}@xep-tkb`, `DTSTAMP:${dau}`, `DTSTART;TZID=Asia/Ho_Chi_Minh:${ngay(dauTien)}T${gio(b.s)}`, `DTEND;TZID=Asia/Ho_Chi_Minh:${ngay(dauTien)}T${gio(b.e)}`);
    if (w.length > 1) ra.push(`RRULE:FREQ=WEEKLY;COUNT=${w.at(-1) - w[0] + 1}`);
    for (const t of nghi) ra.push(`EXDATE;TZID=Asia/Ho_Chi_Minh:${ngay(t)}T${gio(b.s)}`);
    ra.push(`SUMMARY:${icsChu(b.ten)}`, `LOCATION:${icsChu(b.phong)}`, `DESCRIPTION:${icsChu(b.moTa)}`, "END:VEVENT");
  }
  ra.push("END:VCALENDAR");
  return ra.map(icsGap).join("\r\n") + "\r\n";
}
