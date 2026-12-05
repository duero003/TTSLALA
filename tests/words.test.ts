import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCsv } from "../lib/words/parse-csv";
import { clueContainsAnswer, validateRecords } from "../lib/words/validate";

function validate(csv: string) {
  const parsed = parseCsv(csv);
  assert.equal(parsed.error, null);
  return validateRecords(parsed.records);
}

const HEADER = "word,clue,difficulty,category\n";

describe("parseCsv", () => {
  it("handles quotes, commas, escaped quotes, CRLF, BOM and blank lines", () => {
    const text = '\uFEFFword,clue,difficulty,category\r\nKUCING,"Hewan ""manis"", berkumis",1,umum\r\n\r\nANJING,Setia,1,umum\r\n';
    const { records, error } = parseCsv(text);
    assert.equal(error, null);
    assert.equal(records.length, 3);
    assert.deepEqual(records[1].fields, ["KUCING", 'Hewan "manis", berkumis', "1", "umum"]);
    assert.equal(records[1].line, 2);
    assert.equal(records[2].line, 4);
  });

  it("supports newlines inside quotes and reports the right start line", () => {
    const { records } = parseCsv('a,b\n"x\ny",z\nq,r\n');
    assert.equal(records[1].fields[0], "x\ny");
    assert.equal(records[2].line, 4);
  });

  it("reports an unclosed quote", () => {
    assert.match(parseCsv('a,b\n"oops,1\n').error ?? "", /tidak pernah ditutup/);
  });

  it("reports a quote in the middle of a field", () => {
    assert.match(parseCsv('a,b\nab"c,1\n').error ?? "", /di tengah isi kolom/);
  });
});

describe("validateRecords", () => {
  it("groups alternate clues by word and uppercases words", () => {
    const { entries, issues } = validate(HEADER + 'kucing,"Hewan berkumis",1,umum\nKUCING,"Suka mengeong",1,umum\n');
    assert.equal(issues.length, 0);
    assert.equal(entries.length, 1);
    assert.deepEqual(entries[0].clues, ["Hewan berkumis", "Suka mengeong"]);
  });

  it("reports ALL invalid rows, not just the first", () => {
    const csv =
      HEADER +
      "AB,Terlalu pendek,1,umum\n" +
      "ABCDEFGHIJK,Terlalu panjang,1,umum\n" +
      "SATU2,Ada angka,1,umum\n" +
      "MEJA,Perabot,5,umum\n" +
      "TAS,Wadah,1,hewan\n" +
      "BUKU,Dibaca (4 huruf),1,umum\n" +
      "IKAN,Ikan itu hewan air,1,umum\n" +
      "BAJU,,1,umum\n" +
      "RUMAH,Tempat tinggal,1\n";
    const { issues, entries } = validate(csv);
    assert.equal(issues.length, 9);
    assert.deepEqual(issues.map((i) => i.line), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(entries.length, 0);
  });

  it("rejects clues longer than 80 characters", () => {
    const { issues } = validate(HEADER + `KUCING,"${"a".repeat(81)}",1,umum\n`);
    assert.match(issues[0].problems.join(" "), /81 karakter/);
  });

  it("rejects the same word with a different difficulty and duplicate clues", () => {
    const { issues } = validate(HEADER + "KUCING,Satu,1,umum\nKUCING,Dua,2,umum\nKUCING,satu,1,umum\n");
    assert.equal(issues.length, 2);
    assert.match(issues[0].problems.join(" "), /difficulty 2 beda/);
    assert.match(issues[1].problems.join(" "), /sama persis/);
  });

  it("rejects a wrong header", () => {
    const { issues } = validate("kata,petunjuk\nA,B\n");
    assert.equal(issues.length, 1);
    assert.equal(issues[0].word, "(header)");
  });
});

describe("clueContainsAnswer", () => {
  it("catches the word itself and common suffixed forms", () => {
    assert.ok(clueContainsAnswer("Ini KUCING lucu", "KUCING"));
    assert.ok(clueContainsAnswer("Bukan kakinya", "KAKI"));
    assert.ok(clueContainsAnswer("bukuku hilang", "BUKU"));
  });

  it("does not flag unrelated words that merely start with the answer", () => {
    assert.ok(!clueContainsAnswer("Batuk pilek", "BATU"));
    assert.ok(!clueContainsAnswer("Bukan makanan", "BUKA"));
  });
});
