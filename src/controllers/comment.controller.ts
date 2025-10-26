import type { Request, Response } from "express";
import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { z } from "zod";
import { success, error } from "../utils/response.js";
import { formatZodErrors } from "../utils/formatters.js";

/* ---------- Validation ---------- */
const addCommentSchema = z.object({
  postId: z.string().min(1, "postId is required"),
  text: z.string().min(1, "text is required")
});

/* ---------- Add a comment ---------- */
export const addComment = async (req: Request, res: Response) => {
  try {
    const { postId, text } = addCommentSchema.parse(req.body);

    const exists = await Post.exists({ _id: postId });
    if (!exists)
      return error(res, "Validation failed", 400, { errors: { postId: ["Post not found"] } });

    const comment = await Comment.create({
      author: req.user!.id,
      post: postId,
      text
    });

    return success(res, "Comment added", comment, 201);
  } catch (err: unknown) {
    if (err instanceof z.ZodError)
      return error(res, "Validation failed", 400, { errors: formatZodErrors(err) });
    return error(res, "Could not add comment", 500);
  }
};

/* ---------- Get comments for a post ---------- */
export const getComments = async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Comment.find({ post: postId })
        .populate("author", "firstname lastname username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Comment.countDocuments({ post: postId })
    ]);

    return success(res, "Comments fetched", {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      items
    });
  } catch {
    return error(res, "Failed to fetch comments", 500);
  }
};

/* ---------- Delete comment ---------- */
export const deleteComment = async (req: Request, res: Response) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return error(res, "Comment not found", 404);

    // only author can delete their comment
    if (String(comment.author) !== req.user!.id)
      return error(res, "You cannot delete this comment", 403);

    await comment.deleteOne();
    return success(res, "Comment deleted");
  } catch {
    return error(res, "Failed to delete comment", 500);
  }
};
