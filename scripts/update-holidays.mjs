import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [sourceDirectory, publishDirectory = '.'] = process.argv.slice(2);
if (!sourceDirectory) throw new Error('Usage: node scripts/update-holidays.mjs <TaiwanCalendar checkout> [publish directory]');

const source = 'https://github.com/ruyut/TaiwanCalendar';
const license = 'https://creativecommons.org/licenses/by/4.0/';
const sourceRevision = execFileSync('git', ['-C', sourceDirectory, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const dataDirectory = join(sourceDirectory, 'data');
const yearFiles = readdirSync(dataDirectory).filter(name => /^\d{4}\.json$/.test(name)).sort();
const years = yearFiles.map(name => Number(name.slice(0, 4)));
const reportPath = join(publishDirectory, 'holiday-source.json');
const previousReport = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : null;

if (years.length === 0 || years.some((year, index) => year !== 2017 + index) ||
    years.at(-1) < (previousReport?.lastYear ?? 2027)) {
  throw new Error('TaiwanCalendar is missing one or more previously available years');
}

const holidays = [];
for (const [index, file] of yearFiles.entries()) {
  const year = years[index];
  const contents = readFileSync(join(dataDirectory, file), 'utf8').replace(/^\uFEFF/, '');
  const rows = JSON.parse(contents);
  const start = Date.UTC(year, 0, 1);
  const expectedDays = (Date.UTC(year + 1, 0, 1) - start) / 86_400_000;
  if (!Array.isArray(rows) || rows.length !== expectedDays) throw new Error(`${file} is not a complete year`);

  for (const [day, row] of rows.entries()) {
    const date = new Date(start + day * 86_400_000);
    const expectedDate = date.toISOString().slice(0, 10).replaceAll('-', '');
    if (row.date !== expectedDate || typeof row.isHoliday !== 'boolean' || typeof row.description !== 'string') {
      throw new Error(`Invalid TaiwanCalendar row for ${expectedDate}`);
    }
    if (!row.isHoliday) continue;

    const title = row.description.trim();
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    if (title || !weekend) holidays.push({ date: row.date, title: title || '放假' });
  }
}

const calendarPath = join(publishDirectory, 'solar_terms.ics');
const calendar = readFileSync(calendarPath, 'utf8');
const newline = '\r\n';
const existingEvents = calendar.match(/^BEGIN:VEVENT\r\n[\s\S]*?^END:VEVENT\r\n/gm) ?? [];
if (!calendar.startsWith('BEGIN:VCALENDAR\r\n') || !calendar.endsWith('END:VCALENDAR\r\n') || !existingEvents.length) {
  throw new Error('Invalid solar_terms.ics');
}

const oldHolidays = new Map();
const events = [];
for (const event of existingEvents) {
  const uid = event.match(/^UID:(taiwan-holiday-\d{8}@gogoafrica\.github\.io)\r$/m)?.[1];
  if (uid) oldHolidays.set(uid, event);
  else events.push(event);
}
const now = new Date();
const timestamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
for (const { date, title } of holidays) {
  const uid = `taiwan-holiday-${date}@gogoafrica.github.io`;
  const summary = `SUMMARY:${title.replaceAll('\\', '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, '\\n')}`;
  const old = oldHolidays.get(uid);
  if (old?.replace(/\r\n[ \t]/g, '').split(newline).includes(summary)) {
    events.push(old);
    continue;
  }
  const sequence = Number(old?.match(/^SEQUENCE:(\d+)\r$/m)?.[1] ?? 0);
  const properties = [
    'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${timestamp}`, summary,
    `DTSTART;VALUE=DATE:${date}`, 'CATEGORIES:台灣假日', 'TRANSP:TRANSPARENT'
  ];
  if (old) properties.push(`SEQUENCE:${sequence + 1}`);
  properties.push('END:VEVENT');
  events.push(properties.map(foldLine).join(newline) + newline);
}

const datedEvents = events.map(event => {
  const date = event.match(/^DTSTART;VALUE=DATE:(\d{8})\r$/m)?.[1];
  if (!date) throw new Error('Expected an all-day calendar event');
  return { date, event };
});
datedEvents.sort((a, b) => a.date.localeCompare(b.date));

const header = calendar.slice(0, calendar.indexOf('BEGIN:VEVENT\r\n'))
  .replace(/^X-WR-CALNAME:[^\r]*\r\n(?:[ \t][^\r]*\r\n)*/m,
    'X-WR-CALNAME:台灣節氣、四離日、四絕日與假日\r\n')
  .replace(/^X-TAIWAN-HOLIDAY-(?:SOURCE|LICENSE):[^\r]*\r\n/gm, '');
const combined = header + `X-TAIWAN-HOLIDAY-SOURCE:${source}${newline}X-TAIWAN-HOLIDAY-LICENSE:${license}${newline}` +
  datedEvents.map(({ event }) => event).join('') + 'END:VCALENDAR\r\n';
if (Buffer.byteLength(combined) > 1_000_000) throw new Error('Combined calendar exceeds 1 MB');

const report = {
  source, sourceRevision, license,
  firstYear: years[0], lastYear: years.at(-1), holidayCount: holidays.length,
  checkedMonth: now.toISOString().slice(0, 7)
};
writeFileSync(calendarPath, combined);
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(`Synced ${holidays.length} Taiwan holidays for ${report.firstYear}–${report.lastYear} from ${sourceRevision}`);

function foldLine(line) {
  let folded = '';
  let length = 0;
  for (const character of line) {
    const bytes = Buffer.byteLength(character);
    if (length + bytes > 75) {
      folded += '\r\n ';
      length = 1;
    }
    folded += character;
    length += bytes;
  }
  return folded;
}
