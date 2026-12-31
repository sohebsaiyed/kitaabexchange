/**
 * Small dependency free PDF writer used by the browser demo so the download
 * button produces a real, openable PDF instead of a fake file.
 */
const escape = (text) =>
  String(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "?");

const wrap = (text, maxChars) => {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = "";
  words.forEach((word) => {
    if ((current + " " + word).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`;
    }
  });
  if (current.trim()) lines.push(current.trim());
  return lines;
};

export function buildNotePdf({ title, subtitle, lines = [] }) {
  const body = [];
  let y = 780;
  body.push(`BT /F1 20 Tf 56 ${y} Td (${escape(title)}) Tj ET`);
  y -= 26;
  body.push(`BT /F2 11 Tf 56 ${y} Td (${escape(subtitle)}) Tj ET`);
  y -= 34;
  lines.forEach((line) => {
    wrap(line, 88).forEach((wrapped) => {
      if (y < 80) return;
      body.push(`BT /F2 11 Tf 56 ${y} Td (${escape(wrapped)}) Tj ET`);
      y -= 16;
    });
    y -= 6;
  });
  body.push(`BT /F2 8.5 Tf 56 48 Td (${escape("KitaabExchange demo download")}) Tj ET`);

  const stream = body.join("\n");
  const objects = [
    { id: 1, body: "<< /Type /Catalog /Pages 2 0 R >>" },
    { id: 2, body: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>" },
    { id: 3, body: "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>" },
    { id: 4, body: `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream` },
    { id: 5, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>" },
    { id: 6, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>" }
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((object) => {
    offsets[object.id] = pdf.length;
    pdf += `${object.id} 0 obj\n${object.body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let index = 0; index < pdf.length; index += 1) bytes[index] = pdf.charCodeAt(index) & 0xff;
  return new Blob([bytes], { type: "application/pdf" });
}
