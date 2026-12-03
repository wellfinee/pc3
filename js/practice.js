import { cppPractice, previousCppPractice } from './cpp-practice.js?v=3';
import { biPractice } from './bi-practice.js?v=2';
import { advancedPythonPractice, basicPythonPractice, previousAdvancedPythonPractice } from './python-practice.js?v=3';

const PRACTICE_TOPIC = 'Круговорот воды в природе';
const pythonPractice = new Map([
  ['python-basic', basicPythonPractice],
  ['python-advanced', advancedPythonPractice],
  ['python-advanced-previous', previousAdvancedPythonPractice],
]);

const sectionTitles = ['Испарение', 'Образование облаков', 'Осадки и возвращение воды', 'Значение круговорота воды'];
const wordFacts = [
  'Солнце нагревает поверхность Земли. Жидкая вода испаряется с поверхности водоёмов и почвы. Высыхание лужи — пример испарения.',
  'При подъёме влажный воздух может охлаждаться. Водяной пар конденсируется в мелкие капли. Облако состоит из капель воды, кристаллов льда или и тех и других.',
  'Вода возвращается на поверхность в виде дождя или снега. Часть воды впитывается в почву, часть стекает в ручьи и реки. Реки переносят воду к озёрам, морям и океанам.',
  'Круговорот связывает воду в атмосфере, на поверхности и в почве. Осадки пополняют запасы пресной воды. Влага в почве нужна растениям.',
];

function getOfficeAssignments(wordOnly) {
  const word = {
    id: 'word',
    name: 'Word',
    instructions: [
      'Создайте доклад на тему «' + PRACTICE_TOPIC + '». Оформите титульный лист по требованиям вашей организации.',
      'Объём доклада — не менее 10 страниц с содержимым, включая титульный лист, оглавление и список использованной литературы.',
      'Расположите части документа в таком порядке: титульный лист, автоматическое оглавление, введение, основная часть, заключение, список использованной литературы.',
      'Во введении назовите тему и цель доклада. В основной части сделайте четыре раздела: «' + sectionTitles.join('», «') + '». В заключении подведите итоги доклада.',
      'Материал можно взять из ChatGPT или интернета. Подберите текст в научном стиле: с фактами, нейтральными формулировками и терминами «испарение», «конденсация», «осадки». В списке литературы укажите использованные материалы. Для интернет-источников укажите название и ссылку.',
      'Для основного текста установите Times New Roman, 14 пт, выравнивание по ширине и межстрочный интервал 1,5.',
      'На вкладке «Ссылки → Добавить текст» назначьте уровень 1 заголовкам «Введение», «Основная часть», «Заключение» и «Список использованной литературы». Четырём разделам основной части назначьте уровень 2. Вставьте автоматическое оглавление после титульного листа и перед проверкой обновите его целиком.',
    ],
    criteria: [
      { id: 'cover', text: 'Титульный лист оформлен по требованиям организации.', points: 3 },
      { id: 'length', text: 'В документе не менее 10 страниц с содержимым.', points: 3 },
      { id: 'introduction', text: 'Во введении указаны тема и цель доклада.', points: 2 },
      { id: 'main-sections', text: 'В основной части есть все четыре указанных раздела с текстом по теме.', points: 4 },
      { id: 'conclusion', text: 'В заключении подведены итоги доклада.', points: 2 },
      { id: 'references', text: 'Есть список использованных материалов. Для интернет-источников указаны названия и ссылки.', points: 2 },
      { id: 'style', text: 'Текст выдержан в научном стиле и использует термины «испарение», «конденсация» и «осадки» по смыслу.', points: 2 },
      { id: 'font', text: 'Основной текст набран шрифтом Times New Roman.', points: 2 },
      { id: 'size', text: 'Размер основного текста — 14 пт.', points: 2 },
      { id: 'alignment', text: 'Основной текст выровнен по ширине.', points: 2 },
      { id: 'spacing', text: 'Межстрочный интервал основного текста — 1,5.', points: 2 },
      { id: 'contents-structure', text: 'Автоматическое оглавление после титульного листа содержит все заголовки на заданных уровнях и актуальные номера страниц.', points: 4 },
    ],
  };

  if (wordOnly) return [word];

  return [word, {
    id: 'powerpoint',
    name: 'PowerPoint',
    instructions: [
      'Создайте ровно пять слайдов. На первом укажите тему «' + PRACTICE_TOPIC + '», имя, фамилию и группу.',
      'Слайды 2–5 озаглавьте по порядку: «' + sectionTitles.join('», «') + '». На каждом напишите по два коротких предложения по теме.',
      'На всех слайдах поставьте размер заголовков не меньше 28 пт, остального текста — не меньше 20 пт.',
      'На двух разных слайдах добавьте по одному рисунку или фигуре по теме. Например, стрелку для испарения и каплю для осадков. Разместите их так, чтобы текст оставался видимым.',
      'Примените один и тот же эффект перехода ко всем пяти слайдам.',
    ],
    criteria: [
      { id: 'count', text: 'В презентации ровно пять слайдов.', points: 4 },
      { id: 'title', text: 'На первом слайде есть тема, имя, фамилия и группа.', points: 4 },
      { id: 'headings', text: 'У слайдов 2–5 правильные заголовки в заданном порядке.', points: 5 },
      { id: 'text', text: 'На каждом слайде со 2-го по 5-й есть по два коротких предложения по теме.', points: 6 },
      { id: 'size', text: 'Заголовки не меньше 28 пт, остальной текст не меньше 20 пт.', points: 4 },
      { id: 'visuals', text: 'На двух разных слайдах есть рисунок или фигура по теме, текст остаётся видимым.', points: 4 },
      { id: 'transition', text: 'Ко всем слайдам применён один и тот же эффект перехода.', points: 3 },
    ],
  }];
}

export function getPracticePlan(program) {
  if (program === 'theory') return { assignments: [] };
  const pythonAssignments = pythonPractice.get(program);
  if (pythonAssignments) {
    return {
      topic: pythonAssignments.length === 2 ? 'Две программы на Python' : 'Три программы на Python',
      hint: 'Код и результаты последних запусков доступны преподавателю в разделе проверки.',
      editor: 'python',
      assignments: pythonAssignments,
    };
  }
  if (program === 'cpp' || program === 'cpp-previous') {
    const assignments = program === 'cpp' ? cppPractice : previousCppPractice;
    return {
      topic: assignments.length === 1 ? 'Одна программа на C++' : 'Три программы на C++',
      hint: 'Код и результаты последних запусков доступны преподавателю в разделе проверки.',
      editor: 'cpp',
      assignments,
    };
  }
  if (program === 'web') {
    return {
      topic: 'Страница школьного клуба',
      hint: 'Код и предпросмотр страницы доступны преподавателю в разделе проверки.',
      editor: 'web',
      assignments: biPractice,
    };
  }
  return {
    topic: PRACTICE_TOPIC,
    hint: 'Покажите готовые файлы преподавателю на компьютере.',
    facts: wordFacts,
    assignments: getOfficeAssignments(program === 'word'),
  };
}

export function scorePractice(assignments, marked) {
  return assignments.map(assignment => {
    const { id, name, criteria } = assignment;
    const matches = criteria.filter(criterion => marked[id]?.includes(criterion.id));
    return {
      id,
      name,
      checked: matches.map(criterion => criterion.id),
      points: matches.reduce((sum, criterion) => sum + criterion.points, 0),
      assignment,
    };
  });
}
