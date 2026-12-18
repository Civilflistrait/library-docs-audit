export function parse(source: string): string[] {
  return source.split(",").map((field) => field.trim()).filter(Boolean);
}
