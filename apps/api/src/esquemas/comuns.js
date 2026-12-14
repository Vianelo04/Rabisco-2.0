export const texto = (maxLength) => ({ type: "string", maxLength });

export const data = { type: "string", format: "date-time" };

export const posicao = { type: "integer", minimum: 1 };

export function objeto(properties, required = Object.keys(properties)) {
  return { type: "object", additionalProperties: false, properties, required };
}
