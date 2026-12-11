function toRad(value) {
    return (value * Math.PI) / 180;
}

function haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth radius in KM

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // distance in KM
}

function calculateETA({
    driverLat,
    driverLng,
    destLat,
    destLng,
    avgSpeed = 30 // km/h (city traffic)
}) {
    const distanceKm = haversineDistance(
        driverLat,
        driverLng,
        destLat,
        destLng
    );

    const timeHours = distanceKm / avgSpeed;
    const etaMinutes = Math.max(1, Math.ceil(timeHours * 60));

    return {
        distanceKm: Number(distanceKm.toFixed(2)),
        etaMinutes
    };
}

module.exports = calculateETA;
