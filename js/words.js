// Word lists and text generation for the test.

const RAW = `
yang dan di ini itu dengan untuk tidak dari dalam akan pada juga saya ke karena
ada bisa oleh atau mereka sudah kita kami kamu dia lebih harus seperti telah hanya
banyak tahun orang hari baru besar kecil baik waktu rumah jalan kerja anak ibu bapak
makan minum pergi datang pulang tahu lihat dengar bilang buat ambil kasih mau ingin
perlu masih belum pernah sedang lagi nanti sekarang kemarin besok pagi siang sore
malam hujan panas air api tanah laut gunung pulau kota desa pasar sekolah kantor buku
meja kursi pintu jendela kamar dapur nasi ikan ayam sayur buah kopi teh gula garam
uang harga murah mahal jauh dekat cepat lambat tinggi rendah panjang pendek lama muda
tua senang sedih marah takut berani cinta rindu teman keluarga kakak adik nenek kakek
guru murid dokter polisi sopir petani nelayan warna merah putih hitam biru hijau
kuning satu dua tiga empat lima enam tujuh delapan sembilan sepuluh semua setiap
beberapa sedikit cukup sangat paling sama beda benar salah mudah sulit kenapa
bagaimana kapan siapa apa mana berapa tolong terima maaf permisi selamat bersama
sendiri lain masuk keluar naik turun buka tutup tidur bangun duduk berdiri lari main
belajar baca tulis hitung bicara tanya jawab cari pakai beli jual bayar kirim simpan
tunggu mulai selesai coba ingat lupa pikir rasa hati kepala tangan kaki mata mulut
telinga badan suara cerita berita kabar lagu gambar foto kertas pensil layar ponsel
kabel lampu listrik motor mobil kapal pesawat sepeda langit bulan bintang matahari
angin awan pohon daun bunga batu pasir sungai danau hutan kebun sawah pantai ombak
perahu minggu jam menit detik pertama terakhir depan belakang atas bawah kiri kanan
tengah luar antara tentang sampai sejak setelah sebelum ketika kalau jika supaya
tetapi namun lalu kemudian akhirnya mungkin pasti tentu memang saja pun dulu jadi
menjadi membuat memberi menerima melihat mendengar berjalan bekerja bermain bertanya
berbicara membaca menulis menunggu mencari membawa mengambil menyimpan memasak
mencuci merasa berpikir tersenyum tertawa menangis pagar halaman jembatan terminal
pelabuhan kampung tetangga sahabat tamu acara pesta liburan perjalanan tiket kereta
bus ojek warung toko piring gelas sendok garpu kompor beras jagung kelapa pisang
mangga jeruk pepaya nanas sambal kecap bumbu goreng rebus bakar manis asin pedas
pahit segar dingin hangat basah kering bersih kotor terang gelap ramai sepi penuh
kosong kuat lemah sehat sakit lapar haus capek rajin malas pintar bodoh jujur sabar
ramah lucu bagus jelek indah cantik tampan pelan keras halus kasar lembut
`;

export const COMMON_WORDS = [...new Set(RAW.trim().split(/\s+/))];

// Well-known Indonesian proverbs with a plain-language meaning.
export const PERIBAHASA = [
  ['Air beriak tanda tak dalam.', 'Orang yang banyak bicara biasanya sedikit ilmunya.'],
  ['Bagai air di daun talas.', 'Orang yang pendiriannya mudah berubah.'],
  ['Berakit-rakit ke hulu, berenang-renang ke tepian; bersakit-sakit dahulu, bersenang-senang kemudian.', 'Bersusah payah dulu supaya bisa senang di kemudian hari.'],
  ['Sedikit demi sedikit, lama-lama menjadi bukit.', 'Hal kecil yang dikumpulkan terus lama-lama menjadi besar.'],
  ['Ada gula ada semut.', 'Di tempat yang menguntungkan, orang akan berdatangan.'],
  ['Tak ada gading yang tak retak.', 'Tidak ada yang sempurna.'],
  ['Bagai pinang dibelah dua.', 'Dua orang yang sangat mirip.'],
  ['Air susu dibalas dengan air tuba.', 'Kebaikan dibalas dengan kejahatan.'],
  ['Di mana bumi dipijak, di situ langit dijunjung.', 'Ikuti adat di tempat kita tinggal.'],
  ['Malu bertanya sesat di jalan.', 'Enggan bertanya bisa merugikan diri sendiri.'],
  ['Nasi sudah menjadi bubur.', 'Yang sudah terjadi tidak bisa diubah lagi.'],
  ['Tong kosong nyaring bunyinya.', 'Orang yang sedikit ilmunya sering paling ramai bicara.'],
  ['Seperti katak dalam tempurung.', 'Orang yang pandangannya sempit.'],
  ['Besar pasak daripada tiang.', 'Pengeluaran lebih besar daripada pendapatan.'],
  ['Bagai air dengan minyak.', 'Dua hal yang tidak bisa bersatu.'],
  ['Ringan sama dijinjing, berat sama dipikul.', 'Senang dan susah ditanggung bersama.'],
  ['Buah jatuh tidak jauh dari pohonnya.', 'Sifat anak biasanya tidak jauh dari orang tuanya.'],
  ['Sambil menyelam minum air.', 'Mengerjakan dua hal sekaligus.'],
  ['Habis manis sepah dibuang.', 'Ditinggalkan setelah tidak dibutuhkan lagi.'],
  ['Gajah di pelupuk mata tak tampak, kuman di seberang lautan tampak.', 'Kesalahan sendiri tidak terlihat, kesalahan kecil orang lain terlihat jelas.'],
  ['Bagai menegakkan benang basah.', 'Pekerjaan yang sia-sia.'],
  ['Lain lubuk lain ikannya, lain padang lain belalangnya.', 'Setiap tempat punya adat dan kebiasaan sendiri.'],
  ['Sekali dayung, dua tiga pulau terlampaui.', 'Satu usaha, beberapa tujuan tercapai.'],
  ['Bagai kacang lupa akan kulitnya.', 'Orang yang lupa asal-usulnya.'],
  ['Karena nila setitik, rusak susu sebelanga.', 'Kesalahan kecil merusak banyak kebaikan.'],
  ['Bagai cendawan tumbuh di musim hujan.', 'Muncul di mana-mana dalam jumlah banyak.'],
  ['Hilang satu tumbuh seribu.', 'Satu hilang, muncul banyak penggantinya.'],
  ['Rajin pangkal pandai, hemat pangkal kaya.', 'Rajin membuat pintar, hemat membuat berkecukupan.'],
  ['Bersatu kita teguh, bercerai kita runtuh.', 'Bersatu membuat kuat, berpecah membuat lemah.'],
  ['Bagai mencari jarum dalam jerami.', 'Mencari sesuatu yang sangat sulit ditemukan.'],
];

export function pick(list, rng = Math.random) {
  return list[Math.floor(rng() * list.length)];
}

// Generate `count` words. With punctuation on, words are grouped into short
// sentences: capital first letter, the odd comma, a full stop or question mark.
export function generateWords(count, { punctuation = false, numbers = false, rng = Math.random, after = null } = {}) {
  const out = [];
  let prev = after;
  let sentenceLeft = 0;
  for (let i = 0; i < count; i++) {
    let w;
    do { w = pick(COMMON_WORDS, rng); } while (w === prev);
    prev = w;
    if (numbers && rng() < 0.08) w = String(1 + Math.floor(rng() * (rng() < 0.5 ? 100 : 2030)));
    if (punctuation) {
      if (sentenceLeft === 0) {
        sentenceLeft = 4 + Math.floor(rng() * 7);
        w = w[0].toUpperCase() + w.slice(1);
      }
      sentenceLeft--;
      if (sentenceLeft === 0) {
        const r = rng();
        w += r < 0.75 ? '.' : r < 0.9 ? '?' : '!';
      } else if (sentenceLeft > 1 && rng() < 0.12) {
        w += ',';
      }
    }
    out.push(w);
  }
  return out;
}
