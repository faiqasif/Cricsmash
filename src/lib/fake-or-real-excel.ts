export type FakeOrRealRow = {
  row: number;
  title: string;
  correct_answer: "Fake" | "Real" | "";
  answer_statement: string;
  category: string;
  used: boolean;
  error: string;
};

const HEADERS = ["Statement title", "Correct answer", "Answer statement", "Category", "Status"];

/** Plain text of an exceljs cell value: rich text, hyperlinks and formula results included. */
export function cellText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    const cell = value as { text?: unknown; richText?: { text?: unknown }[]; result?: unknown };
    if (Array.isArray(cell.richText)) return cell.richText.map((part) => (typeof part.text === "string" ? part.text : "")).join("").trim();
    if (typeof cell.text === "string") return cell.text.trim();
    if ("result" in cell) return cellText(cell.result);
    if (value instanceof Date) return value.toISOString();
  }
  return String(value).trim();
}

function headerIndex(header: string) {
  const key = header.trim().toLowerCase().replace(/\s+/g, " ");
  if (key === "statement title" || key === "statement" || key === "title") return "title";
  if (key === "answer statement" || key === "real statement") return "answer_statement";
  if (key === "correct answer" || key === "answer" || key === "correct") return "answer";
  if (key === "category") return "category";
  if (key === "status" || key === "used") return "used";
  return "";
}

function answerValue(value: string): "Fake" | "Real" | "" {
  const text = value.trim().toLowerCase();
  if (text === "fake") return "Fake";
  if (text === "real") return "Real";
  return "";
}

function usedValue(value: string) {
  const text = value.trim().toLowerCase().replace(/\s+/g, "");
  if (!text || text === "unused" || text === "no" || text === "used=no") return false;
  if (text === "used" || text === "yes" || text === "used=yes") return true;
  return null;
}

export async function downloadFakeOrRealTemplate(categoryName: string) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Fake or Real");
  sheet.addRow(HEADERS);
  sheet.addRow([
    "Virat Kohli has scored 100 international centuries.",
    "Fake",
    "Virat Kohli has scored 80 international centuries.",
    categoryName,
    "unused",
  ]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns = HEADERS.map((header) => ({ width: Math.max(22, header.length + 6) }));
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${categoryName.toLowerCase().replaceAll(" ", "-")}-template.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function readFakeOrRealWorkbook(file: ArrayBuffer, fallbackCategory: string): Promise<FakeOrRealRow[]> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("The workbook has no sheet.");
  const header = sheet.getRow(1);
  const columns = new Map<string, number>();
  header.eachCell((cell, index) => {
    const key = headerIndex(cellText(cell.value));
    if (key) columns.set(key, index);
  });
  if (!columns.has("title") || !columns.has("answer")) {
    throw new Error("Use the template columns: Statement title, Correct answer, Answer statement, Category, and Status.");
  }
  const rows: FakeOrRealRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const read = (key: string) => {
      const index = columns.get(key);
      return index ? cellText(row.getCell(index).value) : "";
    };
    const title = read("title");
    const answerText = read("answer");
    const answerStatement = columns.has("answer_statement")
      ? read("answer_statement").replace(/^\s*real\s*stat\s*[:\-–—]\s*/i, "").trim()
      : "";
    const category = read("category") || fallbackCategory;
    const statusText = columns.has("used") ? read("used") : "";
    if (!title && !answerText && !answerStatement && !read("category") && !statusText) return;
    const errors: string[] = [];
    if (title.length < 8) errors.push("Statement title must be at least 8 characters");
    const correct = answerValue(answerText);
    if (!correct) errors.push("Correct answer must be Fake or Real");
    if (answerStatement && (answerStatement.length < 8 || answerStatement.length > 500)) {
      errors.push("Answer statement must be between 8 and 500 characters");
    }
    const used = usedValue(statusText);
    if (used == null) errors.push("Status must be used or unused");
    if (!category) errors.push("Category is required");
    rows.push({
      row: rowNumber,
      title,
      correct_answer: correct,
      answer_statement: answerStatement,
      category,
      used: used === true,
      error: errors.join(". "),
    });
  });
  if (!rows.length) throw new Error("The sheet has no statements.");
  return rows;
}
