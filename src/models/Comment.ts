import { Schema, model, Document, Types } from "mongoose";

export interface IComment extends Document {
  author: Types.ObjectId;           // ref User
  post: Types.ObjectId;             // ref Post
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    text: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

commentSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

// fast lookup: comments of a post, newest first
commentSchema.index({ post: 1, createdAt: -1 });

export default model<IComment>("Comment", commentSchema);
