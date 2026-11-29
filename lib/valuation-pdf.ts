import { VALUATION_DISCLAIMER } from '@/lib/valuation';
import type { PresentedValuation } from '@/lib/valuation-service';

// Dependency-free single-font PDF writer: enough for a text report.
function clean(text: string) {
  return text.replace(/[^\x20-\x7E]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrap(text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > max) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

export function money(value: number, code: string) {
  return `${code} ${Math.round(value).toLocaleString('en-US')}`;
}

type Line = { text: string; size: number; bold?: boolean };

export function buildPdf(lines: Line[]): Buffer {
  const pageHeight = 842;
  const pages: Line[][] = [[]];
  let y = pageHeight - 56;
  for (const line of lines) {
    if (y < 60) { pages.push([]); y = pageHeight - 56; }
    pages[pages.length - 1].push(line);
    y -= line.size + 6;
  }
  const objects: string[] = [];
  const pageIds: number[] = [];
  // 1 catalog, 2 pages, 3 regular, 4 bold, then page/content pairs.
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((page, index) => {
    let cursor = pageHeight - 56;
    const content = page.map((line) => {
      const out = `BT /${line.bold ? 'F2' : 'F1'} ${line.size} Tf 56 ${cursor} Td (${clean(line.text)}) Tj ET`;
      cursor -= line.size + 6;
      return out;
    }).join('\n');
    const pageId = 5 + index * 2;
    objects[pageId + 1] = `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    pageIds.push(pageId);
  });
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = Buffer.byteLength(pdf);
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

export function buildValuationReport(valuation: PresentedValuation): Buffer {
  const code = valuation.currencyCode;
  const lines: Line[] = [
    { text: 'Property Value Estimate Report', size: 20, bold: true },
    { text: 'ESTIMATE ONLY - not a formal professional valuation', size: 11, bold: true },
    { text: `Generated: ${new Date(valuation.createdAt).toISOString().slice(0, 10)}   Reference: ${valuation.id}`, size: 9 },
    { text: '', size: 8 },
    { text: 'Estimated market value', size: 14, bold: true },
    { text: `Low:     ${money(valuation.low, code)}`, size: 12 },
    { text: `Average: ${money(valuation.average, code)}`, size: 12, bold: true },
    { text: `High:    ${money(valuation.high, code)}`, size: 12 },
    { text: `Confidence: ${valuation.confidence} (based on ${valuation.comparables.length} comparable listing(s))`, size: 10 },
    { text: '', size: 8 },
    { text: 'Property details', size: 14, bold: true },
    ...wrap(`Location: ${valuation.address} (${valuation.latitude.toFixed(5)}, ${valuation.longitude.toFixed(5)})`, 90).map((text) => ({ text, size: 10 })),
    { text: `Type: ${valuation.propertyType}   Condition: ${valuation.condition}`, size: 10 },
    { text: `Land size: ${valuation.landSizeSqm === null ? 'n/a' : `${valuation.landSizeSqm.toLocaleString('en-US')} sqm`}   Building size: ${valuation.buildingSizeSqm === null ? 'n/a' : `${valuation.buildingSizeSqm.toLocaleString('en-US')} sqm`}`, size: 10 },
    ...wrap(`Amenities: ${valuation.amenities.length ? valuation.amenities.join(', ') : 'none selected'}`, 90).map((text) => ({ text, size: 10 })),
    { text: '', size: 8 },
    { text: 'Comparable properties', size: 14, bold: true },
  ];
  if (!valuation.comparables.length) lines.push({ text: 'No comparable listings were available.', size: 10 });
  for (const item of valuation.comparables) {
    lines.push(...wrap(`- ${item.title} (${item.type}, ${item.area}, ${item.city})`, 90).map((text) => ({ text, size: 10 })));
    lines.push({ text: `   ${money(item.price, code)} | ${Math.round(item.areaSqm).toLocaleString('en-US')} sqm | ${money(item.pricePerSqm, code)}/sqm | ${item.distanceKm} km away`, size: 9 });
  }
  lines.push({ text: '', size: 8 }, { text: 'Disclaimer', size: 12, bold: true });
  lines.push(...wrap(VALUATION_DISCLAIMER, 95).map((text) => ({ text, size: 9 })));
  lines.push(...wrap('Estimates are derived from asking prices of published sale listings, not completed sales, and may differ materially from actual market value. Consult a licensed valuer before making financial decisions.', 95).map((text) => ({ text, size: 9 })));
  return buildPdf(lines);
}
