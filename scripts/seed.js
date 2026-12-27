require("dotenv").config({ quiet: true });
const bcrypt = require("bcrypt");
const connectDatabase = require("../config/db");
const db = require("../models");

// Sesuai asumsi SRS RisTI: data universitas diimpor dari PDDikti dan akun admin
// dibuat langsung di database (BR-01). Kategori dan jenis karya diisi admin lewat API.
const DAFTAR_UNIVERSITAS = [
  { kode_pt: "051007", nama: "Universitas Muhammadiyah Yogyakarta", singkatan: "UMY", kota: "Bantul" },
  { kode_pt: "001001", nama: "Universitas Gadjah Mada", singkatan: "UGM", kota: "Sleman" },
  { kode_pt: "051001", nama: "Universitas Islam Indonesia", singkatan: "UII", kota: "Sleman" },
  { kode_pt: "001038", nama: "Universitas Negeri Yogyakarta", singkatan: "UNY", kota: "Sleman" },
  { kode_pt: "051013", nama: "Universitas Ahmad Dahlan", singkatan: "UAD", kota: "Yogyakarta" },
  { kode_pt: "051024", nama: "Universitas Amikom Yogyakarta", singkatan: "Amikom", kota: "Sleman" },
  { kode_pt: "061008", nama: "Universitas Muhammadiyah Surakarta", singkatan: "UMS", kota: "Sukoharjo" },
  { kode_pt: "071024", nama: "Universitas Muhammadiyah Malang", singkatan: "UMM", kota: "Malang" },
  { kode_pt: "001019", nama: "Universitas Brawijaya", singkatan: "UB", kota: "Malang" }
];

async function seed() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error("Isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter) di file .env");
  }

  await connectDatabase({ sync: true });

  // findOrCreate membuat seeder aman dijalankan berulang kali (tidak membuat data ganda).
  let universitasBaru = 0;
  for (const universitas of DAFTAR_UNIVERSITAS) {
    const [, dibuat] = await db.Universitas.findOrCreate({
      where: { kode_pt: universitas.kode_pt },
      defaults: universitas
    });
    if (dibuat) universitasBaru++;
  }

  const [, adminDibuat] = await db.User.findOrCreate({
    where: { email: ADMIN_EMAIL },
    defaults: {
      nama: "Admin RisTI",
      email: ADMIN_EMAIL,
      password_hash: await bcrypt.hash(ADMIN_PASSWORD, 10),
      role: "admin"
    }
  });

  console.log(`Universitas: ${universitasBaru} baru, total ${await db.Universitas.count()}`);
  console.log(`Admin ${ADMIN_EMAIL}: ${adminDibuat ? "dibuat" : "sudah ada"}`);
}

seed()
  .then(() => console.log("Seeder selesai"))
  .catch((error) => {
    console.error("Seeder gagal:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.sequelize.close());