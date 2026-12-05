import Link from "next/link";
export const dynamic="force-dynamic";
export default function ContactPage(){
 const email=process.env.CONTACT_EMAIL;
 return <main className="min-h-screen bg-[var(--bg)] p-5 text-[var(--text)]"><article className="mx-auto max-w-2xl"><Link href="/" className="text-sm font-semibold text-[var(--primary)]">← Beranda</Link><h1 className="mt-8 text-3xl font-black">Kontak</h1><p className="mt-4 leading-7 text-[var(--muted)]">Menemukan petunjuk yang keliru atau mengalami kendala? Kamu dapat mengirim laporan langsung melalui tombol Lapor di daftar petunjuk.</p><p className="mt-4 text-sm text-[var(--muted)]">Email dukungan: {email?<a className="font-semibold text-[var(--primary)] underline" href={`mailto:${email}`}>{email}</a>:"Belum dikonfigurasi."}</p></article></main>;
}
