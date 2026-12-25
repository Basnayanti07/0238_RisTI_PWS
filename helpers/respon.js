// Semua endpoint membalas dengan format yang sama: { success, message, data }.

function sukses(res, status, message, data = null) {
  return res.status(status).json({ success: true, message, data });
}

function gagal(res, status, message, data = null) {
  return res.status(status).json({ success: false, message, data });
}

module.exports = { sukses, gagal };