import { findAttemptGroup, restoreQuestion } from './attempt.js?v=3';

export function reviewTests(attempt, groups) {
  const bank = findAttemptGroup(attempt, groups);
  const answers = new Map(attempt.answers.filter(answer => typeof answer?.optionId === 'string')
    .map(answer => [answer.testId + '/' + answer.questionId, answer]));
  const completed = attempt.status === 'completed';
  const started = completed ? attempt.tests : attempt.tests.slice(0, attempt.testIndex + 1);
  return started.map((test, testIndex) => {
    const finished = completed || testIndex < attempt.testIndex;
    const questions = finished ? test.questions : test.questions.slice(0, attempt.questionIndex + 1);
    const bankTest = bank?.tests.find(item => item.id === test.id);
    return {
      title: 'Тест ' + (testIndex + 1) + ' · ' + test.title,
      questions: questions.map((saved, index) => {
        const answer = answers.get(test.id + '/' + saved.id);
        const snapshot = answer?.question;
        const question = snapshot?.id === saved.id && Array.isArray(snapshot.options)
          ? snapshot : restoreQuestion(saved, bankTest);
        const revealCorrect = finished || index < attempt.questionIndex || Boolean(answer);
        return {
          number: index + 1,
          text: question?.text ?? 'Формулировка вопроса недоступна.',
          code: question?.code,
          codeOptions: question?.codeOptions,
          options: (question?.options ?? []).map(option => ({
            label: option.label,
            selected: option.id === answer?.optionId,
            correct: revealCorrect && option.id === question.correctId,
          })),
          note: !answer ? 'Ответ не выбран.' : question?.options.some(option => option.id === answer.optionId)
            ? '' : 'Выбранный ответ недоступен.',
        };
      }),
    };
  });
}

export function reviewPractice(attempt, plan) {
  const savedAssignments = attempt.practice.map(task => task.assignment);
  const assignments = savedAssignments.length && savedAssignments.every(task => Array.isArray(task?.criteria))
    ? savedAssignments : plan.assignments;
  return assignments.map(task => {
    const saved = attempt.practice.find(entry => entry.id === task.id || (!entry.id && entry.name === task.name));
    const hasMarks = Array.isArray(saved?.checked);
    return {
      ...task,
      source: attempt.coding?.files.find(file => file.id === task.id)?.source,
      note: !saved ? 'Преподаватель ещё не проверил задание.' : hasMarks ? '' : 'Отметки по отдельным пунктам недоступны для этой попытки.',
      marks: hasMarks ? task.criteria.map(({ id, text, points }) => ({
        text, points, checked: saved.checked.includes(id),
      })) : [],
    };
  });
}

export function answerLabels({ selected, correct }) {
  const labels = [];
  if (selected) labels.push('Выбор ученика');
  if (correct) labels.push('Правильный ответ');
  return labels.join(' · ');
}

export function markLabel({ checked, points }) {
  return (checked ? 'Засчитано' : 'Не засчитано') + ' · ' + (checked ? points : 0) + ' из ' + points;
}
