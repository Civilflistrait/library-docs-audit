export type ParseOptions = { trim?: boolean };

export function parse(source: string, options: ParseOptions = {}): string {
  return options.trim ? source.trim() : source;
}
