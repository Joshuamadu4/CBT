// packages/db/src/client.test.ts
import { describe, it, expect, vi } from 'vitest';
import { signInWithOtp } from './index';

describe('signInWithOtp', () => {
  it('returns { error: null } on success and passes the channel through', async () => {
    const auth = { signInWithOtp: vi.fn().mockResolvedValue({ data: {}, error: null }) };
    const res = await signInWithOtp({ auth } as never, { email: 'a@test.dev' });
    expect(res).toEqual({ error: null });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: 'a@test.dev' });
  });

  it('normalizes an error object to a string message', async () => {
    const auth = { signInWithOtp: vi.fn().mockResolvedValue({ data: null, error: { message: 'rate limited' } }) };
    const res = await signInWithOtp({ auth } as never, { phone: '+2348000000000' });
    expect(res).toEqual({ error: 'rate limited' });
  });
});
