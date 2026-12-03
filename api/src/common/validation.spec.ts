import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { RuleErrors, buildValidationErrorResponse, collectValidationMessages } from './validation.js';

function validationError(property: string, constraints: Record<string, string>, children: ValidationError[] = []) {
  return Object.assign(new ValidationError(), { property, constraints, children });
}

describe('validation helpers', () => {
  it('collects constraint messages and translates unknown fields', () => {
    const errors = [
      validationError('title', { isString: 'O título deve ser um texto.' }),
      validationError('color', { whitelistValidation: 'property color should not exist' }),
    ];
    expect(collectValidationMessages(errors)).toEqual(['O título deve ser um texto.', 'O campo "color" não é permitido.']);
  });

  it('walks nested errors with dotted paths', () => {
    const errors = [validationError('address', {}, [validationError('zip', { whitelistValidation: 'x' })])];
    expect(collectValidationMessages(errors)).toEqual(['O campo "address.zip" não é permitido.']);
  });

  it('builds a 400 response with the message list', () => {
    const exception = buildValidationErrorResponse([validationError('year', { isNumber: 'O ano deve ser um número.' })]);
    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: ['O ano deve ser um número.'],
    });
  });

  describe('RuleErrors', () => {
    it('does nothing when there are no errors', () => {
      const errors = new RuleErrors();
      errors.addIf(false, 'nunca');
      expect(errors.hasErrors).toBe(false);
      expect(() => errors.throwIfAny()).not.toThrow();
    });

    it('throws every collected message at once', () => {
      const errors = new RuleErrors();
      errors.add('Primeiro erro.');
      errors.addIf(true, 'Segundo erro.');
      expect(errors.list).toEqual(['Primeiro erro.', 'Segundo erro.']);
      expect(() => errors.throwIfAny()).toThrow(
        expect.objectContaining({
          response: expect.objectContaining({ message: ['Primeiro erro.', 'Segundo erro.'] }),
        }),
      );
    });
  });
});
