import { BLOCK_POINTS, MAX_VIOLATIONS, TEST_POINTS, isStudentPassword, isTeacherPassword } from './config.js?v=2';
import { groups, previousGroups } from './questions.js?v=2';
import { createAttempt, currentQuestion, findAttemptGroup, isUnfinished, recordAnswer, recordViolation } from './attempt.js?v=3';
import { AttemptStorage, ATTEMPT_KEY } from './storage.js';
import { calculateResult, grade } from './grading.js';
import { getPracticePlan, scorePractice } from './practice.js?v=4';
import { renderPracticeExamples } from './practice-examples.js';
import { answerLabels, markLabel, reviewPractice, reviewTests } from './result-review.js?v=2';
import { saveResultDocument } from './result-export.js?v=2';
import { createCodingWorkspace } from './coding-workspace.js?v=2';
import { createWebPreview, renderWebPreview } from './web-preview.js';
import { checkProtectedMode, enterFullscreen, leaveFullscreen, monitorExam } from './security.js';
import { Siren } from './audio.js';

const State = Object.freeze({
  AUTH_REQUIRED: 'auth',
  SETUP: 'setup',
  TESTING: 'testing',
  CODING: 'coding',
  LOCKED: 'locked',
  RESULT: 'result',
  PRACTICE: 'practice',
  UNAVAILABLE: 'unavailable',
});

const byId = id => document.getElementById(id);
const questionGroups = [...groups, ...previousGroups];
const scores = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const storage = new AttemptStorage();
const siren = new Siren();
const coding = createCodingWorkspace({ canInteract: canCode, onSave: saveCoding, onFinish: finishCoding });
const security = monitorExam(onViolation, coding.clipboard);
const groupField = byId('group');
const options = byId('options');
const practiceForm = byId('practice-form');
const practiceRows = byId('practice-rows');
const resultForm = byId('result-unlock-form');
const fullscreenError = 'Не удалось включить полноэкранный режим. Разрешите его и повторите попытку.';
const saveError = 'Не удалось сохранить данные. Проверьте доступ к хранилищу браузера и обновите страницу.';
const passwordError = 'Неверный пароль. Попробуйте ещё раз.';

let state;
let attempt;
let pending;
let resultAction;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function setMessage(id, text = '') {
  const node = byId(id);
  node.textContent = text;
  node.hidden = !text;
}

function transition(next, focus = next + '-title', showResultAlongside = false) {
  if (state === State.CODING && next !== State.CODING) coding.close();
  pending = null;
  state = next;
  security.setMode(isProtectedState() ? state : null);
  document.querySelector('.workspace').classList.toggle('with-result', showResultAlongside);
  for (const screen of Object.values(State)) {
    const visible = screen === next || (screen === State.RESULT && showResultAlongside);
    byId(screen).hidden = !visible;
    byId(screen).inert = !visible;
  }
  if (next !== State.TESTING) {
    byId('question-title').textContent = '';
    renderQuestionCode();
    options.replaceChildren();
  }
  for (const field of document.querySelectorAll('input[type="password"]')) {
    field.value = '';
    field.disabled = false;
  }
  byId('start').disabled = false;
  for (const button of byId('unlock-form').querySelectorAll('button')) button.disabled = false;
  byId('result-unlock-action').disabled = false;
  byId('result-unlock-back').disabled = false;
  byId(focus).focus();
}

function fail(message) {
  byId('unavailable-message').textContent = message;
  transition(State.UNAVAILABLE);
  siren.stop();
  leaveFullscreen();
}

function save(updated) {
  try {
    storage.write(updated);
    attempt = updated;
    return true;
  } catch {
    fail(saveError);
    return false;
  }
}

function acceptPassword(input, error, verify, message = passwordError) {
  const accepted = verify(input.value);
  input.value = '';
  setMessage(error, accepted ? '' : message);
  if (!accepted) input.focus();
  return accepted;
}

function auth(showPrevious = false) {
  setMessage('auth-error');
  byId('previous-result').hidden = !attempt || showPrevious;
  if (showPrevious) renderResult();
  transition(State.AUTH_REQUIRED, showPrevious ? 'result-title' : 'auth-password', showPrevious);
  if (showPrevious) byId('result-title').scrollIntoView({ block: 'nearest' });
}

byId('auth-form').addEventListener('submit', event => {
  event.preventDefault();
  if (state !== State.AUTH_REQUIRED || isUnfinished(attempt) || pending) return;
  const input = byId('auth-password');
  if (event.submitter?.value === 'result') {
    if (!attempt || !acceptPassword(input, 'auth-error', isTeacherPassword,
      'Для просмотра предыдущего результата нужен пароль преподавателя.')) return;
    renderResult();
    transition(State.RESULT);
    return;
  }
  if (!acceptPassword(input, 'auth-error', isStudentPassword)) return;
  byId('setup-form').reset();
  groupField.replaceChildren(new Option('Выберите группу', ''));
  for (const group of groups) groupField.add(new Option(group.name, group.id));
  renderTestList();
  setMessage('setup-error');
  transition(State.SETUP, 'first-name');
});

function renderTestList() {
  const group = groups.find(item => item.id === groupField.value);
  byId('test-summary').hidden = !group;
  byId('test-list').replaceChildren(...(group?.tests ?? []).map(test =>
    element('li', test.title + ' · ' + test.questions.length + ' вопр. · до ' + (test.maxPoints ?? TEST_POINTS) + ' баллов')));
}

groupField.addEventListener('change', () => {
  if (state === State.SETUP) renderTestList();
});
byId('setup-back').addEventListener('click', () => {
  if (state !== State.SETUP || pending) return;
  byId('setup-form').reset();
  auth();
});

async function requestProtectedMode(controls, errorId) {
  const token = {};
  pending = token;
  for (const control of controls) control.disabled = true;
  setMessage(errorId);
  siren.prepare();
  const fullscreen = await enterFullscreen();
  if (pending !== token) {
    if (!isProtectedState()) leaveFullscreen();
    return false;
  }
  pending = null;
  for (const control of controls) control.disabled = false;
  if (!fullscreen || checkProtectedMode()) {
    if (fullscreen) leaveFullscreen();
    setMessage(errorId, fullscreenError);
    return false;
  }
  return true;
}

byId('setup-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (state !== State.SETUP || pending || isUnfinished(attempt)) return;
  const firstName = byId('first-name').value.trim();
  const lastName = byId('last-name').value.trim();
  const group = groups.find(item => item.id === groupField.value);
  if (!firstName || !lastName || !group) {
    setMessage('setup-error', 'Укажите имя, фамилию и группу ученика.');
    (!firstName ? byId('first-name') : !lastName ? byId('last-name') : groupField).focus();
    return;
  }
  if (!(await requestProtectedMode([byId('start')], 'setup-error'))) return;
  if (state !== State.SETUP || !save(createAttempt(firstName, lastName, group))) return;
  byId('setup-form').reset();
  beginTesting();
});

function studentName() {
  return attempt.firstName + ' ' + attempt.lastName;
}

function renderQuestionCode(code = '') {
  byId('question-code-text').textContent = code;
  byId('question-code').hidden = !code;
}

function renderQuestion() {
  const question = currentQuestion(attempt, questionGroups);
  if (!question) {
    fail('Сохранённый вопрос не найден. Восстановите набор вопросов, с которым началась попытка.');
    return false;
  }

  const test = attempt.tests[attempt.testIndex];
  byId('student-caption').textContent = studentName() + ' · ' + attempt.groupName;
  byId('test-caption').textContent = 'Тест ' + (attempt.testIndex + 1) + ' из ' + attempt.tests.length + ' · ' + test.title;
  byId('question-number').textContent = 'Вопрос ' + (attempt.questionIndex + 1) + ' из ' + test.questions.length;
  byId('progress').max = attempt.tests.reduce((count, item) => count + item.questions.length, 0);
  byId('progress').value = attempt.answers.length;
  byId('last-warning').hidden = attempt.violations !== MAX_VIOLATIONS - 1;
  const languageNote = { cpp: 'C++20. Необходимые заголовки подключены.', python: 'Python 3.' };
  setMessage('question-context', languageNote[question.language]);
  byId('question-title').textContent = question.text;
  renderQuestionCode(question.code);
  options.replaceChildren(...question.options.map(option => {
    const label = element('label');
    label.className = 'option';
    const radio = element('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = option.id;
    label.append(radio, element(question.codeOptions ? 'code' : 'span', option.label));
    return label;
  }));
  byId('confirm-answer').disabled = true;
  return true;
}

function beginTesting() {
  if (!renderQuestion()) return;
  transition(State.TESTING, 'question-title');
  const reason = checkProtectedMode();
  if (reason) onViolation(reason);
}

function isProtectedState() {
  return state === State.TESTING || state === State.CODING;
}

function canCode() {
  if (state !== State.CODING || attempt?.status !== 'active') return false;
  const reason = checkProtectedMode();
  if (reason) onViolation(reason);
  return !reason;
}

function beginCoding() {
  byId('coding-student').textContent = studentName() + ' · ' + attempt.groupName;
  const plan = practicePlan();
  const titles = { cpp: 'Практика C++', web: 'Практика HTML и CSS', python: 'Практика Python' };
  byId('coding-title').textContent = titles[plan.editor];
  transition(State.CODING);
  coding.open(plan, attempt.coding);
  canCode();
}

function saveCoding(draft) {
  if (state === State.CODING && attempt?.status === 'active') save({ ...attempt, coding: draft });
}

function finishCoding(draft) {
  if (!canCode() || !save({ ...attempt, status: 'completed', coding: draft })) return;
  auth(true);
  leaveFullscreen();
}

options.addEventListener('change', () => {
  if (state === State.TESTING) byId('confirm-answer').disabled = !options.querySelector(':checked');
});
byId('answer-form').addEventListener('submit', event => {
  event.preventDefault();
  if (state !== State.TESTING || attempt?.status !== 'active') return;
  const reason = checkProtectedMode();
  if (reason) {
    onViolation(reason);
    return;
  }
  const selection = options.querySelector(':checked');
  const question = currentQuestion(attempt, questionGroups);
  if (!selection || !question) return;
  const updated = recordAnswer(attempt, question, selection.value);
  if (!updated) return;
  if (updated.status === 'completed') {
    const program = findAttemptGroup(updated, questionGroups)?.practiceProgram;
    if (getPracticePlan(program).editor) {
      if (save({ ...updated, status: 'active', coding: { selected: '', files: [] } })) beginCoding();
      return;
    }
    if (program === 'theory') updated.finalGrade = calculateResult(updated).finalGrade;
  }
  if (!save(updated)) return;
  if (attempt.status === 'completed') {
    auth(true);
    leaveFullscreen();
  } else if (renderQuestion()) {
    byId('question-title').focus();
  }
});

function details(id, rows) {
  byId(id).replaceChildren(...rows.flatMap(([label, value]) => [
    element('dt', label), element('dd', value),
  ]));
}

function lockScreen() {
  details('lock-details', [
    ['Ученик', studentName()],
    ['Группа', attempt.groupName],
    ['Причина блокировки', attempt.reason],
    ['Нарушения', attempt.violations + ' из ' + MAX_VIOLATIONS],
  ]);
  byId('lock-warning').hidden = attempt.violations !== MAX_VIOLATIONS - 1;
  setMessage('unlock-error');
  transition(State.LOCKED, 'unlock-password');
  siren.start();
}

function onViolation(reason) {
  if (!isProtectedState() || attempt?.status !== 'active') return;
  security.setMode(null);
  const current = state === State.CODING ? { ...attempt, coding: coding.snapshot() } : attempt;
  if (!save(recordViolation(current, reason))) return;
  if (attempt.status === 'locked') lockScreen();
  else {
    auth(true);
    siren.stop();
    leaveFullscreen();
  }
}

async function resume(controls, errorId, resetCount) {
  if (!attempt.coding && !currentQuestion(attempt, questionGroups)) {
    setMessage(errorId, 'Сохранённый вопрос не найден. Восстановите исходный набор вопросов.');
    return;
  }
  if (!(await requestProtectedMode(controls, errorId))) return;
  if (!save({
    ...attempt,
    status: 'active',
    reason: '',
    violations: resetCount ? 0 : attempt.violations,
    finalGrade: null,
  })) return;
  siren.stop();
  if (attempt.coding) beginCoding();
  else beginTesting();
}

byId('unlock-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (state !== State.LOCKED || pending) return;
  const input = byId('unlock-password');
  if (!acceptPassword(input, 'unlock-error', isTeacherPassword)) return;
  const action = event.submitter?.value;
  if (action === 'cancel') {
    if (save({ ...attempt, status: 'cancelled', reason: 'Преподаватель аннулировал попытку.' })) {
      siren.stop();
      auth(true);
      leaveFullscreen();
    }
    return;
  }
  await resume([input, ...event.currentTarget.querySelectorAll('button')], 'unlock-error', action === 'reset');
});

function practicePlan() {
  const group = findAttemptGroup(attempt, questionGroups);
  return getPracticePlan(group?.practiceProgram);
}

function renderPracticeInstructions(plan, assignments) {
  byId('practical-assignment').hidden = assignments.length === 0;
  byId('practical-topic').textContent = plan?.topic ?? '';
  byId('practical-hint').textContent = plan?.hint ?? '';
  const facts = byId('practical-facts');
  facts.hidden = !plan?.facts?.length;
  facts.open = false;
  byId('practical-fact-list').replaceChildren(...(plan?.facts ?? []).map(text => element('li', text)));
  byId('practical-instructions').replaceChildren(...assignments.map(assignment => {
    const card = element('div');
    card.className = 'practice-instructions';
    const instructions = element('ol');
    instructions.append(...assignment.instructions.map(text => element('li', text)));
    card.append(element('h3', assignment.name), instructions, ...renderPracticeExamples(assignment.examples));
    if (assignment.source !== undefined) {
      const submission = element('details');
      submission.className = 'submitted-code';
      submission.append(element('summary', 'Ответ ученика'), element(assignment.source ? 'pre' : 'p',
        assignment.source || 'Ответ отсутствует.'));
      card.append(submission);
    }
    if (assignment.marks.length) {
      const marks = element('details');
      marks.className = 'result-review';
      const list = element('ul');
      list.className = 'review-choices';
      list.append(...assignment.marks.map(mark => {
        const row = element('li');
        row.append(element('span', mark.text), element('strong', markLabel(mark)));
        return row;
      }));
      marks.append(element('summary', 'Отметки преподавателя'), list);
      card.append(marks);
    } else if (assignment.note) {
      const note = element('p', assignment.note);
      note.className = 'muted review-note';
      card.append(note);
    }
    return card;
  }));
}

function renderTestReview(tests) {
  byId('theory-review').hidden = !tests.length;
  byId('test-reviews').replaceChildren(...tests.map(test => {
    const section = element('details');
    const questions = element('ol');
    questions.className = 'review-questions';
    questions.append(...test.questions.map(question => {
      const item = element('li');
      item.append(element('p', question.text));
      if (question.code) {
        const code = element('pre', question.code);
        code.className = 'question-code';
        item.append(code);
      }
      if (question.note) {
        const note = element('p', question.note);
        note.className = 'muted review-note';
        item.append(note);
      }
      if (question.options.length) {
        const options = element('ul');
        options.className = 'review-choices';
        options.append(...question.options.map(option => {
          const choice = element('li');
          choice.append(element(question.codeOptions ? 'code' : 'span', option.label));
          const labels = answerLabels(option);
          if (labels) choice.append(element('strong', labels));
          return choice;
        }));
        item.append(options);
      }
      return item;
    }));
    section.append(element('summary', test.title), questions);
    return section;
  }));
}

function practiceGradeText(points) {
  return scores.format(points) + ' из ' + BLOCK_POINTS + ' · оценка ' + grade(points);
}

function resultRows(result) {
  const rows = [['Ученик', studentName()], ['Группа', attempt.groupName]];
  if (attempt.status === 'completed') {
    attempt.tests.forEach((test, index) => {
      rows.push(['Тест ' + (index + 1) + ' · ' + test.title, scores.format(result.testPoints[index]) + ' из ' + result.testMaximums[index]]);
    });
    rows.push(['Теоретический блок', scores.format(result.theoryPoints) + ' из ' + result.theoryMaximum],
      ['Оценка за теорию', result.theoryGrade]);
  }
  rows.push(['Нарушения', attempt.violations + ' из ' + MAX_VIOLATIONS]);
  if (attempt.status === 'disqualified') rows.push(['Последнее нарушение', attempt.reason]);
  return rows;
}

function renderResult() {
  const completed = attempt.status === 'completed';
  const disqualified = attempt.status === 'disqualified';
  const result = calculateResult(attempt);
  setMessage('result-message', disqualified
    ? 'Контрольная работа аннулирована в связи с нарушением правил проведения. Итоговая оценка: 2.'
    : completed ? '' : attempt.reason);
  details('result-details', resultRows(result));
  const plan = completed ? practicePlan() : null;
  renderPracticeInstructions(plan, plan ? reviewPractice(attempt, plan) : []);
  renderTestReview(reviewTests(attempt, questionGroups));
  const practiceRequired = Boolean(plan?.assignments.length);
  const practiceGraded = completed && attempt.practice.length > 0;
  byId('practice-summary').hidden = !practiceGraded;
  byId('practice-list').replaceChildren(...attempt.practice.map(task =>
    element('li', task.name + ' · ' + practiceGradeText(task.points))));
  byId('practice-status').hidden = !practiceRequired || practiceGraded;
  const finalGradeAvailable = disqualified || (completed && (!practiceRequired || practiceGraded));
  byId('grade-box').hidden = !finalGradeAvailable;
  byId('save-result').hidden = !finalGradeAvailable && attempt.status !== 'cancelled';
  setMessage('save-result-status');
  byId('final-grade').textContent = result.finalGrade;
  byId('practice-open').hidden = !practiceRequired;
  byId('resume-open').hidden = completed;
  closeResultForm();
}

function resultVisible() {
  return (state === State.RESULT || state === State.AUTH_REQUIRED) && !byId('result').hidden;
}

function closeResultForm() {
  resultAction = null;
  resultForm.hidden = true;
  byId('result-actions').hidden = false;
  byId('result-password').value = '';
  setMessage('result-error');
}

function openResultForm(action) {
  if (!resultVisible() || pending) return;
  resultAction = action;
  byId('result-actions').hidden = true;
  resultForm.hidden = false;
  byId('result-unlock-action').textContent = action === 'practice'
    ? 'Открыть чек-лист'
    : 'Сбросить нарушения и продолжить';
  byId('result-password').focus();
}

byId('practice-open').addEventListener('click', () => openResultForm('practice'));
byId('resume-open').addEventListener('click', () => openResultForm('resume'));
byId('save-result').addEventListener('click', async event => {
  const button = event.currentTarget;
  if (!resultVisible() || button.hidden || button.disabled || pending) return;

  const current = attempt;
  const result = calculateResult(current);
  const report = {
    rows: resultRows(result),
    practice: current.practice.map(task => [task.name, practiceGradeText(task.points)]),
    tests: reviewTests(current, questionGroups),
    assignments: current.status === 'completed' ? reviewPractice(current, practicePlan()) : [],
    reason: current.status === 'completed' ? '' : current.reason || 'Контрольная работа аннулирована.',
    finalGrade: byId('grade-box').hidden ? null : result.finalGrade,
  };
  button.disabled = true;
  setMessage('save-result-status');
  const messages = {
    saved: 'Документ сохранён.',
    download: 'Скачивание началось. Проверьте список загрузок браузера.',
    error: 'Не удалось сохранить документ. Попробуйте ещё раз.',
  };
  try {
    const outcome = await saveResultDocument(current, report).catch(() => 'error');
    if (attempt === current && resultVisible()) setMessage('save-result-status', messages[outcome]);
  } finally {
    button.disabled = false;
  }
});
byId('next-student').addEventListener('click', () => {
  if (resultVisible() && !pending) auth();
});
byId('result-unlock-back').addEventListener('click', () => {
  if (!resultVisible() || pending) return;
  const focus = resultAction === 'practice' ? 'practice-open' : 'resume-open';
  closeResultForm();
  byId(focus).focus();
});
resultForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!resultVisible() || pending || !resultAction) return;
  const input = byId('result-password');
  if (!acceptPassword(input, 'result-error', isTeacherPassword)) return;
  if (resultAction === 'practice' && attempt.status === 'completed' && practicePlan().assignments.length > 0) openPractice();
  else if (resultAction === 'resume' && ['disqualified', 'cancelled'].includes(attempt.status)) {
    await resume([input, byId('result-unlock-action'), byId('result-unlock-back')], 'result-error', true);
  }
});

function renderChecklist(assignment, language) {
  const checklist = element('fieldset');
  checklist.className = 'checklist';
  checklist.append(element('legend', assignment.name));
  const file = attempt.coding?.files.find(entry => entry.id === assignment.id);
  if (file) {
    const submission = element('details');
    submission.className = 'submitted-code';
    const web = language === 'web';
    submission.append(element('summary', web ? 'Код и предпросмотр' : 'Код и последний запуск'), element('pre', file.source));
    if (web) {
      const viewport = element('div');
      viewport.className = 'preview-viewport';
      const preview = createWebPreview('Предпросмотр сданной страницы');
      renderWebPreview(preview, file.source);
      viewport.append(preview);
      submission.append(viewport);
    } else {
      if (file.input) submission.append(element('p', 'Входные данные'), element('pre', file.input));
      if (file.status) submission.append(element('p', file.status));
      const output = [file.diagnostics, file.output].filter(Boolean).join('\n');
      if (output) submission.append(element('pre', output));
    }
    checklist.append(submission);
  }
  const saved = attempt.practice.find(task => task.id === assignment.id);
  for (const criterion of assignment.criteria) {
    const label = element('label');
    const input = element('input');
    input.type = 'checkbox';
    input.name = assignment.id;
    input.value = criterion.id;
    input.checked = saved?.checked?.includes(criterion.id) ?? false;
    const weight = element('span', '+' + criterion.points);
    weight.className = 'criterion-weight';
    label.append(input, element('span', criterion.text), weight);
    checklist.append(label);
  }
  const total = element('p');
  total.id = 'practice-total-' + assignment.id;
  total.className = 'checklist-total';
  checklist.append(total);
  return checklist;
}

function readPractice() {
  const { assignments } = practicePlan();
  const entries = new FormData(practiceForm);
  const marked = Object.fromEntries(assignments.map(({ id }) => [id, entries.getAll(id)]));
  return scorePractice(assignments, marked);
}

function previewPractice() {
  const practice = readPractice();
  for (const task of practice) byId('practice-total-' + task.id).textContent = practiceGradeText(task.points);
  byId('practice-preview-final').textContent = calculateResult({ ...attempt, practice }).finalGrade;
}

function openPractice() {
  const { theoryGrade } = calculateResult(attempt);
  byId('practice-student').textContent = studentName() + ' · ' + attempt.groupName + ' · оценка за теорию ' + theoryGrade;
  byId('practice-legacy').hidden = attempt.practice.every(task => Array.isArray(task.checked));
  const plan = practicePlan();
  practiceRows.replaceChildren(...plan.assignments.map(assignment => renderChecklist(assignment, plan.editor)));
  transition(State.PRACTICE);
  previewPractice();
}

practiceForm.addEventListener('change', () => {
  if (state === State.PRACTICE) previewPractice();
});
byId('practice-back').addEventListener('click', () => {
  if (state !== State.PRACTICE) return;
  practiceRows.replaceChildren();
  auth(true);
});
practiceForm.addEventListener('submit', event => {
  event.preventDefault();
  if (state !== State.PRACTICE || attempt.status !== 'completed') return;
  const updated = { ...attempt, practice: readPractice() };
  updated.finalGrade = calculateResult(updated).finalGrade;
  if (save(updated)) {
    practiceRows.replaceChildren();
    auth(true);
  }
});

function boot() {
  siren.stop();
  try {
    attempt = storage.read();
  } catch {
    fail('Не удалось прочитать сохранённую попытку. Проверьте доступ к хранилищу браузера.');
    return;
  }
  if (attempt?.status === 'active') {
    if (!save(recordViolation(attempt, 'Страница была обновлена или закрыта во время тестирования.'))) return;
    if (attempt.status === 'disqualified') {
      auth(true);
      return;
    }
  }
  if (attempt?.status === 'locked') lockScreen();
  else auth();
}

window.addEventListener('pageshow', event => {
  if (event.persisted) boot();
});
window.addEventListener('storage', event => {
  if (event.key !== ATTEMPT_KEY && event.key !== null) return;
  try {
    if (localStorage.getItem(ATTEMPT_KEY) === storage.raw) return;
  } catch {
    fail(saveError);
    return;
  }
  fail('Попытка изменилась в другой вкладке. Продолжите работу в ней или обновите эту страницу.');
});
for (const event of ['pointerdown', 'keydown', 'focus']) {
  window.addEventListener(event, () => {
    if (state === State.LOCKED) siren.prepare();
  });
}
byId('reload').addEventListener('click', () => location.reload());

boot();
