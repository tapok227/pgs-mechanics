export type TheoryDiagramKind =
  | 'supports'
  | 'convergent-polygon'
  | 'moment-varignon'
  | 'couple'
  | 'poinsot'
  | 'equilibrium-beam'
  | 'truss-zero'
  | 'lever-stability'
  | 'friction-cone'
  | 'center-of-gravity'
  | 'natural-axes'
  | 'rotation-body'
  | 'icr-planar'
  | 'coriolis'
  | 'harmonic-osc'
  | 'relative-inertia'
  | 'inertia-bodies'
  | 'general-theorems'
  | 'work-energy'
  | 'dalembert-lagrange';

export interface TheoryDefinition {
  term: string;
  text: string;
}

export interface TheoryTheorem {
  title: string;
  statement: string;
  formula?: string;
}

export interface TheoryFormula {
  label: string;
  latex: string;
  note?: string;
}

export interface TheoryWorkedExample {
  title: string;
  condition: string;
  steps: Array<{
    text?: string;
    formula?: string;
  }>;
  answer: string;
}

export interface TheoryChapterContent {
  id: string;
  definitions: TheoryDefinition[];
  theorems: TheoryTheorem[];
  formulas: TheoryFormula[];
  workedExample: TheoryWorkedExample;
  examTip: string;
  diagramKind?: TheoryDiagramKind;
  diagramCaption?: string;
}
