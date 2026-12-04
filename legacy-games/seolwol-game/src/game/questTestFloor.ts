import type { LocationTrigger } from './locationQuest.ts';
import type { Surface } from './world.ts';

const deck: Surface = { x: 1436, y: 184, width: 364, depth: 12, kind: 'platform', material: 'wood' };
const step: Surface = { x: 1788, y: 244, width: 72, depth: 10, kind: 'platform', material: 'wood' };

export const QUEST_TEST_FLOOR = {
  deck,
  step,
  objective: '2층 중앙 표식 밟기',
  triggers: [
    { x: 1740, y: deck.y, width: 30, label: '수락' },
    { x: 1610, y: deck.y, width: 30, label: '조건 달성' },
    { x: 1480, y: deck.y, width: 30, label: '완료' },
  ] as const satisfies readonly (LocationTrigger & { label: string })[],
};
