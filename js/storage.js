import { BLOCK_POINTS, CPP_INPUT_LIMIT, CPP_SOURCE_LIMIT } from './config.js';

export const ATTEMPT_KEY = 'school-exam.attempt.v1';

function validCoding(coding) {
  return typeof coding?.selected === 'string' && Array.isArray(coding.files)
    && coding.files.every(file => typeof file?.id === 'string'
      && typeof file.source === 'string' && file.source.length <= CPP_SOURCE_LIMIT
      && typeof file.input === 'string' && file.input.length <= CPP_INPUT_LIMIT
      && typeof file.output === 'string' && typeof file.diagnostics === 'string' && typeof file.status === 'string');
}

function validAttempt(value) {
  return value?.version === 1
    && typeof value.firstName === 'string' && typeof value.lastName === 'string'
    && typeof value.groupId === 'string' && typeof value.groupName === 'string'
    && ['active', 'locked', 'completed', 'disqualified', 'cancelled'].includes(value.status)
    && Number.isInteger(value.violations) && value.violations >= 0
    && Number.isInteger(value.testIndex) && value.testIndex >= 0 && value.testIndex <= 3
    && Number.isInteger(value.questionIndex) && value.questionIndex >= 0
    && Array.isArray(value.tests) && value.tests.length === 3
    && value.tests.every(test => typeof test?.id === 'string' && typeof test.title === 'string'
      && (test.maxPoints === undefined || (Number.isFinite(test.maxPoints) && test.maxPoints > 0))
      && Number.isFinite(test.maximum) && test.maximum > 0 && Number.isFinite(test.earned)
      && test.earned >= 0 && test.earned <= test.maximum && Array.isArray(test.questions)
      && test.questions.length > 0 && test.questions.every(question => typeof question?.id === 'string'
        && Array.isArray(question.optionIds) && question.optionIds.length >= 2))
    && (value.coding === undefined || (value.testIndex === value.tests.length && validCoding(value.coding)))
    && Array.isArray(value.answers) && Array.isArray(value.practice)
    && value.practice.every(task => typeof task?.name === 'string'
      && (task.checked === undefined || (typeof task.id === 'string'
        && Array.isArray(task.checked) && task.checked.every(item => typeof item === 'string')))
      && Number.isFinite(task.points) && task.points >= 0 && task.points <= BLOCK_POINTS);
}

export class AttemptStorage {
  // Сравнение с последней прочитанной версией предотвращает обычную запись из устаревшей вкладки.
  raw = null;

  read() {
    const raw = localStorage.getItem(ATTEMPT_KEY);
    const value = raw === null ? null : JSON.parse(raw);
    if (value !== null && !validAttempt(value)) {
      throw new Error('Invalid saved attempt');
    }
    this.raw = raw;
    return value;
  }

  write(attempt) {
    if (localStorage.getItem(ATTEMPT_KEY) !== this.raw) {
      throw new Error('Attempt changed in another tab');
    }
    const raw = JSON.stringify(attempt);
    localStorage.setItem(ATTEMPT_KEY, raw);
    this.raw = raw;
  }
}
