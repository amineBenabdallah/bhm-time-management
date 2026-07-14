import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { ParsedTimeClockRow } from './time-clock.types';

@Injectable()
export class TimeClockFileParserService {
  async parse(file: Express.Multer.File): Promise<ParsedTimeClockRow[]> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier pointeuse manquant.');
    }

    const extension = file.originalname.split('.').pop()?.toLowerCase();
    if (extension === 'csv' || extension === 'txt') {
      return this.parseCsv(file.buffer.toString('utf8'));
    }

    if (extension === 'xlsx') {
      return this.parseXlsx(file.buffer);
    }

    throw new BadRequestException(
      'Format non supporté. Utiliser un fichier CSV, TXT ou XLSX.',
    );
  }

  private async parseXlsx(buffer: Buffer) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      throw new BadRequestException('Le fichier Excel ne contient aucune feuille.');
    }

    const rows: string[][] = [];
    worksheet.eachRow((row) => {
      const values = row.values as ExcelJS.CellValue[];
      rows.push(values.slice(1).map((value) => this.cellToString(value)));
    });

    return this.rowsToTimeClock(rows);
  }

  private parseCsv(content: string) {
    const lines = content
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

    if (lines.length === 0) {
      throw new BadRequestException('Le fichier pointeuse est vide.');
    }

    const delimiter = this.detectDelimiter(lines[0]);
    return this.rowsToTimeClock(lines.map((line) => this.splitCsvLine(line, delimiter)));
  }

  private rowsToTimeClock(rows: string[][]): ParsedTimeClockRow[] {
    const [headerRow, ...dataRows] = rows;
    if (!headerRow?.length || dataRows.length === 0) {
      throw new BadRequestException('Le fichier pointeuse ne contient pas de données.');
    }

    const headers = headerRow.map((header) => this.normalizeHeader(header));

    return dataRows
      .map((row) => this.mapRow(headers, row))
      .filter((row) => Object.values(row.rawData).some((value) => value.length > 0));
  }

  private mapRow(headers: string[], row: string[]): ParsedTimeClockRow {
    const rawData = headers.reduce<Record<string, string>>((data, header, index) => {
      data[header || `colonne_${index + 1}`] = (row[index] ?? '').trim();
      return data;
    }, {});

    const workDate = this.parseDate(
      this.pick(rawData, ['date', 'jour', 'work_date', 'date_pointage']),
    );
    const checkIn = this.normalizeTime(
      this.pick(rawData, ['entree', 'heure_entree', 'check_in', 'in']),
    );
    const checkOut = this.normalizeTime(
      this.pick(rawData, ['sortie', 'heure_sortie', 'check_out', 'out']),
    );
    const explicitWorkedMinutes = this.parseWorkedMinutes(
      this.pick(rawData, ['heures', 'heures_travaillees', 'worked_hours', 'duree']),
    );

    const rowResult: ParsedTimeClockRow = {
      matricule: this.pick(rawData, ['matricule', 'code', 'employee_id', 'id']),
      fullName: this.pick(rawData, ['employe', 'nom', 'nom_complet', 'name', 'full_name']),
      workDate,
      checkIn,
      checkOut,
      workedMinutes: explicitWorkedMinutes ?? this.diffMinutes(checkIn, checkOut),
      errors: [],
      rawData,
    };

    if (!rowResult.matricule) {
      rowResult.errors.push('Matricule manquant.');
    }

    if (!rowResult.workDate) {
      rowResult.errors.push('Date manquante ou invalide.');
    }

    if (rowResult.workedMinutes == null && (!rowResult.checkIn || !rowResult.checkOut)) {
      rowResult.errors.push('Heures pointeuse manquantes.');
    }

    return rowResult;
  }

  private pick(rawData: Record<string, string>, keys: string[]) {
    for (const key of keys) {
      const value = rawData[key]?.trim();
      if (value) {
        return value;
      }
    }

    return null;
  }

  private parseDate(value: string | null) {
    if (!value) {
      return null;
    }

    const normalized = value.trim();
    const isoMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00.000Z`);
    }

    const frMatch = normalized.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (frMatch) {
      const day = frMatch[1].padStart(2, '0');
      const month = frMatch[2].padStart(2, '0');
      return new Date(`${frMatch[3]}-${month}-${day}T00:00:00.000Z`);
    }

    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private normalizeTime(value: string | null) {
    if (!value) {
      return null;
    }

    const match = value.trim().match(/^(\d{1,2})[:hH](\d{2})$/);
    if (!match) {
      return null;
    }

    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }

  private parseWorkedMinutes(value: string | null) {
    if (!value) {
      return null;
    }

    const normalized = value.trim().replace(',', '.');
    const timeMatch = normalized.match(/^(\d{1,2})[:hH](\d{2})$/);
    if (timeMatch) {
      return Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
    }

    const hours = Number(normalized);
    return Number.isFinite(hours) ? Math.round(hours * 60) : null;
  }

  private diffMinutes(checkIn: string | null, checkOut: string | null) {
    if (!checkIn || !checkOut) {
      return null;
    }

    const [inHours, inMinutes] = checkIn.split(':').map(Number);
    const [outHours, outMinutes] = checkOut.split(':').map(Number);
    const start = inHours * 60 + inMinutes;
    const end = outHours * 60 + outMinutes;

    return end >= start ? end - start : end + 24 * 60 - start;
  }

  private normalizeHeader(header: string) {
    return header
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private detectDelimiter(headerLine: string) {
    return [';', ',', '\t']
      .map((delimiter) => ({ delimiter, count: headerLine.split(delimiter).length }))
      .sort((a, b) => b.count - a.count)[0].delimiter;
  }

  private splitCsvLine(line: string, delimiter: string) {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const next = line[index + 1];

      if (char === '"' && next === '"') {
        current += '"';
        index += 1;
        continue;
      }

      if (char === '"') {
        inQuotes = !inQuotes;
        continue;
      }

      if (char === delimiter && !inQuotes) {
        values.push(current.trim());
        current = '';
        continue;
      }

      current += char;
    }

    values.push(current.trim());
    return values;
  }

  private cellToString(value: ExcelJS.CellValue) {
    if (value == null) {
      return '';
    }

    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }

    if (typeof value === 'object') {
      if ('text' in value) {
        return String(value.text ?? '');
      }
      if ('result' in value) {
        return String(value.result ?? '');
      }
      if ('richText' in value) {
        return value.richText.map((item) => item.text).join('');
      }
    }

    return String(value);
  }
}
