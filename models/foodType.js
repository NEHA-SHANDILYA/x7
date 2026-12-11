const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const foodTypeSchema = new Schema(
  {
    foodType: { type: String, required: true },
    image: { type: String, required: true },
  },
  { timestamps: true }
);

const FoodType = mongoose.model("FoodType", foodTypeSchema);

module.exports = { FoodType };
