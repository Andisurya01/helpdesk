// Teks widget (id + en). Widget tidak memakai dict aplikasi Next supaya bundle tetap kecil.
const id = {
  launcher: "Laporkan Masalah",
  title: "Laporkan masalah",
  subtitle: (product: string) => `Laporan untuk ${product} langsung masuk ke tim support.`,
  close: "Tutup",
  type: "Jenis",
  bug: "Masalah / bug",
  question: "Pertanyaan",
  fTitle: "Judul",
  fTitlePh: "Ringkas, mis. Tombol simpan tidak merespons",
  fDesc: "Deskripsi",
  fDescPh: "Apa yang Anda lakukan, apa yang terjadi, dan apa yang seharusnya terjadi?",
  name: "Nama",
  email: "Email",
  emailHint: "Supaya tim support bisa menghubungi Anda.",
  sendingAs: (who: string) => `Dikirim sebagai ${who}`,
  shot: "Screenshot",
  shotTake: "Ambil screenshot halaman",
  shotTaking: "Mengambil screenshot…",
  shotFail: "Screenshot gagal diambil. Laporan tetap bisa dikirim tanpa screenshot.",
  shotEdit: "Coret",
  shotRemove: "Hapus",
  shotEdited: "Sudah dicoret",
  shotAlt: "Pratinjau screenshot",
  autoInfo: "Alamat halaman, browser, ukuran layar, dan error console terakhir ikut dikirim untuk membantu tim support.",
  submit: "Kirim laporan",
  sending: "Mengirim…",
  cancel: "Batal",
  required: "Wajib diisi",
  titleShort: "Judul minimal 3 karakter",
  emailInvalid: "Format email tidak valid",
  failed: "Laporan gagal dikirim. Periksa koneksi lalu coba lagi.",
  check: "Periksa kembali isian Anda",
  doneTitle: "Laporan terkirim",
  doneText: (no: string) => `Terima kasih. Laporan Anda tercatat dengan nomor ${no}. Tim support akan menindaklanjutinya.`,
  doneClose: "Selesai",
  // Editor coretan
  annTitle: "Coret screenshot",
  tools: "Alat coret",
  arrow: "Panah",
  box: "Kotak",
  text: "Teks",
  blur: "Blur",
  textPh: "Tulis teks, lalu klik gambar",
  undo: "Urungkan",
  use: "Pakai",
  blurNote: "Area yang di-blur disamarkan; gambar asli tanpa coretan tidak ikut dikirim.",
};

export type Texts = typeof id;

const en: Texts = {
  launcher: "Report a problem",
  title: "Report a problem",
  subtitle: (product) => `Reports for ${product} go straight to the support team.`,
  close: "Close",
  type: "Type",
  bug: "Problem / bug",
  question: "Question",
  fTitle: "Title",
  fTitlePh: "Short summary, e.g. Save button does not respond",
  fDesc: "Description",
  fDescPh: "What did you do, what happened, and what did you expect?",
  name: "Name",
  email: "Email",
  emailHint: "So the support team can contact you.",
  sendingAs: (who) => `Sending as ${who}`,
  shot: "Screenshot",
  shotTake: "Take a screenshot of this page",
  shotTaking: "Taking screenshot…",
  shotFail: "Could not take a screenshot. You can still send the report without one.",
  shotEdit: "Annotate",
  shotRemove: "Remove",
  shotEdited: "Annotated",
  shotAlt: "Screenshot preview",
  autoInfo: "The page address, browser, screen size and recent console errors are included to help the support team.",
  submit: "Send report",
  sending: "Sending…",
  cancel: "Cancel",
  required: "Required",
  titleShort: "Title must be at least 3 characters",
  emailInvalid: "Invalid email format",
  failed: "The report could not be sent. Check your connection and try again.",
  check: "Please check your input",
  doneTitle: "Report sent",
  doneText: (no) => `Thank you. Your report was recorded as ${no}. The support team will follow up.`,
  doneClose: "Done",
  annTitle: "Annotate screenshot",
  tools: "Annotation tools",
  arrow: "Arrow",
  box: "Box",
  text: "Text",
  blur: "Blur",
  textPh: "Type text, then click the image",
  undo: "Undo",
  use: "Use",
  blurNote: "Blurred areas are masked; the original image without annotations is not sent.",
};

export type Lang = "id" | "en";

export function pickLang(attr: string | null | undefined): Lang {
  const v = (attr || (typeof navigator !== "undefined" ? navigator.language : "") || "").toLowerCase();
  if (v.startsWith("id") || v.startsWith("in")) return "id";
  if (v.startsWith("en")) return "en";
  return "en";
}

export function texts(lang: Lang): Texts {
  return lang === "en" ? en : id;
}
