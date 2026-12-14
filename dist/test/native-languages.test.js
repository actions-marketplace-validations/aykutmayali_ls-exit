import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { scanRepository } from "../src/index.js";
function scanFiles(files, ignoreDirs) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ls-exit-native-"));
    try {
        for (const [relPath, content] of Object.entries(files)) {
            const absPath = path.join(root, relPath);
            fs.mkdirSync(path.dirname(absPath), { recursive: true });
            fs.writeFileSync(absPath, content);
        }
        return scanRepository({ rootPath: root, ignoreDirs });
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
}
const ACTIVATE = `"https://api.lemonsqueezy.com/v1/licenses/activate"`;
describe("native app languages", () => {
    const cases = [
        { file: "src/license.rs", language: "rust", code: `const URL: &str = ${ACTIVATE};` },
        { file: "internal/license.go", language: "go", code: `const apiURL = ${ACTIVATE}` },
        { file: "Sources/License.swift", language: "swift", code: `let url = ${ACTIVATE}` },
        { file: "app/License.kt", language: "kotlin", code: `const val URL = ${ACTIVATE}` },
        { file: "build.gradle.kts", language: "kotlin", code: `buildConfigField("String", "URL", ${ACTIVATE})` }
    ];
    for (const { file, language, code } of cases) {
        it(`reports a license API call in ${file}`, () => {
            const report = scanFiles({ [file]: code });
            const finding = report.findings.find((f) => f.ruleId === "LS-LIC-001");
            assert.equal(finding?.file, file);
            assert.equal(finding?.language, language);
            assert.equal(report.summary.estimatedTier, "Complex");
        });
    }
    it("treats a license base URL without an action as critical", () => {
        for (const suffix of ["", "/"]) {
            const report = scanFiles({
                "license.ts": `const API = "https://api.lemonsqueezy.com/v1/licenses${suffix}";`
            });
            assert.equal(report.summary.bySeverity.critical, 1);
        }
    });
    it("does not treat the license-keys management API as a license check", () => {
        const report = scanFiles({
            "admin.ts": `fetch("https://api.lemonsqueezy.com/v1/license-keys")`
        });
        assert.equal(report.summary.byCategory.license_keys, 0);
        assert.equal(report.summary.byCategory.api_calls, 1);
    });
    it("scans src/bin in a Cargo package", () => {
        const files = { "Cargo.toml": "[package]", "src/bin/app.rs": `const URL: &str = ${ACTIVATE};` };
        assert.equal(scanFiles(files).summary.byCategory.license_keys, 1);
        assert.equal(scanFiles(files, ["bin"]).summary.byCategory.license_keys, 0);
    });
    it("still skips bin output directories outside Cargo packages", () => {
        const report = scanFiles({ "src/bin/settings.json": `{"url": ${ACTIVATE}}` });
        assert.equal(report.summary.filesScanned, 0);
    });
    it("skips Swift build output and vendored dependencies", () => {
        const report = scanFiles({
            ".build/checkouts/Dep/A.swift": ACTIVATE,
            "Pods/Dep/B.swift": ACTIVATE,
            "DerivedData/C.swift": ACTIVATE
        });
        assert.equal(report.summary.filesScanned, 0);
    });
});
//# sourceMappingURL=native-languages.test.js.map