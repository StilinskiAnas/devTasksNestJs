/**
 * Parse UUID Pipe
 * ================
 * Validates that a route parameter is a valid UUID v4.
 *
 * KEY CONCEPT: Pipes in NestJS
 * Pipes have two typical use cases:
 * 1. Transformation: Convert input data (e.g., string -> number)
 * 2. Validation: Validate input data (throw if invalid)
 *
 * This pipe validates UUID format for route params like :id
 *
 * Usage:
 *   @Get(':id')
 *   findOne(@Param('id', ParseUUIDv4Pipe) id: string) { ... }
 *
 * NestJS has a built-in ParseUUIDPipe, but this custom version
 * demonstrates how to build your own pipe with custom error messages.
 */
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class ParseUUIDv4Pipe implements PipeTransform<string> {
  private readonly uuidV4Regex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  transform(value: string): string {
    if (!this.uuidV4Regex.test(value)) {
      throw new BadRequestException(`"${value}" is not a valid UUID v4`);
    }
    return value;
  }
}
