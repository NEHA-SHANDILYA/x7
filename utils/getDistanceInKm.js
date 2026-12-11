function getDistanceInKm(lat1, lng1, lat2, lng2) {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371; // Earth radius in Km

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// ETA (approx) assuming avg speed 30 km/h
function getEtaMinutes(distanceKm, avgSpeedKmh = 30) {
    return Math.round((distanceKm / avgSpeedKmh) * 60);
}

function parseDistanceRange(rangeStr) {
    if (!rangeStr) return null;

    // Normalize: remove km, spaces, convert dash types
    const normalized = rangeStr
        .toLowerCase()
        .replace("km", "")
        .replace(/\s+/g, "")
        .replace("–", "-");

    const [min, max] = normalized.split("-").map(Number);

    if (isNaN(min) || isNaN(max)) return null;

    return { min, max };
}


module.exports = { getDistanceInKm, getEtaMinutes, parseDistanceRange }