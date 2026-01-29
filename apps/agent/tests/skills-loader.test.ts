import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { SkillsLoader } from "../src/skills/skills-loader.js";

describe("SkillsLoader", () => {
  let tempDir: string;
  let loader: SkillsLoader;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "skills-test-"));

    // 테스트용 skills 디렉토리 생성
    const skillsDir = path.join(tempDir, ".claude", "skills");
    fs.mkdirSync(skillsDir, { recursive: true });

    // 테스트 skill 파일 생성
    fs.writeFileSync(
      path.join(skillsDir, "react-guide.md"),
      `---
description: React 컴포넌트 가이드
triggers:
  - react
  - component
priority: 10
---

# React Guide

Use functional components.
`
    );

    loader = new SkillsLoader(tempDir, {
      sources: { workspace: true, global: false, plugins: false },
    });
  });

  afterEach(() => {
    loader.stopWatching();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("should scan and load skills from workspace", async () => {
    await loader.scanAll();
    expect(loader.size).toBe(1);
  });

  it("should find skills by keyword", async () => {
    await loader.scanAll();
    const results = loader.findByKeyword(["react"]);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe("react-guide");
  });

  it("should extract keywords from prompt", () => {
    const keywords = loader.extractKeywords(
      "Create a React component for user login"
    );
    expect(keywords).toContain("create");
    expect(keywords).toContain("react");
    expect(keywords).toContain("component");
    expect(keywords).toContain("user");
    expect(keywords).toContain("login");
  });

  it("should filter stop words from keywords", () => {
    const keywords = loader.extractKeywords(
      "the quick brown fox jumps with the lazy dog"
    );
    // 'the', 'with' are stop words
    expect(keywords).not.toContain("the");
    expect(keywords).not.toContain("with");
    expect(keywords).toContain("quick");
    expect(keywords).toContain("brown");
    expect(keywords).toContain("fox");
    expect(keywords).toContain("jumps");
    expect(keywords).toContain("lazy");
    expect(keywords).toContain("dog");
  });

  it("should parse frontmatter correctly", async () => {
    await loader.scanAll();
    const skill = loader.getSkill("react-guide");
    expect(skill?.frontmatter?.description).toBe("React 컴포넌트 가이드");
    expect(skill?.frontmatter?.triggers).toContain("react");
    expect(skill?.frontmatter?.priority).toBe(10);
  });

  it("should list all skills", async () => {
    // Add a second skill
    const skillsDir = path.join(tempDir, ".claude", "skills");
    fs.writeFileSync(
      path.join(skillsDir, "typescript-guide.md"),
      `---
description: TypeScript 가이드
triggers:
  - typescript
  - ts
---

# TypeScript Guide

Use strict mode.
`
    );

    await loader.scanAll();
    const skills = loader.listSkills();
    expect(skills.length).toBe(2);
  });

  it("should respect skill priority in search results", async () => {
    // Add a second skill with lower priority
    const skillsDir = path.join(tempDir, ".claude", "skills");
    fs.writeFileSync(
      path.join(skillsDir, "react-testing.md"),
      `---
description: React 테스트 가이드
triggers:
  - react
  - testing
priority: 5
---

# React Testing Guide

Use React Testing Library.
`
    );

    await loader.scanAll();
    const results = loader.findByKeyword(["react"]);

    // Higher priority (10) should come first
    expect(results[0].name).toBe("react-guide");
    expect(results[1].name).toBe("react-testing");
  });

  it("should return empty array when no skills match", async () => {
    await loader.scanAll();
    const results = loader.findByKeyword(["nonexistent"]);
    expect(results.length).toBe(0);
  });

  it("should handle empty skills directory", async () => {
    // Create a new loader with non-existent directory
    const emptyLoader = new SkillsLoader("/nonexistent/path", {
      sources: { workspace: true, global: false, plugins: false },
    });
    await emptyLoader.scanAll();
    expect(emptyLoader.size).toBe(0);
  });
});
