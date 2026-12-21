import { STATICS_THEORY } from './theoryStatics';
import { KINEMATICS_THEORY } from './theoryKinematics';
import { DYNAMICS_THEORY } from './theoryDynamics';
import { TheoryChapterContent } from './theoryTypes';

export * from './theoryTypes';

export const THEORY_CONTENT: TheoryChapterContent[] = [
  ...STATICS_THEORY,
  ...KINEMATICS_THEORY,
  ...DYNAMICS_THEORY,
];

const CONTENT_MAP = new Map<string, TheoryChapterContent>(
  THEORY_CONTENT.map((c) => [c.id, c])
);

export function getTheoryContent(id: string): TheoryChapterContent | undefined {
  return CONTENT_MAP.get(id);
}
