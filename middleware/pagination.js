const pagination = (defaultLimit = 10) => (req, res, next) => {
  let { page, limit } = req.query;

  if (page !== undefined && limit !== undefined) {
    page = parseInt(page, 10);
    limit = parseInt(limit, 10);

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = defaultLimit;

    req.pagination = {
      page,
      limit,
      skip: (page - 1) * limit,
      apply: true
    };
  } else {
    req.pagination = { apply: false };
  }

  next();
};

module.exports = pagination;
