// The members of Office Scripts' ExcelScript API these scripts use, with the signatures from
// learn.microsoft.com/javascript/api/office-scripts/excelscript, so tsc checks the calls.
declare namespace ExcelScript {
  interface Workbook {
    getActiveCell(): Range;
    getWorksheet(name: string): Worksheet | undefined;
    addWorksheet(name?: string): Worksheet;
  }
  interface Worksheet {
    getRange(address?: string): Range;
    delete(): void;
    activate(): void;
  }
  interface Range {
    getText(): string;
    getResizedRange(deltaRows: number, deltaColumns: number): Range;
    setValues(values: (string | number | boolean)[][]): void;
    setNumberFormat(numberFormat: string): void;
    getFormat(): RangeFormat;
  }
  interface RangeFormat {
    getFont(): RangeFont;
    setColumnWidth(columnWidth: number): void;
    setWrapText(wrapText: boolean): void;
  }
  interface RangeFont {
    setBold(bold: boolean): void;
  }
}
