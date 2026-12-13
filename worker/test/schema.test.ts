/**
 * Unit tests for schema.ts
 * ContactFormSchema validation cases
 */
import { describe, it, expect } from 'vitest';
import { ContactFormSchema } from '../src/schema';
import { PRODUCT_IDS } from '../../lib/contact/products';

describe('ContactFormSchema', () => {
  const valid = {
    email: 'test@firstfluke.com',
    message: 'Hello, I have a question.',
    agree: true as const,
    product: 'shopzy' as const,
    turnstileToken: 'token123',
    _hp: '',
  };

  it('accepts a fully valid payload', () => {
    const result = ContactFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it.each(["example.com", "EXAMPLE.JP", "sub.mailinator.com", "yopmail.com", "example.org"])(
    "rejects probe domain %s", (domain) => {
      expect(ContactFormSchema.safeParse({ ...valid, email: "user@" + domain }).success).toBe(false);
    },
  );

  it.each(["http://169.254.169.254/latest/", "127.0.0.1", "http://[::1]", "192.168.0.1", "x".repeat(5000)])(
    "rejects probe message %#", (message) => {
      expect(ContactFormSchema.safeParse({ ...valid, message }).success).toBe(false);
    },
  );

  it('rejects missing email', () => {
    const result = ContactFormSchema.safeParse({ ...valid, email: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email format', () => {
    const result = ContactFormSchema.safeParse({ ...valid, email: 'not-an-email' });
    expect(result.success).toBe(false);
  });

  it('rejects empty message', () => {
    const result = ContactFormSchema.safeParse({ ...valid, message: '' });
    expect(result.success).toBe(false);
  });

  it('rejects message exceeding 3000 chars', () => {
    const result = ContactFormSchema.safeParse({ ...valid, message: 'a'.repeat(3001) });
    expect(result.success).toBe(false);
  });

  it('rejects agree = false', () => {
    const result = ContactFormSchema.safeParse({ ...valid, agree: false });
    expect(result.success).toBe(false);
  });

  it('rejects unknown product', () => {
    const result = ContactFormSchema.safeParse({ ...valid, product: 'unknown-product' });
    expect(result.success).toBe(false);
  });

  it('accepts all valid product IDs', () => {
    for (const product of PRODUCT_IDS) {
      const result = ContactFormSchema.safeParse({ ...valid, product });
      expect(result.success, `product '${product}' should be valid`).toBe(true);
    }
  });

  // Regression: `oma` was offered by the form but had no `support_products`
  // row, so the ingest API 422'd it and the Worker dropped the submission
  // without a retry or a dead-letter entry. Every slug here must exist in
  // that table — reject anything that was removed from the catalog.
  it('rejects retired product IDs', () => {
    for (const product of ['oma', 'curate-ai']) {
      const result = ContactFormSchema.safeParse({ ...valid, product });
      expect(result.success, `retired product '${product}' must be rejected`).toBe(false);
    }
  });

  it('allows optional turnstileToken to be absent', () => {
    const { turnstileToken: _, ...rest } = valid;
    const result = ContactFormSchema.safeParse(rest);
    expect(result.success).toBe(true);
  });

  it('trims whitespace from email', () => {
    const result = ContactFormSchema.safeParse({ ...valid, email: '  test@firstfluke.com  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('test@firstfluke.com');
    }
  });
});
