export class Item {
  file?: string;
  declare index: number;
  declare visible: boolean;
  declare invisible: boolean;
  declare identifier: string;
  declare url: string;
  declare output: string;
  [key: string]: unknown;

  constructor(file?: string) {
    this.file = file;
  }
}
