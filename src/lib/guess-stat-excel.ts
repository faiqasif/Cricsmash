import { cellText } from "@/lib/fake-or-real-excel";

export type GuessStatRow = {
  row: number;
  question: string;
  answer: string;
  error: string;
};

const HEADERS = ["Question", "Answer"];

function headerKey(header: string) {
  const key = header.trim().toLowerCase().replace(/\s+/g, " ");
  if (key === "question" || key === "questions" || key === "question title") return "question";
  if (key === "answer" || key === "correct answer" || key === "answers") return "answer";
  return "";
}

export async function downloadGuessStatTemplate() {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Guess the Stat");
  sheet.addRow(HEADERS);
  sheet.addRow(["How many runs did Virender Sehwag score in Ind vs Ban, 2011 ODI WC?", 175]);
  sheet.addRow(["How many wickets did Munaf Patel take in Ind vs Ban, 2011 ODI WC?", 4]);
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B21B6" } };
  });
  sheet.columns = [{ width: 80 }, { width: 14 }];
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "guess-the-stat-template.xlsx";
  link.click();
  URL.revokeObjectURL(url);
}

export async function readGuessStatWorkbook(file: ArrayBuffer): Promise<GuessStatRow[]> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("The workbook has no sheet.");
  const columns = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, index) => {
    const key = headerKey(cellText(cell.value));
    if (key && !columns.has(key)) columns.set(key, index);
  });
  if (!columns.has("question") || !columns.has("answer")) {
    throw new Error("Use the template columns: Question and Answer.");
  }
  const rows: GuessStatRow[] = [];
  const seen = new Set<string>();
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const question = cellText(row.getCell(columns.get("question")!).value);
    const answer = cellText(row.getCell(columns.get("answer")!).value);
    if (!question && !answer) return;
    const errors: string[] = [];
    if (question.length < 4 || question.length > 500) errors.push("Question must be between 4 and 500 characters");
    if (!answer || answer.length > 120) errors.push("Answer must be between 1 and 120 characters");
    const key = question.toLowerCase().replace(/\s+/g, " ");
    if (question && seen.has(key)) errors.push("This question appears earlier in the file");
    seen.add(key);
    rows.push({ row: rowNumber, question, answer, error: errors.join(". ") });
  });
  if (!rows.length) throw new Error("The sheet has no questions.");
  return rows;
}
