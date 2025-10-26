// src/routes/post.routes.ts
import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  createPost,
  toggleLike,
  getFeed,
  getOne,
  deletePost
} from "../controllers/post.controller.js";

const router = Router();

// 🔒 Protect all routes in this router
router.use(auth);

// All routes below now require JWT
router.get("/", getFeed);        // list all posts
router.get("/:id", getOne);      // get one post
router.post("/", createPost);    // create post
router.post("/:id/like", toggleLike); // like/unlike post
router.delete("/:id", deletePost);    // delete own post

export default router;
