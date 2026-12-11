exports.orderStatus = (status) => {
  if (!status) return "https://yourcdn.com/timeline-default.png";

  switch (status.toUpperCase()) {
    case "CREATED":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759127978/orderPlaced_e24yi7.png";
    case "ACCEPTED":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128068/orderAccepted_nfznu6.png";
    case "IN_PREP":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128145/orderPocess_is7apt.jpg";
    case "PICKED_UP":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128259/orderPickup_hnu2d0.png";
    case "IN_TRANSIT":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128317/orderIntransit_gs4pfk.jpg";
    case "DELIVERED":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128497/orderDelivered_bn4bfc.png";
    case "CANCELLED":
      return "https://res.cloudinary.com/dwomiskwz/image/upload/v1759128649/orderCancelled_vxkhzr.jpg";
    default:
      return "https://yourcdn.com/timeline-default.png";
  }
};

// exports.orderStatus = (status) => {
//   switch (status) {
//     case 'CREATED': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759127978/orderPlaced_e24yi7.png';
//     case 'ACCEPTED': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128068/orderAccepted_nfznu6.png';
//     case 'IN_PREP': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128145/orderPocess_is7apt.jpg';
//     // case 'READY_FOR_PICKUP': return 'https://yourcdn.com/timeline-ready.png';
//     case 'PICKED_UP': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128259/orderPickup_hnu2d0.png';
//     case 'IN_TRANSIT': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128317/orderIntransit_gs4pfk.jpg';
//     case 'DELIVERED': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128497/orderDelivered_bn4bfc.png';
//     // case 'COMPLETED': return 'https://yourcdn.com/timeline-completed.png';
//     case 'CANCELLED': return 'https://res.cloudinary.com/dwomiskwz/image/upload/v1759128649/orderCancelled_vxkhzr.jpg';
//     default: return 'https://yourcdn.com/timeline-default.png';
//   }
// };
