export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = data.code || 'API_ERROR';
    this.errors = Array.isArray(data.errors) ? data.errors : [];
    this.data = data;
  }
}
