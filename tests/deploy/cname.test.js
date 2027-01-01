// The custom domain has to be declared inside the deployed artifact.
//
// This site builds with GitHub Actions (`build_type: workflow`), so Pages does
// not read the custom domain from a repository setting when it serves a build:
// it reads the CNAME file in the artifact it was handed. Without one, the
// HTTPS side of the domain still answers because the certificate covers it,
// while plain http://<domain>/ returns 404 -- which is exactly what happened
// when eire.sk was first pointed here.
//
// The file is checked byte for byte rather than trimmed, because a trailing
// "\r" from a windows checkout makes Pages read the domain as "eire.sk\r",
// fail to match it, and fall back to the github.io host.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cnamePath = new URL("../../public/CNAME", import.meta.url);

test("public/CNAME names the custom domain", () => {
  const bytes = readFileSync(cnamePath);
  assert.deepEqual(
    [...bytes],
    [...Buffer.from("eire.sk\n", "utf8")],
    "public/CNAME must be exactly the domain followed by a single LF",
  );
});

test("the seo canonical origin matches the CNAME", async () => {
  // two places name the domain, and a mismatch sends search engines to a host
  // the site does not serve
  const { SITE } = await import("../../src/seo.js");
  const domain = readFileSync(cnamePath, "utf8").trim();
  assert.equal(SITE, `https://${domain}`);
});

test("the build copies the CNAME into the artifact", () => {
  // public/ is copied verbatim by vite, so the file above is what ships; this
  // asserts nothing has been configured to exclude it
  const config = readFileSync(new URL("../../vite.config.js", import.meta.url), "utf8");
  assert.doesNotMatch(config, /publicDir\s*:\s*false/, "public/ must still be copied");
});
