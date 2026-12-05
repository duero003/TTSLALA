import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg text-text p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-primary">TTS LALA</h1>
        <ThemeToggle />
      </div>
      <div className="grid grid-cols-5 gap-2 max-w-xs">
        {["A", "B", "", "C", "D"].map((l, i) => (
          <div
            key={i}
            className={`aspect-square flex items-center justify-center rounded-md border font-bold text-lg uppercase ${
              l ? "bg-cell border-cell-border text-letter" : "bg-cell-blocked border-cell-border"
            }`}
          >
            {l}
          </div>
        ))}
      </div>
      <p className="text-muted mt-4 text-sm">Setup check: warna, font, toggle tema.</p>
    </main>
  );
}
