import { BLOCK_POINTS, TEST_POINTS } from './config.js';

export function grade(points, maximum = BLOCK_POINTS) {
  return Math.max(1, Math.min(5, Math.round((points / maximum) * 5)));
}

export function calculateResult(attempt) {
  const testMaximums = attempt.tests.map(test => test.maxPoints ?? TEST_POINTS);
  const testPoints = attempt.tests.map(({ earned, maximum }, index) => earned / maximum * testMaximums[index]);
  const theoryPoints = testPoints.reduce((total, points) => total + points, 0);
  const theoryMaximum = testMaximums.reduce((total, maximum) => total + maximum, 0);
  const practicePoints = attempt.practice.reduce((total, task) => total + task.points, 0);
  const normalizedTheory = theoryPoints * (BLOCK_POINTS / theoryMaximum);
  const average = (normalizedTheory + practicePoints) / (1 + attempt.practice.length);
  return {
    testPoints,
    testMaximums,
    theoryPoints,
    theoryMaximum,
    theoryGrade: grade(theoryPoints, theoryMaximum),
    finalGrade: attempt.status === 'disqualified' ? 2 : grade(average),
  };
}
