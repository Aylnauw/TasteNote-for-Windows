import { describe, expect, it } from "vitest";
import { finishComment } from "./comment";

describe("comment nickname and posting", () => {
  it("requires a nickname for a nonempty new comment", () => {
    expect(finishComment({ author: "  ", text: "좋아요", fresh: true }, false, null)).toEqual({ type: "nickname-required" });
  });
  it("trims the nickname and keeps the comment text", () => {
    expect(finishComment({ author: "  나우  ", text: "좋아요\n두 번째 줄", fresh: true }, false, null))
      .toEqual({ type: "save", content: { author: "나우", text: "좋아요\n두 번째 줄" } });
  });
  it("discards empty or cancelled new comments without requiring a nickname", () => {
    expect(finishComment({ author: "", text: "", fresh: true }, false, null)).toEqual({ type: "remove" });
    expect(finishComment({ author: "", text: "Draft", fresh: true }, true, null)).toEqual({ type: "remove" });
  });
  it("Escape restores both the nickname and text of an existing comment", () => {
    const before = { author: "Original", text: "Posted" };
    expect(finishComment({ author: "", text: "Changed" }, true, before)).toEqual({ type: "save", content: before });
  });
});
