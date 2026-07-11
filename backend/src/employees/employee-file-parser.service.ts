import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { ParsedEmployeeRow } from './employees.types';

@Injectable()
export class EmployeeFileParserService {
  async parse(file: Express.Multer.File): Promise<ParsedEmployeeRow[]> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier employés manquant.');
    }

    const extension = file.originalname.split('.').pop()?.toLowerCase();
    if (extension === 'csv' || extension === 'txt') {
      return this.parseCsv(file.buffer.toString('utf8'));
    }

    if (extension === 'xlsx') {
      return this.parseXlsx(file.buffer);
    }

    throw new BadRequestException(
      'Format non supporté. Utiliser un fichier CSV ou XLSX.',
    );
  }

  private async parseXlsx(buffer: Buffer): Promise<ParsedEmployeeRow[]> {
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

    return this.rowsToEmployees(rows);
  }

  private parseCsv(content: string): ParsedEmployeeRow[] {
    const lines = content
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

    if (lines.length === 0) {
      throw new BadRequestException('Le fichier CSV est vide.');
    }

    const delimiter = this.detectDelimiter(lines[0]);
    return this.rowsToEmployees(lines.map((line) => this.splitCsvLine(line, delimiter)));
  }

  private rowsToEmployees(rows: string[][]): ParsedEmployeeRow[] {
    const [headerRow, ...dataRows] = rows;
    if (!headerRow?.length || dataRows.length === 0) {
      throw new BadRequestException('Le fichier employés ne contient pas de données.');
    }

    const headers = headerRow.map((header) => this.normalizeHeader(header));

    return dataRows
      .map((row) => this.mapRow(headers, row))
      .filter((row) => Object.values(row.rawData).some((value) => value.length > 0));
  }

  private mapRow(headers: string[], row: string[]): ParsedEmployeeRow {
    const rawData = headers.reduce<Record<string, string>>((data, header, index) => {
      data[header || `colonne_${index + 1}`] = (row[index] ?? '').trim();
      return data;
    }, {});

    const firstName = this.pick(rawData, ['prenom', 'first_name', 'firstname']);
    const lastName = this.pick(rawData, ['nom', 'last_name', 'lastname']);
    const explicitFullName = this.pick(rawData, [
      'nom_complet',
      'employe',
      'employee',
      'name',
      'full_name',
      'fullname',
    ]);
    const fullName =
      explicitFullName || [firstName, lastName].filter(Boolean).join(' ').trim();

    const employee: ParsedEmployeeRow = {
      matricule: this.pick(rawData, ['matricule', 'code', 'employee_id', 'id']),
      firstName,
      lastName,
      fullName: fullName || null,
      jobTitle: this.pick(rawData, ['poste', 'fonction', 'job_title', 'job']),
      department: this.pick(rawData, [
        'service',
        'departement',
        'department',
        'chantier',
      ]),
      rawData,
      errors: [],
    };

    if (!employee.matricule) {
      employee.errors.push('Matricule manquant.');
    }

    if (!employee.fullName) {
      employee.errors.push('Nom employé manquant.');
    }

    return employee;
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
    const candidates = [';', ',', '\t'];
    return candidates
      .map((delimiter) => ({
        delimiter,
        count: headerLine.split(delimiter).length,
      }))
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
      return value.toISOString();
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
