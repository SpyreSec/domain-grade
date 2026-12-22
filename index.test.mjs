import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

const main = join(import.meta.dirname, "index.mjs");
let server, url;
before(async () => {
  server = createServer((request, response) => {
    const known = request.headers.authorization === "Bearer ssk_test";
    response.writeHead(known ? 200 : 401, { "content-type": "application/json" });
    response.end(JSON.stringify(known ? { domains: [{ domain: "example.com", last_score: 82, last_grade: "B" }, { domain: "new.example", last_score: null }] } : { code: "invalid_api_key" }));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function run(inputs) {
  const output = join(mkdtempSync(join(tmpdir(), "spyresec-")), "output");
  const env = { PATH: process.env.PATH, SPYRESEC_API_URL: url, GITHUB_OUTPUT: output };
  for (const [name, value] of Object.entries({ "api-key": "ssk_test", domain: "example.com", "min-score": "80", ...inputs })) env[`INPUT_${name.toUpperCase()}`] = value;
  return new Promise((done) => execFile(process.execPath, [main], { env }, (error, stdout) => {
    let written = "";
    try { written = readFileSync(output, "utf8"); } catch { /* nothing written */ }
    done({ code: error?.code ?? 0, stdout, written });
  }));
}

test("passes at the minimum and writes the outputs", async () => {
  const { code, written } = await run({ "min-score": "82" });
  assert.equal(code, 0);
  assert.equal(written, "score=82\ngrade=B\n");
});

test("fails below the minimum, on a wrong key, an unknown domain, no scan and a bad minimum", async () => {
  for (const [inputs, message] of [
    [{ "min-score": "83" }, /below the minimum of 83/],
    [{ "api-key": "wrong" }, /401 \(invalid_api_key\)/],
    [{ domain: "other.example" }, /not a verified domain/],
    [{ domain: "new.example" }, /no scan yet/],
    [{ "min-score": "high" }, /whole number/],
  ]) {
    const { code, stdout } = await run(inputs);
    assert.equal(code, 1);
    assert.match(stdout, message);
  }
});
