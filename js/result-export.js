import { answerLabels, markLabel } from './result-review.js';

const WORD_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function resultFilename({ firstName, lastName, groupName }) {
  const name = [firstName, lastName, groupName].map(part => part
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, '_')
    .trim()
    .slice(0, 80)
    .replace(/[.\s\p{Cs}]+$/u, '')).filter(Boolean).join(' ');
  const reserved = /^(?:CON|PRN|AUX|NUL|(?:COM|LPT)[1-9¹²³])\s*(?:\.|$)/iu;
  return (name ? (reserved.test(name) ? '_' + name : name) : 'Результат контрольной') + '.docx';
}

async function createDocument({ rows, practice, tests, assignments, reason, finalGrade }) {
  const { Document, HeadingLevel, Packer, Paragraph, Tab, TextRun } = await import('../vendor/docx.js');
  const text = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\p{Cs}\ufffe\uffff]/gu, '');
  const styled = (value, heading) => new Paragraph({ text: value, heading });
  const row = ([label, value]) => new Paragraph({ children: [
    new TextRun({ text: text(label), bold: true }),
    new TextRun(' — ' + text(value)),
  ] });
  const codeLines = (source, keepNext = false) => text(source).split(/\r\n|\r|\n/u).map(line => {
    const children = line.split('\t').flatMap((part, index) => index ? [new Tab(), part] : [part]);
    return new Paragraph({ style: 'AnswerCode', keepNext, children: [new TextRun({ children })] });
  });
  const sectionHeading = title => new Paragraph({ text: title, heading: HeadingLevel.HEADING_1, pageBreakBefore: true });

  const content = [styled('Результат контрольной работы', HeadingLevel.TITLE)];
  if (reason) content.push(new Paragraph(text(reason)));
  content.push(...rows.map(row));
  if (practice.length) {
    content.push(styled('Оценки за практику', HeadingLevel.HEADING_1), ...practice.map(row));
  }
  if (finalGrade !== null) content.push(styled('Итоговая оценка ' + finalGrade, HeadingLevel.HEADING_1));
  if (tests.length) {
    content.push(sectionHeading('Разбор тестов'));
    for (const test of tests) {
      content.push(styled(text(test.title), HeadingLevel.HEADING_2));
      for (const question of test.questions) {
        content.push(new Paragraph({
          spacing: { before: 160, after: 50 }, keepNext: Boolean(question.code || question.note || question.options.length),
          children: [new TextRun({ text: question.number + '. ' + text(question.text), bold: true })],
        }));
        if (question.code) content.push(...codeLines(question.code, Boolean(question.note || question.options.length)));
        if (question.note) content.push(new Paragraph({ text: text(question.note), keepNext: question.options.length > 0 }));
        for (const [index, option] of question.options.entries()) {
          const labels = answerLabels(option);
          const children = [new TextRun({ text: text(option.label), font: question.codeOptions ? 'Consolas' : 'Arial' })];
          if (labels) children.push(new TextRun({ text: ' — ' + labels, bold: true }));
          content.push(new Paragraph({ spacing: { after: 30 }, keepNext: index < question.options.length - 1, children }));
        }
      }
    }
  }
  if (assignments.length) {
    content.push(sectionHeading('Практические задания'));
    for (const { name, instructions, examples, marks, note, source } of assignments) {
      content.push(styled(text(name), HeadingLevel.HEADING_2));
      content.push(...instructions.map((line, index) => new Paragraph((index + 1) + '. ' + text(line))));
      for (const [index, example] of (examples ?? []).entries()) {
        content.push(styled('Пример ' + (index + 1), HeadingLevel.HEADING_3),
          new Paragraph('Что ввести'), ...codeLines(example.input),
          new Paragraph('Что должно получиться'), ...codeLines(example.output));
        if (example.note) content.push(new Paragraph(text(example.note)));
      }
      if (marks.length) {
        content.push(styled('Отметки преподавателя', HeadingLevel.HEADING_3));
        content.push(...marks.map(mark => row([markLabel(mark), mark.text])));
      } else if (note) content.push(new Paragraph(note));
      if (source !== undefined) {
        content.push(styled('Ответ ученика', HeadingLevel.HEADING_3),
          ...(source ? codeLines(source) : [new Paragraph('Ответ отсутствует.')]));
      }
    }
  }

  const file = new Document({
    title: 'Результат контрольной работы',
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 22, color: '000000' }, paragraph: { spacing: { after: 110 } } },
        title: { run: { font: 'Arial', size: 42, bold: true, color: '000000' }, paragraph: { spacing: { after: 320 } } },
        heading1: { run: { font: 'Arial', size: 27, bold: true, color: '000000' }, paragraph: { spacing: { before: 220, after: 120 } } },
        heading2: { run: { font: 'Arial', size: 23, bold: true, color: '000000' }, paragraph: { spacing: { before: 220, after: 120 } } },
        heading3: { run: { font: 'Arial', size: 22, bold: true, color: '000000' }, paragraph: { spacing: { before: 180, after: 80 } } },
      },
      paragraphStyles: [{
        id: 'AnswerCode', name: 'Код ответа', basedOn: 'Normal',
        run: { font: 'Consolas', size: 19, color: '000000' },
        paragraph: { spacing: { before: 0, after: 0, line: 240 } },
      }],
    },
    sections: [{ children: content, properties: { page: { size: { width: 11906, height: 16838 } } } }],
  });
  return Packer.toBlob(file);
}

export async function saveResultDocument(student, result) {
  const filename = resultFilename(student);
  let handle;
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      handle = await window.showSaveFilePicker({
        id: 'school-exam-results',
        suggestedName: filename,
        types: [{ description: 'Документ Word', accept: { [WORD_MIME]: ['.docx'] } }],
      });
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      // The picker may be unavailable in this browser context. Use a download instead.
    }
  }

  const file = await createDocument(result);
  if (handle) {
    let writer;
    try {
      writer = await handle.createWritable();
      await writer.write(file);
      await writer.close();
      return 'saved';
    } catch {
      await writer?.abort().catch(() => {});
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  return 'download';
}
