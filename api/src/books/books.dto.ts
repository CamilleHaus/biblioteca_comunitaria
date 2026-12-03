import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Body of POST /books and PATCH /books/:id. The DTO only checks types; required fields,
 * ranges and uniqueness are business rules checked by BooksService.
 */
export class BookInputDto {
  @IsOptional()
  @IsString({ message: 'O título deve ser um texto.' })
  title?: string;

  @IsOptional()
  @IsString({ message: 'O autor deve ser um texto.' })
  author?: string;

  @IsOptional()
  @IsNumber({}, { message: 'O ano deve ser um número.' })
  year?: number | null;

  @IsOptional()
  @IsString({ message: 'O ISBN deve ser um texto.' })
  isbn?: string | null;
}

/** Body of POST /books/:id/copies. */
export class CopyInputDto {
  @IsOptional()
  @IsString({ message: 'A etiqueta do exemplar deve ser um texto.' })
  code?: string;

  @IsOptional()
  @IsString({ message: 'O estado do exemplar deve ser um texto.' })
  condition?: string;
}

/** Body of PATCH /copies/:id: only the condition can change. */
export class CopyConditionDto {
  @IsOptional()
  @IsString({ message: 'O estado do exemplar deve ser um texto.' })
  condition?: string;
}

export class SearchQueryDto {
  @IsOptional()
  @IsString({ message: 'O termo de busca deve ser um texto.' })
  q?: string;
}

export class CopiesQueryDto extends SearchQueryDto {
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean({ message: 'O filtro "available" deve ser true ou false.' })
  available?: boolean;
}
