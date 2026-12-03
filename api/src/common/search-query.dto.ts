import { IsOptional, IsString } from 'class-validator';

/** Query string of list routes that accept ?q= (case- and accent-insensitive search). */
export class SearchQueryDto {
  @IsOptional()
  @IsString({ message: 'O termo de busca deve ser um texto.' })
  q?: string;
}
