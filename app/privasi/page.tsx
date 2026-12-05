import Link from "next/link";
export const dynamic="force-dynamic";
export default function PrivacyPage(){
 const email=process.env.CONTACT_EMAIL;
 return <main className="min-h-screen bg-[var(--bg)] p-5 text-[var(--text)]"><article className="mx-auto max-w-2xl"><Link href="/" className="text-sm font-semibold text-[var(--primary)]">← Beranda</Link><h1 className="mt-8 text-3xl font-black">Kebijakan Privasi</h1><p className="mt-4 leading-7 text-[var(--muted)]">Saat kamu masuk dengan Google, TTS LALA menerima nama, alamat email, dan foto profil untuk mengelola akun. Data permainan seperti sesi, waktu, skor, dan statistik disimpan agar permainan dapat dilanjutkan serta hasil dan peringkat dapat ditampilkan. TTS LALA tidak menampilkan email di papan peringkat, tidak menggunakan iklan, tidak menjual data pribadi, dan tidak menggunakan pelacak iklan pihak ketiga.</p><p className="mt-3 leading-7 text-[var(--muted)]">Kamu dapat meminta penghapusan data akun melalui {email?<a className="text-[var(--primary)] underline" href={`mailto:${email}`}>{email}</a>:"email dukungan yang akan dikonfigurasi pengelola"}.</p></article></main>;
}
