module.exports = (io) => {
  const customerNS = io.of("/customers");
  const driverNS = io.of("/drivers");
  const merchantNS = io.of("/merchants");
  const chatNS = io.of("/chat");

  require("./customer.socket")(customerNS);
  require("./driver.socket")(driverNS);
  require("./merchant.socket")(merchantNS);
  require("./chat.socket")(chatNS);
};