const jwt = require("jsonwebtoken");
const { gagal } = require("../helpers/respon");

/**
 * Middleware autentikasi dan otorisasi berbasis role.
 *
 * Pemakaian di routes:
 *   auth()                        -> semua peran yang sudah login
 *   auth("admin")                 -> hanya admin
 *   auth("mahasiswa", "reviewer") -> mahasiswa atau reviewer
 *
 * 401 = belum login / token tidak valid / kedaluwarsa (client meminta token baru lewat /auth/refresh).
 * 403 = token sah, tetapi perannya tidak boleh mengakses endpoint tersebut.
 */
function auth(...peranDiizinkan) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return gagal(res, 401, "Silakan masuk terlebih dahulu");
    }

    const [skema, token] = authHeader.split(" ");
    if (skema !== "Bearer" || !token) {
      return gagal(res, 401, "Format token tidak valid");
    }

    let isi;
    try {
      isi = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return gagal(res, 401, "Sesi telah berakhir");
      }
      return gagal(res, 401, "Token tidak valid");
    }

    req.user = { id: Number(isi.sub), role: isi.role };

    if (peranDiizinkan.length > 0 && !peranDiizinkan.includes(req.user.role)) {
      return gagal(res, 403, "Anda tidak memiliki akses ke fitur ini");
    }

    next();
  };
}

module.exports = auth;