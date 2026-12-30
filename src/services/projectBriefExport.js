const BRIEF_SECTIONS = [
  ['Project Overview', (brief) => brief.projectOverview],
  ['Objectives', (brief) => brief.objectives],
  ['Confirmed Scope', (brief) => brief.confirmedScope],
  ['Pending Decisions', (brief) => brief.pendingDecisions],
  ['Key Requirements', (brief) => brief.keyRequirements],
  ['Constraints', (brief) => brief.constraints],
  ['Timeline and Deliverables', (brief) => brief.timelineAndDeliverables],
];

export function formatProjectBrief(brief) {
  return [
    'BRIEFREADY PROJECT BRIEF',
    '',
    ...BRIEF_SECTIONS.flatMap(([heading, getContent]) => {
      const content = getContent(brief);
      const lines = Array.isArray(content)
        ? content.length
          ? content.map((item) => `- ${item}`)
          : ['Not specified yet.']
        : [content || 'Not specified yet.'];
      return [heading, ...lines, ''];
    }),
  ].join('\n').trim();
}

function toPdfText(text) {
  const replacements = {
    '\u2018': "'",
    '\u2019': "'",
    '\u201c': '"',
    '\u201d': '"',
    '\u2013': '-',
    '\u2014': '-',
    '\u2026': '...',
    '\u2022': '*',
    '\u00a0': ' ',
  };

  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split('')
    .map((character) => {
      if (Object.hasOwn(replacements, character)) return replacements[character];
      const code = character.charCodeAt(0);
      return code >= 32 && code <= 255 ? character : '?';
    })
    .join('');
}

function encodePdfHex(text) {
  return [...toPdfText(text)]
    .map((character) => character.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function wrapText(text, maxLength = 88) {
  const words = toPdfText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  words.forEach((word) => {
    while (word.length > maxLength) {
      if (line) {
        lines.push(line);
        line = '';
      }
      lines.push(word.slice(0, maxLength));
      word = word.slice(maxLength);
    }

    if (!line) {
      line = word;
    } else if (`${line} ${word}`.length <= maxLength) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  });

  if (line) lines.push(line);
  return lines;
}

export function createProjectBriefPdf(brief) {
  const pageWidth = 595;
  const pageHeight = 842;
  const left = 54;
  const contentWidth = pageWidth - left * 2;
  const pages = [];
  let commands;
  let y;

  const addPage = () => {
    commands = [
      'q 0.227 0.059 0.204 rg',
      `${left} 808 ${contentWidth} 4 re f`,
      'Q',
    ];
    pages.push(commands);
    y = 784;
    if (pages.length === 1) {
      addText('BRIEFREADY PROJECT BRIEF', left, y, 'F2', 19, '3A0F34');
      y -= 36;
    } else {
      addText('BRIEFREADY PROJECT BRIEF', left, y, 'F2', 11, '3A0F34');
      y -= 28;
    }
  };

  const addText = (text, x, baseline, font, size, color) => {
    const red = parseInt(color.slice(0, 2), 16) / 255;
    const green = parseInt(color.slice(2, 4), 16) / 255;
    const blue = parseInt(color.slice(4, 6), 16) / 255;
    commands.push(
      `BT /${font} ${size} Tf ${red.toFixed(3)} ${green.toFixed(3)} ${blue.toFixed(3)} rg ${x} ${baseline} Td <${encodePdfHex(text)}> Tj ET`,
    );
  };

  const ensureSpace = (height) => {
    if (y - height < 58) addPage();
  };

  addPage();
  BRIEF_SECTIONS.forEach(([heading, getContent]) => {
    ensureSpace(42);
    addText(heading, left, y, 'F2', 12, '3A0F34');
    y -= 20;

    const content = getContent(brief);
    const paragraphs = Array.isArray(content)
      ? content.length
        ? content.map((item) => `- ${item}`)
        : ['Not specified yet.']
      : [content || 'Not specified yet.'];

    paragraphs.forEach((paragraph) => {
      wrapText(paragraph).forEach((line) => {
        ensureSpace(14);
        addText(line, left + 6, y, 'F1', 10, '302934');
        y -= 14;
      });
    });
    y -= 9;
  });

  pages.forEach((page, index) => {
    page.push(
      `BT /F1 8 Tf 0.439 0.404 0.451 rg ${pageWidth - left - 42} 32 Td <${encodePdfHex(`Page ${index + 1}`)}> Tj ET`,
    );
  });

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((_, index) => `${5 + index * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];

  pages.forEach((page, index) => {
    const pageId = 5 + index * 2;
    const streamId = pageId + 1;
    const stream = `${page.join('\n')}\n`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamId} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

export function createProjectBriefPdfFilename(date = new Date()) {
  const timestamp = date
    .toISOString()
    .replace(/[-:T]/g, '')
    .replace(/\.(\d{3})Z$/, '-$1');
  return `BriefReady-Project-Brief-${timestamp}.pdf`;
}

export function downloadProjectBriefPdf(brief) {
  if (!globalThis.URL?.createObjectURL || !globalThis.document) {
    throw new Error('PDF downloads are not available in this browser.');
  }

  const pdf = createProjectBriefPdf(brief);
  const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = createProjectBriefPdfFilename();
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
