// Minimal RFC 4180 CSV parser (no dependencies).
// Handles: quoted fields, commas and newlines inside quotes, "" as an escaped quote,
// CRLF line endings, a UTF-8 BOM, and blank lines (skipped).

export type CsvRecord = {
  /** 1-based line number where the record starts (header is line 1). */
  line: number;
  fields: string[];
};

export type CsvParseResult = {
  records: CsvRecord[];
  /** Set when the file is structurally broken (e.g. an unclosed quote). */
  error: string | null;
};

export function parseCsv(input: string): CsvParseResult {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const records: CsvRecord[] = [];

  let fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let atFieldStart = true;
  let quoteClosed = false;
  let line = 1;
  let recordLine = 1;
  let quoteStartLine = 1;

  const endField = (): void => {
    fields.push(field);
    field = "";
    atFieldStart = true;
    quoteClosed = false;
  };

  const endRecord = (): void => {
    endField();
    const isBlank = fields.length === 1 && fields[0].trim() === "";
    if (!isBlank) records.push({ line: recordLine, fields });
    fields = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
          quoteClosed = true;
        }
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (!atFieldStart) {
        return {
          records,
          error: `Baris ${line}: tanda kutip (") muncul di tengah isi kolom. Kalau isi kolom mengandung koma atau kutip, bungkus seluruh isinya dengan "..." dan tulis kutip di dalamnya sebagai "".`,
        };
      }
      inQuotes = true;
      atFieldStart = false;
      quoteStartLine = line;
      continue;
    }

    if (quoteClosed && ch !== "," && ch !== "\n" && ch !== "\r") {
      return {
        records,
        error: `Baris ${line}: ada karakter setelah tanda kutip penutup. Pastikan setelah "..." langsung koma atau akhir baris.`,
      };
    }

    if (ch === ",") {
      endField();
    } else if (ch === "\r") {
      // ignore (CRLF)
    } else if (ch === "\n") {
      endRecord();
      line++;
      recordLine = line;
    } else {
      field += ch;
      atFieldStart = false;
    }
  }

  if (inQuotes) {
    return {
      records,
      error: `Baris ${quoteStartLine}: tanda kutip pembuka tidak pernah ditutup. Cek apakah ada " yang kurang pasangannya.`,
    };
  }

  if (field !== "" || fields.length > 0 || quoteClosed) endRecord();

  return { records, error: null };
}
