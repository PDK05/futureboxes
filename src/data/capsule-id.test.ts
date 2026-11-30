import { newCapsuleId } from './capsule-id';

jest.mock('expo-crypto', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  randomUUID: () => require('node:crypto').randomUUID() as string,
}));

describe('newCapsuleId', () => {
  it('trả UUID v4 dài 36 ký tự (khớp CHECK length(id) = 36) và không trùng', () => {
    const a = newCapsuleId();
    const b = newCapsuleId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).toHaveLength(36);
    expect(a).not.toBe(b);
  });
});
