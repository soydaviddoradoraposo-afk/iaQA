import { HttpException, HttpStatus } from '@nestjs/common';

export class BusinessException extends HttpException {
  constructor(message: string, statusCode: HttpStatus = HttpStatus.BAD_REQUEST) {
    super(message, statusCode);
  }
}

export class NotFoundException extends BusinessException {
  constructor(resource: string, identifier?: string) {
    super(
      identifier ? `${resource} with identifier ${identifier} not found` : `${resource} not found`,
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ValidationException extends BusinessException {
  constructor(message: string, errors?: any[]) {
    super(
      {
        message,
        errors: errors || [],
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

