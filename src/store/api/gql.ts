/**
 * Identity template tag. Exists purely so editors and the GraphQL ESLint/codegen tooling
 * recognise these strings as GraphQL — the Shopify client takes plain strings, so no
 * runtime parsing is needed (and we avoid pulling in graphql-request just for this).
 */
export function gql(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((out, part, i) => out + part + (i < values.length ? values[i] : ''), '');
}
