import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['HR', 'Employee'],
      default: 'HR', 
    },
    bootstrapAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.index({ bootstrapAdmin: 1 }, { unique: true, partialFilterExpression: { bootstrapAdmin: true } });

const User = mongoose.model('User', userSchema);
export default User;
