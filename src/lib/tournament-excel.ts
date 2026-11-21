export type TournamentQuestionRow = {
  row: number;
  title: string;
  option_1: string;
  option_2: string;
  option_3: string;
  option_4: string;
  correct_option: number;
  category: string;
  error: string;
};

const HEADERS = ["Title", "Option1", "Option2", "Option3", "Option4", "Correct option", "Category"];

function cellText(value: unknown) {
  if (value == null) return "";
  if (typeof value === "object" && value && "text" in value && typeof (value as { text?: unknown }).text === "string") {
    return (value as { text: string }).text.trim();
  }
  return String(value).trim();
}

function headerIndex(header: string) {
  const key = header.trim().toLowerCase().replace(/\s+/g, " ");
  if (key === "title" || key === "question title" || key === "question") return "title";
  if (key === "option1" || key === "option 1" || key === "option a" || key === "a") return "a";
  if (key === "option2" || key === "option 2" || key === "option b" || key === "b") return "b";
  if (key === "option3" || key === "option 3" || key === "option c" || key === "c") return "c";
  if (key === "option4" || key === "option 4" || key === "option d" || key === "d") return "d";
  if (key === "correct option" || key === "correct" || key === "answer") return "correct";
  if (key === "category") return "category";
  return "";
}

function correctOption(value: string, options: string[]) {
  const text = value.trim().toLowerCase();
  if (text === "a" || text === "1" || text === "option1" || text === "option 1") return 1;
  if (text === "b" || text === "2" || text === "option2" || text === "option 2") return 2;
  if (text === "c" || text === "3" || text === "option3" || text === "option 3") return 3;
  if (text === "d" || text === "4" || text === "option4" || text === "option 4") return 4;
  const index = options.findIndex((option) => option.toLowerCase() === text);
  return index >= 0 ? index + 1 : 0;
}

export async function downloadTournamentQuestionTemplate(categoryName = "Quiz Tournament Team") {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");
  sheet.addRow(HEADERS);
  sheet.addRow([
    "Who was the leading run-scorer in {tournament}?",
    "Virat Kohli",
    "Rohit Sharma",
    "Joe Root",
    "Babar Azam",
    "A",
    categoryName,
  ]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns = HEADERS.map((header) => ({ width: Math.max(18, header.length + 4) }));
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tournament-questions-template.xlsx";
  link.click();
  URL.revokeObjectURL(url);
}

export async function readTournamentQuestionWorkbook(file: ArrayBuffer): Promise<TournamentQuestionRow[]> {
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
  if (!columns.has("title") || !columns.has("a") || !columns.has("correct") || !columns.has("category")) {
    throw new Error("Use the template columns: Title, Option1, Option2, Option3, Option4, Correct option, and Category.");
  }
  const rows: TournamentQuestionRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const read = (key: string) => cellText(row.getCell(columns.get(key) ?? 0).value);
    const title = read("title");
    const option1 = read("a");
    const option2 = read("b");
    const option3 = read("c");
    const option4 = read("d");
    const category = read("category");
    const correctText = read("correct");
    if (!title && !option1 && !option2 && !option3 && !option4 && !correctText && !category) return;
    const errors: string[] = [];
    if (title.length < 8) errors.push("Title must be at least 8 characters");
    if (!option1 || !option2 || !option3 || !option4) errors.push("Option1, Option2, Option3, and Option4 are required");
    const options = [option1, option2, option3, option4];
    if (new Set(options.map((item) => item.toLowerCase())).size !== 4) errors.push("Each option must be different");
    const correct = correctOption(correctText, options);
    if (!correct) errors.push("Correct option must be 1, 2, 3, 4, or A, B, C, D");
    if (!category) errors.push("Category is required");
    rows.push({
      row: rowNumber,
      title,
      option_1: option1,
      option_2: option2,
      option_3: option3,
      option_4: option4,
      correct_option: correct,
      category,
      error: errors.join(". "),
    });
  });
  if (!rows.length) throw new Error("The sheet has no questions.");
  return rows;
}
