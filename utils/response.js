// success response
exports.success = (res, message = 'Success', data = {}, statusCode = 200, meta = null) => {
  const response = { status: 'success', message, data };
  if (meta) {
    response.meta = meta; 
  }
  return res.status(statusCode).json(response);
};

// error response
exports.error = (res, message = 'Error', statusCode = 400, errors = null) => {
  const response = { status: 'error', message };
  if (errors) {
    response.errors = errors;
  }
  return res.status(statusCode).json(response);
};
