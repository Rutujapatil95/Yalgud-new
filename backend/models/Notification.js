const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    AgentCode: {
      type: [String],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Notification', notificationSchema);
