import { expect, it } from 'vitest';
import { company } from '../../src/config/author';

it('会社紹介に内製化支援の説明を載せる', () => {
  const { lead } = company;
  expect(lead, `期待: 「内製化支援」を含む。実際: ${lead}`).toContain('内製化支援');
  expect(lead, `期待: 「AI実装会社」を含まない。実際: ${lead}`).not.toContain('AI実装会社');
});
