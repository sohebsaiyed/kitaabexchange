/**
 * Tiny dependency free PDF writer. It produces a real, openable PDF with a
 * title page and content pages, which is enough for the seeded study notes and
 * keeps the repository free of binary fixtures.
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
  for (const word of words) {
    if ((current + " " + word).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
};

const pageContent = ({ heading, subheading, body, pageNumber }) => {
  const parts = [];
  let y = 780;
  if (heading) {
    parts.push(`BT /F1 20 Tf 56 ${y} Td (${escape(heading)}) Tj ET`);
    y -= 26;
  }
  if (subheading) {
    parts.push(`BT /F2 11 Tf 56 ${y} Td (${escape(subheading)}) Tj ET`);
    y -= 30;
  }
  for (const block of body) {
    if (block.type === "h") {
      y -= 8;
      parts.push(`BT /F1 12.5 Tf 56 ${y} Td (${escape(block.text)}) Tj ET`);
      y -= 20;
    } else if (block.type === "p") {
      for (const line of wrap(block.text, 88)) {
        parts.push(`BT /F2 10.5 Tf 56 ${y} Td (${escape(line)}) Tj ET`);
        y -= 15;
      }
      y -= 6;
    } else if (block.type === "li") {
      for (const line of wrap(block.text, 84)) {
        parts.push(`BT /F2 10.5 Tf 66 ${y} Td (${escape("- " + line)}) Tj ET`);
        y -= 15;
      }
    }
    if (y < 80) break;
  }
  parts.push(`BT /F2 8.5 Tf 56 48 Td (${escape(`KitaabExchange student notes | page ${pageNumber}`)}) Tj ET`);
  parts.push("0.85 0.85 0.9 RG 0.8 w 56 60 m 539 60 l S");
  return parts.join("\n");
};

export function buildPdf({ title, subtitle, pages }) {
  const objects = [];
  const pageObjects = [];
  const contentObjects = [];

  const pageCount = pages.length;
  const kids = [];
  // Object numbers: 1 catalog, 2 pages, 3 font bold, 4 font regular, then page/content pairs
  let next = 5;
  for (let i = 0; i < pageCount; i += 1) {
    pageObjects.push(next);
    contentObjects.push(next + 1);
    kids.push(`${next} 0 R`);
    next += 2;
  }

  objects.push({ id: 1, body: "<< /Type /Catalog /Pages 2 0 R >>" });
  objects.push({ id: 2, body: `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pageCount} >>` });
  objects.push({ id: 3, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>" });
  objects.push({ id: 4, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>" });

  pages.forEach((page, index) => {
    const stream = pageContent({ ...page, pageNumber: index + 1 });
    objects.push({
      id: pageObjects[index],
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjects[index]} 0 R >>`
    });
    objects.push({ id: contentObjects[index], body: `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream` });
  });

  objects.sort((a, b) => a.id - b.id);

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (const object of objects) {
    offsets[object.id] = Buffer.byteLength(pdf, "latin1");
    pdf += `${object.id} 0 obj\n${object.body}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  const maxId = objects.length + 1;
  pdf += `xref\n0 ${maxId}\n0000000000 65535 f \n`;
  for (let id = 1; id < maxId; id += 1) {
    pdf += `${String(offsets[id] || 0).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxId} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

export function noteDocument({ title, subject, semester, branch, uploader, college, type, examYear, bullets }) {
  const label = {
    notes: "Study notes",
    pyq: "Previous year question paper",
    lab: "Laboratory manual",
    syllabus: "Syllabus copy"
  }[type || "notes"];

  const firstPage = {
    heading: title,
    subheading: `${label} | ${subject} | Semester ${semester} | ${branch} | ${college}`,
    body: [
      { type: "p", text: `Shared on KitaabExchange by ${uploader}. Free for every student of ${college}. If this file helped you, upload your own notes and keep the exchange going.` },
      { type: "h", text: "What this document covers" },
      ...(bullets || []).slice(0, 6).map((text) => ({ type: "li", text }))
    ]
  };

  const contentPages = [];
  const sections = bullets && bullets.length ? bullets : ["Revision checklist", "Important questions", "Quick formulas"];
  for (let i = 0; i < Math.min(3, Math.ceil(sections.length / 3)); i += 1) {
    contentPages.push({
      heading: `Unit ${i + 1}`,
      subheading: `${subject} | Semester ${semester}${examYear ? ` | Exam ${examYear}` : ""}`,
      body: [
        { type: "h", text: "Key points" },
        ...sections.slice(i * 3, i * 3 + 3).map((text) => ({ type: "li", text })),
        { type: "h", text: "Practice" },
        { type: "p", text: `Attempt the previous year questions from ${examYear || "the last three exams"} for this unit. Most papers repeat two long questions from ${subject}, so write short answers with a diagram wherever the question allows it.` }
      ]
    });
  }

  return buildPdf({ title, pages: [firstPage, ...contentPages] });
}
