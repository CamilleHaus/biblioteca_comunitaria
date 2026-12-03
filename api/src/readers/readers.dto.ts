import { IsOptional, IsString } from 'class-validator';

/**
 * Body of POST /readers and PATCH /readers/:id. Only types are checked here;
 * ReadersService checks required fields, formats and duplicates.
 */
export class ReaderInputDto {
  @IsOptional()
  @IsString({ message: 'O nome deve ser um texto.' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'O telefone deve ser um texto.' })
  phone?: string;

  @IsOptional()
  @IsString({ message: 'A data de nascimento deve ser um texto no formato AAAA-MM-DD.' })
  birthDate?: string;
}
