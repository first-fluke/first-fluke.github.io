import { afterEach, expect, it, vi } from "vitest";
import { ContactLimits } from "../src/ratelimit";

function setup() {
  vi.useFakeTimers();
  const data = new Map();
  const txn = {
    get: (key: string) => data.get(key),
    put: (key: string, value: unknown) => data.set(key, value),
    delete: (key: string) => data.delete(key),
    setAlarm: vi.fn(),
  };
  const limits = new ContactLimits({
    storage: { transaction: (fn: (arg: typeof txn) => unknown) => fn(txn) },
  } as unknown as DurableObjectState);
  const hit = async (body: string) =>
    (await limits.fetch(new Request("https://limits.internal/", { method: "POST", body }))).status;
  return { limits, data, hit };
}

afterEach(() => { vi.useRealTimers(); });

it("limits each IP across rolling minutes and days and expires idle history", async () => {
  const { hit, limits, data } = setup();
  for (let i = 0; i < 10; i++) {
    if (i % 3 === 0) vi.advanceTimersByTime(60_000);
    expect(await hit("same")).toBe(204);
    if (i === 2) expect(await hit("same")).toBe(429);
  }
  expect(await hit("same")).toBe(429);
  expect(await hit("other")).toBe(204);
  vi.advanceTimersByTime(86_400_000);
  await limits.alarm();
  expect(data.size).toBe(0);
  expect(await hit("same")).toBe(204);
});

it("caps rotating IPs across rolling minutes and hours", async () => {
  const { hit } = setup();
  for (let i = 0; i < 40; i++) {
    if (i % 10 === 0) vi.advanceTimersByTime(60_000);
    expect(await hit(String(i))).toBe(204);
    if (i === 9) expect(await hit("extra")).toBe(429);
  }
  vi.advanceTimersByTime(60_000);
  expect(await hit("extra")).toBe(429);
  vi.advanceTimersByTime(3_600_000);
  expect(await hit("extra")).toBe(204);
});
