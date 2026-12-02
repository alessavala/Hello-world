import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateShowcaseVideoDto {
  @IsOptional() @IsString() @MinLength(1) title?: string;
  @IsOptional() @IsInt() sortOrder?: number;
}
