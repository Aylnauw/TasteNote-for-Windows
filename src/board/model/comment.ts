import type { CommentData } from "../types";

type Content = Pick<CommentData, "author" | "text">;
type Result = { type: "remove" } | { type: "nickname-required" } | { type: "save"; content: Content };

/** Both fields form one edit: moving between them never posts a partial comment. */
export function finishComment(data: CommentData, cancel: boolean, before: Content | null): Result {
  if (data.fresh && (cancel || !data.text.trim())) return { type: "remove" };
  if (cancel && before) return { type: "save", content: before };
  const author = data.author.trim();
  if (!author) return { type: "nickname-required" };
  return { type: "save", content: { author, text: data.text } };
}
