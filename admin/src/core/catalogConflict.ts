export class CatalogConflictError extends Error {
  constructor() {
    super('Dữ liệu catalog đã thay đổi. Bản sửa của bạn vẫn được giữ.');
    this.name = 'CatalogConflictError';
  }
}
