const Message = require("../models/Message");
const { error, success } = require("../utils/response");

exports.getMessages = async (req, res) => {
  try {
    const { orderId } = req.query;

    if (!orderId) {
      return error(res, "orderId is required", 400);
    }

    const messages = await Message.find({ orderId })
      .sort({ createdAt: -1 });

      console.log(`messages:`,messages);
      

    return success(res, "Messages fetched successfully", { messages });

  } catch (err) {
    return error(res, "Failed to fetch messages", 500);
  }
};