const { Fee } = require("../models/fee");
const { parseDistanceRange } = require("./getDistanceInKm");


const getFeeByDistance = async (distanceKm, currency = "AWG") => {
    const fees = await Fee.find({ currency });
    for (const fee of fees) {
        const range = parseDistanceRange(fee.distanceRange);
        if (!range) continue;

        const { min, max } = range;

        if (distanceKm >= min && distanceKm <= max) {
            return fee;
        }
    }

    return null;
};


module.exports = {getFeeByDistance}
