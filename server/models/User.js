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
    notifications: {
      candidates: { type: Boolean, default: true },
      employees: { type: Boolean, default: true },
      leaves: { type: Boolean, default: true },
    },
    notificationsReadAt: { type: Date, default: null },
  },
  { timestamps: true }
);


const User = mongoose.model('User', userSchema);
export default User;
