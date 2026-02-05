
export enum MathSubject {
  ALGEBRA = 'Algebra',
  GEOMETRY = 'Geometry',
  COMBINATORICS = 'Combinatorics',
  CALCULUS_DERIVATIVES = 'Calculus (Derivatives)',
  CALCULUS_INTEGRATION = 'Calculus (Integration)',
  NUMBER_THEORY = 'Number Theory',
  TRIGONOMETRY = 'Trigonometry',
}

export interface MathProblem {
  question: string;
  solutionSteps: string[];
}
