import { expect, test } from "@playwright/test";

// RFC 9116: researchers look here for where to report a security problem. The file must not be left to expire.
test("security.txt names a contact and has not nearly expired", async ({ request }) => {
  const res = await request.get("/.well-known/security.txt");
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toMatch(/^Contact: https:\/\/\S+$/m);
  const expires = /^Expires: (\S+)$/m.exec(body)?.[1];
  expect(expires, "Expires line").toBeTruthy();
  const daysLeft = (Date.parse(expires!) - Date.now()) / 86_400_000;
  expect(daysLeft, "renew the Expires date in public/.well-known/security.txt").toBeGreaterThan(30);
});
