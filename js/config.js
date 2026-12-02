const STUDENT_PASSWORD = '1479';
const TEACHER_PASSWORD = '1290';

export const MAX_VIOLATIONS = 3;
export const TEST_POINTS = 10;
export const BLOCK_POINTS = 30;
export const CPP_SOURCE_LIMIT = 24000;
export const CPP_INPUT_LIMIT = 8000;

export function isStudentPassword(value) {
  return value === STUDENT_PASSWORD;
}

export function isTeacherPassword(value) {
  return value === TEACHER_PASSWORD;
}
