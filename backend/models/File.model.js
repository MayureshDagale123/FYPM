const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: ['report', 'document', 'presentation', 'code', 'other'],
      required: true,
    },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    fileSize: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('File', fileSchema);
