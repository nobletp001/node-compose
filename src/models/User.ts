import { Schema, model, Document } from "mongoose";
import bcrypt from "bcryptjs";

/* ---------- User Type ---------- */
export interface IUser extends Document {
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  password: string;
  state: string;
  country: string;
  comparePassword(p: string): Promise<boolean>;
}

/* ---------- User Schema ---------- */
const userSchema = new Schema<IUser>(
  {
    firstname: { type: String, required: true, trim: true },
    lastname: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    state: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

/* ---------- Hash password before saving ---------- */
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/* ---------- Compare password ---------- */
userSchema.methods.comparePassword = function (p: string) {
  return bcrypt.compare(p, this.password);
};

export default model<IUser>("User", userSchema);
