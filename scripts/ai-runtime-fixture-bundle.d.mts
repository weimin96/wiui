export type AIRuntimeFixtureBundle = {
  css: string[]
  js: string[]
}

export function buildAIRuntimeFixtureBundle(): Promise<AIRuntimeFixtureBundle>
