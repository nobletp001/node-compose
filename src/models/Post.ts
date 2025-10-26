import { Schema, model, Document, Types } from "mongoose";

export interface IPost extends Document {
  author: Types.ObjectId;           // ref User
  content: string;
  images?: string[];                // optional URLs
  likes: Types.ObjectId[];          // user ids
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: String, required: true, trim: true },
    images: [{ type: String, trim: true }],
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);

// unique-like constraint at app level (keep IDs unique)
postSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

// handy index for feeds
postSchema.index({ createdAt: -1 });

export default model<IPost>("Post", postSchema);
