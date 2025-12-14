export class GherkinValidator {
  static validate(gherkinContent: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const lines = gherkinContent.split('\n').map((line) => line.trim());

    // Verificar que tenga Feature
    if (!lines.some((line) => line.startsWith('Feature:'))) {
      errors.push('Missing Feature keyword');
    }

    // Verificar que tenga Scenario
    if (!lines.some((line) => line.startsWith('Scenario:') || line.startsWith('Scenario Outline:'))) {
      errors.push('Missing Scenario keyword');
    }

    // Verificar que tenga Given, When, Then
    const hasGiven = lines.some((line) => line.startsWith('Given'));
    const hasWhen = lines.some((line) => line.startsWith('When'));
    const hasThen = lines.some((line) => line.startsWith('Then'));

    if (!hasGiven) {
      errors.push('Missing Given step');
    }
    if (!hasWhen) {
      errors.push('Missing When step');
    }
    if (!hasThen) {
      errors.push('Missing Then step');
    }

    // Verificar estructura básica (Feature antes de Scenario)
    const featureIndex = lines.findIndex((line) => line.startsWith('Feature:'));
    const scenarioIndex = lines.findIndex((line) => line.startsWith('Scenario:') || line.startsWith('Scenario Outline:'));

    if (featureIndex !== -1 && scenarioIndex !== -1 && scenarioIndex <= featureIndex) {
      errors.push('Scenario must come after Feature');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

