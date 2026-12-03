const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // bcrypt hash
    role: { type: String, enum: ['Student', 'Admin'], default: 'Student' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },
    lastActiveAt: { type: Date, default: Date.now }, // powers the DAU metric (Phase 6)
    passwordResetRequired: { type: Boolean, default: false },
    // Auto-purge preferences (days); null = keep forever. Applied as Clip.expiresAt on creation.
    autoPurgePrefs: {
      notesDays: { type: Number, default: null, min: 1 },
      codeDays: { type: Number, default: null, min: 1 },
    },
  },
  {
    timestamps: true, // createdAt doubles as "joined date"
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret._id;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
