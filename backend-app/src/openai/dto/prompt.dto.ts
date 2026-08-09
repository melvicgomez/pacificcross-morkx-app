import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class PromptDto {
  @ApiProperty({ example: 'What is the capital of the Philippines?' })
  @IsString()
  @MaxLength(10000)
  message: string;
}
