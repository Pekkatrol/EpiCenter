import { expect, test } from "bun:test";
import { isAllowedOrigin } from "#lib/http.plugin";

const dev = { appUrl: "http://localhost:5173", isProd: false };
const prod = { appUrl: "https://bde.example.com", isProd: true };

test("en dev, les adresses locales sont admises, pas les autres sites", () => {
  for (const origin of ["http://localhost:5173", "http://127.0.0.1:5173", "http://[::1]:5173"]) {
    expect(isAllowedOrigin(origin, dev as never)).toBe(true);
  }
  for (const origin of ["https://evil.example", "http://localhost.evil.example", "null"]) {
    expect(isAllowedOrigin(origin, dev as never)).toBe(false);
  }
});

test("en production, seule APP_URL est admise", () => {
  expect(isAllowedOrigin("https://bde.example.com", prod as never)).toBe(true);
  expect(isAllowedOrigin("http://localhost:5173", prod as never)).toBe(false);
  expect(isAllowedOrigin("https://evil.example", prod as never)).toBe(false);
});
