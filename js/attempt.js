import { MAX_VIOLATIONS, TEST_POINTS } from './config.js';

function shuffle(items) {
  const order = [...items];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [order[index], order[target]] = [order[target], order[index]];
  }
  return order;
}

export function createAttempt(firstName, lastName, group) {
  return {
    version: 1,
    firstName,
    lastName,
    groupId: group.id,
    groupName: group.name,
    status: 'active',
    testIndex: 0,
    questionIndex: 0,
    tests: group.tests.map(test => ({
      id: test.id,
      title: test.title,
      earned: 0,
      maxPoints: test.maxPoints ?? TEST_POINTS,
      maximum: test.questions.reduce((total, question) => total + question.points, 0),
      questions: shuffle(test.questions).map(question => ({
        id: question.id,
        optionIds: shuffle(question.options.map(option => option.id)),
      })),
    })),
    answers: [],
    violations: 0,
    reason: '',
    practice: [],
    finalGrade: null,
  };
}

export function isUnfinished(attempt) {
  return attempt?.status === 'active' || attempt?.status === 'locked';
}

export function restoreQuestion(savedQuestion, test) {
  const question = test?.questions.find(item => item.id === savedQuestion?.id);
  if (!question) return null;
  const options = savedQuestion.optionIds.map(id => question.options.find(option => option.id === id));
  return options.every(Boolean) ? { ...question, options } : null;
}

export function findAttemptGroup(attempt, groups) {
  return groups.find(group => group.id === attempt.groupId && group.tests[0]?.id === attempt.tests[0]?.id);
}

export function currentQuestion(attempt, groups) {
  const savedTest = attempt.tests[attempt.testIndex];
  const group = findAttemptGroup(attempt, groups);
  const test = group?.tests.find(item => item.id === savedTest?.id);
  return restoreQuestion(savedTest?.questions[attempt.questionIndex], test);
}

export function recordAnswer(attempt, question, optionId) {
  if (!question.options.some(option => option.id === optionId)) return null;

  const tests = [...attempt.tests];
  const test = tests[attempt.testIndex];
  const points = optionId === question.correctId ? question.points : 0;
  tests[attempt.testIndex] = { ...test, earned: test.earned + points };
  const testFinished = attempt.questionIndex + 1 === test.questions.length;
  const testIndex = attempt.testIndex + Number(testFinished);
  const updated = {
    ...attempt,
    tests,
    testIndex,
    questionIndex: testFinished ? 0 : attempt.questionIndex + 1,
    answers: [...attempt.answers, { testId: test.id, questionId: question.id, optionId, points, question }],
  };
  if (testIndex === tests.length) updated.status = 'completed';
  return updated;
}

export function recordViolation(attempt, reason) {
  const violations = attempt.violations + 1;
  const disqualified = violations >= MAX_VIOLATIONS;
  return {
    ...attempt,
    violations,
    reason,
    status: disqualified ? 'disqualified' : 'locked',
    finalGrade: disqualified ? 2 : null,
  };
}
