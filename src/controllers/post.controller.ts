import type { Request, Response } from "express";
import Post from "../models/Post.js";
import { z } from "zod";
import { success, error } from "../utils/response.js";
import { formatZodErrors } from "../utils/formatters.js";

/* ---------- Validation ---------- */
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid post id");

const createPostSchema = z.object({
  content: z.string().min(1, "Content is required"),
  images: z.array(z.string().url("Invalid image URL")).optional()
});

/* ---------- Create Post ---------- */
export const createPost = async (req: Request, res: Response) => {
  try {
    const data = createPostSchema.parse(req.body);
    const post = await Post.create({ author: req.user!.id, ...data });
    return success(res, "Post created", post, 201);
  } catch (err: unknown) {
    if (err instanceof z.ZodError)
      return error(res, "Validation failed", 400, { errors: formatZodErrors(err) });
    return error(res, "Could not create post", 500);
  }
};

/* ---------- Toggle Like ---------- */
export const toggleLike = async (req: Request, res: Response) => {
  try {
    const idCheck = objectId.safeParse(req.params.id);
    if (!idCheck.success)
      return error(res, "Validation failed", 400, { errors: formatZodErrors(idCheck.error) });

    const post = await Post.findById(req.params.id);
    if (!post) return error(res, "Post not found", 404);

    const userId = req.user!.id;
    const idx = post.likes.findIndex(u => String(u) === userId);
    if (idx >= 0) post.likes.splice(idx, 1);
    else post.likes.push(userId as any);

    await post.save();
    return success(res, "Like updated", { liked: idx < 0, likes: post.likes.length });
  } catch {
    return error(res, "Failed to toggle like", 500);
  }
};

/* ---------- Get Feed (All Posts) ---------- */
export const getFeed = async (_req: Request, res: Response) => {
  try {
    const posts = await Post.find()
      .populate("author", "firstname lastname username email")
      .sort({ createdAt: -1 });

    return success(res, "Posts fetched", posts);
  } catch {
    return error(res, "Failed to load posts", 500);
  }
};

/* ---------- Get One Post ---------- */
export const getOne = async (req: Request, res: Response) => {
  try {
    const idCheck = objectId.safeParse(req.params.id);
    if (!idCheck.success)
      return error(res, "Validation failed", 400, { errors: formatZodErrors(idCheck.error) });

    const post = await Post.findById(req.params.id)
      .populate("author", "firstname lastname username email");

    if (!post) return error(res, "Post not found", 404);
    return success(res, "Post fetched", post);
  } catch {
    return error(res, "Failed to fetch post", 500);
  }
};

/* ---------- Delete Post ---------- */
export const deletePost = async (req: Request, res: Response) => {
  try {
    const idCheck = objectId.safeParse(req.params.id);
    if (!idCheck.success)
      return error(res, "Validation failed", 400, { errors: formatZodErrors(idCheck.error) });

    const post = await Post.findById(req.params.id);
    if (!post) return error(res, "Post not found", 404);

    // only author can delete
    if (String(post.author) !== req.user!.id)
      return error(res, "You cannot delete this post", 403);

    await post.deleteOne();
    return success(res, "Post deleted");
  } catch {
    return error(res, "Failed to delete post", 500);
  }
};
