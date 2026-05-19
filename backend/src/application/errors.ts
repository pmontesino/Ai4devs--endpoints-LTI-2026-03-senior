/**
 * Shared application-level error class.
 *
 * NOTE: Object.setPrototypeOf is required because TypeScript compiles to ES5,
 * which breaks `instanceof` checks on subclasses of built-in types like Error.
 */
export class ServiceError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'ServiceError';
        Object.setPrototypeOf(this, ServiceError.prototype);
    }
}
