import { Controller, Get, Post, Put, Param, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TestCasesService } from './test-cases.service';
import { GenerateTestCaseDto, TestCaseDto, ValidateGherkinDto } from './dto/test-case.dto';

@ApiTags('test-cases')
@Controller('test-cases')
export class TestCasesController {
  constructor(private readonly testCasesService: TestCasesService) {}

  @Post('generate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generar casos de prueba para una tarea' })
  @ApiResponse({ status: 201, description: 'Casos de prueba generados exitosamente', type: [TestCaseDto] })
  async generate(@Body() dto: GenerateTestCaseDto): Promise<TestCaseDto[]> {
    return this.testCasesService.generateTestCase(dto);
  }

  @Get('epic/:epicKey')
  @ApiOperation({ summary: 'Obtener casos de prueba de una épica' })
  @ApiResponse({ status: 200, description: 'Casos de prueba obtenidos', type: [TestCaseDto] })
  async getByEpic(@Param('epicKey') epicKey: string): Promise<TestCaseDto[]> {
    return this.testCasesService.getTestCasesByEpic(epicKey);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar caso de prueba' })
  @ApiResponse({ status: 200, description: 'Caso de prueba actualizado', type: TestCaseDto })
  async update(@Param('id') id: string, @Body() updates: Partial<TestCaseDto>): Promise<TestCaseDto> {
    return this.testCasesService.updateTestCase(id, updates);
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validar formato Gherkin' })
  @ApiResponse({ status: 200, description: 'Validación completada' })
  async validate(@Body() dto: ValidateGherkinDto): Promise<{ valid: boolean; errors: string[] }> {
    return this.testCasesService.validateGherkin(dto);
  }
}

