// Reads the last monitored score of a domain. It never starts a scan, so a
// pipeline does not wait for one nor spend the plan's scan limits.
import { appendFileSync } from "node:fs";

const API = process.env.SPYRESEC_API_URL ?? "https://spyresec.com/api/public/v1";
const input = (name) => (process.env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
const clean = (text) => String(text).replace(/[\r\n%]/g, " ").slice(0, 300);

function fail(message) {
  console.log(`::error title=SpyreSec::${clean(message)}`);
  process.exitCode = 1;
}

function write(file, line) {
  if (file) appendFileSync(file, `${line}\n`);
}

async function main() {
  const key = input("api-key");
  const domain = input("domain").toLowerCase();
  const min = Number(input("min-score") || "80");
  if (!key) return fail("api-key is empty. Add it to the repository secrets.");
  console.log(`::add-mask::${key}`);
  if (!domain) return fail("domain is empty.");
  if (!Number.isInteger(min) || min < 0 || min > 100) return fail("min-score must be a whole number from 0 to 100.");

  const response = await fetch(`${API}/domains`, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "User-Agent": "spyresec-github-action/1" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    const { code } = await response.json().catch(() => ({}));
    return fail(`The API answered ${response.status}${code ? ` (${code})` : ""}. See https://spyresec.com/en/developers`);
  }
  const { domains = [] } = await response.json();
  const found = domains.find((item) => item.domain === domain);
  if (!found) return fail(`${domain} is not a verified domain of this account.`);
  if (typeof found.last_score !== "number") return fail(`${domain} has no scan yet. Scan it once in your account.`);

  const { last_score: score, last_grade: grade } = found;
  write(process.env.GITHUB_OUTPUT, `score=${score}`);
  write(process.env.GITHUB_OUTPUT, `grade=${clean(grade)}`);
  write(process.env.GITHUB_STEP_SUMMARY, `**${domain}**: ${clean(grade)} (${score}/100), minimum ${min}`);
  console.log(`${domain}: ${clean(grade)} (${score}/100), minimum ${min}`);
  if (score < min) fail(`${domain} scored ${score}/100, below the minimum of ${min}.`);
}

main().catch((error) => fail(`Could not reach the SpyreSec API (${error.name}).`));
