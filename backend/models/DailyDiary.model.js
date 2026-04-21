const mongoose = require('mongoose');

const dailyDiarySchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    group:   { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    date:    { type: Date, required: true },
    title:   { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    hoursWorked: { type: Number, min: 0, max: 24, default: 0 },
    tags:    [{ type: String, trim: true }],
  },
  { timestamps: true }
);

// One entry per student per date
dailyDiarySchema.index({ student: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyDiary', dailyDiarySchema);
