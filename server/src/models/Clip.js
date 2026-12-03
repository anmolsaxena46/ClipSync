const mongoose = require('mongoose');

const clipSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120, default: 'Pasted Snippet' },
    contentType: { type: String, enum: ['code', 'link', 'note'], required: true },
    language: { type: String, default: 'PlainText' },
    content: { type: String, required: true },
    contentSize: { type: Number, required: true }, // bytes; used for storage metrics (Phase 6)
    url: String,
    domain: String,
    description: String, // filled by the scraper in Phase 5
    image: String, // filled by the scraper in Phase 5
    isPinned: { type: Boolean, default: false },
    expiresAt: Date, // TTL index below purges the document automatically
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false, transform: (_d, ret) => { delete ret._id; return ret; } },
  }
);

clipSchema.index({ userId: 1, createdAt: -1 });
clipSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Clip', clipSchema);
