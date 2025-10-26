import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  addComment,
  getComments,
  deleteComment
} from "../controllers/comment.controller.js";

const router = Router();

router.use(auth);

// protected: only authenticated users can add/delete
router.post("/", auth, addComment);
router.delete("/:id", auth, deleteComment);
router.get("/:postId", getComments);


export default router;
