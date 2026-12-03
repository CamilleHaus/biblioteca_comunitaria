import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string[];
}

/** Flattens class-validator errors into a single list of Portuguese messages. */
export function collectValidationMessages(errors: ValidationError[], parent = ''): string[] {
  const messages: string[] = [];
  for (const error of errors) {
    const path = parent ? `${parent}.${error.property}` : error.property;
    for (const [constraint, message] of Object.entries(error.constraints ?? {})) {
      messages.push(constraint === 'whitelistValidation' ? `O campo "${path}" não é permitido.` : message);
    }
    if (error.children?.length) {
      messages.push(...collectValidationMessages(error.children, path));
    }
  }
  return messages;
}

export function buildValidationErrorResponse(errors: ValidationError[]): BadRequestException {
  return badRequest(collectValidationMessages(errors));
}

export function badRequest(messages: string[]): BadRequestException {
  const body: ErrorBody = { statusCode: 400, error: 'Bad Request', message: messages };
  return new BadRequestException(body);
}

/** Collects business-rule violations so the service can report all of them at once. */
export class RuleErrors {
  private readonly messages: string[] = [];

  add(message: string): void {
    this.messages.push(message);
  }

  addIf(condition: boolean, message: string): void {
    if (condition) this.add(message);
  }

  get list(): readonly string[] {
    return this.messages;
  }

  get hasErrors(): boolean {
    return this.messages.length > 0;
  }

  throwIfAny(): void {
    if (this.hasErrors) throw badRequest([...this.messages]);
  }
}
